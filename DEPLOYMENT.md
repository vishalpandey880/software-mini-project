# Deployment Guide — Artha. on Vercel + MongoDB Atlas

**Artha.** ships with unified full-stack Vercel configuration (`vercel.json` + `api/index.js`). Both the **React + Vite frontend** and the **Express REST API** deploy together from a single project on one HTTPS origin.

---

## Architecture on Vercel

```text
https://<your-project>.vercel.app
 ├── /api/*   →  api/index.js (Express serverless function, cached MongoDB pool)
 └── /*       →  client/dist/index.html (Vite React SPA)
```

Because the frontend calls `/api` relative to its own origin, CORS issues and separate `VITE_API_URL` configuration are eliminated automatically.

---

## 1. Provision MongoDB Atlas

Vercel functions run in the cloud and cannot reach `127.0.0.1:27017` on a local machine.

1. Sign in at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Under **Database Access**, add a database user (avoid unencoded `@`, `:`, or `/` characters in the password).
3. Under **Network Access**, add `0.0.0.0/0` so Vercel serverless IPs can connect.
4. Click **Connect → Drivers** and copy your connection string with a database name:
   ```text
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/crm_db?retryWrites=true&w=majority
   ```

---

## 2. Configure Vercel Environment Variables

Add these variables in **Vercel Dashboard → Project → Settings → Environment Variables** (or via CLI with `vercel env add`):

| Key | Value | Required |
| :--- | :--- | :--- |
| `MONGODB_URI` | Your MongoDB Atlas connection string | **Yes** |
| `JWT_SECRET` | Strong random secret (32+ characters) | **Yes** |
| `JWT_EXPIRES_IN` | `7d` | Recommended |
| `NODE_ENV` | `production` | Recommended |
| `CLIENT_URL` | `*` (or your deployed Vercel URL) | Optional |

---

## 3. Deploy via Vercel CLI

```bash
# Install CLI globally (or use npx vercel)
npm install -g vercel

# Authenticate in your browser
vercel login

# Link & deploy preview
vercel

# Deploy to production
vercel --prod
```

`vercel.json` handles everything automatically:
- **Install:** `npm install && npm --prefix client install`
- **Build:** `npm --prefix client run build`
- **Output:** `client/dist`
- **Serverless Function:** `api/index.js` (`maxDuration: 30`)

---

## 4. Seed Demo Data into Atlas

Point your local `.env` temporarily to your Atlas `MONGODB_URI` (or pass it inline) and run:

```bash
MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/crm_db?retryWrites=true&w=majority" npm run seed
```

*(Warning: `npm run seed` wipes existing documents in all 4 collections before inserting demo data.)*

---

## 5. Verify the Live Deployment

1. Health check: `GET https://<your-project>.vercel.app/api/health` → `200 OK`
2. Open `https://<your-project>.vercel.app/` and click **Rajesh Sharma (Owner)** to confirm live Atlas auth, client directory, invoices ledger, and revenue charts.
3. Click the **Staff** switch button in the sidebar dock and navigate to **Revenue** to confirm the HTTP `403` RBAC guard.

---

## 6. Push to GitHub

Before pushing, confirm `.env`, `node_modules/`, `client/node_modules/`, `client/dist/`, and `.vercel/` are ignored by `.gitignore`:

```bash
git status
git add .
git commit -m "feat: redesign frontend as Artha editorial ledger and configure Vercel deployment"
git push -u origin master
```

*(Once connected on GitHub, you can also import the repository directly inside Vercel for automatic deploys on every push.)*

---

## Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `503 Database unavailable` on API routes | `MONGODB_URI` missing or Atlas IP blocked | Set `MONGODB_URI` in Vercel Env Vars and allow `0.0.0.0/0` in Atlas Network Access |
| `401 Invalid email or password` on demo login | Atlas database has not been seeded | Run `npm run seed` against your Atlas `MONGODB_URI` |
| Works locally but fails on Vercel | Local `mongodb://127.0.0.1:27017` used in cloud | Replace with an Atlas `mongodb+srv://` URI in Vercel settings and redeploy |
| Redeploy needed after changing Env Vars | Vercel bakes env vars per deployment | Run `vercel --prod` after updating environment variables |
