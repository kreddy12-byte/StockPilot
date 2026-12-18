# Demo walkthrough

Target length: 2 to 3 minutes. No recording was made. The available tools cannot record the live browser without inventing frames.

Use the existing Demo User account and the inventory already created in the UI. Do not present this script as a recording.

## Before recording

1. Start Docker, then `docker compose up -d`, and wait until `stockpilot-mongo` is healthy.
2. Start the API from `server` with `npm run dev` (http://localhost:5000).
3. Start the client from `client` with `npm run dev` (http://localhost:5173).
4. Sign in as Demo User. Confirm Overview shows 1 product and an inventory value of $23,970.00 before you press record. Do not create another account or load the seed catalog.
5. Record the browser window only. Do not show `server/.env` or a password.

## Script

1. **Register or sign in (about 20 seconds).** Open http://localhost:5173/. If signed out, the sign-in page is shown. Sign in as Demo User. The app lands on Overview. Do not register a second account.
2. **Dashboard (about 30 seconds).** Point out Products 1, Inventory value $23,970.00, Low stock 0, and Out of stock 0. Show the Electronics bar and the three recent Wireless Mouse rows. The health status can show the API and database as connected.
3. **Products (about 30 seconds).** Open Products. Show Wireless Mouse, SKU `ELEC-001`, category Electronics, price $799.00, and quantity 30. Open that product.
4. **Categories (about 20 seconds).** Open Categories. Show Electronics and the description “Computer accessories.” Do not create another category.
5. **Stock (about 40 seconds).** Open Stock and choose Wireless Mouse. Describe the transactions already recorded: a stock in of 10, from 25 to 35, note “Received shipment,” then a stock out of 5, from 35 to 30, note “Counter sale.” Do not record another movement during the video, or the quantity will no longer match the screenshots.
6. **Movements (about 20 seconds).** Open Movements. Show the three Wireless Mouse rows: opening stock 0 → 25, stock in 25 → 35, and stock out 35 → 30. Each row keeps the product name and SKU.

## Recording instructions

- Windows: press Win+G and use Xbox Game Bar, or use OBS Studio, and select the browser window.
- Keep the recording between 2 and 3 minutes.
- Stop if a page shows another account's data or an error. That is not the demo path.
- Save the file outside the repo, or place it in `submission/` only after checking that it contains no passwords or environment values.
- Do not commit or upload it until you decide to.
