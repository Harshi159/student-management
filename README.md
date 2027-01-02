# Student Result Management System

Needs Node 20+ and MongoDB running locally (or an Atlas URI).

    npm install
    cp .env.example .env     # set JWT_SECRET
    npm run seed             # WARNING: wipes the database in MONGO_URI
    npm run api              # terminal 1
    npm run web              # terminal 2, open http://localhost:5173

Logins (password Demo@123): admin@demo.test, teacher@demo.test, student@demo.test

Try it: teacher enters and submits marks, admin approves then publishes, student views the marksheet.
