# Sofra · سفرة

Surplus food marketplace. Restaurants, cafés, bakeries and hotels sell leftover food at a discount; customers reserve it online and pay at pickup. Fully bilingual (Arabic with right-to-left layout, and English).

**Stack:** MongoDB · Express · React (Vite) · Node.js. A shared package holds the business rules used by both sides.

## Features

| Area | What is included |
| --- | --- |
| Authentication | Register, sign in and out, profile, change password. Passwords hashed with bcrypt, JWT in an HTTP-only cookie, disabled accounts locked out immediately |
| Authorization | Three roles (customer, seller, admin). Enforced on every API route and mirrored by route guards in the UI. Sellers only see their own business data |
| Customer | Search nearby food with distance, price, sort and allergen filter. Listing page with a food safety panel. Cart, checkout, pickup code, order history, cancel before the cut-off, report a listing |
| Ordering | Multi-item checkout in one database transaction (all or nothing). Stock cannot be oversold. Pay at pickup |
| Seller | Register the business for verification, create listings with photo upload and mandatory food safety data, dashboard stats, complete pickups with the customer's code, reject orders with a reason, withdraw listings |
| Admin | Dashboard (users, sellers waiting, sales, portions rescued, orders per day), verify or reject or suspend businesses, enable or disable users, take down listings, view all orders, handle reports |
| Background jobs | Every minute: expire listings and mark uncollected orders as no-show. Every 5 minutes: pickup reminders |
| Bilingual | All text in Arabic and English, language switch, RTL layout, local number and currency formats, translated validation and API errors |

## Folders

```
sofra/
  shared/    rules shared by API and web: statuses, allowed moves, food safety limits, validation schemas
  server/    Express API (src/routes, src/services, src/models.js, src/jobs.js), tests, seed script
  client/    React app (src/pages, src/components, src/locales, src/context)
```

## Run it

You need Node 20 or newer and MongoDB running as a replica set (transactions need it). Docker is the easiest way:

```bash
npm install
cp .env.example server/.env        # set JWT_SECRET to a long random string
npm run db:up                      # MongoDB with a replica set, via Docker
npm run seed                       # demo data
npm run dev                        # API on :4000, web app on :5173
```

Open http://localhost:5173. Demo accounts (created by the seed):

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@sofra.test | Admin@12345 |
| Seller (verified) | seller@sofra.test | Seller@12345 |
| Seller (waiting for verification) | hotel@sofra.test | Seller@12345 |
| Customer | customer@sofra.test | Customer@12345 |

Change these before any real deployment. The seed deletes existing data.

## Tests

```bash
npm test
```

- `shared`: state machines and food safety rules.
- `server`: 29 integration tests against a real MongoDB replica set (auth, roles, verification, safety rules, checkout, 20-way race for 5 portions, rollback, no-show job, admin, uploads). The tests start their own `mongod`; set `MONGOD_BIN=/path/to/mongod` if it is not on your PATH. Without MongoDB they are skipped.
- `client`: translation completeness (every key used exists in both languages, every API error and validation key is translated).

## One-server deployment

```bash
npm run build                      # builds client/dist
NODE_ENV=production npm start -w server
```

In production the API also serves the built web app and the uploaded images. Set `JWT_SECRET`, `MONGODB_URI` (Atlas works), `CLIENT_ORIGIN` and, for real emails, `SMTP_URL`. Put it behind HTTPS (the auth cookie is `Secure` in production). Uploaded photos are stored on local disk in `server/uploads`; use a mounted volume or move them to object storage for multi-server setups.

## Rules worth knowing

- Only verified businesses can list. Suspending a business withdraws its listings and cancels active orders.
- Every listing needs the full food safety data (allergens, prepared and eat-by times, storage, reheating advice for cooked food, seller declaration). Customers must acknowledge allergens and the eat-by time at checkout.
- A customer can hold one active order per listing, up to the listing's per-customer cap. Cancelling is allowed until 30 minutes before pickup. Three no-shows in 30 days pause reservations.
- The food safety time limits in `shared/src/config.js` are **placeholders**. A food safety advisor must set the real values, and a lawyer should review the terms and the seller documents before launch.

## Not included (by design, for v1)

Online payment, delivery, ratings, push or SMS notifications (email only), phone sign-in with a one-time code, password reset by email. The code is structured so these can be added as modules (`server/src/services`, `server/src/routes`).
