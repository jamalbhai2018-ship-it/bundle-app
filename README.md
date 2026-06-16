# Bundle Upsell Manager — Shopify App

A full Shopify embedded app to create and manage product bundles / upsells, with real-time analytics and a storefront widget that displays on product pages.

---

## Features

- Create bundles with a main product + multiple add-ons
- Set discounted / original prices per add-on
- Live preview while editing
- Publish / Draft / Paused status control
- Analytics: visitors, click rate, add-to-cart, purchases
- Storefront widget auto-injects below "Add to Cart" on product pages
- Tracks analytics events (view, click, add_to_cart, purchase)
- Shopify Polaris UI — looks and feels native in admin

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express |
| Auth | Shopify App Bridge + OAuth |
| Database | SQLite (via better-sqlite3) |
| Frontend | React + Vite + Shopify Polaris |
| Storefront | Vanilla JS widget (no dependencies) |

---

## Setup

### 1. Create Shopify Partner App

1. Go to [partners.shopify.com](https://partners.shopify.com)
2. Apps → Create app → Public app
3. Copy API Key and API Secret

### 2. Install dependencies

```bash
npm install
cd web && npm install
cd web/frontend && npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in:
```
SHOPIFY_API_KEY=your_key
SHOPIFY_API_SECRET=your_secret
HOST=https://your-ngrok-url.com   # use ngrok during development
SCOPES=read_products,write_products,read_orders,write_orders
```

### 4. Run in development

Use [ngrok](https://ngrok.com) to expose localhost:

```bash
ngrok http 3000
```

Copy the HTTPS URL to your `.env` as `HOST`.

Then in Shopify Partner dashboard:
- Set App URL: `https://your-ngrok-url.com`
- Allowed redirect URL: `https://your-ngrok-url.com/api/auth/callback`

Start the app:

```bash
npm run dev
```

### 5. Install on development store

In Shopify Partners → Apps → Your app → Test on development store

---

## Add storefront widget to theme

### Option A — Theme editor (recommended)

1. In your `shopify.app.toml`, register a script tag or theme extension
2. The file `extensions/bundle-widget/src/bundle-widget.js` is the widget

### Option B — Manual (quick test)

1. Go to Online Store → Themes → Edit code
2. Open `layout/theme.liquid`
3. Before `</body>`, add:

```html
{% if template contains 'product' %}
  <script>
    window.bundleAppUrl = "https://your-app-url.com";
  </script>
  <script src="https://your-app-url.com/bundle-widget.js" defer></script>
{% endif %}
```

Then serve the widget file from your Express backend:

```js
// In server.js
app.use("/bundle-widget.js", express.static("extensions/bundle-widget/src/bundle-widget.js"));
```

---

## API Endpoints

### Admin (requires Shopify session)

| Method | Path | Description |
|---|---|---|
| GET | /api/bundles | List all bundles |
| GET | /api/bundles/:id | Get single bundle |
| POST | /api/bundles | Create bundle |
| PUT | /api/bundles/:id | Update bundle |
| DELETE | /api/bundles/:id | Delete bundle |
| PATCH | /api/bundles/:id/status | Toggle status |
| GET | /api/bundles/shopify/products | Fetch Shopify products |
| GET | /api/analytics | Analytics summary |
| GET | /api/analytics/:id/trend | Daily trend |

### Public (no auth — for storefront widget)

| Method | Path | Description |
|---|---|---|
| GET | /api/bundles/storefront?shop=&product_id= | Get published bundle for product |
| POST | /api/analytics/track | Track widget events |

---

## Database Schema

**bundles** — bundle definitions per shop  
**bundle_addons** — add-on products per bundle  
**bundle_analytics** — event tracking (view, click, add_to_cart, purchase)

---

## Deployment

Deploy to [Railway](https://railway.app), [Render](https://render.com), or [Heroku](https://heroku.com):

```bash
npm run build
npm start
```

Update `HOST` in `.env` to your production URL.

---

## Files Overview

```
shopify-bundle-app/
├── shopify.app.toml              # Shopify CLI config
├── .env.example                  # Environment template
├── web/
│   ├── server.js                 # Express server + Shopify auth
│   ├── shopify.js                # Shopify API setup
│   ├── database/db.js            # SQLite schema + connection
│   ├── routes/
│   │   ├── bundles.js            # Bundle CRUD + product picker
│   │   ├── analytics.js          # Analytics + event tracking
│   │   ├── storefront.js         # Public storefront API
│   │   └── webhooks.js           # Order webhooks
│   └── frontend/
│       ├── src/
│       │   ├── main.jsx          # App entry + Polaris + Bridge
│       │   ├── App.jsx           # Router
│       │   ├── pages/
│       │   │   ├── BundlesPage.jsx     # Bundle list + stats
│       │   │   ├── BundleEditPage.jsx  # Create/edit form
│       │   │   └── AnalyticsPage.jsx   # Analytics dashboard
│       │   ├── components/
│       │   │   ├── StatCards.jsx       # Summary stat cards
│       │   │   ├── BundlePreview.jsx   # Live widget preview
│       │   │   └── ProductPicker.jsx   # Product search modal
│       │   └── hooks/useApi.js         # Authenticated fetch wrapper
│       └── vite.config.js
└── extensions/
    └── bundle-widget/
        └── src/bundle-widget.js  # Storefront injection widget
```
