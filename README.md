# CareLink

An on-demand marketplace that connects families with background-verified,
trained caretakers for **non-clinical** personal care: elder care,
post-surgery daily-living support, and assistance for persons with
disabilities. India-first, urban launch.

> Think "ride-hailing for trusted in-home care": a family requests help, the
> nearest verified caretaker is offered the job, and the family can follow the
> visit through check-in, session logs, live location, and checkout.

**Scope boundary:** CareLink does not provide clinical or nursing care. This
is enforced in code, not just in policy. Session events are restricted at the
database level to `task_log`, `photo_checkin`, and `location_ping`.

---

## Status

The backend is built phase by phase against a technical roadmap. Phases 1-5
are complete and were verified end to end against a real database.

| Phase | Area | Status |
|---|---|---|
| 1 | Foundation: schema, auth, RBAC, audit log, CI | Done |
| 2 | Caretaker verification gate | Done |
| 3 | Incidents, emergency escalation, insurance | Done |
| 4 | Booking and dispatch engine (MVP) | Done |
| 5 | Sessions, live location, checkout (backend) | Done |
| 6 | Ratings, notifications, ops dashboard, NRI observer | In progress |
| 7 | Weighted matching, billing automation, compliance jobs | Planned |
| 8 | WebSocket tracking, scaling, hardening | Planned |

