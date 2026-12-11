# Elorik Beauty — Website (Vercel Ready)

This folder is the complete website. There is no build step — it deploys directly on Vercel.

## What is inside

- **Storefront (`index.html`)** — 6 products, choose a shade, set quantity, Add to Cart
- **Cart + Checkout** — name, phone, address, pincode
- **Payment — Google Pay ONLY** — your GPay QR / UPI ID is shown at checkout, the "Open in Google Pay App" button pays via UPI, then the customer enters the **UTR / Transaction ID**
- **Admin Panel (`admin.html`)** — login with PIN, update inventory / price / stock, add a new product, view orders, upload your QR
- **Images** — `images/` has 6 product photos (from your HD images)
- **Data** — `products.json` (default products + prices)

> Prices are currently placeholders (₹349, ₹299, ₹249, ₹279, ₹269, ₹399). Set your real prices and stock in Admin — those are what the store will show.

## Deploy on Vercel — 2 minutes

### Option 1 — Vercel Dashboard (easiest, no commands)
1. Log in at https://vercel.com → **Add New → Project**
2. Upload this folder, or import it from GitHub
   - Framework Preset: **Other** (there is no framework)
   - Build Command: **leave empty** — nothing is built
   - Output Directory: **leave empty / `.`**
3. Tap **Deploy**. You will get a link in about a minute, like `https://elorik-beauty.vercel.app`.

### Option 2 — Vercel CLI
```bash
cd elorik-website
npx vercel
# For production: npx vercel --prod
```

## First-day setup — Admin

1. Open the site and tap **Admin** (or `/admin.html`)
2. PIN: **1234** (default)
3. **Payment — Google Pay QR** tab:
   - Enter your **Google Pay UPI ID** (e.g. `your-name@okhdfcbank`) — a QR is generated automatically from it
   - Or **upload your real GPay QR** — Google Pay app → Show QR → screenshot → upload here
   - Enter your **WhatsApp number** (with 91)
   - **Save Payment Settings**
4. **Inventory / Price** tab: enter the **real price and stock** for every product → **Save Inventory**
5. In **Settings & Backup**, **change the Admin PIN** (from 1234 to your own PIN)
6. Download a backup with **Export All Data (JSON)** and keep it safe

## How orders come in

Customer: Cart → Checkout → scan the GPay QR and pay → enter the UTR and tap Place Order
You: Admin → **Orders** tab → check the payment in the Google Pay app using the UTR → change status: New → Confirmed → Packed → Shipped → Delivered

## Important — where data is saved

This is a static site (no server / database). So:
- Admin changes and orders are saved in **that browser's localStorage**.
- To see the same data on another phone/laptop: Admin → **Export** the JSON, then **Import** it there.
- For a permanent change, update `products.json` from the export and redeploy on Vercel — then everyone sees the new data.
- If you later want orders synced everywhere (a real database), Firebase / Supabase will need to be added — that is the next step. For now, this version runs without a server.

## Files

```
elorik-website/
├── index.html          # storefront + cart + checkout
├── admin.html          # admin panel
├── css/style.css
├── js/app.js           # store logic
├── js/admin.js         # admin logic
├── products.json       # default products / prices / stock
├── images/             # 6 product photos
├── vercel.json
└── README.md           # this file
```
