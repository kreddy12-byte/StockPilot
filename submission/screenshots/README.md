# Screenshots

Captured from the running app at http://localhost:5173/ on 18 December 2026, after registering one local account in the UI and adding inventory through the pages. No seed script and no direct database edit were used.

| File | Screen | What it shows |
| --- | --- | --- |
| `01-login.png` | Sign in | Empty sign-in form, before the account was created |
| `02-dashboard.png` | Overview | 1 product, inventory value $23,970.00, Electronics chart, three recent movements |
| `03-products.png` | Products | Wireless Mouse, SKU ELEC-001, Electronics, $799.00, quantity 30 |
| `04-product-detail.png` | Product | Same product, reorder level 5, line value $23,970.00 |
| `05-stock.png` | Stock | Stock-out result: Wireless Mouse is now 30 (was 35) |
| `06-movements.png` | Movements | Opening stock 0 → 25, stock in 25 → 35, stock out 35 → 30 |

The price was entered as 799. The app formats money in US dollars, so the pages show `$799.00` rather than a rupee sign. The formatter was not changed.

The account name visible in the header is Demo User. The password is not stored in this folder.
