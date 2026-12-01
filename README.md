# RescueTap · Organization dashboard

Next.js 15 (App Router) + TypeScript + Tailwind CSS 4, built from the
"RescueTap Org Overview" design canvas.

```bash
npm install
npm run dev      # http://localhost:3000
```

Sign in with any valid email and a password of 8+ characters.

## Screens

| Route | Screen |
| --- | --- |
| `/login` | Sign in, forgot password, reset link sent |
| `/overview` | Incident analytics: KPIs, trend chart, resolution gauge, priorities, busiest days, heat map, hotspots |
| `/emergencies` | Live incidents: list, map, acknowledge → resolve (with outcome) → reopen, voice note, timeline |
| `/visitors` | Visitor passes: new pass, check in/out, view pass + QR, cancel |
| `/verify` | Gate mode (full screen): camera scan (real `BarcodeDetector` where supported) or code entry |
| `/vehicles` | Driver registry: add/edit, QR, blacklist/restore, slot limit |
| `/members` | Members: invite, CSV import wizard, roles, deactivate/withdraw, pagination |
| `/settings` | Profile, seats & requests, notifications, security (`?tab=general|seats|notify|security`) |

Gate demo codes: `BH-0007` valid · `BH-0003` on site · `BH-0001` expired ·
`RT-DRV-0001` driver · `RT-DRV-0004` blacklisted · anything else not found.

### Reviewing feedback states

Append `?state=` to a page URL:

- `loading`, `empty`, `error` on any dashboard page
- `full` on `/members` (all seats used)
- `wrong`, `locked` on `/login`
- `blocked`, `offline` on `/verify`

## Structure

```
src/
  app/                 routes (thin server pages) + middleware auth gate
  features/<screen>/   one client component per screen
  components/
    shell/             Sidebar, Topbar (global ⌘K search), DashboardShell
    ui/                controls, drawers/dialogs, toasts, page states
    icons.tsx          icon set + logo
  lib/
    api/db.ts          in-memory store (useSyncExternalStore) – single source of truth
    api/index.ts       mock API: async functions with simulated latency
    analytics.ts       Overview aggregation (seeded sample history)
    mock/              seed data
```

## Connecting a real backend

All reads go through `useDb(selector)` and all writes through `src/lib/api`.
Replace the function bodies in `src/lib/api/index.ts` with fetch calls and
write the responses into the store with `setDb`. Swap `records()` in
`src/lib/analytics.ts` for fetched incident rows, and replace the cookie
check in `src/middleware.ts` with real session validation.

Notes: sample data is anchored to Nov 10, 2026 (`src/lib/clock.ts`), and the
mock store resets on a full page reload.
