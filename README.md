# Artha. — Client & Revenue Ledger

A full-stack B2B CRM platform built for growing small businesses. **Artha.** pairs a role-gated **Express + MongoDB** REST API with an editorial **React + Vite** workspace designed for split-pane account inspection, interaction tracking, INR invoicing, and owner-only revenue analytics.

---

## Highlights

- **Split-Pane Client Directory** — Browse, search, sort, and filter accounts by lifecycle stage or tag segment while inspecting timelines, invoices, and notes in a persistent right-side dossier panel (`↑` / `↓` keyboard stepping included).
- **Slide-Over Operational Drawers** — Create and edit clients with interactive tag chips, log multi-channel touchpoints (`call`, `email`, `meeting`, `message`, `note`), and record multi-line-item invoices with live INR subtotal calculation.
- **Dedicated Invoices Register** — Filter all recorded purchases by payment status (`paid`, `pending`, `refunded`) and payment rail (`bank_transfer`, `upi`, `credit_card`, `cash`, `stripe`, `paypal`) with an itemized receipt drawer.
- **Owner-Only Revenue Intelligence** — Server-enforced JWT RBAC restricts `/api/sales-summary` to the `owner` role. Features date-range filters, an interactive monthly settlement chart, payment rail breakdown, client revenue leaderboard, and a live aggregation pipeline inspector.
- **Keyboard-First Navigation** — Collapsible left navigation rail, `⌘K` / `Ctrl+K` command palette with live client search, in-app confirmation dialogs, and editorial toast notifications.
- **Single-Deploy Vercel Ready** — Serves both the Vite SPA (`client/dist`) and the Express API (`api/index.js`) from one origin via `vercel.json`.

---

## Architecture

```
Browser (React 19 + Vite SPA)
        │  same-origin HTTPS (/api/*)
        ▼
Vercel Serverless / Local Express (api/index.js → src/app.js)
        ├── Security & Middleware   helmet, cors, morgan, express-validator
        ├── Auth & RBAC             JWT verification (`protect`) + `authorize('owner')`
        ├── Controllers             auth, customers, interactions, purchases, sales
        ▼
MongoDB (Mongoose 7 ODM — cached connection pooling)
        ├── users          owner & staff seats (bcrypt-hashed passwords)
        ├── customers      contacts, tags, lifecycle status, spend rollups
        ├── interactions   referenced touchpoints (auto-updates lastContactDate)
        └── purchases      invoices & line items (auto-recalculates client spend)
```

---

## Repository Layout

```text
.
├── api/
│   └── index.js                 # Vercel serverless adapter (cached DB + Express)
├── client/
│   ├── index.html               # Fonts (Fraunces, Instrument Sans, IBM Plex Mono)
│   ├── vite.config.js           # Reads root .env PORT for /api dev proxy
│   └── src/
│       ├── App.jsx              # Shell orchestration, shortcuts, drawers, toasts
│       ├── index.css            # Artha editorial design tokens & responsive layout
│       ├── services/api.js      # Typed-style REST client (defaults to /api)
│       ├── utils/format.js      # INR formatting, dates, monograms, status meta
│       └── components/
│           ├── AuthScreen.jsx         # Split-screen login, signup & demo access
│           ├── Sidebar.jsx            # Collapsible forest-ink rail & tag segments
│           ├── TopBar.jsx             # Contextual header + ⌘K trigger
│           ├── OverviewPanel.jsx      # KPIs, top accounts, funnel, recent ledger
│           ├── DirectoryPanel.jsx     # Master-detail client ledger
│           ├── CustomerInspector.jsx  # Tabbed dossier (Timeline / Invoices / Profile)
│           ├── CustomerFormDrawer.jsx # Create/edit drawer with tag chips
│           ├── InteractionDrawer.jsx  # Multi-channel touchpoint logger
│           ├── PurchaseDrawer.jsx     # Multi-line-item invoice builder
│           ├── InvoicesPanel.jsx      # Purchases register + receipt drawer
│           ├── RevenuePanel.jsx       # Owner analytics, RBAC guard & pipeline view
│           ├── Charts.jsx             # Pure SVG charts (monthly, rails, funnel)
│           ├── CommandPalette.jsx     # ⌘K live search & navigation
│           ├── SlideDrawer.jsx        # Reusable animated right-side sheet
│           ├── ConfirmDialog.jsx      # In-app confirmation modal
│           └── Toast.jsx              # Notification stack
├── scripts/
│   ├── seed.js                  # Sample Indian B2B dataset generator
│   └── test-api.js              # Automated API & RBAC test script
├── src/
│   ├── app.js                   # Express configuration & route mounting
│   ├── server.js                # Local HTTP server entry point
│   ├── config/                  # env.js & serverless-safe db.js
│   ├── constants/roles.js       # Role definitions
│   ├── controllers/             # Business logic & MongoDB aggregations
│   ├── middleware/              # Auth, RBAC, validation, error handlers
│   ├── models/                  # Mongoose schemas & post-save hooks
│   ├── routes/                  # Modular Express routers
│   ├── utils/                   # ApiError, ApiResponse, asyncHandler, JWT
│   └── validators/              # express-validator rule sets
├── postman/                     # Importable REST API collection
├── DEPLOYMENT.md                # Full-stack Vercel + MongoDB Atlas guide
├── vercel.json                  # Unified build & API rewrite configuration
└── .env.example                 # Environment template
```

