Student Result Management System (SRMS)

A full-stack web application designed to streamline academic result management through role-based access, marks entry, administrative approval, result publication and student performance tracking.

Live Application: https://student-management-alpha-two.vercel.app

Backend API: https://student-management-prb5.onrender.com

GitHub Repository: https://github.com/Harshi159/student-management

⸻

Table of Contents

* Overview
* Features
* User Roles
* Marks Management Workflow
* Technology Stack
* System Architecture
* Project Structure
* Local Installation and Setup
* Environment Variables
* Running with Docker
* Cloud Deployment
* API Communication
* Demo Credentials
* Security Considerations

⸻

Overview

The Student Result Management System (SRMS) provides a centralised platform for managing student academic results.

The application implements three different user roles: Admin, Teacher and Student. Each role has its own interface and permissions.

Teachers can enter marks, save drafts and submit results for administrative review. Administrators can review submissions, approve marks and publish results. Students can access their published academic records.

The application follows a full-stack architecture with a React frontend, Node.js and Express backend, and MongoDB Atlas database.

It is also containerised using Docker and Docker Compose for local deployment and hosted using Vercel and Render for cloud deployment.

Features

* Role-based authentication and access control.
* Separate dashboards for Admin, Teacher and Student.
* Secure login using JSON Web Tokens (JWT).
* Marks entry and management for teachers.
* Draft saving and submission functionality.
* Administrative approval and result publication workflow.
* Student result and marksheet viewing.
* Academic performance visualisations using Recharts.
* Dark mode interface.
* Print-friendly marksheets with PDF export through the browser’s print functionality.
* MongoDB-based persistent data storage.
* Docker-based containerisation.
* Nginx reverse proxy and frontend routing.
* Cloud deployment with Vercel and Render.

User Roles

1. Admin

* Access the administrative dashboard.
* Review teacher-submitted marks.
* Approve submitted results.
* Publish approved results.
* Monitor result management activities.

2. Teacher

* Access the teacher dashboard.
* Enter student marks for assigned subjects.
* Save marks as drafts.
* Submit completed marks for administrative approval.
* Track the status of submitted results.

3. Student

* Access the student dashboard.
* View published academic results.
* Check subject-wise marks and performance.
* Access and print marksheets.

Marks Management Workflow

The system follows a structured four-stage result processing workflow.

Stage	Description
Draft	Teachers enter marks and save them without submitting.
Submitted	Completed marks are submitted for administrative review.
Approved	Administrators review and approve the submitted marks.
Published	Approved results are published and made available to students.

This workflow separates marks entry from approval and publication, providing a controlled result management process.

Technology Stack

Layer	Technologies
Frontend	React 19, Vite 6, Tailwind CSS 4
UI Visualisation	Recharts
Backend	Node.js 20, Express 5
Database	MongoDB Atlas
ODM	Mongoose
Authentication	JSON Web Tokens (JWT)
Password Hashing	bcryptjs
Version Control	Git and GitHub
Containerisation	Docker and Docker Compose
Web Server	Nginx
Frontend Hosting	Vercel
Backend Hosting	Render

System Architecture

The application follows a three-tier architecture consisting of the presentation layer, application layer and database layer.

1. Frontend Layer

The frontend is developed using React and Vite.

It handles:

* User interfaces and role-based dashboards.
* User interactions and form submissions.
* Displaying student results and marksheets.
* Data visualisations.
* Communication with backend APIs.

2. Backend Layer

The backend is developed using Node.js and Express.

It handles:

* REST API endpoints.
* Authentication and JWT verification.
* Role-based access control.
* Marks management and workflow processing.
* Database operations.
* Server-side request handling.

3. Database Layer

MongoDB Atlas is used as the cloud-hosted database.

Mongoose provides the connection between the Express backend and MongoDB, allowing the application to perform database operations.

Application Communication

Production deployment:

1. The user accesses the React application hosted on Vercel.
2. React sends API requests using relative /api/ paths.
3. Vercel rewrite rules forward these requests to the Render backend.
4. Express processes the requests and performs authentication and authorisation.
5. Mongoose communicates with MongoDB Atlas.
6. The backend returns the response to the frontend.
7. React updates the interface with the received data.

Local Docker deployment:

Nginx serves the frontend and forwards /api/ requests to the backend container using Docker Compose service networking.

Project Structure

student-management/
│
├── src/
│   └── App.jsx
│
├── server/
│   ├── index.js
│   └── Dockerfile
│
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── vercel.json
├── .dockerignore
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── README.md

Important files:

File	Purpose
src/App.jsx	Main React application and user interface.
server/index.js	Express backend entry point.
package.json	Project dependencies and execution scripts.
Dockerfile	Frontend multi-stage Docker build.
server/Dockerfile	Backend Docker configuration.
docker-compose.yml	Orchestrates frontend and backend containers.
nginx.conf	Serves frontend files and proxies API requests.
vercel.json	Configures API rewrites from Vercel to Render.
.dockerignore	Excludes unnecessary files from Docker build context.
.gitignore	Excludes local dependencies, build files and environment secrets from Git.

Local Installation and Setup

Prerequisites

Install the following before running the application:

* Node.js 20 or later.
* npm.
* MongoDB local installation or MongoDB Atlas account.
* Git.

Step 1: Clone the repository

git clone https://github.com/Harshi159/student-management.git
cd student-management

Step 2: Install dependencies

npm install

Step 3: Configure environment variables

Create a .env file in the project root directory.

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
PORT=4000

Replace the placeholder values with your actual configuration.

Step 4: Start the backend

npm run api

The backend runs using the Express application in server/index.js.

Step 5: Start the frontend

Open another terminal in the project directory.

npm run web

