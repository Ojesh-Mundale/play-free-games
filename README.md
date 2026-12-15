# PlayFree Games

## Run the included build

Install Node.js 23.1.0 or later. Extract the ZIP, open a terminal in PlayFree (the folder with this README), then run:

    npm start

Open http://localhost:3000 in your browser. Press Ctrl+C to stop. No dependency download is needed to serve the prebuilt version. Do not double-click index.html.

## Edit and rebuild

From the same directory, run:

    npm ci
    npm run build
    npm test
    npm start

To edit React with live reload, keep npm start running and run npm run dev in a second terminal. Open the Vite address it prints. The development proxy expects the API at 127.0.0.1 on port 3000.

## Project layout

- frontend/src/main.jsx contains the React dashboard, game cards and navigation.
- frontend/src/style.css contains Tailwind CSS imports and custom styling.
- frontend/src/catalog.js, art.js and engine.js contain game names, SVG illustrations, and the 35 classic browser games (with modular 3D/physics/puzzle/music/strategy engines in frontend/src/games/), plus Dino Rush (`frontend/src/games/dino-rush/`), 12 local & online 2-player games (`frontend/src/games/two-player/`), and 10 online multiplayer games (`frontend/src/games/online/`).
- shared/gameCatalog.js holds the authoritative dynamic catalog shared between frontend and backend.
- backend/multiplayer/ holds the Socket.IO room manager and server-authoritative multiplayer game engines.
- frontend/src/storage.js handles browser persistence and API synchronization.
- frontend/public contains the console illustration and fonts.
- frontend/dist contains the compiled Vite output. Rebuild after editing source.
- backend/server.js serves the compiled site and a JSON API using Node's built-in HTTP and SQLite modules.
- backend/test.js uses temporary data for API tests.

## Deploy to Render

Deploy the frontend and API as two separate services from the repository root.

### Static Site (frontend)

- **Root Directory:** repository root (leave blank)
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `frontend/dist`
- **Environment Variable:** `VITE_API_URL=https://<your-backend-service>.onrender.com`

Attach `play-free.games` and `www.play-free.games` to this Static Site. Set `VITE_API_URL` to the backend Web Service's `onrender.com` URL, without a trailing slash. Vite uses `/api` through its proxy when `VITE_API_URL` is unset, so local `npm run dev` continues to work.

### Web Service (backend API)

- **Root Directory:** repository root (leave blank)
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm start`
- **Environment Variable:** `DATA_DIR=/var/data`
- **Persistent Disk Mount Path:** `/var/data`

Use the Web Service's generated `onrender.com` URL as `VITE_API_URL` above. Do not attach either custom game domain to the backend. The backend listens on Render's `PORT` and binds to `0.0.0.0`.

Do not publish the database. Use HTTPS and one running backend instance.

The backend allows browser API requests from `https://play-free.games`, `https://www.play-free.games`, and the localhost development origins. It does not allow arbitrary origins.

GET `/api/health` reports readiness. GET and PUT `/api/profile` use an anonymous bearer key generated and stored by the browser. The database stores a hash of the key plus best scores, favorites and recent games. Clearing browser storage loses access. Scores are client supplied, suitable for personal records only. No accounts or cross-device recovery are included. Before a public launch configure rate limiting, data retention and backups.
