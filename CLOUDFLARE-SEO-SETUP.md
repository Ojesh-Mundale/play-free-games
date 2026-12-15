# PlayFree Games — Cloudflare & Hosting SEO Configuration Guide

**Domain:** `play-free.games`  
**Frontend Host:** Render Static Site (`frontend/dist`)  
**Backend Host:** Render Web Service (`backend/server.js`, Socket.IO + SQLite)  
**DNS / Edge:** Cloudflare

---

## 1. SSL/TLS & HTTPS Settings (Cloudflare → SSL/TLS)

- **SSL/TLS Encryption Mode:** Set to **Full (strict)** so traffic between Cloudflare and Render Static Site is end-to-end encrypted with valid certificates.
- **Always Use HTTPS:** **ON** (redirects `http://play-free.games/*` -> `https://play-free.games/*` with `301`). *(Already observed returning `301` in live audit.)*
- **Automatic HTTPS Rewrites:** **ON**.
- **Minimum TLS Version:** **TLS 1.2** (or TLS 1.3 enabled).

---

## 2. Canonical Hostname & Redirect Rules

- **Apex Canonical Domain:** `https://play-free.games`
- **WWW Redirect:** `https://www.play-free.games/*` -> `301` -> `https://play-free.games/$1` (verify path preservation! In our live check, `https://www.play-free.games` redirected to `https://play-free.games/`; ensure Cloudflare Bulk Redirect or Redirect Rule preserves `concat("https://play-free.games", http.request.uri.path)` so deep links like `www.play-free.games/games/dino-rush` redirect straight to `https://play-free.games/games/dino-rush` in 1 hop).
- **Prevent Duplicate Indexing of `*.onrender.com` Preview URLs:**
  - Every canonical tag inside `frontend/dist/*/index.html` already points explicitly to `https://play-free.games/...`.
  - In addition, configure Render Static Site HTTP Response Headers (in Render Dashboard → Static Site → **Headers** or via Cloudflare Transform Rule) so if Render's default `*.onrender.com` hostname is requested directly, or better yet block search indexing on `*.onrender.com` via a custom header or keep all internal links/sitemaps strictly on `https://play-free.games`. *(Note: Render Static Sites do not apply `X-Robots-Tag` conditionally by host in static headers alone, so ensure no external links point to your `.onrender.com` URL and verify `play-free.games` as the Domain Property in Search Console.)*

---

## 3. Caching & Compression Rules

### Static Site (`play-free.games`)
- **Compression:** Enable **Brotli** and **Gzip** in Cloudflare (`Speed → Optimization`).
- **Assets (`/assets/*`, `/og/*`, `*.ttf`, `*.svg`, `*.png`):**
  - Fingerprinted Vite assets under `/assets/*` can be cached with long TTL (`Cache-Control: public, max-age=31536000, immutable`).
  - OG images (`/og/*`), favicons, and subsetted fonts (`/bold.subset.ttf`, `/regular.subset.ttf`) can safely cache for 7–30 days (`max-age=604800`).
- **HTML & Sitemaps (`/*.html`, `/games/*`, `/category/*`, `/sitemap*.xml`, `/robots.txt`):**
  - Keep short edge/browser caching (`max-age=0, s-maxage=300`) so updated sitemaps, new games, and meta edits appear quickly after each Render deploy.

### Backend Web Service (`https://<backend>.onrender.com`)
- **DO NOT** proxy or cache `/api/*` or `/socket.io/*`. `backend/server.js` already sends `Cache-Control: no-store` on all `/api/` JSON responses.
- Keep `VITE_API_URL` pointed directly to the backend `onrender.com` origin as documented in `README.md`.

---

## 4. Crawler Access & Security / Bot Fight Settings (CRITICAL)

During our live audit, Cloudflare served its default managed `robots.txt` override (`# content-signal ...`) on `/robots.txt`!
Check **Cloudflare Dashboard → Security → Bots / AI Labyrinth / Content Signals**:
1. **Disable Cloudflare's "Override / Managed robots.txt"** (or "AI Crawl Control robots.txt management") if it overwrites our custom `frontend/dist/robots.txt`! Verify after deploying that `https://play-free.games/robots.txt` serves **our** `robots.txt` containing `Sitemap: https://play-free.games/sitemap.xml` rather than Cloudflare's generic template.
2. **Verified Search Engine Crawlers:**
   - Ensure **Security Level** is not set to "I'm Under Attack" and no WAF / Managed Challenge rule challenges `cf.client.bot` (Verified Bots such as Googlebot, Bingbot, Applebot, DuckDuckBot).
   - Never apply JS challenges or Turnstile to `/robots.txt`, `/sitemap.xml`, `/sitemap-*.xml`, `/og/*`, `/assets/*`, `/games/*`, `/category/*`, or `/guides/*`.
3. **Allow Asset Crawling:** Ensure `.js`, `.css`, `.svg`, `.png`, and `.ttf` files under `/assets/` and root are never blocked by hotlink protection or firewall rules—Googlebot requires CSS/JS access to render and validate layout.
