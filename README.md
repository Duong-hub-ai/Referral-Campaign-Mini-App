# Referral Campaign Mini-App

A small internal SaaS-style application for managing referral campaigns: create campaigns with referrer/referee rewards, assign referrers with unique referral links, track visits and signups through a public landing page, qualify referrals, and review/pay out the resulting rewards.

The app has three faces:

- **Admin dashboard** — campaigns, referrers, referrals, reward review queue.
- **Referrer portal** — referrers log in to grab their links and track their rewards.
- **Public landing page** — `/r/{campaignSlug}/{referralCode}` where referred users sign up.

## Tech stack

| Layer    | Technology |
| -------- | ---------- |
| Frontend | Nuxt 4, TypeScript, Tailwind CSS v4 (mobile-first, responsive) |
| Backend  | NestJS 11, TypeScript, Prisma ORM |
| Database | SQLite (local dev) / PostgreSQL (docker-compose) |
| Auth     | JWT (roles: `ADMIN`, `REFERRER`), bcrypt password hashing |
| Email    | nodemailer → MailHog (docker-compose) |
| Validation | class-validator + global `ValidationPipe` |
| API docs | Swagger (`http://localhost:3001/docs`) |
| Tests | 19 Jest unit tests + supertest e2e suite |
| CI | GitHub Actions (backend tests, frontend build, Docker builds) |

## Repository layout

```
referral-campaign-mini-app/
  package.json        Root scripts: install, run, build, test everything from here
  backend/            NestJS API (feature-based modules, Prisma)
  frontend/           Nuxt 4 dashboard + portal + public landing page
  docker-compose.yml  Postgres + MailHog + backend + frontend
  .github/workflows/  CI pipeline
  README.md
```

---

## Quick start (local, no Docker)

Prerequisites: **Node.js 20+** and **npm**.

Everything can be driven from the **repository root**:

```bash
npm run setup    # installs root + backend + frontend deps, migrates + seeds the db
npm run dev      # starts backend (:3001) and frontend (:3000) together
```

That's it. Open **http://localhost:3000** and log in:

| Account | Email | Password |
| ------- | ----- | -------- |
| Admin | `admin@example.com` | `admin123` |
| Referrer (Alice) | `alice@example.com` | `referrer123` |
| Referrer (Marco) | `marco@example.com` | `referrer123` |