Open the application at:

http://localhost:5173

Available npm scripts

Command	Description
npm install	Installs project dependencies.
npm run api	Starts the Express backend.
npm run web	Starts the Vite development server.
npm run build	Builds the frontend for production.
npm run seed	Runs the database seeding operation.

Database seeding warning: The seed operation can wipe the database specified by MONGO_URI before inserting demo data. Run it only against a disposable development database after verifying the connection string. Never run it against production data.

Environment Variables

The backend uses environment variables to separate application configuration from source code.

Variable	Description
MONGO_URI	MongoDB connection string.
JWT_SECRET	Secret used for signing and verifying JWTs.
PORT	Backend server port.

Important: Never commit the actual .env file or expose database credentials and JWT secrets in public repositories.

For local development, keep .env in .gitignore. For cloud deployment, configure environment variables through the hosting platform’s dashboard.

Running with Docker

The application uses separate Docker containers for the frontend and backend.

Frontend Container

The frontend Dockerfile uses a multi-stage build process.

Build stage:

* Uses Node.js 20 Alpine.
* Installs application dependencies.
* Builds the React application using Vite.
* Generates production files in the dist directory.

Production stage:

* Uses Nginx Alpine.
* Copies the generated frontend files.
* Loads the custom Nginx configuration.
* Serves the frontend on port 80.

Backend Container

The backend container:

* Uses Node.js 20 Alpine.
* Installs project dependencies.
* Copies the backend source files.
* Runs server/index.js.
* Exposes port 4000 inside the container.

Docker Compose

Docker Compose manages both containers and their communication.

The frontend is accessible through host port 3000, mapped to port 80 inside the Nginx container.

Nginx forwards API requests to the backend using the internal Docker service name backend.

Start the application

Ensure the root .env file is configured.

docker compose up -d --build

Access the application:

http://localhost:3000

Useful Docker commands

# View running containers
docker compose ps
# View logs
docker compose logs -f
# View backend logs
docker compose logs -f backend
# View frontend logs
docker compose logs -f frontend
# Stop containers
docker compose down
# Rebuild and restart
docker compose up -d --build

Cloud Deployment

The application is deployed using three separate cloud services.

1. MongoDB Atlas – Database Hosting

MongoDB Atlas provides managed cloud database infrastructure.

* Hosts application data.
* Provides database connection through MONGO_URI.
* Allows the backend to access persistent records.
* Uses network access rules and database authentication.

2. Render – Backend Hosting

The Express backend is deployed on Render as a Docker Web Service.

Backend URL:

https://student-management-prb5.onrender.com

Deployment configuration:

* Repository: GitHub student-management.
* Dockerfile: server/Dockerfile.
* Runtime configuration: Environment variables configured in Render.
* Database connection: MongoDB Atlas.

Required environment variables:

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
PORT=4000

Note: Render free-tier web services may spin down after inactivity. The first request after a period of inactivity may take longer while the service starts.

3. Vercel – Frontend Hosting

The React frontend is deployed on Vercel.

Live Application:

https://student-management-alpha-two.vercel.app

Vercel is connected to the GitHub repository and configured to deploy frontend changes from the selected branch.

API Rewrite Configuration

The project uses vercel.json to forward frontend API requests to the Render backend.

{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://student-management-prb5.onrender.com/api/:path*"
    }
  ]
}

This allows the frontend to use relative API paths without hardcoding the backend URL into React components.

Deployment Communication Flow

           USER
             |
             v
     VERCEL FRONTEND
       React + Vite
             |
             | /api/*
             v
      VERCEL REWRITE
             |
             v
      RENDER BACKEND
       Node + Express
             |
             v
       MONGODB ATLAS
          Database

API Communication

The frontend communicates with the backend using HTTP requests and JSON data.

API requests use relative paths beginning with /api/.

The routing mechanism depends on the deployment environment:

Environment	API Routing
Local development	Vite development server configuration, if configured.
Local Docker	Nginx reverse proxy to backend:4000.
Cloud deployment	Vercel rewrite to the Render backend.

This approach keeps frontend API calls independent of environment-specific backend hostnames.

Demo Credentials

The following accounts are intended for demonstration purposes.

Admin Account

* Email: admin@demo.test
* Password: Demo@123

Teacher Account

* Email: teacher@demo.test
* Password: Demo@123

Student Accounts

Account	Email	Password
Student 1	student@demo.test	Demo@123
Student 2	student2@demo.test	Demo@123
Student 3	student3@demo.test	Demo@123
Student 4	student4@demo.test	Demo@123

These are demonstration credentials, not production accounts. Availability depends on the database being populated with the corresponding demo users.

Suggested workflow to test:

1. Log in as a teacher and enter marks.
2. Save the marks as a draft.
3. Submit the marks for approval.
4. Log in as an admin and approve the submission.
5. Publish the approved results.
6. Log in as a student and view the published marksheet.

Security Considerations

* JWT-based authentication is used for protected application access.
* Role-based permissions control access to application functionality.
* Passwords are handled using bcryptjs.
* Database credentials and JWT secrets are stored in environment variables.
* .env, node_modules and build output are excluded from Git tracking.
* MongoDB Atlas network access should be restricted to trusted sources wherever possible.
* HTTPS is used for public cloud communication.

⸻

Future Enhancements

* Automated testing and continuous integration.
* Detailed audit logs for marks modifications and approvals.
* Enhanced analytics and academic performance reports.
* More granular permission management.
* Improved monitoring and deployment health checks.

⸻

Author

Harshi Jain

GitHub: https://github.com/Harshi159

⸻

Student Result Management System — A full-stack application demonstrating role-based application development, REST API integration, database management, containerisation and cloud deployment.
