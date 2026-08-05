# CareLink — Phase 4 Summary (As Actually Built)

This document reflects what was **actually built and verified** in Phase 4 —
the Booking & Dispatch Engine (MVP). Same format as the Phase 1–3 summaries:
deviations from the roadmap are called out explicitly so Phase 5 work builds
on the real system.

---

## 1. Goal (unchanged from roadmap)

A working booking lifecycle with the simplest possible matching — nearest
verified caretaker within a radius, **no scoring algorithm yet**.

**Result: achieved and proven by a full manual end-to-end run against the
real Neon database — all four dispatch outcomes (offer, accept, timeout,
escalate) observed firing.**

---

## 2. Deviations from the roadmap's Phase 4 spec

| Roadmap said | Real situation | What we did |
|---|---|---|
| Status flow `pending → searching → matched → enroute → active → completed` | Real `BookingStatus` enum (built Phases 1 & 3) already had 10 values | Direct mapping, **no schema change**: `pending`→`requested`, `searching`→`matching`, `enroute`→`en_route`, `active`→`in_progress`, `escalated`→`no_match_escalated` |
| Offer timeout via **BullMQ delayed job** | No BullMQ installed; `@nestjs/schedule` already working reliably since Phase 2 | Same simplification as Phase 2: a cron job polling every 5s for attempts past their timeout window. BullMQ remains right for Phase 7 when there's real volume |
| `POST /bookings` infers seeker/recipient from the logged-in user | No `CareSeekerModule` exists to resolve "the current user's seeker record" | DTO takes `seeker_id` + `care_recipient_id` **explicitly**. See Section 7 gap #1 — this has a real security consequence |
| PostGIS radius search | `caretaker.current_location` and `care_recipient.location` were **`NULL` for every row** — never set by any API | Added `PATCH /caretakers/:id/location`; seeded recipient location via SQL |
| Pricing "reused everywhere" | No pricing module existed | Pure function `pricing.util.ts` with a hardcoded per-tier rate table. Phase 7 makes weights config-driven |

---

## 3. Schema changes made this phase

**None.** Phase 4 required zero migrations — every column and enum value it
needed already existed from Phases 1 and 3. The `ops.dispatch_attempts`
table in particular was already complete (`offered_at`, `response`,
`search_radius_km`, `rank_score`, `escalated_to_ops`, plus both FK
relations).

---

## 4. What got built, module by module

### `CaretakersModule` — location endpoint added

- **DTO:** `update-location.dto.ts` (lat/lng with `@Min`/`@Max` bounds).
- **`CaretakersService.updateLocation()`** — raw SQL using
  `ST_SetSRID(ST_MakePoint($lng, $lat), 4326)::geography`, also stamps
  `location_updated_at`. Note the **longitude-first** argument order, which
  is the PostGIS convention and matches how the matching query reads it.
- **Route:** `PATCH /caretakers/:id/location` (`@Audited('caretaker_location')`).

### `pricing.util.ts` — pure function, isolated unit tests

- `HOURLY_RATE_BY_TIER`: tier 1 = ₹200, tier 2 = ₹300, tier 3 = ₹450/hr.
- `calculateBookingPrice(tier, durationHours, isInstant)` returns
  `{ hourlyRate, baseAmount, surgeMultiplier, total }`. Surge = 1.25 for
  instant, 1.0 otherwise. Throws on unknown tier.
- **3 unit tests passing** — surge applied, no surge on scheduled, throws on
  bad tier. No DB, no mocks; genuinely isolated.

### `DispatchModule` — real for the first time (was an empty scaffold since Phase 1)

