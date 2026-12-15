# PlayFree Games — 90-Day Organic Growth Plan

**Domain:** `https://play-free.games`  
**Starting Baseline (Measured 2026-12-15):** 1 indexed CSR URL (`/`), missing `sitemap.xml`, no game/category landing pages, no schema, no OG tags.  
**Post-Implementation Ready State:** 85 prerendered indexable URLs (Homepage, 5 Mode Hubs, Categories Hub, 9 Categories, 58 Games, Guides Hub, 5 Guides, 5 Info Pages), 5 XML sitemaps, full JSON-LD, 80 custom 1200×630 OG images, shareable score cards, and analytics events.

*(Note: All KPI figures below represent **targets** to measure in GSC/GA4 after deployment, clearly distinct from initial measured baselines.)*

---

## Days 1–30: Technical Indexing, Validation & Early Signal Capture

| Week | Priority Actions | Success Indicators / Targets |
|---|---|---|
| **Week 1** | Deploy updated build to Render Static Site; disable Cloudflare managed `robots.txt` override if active; verify `www` deep-link redirect; verify Google Search Console & Bing Webmaster via DNS; submit `sitemap.xml`; inspect & request indexing on top 10 priority URLs (`/`, `/games/dino-rush`, `/games/chess`, `/games/carrom`, `/two-player`, `/multiplayer`, `/games/draw-and-guess`, `/games/secret-imposter`, `/guides`). | 85/85 URLs submitted in GSC; 0 crawl errors; Rich Results Test valid on Homepage, Game, Category & Guide templates. |
| **Week 2** | Launch on Peerlist Launchpad, Product Hunt, and Show HN (`SOCIAL-GROWTH.md`); publish Guide #6 (*Fun Games to Play When Bored*); share 5 short gameplay clips on X, Reels, and YouTube Shorts targeting Dino Rush & Reaction Duel. | First 25–45 pages indexed in GSC; initial referral spikes & multiplayer room shares tracked (`multiplayer_room_created`). |
| **Week 3** | Submit to high-relevance free gaming & web directories (`itch.io`, `AlternativeTo`, `Game Jolt`, `IndieDB`, `Uneed`, `r/webgames` for `/games/dino-rush`, `r/SideProject`); publish Guide #7 (*Best Games to Play With Friends Online*). | 50+ pages indexed; 3–6 legitimate backlinks/profiles live; monitor GSC impressions in US, India, UK, PH, ID. |
| **Week 4** | Audit GSC Coverage & Core Web Vitals field/lab metrics; fix any query-parameter or crawl anomalies; publish Guide #8 (*Lightweight Games for Low-End Laptops & Chromebooks*); run 2nd batch of X/Shorts posts featuring 2P Carrom & Air Hockey. | 70+ of 85 pages indexed; CWV targets maintained (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1). |

---

## Days 31–60: Content Depth, Regional Demand & Linkable Loops

| Week | Priority Actions | Success Indicators / Targets |
|---|---|---|
| **Week 5** | Review first 30 days of GSC query data (`impressions`, `clicks`, `CTR`, `avg position`); optimize titles & meta descriptions on pages with high impressions and CTR < 2%; publish Guide #9 (*5-Minute Games for Short Breaks*). | 80+/85 pages indexed; CTR improvement on top 10 landing pages; rising long-tail impressions for 2P & no-download queries. |
| **Week 6** | Outreach to 10 Chromebook/education/remote-work bloggers and newsletters (`OFFPAGE-SEO.csv` & `SOCIAL-GROWTH.md`); publish Guide #10 (*Best 2P Games on One Phone*). | 2–5 editorial placements or newsletter features; sustained social referral visits to `/two-player` and `/games/carrom`. |
| **Week 7** | Create 10 Pinterest infographic pins linking directly to `/guides/*` and `/category/*`; publish Guide #11 (*Improve Reaction Time with Arcade Games*); spotlight `game_share` score card challenges on X & Reels. | Growing `game_share` and `invite_link_copied` events; higher returning-visitor ratio on solo high-score games. |
| **Week 8** | Publish Guide #12 (*Free Games Without Registration*) & Guide #13 (*Best Online Party Games for Groups*); refresh internal links from homepage & category hubs to top-performing guides. | All 58 game pages indexed; steady daily organic impressions across India, USA, UK, Canada, Australia, Philippines, Indonesia. |

---

## Days 61–90: Authority Compounding, Catalog Expansion & Optimization

| Week | Priority Actions | Success Indicators / Targets |
|---|---|---|
| **Week 9** | Analyze GA4 `game_open` and `game_complete` rates per landing page; improve above-the-fold CTA clarity or controls copy on any game page with high bounce rate; publish Guide #14 (*Keyboard-Only Browser Games*). | Landing-page-to-`game_open` rate >= 45% on organic traffic. |
| **Week 10** | Publish Guide #15 (*Daily Brain Warmups*) & Guide #16 (*How HTML5 Games Run Without Installing Apps*); pitch 5 casual variety streamers / YouTube creators on *Secret Imposter* & *Draw & Guess* viewer nights. | Repeat multiplayer room sessions from returning friend groups. |
| **Week 11** | Publish Guide #17 (*Best Free Mobile Browser Games*) & Guide #18 (*Memory & Sequence Strategies*); verify zero broken links, zero duplicate titles, and update `lastmod` only on meaningfully updated pages. | 100% index coverage of valid canonical URLs; 0 sitemap warnings. |
| **Week 12** | Publish Guide #19 (*How to Host a Browser Game Night*) & Guide #20 (*Dots & Boxes / Connect Four Tactics*); run full 90-day GSC + CWV + GA4 retrospective and plan next 5–10 new games using `shared/gameSeoData.js` automated SEO validation. | Complete 20-guide library live; repeatable growth engine for future PlayFree releases. |
