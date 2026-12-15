# PlayFree Games — Google Search Console, Bing Webmaster & Analytics Setup Guide

---

## 1. Analytics Integration Implemented in Code

PlayFree now includes [`frontend/src/seo/analytics.js`](file:///C:/Users/ojesh_hpnmmdy/Downloads/Projects/PlayFree/frontend/src/seo/analytics.js) wired across navigation, search, game launches, completions, shares, favorites, and multiplayer rooms without collecting PII.

### Environment Variables (Render Static Site)

Existing tags preserved in `frontend/index.html`:
- Google Tag Manager (`GTM-PKQF8TJX`)
- Microsoft Clarity (`zryhypo1wo`)

Optional environment variables supported via `.env.example` / Render Static Site Environment settings:
- `VITE_GA_MEASUREMENT_ID` — Optional GA4 Measurement ID (format `G-XXXXXXXXXX`). When set, `initAnalytics()` loads `gtag.js` with `anonymize_ip: true` and routes all events to GA4 + `dataLayer`.
- `VITE_CF_BEACON_TOKEN` — Optional Cloudflare Web Analytics token. When set, `initAnalytics()` loads Cloudflare's privacy-friendly beacon asynchronously.

### Tracked Engagement Events

| Event Name | Trigger Location | Parameters |
|---|---|---|
| `page_view` | Client-side route navigation (`App.jsx`) | `page_path`, `page_title` |
| `game_open` | Clicking Play on any game card, spotlight, or game page | `game_slug`, `play_mode` |
| `game_start` | Starting a run in `engine.js` or `DinoRushGame.jsx` | `game_slug` |
| `game_restart` | Clicking Restart / Play Again | `game_slug` |
| `game_complete` | Finishing a run in `engine.js` or `DinoRushGame.jsx` | `game_slug`, `score`, `win`/`distance` |
| `game_share` | Copying game link, WhatsApp/X/Telegram share, PNG card download, or native share (`ShareCardModal.jsx`) | `game_slug`, `method` |
| `favorite_added` | Toggling heart button on a game | `game_slug` |
| `search_performed` | Typing >= 3 characters in sidebar search | `query` |
| `category_selected` | Navigating to `/category/:slug` | `category` |
| `daily_challenge_started` | Starting a Dino Rush run when daily challenge is active | `game_slug`, `date` |
| `multiplayer_room_created` | Creating a room in `OnlineShell.jsx` | `game_slug`, `is_public` |
| `multiplayer_room_joined` | Joining by code or Quick Match in `OnlineShell.jsx` | `game_slug`, `method` |
| `invite_link_copied` | Copying multiplayer invite link in `OnlineShell.jsx` | `game_slug` |

---

## 2. Google Search Console Setup (Cloudflare DNS Verification)

1. Open [Google Search Console](https://search.google.com/search-console) and add a **Domain property** for `play-free.games` (covers apex + subdomains + HTTPS automatically).
2. Copy the Google verification `TXT` record (`google-site-verification=...`).
3. In **Cloudflare Dashboard → `play-free.games` → DNS → Records**:
   - Add record: Type `TXT`, Name `@`, Content `<google-site-verification=...>`, TTL `Auto`.
4. Return to Search Console and click **Verify**.
5. Go to **Sitemaps** in Search Console and submit:
   - `https://play-free.games/sitemap.xml`
   *(Search Console automatically discovers `sitemap-pages.xml`, `sitemap-categories.xml`, `sitemap-games.xml`, and `sitemap-guides.xml` via the sitemap index.)*
6. Use **URL Inspection** to verify live crawling and request indexing on priority URLs:
   - `https://play-free.games/`
   - `https://play-free.games/games/dino-rush`
   - `https://play-free.games/games/chess`
   - `https://play-free.games/games/carrom`
   - `https://play-free.games/two-player`
   - `https://play-free.games/multiplayer`

---

## 3. Bing Webmaster Tools Setup

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) and choose **Import from Google Search Console** (fastest) or verify via Cloudflare CNAME/TXT.
2. Submit `https://play-free.games/sitemap.xml`.
3. Enable **IndexNow** if desired for rapid Bing/Yahoo/DuckDuckGo index updates whenever new games or guides deploy.

---

## 4. Ongoing Monitoring & SEO Measurement Dashboard Specification

### Weekly / Monthly Cadence

1. **Indexing Status (GSC → Pages):** Confirm all 85 sitemap URLs reach `Indexed` status; confirm `?room=` invite URLs, `/favorites`, `/recent`, and `*.onrender.com` stay excluded.
2. **Search Queries & CTR (GSC → Performance):**
   - Segment by Page Type (`/games/*`, `/category/*`, `/guides/*`, `/two-player`, `/multiplayer`) and Country (`IND`, `USA`, `GBR`, `CAN`, `AUS`, `PHL`, `IDN`).
   - Flag high-impression queries (>1,000 impressions) with CTR < 2% to refine `seoTitle` / `metaDescription` in `shared/gameSeoEntries.js`.
3. **Core Web Vitals (GSC → Core Web Vitals + PageSpeed Insights):**
   - Monitor Mobile & Desktop 75th-percentile **LCP <= 2.5s**, **INP <= 200ms**, **CLS <= 0.1**.
4. **Organic Gameplay Engagement (GA4 / GTM Dashboard):**
   - Track **Landing Page → `game_open` conversion rate** (target: >= 45% of organic visitors open a game).
   - Track **`game_open` → `game_start` rate**, **`game_restart` loops per user**, **`game_share` rate**, and **Multiplayer room creation rate**.