- **DTO:** `respond-to-offer.dto.ts` (`@IsIn(['accept','decline'])`).
- **`DispatchService`** — the engine:
  - `startSearch(bookingId)` → flips booking to `matching`, calls
    `offerToNextCandidate`.
  - `offerToNextCandidate(bookingId)` → the PostGIS query. Filters on
    `current_status = 'online'`, tier match, both locations non-null,
    `ST_DWithin(..., 5000)`, **excluding caretakers already offered this
    booking**, ordered by `ST_Distance` ascending, `LIMIT 1`. Creates a
    `dispatch_attempts` row. **If no candidate → escalates.**
  - `respond(attemptId, 'accept'|'decline', accountId)` → ownership-checked
    (403 if the offer wasn't made to you), rejects double-response (400).
    Accept → booking `matched` + caretaker linked + `matched_at` stamped.
    Decline → marks `declined`, cascades to next candidate.
  - `handleTimeout(attempt)` → marks `timeout`, cascades.
  - `escalate(bookingId)` → booking `no_match_escalated` + `[DEV ONLY]`
    console notice (`// TODO Phase 6` for real ops routing).
  - `findTimedOutAttempts()` → unanswered attempts older than 25s.
- **`DispatchController`** — `PATCH /dispatch/:attemptId/respond`
  (`@Audited('dispatch_attempt')`).
- **`DispatchTimeoutJob`** — `@Cron(EVERY_5_SECONDS)`, the BullMQ stand-in.

Constants: `SEARCH_RADIUS_METERS = 5000`, `OFFER_TIMEOUT_SECONDS = 25`.

### `BookingsModule` — extended from Phase 3's minimal slice to full CRUD

- **DTO:** `create-booking.dto.ts`.
- **`BookingsService`** — `create()` (saves, logs price, **kicks off
  `dispatchService.startSearch()`**), `findOne()` (with seeker/recipient/
  caretaker relations), `findAll(status?)`, `cancel(id, reason)` (refuses
  to cancel a `completed` booking).
- **`triggerEmergency()` from Phase 3 carried over unchanged** — the
  two-layer try/catch resilience fix is intact.
- **Routes:** `POST /bookings`, `GET /bookings/:id`, `GET /bookings`,
  `DELETE /bookings/:id`, `POST /bookings/:id/emergency`.
- **Module:** now imports `DispatchModule` (no circular dependency —
  `DispatchModule` does not import `BookingsModule` back).

---

## 5. The proof — what was actually verified

### Automated

Only `pricing.util.spec.ts` (3 tests). **`DispatchService` has zero unit
tests** — see gap #4, this is the most significant testing debt of the phase.

### Manual, end-to-end, against the real Neon database

Test data: caretaker `80def787…` (account `28223a96…`, phone
`+919999999910`, tier 1, already verified+online from Phase 2), seeker
`55fa8bfe…`, care recipient `fe7afde9…`. Caretaker placed at
`19.0760, 72.8777` (Mumbai), recipient at `19.0765, 72.8780` — a few hundred
metres apart, well inside the 5 km radius.

**All four dispatch outcomes were observed firing:**

1. **Auto-offer** — booking `87164191-8fb5-41da-8943-3f9adace46c8` created,
   console logged `Booking … priced at ₹500 (base ₹400 × 1.25)` and
   `Offered booking … to caretaker 80def787…`. Pricing verified correct
   (₹200 × 2h × 1.25 surge = ₹500).
2. **Accept** — `PATCH /dispatch/62cbf556…/respond` with the caretaker's
   JWT returned `attempt.response: "accepted"`, `booking.status: "matched"`,
   `booking.caretaker.id: 80def787…`, `matched_at` stamped. Confirmed
   directly in the API response, not assumed.
3. **Timeout cascade** — on two earlier bookings (`f78c1a60…`,
   `d2d2c94e…`), the cron fired ~26s after the offer with
   `Dispatch attempt … timed out — cascading to next candidate`, entirely
   unprompted.
4. **Escalation** — those same bookings, having no *second* candidate,
   auto-escalated: `[DEV ONLY] DISPATCH ESCALATION — booking … has no
   available candidates. Notify ops_dispatch.`

Ownership enforcement was also incidentally proven: a `care_seeker` JWT sent
to `PATCH /caretakers/:id/status` correctly returned
`403 "You can only change your own caretaker status"`.

---

## 6. Build hiccups worth remembering (three)

**1. Strict-null-check violations in the guide's dispatch service.**
Two `findOne()` calls in `respond()` and `escalate()` used the result
without a null guard, producing 6 TypeScript errors (`TS18047` /
`TS2769`). TypeORM's `findOne` returns `T | null`. Fixed with the same
`if (!booking) throw new NotFoundException(...)` pattern already used in
`BookingsService.findOne` and `DispatchService.startSearch`. **Template:
every `findOne` in this codebase needs a null guard before use.** The same
issue was pre-empted in `BookingsService.cancel`, where
`cancellation_reason = reason ?? null` needs `(null as any)` because the
entity types that column as non-nullable `string`.

**2. Cross-schema enum comparison — the real bug of the phase.**
The matching query crashed at runtime (HTTP 500) with:
```
operator does not exist: caretaker.caretakers_current_tier_enum
                       = ops.bookings_required_tier_enum
```
Postgres error `42883`. Cause: `caretaker.caretakers.current_tier` and
`ops.bookings.required_tier` are **two distinct Postgres enum types** —
even though they hold identical string values (`tier_1_companionship`
etc.), Postgres refuses to compare different enum types with `=`.
Fixed by casting both sides:
```sql
AND c.current_tier::text = b.required_tier::text
```
**Worth remembering for every future phase:** this project's 7-schema
design means enum types are per-table. Any raw-SQL comparison of enum
columns across two tables needs `::text` casts. This bug was invisible to
TypeScript, invisible to the entity layer, and only surfaced at runtime
against the real database — a good argument for the integration tests
noted in gap #4.

**3. Network drop mid-test, misread as an app failure.**
A booking returned 500 and the console filled with
`getaddrinfo ENOTFOUND …neon.tech` and `…upstash.io`. Both cloud services
became unresolvable simultaneously — this was the **machine losing DNS/
internet**, not a code fault. Diagnostic: `ENOTFOUND` on *both* providers
at once = network, not application. Fixed by restoring connectivity and
restarting the dev server to clear the dead connection pool.

Also of note: to test the accept path comfortably, `OFFER_TIMEOUT_SECONDS`
was temporarily raised from 25 → 600, then **reverted to 25 before the
final commit** (same discipline as Phase 2's cron-interval test).

---

## 7. Known gaps / things to revisit

1. **No authorization on any booking route — the most important gap.**
   `POST /bookings` has no `@Roles(...)` and no ownership check, so **any
   authenticated user can create a booking naming any `seeker_id`**.
   `GET /bookings` returns **every booking in the system** to any
   authenticated caller, and `DELETE /bookings/:id` lets anyone cancel
   anyone's booking. Phases 2 and 3 were careful about this; Phase 4's
   guide simply didn't specify it. Should be closed before any real user
   data exists — arguably before Phase 5's client apps.
2. **Multi-candidate cascade never actually exercised.** Only one caretaker
   was seeded, so "cascade to the *next* candidate" always cascaded to
   nobody and escalated. The escalation path is proven; **cascading to a
   genuine second caretaker is not.** Seed 2–3 caretakers to prove it.
3. **Decline path untested.** It shares `offerToNextCandidate` with the
   proven timeout path, so risk is low, but the `'declined'` branch of
   `respond()` has never run.
4. **`DispatchService` has no unit tests.** The matching query, cascade,
   timeout and escalation logic — now the most business-critical code in
   the app — has zero automated coverage. Only the pricing util is tested.
   Given that bug #2 above was a runtime-only failure, integration tests
   against a real DB would have caught it; this is the natural place to
   start building the automated E2E suite.
5. **Test caretaker has `is_verified: false` while `current_status: online`.**
   The Phase 2 gate only evaluates at status-*change* time, so this row is
   internally inconsistent from earlier direct-SQL seeding. Harmless now,
   but Phase 5's caretaker app and any "show verified badge" UI will read
   `is_verified` — reconcile before then.
6. **Orphan test rows in the DB.** Booking `72dcf72e…` is permanently stuck
   in `matching` (its search crashed on the enum bug before the fix), plus
   several `no_match_escalated` bookings and their attempts. Harmless, but
   they'll show up in `GET /bookings`.
7. **`rank_score` and `escalated_to_ops` are never written.** Both columns
   exist on `dispatch_attempts`; `rank_score` is Phase 7's ranking
   algorithm, and `escalated_to_ops` stays `false` even when a booking
   escalates — worth setting when Phase 6 wires real ops routing.
8. **The 5-second cron polls the whole attempts table.** Fine at zero
   volume; Phase 7 explicitly plans to move dispatch to Redis-backed
   infrastructure.
9. **Upstash/Redis connection instability.** Intermittent `ECONNRESET` /
   `ETIMEDOUT` from ioredis on the free tier. It auto-reconnects, but if it
   gets noisy in Phase 5, add explicit retry/backoff config.
10. **CI** — pushed and expected green (same pipeline, unchanged); confirm
    the Actions tab shows a passing run for this phase's final push.

---

## 8. Verified working, end to end (the actual Phase 4 "done" checklist)

- [x] Booking created via API, correctly kicks off search
- [x] Nearest online, tier-matching, in-radius caretaker offered automatically
- [x] Caretaker can accept via `PATCH /dispatch/:id/respond` → booking `matched`, caretaker linked, `matched_at` stamped
- [ ] Caretaker declines → cascades to next candidate *(untested — see gap #3)*
- [x] Unanswered offers time out (~25s) and cascade automatically via cron
- [ ] Cascade reaches a genuine second candidate *(untested — only one caretaker seeded, see gap #2)*
- [x] No available candidates → booking escalates to `no_match_escalated`, ops notified (console, dev-mode)
- [x] `GET /bookings/:id`, `GET /bookings`, `DELETE /bookings/:id` built and mapped
- [x] Pricing function unit tested in isolation, correct surge behaviour
- [x] **Manually proven against the real database**: a real booking matched, was accepted, and separate bookings correctly timed out and escalated

Phase 4 is functionally complete and manually proven, with two matching-path
variants and all route-level authorization left open (gaps #1–#3).

Per the roadmap's sequencing, **Phase 5 (Sessions, Live Tracking & Client
Apps)** is next — and per this project's real schema, "sessions" continues
to mean the existing lifecycle fields on `ops.bookings`
(`session_start`/`session_end`/`status`), **not** a new standalone table,
consistent with the deviation flagged back in Phase 3.

**Recommendation before starting Phase 5:** close gap #1 (booking route
authorization). Phase 5 puts real client apps in front of these endpoints,
and it is much easier to add role/ownership checks now than to retrofit them
once two frontends depend on the current permissive behaviour.

---

## 9. Commits in this phase

```
42b8586  Phase 4: add PATCH /caretakers/:id/location endpoint
d14dbf9  Phase 4: pricing utility, unit tested in isolation
f5e8844  Phase 4: build Dispatch module — offer/respond/cascade/escalate, cron-based timeout
cda7242  Phase 4: full Bookings CRUD, kicks off dispatch search on creation
d60d495  Phase 4: fix enum comparison in dispatch matching query (cast to text), manual E2E proof passed
86d1f58  Phase 4: add GET /caretakers/nearby — list all in-radius caretakers, role-gated to care_seeker/ops
```

---

## 10. Post-build additions — "browse nearby caretakers" + auth hardening (follow-up session)

This section records work done **after** the Section 1–9 build was committed, added
in small steps on top of the same Phase 4 branch. **All of it is additive — no
existing dispatch, bookings, or pricing logic was modified.** The auto-dispatch
`LIMIT 1` behaviour in `offerToNextCandidate` is byte-for-byte untouched.

### Why

The original engine only ever surfaced the *single* nearest caretaker (the
`LIMIT 1` auto-offer). Requirement change: a searching user should see **all**
caretakers within the radius, not just the closest.

**Key design decision:** this is a **read-only browse feature**, conceptually
separate from auto-dispatch. Rather than change `offerToNextCandidate` (which
would put the matching / accept / timeout / escalation logic at risk), we added a
parallel read-only path. Browse and auto-dispatch now coexist:
- `GET /caretakers/nearby` → user browses everyone in range
- dispatch engine → still auto-picks the single nearest to offer the job

### The steps, in order

**Step 1 — new service method.**
`CaretakersService.findNearbyCaretakers(lat, lng, radiusMeters?, tier?)` in
`caretakers.service.ts`. Same PostGIS query shape as dispatch (`ST_DWithin` +
`ST_Distance` ordering, `current_status = 'online'`, non-null location) but:
- `LIMIT 1` **removed** → returns every in-radius caretaker
- returns a rounded `distance_meters` per row, nearest-first
- optional `tier` filter (null = all tiers)
- **purely read-only** — no writes, so it cannot affect dispatch state
Added a `NearbyCaretaker` interface for the typed result (mirrors the typed-const
pattern already used in `dispatch.service.ts`).

**Step 2 — query DTO.**
`dto/find-nearby.dto.ts` validates `latitude`/`longitude` (same bounds as
`UpdateLocationDto`) plus optional `radius_meters` and `tier`. Uses
`@Type(() => Number)` so query-string params coerce to numbers under the app's
global `ValidationPipe({ transform: true })`.

**Step 3 — endpoint.**
`GET /caretakers/nearby?latitude=..&longitude=..&radius_meters=..&tier=..` in
`caretakers.controller.ts`. Declared **before** `@Get(':id')` so the literal
`nearby` path isn't captured as an `:id` param. `@Audited('caretaker_nearby')`
for consistency with the other routes.

**Step 4 — auth hardening.**
Added `@Roles(AccountRole.CARE_SEEKER, AccountRole.OPS_DISPATCH,
AccountRole.OPS_SUPERADMIN)`. The global `RolesGuard` (registered as `APP_GUARD`
in `app.module.ts`) enforces it — no extra wiring needed; non-permitted roles get
`403`. Reuses the exact `@Roles` / `AccountRole` pattern from the `verification`,
`billing`, and `incidents` controllers.
**Scope note:** this closes the auth gap **only for this new endpoint**. Gap #1
(open `POST` / `GET` / `DELETE /bookings`) is still open.

### Verification status (honest)

- `npx tsc --noEmit` passes **clean** after every step.
- **Not yet run end-to-end against Neon.** Unlike the Section 5 dispatch proof,
  the nearby endpoint has not been hit with a live request against real data.
  Recommended check before relying on it: seed 2–3 online caretakers near a
  point, confirm the list returns **all** of them nearest-first, and confirm a
  non-permitted role gets `403`.
- The IDE lint squiggles on the touched files are **pre-existing** CRLF/Prettier
  drift (that file already had 19 before this work); the additions introduced no
  new type errors.

### Files touched this session

```
backend/src/caretakers/caretakers.service.ts     (findNearbyCaretakers + NearbyCaretaker)
backend/src/caretakers/caretakers.controller.ts  (GET /caretakers/nearby + @Roles)
backend/src/caretakers/dto/find-nearby.dto.ts    (new)
```

Committed as `86d1f58`, pushed to `main`.
