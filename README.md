# Fitness Challenge Tracker (FCT)

A three-tier full-stack web application for logging fitness activities, joining time-boxed challenges, tracking progress against targets, and competing on live leaderboards — with achievement badges, in-app notifications, and a protected administrator portal.

> Fitness tracking information provided by this application is for motivational purposes only and does not constitute medical advice or diagnosis.

## Stack and architecture

| Layer | Implementation |
| --- | --- |
| Presentation | React 19 + Vite SPA (`client/`), responsive light UI, toast feedback |
| Application | Node.js + Express 5 REST API (`server/`), JWT auth, validation, progress engine, notifications |
| Database | Relational SQLite file (`server/data/fct.db`) via Node's built-in `node:sqlite`, FK/CHECK/UNIQUE constraints |

SQLite is used as the relational engine so the project runs anywhere with zero database services; every query lives in `server/repositories/`, so moving to PostgreSQL/MySQL means replacing that layer only. The view uses `VITE` only as a bundler; the API is a separate process. Deployment on Vercel is preconfigured — see [Deploy to Vercel](#deploy-to-vercel).

```
client/                 React SPA
  src/
    components/         Layout, shared UI primitives
    context/            Auth + toast providers
    pages/              Dashboard, Activities, Challenges, Leaderboard,
                        Achievements, Profile, Admin, auth screens
server/
  db/                   Connection, schema, seed activity types + first admin
  repositories/         All SQL (users, activities, challenges, participation, ...)
  services/             Business rules: auth, activity, challenge, progress,
                        achievements, notifications, admin
  routes/               REST endpoints grouped by domain
  middleware/           JWT auth + RBAC, centralized error handling
  scripts/              Smoke test, demo seeder
```

## Run it

Requires Node.js 22.5+ (developed on Node 24, which includes `node:sqlite`).

```bash
npm install
cp .env.example .env      # optional; defaults work for local development
npm run seed              # demo participants, challenges and activities
npm run dev               # API on :4000 + Vite on :5173
```

Production:

```bash
npm run build
npm start                 # serves API and built SPA on http://localhost:4000
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Participant | `ava@fct.local` | `Demo@1234` |
| Participant | `marcus@fct.local` | `Demo@1234` |
| Administrator | `admin@fct.local` | `Admin@12345` |

Change `JWT_SECRET` and `ADMIN_PASSWORD` before deploying. The admin account is created only when the database contains no administrators.

## Deploy to Vercel

The repo already contains the deployment wiring:

| File | Purpose |
| --- | --- |
| `vercel.json` | Builds the SPA to `dist`, routes `/api/*` to the Express function, falls back to `index.html` for client routes |
| `api/index.js` | Serverless entry point that exports the existing Express app |
| `package.json` → `engines.node` | Pins Node.js 24, whose built-in `node:sqlite` the API depends on |

1. Push this repository to GitHub, then import it at [vercel.com/new](https://vercel.com/new) (no framework preset needed — `vercel.json` sets the build).
2. Add the environment variables below in **Project → Settings → Environment Variables**.
3. Deploy. `https://<project>.vercel.app` serves the SPA and `https://<project>.vercel.app/api/health` confirms the API.

| Variable | Required | Value |
| --- | --- | --- |
| `JWT_SECRET` | yes | Long random string; tokens signed with the dev default are not safe |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | recommended | Credentials for the first administrator created on a fresh database |
| `EXPOSE_RESET_TOKEN` | recommended | `true` until email delivery exists, otherwise password recovery cannot return a token |
| `DB_FILE` | no | Leave unset — on Vercel the database is created at `/tmp/fct.db` |
| `BCRYPT_ROUNDS`, `JWT_EXPIRES_IN`, `RESET_TOKEN_TTL_MINUTES` | no | Defaults are fine |

### Vercel data limitation

Vercel Functions have a read-only filesystem apart from `/tmp`, and `/tmp` is per-instance and discarded when an instance is recycled. So on Vercel the SQLite file is created and seeded fresh in `/tmp`: the app is fully functional, but registration, activities and challenges can disappear after the project has been idle, and concurrent instances do not share a database.

That is acceptable for a demo/evaluation deployment. For persistent data, either deploy the same code on a host with a persistent disk (Render, Railway, Fly.io, a VPS with `npm start`) or replace `server/repositories/*` with a managed PostgreSQL/MySQL adapter — all SQL is isolated there, and services call those functions only.

## Functional coverage

- **Accounts** — registration with unique email, bcrypt password hashing, JWT login/logout for participants and administrators, profile editing (name, age), password change, and single-use password reset tokens.
- **Activities** — full CRUD for Walking, Running, Cycling, Workout with validation, ownership checks, duplicate rejection, and automatic progress recalculation on every create/update/delete.
- **Challenges** — discovery with computed phase, join validation (Open status, date window, no duplicate participation), personal progress and remaining distance.
- **Progress engine** — sums non-duplicate activity distance inside each challenge's `Start_Date..End_Date` window, persists it on `PARTICIPATION`, and marks participants Completed at target. Completed rows keep recalculating so deleting a record does not leave inflated progress.
- **Leaderboard** — ranked desc by progress with ties broken by join date, recalculated live and polled by the UI.
- **Achievements** — rule-based and idempotent: first activity, 10 activities, 100 km, 500 km, and challenge completed.
- **Notifications** — registration, joining, achievements, completion, and account status changes. Persistence failures are caught and logged so they never roll back the activity or challenge that triggered them.
- **Admin portal** — role-gated analytics (users, active challenges, participation, activity totals), challenge create/edit/close/reopen with date validation, account activation/deactivation, and system-wide activity inspection with filters.

## API overview

All endpoints are under `/api`; protected requests use `Authorization: Bearer <jwt>`.

| Method & path | Access | Purpose |
| --- | --- | --- |
| `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` | public | Account and session lifecycle |
| `GET /auth/me` | any signed-in | Session restoration |
| `POST /auth/forgot-password`, `POST /auth/reset-password` | public | Password recovery |
| `GET/PATCH /profile`, `PUT /profile/password` | participant | Profile and credential management |
| `GET /dashboard` | participant | Aggregated dashboard data |
| `GET/POST /activities`, `PUT/DELETE /activities/:id` | participant | Activity CRUD |
| `GET /challenges`, `GET /challenges/mine` | participant/admin | Discovery and joined challenges |
| `GET /challenges/:id`, `GET /challenges/:id/leaderboard` | any signed-in | Detail and rankings |
| `POST /challenges/:id/join` | participant | Join with validation |
| `GET /achievements` | participant | Earned and available badges |
| `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` | participant | In-app notifications |
| `GET /activity-types` | any signed-in | Activity catalogue |
| `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id/status` | admin | Analytics and account moderation |
| `GET/POST /admin/challenges`, `PUT /admin/challenges/:id`, `PATCH /admin/challenges/:id/status` | admin | Challenge management |
| `GET /admin/challenges/:id/participants`, `GET /admin/records/activities` | admin | Records inspection |

Errors return `{ "error": { "message": "..." } }` with appropriate 400/401/403/404/409/500 status codes.

## Notable decisions

- **Progress metric is kilometres.** `CHALLENGE.Target` is interpreted as km, matching `FITNESS_ACTIVITY.Distance`; distance-based types require a positive distance, while workouts may log zero. This keeps one target column usable across all challenge types.
- **Duplicates are structural.** A `UNIQUE(user_id, activity_type, date, duration, distance, calories)` constraint plus a service-level check stops identical records from counting twice.
- **Date windows are inclusive** and stored as ISO `YYYY-MM-DD` text so lexicographic comparison is chronological.
- **Password reset in development.** No email provider is configured, so the reset token is returned by the API (`EXPOSE_RESET_TOKEN=true`) and shown on the recovery screen. In production, wire an email service and set `EXPOSE_RESET_TOKEN=false`.
- **Extensibility.** Add an activity type with an `activity_types` row; add a badge by appending a rule to `ACHIEVEMENT_RULES` in `server/services/achievementService.js`.

## Verification

```bash
npm run test:api   # 16 end-to-end checks against a throwaway database
npm run build      # production client build
```
