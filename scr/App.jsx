import { PieChart, Pie, Cell, Legend } from 'recharts'
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.getItem('token') } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server')
  return data
}
const Chart = ({ data }) => !data.length ? <p>No marks yet.</p> :
  <ResponsiveContainer height={240}><BarChart data={data}><XAxis dataKey="name" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="percent" fill="#4338ca" /></BarChart></ResponsiveContainer>

const TABS = { admin: ['Overview', 'Approvals', 'Student results', 'Edit marks'], teacher: ['Marks entry'], student: ['My results'] }

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('user') || 'null'))
  const [data, setData] = useState(null)
  const [msg, setMsg] = useState('')
  const [tab, setTab] = useState(0)
  const [dark, setDark] = useState(false)
  const load = () => api('dashboard').then(setData).catch(e => setMsg(e.message))
  useEffect(() => { if (user) load() }, [user])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  useEffect(() => { const t = setTimeout(() => setMsg(''), 3500); return () => clearTimeout(t) }, [msg])
  const act = async (fn, done) => { try { await fn(); await load(); setMsg(done) } catch (e) { setMsg(e.message) } }

  async function login(e) {
    e.preventDefault()
    try {
      const r = await api('login', 'POST', Object.fromEntries(new FormData(e.target)))
      sessionStorage.setItem('token', r.token); sessionStorage.setItem('user', JSON.stringify(r.user))
      setMsg(''); setTab(0); setUser(r.user)
    } catch (err) { setMsg(err.message) }
  }
  const logout = () => { sessionStorage.clear(); setUser(null); setData(null) }
  const toast = msg && <div role="status" className="no-print fixed right-4 bottom-4 rounded-lg bg-slate-800 px-4 py-3 text-white shadow-lg">{msg}</div>

  if (!user) return <div className="grid min-h-screen place-items-center bg-linear-to-br from-slate-900 to-indigo-900 p-4">
    <form onSubmit={login} className="card flex w-full max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-semibold">Student Result Management System</h1>
      <input name="email" type="email" required placeholder="Email" className="input" />
      <input name="password" type="password" required placeholder="Password" className="input" />
      <button className="btn">Sign in</button>
    </form>{toast}</div>

  const View = { admin: Admin, teacher: Teacher, student: Student }[user.role]
  return <div className="min-h-screen md:flex">
    <aside className="flex flex-wrap gap-2 bg-slate-900 p-4 text-white md:w-60 md:flex-col">
      <b className="mb-2 w-full">Student Result Management System</b>
      {TABS[user.role].map((t, i) => <button key={t} onClick={() => setTab(i)} className={`cursor-pointer rounded-lg px-3 py-2 text-left transition ${tab === i ? 'bg-indigo-600' : 'hover:bg-slate-800'}`}>{t}</button>)}
      <button className="cursor-pointer px-3 py-2 text-left md:mt-auto" onClick={() => setDark(!dark)}>{dark ? 'Light mode' : 'Dark mode'}</button>
      <button className="cursor-pointer px-3 py-2 text-left" onClick={logout}>Sign out</button>
    </aside>
    <main className="min-w-0 flex-1 p-4 md:p-8">
      <h1 className="no-print mb-4 text-2xl font-semibold">Welcome, {user.name}</h1>
      {data ? <View data={data} act={act} tab={tab} /> : <div className="h-40 animate-pulse rounded-xl bg-slate-300 dark:bg-slate-800" />}
    </main>{toast}
  </div>
}

function Admin({ data, act, tab }) {
  const { exams, subjects, students, marks, teachers, reports = [] } = data
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(null)
  const batches = exams.flatMap(e => subjects.map(s => ({ e, s, status: marks.find(m => m.exam === e._id && m.subject === s._id)?.status }))).filter(b => b.status)
  const chart = subjects.flatMap(s => {
    const rows = marks.filter(m => m.subject === s._id && !['draft', 'rejected'].includes(m.status))
    return rows.length ? [{ name: s.name, percent: +(rows.reduce((a, m) => a + m.score / s.max * 100, 0) / rows.length).toFixed(1) }] : []
  })
  const student = reports.find(r => r._id === picked)
  if (tab === 3) return <Teacher data={data} act={act} isAdmin />

  if (tab === 0) return <>
    <div className="grid grid-cols-2 gap-x-4 lg:grid-cols-4">{[['Students', students.length], ['Teachers', teachers], ['Subjects', subjects.length], ['Examinations', exams.length]].map(([k, v]) =>
      <div key={k} className="card border-t-4 border-t-indigo-500 transition hover:-translate-y-1 hover:shadow-lg"><div className="text-3xl font-semibold">{v}</div>{k}</div>)}</div>
    <section className="card"><h2 className="font-semibold">Average marks by subject (%)</h2><Chart data={chart} /></section>
  </>

  if (tab === 1) return <section className="card">
    {!batches.length && <p>No marks have been entered yet.</p>}
    <table><tbody>{batches.map(({ e, s, status }) => <tr key={e._id + s._id}><td>{e.name}</td><td>{s.name}</td>
      <td><span className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-800 capitalize">{status}</span></td>
      <td className="space-x-2">{(status === 'submitted' ? ['approve', 'reject'] : status === 'approved' ? ['publish'] : []).map(action =>
        <button key={action} className="btn capitalize" onClick={() => confirm(`${action} ${s.name} marks?`) && act(() => api('review', 'PATCH', { exam: e._id, subject: s._id, action }), `Done: ${action}`)}>{action}</button>)}</td></tr>)}</tbody></table>
  </section>

  return <>
    <section className="card no-print">
      <input className="input mb-3 w-full" placeholder="Search by name or roll number" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="flex flex-wrap gap-2">{reports.filter(r => `${r.name} ${r.roll}`.toLowerCase().includes(query.toLowerCase())).map(r =>
        <button key={r._id} className={`btn ${picked === r._id ? 'ring-4 ring-indigo-300' : ''}`} onClick={() => setPicked(r._id)}>{r.roll} {r.name}</button>)}</div>
    </section>
    {student ? <Student data={{ student, results: student.results }} /> : <p>Select a student to see their marksheet.</p>}
  </>
}

