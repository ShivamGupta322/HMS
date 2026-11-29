# HMS 360 – Admin Dashboard

A full-stack hospital admin dashboard: a NestJS + Prisma + PostgreSQL API and a React (Vite) + TypeScript frontend, built from the *Dashboard v1* Figma design.

![Dashboard](docs/dashboard.jpg)

| Layer    | Stack |
|----------|-------|
| Backend  | Node.js, TypeScript, NestJS 11, Prisma 6, PostgreSQL 16, JWT, Swagger, Jest |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Recharts |

---

## Quick start

**Prerequisites:** Node.js 20+, npm, Docker (only for the database, or for the full Docker setup).

### 1. Database

```bash
docker compose up -d db
```

This starts PostgreSQL on `localhost:5432` (user / password / db: `hms`). To use your own Postgres, change `DATABASE_URL` in `backend/.env` instead.

### 2. Backend

```bash
cd backend
cp .env.example .env          # then set JWT_SECRET to a long random string
npm install
npx prisma migrate deploy     # create the tables
npm run seed                  # 2 hospitals of demo data
npm run start:dev             # http://localhost:4000
```

- API base: `http://localhost:4000/api/v1`
- Swagger: **http://localhost:4000/api/docs** (log in with `POST /auth/login`, click **Authorize**, paste the `accessToken`)

### 3. Frontend

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000/api/v1
npm install
npm run dev                   # http://localhost:5173
```

### Demo logins

| Hospital | Email | Password |
|---|---|---|
| CityCare Hospital | `admin@citycare.test` | `Admin@123` |
| GreenValley Medical Center | `admin@greenvalley.test` | `Admin@123` |

Log in as each one to see that the numbers are different.

### Everything in Docker (optional)

```bash
docker compose --profile full up -d --build
```

This runs Postgres, the API (on http://localhost:4000; it applies migrations and seeds demo data on start) and the frontend on http://localhost:5173. Settings come from an optional root `.env` (see `.env.example`).

### Tests

```bash
cd backend
npm test
```

---

## Deployment

### Option A: one server with Docker Compose

Any Linux server with Docker works (DigitalOcean, AWS Lightsail/EC2, Hetzner, …). 1 GB RAM is enough.

```bash
curl -fsSL https://get.docker.com | sh                 # install Docker
git clone https://github.com/ShivamGupta322/HMS.git && cd HMS
cp .env.example .env                                     # then edit .env (below)
docker compose --profile full up -d --build
```

In `.env`, set:

| Variable | Value |
|---|---|
| `POSTGRES_PASSWORD` | a strong password |
| `JWT_SECRET` | a long random string, e.g. `openssl rand -hex 32` |
| `FRONTEND_URL` | `http://<server-ip>:5173` |
| `PUBLIC_API_URL` | `http://<server-ip>:4000/api/v1` |

Then open ports **5173** and **4000** in the server's firewall / security group. To update later, run `git pull && docker compose --profile full up -d --build`.

- `PUBLIC_API_URL` is built into the frontend bundle, so rebuild (`--build`) after changing it.
- Postgres is bound to `127.0.0.1` only, so it isn't reachable from the internet.
- `SEED_ON_START=true` resets the demo data on every API restart, which keeps the dates fresh for a demo. Set it to `false` to keep data between restarts.
- For a domain with HTTPS, put a reverse proxy such as Caddy in front of ports 5173 and 4000, and use the `https://` URLs in `.env`.

### Option B: free managed hosting (no server)

Neon (database) + Render (API) + Vercel (frontend), all on free plans. Sign in to each with GitHub.

