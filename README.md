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
- frontend/src/catalog.js, art.js and engine.js contain game names, illustrations and 20 canvas games.
- frontend/src/storage.js handles browser persistence and API synchronization.
- frontend/public contains the console illustration and fonts.
- frontend/dist contains the compiled Vite output. Rebuild after editing source.
- backend/server.js serves the compiled site and a JSON API using Node's built-in HTTP and SQLite modules.
- backend/test.js uses temporary data for API tests.

## Hosting and data

For a Node host use Node 23.1.0 or later, npm ci followed by npm run build, then npm start. On Node 23.1 through 23.3, the start and test scripts enable the experimental SQLite module; Node 23.4 and later do not require the flag. Set HOST=0.0.0.0 on a host that requires external binding. PORT defaults to 3000. Use HTTPS, a persistent writable DATA_DIR (defaults to backend/data), and one running instance. Do not publish the database. A static host can serve frontend/dist with browser-only saves.

GET /api/health reports readiness. GET and PUT /api/profile use an anonymous bearer key generated and stored by the browser. The database stores a hash of the key plus best scores, favorites and recent games. Clearing browser storage loses access. Scores are client supplied, suitable for personal records only. No accounts or cross-device recovery are included. Before a public launch configure rate limiting, data retention and backups.
