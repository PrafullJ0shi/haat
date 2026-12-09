# Haat

![Haat, the catalogue home page](assets/banner.jpg)

[![Pages](https://github.com/PrafullJ0shi/haat/actions/workflows/pages.yml/badge.svg)](https://github.com/PrafullJ0shi/haat/actions/workflows/pages.yml)
[![Site](https://img.shields.io/website?url=https%3A%2F%2Fprafullj0shi.github.io%2Fhaat%2F&label=site)](https://prafullj0shi.github.io/haat/)
[![Stack](https://img.shields.io/badge/stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-1B1714)](https://github.com/PrafullJ0shi/haat)
[![Data](https://img.shields.io/badge/data-localStorage-0E5C56)](https://github.com/PrafullJ0shi/haat)

A static catalogue of household goods, priced in rupees. No framework and no build step. It runs from the files in this repository.

Live site: https://prafullj0shi.github.io/haat/

## Shop

- Search, category, price range and sort (price, rating, newest) on one catalogue of 32 goods in six categories.
- Product page with a quantity, stock and a saved list.
- Cart drawer: add, remove, change quantity, subtotal, GST at 18%, shipping (₹80, none from ₹2,500), and a total. The cart stays in `localStorage`.
- Wishlist in `localStorage`.
- Checkout form with validation. It ends on a mock order confirmation with an order id. No payment is taken. The confirmation says so.

## Admin

Open it from the footer only: [admin/index.html](admin/index.html).

Demo sign-in, checked in the browser and not a real account: username `admin`, password `haat2026`. The password is compared as a SHA-256 hash. The session sits in `sessionStorage`. Anyone can read the hash and the password. Do not use this for a real shop.

The catalogue and orders live in `localStorage`, seeded from `js/catalog.js` on first load. The shop reads that same store, so an edit in the admin shows up on the shop.

- Overview: order count, revenue, average order value, low-stock count, a plain bar chart of orders per day, and the latest orders.
- Products: search, sort, add, edit, delete, and inline stock.
- Orders: every checkout is saved, with status Pending, Packed, Shipped, Delivered or Cancelled, and a detail view. Cancelling returns the stock.
- Categories: add, rename, delete (delete is blocked while products still use the category).
- Reset the demo data, or export orders as CSV.

## Run it locally

The pages use ES modules, so open them through a local server rather than as files.

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080 . The admin is http://localhost:8080/admin/index.html .

## GitHub Pages

The workflow `.github/workflows/pages.yml` deploys the repository root to GitHub Pages on every push to `main`.

After this branch is merged:

1. In the repository, open Settings, then Pages.
2. Under Build and deployment, set Source to GitHub Actions.
3. If the `github-pages` environment asks for approval, approve the deployment.
4. The site is published at https://prafullj0shi.github.io/haat/ .

## Photographs

Product photographs are used under the [Unsplash License](https://unsplash.com/license). Files in `assets/products/` are 4:5 crops. The source address for each piece is also stored on the product in `js/catalog.js`.

| Piece | Photograph |
| --- | --- |
| Wool throws, folded | https://images.unsplash.com/photo-1600369672770-985fd30004eb |
| Cotton carpet, rolled | https://images.unsplash.com/photo-1600166898405-da9535204843 |
| Striped linen pillowcases | https://images.unsplash.com/photo-1616627561950-9f746e330187 |
| Checked wool throw | https://images.unsplash.com/photo-1578500494198-246f612d3b3d |
| Turned wood chair | https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237 |
| Oak chair, grey cloth | https://images.unsplash.com/photo-1598300042247-d088f8ab3a91 |
| Pale wood stool | https://images.unsplash.com/photo-1503602642458-232111445657 |
| Chair, black shell | https://images.unsplash.com/photo-1592078615290-033ee584e267 |
| Side chair, stained | https://images.unsplash.com/photo-1549497538-303791108f95 |
| Speckled cups, set of four | https://images.unsplash.com/photo-1610701596007-11502861dcfa |
| Blue-grey plates, set of six | https://images.unsplash.com/photo-1578749556568-bc2c40e68b61 |
| Speckled bottles, set of three | https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261 |
| White mug | https://images.unsplash.com/photo-1514228742587-6b1558fcca3d |
| Bud vases, pair | https://images.unsplash.com/photo-1490312278390-ab64016e0aa9 |
| Tea set, cup and pot | https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9 |
| Spiral notebooks, ruled | https://images.unsplash.com/photo-1531346878377-a5be20888e57 |
| Fountain pen | https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3 |
| Cotton rag sheets, pack of 10 | https://images.unsplash.com/photo-1586075010923-2dd4570fb338 |
| Notebook, open, ruled | https://images.unsplash.com/photo-1517842645767-c639042777db |
| Notebook, dark cover | https://images.unsplash.com/photo-1516414447565-b14be0adf13e |
| Clothbound books, mixed | https://images.unsplash.com/photo-1491841573634-28140fc7ced7 |
| Brass pendants, set of three | https://images.unsplash.com/photo-1540932239986-30128078f3c5 |
| Desk lamp, black | https://images.unsplash.com/photo-1507473885765-e6ed057f782c |
| Pendant shade, grey | https://images.unsplash.com/photo-1565814329452-e1efa11c5b89 |
| Pendant lamp, white | https://images.unsplash.com/photo-1513506003901-1e6a229e2d15 |
| Bottle, matte green | https://images.unsplash.com/photo-1602143407151-7111542de6e8 |
| Wildflower honey, 250 g | https://images.unsplash.com/photo-1471943311424-646960669fbc |
| Olive oil, 500 ml | https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5 |
| Assam tea, loose, 100 g | https://images.unsplash.com/photo-1571934811356-5cc061b6821f |
| Whole spices, assortment | https://images.unsplash.com/photo-1596040033229-a9821ebd058d |
| Coffee beans, 250 g | https://images.unsplash.com/photo-1447933601403-0c6688de566e |
| Herb mix, 40 g | https://images.unsplash.com/photo-1615485500704-8e990f9900f7 |

Type is Fraunces and Figtree. The colour and spacing rules are in `DESIGN.md`.
