# TASKSIO

Multi-level affiliate management platform with hierarchical account control
(Owner → Admin → Employee → Publisher → Affiliate).

## Stack

- **Next.js 16** (App Router, Turbopack) + TypeScript 5.9
- **PostgreSQL** + Drizzle ORM
- **JWT** in httpOnly cookies (`jose`) + bcrypt
- **Tailwind CSS**

## Features

- One-time owner bootstrap (token-gated, self-disabling)
- Email/password login with httpOnly session cookies + rate limiting
- Hierarchical account creation enforced by a role matrix and recursive
  subtree authorization (never trusts the client)
- Account suspension/archival with session invalidation (`sessionVersion`)
- Audit log for auth/account events
- Schema ready for offers, assignments, clicks, conversions, payments,
  withdrawals, short links, support tickets, notifications

## Local setup

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local     # Windows: Copy-Item .env.example .env.local
```

Fill in `DATABASE_URL`, `JWT_SECRET` and the `OWNER_BOOTSTRAP_*` values.
Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"      # OWNER_BOOTSTRAP_TOKEN
```

### 3. Create the database schema

```bash
npm run db:push        # quick sync for local dev
# — or —
npm run db:generate    # create SQL migrations (already committed under drizzle/)
npm run db:migrate     # apply them
```

### 4. Run

```bash
npm run dev
```

Open <http://localhost:3000/setup> and create the owner account with your
`OWNER_BOOTSTRAP_TOKEN`. After the owner exists, the setup endpoint returns
`409` and refuses further bootstraps.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint (Next core-web-vitals) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:push` | Push schema directly (dev) |
| `npm run db:generate` | Generate SQL migrations |
| `npm run db:migrate` | Apply migrations |
| `npm run db:studio` | Drizzle Studio |
| `npm run bootstrap-owner` | Create owner from CLI env vars |

## API

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/bootstrap-owner` | token | Create the first owner |
| `POST` | `/api/auth/login` | public | Sign in (sets cookie) |
| `POST` | `/api/auth/logout` | public | Clear session cookie |
| `GET` | `/api/auth/me` | session | Current user |
| `GET` | `/api/accounts` | session | Accounts in your subtree |
| `POST` | `/api/accounts` | session | Create account (matrix enforced) |
| `GET` | `/api/accounts/:id` | session | Account detail |
| `PATCH` | `/api/accounts/:id` | session | Update account |
| `GET` | `/api/health` | public | Liveness + DB probe |

## Project structure

```
middleware.ts              Route protection (edge)
src/app/                   Pages: /, /login, /setup, /dashboard
src/app/api/               Route handlers
src/lib/auth/              JWT, cookies, password, requireAuth
src/lib/permissions/       Role matrix + recursive subtree checks
src/lib/db/                Lazy Postgres client + Drizzle schema
src/lib/audit/             Audit logging (never breaks main flow)
src/lib/api/               JSON + error helpers
drizzle/                   Generated SQL migrations
scripts/                   migrate / bootstrap-owner CLI
```

## Security notes

- Secrets live only in env; `.env*` is git-ignored.
- `requireAuth()` revalidates the user in the DB and checks `sessionVersion`
  on every protected request, so suspension/archival invalidates sessions.
- Cookies are `httpOnly`, `sameSite=strict`, and `secure` in production.
- Role changes and hierarchy access are enforced server-side.
- Remove `OWNER_BOOTSTRAP_*` variables from production after creating the owner.

## Deploy

See [DEPLOYMENT.md](./DEPLOYMENT.md) for a step-by-step GitHub + Vercel + Neon
guide.
