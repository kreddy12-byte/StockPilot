# StockPilot

StockPilot is an inventory app for independently authenticated users. Each person registers or signs in with their own account. Categories, products, stock levels, and movement history belong to that account. Another account cannot see or change those records.

## Prerequisites

- Windows 10 or 11
- Node.js 20 or newer (built with Node.js 24)
- npm 11
- Docker Desktop, running

## Setup

Open PowerShell in `C:\StockPilot`.

1. Create the API environment file:

```powershell
Copy-Item .env.example server\.env
```

The API reads `server\.env`. Replace `JWT_SECRET` with a random string of at least 32 characters before you start the API. The API exits if that value is missing, shorter than 32 characters, or still the example placeholder. Replace `SEED_DEMO_PASSWORD` with a real local demo password only when you are ready to run the seed command. Leave the placeholder in place if you do not want demo data.

2. Start MongoDB:

```powershell
docker compose up -d
```

The database is a single-node replica set named `rs0` on `localhost:27017`. Replica-set mode is required so a stock change can commit the quantity update and the history record in one transaction. The first start downloads the MongoDB image and can take a few minutes. Wait until `stockpilot-mongo` is healthy:

```powershell
docker compose ps
```

3. Install and start the API (terminal 1):

```powershell
cd server
npm install
npm run dev
```

The API listens on http://localhost:5000. Health check: http://localhost:5000/api/health

4. Install and start the web app (terminal 2):

