# TASKSIO — Deployment Guide

Deploy TASKSIO on **GitHub + Vercel + Neon PostgreSQL** (all free tiers work).

---

## Prerequisites

- Node.js **20.9+** (20 or 22 LTS recommended)
- [GitHub](https://github.com/signup) account
- [Vercel](https://vercel.com/signup) account
- [Neon](https://neon.tech) account (free PostgreSQL)

---

## Part 1 — Local verification

### 1.1 Install and configure

```bash
npm install
cp .env.example .env.local     # Windows: Copy-Item .env.example .env.local
```

Generate secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"      # OWNER_BOOTSTRAP_TOKEN
```

`.env.local` should contain:

```env
DATABASE_URL=postgresql://...        # from Neon (include ?sslmode=require)
JWT_SECRET=<48+ random chars>
JWT_EXPIRES_HOURS=12
OWNER_BOOTSTRAP_TOKEN=<64 hex chars>
OWNER_BOOTSTRAP_EMAIL=you@example.com
OWNER_BOOTSTRAP_PASSWORD=<min 10 chars>
OWNER_BOOTSTRAP_NAME=Platform Owner
```

### 1.2 Create the schema

```bash
npm run db:push        # or: npm run db:migrate (uses drizzle/ migrations)
```

### 1.3 Bootstrap the owner

Either open `http://localhost:3000/setup` and paste the token, or run:

```bash
npm run bootstrap-owner
```

### 1.4 Verify the production build

```bash
npm run typecheck
npm run lint
npm run build
npm run start          # serves on http://localhost:3000
```

The build must finish with **no errors**. `next build` does not require
`DATABASE_URL` — the database client is created lazily at request time.

---

## Part 2 — Push to GitHub

`.gitignore` already excludes `node_modules`, `.next`, `.env*` and `.vercel`.

```bash
git init
git add .
git commit -m "Initial TASKSIO deployment"
git branch -M main
git remote add origin https://github.com/<you>/tasksio.git
git push -u origin main
```

> Verify `git status` does **not** list `.env.local` before pushing.

---

## Part 3 — Provision Neon PostgreSQL

1. Create a project at <https://console.neon.tech>.
2. Copy the **pooled** connection string (host contains `-pooler`).
3. Ensure it ends with `?sslmode=require`.
4. Keep it for the Vercel env vars below.

Apply migrations against Neon from your machine:

```bash
# PowerShell
$env:DATABASE_URL="postgresql://..."; npm run db:migrate
# bash
DATABASE_URL="postgresql://..." npm run db:migrate
```

---

## Part 4 — Deploy on Vercel

### 4.1 Import the repo

1. <https://vercel.com/new> → Import your GitHub repo.
2. Framework preset: **Next.js** (auto-detected).
3. Build command: `npm run build` · Install: `npm install`.

### 4.2 Environment variables

Add these under **Settings → Environment Variables** (Production + Preview):

| Key | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string |
| `JWT_SECRET` | 48+ random chars |
| `JWT_EXPIRES_HOURS` | `12` |
| `OWNER_BOOTSTRAP_TOKEN` | 64 hex chars (first deploy only) |
| `OWNER_BOOTSTRAP_EMAIL` | owner email |
| `OWNER_BOOTSTRAP_PASSWORD` | strong password |
| `OWNER_BOOTSTRAP_NAME` | display name |

### 4.3 Deploy

Click **Deploy**. On the first successful deploy:

1. Visit `https://<your-app>.vercel.app/setup`.
2. Create the owner with your bootstrap token.
3. **Delete `OWNER_BOOTSTRAP_TOKEN`, `OWNER_BOOTSTRAP_EMAIL`,
   `OWNER_BOOTSTRAP_PASSWORD`, `OWNER_BOOTSTRAP_NAME`** from Vercel and
   redeploy. The endpoint also refuses to run once an owner exists.
4. Sign in at `/login`.

---

## Part 5 — Post-deploy checklist

- [ ] `GET /api/health` returns `200` with `"db": true`
- [ ] `/dashboard` redirects to `/login` when signed out
- [ ] Login sets a `tasksio_session` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`)
- [ ] Owner account created; bootstrap env vars removed
- [ ] `/setup` returns `409` after the owner exists
- [ ] Custom domain added (Settings → Domains) and HTTPS active
- [ ] Set up Neon backups / Vercel log drains as needed

---

## Common issues

| Symptom | Fix |
| --- | --- |
| Build fails: `DATABASE_URL is not set` | Fixed — DB is lazy. If you see it at runtime, add `DATABASE_URL` to Vercel. |
| Every page redirects to `/login` | `JWT_SECRET` missing or shorter than 32 chars in the deployment env. |
| `SSL required` / connection refused | Use the Neon **pooled** URL and keep `?sslmode=require`. |
| Tables missing (`relation "users" does not exist`) | Run `npm run db:migrate` against the production `DATABASE_URL`. |
| `500` on login | Check Vercel logs; usually a wrong `DATABASE_URL`. |
| Setup says "Owner already exists" | Intended one-time guard. Use the existing owner login or reset the DB. |
| Rate limit hit while testing | Login is limited to 10 attempts/minute/IP. Wait a minute. |

---

## Operational notes

- `scripts/migrate.ts` applies everything under `drizzle/`; commit new
  migrations after `npm run db:generate`.
- The login rate limiter is in-memory and per-instance. For strict global
  limits on serverless, add Upstash Redis.
- Cookies are `secure` in production, so always test over HTTPS (Vercel does
  this automatically).