Web client apps (family and caretaker) and the `admin` and `chat` modules are
in progress. See [Known gaps](#known-gaps).

---

## Tech stack

| Layer | Choice |
|---|---|
| Backend | NestJS, TypeScript |
| ORM | TypeORM (migrations only, `synchronize` is never enabled) |
| Database | PostgreSQL with PostGIS (hosted on Neon) |
| Cache | Redis (hosted on Upstash), used for OTPs and live-location cache |
| Scheduling | `@nestjs/schedule` (cron jobs) |
| CI | GitHub Actions |
| Clients | Vite + React + TypeScript web apps |

---

## How it works

**Verification gate.** A caretaker can only go `online` if Aadhaar, police
check, and a reference are all `cleared`, and they hold an unexpired
certification matching their tier. The rule lives in the service layer, so
there is no code path that makes an unverified caretaker bookable. A daily
cron job flips caretakers offline when a certification expires.

**Dispatch.** Creating a booking starts a PostGIS search for the nearest
online caretaker whose tier matches, within a 5 km radius. That caretaker gets
an offer and can accept or decline. Unanswered offers time out after 25
seconds and cascade to the next candidate. If nobody is left, the booking
escalates to ops.

**Session lifecycle.** Check-in, event logging, live location, and checkout
all hang off a booking. Location pings are cached in Redis for fast polling
and also written to Postgres as an audit trail. Checkout creates a pending
payment and payout row.

**Emergency path.** The emergency endpoint always creates an incident and
flips the booking to `emergency_escalated`, even if the notification provider
fails. This is covered by a unit test.

---

## Data model

Seven Postgres schemas, separated by data sensitivity:

| Schema | Contents |
|---|---|
| `identity` | accounts, permissions, audit_log |
| `care_seeker` | seekers, care_recipients, b2b_accounts |
| `health` | care_needs (minimal, non-clinical) |
| `caretaker` | caretakers, certifications, availability_blocks, household_flags |
| `verification` | documents, reference_checks |
| `ops` | bookings, dispatch_attempts, session_events, ratings, incidents, support_tickets |
| `billing` | payments, caretaker_payouts, subscriptions, social_security_contributions, insurance_policies |

Postgres treats enum types on different tables as distinct types. Any raw SQL
that compares enum columns across tables must cast both sides with `::text`.

---

## Roles and access control

Roles (`identity.accounts.role`):
`care_seeker`, `caretaker`, `ops_dispatch`, `ops_verification`,
`ops_trust_safety`, `ops_support`, `ops_superadmin`, `b2b_hospital_admin`,
`b2b_facility_manager`.

- Authentication is passwordless: phone number plus OTP, issuing a JWT with
  `{ sub, role }`.
- `JwtAuthGuard` and `RolesGuard` are registered globally, so every route is
  protected by default. `@Public()` opts a route out, `@Roles(...)` restricts
  it.
- Booking, session, and caretaker routes also enforce ownership, not just
  role. A family member only sees their own bookings.
- `@Audited('resource')` writes to `identity.audit_log` for sensitive reads and
  writes.

---

## API overview

| Area | Routes |
|---|---|
| Auth | `POST /auth/otp/send`, `POST /auth/otp/verify` |
| Care seeker | `GET /me/seeker`, `POST /care-recipients`, `GET /care-recipients` |
| Bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `DELETE /bookings/:id` |
| Sessions | `POST /bookings/:id/checkin`, `POST /bookings/:id/events`, `GET /bookings/:id/location`, `POST /bookings/:id/checkout` |
| Emergency | `POST /bookings/:id/emergency` |
| Dispatch | `PATCH /dispatch/:attemptId/respond` |
| Caretakers | `GET /caretakers/nearby`, `GET /caretakers/:id`, `PATCH /caretakers/:id/status`, `PATCH /caretakers/:id/location` |
| Verification | `POST /verification/documents`, `PATCH /verification/documents/:id/review`, `POST /verification/reference-checks`, `PATCH /verification/reference-checks/:id/review`, `GET /verification/caretakers/:caretakerId` |
| Incidents | `POST /incidents`, `GET /incidents`, `GET /incidents/:id`, `PATCH /incidents/:id` |
| Billing | `POST /billing/insurance-policies`, `GET /billing/insurance-policies/caretaker/:caretakerId` |

---

## Getting started

### Prerequisites

- Node.js 20
- A PostgreSQL database with the `postgis` and `uuid-ossp` extensions
  (Neon works out of the box)
- A Redis instance (Upstash works)

### Setup

```bash
git clone https://github.com/shelkesoham/caretaker.git
cd caretaker/backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

```
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=use-a-long-random-string
REDIS_URL=rediss://default:password@host:6379
```

Create the schemas once, then run migrations:

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS care_seeker;
CREATE SCHEMA IF NOT EXISTS health;
CREATE SCHEMA IF NOT EXISTS caretaker;
CREATE SCHEMA IF NOT EXISTS verification;
CREATE SCHEMA IF NOT EXISTS ops;
CREATE SCHEMA IF NOT EXISTS billing;
```

```bash
npm run migration:run
npm run start:dev
```

The API runs on `http://localhost:3000`.

### Development OTP

There is no SMS provider yet. When you call `POST /auth/otp/send`, the code is
printed to the server console as `[DEV ONLY] OTP for ...`. Do not ship this to
production.

### Tests

```bash
npm run test
```

### Migrations

```bash
npm run migration:generate src/migrations/DescriptiveName
npm run migration:run
```

Always review a generated migration before running it. Enum conversions and
column drops can destroy data on tables that already have rows.

---

## Project structure

```
backend/src/
  auth/           OTP login, JWT, guards, decorators, audit interceptor
  care-seeker/    seeker profile and care recipients
  caretakers/     caretaker profile, status gate, location, cert-expiry job
  verification/   documents and reference checks
  bookings/       booking CRUD, ownership checks, pricing utility
  dispatch/       matching, offers, timeout cascade, escalation
  sessions/       check-in, events, live location, checkout
  incidents/      incident reporting and management
  billing/        insurance policies, payments, payouts
  admin/          ops dashboard and caretaker review (in progress)
  chat/           family to admin support chat (in progress)
  ratings/        planned
  observer/       planned
apps/
  family-web/     family web app (in progress)
  caretaker-web/  caretaker web app (in progress)
```

---

## Known gaps

- No real SMS or push provider. OTPs, emergency alerts, and dispatch
  escalations log to the console.
- Verification documents store only a `storage_uri`. There is no real file
  upload or object storage behind it yet.
- Only one reference is required to go online. The business plan calls for two.
- No liveness or selfie check, and no soft-skills assessment step.
- Caretakers have no payout account details, so payouts cannot actually be paid.
- Ratings, notifications, and the NRI observer view are not built.
- `DispatchService` and `SessionsService` have no automated tests. Their
  behavior was verified manually against the real database.
- The `admin` and `chat` modules reference columns and tables that need a
  matching migration. Verify them against your schema before relying on them.
- Dispatch uses 5-second cron polling rather than a job queue. This is fine at
  low volume and should be revisited in Phase 7.

---

## Security and privacy

CareLink handles health-adjacent and location data about vulnerable people.

- Never commit `.env`. Rotate any credential that has been pasted into chat
  tools, tickets, or logs.
- Set a strong `JWT_SECRET` before any shared or production use.
- India's DPDP Act 2023 applies, including guardian-consent rules for persons
  with disabilities. Treat compliance as a launch requirement.

---

## License

All rights reserved. Add a license before accepting outside contributions.