```powershell
cd C:\StockPilot\client
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to the API.

## Architecture

The app is a local development setup. It is not a deployment guide.

- **Client** (`client/`): React, Vite, and Tailwind CSS. Vite serves the pages on port 5173 and proxies `/api` to the API.
- **Server** (`server/`): Node.js, Express, and Mongoose. Express serves the JSON API on port 5000. Mongoose talks to MongoDB.
- **Database**: MongoDB 7 as a single-node replica set named `rs0`. The replica set is what lets stock updates use a multi-document transaction.

Signed-in pages:

| Page | What it does |
| --- | --- |
| Overview | Totals, inventory value, low stock, out of stock, units by category, and recent movements for the signed-in user |
| Products | Search, filter, sort, and page through that user's products. Create, edit, and open one product |
| Categories | Create, edit, and delete that user's categories |
| Stock | Record stock in or stock out for one of that user's products |
| Movements | List that user's stock history, including rows kept after a product is deleted |

Sign-in and registration are separate public pages. They do not show inventory.

The API checks the bearer token on inventory routes. It stores users, categories, products, and movements. Stock in and stock out update quantity and insert the movement in one transaction. The dashboard route adds up that user's own records. `GET /api/health` is public and reports whether the API can reach the database.

## Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | API port. Default `5000`. |
| `MONGO_URI` | MongoDB URI. Keep `replicaSet=rs0`. |
| `CLIENT_ORIGIN` | Browser origin allowed by CORS. |
| `JWT_SECRET` | Signs login tokens. At least 32 characters. The API exits if this is missing, shorter than 32 characters, or still the example placeholder. |
| `SEED_DEMO_PASSWORD` | Password the seed script stores for the demo user. The script reads this from `server/.env`. It refuses to run while the value is missing or still the example placeholder. Replace the placeholder with a real local demo password before `npm run seed`. |

`server/.env` is gitignored. Do not commit it. Do not put the real secret or the demo password in this file's committed examples.

## Demo data

`server/src/seed/demoData.js` holds Ava Patel, five categories, and fifteen products. Supplier names are stored as text on each product. The server does not load this file on startup.

The example value of `SEED_DEMO_PASSWORD` is a placeholder. Replace it in `server/.env` with a real local demo password, then run:

```powershell
cd C:\StockPilot\server
npm run seed
```

If that user already has products, the command exits without changing data. It also refuses to run against `stockpilot_test`.

## Inventory

Each account sees only its own categories, products, and movements. Quantity changes go through stock in and stock out. Both use a MongoDB transaction: an atomic `$inc` on quantity, then the movement insert. Stock out also requires `quantity` to be at least the requested amount, so stock cannot go negative. Product edits cannot set quantity. Deleting a product keeps movement history, which stores the SKU and name on each row.

Overview totals, inventory value, low-stock and out-of-stock counts, the category chart, and recent movements are calculated from that user's records. `GET /api/health` is still public and is shown only as a small status pill.

Manual check:

1. Register two accounts.
2. In the first account, add a category and a product with an opening quantity.
3. Confirm Overview shows that product, its value, and the category chart.
4. Stock in twice, then try to stock out more than the quantity on hand.
5. Delete the product and confirm Movements still shows its name and SKU.
6. Sign in as the second account and confirm Overview is empty.

## Limitations

- There is no supplier-management module. A product can store a supplier name as text.
- The stock page and the movement product filter load at most 100 products.
- The client has no dedicated test script. API tests are run from `server` with `npm test`.
- Logout removes the token in the browser. It does not revoke that JWT on the server. A copied token keeps working until it expires.

## API defaults

- Helmet sets secure response headers.
- CORS allows only `CLIENT_ORIGIN`.
- `/api` is rate limited.
- `/api/auth` allows 20 requests per 15 minutes.

## Authentication

| Method | Path | Result |
| --- | --- | --- |
| `POST` | `/api/auth/register` | `201` and a token |
| `POST` | `/api/auth/login` | `200` and a token |
| `GET` | `/api/auth/me` | current user, requires `Authorization: Bearer` |
| `POST` | `/api/auth/logout` | `204`. The browser then deletes its token |
| `GET` | `/api/health` | public, no token required |

Passwords are hashed with bcrypt. Tokens expire after 8 hours. Logout does not invalidate a token early; the browser deletes it, and a copied token keeps working until it expires.

Run the tests from `server` after MongoDB is up:

```powershell
cd C:\StockPilot\server
npm test
```

The test command runs files one at a time. Every test file refuses to connect unless the database name is exactly `stockpilot_test`. Inventory cleanup deletes only the users and records that file created.

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `server` | `npm run dev` | API with reload |
| `server` | `npm start` | API |
| `server` | `npm test` | Auth and inventory tests, one file at a time |
| `server` | `npm run seed` | Load demo catalog when the demo user has no products |
| `client` | `npm run dev` | Web app |
| `client` | `npm run build` | Build the web app files |

## Troubleshooting

- Docker command fails with a named pipe error: start Docker Desktop and wait until it reports running, then run `docker compose up -d` again.
- `/api/health` returns `database: disconnected`: check `docker compose ps`. The replica set can take a short time after the first boot. Restart the API after MongoDB is healthy.
- Port 5000 or 5173 already in use: stop the other process or change `PORT` and the Vite proxy together.
- Vite fails with `Application Control policy has blocked` on `rollup.win32-x64-msvc.node`: this machine blocks that native addon. The client `package.json` overrides `rollup` with `@rollup/wasm-node`, which is the WebAssembly build. Re-run `npm install` in `client` if you see the native error.

## AI-Assisted Development Experience

StockPilot was built with AI assistance in Cursor. The assistant drafted structure, implementation, and documentation from the requested milestones. Each result was reviewed in the project and checked against the running app, the API tests, and the browser. This section does not include prompts or tool logs. That implementation work is not attributed to Code0.

After the implementation, Code0 was used for a repository audit. It inspected stock handling, authentication, rate limiting, and the tests. It identified potential concurrency concerns in stock updates and suggested improvements. It attempted to run the tests, but MongoDB was unavailable. It began investigating a concurrency fix and stopped because its OpenRouter quota was exhausted. No Code0 implementation was completed, and that audit was not independently verified. No Code0 prompts are included here.

The work fell into five areas:

1. **MERN setup and architecture.** The React and Vite client, the Express API, and the MongoDB connection were organized into separate frontend and backend responsibilities.
2. **Authentication and protected routes.** Registration, login, password hashing, JWT checks, and the signed-in pages were added so each account sees only its own inventory.
3. **Products and inventory operations.** Categories, products, SKU checks, stock in, stock out, movement history, and dashboard figures were added. Stock out cannot take quantity below zero.
4. **Dashboard, responsive layout, and accessibility.** Shared page controls, the overview chart, and the inventory pages were refined for desktop, tablet, and mobile, including keyboard use and confirmation dialogs.
5. **Testing, documentation, and final checks.** The API test suite, the client production build, the README, and the ignore rules were reviewed. The repository remote is https://github.com/kreddy12-byte/StockPilot.

Independent checks covered the health endpoint and database connection, registration and login, invalid credentials, protected API access, product create and edit, stock quantity changes, movement history, account isolation, desktop and small-screen layouts, keyboard focus, and confirmation dialogs. The API tests run from `server` with `npm test`. The client build runs with `npm run build`. Browser passes covered the main inventory workflow. The screenshots are:

- [Sign in](submission/screenshots/01-login.png)
- [Overview](submission/screenshots/02-dashboard.png)
- [Products](submission/screenshots/03-products.png)
- [Product details](submission/screenshots/04-product-detail.png)
- [Stock](submission/screenshots/05-stock.png)
- [Movements](submission/screenshots/06-movements.png)
