# Employee Management System

Onboard employees into departments and keep their details up to date.

- `frontend/`: React (Vite) website
- `backend/`: Node.js (Express) API with Postgres

The two are separate apps with their own `package.json`, and talk only over HTTP.

## Run it locally

You need Node.js 20.19 or newer. No database install is needed: without a `DATABASE_URL`, the API uses an embedded Postgres saved in `backend/.data/`.

```bash
# Terminal 1: API on http://localhost:4000
cd backend
npm install
npm run dev

# Terminal 2: website on http://localhost:5173
cd frontend
npm install
npm run dev
```

Sign in with `admin` / `admin123`. These defaults only work locally; in production the API refuses to start until its own credentials are set. See `backend/.env.example` for all settings.

Run the API tests with `npm test` inside `backend/`.

## Demo data

To load 50 departments and 200 made-up employees, stop the API and run `npm run seed` inside `backend/`. It runs once per database, never changes records that already exist, and doesn't bring back demo records you delete.

On Render, `SEED_DEMO_DATA` in `render.yaml` does the same when the API starts. Remove it before deploying a fresh database for real use.

## What it stores

**Employee**: first name, last name, username, email, phone (optional), job title, department, joining date, status (active or left). Usernames and emails are unique.

**Department**: name, description, badge colour. A department with employees can't be deleted.

An employee's username is part of their record. Only the admin can sign in; employees have no login of their own.

## API

All routes except `health` and `login` need an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | Get a token (valid for 12 hours) |
| GET | `/api/employees` | List, with `search`, `departmentId`, `status`, `page`, `pageSize` |
| POST | `/api/employees` | Onboard an employee |
| GET, PUT, DELETE | `/api/employees/:id` | Read, replace or delete an employee |
| GET, POST | `/api/departments` | List or add departments |
| PUT, DELETE | `/api/departments/:id` | Replace or delete a department |

## Deploy

`render.yaml` describes the database, API and website for [Render](https://render.com). In Render, choose **New > Blueprint**, pick this repository, and enter an admin password when asked.
