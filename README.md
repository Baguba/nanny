# Adera — አደራ

**A two-sided marketplace connecting Ethiopian families with verified nannies & housemaids.**
Bookings, escrow-style ETB payments with automatic approval, messaging, favourites, reviews,
availability management, reverse job posts, admin verification, safety reporting, and a full
trust console — in one monorepo.

---

## Quick start

```bash
# 1. Install everything (workspaces: apps/web + packages/*)
npm install

# 2. Start Postgres
docker compose up -d          # or point DATABASE_URL at your own Postgres 16

# 3. Create schema + seed rich demo data (12 caregivers, bookings, reviews, jobs, reports…)
npm run db:push
npm run db:seed

# 4. Run the app
npm run dev                   # http://localhost:3000
```

### Demo accounts (password `Password123!`)

| Role | Email | What you can do |
|---|---|---|
| Parent | `daniel@example.com` | Search, book, pay, review, post jobs, message |
| Caregiver | `hanna.tesfaye@example.com` | Requests, availability, jobs, earnings, reviews |
| Caregiver (pending) | `eyob.worku@example.com` | See the verification gate from the inside |
| Admin | `admin@adera.et` | Trust console: verifications, users, reports, payments, metrics |

Email verification links and reset tokens are printed to the **server console** in dev
(and queued in the `EmailOutbox` table, viewable at `/admin/emails`).

## Monorepo layout

```
packages/
  database/   Prisma schema · client singleton · seed script
  core/       PURE domain logic + unit tests:
              booking-conflict engine, booking state machine,
              ETB money/fee math, RBAC matrix, profile completeness
  validation/ Every zod schema shared by client forms & server actions
  ui/         Server-safe brand primitives + zero-dependency SVG charts
apps/web/     Next.js 15 App Router
  src/server/
    auth/      sessions (opaque hashed tokens), password scrypt, guards
    services/  business orchestration (bookings, payments, search, …)
    actions/   server actions = thin controllers over services
  src/app/     marketing · auth · onboarding · dashboard · admin · api
```

**Layering rule:** UI → server actions → services → (`core` pure rules + Prisma).
Nothing above `services` touches Prisma directly; nothing inside `core` touches I/O.

## Product flows

| Flow | How it works |
|---|---|
| **Booking** | Parent requests → server checks caregiver weekly availability, time-off blocks, and existing commitments (**conflict engine in `core`, enforced server-side**) → caregiver accepts → parent pays → booking auto-approves on gateway callback → session start/complete → payout scheduled (+24h) → review opens |
| **Payments (auto-approval)** | `payments.service.ts` adapts a PSP. In dev `MOCK_PAYMENTS=true` simulates Telebirr/Chapa and instantly fires the same signed webhook a real gateway would hit (`POST /api/webhooks/payments`). Success ⇒ payment `SUCCEEDED` + booking `PAID` atomically (idempotent claim) |
| **Escrow semantics** | Payout row is created when money lands; released after completion (or via `/admin/payments`, or cron `/api/health?release=1`) |
| **Verification** | Caregiver submits ID + education docs → docs land in admin queue → approving both is a hard precondition for `VERIFIED` (enforced in `decideVerification`) → only then does the profile appear in public search/sitemap |
| **Privacy tiers** | Public: first name + last initial, sub-city, rate, rating. Private (owner/admin only): documents, exact address, phone, bank details — served through ACL route `/api/files/[...path]` |
| **Safety reporting** | Report dialog on profiles/bookings/messages/jobs → severity-tagged queue in admin → triage states + audit log; disputes pause the payment lifecycle |
| **Auditability** | `logAudit()` wraps every moderation action: verification decisions, document decisions, suspensions, payouts, job closures |

## Tests

```bash
npm run test        # vitest — pure-domain suites in packages/core/tests
```

Covers: conflict engine (overlap/adjacency/blocked/outside-availability/midnight-span),
booking state machine (happy path + illegal transitions + refund side-effect),
money rounding & fees, profile completeness gates, RBAC matrix, privacy helpers.

## Environment variables

See `.env.example`. Key ones:

- `DATABASE_URL` — Postgres 16 connection string
- `MOCK_PAYMENTS` — `true` simulates the gateway (never true in production)
- `PAYMENT_WEBHOOK_SECRET` — shared secret for PSP callbacks
- `UPLOAD_DIR` — private document storage root (never web-served directly)
- `APP_URL` — absolute URL used in emails/canonicals

## Production notes (the honest list)

- **Search** filters in DB, ranks in memory — fine for tens of thousands of verified caregivers;
  move ranking into SQL/pg_trgm or OpenSearch as volume grows.
- **Messaging** polls every 8s; swap in SSE/WebSocket behind the same service boundary.
- **Rate limiting** is per-instance memory; put Redis behind `rateLimit()`.
- **Payout release** runs lazily via admin button + health endpoint; schedule the endpoint with cron.
- **i18n** dictionary pattern lives in `src/lib/i18n.ts` (en + partial am); wire `next-intl` when
  full Amharic coverage lands.
