# Active Context

## Current Focus
The whole UI was rebuilt on **shadcn/ui** (2026-12-26). Business logic, services and request payloads are unchanged.

## Recent Changes
- shadcn (Radix base, `radix-nova` style, plain JSX via `"tsx": false`), `@/` alias in `vite.config.js` + `jsconfig.json`.
- HeroUI removed. Toasts are Sonner; `src/lib/toast.js` keeps the same `toast.success/danger/info/warning` API.
- `src/App.css` and `src/lib/popupMenu.js` deleted; styling is Tailwind utilities + theme tokens in `src/index.css`.
- Shared pieces in `src/components/`: `AppDialog`, `ConfirmDialog`, `RowActions`, `ListState`, `PaginationBar`, `StatusBadge`, `FormField`, `FormError`.
- Collapsible sidebar (icon mode, Cmd/Ctrl+B, state kept in a cookie); theme toggle moved to the header.
- Route pages are lazy-loaded in `App.jsx`.
- Verified with lint, build and a browser click-through against a mocked API. Not yet checked against the live API, Safari or Firefox.

## Open Issues Noticed (behaviour intentionally left as before)
- Row menu **Record Payment** posts `{}`, while the status menu **Paid** posts `{ amount, paymentDate }`.
- A failed row action sets the list error, which hides the whole table.
- Search only filters the currently loaded page.
- Rental edit form asks for a raw Room ID.

## Key Decisions & Learnings
- Rental stats come from the list response; month filter is server-side (`?month=YYYY-MM`).
- `roomId`/`tenantId` can be populated objects; render via `formatReference()`.
- API rate limit: 100 requests / 15 min; `429` arrives without CORS headers.
- No test framework and no error boundary yet.
