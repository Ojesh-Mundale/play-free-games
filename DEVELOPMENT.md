# PlayFree Games Upgrade — Development Checklist

## Phase 0 — Architecture & Navigation Foundation
- [x] Create `shared/gameCatalog.js` with dynamic game registry (preserving IDs `0..34`)
- [x] Update `backend/server.js` to validate IDs dynamically from `shared/gameCatalog.js`
- [x] Update sidebar navigation (`Home`, `All Games`, `Single Player`, `2 Player`, `Online Multiplayer`, `Recently Played`, `Favorites`, `New Games`)
- [x] Add player-mode badges (`1P`, `2P · Online`, `Online`), player-count filters, category filters, and search
- [x] Add unique Neobrutalist SVG thumbnail art for every new game (IDs `35..57`)

## Phase 1 — Single Player: Dino Rush
- [x] Dedicated folder `frontend/src/games/dino-rush/` separating rendering, physics, weather, obstacles, audio, and assets
- [x] Custom animated baby dinosaur (teal-green body, orange spikes, flowing scarf, expressive eyes/faces, run/jump/land/slide/glide, footprints, dust, water splashes, unlockable skins & accessories)
- [x] 10 auto-transitioning environments (Prehistoric Jungle, Desert Canyon, Rainforest, Frozen Mountains, Volcanic Valley, Underground Crystal Caves, Ancient Ruins, Floating Islands, Futuristic Neon City, Outer Space)
- [x] 10 dynamic weather & lighting effects affecting gameplay (Rain, Thunderstorms, Snow, Sandstorms, Fog, Strong Winds, Meteor Showers, Sunrise/Sunset, Night Mode, Rainbow Bonus)
- [x] 15 illustrated collectible power-ups with active HUD timers & cooldowns (WiFi, Airplane Mode, Battery, Magnet, Shield, Jetpack, Umbrella, Spring Boots, Clock, Heart, Ghost, Rocket, Mystery Box, Lightning, Golden Egg)
- [x] 25+ mechanically distinct obstacles requiring varied actions & survivable procedural generation
- [x] Coins, dinosaur eggs, distance tracking, personal high scores, daily challenges, achievements, unlockable skins, instant restart, full-screen, desktop & mobile controls, Web Audio SFX, offline support

## Phase 2 — Local & Online Two-Player Games (`frontend/src/games/two-player/` + `Online2PBridge.jsx`)
- [x] Shared local 2P wrapper (`Local2PShell.jsx`) with Player 1/2 indicators, WASD + Arrows + Multi-touch/shared touch, score history, rematch, restart, fullscreen, and "Play Online (2P Room)" toggle
- [x] 1. Chess (full legal moves, check/checkmate/stalemate, castling, en passant, promotion, move history, captured pieces, optional clocks, board rotation, local + online)
- [x] 2. Carrom (striker & coin physics, aiming/power, queen/cover/foul rules, wooden board visuals, local + online)
- [x] 3. Air Hockey (neon table, smooth puck physics, 2 paddles, multi-touch, first to 7, local + online)
- [x] 4. Table Tennis (2P paddles, ball acceleration/rebounds, difficulty settings, local + online)
- [x] 5. Connect Four (animated falling discs, win detection & highlight, local + online)
- [x] 6. Checkers (legal moves, multi-captures, king promotion, local + online)
- [x] 7. Dots and Boxes (selectable board sizes, turn-based lines, territory scoring, local + online)
- [x] 8. Mini Golf (illustrated courses, shot power, water, slopes, moving obstacles, local + online)
- [x] 9. Finger Football (physics discs, drag & release shooting, goals, fouls, match timer, local + online)
- [x] 10. Tug of War (simultaneous tapping, stamina management, animated characters, local + online)
- [x] 11. Reaction Duel (random signals, false-start detection, ms timing, best of 5, local + online)
- [x] 12. Table Curling (ice stones, direction/power/spin, proximity scoring, local + online)

## Phase 3 — Online Multiplayer Infrastructure
- [x] Install `socket.io` (backend) and `socket.io-client` (frontend)
- [x] Reusable Socket.IO room manager (`backend/multiplayer/roomManager.js`) with server-side validation, rate limiting, duplicate prevention, host migration, reconnection, inactive room cleanup
- [x] Branded connecting/waking-up screen (shown ONLY when entering Online Multiplayer)
- [x] Reusable Multiplayer Lobby UI (`OnlineShell.jsx`) with nickname, 8 original SVG avatars, create private room, 6-char room code join, public matchmaking, invite link, copy link, offline SVG QR code invite, ready/unready, host controls, 3-2-1 countdown, live scores, emoji reactions, rematch voting

## Phase 4 — Online Multiplayer Games (`frontend/src/games/online/` + `backend/multiplayer/onlineGamesEngine.js`)
- [x] 1. Draw & Guess (2–12 players)
- [x] 2. Secret Imposter (4–12 players)
- [x] 3. Typing Battle (2–8 players)
- [x] 4. Memory Battle (2–6 players)
- [x] 5. Word Chain (2–10 players)
- [x] 6. Mini Golf Online (2–8 players)
- [x] 7. Blind Builder (2 players)
- [x] 8. Invisible Tag (2–8 players)
- [x] 9. Territory Capture (2–8 players)
- [x] 10. Brain Battle (2–10 players)

## Phase 5 — Visual Polish & Performance Optimization
- [x] Unique custom SVG cover thumbnails for all 58 games
- [x] Individual lazy-loading chunks (`vite build`) so single/2P games load offline without backend
- [x] Mobile & laptop responsive layout fixes across dashboard cards, sidebar, hero, Dino Rush, 2P games, and online lobbies

## Phase 6 — Testing & Deployment Preparation
- [x] Expanded `backend/test.js` covering dynamic catalog integrity, profile API, and multi-client Socket.IO multiplayer rooms (`word-chain` + `chess` 2P online)
- [x] Verify final production build and all test suites pass