---

## Local Development

### Prerequisites
- Node.js `18+` (minimum `16+`)
- MongoDB running locally (`127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Install Dependencies
```bash
npm install
npm --prefix client install
```

### 2. Configure Environment
```bash
cp .env.example .env
```
Update `.env` with your MongoDB URI and JWT secret. *(On macOS, AirPlay Receiver listens on port `5000` — if that conflicts, set `PORT=2000`; Vite's dev proxy automatically reads `PORT` from `.env`.)*

### 3. Seed Sample Data *(optional — wipes existing collections)*
```bash
npm run seed
```
Seeds 3 user accounts, 10 Indian B2B client records, 11 touchpoint logs, and 11 paid INR invoices (`₹21,55,000` gross revenue).

### 4. Run Backend & Frontend
```bash
# Terminal 1 — Express API
npm run dev

# Terminal 2 — Vite SPA (http://localhost:5173)
npm run client
```

### 5. Demo Credentials
| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@crm.com` | `Owner@123` | Full workspace including `/api/sales-summary` |
| **Staff** | `priya.staff@crm.com` | `Staff@123` | Clients, touchpoints & invoices (`403` on analytics) |
| **Staff** | `amit.staff@crm.com` | `Staff@123` | Clients, touchpoints & invoices (`403` on analytics) |

---

## API Reference

All endpoints are served under `/api` (and also mirrored at `/` on the standalone server). Protected routes expect `Authorization: Bearer <token>`.

| Group | Method | Path | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| Health | `GET` | `/api/health` | Public | Service status and uptime |
| Auth | `POST` | `/api/auth/register` | Public | Register a new `staff` or `owner` account |
| Auth | `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| Auth | `GET` | `/api/auth/profile` | Auth | Fetch current user profile |
| Clients | `GET` | `/api/customers` | Auth | Search, filter (`tag`, `status`, dates), sort, paginate |
| Clients | `GET` | `/api/customers/stats/summary` | Auth | Status breakdown and top tag counts |
| Clients | `POST` | `/api/customers` | Auth | Create a client record |
| Clients | `GET` | `/api/customers/:id` | Auth | Client profile + recent interactions & purchases |
| Clients | `PUT` | `/api/customers/:id` | Auth | Update client details, status, tags, notes |
| Clients | `DELETE` | `/api/customers/:id` | Auth | Cascade-delete client, interactions & purchases |
| Touchpoints | `POST` | `/api/customers/:id/interactions` | Auth | Log interaction (updates `lastContactDate`) |
| Touchpoints | `GET` | `/api/customers/:id/interactions` | Auth | List client interactions |
| Touchpoints | `DELETE` | `/api/interactions/:id` | Auth | Delete a logged interaction |
| Invoices | `GET` | `/api/purchases` | Auth | Paginated ledger (`paymentStatus`, `paymentMethod`) |
| Invoices | `POST` | `/api/customers/:id/purchases` | Auth | Record invoice (recomputes client spend totals) |
| Invoices | `GET` | `/api/customers/:id/purchases` | Auth | List invoices for a specific client |
| Revenue | `GET` | `/api/sales-summary` | **Owner** | `$group` + `$lookup` + `$facet` sales aggregation |

---

## Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start Express API with nodemon |
| `npm start` | Start Express API with node |
| `npm run client` | Start Vite dev server for `client/` |
| `npm run client:build` | Build production frontend into `client/dist/` |
| `npm run seed` | Reset and populate sample MongoDB data |
| `npm test` | Run backend API verification script (`scripts/test-api.js`) |

---

## Deployment

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full-stack **Vercel + MongoDB Atlas** deployment guide (zero extra backend hosting required).
