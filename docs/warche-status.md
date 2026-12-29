# Warche completion tracker

Requirements: [warche-spec.txt](./warche-spec.txt). Section numbers below refer to it.

This repository is a TanStack Start app, not a native Base44 app, so "Base44 entities and auth" in
the spec are replaced by server functions, a SQLite database and built-in email/password sessions.

## Working

| Area | What works |
| --- | --- |
| Brand and themes (2) | Supplied logo file, Carbon Dark, Carbon Light, Industrial Glass, reduced motion |
| Languages and currency (1) | English, Arabic (RTL), French; LBP display once the admin sets a rate |
| Catalog (5, 6) | Categories, search with Arabic/French folding, filters, sort, favorites, compare (up to 4), quantity tiers, specs, photos |
| Cart and orders (7) | Guest cart, sign-in at checkout, delivery areas, cash on delivery, server pricing, stock control, duplicate protection, manual review threshold, timeline, reorder, cancel request |
| Projects (9) | Create, delete, material list, budget vs. planned cost, send to cart |
| Quotations (10.3) | Free-text request, admin offer with validity, accept or decline |
| Calculators (10.1) | Tile boxes, paint litres |
| Admin (11) | Overview, order workflow, quote offers, product editor, categories, delivery areas, settings, demo-data removal |

## Partial

- Products: no variants, documents, video, bulk edit or CSV import.
- Projects: no rename, duplicate, archive, timeline or documents.
- Quotations: no line items, revision history, PDF export or conversion to an order.
- Admin: single administrator; no staff roles, supplier records, finance, customer suspension or homepage editor.
- Carbon Motion (13): hover, press, selection and entrance effects only.
- Admin studio and legal texts are English only.

## Not started

Reviews, notifications, support tickets, address book, company workspaces, QuickOrder, SmartScan,
price and stock alerts, Sample Board, Vault, reservations, Surplus, AI assistant, promotions, coupons.

## Needs the owner

- Real products, prices, photos, delivery areas and fees (current ones are labelled demo).
- Approved legal policies.
- Google sign-in client credentials; an email provider for verification and password reset.
- A host with a persistent disk and Node 22+. The default Cloudflare build target has no
  `node:sqlite` or local files, so it cannot run this as it is.

## Operating notes

- Admin: `/admin`, username `admin`, password from the `ADMIN_PASSWORD` environment variable.
- Data and uploads: `$WARCHE_DATA_DIR/warche` (falls back to `$ROULETTE_DATA_DIR`, then `.data`). Back it up.
- Tests: `bun run test`.
