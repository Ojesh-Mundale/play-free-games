# PlayFree Games — Render Deployment & Post-Deploy SEO Checklist

---

## 1. Render Static Site Configuration (Preserved & Compatible)

No framework migration or Render plan change is required. Keep your existing Render Static Site configuration from `README.md`:

- **Root Directory:** *(repository root — leave blank)*
- **Build Command:** `npm ci && npm run build`
  - Runs `vite build` (client bundle)
  - Runs `vite build --ssr src/entry-server.jsx --outDir .ssr-tmp`
  - Runs `node ../scripts/prerender-and-seo.mjs` (validates SEO metadata, prerenders 85 static HTML routes + `404.html`, generates `robots.txt` and 5 XML sitemaps, cleans up `.ssr-tmp`)
- **Publish Directory:** `frontend/dist`
- **Environment Variables:**
  - `VITE_API_URL=https://<your-backend-service>.onrender.com`
  - Optional: `VITE_GA_MEASUREMENT_ID=G-...`
  - Optional: `VITE_CF_BEACON_TOKEN=...`

### Important Render Static Site Routing Note (No Wildcard Rewrite Needed!)

Because `scripts/prerender-and-seo.mjs` writes real static `index.html` files for every route (`frontend/dist/games/dino-rush/index.html`, `frontend/dist/category/arcade/index.html`, `frontend/dist/guides/index.html`, etc.) **plus** `frontend/dist/404.html`:
- Valid URLs like `/games/dino-rush` and `/category/arcade` serve **HTTP 200 OK** with complete prerendered HTML directly from disk!
- Invalid URLs like `/nonexistent-page` serve **HTTP 404 Not Found** with our branded `404.html` recovery page (never soft-404ing with HTTP 200!).
- **Do NOT** add a catch-all `/* -> /index.html` `200` rewrite rule in Render, because that would break genuine 404 status codes on invalid URLs.

---

## 2. Render Web Service (Backend API)

Keep existing backend settings from `README.md`:
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm start`
- **Environment Variable:** `DATA_DIR=/var/data`
- **Persistent Disk Mount Path:** `/var/data`

`backend/server.js` has also been updated so directory-style static routes (`/games/dino-rush`) and `404.html` work identically when running `npm start` locally.

---

## 3. Immediate Post-Deploy Verification Checklist

After pushing to `main` and waiting for Render Static Site deploy to go green:

1. **Verify `robots.txt`:** Open `https://play-free.games/robots.txt` — confirm it lists `Sitemap: https://play-free.games/sitemap.xml` and NOT Cloudflare's generic placeholder. (If Cloudflare overwrote it, turn off Cloudflare Managed `robots.txt` in `CLOUDFLARE-SEO-SETUP.md`.)
2. **Verify `sitemap.xml`:** Open `https://play-free.games/sitemap.xml` and all 4 child sitemaps (`sitemap-pages.xml`, `sitemap-categories.xml`, `sitemap-games.xml`, `sitemap-guides.xml`) — confirm `200 OK` XML responses.
3. **Verify Prerendered Game URLs:** Check `view-source:https://play-free.games/games/dino-rush` and `view-source:https://play-free.games/games/chess` — confirm `200 OK`, unique `<title>`, `<link rel="canonical">`, JSON-LD `<script type="application/ld+json">`, `<h1>`, and full instructions in raw HTML.
4. **Verify Genuine 404:** Visit `https://play-free.games/this-route-does-not-exist` — confirm HTTP status `404` and branded recovery page.
5. **Verify OG Images:** Open `https://play-free.games/og/home.png` and `https://play-free.games/og/games/dino-rush.png` and test a link in X/WhatsApp/LinkedIn/OpenGraph previewers.
6. **Run Rich Results & Schema Validation:** Test `/`, `/games/dino-rush`, `/games/chess`, and `/guides/how-to-improve-dino-rush-high-score` in [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema.org Validator](https://validator.schema.org/).
7. **Submit to Search Console & Bing:** Submit `https://play-free.games/sitemap.xml` per `SEARCH-CONSOLE-SETUP.md`.