function Teacher({ data, act, isAdmin }) {
  const [subjectId, setSubject] = useState(data.subjects[0]?._id)
  const subject = data.subjects.find(s => s._id === subjectId)
  const exams = data.exams.filter(e => e.className === subject?.className)
  const [examId, setExam] = useState(exams[0]?._id)
  const [edits, setEdits] = useState({})
  const [editing, setEditing] = useState(false)
  const students = data.students.filter(s => s.className === subject?.className)
  const saved = data.marks.filter(m => m.subject === subjectId && m.exam === examId)
  const status = saved[0]?.status
  const locked = ['submitted', 'approved', 'published'].includes(status)
  const canType = !locked || editing
  const value = id => edits[id] ?? saved.find(m => m.student === id)?.score ?? ''
  const reset = () => { setEdits({}); setEditing(false) }
  const save = submit => act(async () => {
    await api('marks', 'PUT', { exam: examId, subject: subjectId, submit,
      rows: students.filter(s => value(s._id) !== '').map(s => ({ student: s._id, score: Number(value(s._id)) })) })
    reset()
  }, 'Marks saved')
  const move = e => {
    const step = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const all = [...document.querySelectorAll('[data-mark]')]
    all[all.indexOf(e.target) + step]?.focus()
  }
  if (!subject) return <p>No subjects assigned.</p>
  return <section className="card">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <select aria-label="Subject" className="input" value={subjectId} onChange={e => { setSubject(e.target.value); reset() }}>{data.subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
      <select aria-label="Examination" className="input" value={examId} onChange={e => { setExam(e.target.value); reset() }}>{exams.map(x => <option key={x._id} value={x._id}>{x.name}</option>)}</select>
      <span>Status: {status || 'not started'}</span>
    </div>
    <table><thead><tr><th>Roll</th><th>Name</th><th>Marks out of {subject.max}</th></tr></thead><tbody>{students.map(s => <tr key={s._id}><td>{s.roll}</td><td>{s.name}</td>
      <td><input data-mark type="number" min="0" max={subject.max} aria-label={`Marks for ${s.name}`} className="input w-24 disabled:opacity-50" disabled={!canType} value={value(s._id)} onKeyDown={move} onChange={e => setEdits({ ...edits, [s._id]: e.target.value })} /></td></tr>)}</tbody></table>
    <div className="mt-3 flex flex-wrap gap-2">
      {!canType && <button className="btn" onClick={() => setEditing(true)}>Edit marks</button>}
      {canType && (isAdmin || locked) && <button className="btn" onClick={() => save(true)}>{isAdmin ? 'Save changes' : 'Save and send for approval'}</button>}
      {canType && !isAdmin && !locked && <><button className="btn" onClick={() => save(false)}>Save draft</button><button className="btn" onClick={() => save(true)}>Submit for approval</button></>}
      {editing && <button className="btn" onClick={reset}>Cancel</button>}
    </div>
  </section>
}

const COLORS = ['#4f46e5', '#0891b2', '#16a34a', '#d97706', '#db2777', '#dc2626']

function Student({ data }) {
  const { student, results } = data
  if (!results.length) return <p>No results have been published yet.</p>
  return results.map(r => {
    const grades = Object.entries(r.rows.reduce((a, x) => ({ ...a, [x.grade]: (a[x.grade] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }))
    return <section key={r.exam._id} className="card">
      <h2 className="text-lg font-semibold">Marksheet: {r.exam.name}, semester {r.exam.semester}, {r.exam.year}</h2>
      <p className="mb-3">{student.name}, roll {student.roll}, class {student.className}</p>
      <div className="grid grid-cols-3 gap-3">{[['Percentage', r.percentage + '%'], ['GPA', r.gpa], ['Result', r.passed ? 'Passed' : 'Failed']].map(([k, v]) =>
        <div key={k} className="rounded-lg bg-indigo-50 p-3 dark:bg-slate-800"><div className="text-2xl font-semibold">{v}</div>{k}</div>)}</div>
      <table className="my-3"><thead><tr><th>Subject</th><th>Marks</th><th>Grade</th><th>Result</th></tr></thead>
        <tbody>{r.rows.map(x => <tr key={x.subject}><td>{x.subject}</td><td>{x.score}/{x.max}</td><td>{x.grade}</td><td>{x.passed ? 'Pass' : 'Fail'}</td></tr>)}</tbody></table>
      <p className="mb-3 font-semibold">Total: {r.total}/{r.max} (published subjects)</p>
      <div className="no-print">
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart data={r.rows.map(x => ({ name: x.subject, percent: +(x.score / x.max * 100).toFixed(1) }))} />
          <ResponsiveContainer height={240}><PieChart><Pie data={grades} dataKey="value" innerRadius={55} outerRadius={85}>{grades.map((g, i) => <Cell key={g.name} fill={COLORS[i]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
        </div>
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
    </section>
  })
}