1. **Database (Neon):** create a project at [neon.tech](https://neon.tech). On the dashboard, click **Connect**, turn **Connection pooling off** (Prisma migrations need a direct connection), and copy the `postgresql://…?sslmode=require` string.
2. **API (Render):** in [Render](https://dashboard.render.com), choose **New → Blueprint** and pick this repo. Render reads [`render.yaml`](render.yaml) and asks for two values:
   - `DATABASE_URL`: the Neon string from step 1
   - `CORS_ORIGIN`: the frontend URL you'll get in step 3. If you don't know it yet, enter `https://hms-dashboard.vercel.app` and fix it in step 4.

   `JWT_SECRET` is generated for you. The first deploy builds `backend/Dockerfile`, runs the migrations, seeds the demo data and starts the API. Check `https://<your-api>.onrender.com/health` returns `{"status":"ok"}`, and Swagger is at `/api/docs`.
3. **Frontend (Vercel):** in [Vercel](https://vercel.com/new), import this repo and set **Root Directory** to `frontend` (Vercel detects Vite). Add the environment variable `VITE_API_URL=https://<your-api>.onrender.com/api/v1`, then deploy.
4. **Connect them:** in Render, open the service → **Environment** and set `CORS_ORIGIN` to your exact Vercel URL (for example `https://hms-dashboard.vercel.app`, no trailing slash). Saving redeploys the API. To allow more than one origin, separate them with commas.

Notes:

- `VITE_API_URL` is built into the bundle, so after changing it, redeploy on Vercel.
- Render's free tier sleeps after about 15 minutes idle, so the first request after that takes 30–60 seconds. Because `SEED_ON_START=true`, each wake-up also resets the demo data, which keeps its dates current. Set it to `false` to keep data between restarts.
- Both Render and Vercel redeploy automatically when you push to `main`.

---

## What's in the seed

`backend/prisma/seed.ts` is deterministic (fixed faker seeds) and creates, **per hospital**:

- 1 admin user, 7 departments, **15 doctors** (3 joined within the last 60 days), each with a profile photo (`frontend/public/doctors`) and a name that matches the gender in the photo
- **~150 patients** (150 and 145)
- **300 appointments over the last 60 days.** Every patient's first visit falls inside the window, then follow-ups come after it. There are also 12 upcoming *pending* requests.
- One transaction per completed appointment (mostly PAID, some PENDING/REFUNDED), plus patient reports for about 40% of visits

Dates are relative to the day you run the seed, so the default "last 7 days" view always has data.

---

## API

Every endpoint needs `Authorization: Bearer <token>` (except login) and accepts `from` and `to` (`YYYY-MM-DD`, inclusive, UTC). If they are omitted, the range defaults to the last 7 days.

| Endpoint | Returns |
|---|---|
| `POST /api/v1/auth/login` | JWT + user and hospital |
| `GET /api/v1/auth/me` | Current user |
| `GET /api/v1/dashboard/summary` | Patients, appointments, doctors, transaction total. Each has `value`, `previous`, `changePct` and a daily `trend` for the sparkline. |
| `GET /api/v1/dashboard/patient-stats` | New vs old patients per day, plus totals |
| `GET /api/v1/dashboard/gender-split` | Male / female count and % (always adds up to 100), with change vs the previous period |
| `GET /api/v1/dashboard/top-departments?limit=6` | Appointment count, revenue and share per department, plus totals |
| `GET /api/v1/appointments?page=&limit=&status=` | Latest appointments, paginated, with a status filter (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) |
| `GET /api/v1/appointments/requests` | Pending requests received in the range (Appointment Request card) |
| `GET /api/v1/appointments/:id` | One appointment (404 if it belongs to another hospital) |
| `GET /api/v1/doctors?page=&limit=&available=` | Doctors with department, availability and appointments in the range |
| `GET /api/v1/doctors/:id` | One doctor (404 if it belongs to another hospital) |
| `GET /api/v1/patients` | Patient Record card: patients seen in the range with their latest visit, diagnosis and department |
| `GET /api/v1/patient-reports` | Patient Reports card |

**Validation.** All of these get a `400` with a readable message:

- impossible dates (`2025-02-30`) or a wrong format
- `from` after `to`
- ranges over 366 days
- `page` / `limit` that are not positive whole numbers, or `limit` over 100
- an unknown `status`
- **any unknown query parameter**, e.g. `?hospitalId=...`

A non-UUID `:id` also gets a `400`.

---

## How the numbers are calculated

| Metric | Definition |
|---|---|
| **% change** | `(current − previous) / previous × 100`, rounded to 1 decimal. The previous period is the same number of days immediately before `from` (7 days → the 7 days before). |
| **% change when previous = 0** | `0` if the current value is also 0, otherwise **`null`**, shown as **"New"** in the UI. Growth from zero has no meaningful percentage, and showing +100% or ∞ would be wrong. |
| **Patients** | Distinct patients with an appointment in the range. |
| **Appointments** | Appointments scheduled in the range (any status). |
| **Doctors** | Headcount on the last day of the range (`joinedAt` on or before it), so it changes as doctors join. |
| **Transactions** | Sum of **PAID** transactions created in the range. |
| **New patient** | On a given day, a patient whose **first appointment ever at this hospital** falls on that day. History before the selected range is included, so someone first seen last year is "old" today. Each patient counts once per day. Everyone else seen that day is "old". |
| **Top departments revenue** | PAID transactions in the range, attributed to the department of their appointment. |

The new/old classification is a pure function (`backend/src/dashboard/patient-stats.logic.ts`). Postgres returns one row per (patient, day) with that patient's first-ever appointment day, and the function counts them.

---

## Data isolation between hospitals

An admin can only ever see their own hospital's data. This is enforced in layers:

1. **The hospital comes from the token only.** The JWT is signed with `hospitalId`. A global `JwtAuthGuard` (every route is protected unless marked `@Public()`) verifies the token and attaches `{ userId, hospitalId }` to the request. Controllers read it with `@CurrentUser()` and never from the URL, query or body.
2. **Clients can't pass a hospital in.** The global `ValidationPipe` uses `forbidNonWhitelisted`, so `?hospitalId=...` is rejected with 400 before it reaches a handler.
3. **Every query is scoped.** Every service method takes `hospitalId` as its first argument. Every Prisma `where` and every raw SQL statement filters on `hospital_id`, including both sides of joins. Raw SQL uses Prisma's tagged templates, so values are bound parameters, never string-concatenated.
4. **By-id lookups use (id AND hospitalId).** Another hospital's appointment or doctor id returns the same **404** as a missing one, so it doesn't even confirm the record exists.
5. **The cache is keyed per hospital.** The summary cache key starts with `hospitalId`.
6. **The frontend clears its cache.** On login and logout the React Query cache is cleared, so the next admin never sees the previous one's data.

`backend/src/hospital-isolation.spec.ts` tests each of these. It checks that every dashboard query binds only the caller's hospital, that cross-hospital ids return 404, that `hospitalId` in the query is rejected, that the guard ignores the URL, and that forged tokens are refused.

---

## Tests

`npm test` runs 42 unit tests in 5 suites:

- `percent-change.spec.ts`: % change maths, rounding, and the zero / both-zero cases
- `patient-stats.logic.spec.ts`: new vs old (first-ever visit, history before the range, once per day, empty days, totals)
- `hospital-isolation.spec.ts`: the isolation guarantees listed above
- `date-range.spec.ts` and `date-range-query.dto.spec.ts`: date parsing, the previous period, and validation of bad dates, ranges and pages

---

## Frontend notes

- The layout follows the Figma file row for row: KPI cards with sparklines; Appointment Request + Patients Statistics (stacked new/old bars); Patient Reports + Patient Visits (gender gauge) + Doctors; Top Departments (donut) + Patient Record; Latest Appointments (status filter + pagination). The sidebar is static.
- **One date range drives the whole page.** It is part of every widget's query key, so changing it (presets or custom dates, validated in the picker) refetches every widget.
- Every widget has its own **loading** (skeleton), **empty** ("No … in the selected dates") and **error** (message + Retry) state. A failing endpoint only affects its own card.
- A 401 from any call (e.g. expired token) logs out and returns to the login page.
- A minimal login page is included because the API requires JWT auth.

---

## Decisions

- **SQL aggregates in Postgres, not in Node.** Counts and sums use `COUNT(*) FILTER (...)`, so the current and previous periods come back in one query. Rows are never loaded into memory just to be counted.
- **`hospitalId` on every table**, with composite indexes such as `(hospital_id, scheduled_at)` and `(hospital_id, status, created_at)`. These match the dashboard's filters and keep queries for one hospital fast.
- **UTC calendar days.** Dates are inclusive days in UTC, turned into half-open `[from, to + 1 day)` intervals. The seed keeps appointments between 09:00 and 17:30 IST, so none crosses a UTC midnight.
- **Defaults instead of required dates.** `from` / `to` default to the last 7 days, but are fully validated when given.
- **Cancelled appointments count as appointments.** The brief defines "new patient" by first appointment *ever*, so all statuses are counted the same way everywhere. Excluding cancellations would be a one-line change in each query.
- **Summary cache.** The summary response is cached in memory per (hospital, from, to) for `SUMMARY_CACHE_TTL_SECONDS` (default 60; 0 turns it off).
- **Pinned to stable majors** (NestJS 11, Prisma 6, TypeScript 5.9) for a predictable setup.

## What I'd improve with more time

- **Database-level isolation:** Postgres Row-Level Security with `SET app.hospital_id` per request, or composite foreign keys `(id, hospital_id)`, so a missed `WHERE` still can't leak data.
- **Scale (millions of appointments):** a daily rollup table (`hospital_id, day, appointments, patients, revenue…`) kept up to date by a job or trigger, so the summary reads a few dozen rows instead of scanning appointments. A `first_appointment_at` column on patients instead of `MIN()` per query. Redis instead of the in-memory cache, with invalidation on writes. Range partitioning of `appointments` by month.
- **Roles and permissions:** a `role` column already exists. A `RECEPTIONIST` role would get a `@Roles()` decorator plus a `RolesGuard`, allowed on appointment endpoints but not on transaction or revenue fields. The summary would leave out `transactions` for that role.
- **Per-hospital time zones** instead of UTC days.
- Refresh tokens / httpOnly cookies instead of a token in `localStorage`. Rate-limiting on login.
- e2e tests against a real database (Testcontainers), and frontend component tests.
- The design's buttons that lead to other screens ("View All", approve request, download report) are visual only for now.
