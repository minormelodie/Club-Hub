# ClubHub

A web app that gives each student club one organized workspace for planning events and assigning tasks, instead of a messy shared drive.

**Live demo:** [PASTE STATIC SITE URL]
(The free server sleeps when idle, so the first load can take about a minute.)

## Features (Sprint 1 MVP)

- Sign up, log in, and log out (US-1)
- Create a club and become its officer (US-2)
- Invite members with a join code; officers can view and remove members (US-3)
- Create, edit, and delete events; members see upcoming events by date (US-4)
- Add tasks to events with an assignee and due date, with a progress count (US-5)

## Tech stack

- **Frontend:** React (Vite), React Router
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Auth:** bcrypt password hashing, JWT tokens
- **Testing:** Jest
- **Hosting:** Render (web service, static site, PostgreSQL)

## Screenshots

![Login](docs/screenshots/login.png)
![Dashboard](docs/screenshots/dashboard.png)
![Club page](docs/screenshots/club.png)
![Event tasks](docs/screenshots/event-tasks.png)
![Member view](docs/screenshots/member-view.png)

## Architecture

The server is organized in layers, and each layer only calls the one below it:

routes (HTTP) -> services (business rules) -> repositories (SQL) -> database

**Design pattern: Repository.** All SQL lives in `server/src/repositories/`. Services receive their repositories as arguments (dependency injection), so business rules never write queries and unit tests can use fake repositories instead of a real database.

**Other decisions:**
- Roles (officer or member) are stored in a `memberships` table and checked in the service layer.
- Non-members get "not found" errors so club IDs can't be probed.
- The server reads all settings from environment variables, so the same code runs locally and on Render.

### Project structure

```
client/           React app
  src/pages/      Login, dashboard, club, and event pages
server/
  src/routes/         HTTP handlers
  src/services/       Business rules
  src/repositories/   SQL queries
  src/db/             Connection pool and schema.sql
  tests/              Unit tests
docs/             Screenshots
```

## Setup

You need Node.js (LTS) and PostgreSQL installed.

1. Clone the repo and install dependencies:
   ```
   git clone [REPO URL]
   cd Club-Hub/server && npm install
   cd ../client && npm install
   ```
2. Create a local database called `clubhub`, then load the schema:
   ```
   psql "postgres://USER:PASSWORD@localhost:PORT/clubhub" -f server/src/db/schema.sql
   ```
3. Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL`, `JWT_SECRET` (any long random string), and `CLIENT_URL` (`http://localhost:5173`).
4. Copy `client/.env.example` to `client/.env` (`VITE_API_URL=http://localhost:3000`).
5. Start the server (`npm run dev` in `server/`) and the client (`npm run dev` in `client/`), then open http://localhost:5173.

## Usage

1. Sign up and log in.
2. Create a club. You become its officer.
3. On the club page, create events and generate a join code to share.
4. Other people sign up, join with the code, and see the events.
5. Officers open an event to add tasks and assign them to members.

## Testing

Unit tests use Jest with fake repositories, so no database is needed. They cover the service layer: registration and login, club creation, joining and removing members, events, and tasks. Each function has success cases and common failure cases (bad input, wrong role, non-members, missing records).

```
cd server
npm test
```

All 48 tests pass.

## API overview

| Method | Path | Who |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Anyone |
| POST, GET | /api/clubs | Logged in |
| POST | /api/clubs/join | Logged in |
| POST | /api/clubs/:clubId/join-code | Officer |
| GET | /api/clubs/:clubId/members | Officer |
| DELETE | /api/clubs/:clubId/members/:userId | Officer |
| POST, GET | /api/clubs/:clubId/events | Officer (create), member (list) |
| PUT, DELETE | /api/clubs/:clubId/events/:eventId | Officer |
| POST, GET | /api/clubs/:clubId/events/:eventId/tasks | Officer (create), member (list) |
| GET | /health | Anyone |

## Deployment

Hosted on Render: a PostgreSQL database, a Web Service (root `server`), and a Static Site (root `client`). Merging to `main` redeploys automatically.

- API variables: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`
- Static site variable: `VITE_API_URL`
- Static site rewrite: `/*` to `/index.html`

## Troubleshooting

- **Database connection error:** check `DATABASE_URL` (user, password, port, database name) and that PostgreSQL is running.
- **Server crashes on start:** read the first lines of the error. Usually a missing file, a missing `module.exports`, or a duplicate `require`.
- **CORS error in the browser:** `CLIENT_URL` must exactly match the address the React app is served from, with no trailing slash.
- **Pages show "Not Found" after refreshing (hosted):** add the Static Site rewrite from `/*` to `/index.html`.
- **Hosted app is slow on first load:** the free server sleeps when idle and takes about a minute to wake.
- **Frontend still calls localhost:** `VITE_API_URL` was missing at build time. Set it and redeploy.

## Known limitations

- The API supports editing and deleting events, but the interface has no buttons for that yet.
- An event page only finds events that are still upcoming.
- Tasks can be created and viewed, but not yet marked complete.
- The free database on Render expires after 30 days.

## Planned enhancements

- My Tasks page and marking tasks complete (US-6)
- Links and notes on events (US-7) and comments (US-8)
- Email reminders for due tasks (US-9)
- Archive past events and search (US-10)
- Automated test and deploy pipeline with GitHub Actions