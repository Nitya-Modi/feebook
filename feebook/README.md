# FeeBook

Fees and attendance tracker for tuition and coaching teachers.

- Batches and students, partial payments, pending list with days overdue
- One-tap WhatsApp reminder to the parent
- Daily attendance and a monthly PDF report per batch
- Read-only parent link (no login) showing fees and attendance

Stack: React (Vite) + Tailwind, Node/Express 5, MongoDB (Mongoose), JWT, PDFKit.

## Run locally

```bash
cd server && cp .env.example .env && npm install && npm run dev
cd client && npm install && npm run dev      # http://localhost:5173
```

## How fees are calculated
A student is billed `monthlyFee` for every month from the join month up to the current month.
Payments are applied to the oldest month first, so "days pending" counts from the first month
that is not fully paid.

## Deploy
Server on Render (set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`), client on Vercel
(set `VITE_API_URL` to `https://<render-url>/api`, add a rewrite of all routes to `/index.html`).