Seeded public referral links such as [`/r/spring-promo/alice2026`](http://localhost:3000/r/spring-promo/alice2026) work without login.

> Email notifications are sent via SMTP to `localhost:1025`. Without a local SMTP server (e.g. MailHog) they are skipped with a logged warning — signups never fail because of email.

## Quick start (Docker Compose)

Prerequisite: **Docker** with the Compose plugin.

```bash
npm run docker:up      # or: docker compose up --build
```

This starts:

| Service | URL | Notes |
| ------- | --- | ----- |
| frontend | http://localhost:3000 | Nuxt app |
| backend | http://localhost:3001 | NestJS API + Swagger at `/docs` |
| postgres | localhost:5432 | persisted in a named volume |
| mailhog | http://localhost:8025 | inbox UI showing all sent notification emails |

The backend container syncs the PostgreSQL schema on boot and seeds demo data (`SEED_ON_BOOT=true`). The same login accounts as above apply.

---

## Available commands

### Root (`referral-campaign-mini-app/`)

One-command workflows for the whole monorepo:

| Command | What it does |
| ------- | ------------ |
| `npm run setup` | Full first-time setup: installs all dependencies + migrates + seeds the database |
| `npm run install:all` | Installs dependencies for root, `backend/` and `frontend/` |
| `npm run dev` | **Runs backend and frontend together** (colored, prefixed logs via `concurrently`) |
| `npm run dev:backend` | Runs only the backend in watch mode (http://localhost:3001) |
| `npm run dev:frontend` | Runs only the frontend dev server (http://localhost:3000) |
| `npm run build` | Production-builds backend and frontend |
| `npm run build:backend` | Production-builds only the backend (`backend/dist`) |
| `npm run build:frontend` | Production-builds only the frontend (`frontend/.output`) |
| `npm start` | Runs both production builds (backend `dist` + frontend preview) |
| `npm test` | Runs the backend unit tests (19 tests) |
| `npm run test:e2e` | Runs the backend e2e suite (isolated SQLite test db) |
| `npm run test:all` | Unit tests + e2e tests |
| `npm run db:setup` | Applies Prisma migrations and seeds (same as backend `prisma migrate dev`) |
| `npm run db:seed` | Reseeds demo data (wipes and recreates) |
| `npm run db:studio` | Opens Prisma Studio (visual database browser) |
| `npm run docker:up` | `docker compose up --build` (foreground) |
| `npm run docker:up:detached` | `docker compose up --build -d` (background) |
| `npm run docker:down` | Stops and removes the compose containers |
| `npm run docker:reset` | Stops containers **and deletes the Postgres volume** (fresh database) |

### Backend (`backend/`)

| Command | What it does |
| ------- | ------------ |
| `npm install` | Install backend dependencies |
| `npm run start:dev` | Dev server with watch mode on http://localhost:3001 (Swagger at `/docs`) |
| `npm run start` | Single run without watch |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled build (`node dist/main`) |
| `npm test` | Unit tests (qualify/signup rules, fraud checks, reward lifecycle) |
| `npm run test:e2e` | End-to-end API tests against an isolated `prisma/test.db` |
| `npm run prisma:generate` | Regenerate the Prisma Client after schema changes |
| `npm run prisma:migrate` | `prisma migrate dev` — create/apply migrations (+ runs the seed) |
| `npm run prisma:seed` | Reseed demo data (idempotent: wipes first) |
| `npx prisma migrate dev --name <name>` | Create a new named migration after editing `schema.prisma` |
| `npx prisma studio` | Visual database browser |
| `npx prisma db push --schema prisma/schema.postgres.prisma` | Sync the Postgres variant schema (used inside Docker) |

### Frontend (`frontend/`)

| Command | What it does |
| ------- | ------------ |
| `npm install` | Install frontend dependencies (also runs `nuxt prepare`) |
| `npm run dev` | Dev server with HMR on http://localhost:3000 |
| `npm run build` | Production build to `.output/` |
| `npm run preview` | Serve the production build locally |

### Docker (from the root)

| Command | What it does |
| ------- | ------------ |
| `docker compose up --build` | Build images and start postgres + mailhog + backend + frontend |
| `docker compose up --build -d` | Same, detached |
| `docker compose logs -f backend` | Follow backend logs |
| `docker compose down` | Stop and remove containers (keeps the database volume) |
| `docker compose down -v` | Stop and remove containers **and** the database volume |
| `docker build ./backend -t referral-backend` | Build only the backend image |
| `docker build ./frontend -t referral-frontend` | Build only the frontend image |

---

## Environment variables

Backend (`backend/.env`, example committed as `.env.example`):

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `DATABASE_URL` | `file:./dev.db` | SQLite file or PostgreSQL connection string |
| `PORT` | `3001` | API port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin |
| `JWT_SECRET` | `dev-secret-change-me` | JWT signing secret |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `SMTP_HOST` / `SMTP_PORT` | `localhost` / `1025` | SMTP server (MailHog in compose) |
| `MAIL_FROM` | `Referral Campaigns <no-reply@referral.local>` | Sender address |

Frontend:

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `NUXT_PUBLIC_API_BASE` | `http://localhost:3001` | API base used by the browser |
| `NUXT_PUBLIC_API_BASE_SSR` | _(empty)_ | Optional API base for SSR (e.g. `http://backend:3001` in compose) |

## Database, migrations & seed

- Local dev uses **SQLite** (`backend/prisma/schema.prisma`); the Docker image uses **PostgreSQL** (`backend/prisma/schema.postgres.prisma`). The two files define identical models — enum-like values are strings in both so the generated Prisma Client is identical and application code never branches on the engine. **Keep both files in sync when changing models.**
- Migrations live in `backend/prisma/migrations/` and apply to the SQLite flow (`npm run db:setup` from the root). The Docker backend syncs its schema with `prisma db push` on boot.
- The seed (`npm run db:seed`) creates 2 campaigns, 4 referrers, 3 login users, 27 visits (8 unique visitors), 6 referrals, and rewards in all three lifecycle states (`PENDING`, `APPROVED`, `PAID`).

## Tests

```bash
npm test           # from the root: 19 backend unit tests
npm run test:e2e   # from the root: full API flow e2e suite
npm run test:all   # both
```

- **Unit tests** cover the core business logic with a mocked database: qualification rules (missing referral, double-qualify, reward creation + notification), signup rules (paused campaign, invalid link, self-referral, disposable email), fraud checks (velocity limit → 429), and reward lifecycle transitions (only `PENDING → APPROVED → PAID`).
- **E2E suite** (`backend/test/referral-flow.e2e-spec.ts`) runs the real HTTP stack against an isolated SQLite database (`prisma/test.db`, recreated each run): login + 401/403 protection → create campaign → add referrer → resolve public link (visit tracking) → fraud rejections → signup → qualify → reward approve/pay → stats → pagination → pausing blocks signups.
- **CI** (`.github/workflows/ci.yml`) runs backend build + unit + e2e tests, the frontend production build, and both Docker image builds on every push/PR.

## API overview

Swagger UI with full schemas and a Bearer-token authorize button: **http://localhost:3001/docs**.

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| POST | `/auth/login` | public | Log in, returns JWT + user |
| GET | `/auth/me` | any user | Current user profile |
| GET | `/campaigns` | admin | List campaigns |
| POST | `/campaigns` | admin | Create campaign |
| GET | `/campaigns/:id` | admin | Campaign details |
| PATCH | `/campaigns/:id` | admin | Update campaign (e.g. pause/reactivate) |
| GET | `/campaigns/:id/stats` | admin | KPI stats (visits, unique visitors, signups, qualified, conversion) |
| GET | `/campaigns/:id/referrers` | admin | Referrers (paginated, `?search=`) |
| POST | `/campaigns/:id/referrers` | admin | Add referrer (generates unique code) |
| GET | `/campaigns/:id/referrals` | admin | Referrals (paginated, `?status=&search=`) |
| GET | `/referrals/:slug/:code` | public | Resolve link, records visit + visitor fingerprint |
| POST | `/referrals/:slug/:code/signup` | public | Sign up (validated + fraud-checked) |
| POST | `/admin/referrals/:id/qualify` | admin | Qualify referral → creates `PENDING` reward |
| GET | `/admin/rewards` | admin | Reward review queue (paginated, `?status=&search=`) |
| POST | `/admin/rewards/:id/approve` | admin | `PENDING → APPROVED` |
| POST | `/admin/rewards/:id/pay` | admin | `APPROVED → PAID` |
| GET | `/me/portal` | referrer | Own campaigns, links, funnel stats, rewards |

### Business rules enforced

- Signups rejected for missing campaigns (404) and paused campaigns (409).
- A referral link only resolves when slug + code are valid **and** the referrer is assigned to that campaign.
- Anti-fraud on signup: self-referral (400), disposable email domains (400), velocity limit of 10 signups/hour per link (429), duplicate email per campaign (409).
- Qualifying a missing referral → 404; qualifying twice → 409. Qualification + reward creation run in one transaction.
- Reward lifecycle transitions are strict: only `PENDING → APPROVED → PAID`; anything else → 409.
- Admin endpoints require an `ADMIN` JWT (401 without token, 403 for wrong role); the portal requires a `REFERRER` JWT.
- All stats (visits, unique visitors, signups, qualified, conversion rate) are computed from stored rows — nothing is hardcoded.

## Architecture notes

### Backend

- **Feature-based modules** (`auth`, `campaigns`, `referrers`, `referrals`, `rewards`, `notifications`): thin controllers, business logic in services, class-validator DTOs on every input.
- **Global guards**: `JwtAuthGuard` (everything requires auth unless `@Public()`) + `RolesGuard` (`@Roles('ADMIN')` etc.). The decorators live in `common/`.
- **Global `ValidationPipe`** (`whitelist` + `forbidNonWhitelisted` + `transform`) and a **Prisma exception filter** mapping known database errors to friendly 409/404 responses.
- **`FraudService`** isolates anti-fraud rules so `ReferralsService` stays readable; **`NotificationsService`** sends fire-and-forget emails (a lost email never loses a signup); **`RewardsService`** owns the reward lifecycle and accepts a transaction client for atomic qualification.
- **Unique visitors** are tracked with an anonymous SHA-256 fingerprint of IP + user agent (first 16 hex chars) stored on each visit — no cookies, no PII.
- **Pagination** is a shared `PaginationQuery` DTO (`page`, `limit`, `search`) returning a consistent `{ items, total, page, limit, totalPages }` envelope.

### Frontend

- **Pages stay thin**; rendering and mutation logic live in focused components (`CampaignTable`, `CampaignForm`, `CampaignStatsCards`, `ReferrerList`, `ReferralTable`, `RewardTable`, `PublicReferralSignupForm`, plus shared `StatusBadge`, `EmptyState`, `LoadingState`, `ErrorAlert`, `BaseModal`, `PaginationControls`).
- **Auth** is cookie-based (`useAuth`): the JWT + user profile live in cookies so SSR and client navigation both work; the `auth` route middleware redirects anonymous users to `/login` and enforces per-page roles.
- **`useFetch` for page data** with reactive `query` params (pagination, filters, debounced search re-fetch automatically); **`$fetch` for mutations** (create, qualify, approve, pay, login, signup).
- All lists handle **loading / empty / error / success** states, including "no results match your filters" variants; in-flight actions are disabled.
- The public landing page and login use a minimal layout without admin navigation.

### Mobile responsive design

The UI is built mobile-first with Tailwind breakpoints (`sm` ≥ 640px, `md` ≥ 768px, `lg` ≥ 1024px). Every admin and portal screen is usable on a phone without horizontal page scrolling.

| Area | Mobile behavior (< `md`) | Desktop behavior (≥ `md`) |
| ---- | ------------------------ | ------------------------- |
| **Navigation** | Hamburger menu in the header; links and logout stack in a slide-down panel | Horizontal nav with email + logout inline |
| **Page headers** | Title and primary actions stack vertically; buttons are full-width with 40px min touch height | Title and actions sit on one row |
| **Data tables** | Card lists (`.mobile-card-list`) with labels, full-width action buttons, and `break-all` for emails/links | Standard tables inside `overflow-x-auto` wrappers |
| **KPI stats** | Single-column stat cards | 2 columns (`sm`), 4 columns (`lg`) |
| **Filters & tabs** | Horizontally scrollable `.scroll-tabs` row (rewards status, referral filters) | Wrapped inline tabs |
| **Search toolbars** | Full-width search inputs above action buttons | Compact inline search + button |
| **Modals** | Bottom sheet style (`items-end`, rounded top corners, max 92dvh) | Centered dialog |
| **Pagination** | Stacked: page info above prev/next buttons | Single row |
| **Forms** | Single-column reward fields; stacked radio groups | Two-column reward type/value grids |
| **Public pages** | Login and referral signup use the `public` layout with comfortable padding on small screens | Same content, wider max-width |

**How to test mobile layout locally:**

```bash
npm run dev          # from the repo root
```

Then open http://localhost:3000 and either:

1. Resize the browser below 768px wide, or
2. Use DevTools device emulation (e.g. iPhone 14, Pixel 7).

Pages to spot-check: `/login`, `/campaigns`, `/campaigns/:id` (referrers + referrals toolbars), `/rewards`, `/portal`, `/r/spring-promo/alice2026`.

Shared responsive utilities live in `frontend/app/assets/css/main.css` (`.mobile-card-list`, `.scroll-tabs`, overflow guards).

## Assumptions

- **Referrers are global** — one person, one referral code, reused across campaigns.
- **One signup per email per campaign**, enforced with a unique constraint.
- **Conversion rate** = signups / visits.
- A paused campaign still resolves its links (visitors see a friendly "paused" notice) but records no visits and accepts no signups.
- Reward values are interpreted by type: `CREDIT`/`CASH` in dollars, `DISCOUNT` in percent; `NONE` forces value `0`.
- Reward review (approve/pay) is a manual admin action; "paying" only records state — there is no real payout integration.

## Trade-offs

- **Two Prisma schema files** (SQLite for local dev, PostgreSQL for Docker) instead of forcing Postgres everywhere: keeps `npm run setup` working with zero local infrastructure. The duplication is mitigated by keeping enum-like values as strings in both.
- **Root scripts use `--prefix` + `concurrently`** rather than npm workspaces: no dependency hoisting surprises for Nest/Nuxt tooling, and each app keeps a fully standalone `node_modules`.
- **The Docker backend uses `prisma db push` on boot** rather than versioned Postgres migrations — acceptable for a demo, not for production data.
- **JWT in a cookie readable by JS** (not httpOnly) keeps the SSR/client implementation simple; a production app would use httpOnly cookies or a BFF.
- **Anti-fraud is intentionally basic**: a static disposable-domain list, IP+UA fingerprinting (shared NAT/devices collide), and a fixed velocity limit. Real systems use maintained lists, device fingerprinting, and scoring.
- **Field-level validation is mirrored client-side**; server validation errors surface in a single alert rather than being mapped back to fields.
- **No global frontend store**: page-level `useFetch` + targeted `refresh()` is sufficient at this scale.
- **Email templates are plain text** sent fire-and-forget; no queue, retries, or delivery tracking.

## Next steps

1. Refresh tokens / httpOnly session cookies and a user-management UI.
2. Versioned Postgres migrations (`prisma migrate deploy`) and a single-schema setup once SQLite is dropped.
3. Real payout integration (Stripe/PayPal) behind the reward `PAID` transition.
4. Webhooks + CRM sync on signup/qualification events.
5. Stronger anti-fraud: maintained disposable-domain feeds, device fingerprinting, anomaly scoring.
6. Observability: structured logging, metrics, tracing, error reporting.

## Out of scope

Intentionally not implemented to keep the project focused: real payment/payout providers, CRM integrations, webhooks, multi-level referral trees, advanced anti-fraud/device fingerprinting, password reset & user management flows, and production deployment concerns (TLS, secrets management, scaling, monitoring).
