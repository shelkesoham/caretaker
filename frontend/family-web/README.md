# CareLink — Family Web App

The family-facing client for CareLink. Book care, follow a visit live, and see
exactly who is in your parent's home.

## Running it

The backend must be running first — this app is a pure client and holds no
state of its own.

```powershell
# terminal 1
cd backend
npm run start:dev

# terminal 2
cd frontend/family-web
npm install     # first time only
npm run dev
```

Then open http://localhost:5173.

**The port is pinned.** `backend/src/main.ts` only allows CORS from `5173` and
`5174`, so `strictPort` is set — if 5173 is occupied Vite will fail loudly
rather than drift to 5175 and produce confusing CORS errors.

### Signing in

OTP codes are not sent by SMS in development. The backend prints them:

```
[DEV ONLY] OTP for +919876543210: 123456
```

Keep that terminal visible. There is deliberately no "show me the code"
shortcut in the UI.

Only `care_seeker` accounts can use this app. A caretaker token is rejected
with a clear message rather than being allowed in to hit 403s everywhere.

## What's here

| Route | Purpose |
|---|---|
| `/login` | Two-step OTP sign-in |
| `/` | Dashboard — live visits, care recipients, history |
| `/recipients/new` | Add someone to care for (location required) |
| `/book` | Choose recipient, tier, duration; see a price preview |
| `/bookings/:id` | Live tracking — status, map, timeline, emergency |
| `/browse` | Read-only list of verified caretakers online nearby |

## How it talks to the backend

Everything goes through `src/lib/endpoints.ts` — no component builds a URL.
`src/lib/api.ts` attaches the bearer token, redirects to login on 401, and
preserves the backend's **structured error bodies** (`message` arrays from the
`ValidationPipe`, `missing_verifications` from the go-online gate) so the UI can
render them properly instead of collapsing everything to a generic message.

### Real-time

Polling, not WebSockets — that's Phase 8. `usePolling` clears its interval on
unmount and **pauses while the tab is hidden**, which matters because Neon and
Upstash are both on free tiers.

| Data | Interval | Active when |
|---|---|---|
| Booking status | 5s | until a terminal status |
| Live location | 3s | `in_progress` only |
| Session events | 5s | `in_progress` or finished |

### Things worth knowing

- **Coordinates are effectively mandatory** on a care recipient. Dispatch
  filters on `cr.location IS NOT NULL`, so a recipient without them can never
  be matched — the booking escalates instantly for no visible reason. The form
  requires them and the dashboard flags any recipient missing them.
- **`duration_hours` is always sent** when booking. Without it, checkout falls
  back to wall-clock elapsed time and the price becomes non-deterministic.
- **The price shown is a preview.** `src/lib/format.ts` mirrors the backend's
  `pricing.util.ts` rate table by hand; the backend recomputes the real amount
  at checkout and that figure is authoritative. If the backend rates change,
  `TIER_HOURLY_RATE` in `src/lib/types.ts` must change too.
- **PostGIS returns `[longitude, latitude]`**, not `[lat, lng]`. Getting this
  backwards puts your caretaker in the ocean.
- **Ratings are disabled**, not missing. `RatingsModule` is still an empty
  scaffold; four-dimension ratings are Phase 6.
- **Trust data is public-safe only.** `GET /caretakers/:id/trust` returns
  booleans and dates. Raw verification documents stay behind ops-only routes
  and are never requested here.

## Structure

```
src/
  lib/
    api.ts          fetch wrapper, ApiError, token storage
    endpoints.ts    every backend call, one place
    auth.tsx        AuthProvider, JWT decode (UI hint only, not security)
    types.ts        types + enums mirrored from the backend
    format.ts       currency, dates, distance, price preview
  hooks/
    usePolling.ts   the real-time layer
    useAsync.ts     one-shot loads + user actions
  components/       Layout, Icons, Feedback, StatusPill, TrustBadges,
                    LiveMap, LocationPicker
  pages/            Login, Home, NewRecipient, NewBooking,
                    BookingDetail, Browse
```

`lib/api.ts`, `lib/auth.tsx` and `hooks/` are intended to be copied as-is into
the caretaker app. Components and pages are not — the two apps share almost no
screens.
