import 'dotenv/config'
import express from 'express'
import mongoose, { Schema, model } from 'mongoose'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const { MONGO_URI, JWT_SECRET, PORT = 4000 } = process.env
if (!MONGO_URI || !JWT_SECRET) throw new Error('Copy .env.example to .env first')
const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true })

const User = model('User', new Schema({ name: String, email: { type: String, unique: true }, password: String,
  role: { type: String, enum: ['admin', 'teacher', 'student'] }, roll: String, className: String,
  subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }] }))
const Subject = model('Subject', new Schema({ name: String, code: { type: String, unique: true }, className: String, max: Number, pass: Number }))
const Exam = model('Exam', new Schema({ name: String, className: String, year: String, semester: Number }))
const markSchema = new Schema({ exam: ref('Exam'), subject: ref('Subject'), student: ref('User'), score: Number,
  status: { type: String, enum: ['draft', 'submitted', 'approved', 'rejected', 'published'] } })
markSchema.index({ exam: 1, subject: 1, student: 1 }, { unique: true })
const Mark = model('Mark', markSchema)

// Percentage bands; a score under the subject's pass mark is always F
const BANDS = [[90, 'A+', 10], [80, 'A', 9], [70, 'B', 8], [60, 'C', 7], [50, 'D', 6], [0, 'F', 0]]
const grade = (score, s) => score < s.pass ? BANDS.at(-1) : BANDS.find(b => score / s.max * 100 >= b[0])
const fail = (status, message) => { throw Object.assign(new Error(message), { status }) }

function buildResults(exams, marks) {
  return exams.map(exam => {
    const rows = marks.filter(m => String(m.exam) === String(exam._id)).map(m => {
      const [, letter, point] = grade(m.score, m.subject)
      return { subject: m.subject.name, score: m.score, max: m.subject.max, grade: letter, point, passed: m.score >= m.subject.pass }
    })
    const sum = k => rows.reduce((a, r) => a + r[k], 0)
    return { exam, rows, total: sum('score'), max: sum('max'), percentage: +(sum('score') / sum('max') * 100).toFixed(2),
      gpa: +(sum('point') / rows.length).toFixed(2), passed: rows.every(r => r.passed) }
  }).filter(r => r.rows.length)
}

const app = express()
app.use(express.json())
app.post('/api/login', async (req, res) => {
  const u = await User.findOne({ email: String(req.body.email) })
  if (!u || !await bcrypt.compare(String(req.body.password), u.password)) fail(401, 'Wrong email or password')
  res.json({ token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '8h' }), user: { name: u.name, role: u.role } })
})
app.use('/api', async (req, res, next) => {
  try { req.user = await User.findById(jwt.verify(req.headers.authorization?.slice(7), JWT_SECRET).id) } catch {}
  if (!req.user) return res.status(401).json({ error: 'Please sign in again' })
  next()
})
const only = role => (req, res, next) => req.user.role === role ? next() : res.status(403).json({ error: 'Not allowed' })

app.get('/api/dashboard', async (req, res) => {
  const u = req.user
  const exams = await Exam.find().lean()
  if (u.role === 'student') {
    const marks = await Mark.find({ student: u._id, status: 'published' }).populate('subject').lean()
    const results = buildResults(exams, marks)
    return res.json({ student: { name: u.name, roll: u.roll, className: u.className }, results })
  }
  const subjects = await Subject.find(u.role === 'teacher' ? { _id: { $in: u.subjects } } : {}).lean()
  const students = await User.find({ role: 'student', ...(u.role === 'teacher' && { className: { $in: subjects.map(s => s.className) } }) }, 'name roll className').sort('roll').lean()
  const marks = await Mark.find({ subject: { $in: subjects.map(s => s._id) } }).lean()
  const reports = u.role !== 'admin' ? undefined : students.map(st => ({ ...st,
    results: buildResults(exams, marks
    .filter(m => String(m.student) === String(st._id) && m.status === 'published')
    .map(m => ({ ...m, subject: subjects.find(s => String(s._id) === String(m.subject)) }))) }))
  res.json({ exams, subjects, students, marks, reports, teachers: u.role === 'admin' ? await User.countDocuments({ role: 'teacher' }) : undefined })
})

app.put('/api/marks', async (req, res) => {
  const { exam, subject, rows = [], submit } = req.body
  const isAdmin = req.user.role === 'admin'
  const assigned = req.user.role === 'teacher' && req.user.subjects.some(id => String(id) === subject)
  if (!isAdmin && !assigned) fail(403, 'You cannot edit these marks')
  const s = await Subject.findById(subject), e = await Exam.findById(exam)
  if (!s || !e || s.className !== e.className) fail(400, 'Choose an exam and subject from the same class')
  const ids = (await User.find({ role: 'student', className: s.className }, '_id')).map(x => x.id)
  if (!rows.length) fail(400, 'Enter at least one mark')
  if (rows.some(r => !ids.includes(r.student) || typeof r.score !== 'number' || r.score < 0 || r.score > s.max))
    fail(400, `Each mark must be between 0 and ${s.max}`)
  const current = (await Mark.findOne({ exam, subject }))?.status
  const locked = ['submitted', 'approved', 'published'].includes(current)
  const status = isAdmin ? current || 'draft' : submit || locked ? 'submitted' : 'draft'
  if (!['draft', 'rejected'].includes(status) && new Set(rows.map(r => r.student)).size !== ids.length)
    fail(400, 'Enter marks for every student')
  await Mark.bulkWrite(rows.map(r => ({ updateOne: { filter: { exam, subject, student: r.student },
    update: { score: r.score, status }, upsert: true } })))
  res.json({ ok: true })
})

app.patch('/api/review', only('admin'), async (req, res) => {
  const moves = { approve: ['submitted', 'approved'], reject: ['submitted', 'rejected'], publish: ['approved', 'published'] }
  const [from, to] = moves[req.body.action] ?? fail(400, 'Unknown action')
  const r = await Mark.updateMany({ exam: String(req.body.exam), subject: String(req.body.subject), status: from }, { status: to })
  if (!r.modifiedCount) fail(409, 'Nothing to update. Reload the page.')
  res.json({ ok: true })
})
app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' }))

async function seed() {
  await mongoose.connection.dropDatabase()
  await Promise.all([User.init(), Subject.init(), Mark.init()])
  const subjects = await Subject.create(['Mathematics', 'Data Structures', 'Databases'].map((name, i) => ({ name, code: `S10${i + 1}`, className: 'SE-A', max: 100, pass: 50 })))
  const password = await bcrypt.hash('Demo@123', 10)
  await User.create([
    { name: 'Demo Admin', email: 'admin@demo.test', role: 'admin', password },
    { name: 'Demo Teacher', email: 'teacher@demo.test', role: 'teacher', subjects, password },
    ...['Asha', 'Bilal', 'Chitra', 'Dinesh'].map((name, i) => ({ name, email: i ? `student${i + 1}@demo.test` : 'student@demo.test', role: 'student', roll: `SE0${i + 1}`, className: 'SE-A', password }))
  ])
  await Exam.create({ name: 'End Semester', className: 'SE-A', year: '2026-27', semester: 3 })
  console.log('Demo data created')
}

await mongoose.connect(MONGO_URI)
if (process.argv.includes('--seed')) { await seed(); await mongoose.disconnect() }
else app.listen(PORT, () => console.log(`API on ${PORT}`))

