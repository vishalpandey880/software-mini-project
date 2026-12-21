# Artha. Web Client

The React 19 + Vite frontend for **Artha. — Client & Revenue Ledger**.

## Features
- Editorial warm-ivory & deep forest-ink design system (`Fraunces`, `Instrument Sans`, `IBM Plex Mono`)
- Collapsible left navigation rail with live segment filters & `Owner ↔ Staff` demo switcher
- Split-pane master–detail Client Directory with keyboard `↑` / `↓` stepping
- Persistent right-side Client Dossier Inspector (`Timeline`, `Invoices`, `Profile`)
- Slide-over drawers for clients (tag-chip builder), touchpoints, and multi-line-item INR invoices
- Dedicated Invoices Register backed by `GET /api/purchases`
- Owner-only Revenue Intelligence with pure SVG charts, date filtering, and aggregation pipeline inspector
- `⌘K` / `Ctrl+K` Command Palette, custom confirmation dialog, and toast notifications

## Development
```bash
npm install
npm run dev
```

By default `vite.config.js` proxies `/api` to the port configured in the repository root `.env` (`PORT`, defaulting to `5000`). To target a remote API explicitly during build or dev, define `VITE_API_URL` in `client/.env`.

## Production Build
```bash
npm run build
npm run lint
```
