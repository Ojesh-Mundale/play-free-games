import { GAME_CATALOG, CATEGORIES } from "./gameCatalog.js";
import { GAME_SEO_ENTRIES } from "./gameSeoEntries.js";

export const SITE_URL = "https://play-free.games";
export const SITE_NAME = "PlayFree Games";
export const SITE_SHORT_NAME = "PlayFree";
export const CONTACT_EMAIL = "computerscienceconnect@gmail.com";
export const COFFEE_URL = "https://buymeacoffee.com/ojesh";
export const DEFAULT_OG_IMAGE = "/og/home.png";

export const HOME_SEO = {
  path: "/",
  seoTitle: "Play Free Games Online – No Downloads | PlayFree",
  metaDescription:
    "Play 58 free browser games instantly on PlayFree. Enjoy Dino Rush, Chess, Carrom, puzzle, arcade, 2-player, and online multiplayer party games with no downloads or login.",
  h1: "Play Free Online Games",
  subtitle:
    "Discover free browser games you can play instantly on your phone or computer. No downloads or registration required.",
  primaryKeyword: "free online games",
  secondaryKeywords: [
    "play free games",
    "browser games no download",
    "games without login",
    "2 player games online",
    "multiplayer browser games",
  ],
  ogImage: "/og/home.png",
  lastmod: "2026-12-15",
  faqs: [
    {
      q: "Do I need to download anything or create an account to play on PlayFree?",
      a: "No. All 58 games on PlayFree run directly inside your mobile or desktop web browser with zero downloads, zero app installations, and zero account sign-ups.",
    },
    {
      q: "Can I play two-player and multiplayer games with friends on PlayFree?",
      a: "Yes. PlayFree includes 12 two-player games you can play either on the same device or in private 2P online rooms, plus 10 online multiplayer party games supporting 2 to 12 players via 6-character room codes, shareable links, and QR codes.",
    },
    {
      q: "Do single-player games work on Chromebooks, low-end laptops, and phones?",
      a: "Yes. Every game is built with lightweight HTML5 canvas and responsive touch/keyboard controls, and single-player plus local 2-player games start immediately without waiting on any backend server.",
    },
    {
      q: "How are my high scores and favorites saved without an account?",
      a: "PlayFree stores your favorites, recently played list, and personal best scores locally in your browser and optionally syncs them to an anonymous browser key when connected.",
    },
  ],
};

export const MODE_PAGES = [
  {
    path: "/games",
    navName: "All Games",
    seoTitle: "All 58 Free Online Browser Games – Instant Play | PlayFree",
    metaDescription:
      "Browse all 58 free HTML5 browser games on PlayFree. Filter single-player arcade, 2-player board & sports duels, and 2–12 player online rooms—zero downloads.",
    h1: "All Free Browser Games",
    intro:
      "Explore the complete PlayFree library of 58 instant-play HTML5 games. Every title launches straight in your browser across desktop, Chromebook, and mobile devices without downloads or registration.",
    primaryKeyword: "free browser games",
    secondaryKeywords: ["all free online games", "no download games", "instant play games"],
    ogImage: "/og/games.png",
    lastmod: "2026-12-15",
    filter: () => true,
    faqs: [
      {
        q: "How many games are available on PlayFree?",
        a: "PlayFree currently hosts 58 playable games: 36 single-player games, 12 two-player games (local and online), and 10 online multiplayer party games.",
      },
      {
        q: "Are all 58 games completely free?",
        a: "Yes, every game is 100% free to play with no paywalls or subscriptions.",
      },
    ],
  },
  {
    path: "/single-player",
    navName: "Single Player",
    seoTitle: "Free Single Player Browser Games – Play Instantly | PlayFree",
    metaDescription:
      "Play 36 free single-player browser games with no login. Try Dino Rush, 3D rooftop & marble games, logic puzzles, and quick 1-minute arcade runs.",
    h1: "Single Player Browser Games",
    intro:
      "Jump straight into 36 solo browser games crafted for quick breaks, high-score chases, and offline-friendly play. From Dino Rush's 10 biomes and 3D challenges like Rooftop Courier to brain-teasing logic puzzles like Alibi Matrix, every solo title loads locally without waiting on any server.",
    primaryKeyword: "single player browser games",
    secondaryKeywords: ["free solo games online", "games to play when bored", "lightweight browser games"],
    ogImage: "/og/single-player.png",
    lastmod: "2026-12-15",
    filter: (g) => g.playMode === "single",
    faqs: [
      {
        q: "Do single-player games work if the multiplayer server is offline?",
        a: "Yes. Single-player games load directly from static browser assets and never wait on backend availability.",
      },
      {
        q: "Which single-player games work well on low-end laptops?",
        a: "All 36 single-player games run smoothly on standard laptops and Chromebooks, and the 3D WebGL titles even include automatic 2D fallbacks.",
      },
    ],
  },
  {
    path: "/two-player",
    navName: "2 Player",
    seoTitle: "2 Player Games Online & Same Device – Free | PlayFree",
    metaDescription:
      "Play 12 free 2 player games on one computer, same phone, or online in private 2P rooms. Includes Chess, Carrom, Air Hockey, Table Tennis, Mini Golf & Checkers.",
    h1: "2 Player Games – Same Device & Online",
    intro:
      "Challenge a friend side-by-side on one keyboard or touchscreen—or switch any match to a private 2-Player Online Room with one click. Play full-rules Chess, Carrom, Air Hockey, Table Tennis, Connect Four, Checkers, Dots and Boxes, Mini Golf, Finger Football, Tug of War, Reaction Duel, and Table Curling.",
    primaryKeyword: "2 player games online",
    secondaryKeywords: ["two player games same device", "2 player games same keyboard", "2 player games one phone", "games for couples"],
    ogImage: "/og/two-player.png",
    lastmod: "2026-12-15",
    filter: (g) => g.playMode === "local2p",
    faqs: [
      {
        q: "Can two people play on the exact same phone or laptop?",
        a: "Yes. All 12 two-player games support same-device play using split keyboard keys (WASD + Arrows), turn-based taps, or multi-touch controls.",
      },
      {
        q: "Can we also play these 2-player games from different devices?",
        a: "Yes. Inside every 2-player game, click Play Online (2P Room) to share a 6-character code, invite link, or QR code.",
      },
    ],
  },
  {
    path: "/multiplayer",
    navName: "Online Multiplayer",
    seoTitle: "Online Multiplayer Browser Games With Friends – Free | PlayFree",
    metaDescription:
      "Play 10 free online multiplayer party games with room codes and invite links. Enjoy Draw & Guess, Secret Imposter, Typing Battle, Word Chain, and Brain Battle.",
    h1: "Online Multiplayer Games With Friends",
    intro:
      "Host instant private party rooms or jump into public matchmaking for 2 to 12 players—no accounts or downloads needed. Create a room in seconds, share your 6-character code or QR invite, and play Draw & Guess, Secret Imposter, Typing Battle, Word Chain, Territory Capture, and more in real time.",
    primaryKeyword: "online multiplayer games with friends",
    secondaryKeywords: ["online party games", "multiplayer games without login", "private room games", "games with room codes"],
    ogImage: "/og/multiplayer.png",
    lastmod: "2026-12-15",
    filter: (g) => g.playMode === "online",
    faqs: [
      {
        q: "How do I invite friends to a multiplayer game on PlayFree?",
        a: "Open any multiplayer game, click Create Private Room, and share the generated invite link, 6-character room code, or QR code.",
      },
      {
        q: "How many players can join an online party room?",
        a: "Room capacities range from 2 players (Blind Builder) up to 12 players (Draw & Guess and Secret Imposter).",
      },
    ],
  },
  {
    path: "/new-games",
    navName: "New Games",
    seoTitle: "New Free Browser Games – Latest Releases | PlayFree",
    metaDescription:
      "Discover the 23 newest free games on PlayFree, featuring Dino Rush, 12 online & local 2-player duels, and 10 live multiplayer party games.",
    h1: "New Free Games on PlayFree",
    intro:
      "Check out the newest additions to PlayFree Games: our flagship multi-biome Dino Rush adventure, 12 head-to-head 2-player classics, and 10 real-time Socket.IO multiplayer party games.",
    primaryKeyword: "new free browser games",
    secondaryKeywords: ["new online games", "latest browser games", "free html5 games 2026"],
    ogImage: "/og/new-games.png",
    lastmod: "2026-12-15",
    filter: (g) => Boolean(g.isNew),
    faqs: [
      {
        q: "Which games were added most recently to PlayFree?",
        a: "The newest wave includes Dino Rush, 12 local/online 2-player games (Chess, Carrom, Air Hockey, and more), and 10 online multiplayer games.",
      },
    ],
  },
];

export const CATEGORY_DEFINITIONS = [
  {
    slug: "arcade",
    name: "Arcade",
    genreIndex: 0,
    isCoreGenre: true,
    seoTitle: "Free Arcade Games Online – Play Browser Arcade | PlayFree",
    metaDescription:
      "Play free arcade games online with no downloads. Master Gravity Flip, Orbit Escape, Speed Tunnel, Skyhopper 3D, Air Hockey, and Tidepool Forge.",
    h1: "Free Arcade Games Online",
    intro:
      "Pure pick-up-and-play arcade action designed around tight timing, high scores, and crisp one-minute loops. Hop planets in Orbit Escape, reverse rings in Speed Tunnel, battle to 7 in Air Hockey, or double-jump across Skyhopper 3D.",
    primaryKeyword: "free arcade games",
    secondaryKeywords: ["arcade games online", "retro arcade browser games", "high score games"],
    ogImage: "/og/category/arcade.png",
    lastmod: "2026-12-15",
    filter: (g) => g.genre === 0,
    faqs: [
      { q: "Do PlayFree arcade games work with keyboard and touch?", a: "Yes. Every arcade title supports both keyboard shortcuts (Space/Arrows) and responsive on-screen touch controls." },
    ],
  },
  {
    slug: "action",
    name: "Action",
    genreIndex: 1,
    isCoreGenre: true,
    seoTitle: "Free Action Games Online – Fast Browser Action | PlayFree",
    metaDescription:
      "Play free action browser games instantly. Sprint through 10 biomes in Dino Rush, sneak past guards in Thief Dash, or battle in Invisible Tag and Finger Football.",
    h1: "Free Action Games Online",
    intro:
      "Test your reflexes and spatial awareness across fast-paced solo survival runs, 2-player sports duels, and live stealth tag arenas. Dodge lasers, outrun your own shadow, or sprint across 10 biomes in Dino Rush.",
    primaryKeyword: "free action browser games",
    secondaryKeywords: ["action games online", "survival games browser", "fast paced browser games"],
    ogImage: "/og/category/action.png",
    lastmod: "2026-12-15",
    filter: (g) => g.genre === 1,
    faqs: [
      { q: "Are there multiplayer action games as well as solo runs?", a: "Yes—play solo in Dino Rush and Laser Escape, duel 2P in Table Tennis and Finger Football, or join 2–8 player Invisible Tag." },
    ],
  },
  {
    slug: "puzzle",
    name: "Puzzle",
    genreIndex: 2,
    isCoreGenre: true,
    seoTitle: "Free Puzzle Games Online – Logic, Word & Brain | PlayFree",
    metaDescription:
      "Play 14 free puzzle games online without downloading. Solve detective grids in Alibi Matrix, rotate circuits in Signal Relay, or play Draw & Guess and Word Chain.",
    h1: "Free Online Puzzle Games",
    intro:
      "Challenge your mind across logic grids, visual memory mazes, circuit routing, pixel art, word chains, and multiplayer deduction. Every puzzle runs directly in your browser with instant restarts and zero sign-ups.",
    primaryKeyword: "free puzzle games",
    secondaryKeywords: ["online puzzle games", "logic puzzle browser games", "word puzzle games online"],
    ogImage: "/og/category/puzzle.png",
    lastmod: "2026-12-15",
    filter: (g) => g.genre === 2,
    faqs: [
      { q: "Are there multiplayer puzzle games on PlayFree?", a: "Yes! Play Connect Four and Dots and Boxes 2-player, or join Memory Battle, Word Chain, Draw & Guess, and Brain Battle online." },
    ],
  },
  {
    slug: "skill",
    name: "Skill",
    genreIndex: 3,
    isCoreGenre: true,
    seoTitle: "Free Skill Games Online – Precision & Timing | PlayFree",
    metaDescription:
      "Play 14 free skill games in your browser. Test millisecond reflexes in Reaction Duel, aim Carrom and Mini Golf shots, stack skyscrapers, or race WPM in Typing Battle.",
    h1: "Free Skill & Precision Browser Games",
    intro:
      "Sharpen timing, aim, and hand-eye coordination across 14 skill-driven challenges—from Carrom, Mini Golf, and Table Curling to 3D marble mazes, skyscraper stacking, and live multiplayer WPM typing races.",
    primaryKeyword: "free skill games online",
    secondaryKeywords: ["timing browser games", "aiming games online", "reflex games free"],
    ogImage: "/og/category/skill.png",
    lastmod: "2026-12-15",
    filter: (g) => g.genre === 3,
    faqs: [
      { q: "Which skill games support two players?", a: "Carrom, Mini Golf, Reaction Duel, and Table Curling support both same-device and online 2-player rooms, while Mini Golf Online and Typing Battle support up to 8 players." },
    ],
  },
  {
    slug: "strategy",
    name: "Strategy",
    genreIndex: 4,
    isCoreGenre: true,
    seoTitle: "Free Strategy Games Online – Chess, Tactics & Party | PlayFree",
    metaDescription:
      "Play 13 free strategy games online without login. Challenge friends in Chess and Checkers, build bridges in Bridgeworks, or bluff in Secret Imposter.",
    h1: "Free Online Strategy Games",
    intro:
      "Outthink opponents across classic board games like Chess and Checkers, structural bridge engineering, turn-based territory capture, ecosystem balancing, and social deduction in Secret Imposter.",
    primaryKeyword: "free strategy games online",
    secondaryKeywords: ["board strategy browser games", "tactical games no download", "multiplayer strategy games"],
    ogImage: "/og/category/strategy.png",
    lastmod: "2026-12-15",
    filter: (g) => g.genre === 4,
    faqs: [
      { q: "Can I play strategy board games with a friend online?", a: "Yes. Chess, Checkers, Blind Builder, Territory Capture, and Secret Imposter all support private online rooms." },
    ],
  },
  {
    slug: "sports",
    name: "Sports & Table",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Online Sports & Table Games – Carrom, Golf & Hockey | PlayFree",
    metaDescription:
      "Play free online sports and tabletop games: Carrom, Air Hockey, Table Tennis, Mini Golf, Finger Football, Table Curling, and Tug of War—local or online.",
    h1: "Free Online Sports & Table Games",
    intro:
      "Enjoy 8 competitive sports and tabletop favorites right in your browser. Pocket coins in Carrom, smash pucks in Air Hockey, curl granite stones in Table Curling, flick goals in Finger Football, or compete with 8 players in Mini Golf Online.",
    primaryKeyword: "online sports games",
    secondaryKeywords: ["free sports browser games", "carrom online", "air hockey online", "table tennis online"],
    ogImage: "/og/category/sports.png",
    lastmod: "2026-12-15",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("sports"),
    faqs: [
      { q: "Can I play all sports games with two players?", a: "Yes! Every sports game on PlayFree supports 2-player matches, either on the same device or online in private rooms." },
    ],
  },
  {
    slug: "physics",
    name: "Physics",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Physics Games Online – Bridges, Marble & Golf | PlayFree",
    metaDescription:
      "Play 10 free physics browser games with no download. Engineer bridges in Bridgeworks, smash towers in Cannon Trajectory, draw ramps, or play Carrom & Mini Golf.",
    h1: "Free Physics Browser Games",
    intro:
      "Experiment with gravity, momentum, friction, and elastic collisions across 10 physics-powered browser games—including truss bridge engineering, artillery demolition, 3D board tilting, drawn marble contraptions, and multiplayer putting.",
    primaryKeyword: "free physics games online",
    secondaryKeywords: ["physics browser games", "bridge builder online", "marble physics game"],
    ogImage: "/og/category/physics.png",
    lastmod: "2026-12-15",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("physics"),
    faqs: [
      { q: "Are PlayFree physics games single-player or multiplayer?", a: "Both—Bridgeworks, Cannon Trajectory, Sketchwright, and Tilt Labyrinth 3D are solo challenges, while Carrom, Air Hockey, Mini Golf, and Table Curling offer 2P and multiplayer physics duels." },
    ],
  },
  {
    slug: "brain-games",
    name: "Brain Games",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Brain Games Online – Memory, Logic & Math | PlayFree",
    metaDescription:
      "Train memory, logic, and quick thinking with 12 free brain games online. Play Alibi Matrix, Signal Relay, Invisible Maze, Chess, Memory Battle, and Brain Battle.",
    h1: "Free Brain & Logic Games Online",
    intro:
      "Exercise pattern recognition, deductive reasoning, mental arithmetic, and vocabulary across 12 engaging brain games. Solve procedural mysteries, route dual circuits, memorize hidden mazes, or compete live in Brain Battle and Word Chain.",
    primaryKeyword: "brain games online",
    secondaryKeywords: ["free brain training games", "memory games online", "logic games browser"],
    ogImage: "/og/category/brain-games.png",
    lastmod: "2026-12-15",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("brain-games"),
    faqs: [
      { q: "Which brain games can I play with friends?", a: "Challenge friends in Memory Battle, Word Chain, Brain Battle, Chess, Checkers, Connect Four, and Dots and Boxes." },
    ],
  },
  {
    slug: "drawing",
    name: "Drawing & Creative",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Drawing Games Online – Sketch, Pixel & Party | PlayFree",
    metaDescription:
      "Play free drawing and creative browser games with no download. Host 12-player Draw & Guess parties, paint 8×8 sprites in Pixel Forge, or draw physics ramps.",
    h1: "Free Drawing & Creative Browser Games",
    intro:
      "Turn your mouse or touchscreen into a game controller across four distinct drawing and creative titles—from multiplayer Pictionary-style guessing in Draw & Guess to 8×8 pixel art speedruns and physics ramp sketching.",
    primaryKeyword: "drawing games online",
    secondaryKeywords: ["draw and guess online", "creative browser games", "pixel art puzzle game"],
    ogImage: "/og/category/drawing.png",
    lastmod: "2026-12-15",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("drawing"),
    faqs: [
      { q: "Do drawing games work smoothly with touchscreens and mice?", a: "Yes. Draw & Guess, Draw to Escape, Sketchwright, and Pixel Forge all support smooth pointer dragging on desktop mice, trackpads, tablets, and phones." },
    ],
  },
];

export const INFO_PAGES = [
  {
    path: "/about",
    name: "About PlayFree",
    navLabel: "About PlayFree",
    icon: "Arcade",
    seoTitle: "About PlayFree Games – Free Instant Browser Arcade",
    metaDescription:
      "Learn about PlayFree Games: 58 free HTML5 single-player, 2-player, and online multiplayer games built for instant browser play with zero downloads or sign-ups.",
    h1: "About PlayFree Games",
    lead: "PlayFree Games is a lightweight browser gaming platform built so anyone can jump straight into single-player, two-player, and online multiplayer games in seconds—with zero downloads, zero accounts, and zero paywalls.",
    lastmod: "2026-12-15",
  },
  {
    path: "/contact",
    name: "Contact",
    navLabel: "Contact",
    icon: "mail",
    seoTitle: "Contact PlayFree Games – Feedback & Bug Reports",
    metaDescription:
      "Contact the PlayFree Games team to report bugs, share gameplay feedback, or suggest new single-player, 2-player, or multiplayer browser games.",
    h1: "Contact PlayFree Games",
    lead: "Have feedback, spotted a bug, or want to suggest a brand-new game idea for PlayFree Games? We would love to hear from you.",
    lastmod: "2026-12-15",
  },
  {
    path: "/privacy",
    name: "Privacy Policy",
    navLabel: "Privacy Policy",
    icon: "shield",
    seoTitle: "Privacy Policy | PlayFree Games",
    metaDescription:
      "Read PlayFree Games' Privacy Policy. Learn how we protect your privacy with zero account registration, anonymous local preference storage, and minimal aggregated telemetry.",
    h1: "Privacy Policy",
    lead: "Welcome to PlayFree Games. Your privacy matters to us, and this platform is built so you can jump straight into playing without creating an account, entering a password, or sharing personal details.",
    lastmod: "2026-12-15",
  },
  {
    path: "/terms",
    name: "Terms of Service",
    navLabel: "Terms of Service",
    icon: "scales",
    seoTitle: "Terms of Service | PlayFree Games",
    metaDescription:
      "Review the PlayFree Games Terms of Service covering free personal entertainment, fair use, saved local records, and original game content.",
    h1: "Terms of Service",
    lead: "By visiting and playing on PlayFree Games, you agree to these clear, straightforward terms designed to keep the platform free, reliable, and fun for everyone.",
    lastmod: "2026-12-15",
  },
  {
    path: "/usage-guidelines",
    name: "Usage Guidelines",
    navLabel: "Usage Guidelines",
    icon: "scroll",
    seoTitle: "Usage Guidelines & Controls Guide | PlayFree Games",
    metaDescription:
      "Learn keyboard shortcuts, touchscreen controls, accessibility features, and how to save favorites and scores on PlayFree Games.",
    h1: "Usage Guidelines",
    lead: "PlayFree Games is designed for instant, distraction-free play on phones, tablets, Chromebooks, and desktop computers. Here is a quick guide to getting the most out of every session.",
    lastmod: "2026-12-15",
  },
];

export const GUIDES = [
  {
    slug: "best-free-browser-games-without-downloads",
    title: "Best Free Browser Games Without Downloads (Instant Play Guide)",
    seoTitle: "Best Free Browser Games Without Downloads | PlayFree Guides",
    metaDescription:
      "Discover the best free HTML5 browser games you can play instantly without downloading or logging in—from Dino Rush and Rooftop Courier to Chess and Carrom.",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readTime: "5 min read",
    author: "PlayFree Editorial Team",
    primaryKeyword: "best free browser games without downloads",
    secondaryKeywords: ["games without downloading", "games without login", "games to play when bored"],
    ogImage: "/og/guides/best-free-browser-games-without-downloads.png",
    excerpt:
      "Skip app stores, installers, and forced logins. Here is a curated tour of PlayFree's fastest browser games across quick 1-minute breaks, 3D worlds, logic puzzles, and multiplayer rooms.",
    targetGames: ["dino-rush", "rooftop-courier", "alibi-matrix", "gravity-flip", "chess", "draw-and-guess"],
    relatedCategories: ["arcade", "puzzle", "sports"],
    sections: [
      {
        heading: "Why Lightweight HTML5 Browser Games Win for Quick Breaks",
        paragraphs: [
          "When you have five minutes between meetings, lectures, or commutes, waiting for a multi-gigabyte update or creating yet another password defeats the point. Browser-native HTML5 canvas and WebGL games launch in under a second, adapt cleanly to laptops and phones, and leave zero clutter on your storage.",
          "Every title on PlayFree is engineered to start with a single click—and single-player games never stall waiting on backend servers.",
        ],
      },
      {
        heading: "1. Best Endless Adventure: Dino Rush",
        paragraphs: [
          "If you enjoy classic offline dinosaur runners, Dino Rush elevates the formula with 10 transitioning biomes (from Prehistoric Jungle up to Outer Space), 10 dynamic weather systems that alter friction and visibility, 15 collectible power-ups like Jetpack and Coin Magnet, and daily challenges.",
        ],
      },
      {
        heading: "2. Best 3D Browser Pick: Rooftop Courier & Skyhopper 3D",
        paragraphs: [
          "You don't need a heavy launcher for 3D gameplay. Rooftop Courier drops you into a 3D skyline to plan 2-crate delivery routes against a draining battery, while Skyhopper 3D challenges your double-jump rhythm across moving and crumbling sky platforms—both complete with automatic 2D fallbacks for older devices.",
        ],
      },
      {
        heading: "3. Best Brain & Logic Fix: Alibi Matrix & Signal Relay",
        paragraphs: [
          "Looking for calm focus instead of reflex speed? Alibi Matrix generates fresh detective logic-grid mysteries every round, while Signal Relay asks you to untangle dual-color circuit pipes without short-circuiting.",
        ],
      },
      {
        heading: "4. Best Quick Time-Killers (Under 60 Seconds)",
        paragraphs: [
          "One-button games like Gravity Flip, Orbit Escape, Speed Tunnel, and Black Hole Rush (which caps every city-eating run at 40 seconds) let you squeeze in multiple attempts during a short break while chasing personal best scores.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do PlayFree browser games work on school or work Chromebooks?",
        a: "Yes. Because PlayFree uses standard HTML5 canvas and lightweight JavaScript with no downloads or plugins required, games run smoothly on Chromebooks and low-spec laptops.",
      },
      {
        q: "Are scores saved without creating an account?",
        a: "Yes, your personal best scores, favorites, and recent history are stored automatically in your browser.",
      },
    ],
  },
  {
    slug: "best-two-player-games-same-device-and-online",
    title: "Best Two Player Games on One Computer, Phone, or Online",
    seoTitle: "Best Two Player Games on One Device & Online | PlayFree Guides",
    metaDescription:
      "Play the best 2-player browser games with a friend—same keyboard, same touchscreen, or across separate devices via private 2P online rooms.",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readTime: "5 min read",
    author: "PlayFree Editorial Team",
    primaryKeyword: "best two player games on one computer",
    secondaryKeywords: ["2 player games same device", "2 player games one phone", "2 player games online with friends"],
    ogImage: "/og/guides/best-two-player-games-same-device-and-online.png",
    excerpt:
      "Whether you're sitting side-by-side sharing one laptop keyboard or hanging out over a call miles apart, these 12 two-player browser games switch seamlessly between local and online play.",
    targetGames: ["air-hockey", "carrom", "chess", "table-tennis", "finger-football", "reaction-duel"],
    relatedCategories: ["sports", "strategy", "skill"],
    sections: [
      {
        heading: "Same-Device vs. Private 2P Online Rooms",
        paragraphs: [
          "Most browser sites force you to choose between awkward single-screen sharing or complex account logins. On PlayFree, all 12 two-player titles default to instant offline same-device play—and include a 'Play Online (2P Room)' toggle that spins up a 6-character invite link and QR code in seconds.",
        ],
      },
      {
        heading: "Best Real-Time Arcade Duels on One Screen",
        paragraphs: [
          "Air Hockey and Table Tennis are built for side-by-side rivalry: Player 1 uses WASD (or the left half of a touchscreen) while Player 2 uses Arrow keys (or the right half). Multi-touch lets both players move paddles simultaneously on tablets and phones.",
          "For pure laugh-out-loud intensity, Reaction Duel measures reflex speed down to the millisecond across 5 rounds—with brutal false-start penalties—while Tug of War rewards pacing stamina above 35% instead of reckless mashing.",
        ],
      },
      {
        heading: "Best Turn-Based Classics for Phones & Long-Distance Couples",
        paragraphs: [
          "Turn-based games shine both pass-and-play on one phone and online across different cities. Play full-rules Chess (complete with castling, en passant, and optional blitz clocks), pocket coins and cover the Queen in Carrom, flick goals in Finger Football, or outmaneuver each other in Connect Four, Checkers, and Dots and Boxes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can two people play Air Hockey at the same time on one iPad or Android phone?",
        a: "Yes. Air Hockey supports multi-touch input so both players can drag their paddles simultaneously on opposite sides of the screen.",
      },
      {
        q: "How do I play a 2-player game with a friend in another city?",
        a: "Open any 2-player game, click Play Online (2P Room), and send your friend the room URL, 6-letter code, or QR code.",
      },
    ],
  },
  {
    slug: "how-to-improve-dino-rush-high-score",
    title: "How to Improve Your Dino Rush High Score: Biomes, Weather & Power-Ups",
    seoTitle: "How to Improve Your Dino Rush High Score | PlayFree Guides",
    metaDescription:
      "Master Dino Rush with practical tips for all 10 biomes, weather physics (rain, snow, strong winds), 15 power-ups, and Daily Challenge streaks.",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readTime: "6 min read",
    author: "PlayFree Editorial Team",
    primaryKeyword: "dino rush high score tips",
    secondaryKeywords: ["dino game strategy", "dinosaur runner with power ups", "dino rush biomes"],
    ogImage: "/og/guides/how-to-improve-dino-rush-high-score.png",
    excerpt:
      "Reaching Outer Space at 4,050+ meters in Dino Rush takes more than tapping Jump. Learn how each biome's gravity, weather physics, and 15 power-ups interact.",
    targetGames: ["dino-rush", "skyhopper-3d", "gravity-flip"],
    relatedCategories: ["action", "arcade"],
    sections: [
      {
        heading: "Understand Biome Transitions & Gravity Shifts",
        paragraphs: [
          "Dino Rush progresses automatically across 10 distinct environments as distance climbs: Prehistoric Jungle (0m), Desert Canyon (250m), Rainforest (550m), Frozen Mountains (900m), Volcanic Valley (1,300m), Underground Crystal Caves (1,750m), Ancient Ruins (2,250m), Floating Islands (2,800m), Futuristic Neon City (3,400m), and Outer Space (4,050m).",
          "Watch out at 2,800m and 4,050m: Floating Islands lowers gravity slightly (0.92×) and Outer Space drops gravity to 0.78× while adding +105 speed bonus. Use Down/S (fast-fall) to snap back onto safe platforms faster after clearing hazards.",
        ],
      },
      {
        heading: "Adapt to the 10 Weather Systems",
        paragraphs: [
          "Weather transitions change more than visuals: Rain and Snowfall add slide momentum, Sandstorms create a slight headwind, Thick Fog trims forward sightlines, and Thunderstorms / Meteor Showers paint ground warning reticles before strikes land. When Rainbow Bonus triggers, prioritize coin arcs for 2× points!",
        ],
      },
      {
        heading: "Smart Power-Up Timing (15 Collectibles)",
        paragraphs: [
          "Don't waste held active abilities on easy stretches. Save WiFi Pulse, Shield, Ghost Phase, or Lightning Strike for dense obstacle clusters in Volcanic Valley and Neon City. Pairing Coin Magnet with Rainbow Bonus or Golden Egg (2× multiplier) accelerates both score and Garage coin unlocks.",
        ],
      },
      {
        heading: "Controls & Daily Challenges",
        paragraphs: [
          "Remember you always have a mid-air Double Jump—save it to recover when a Tornado or Wind gust alters your first jump arc. Check the Challenges tab before starting so every run pushes toward Daily Challenge and Achievement coin bonuses.",
        ],
      },
    ],
    faqs: [
      {
        q: "When do you reach Outer Space in Dino Rush?",
        a: "Outer Space unlocks automatically at 4,050 meters in a single run, featuring lower gravity (0.78×) and high speed.",
      },
      {
        q: "What does Down / S do while airborne in Dino Rush?",
        a: "Pressing Down or swiping down mid-air triggers a fast-fall, letting you land earlier between back-to-back obstacles.",
      },
    ],
  },
  {
    slug: "how-to-play-chess-for-beginners",
    title: "How to Play Chess for Beginners: Rules, Special Moves & Core Tactics",
    seoTitle: "How to Play Chess for Beginners – Rules & Tips | PlayFree Guides",
    metaDescription:
      "Learn how to play chess step by step: piece movement, castling, en passant, pawn promotion, checkmate vs stalemate, and practical opening principles.",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readTime: "6 min read",
    author: "PlayFree Editorial Team",
    primaryKeyword: "chess game for beginners",
    secondaryKeywords: ["how to play chess", "chess castling en passant rules", "play chess online free"],
    ogImage: "/og/guides/how-to-play-chess-for-beginners.png",
    excerpt:
      "New to Chess or brushing up before challenging a friend? Here is a clear walkthrough of every piece, special rules like castling and en passant, and opening habits you can test immediately on PlayFree Chess.",
    targetGames: ["chess", "checkers", "connect-four"],
    relatedCategories: ["strategy", "brain-games"],
    sections: [
      {
        heading: "1. The Goal: Checkmate (Not Just Capturing Pieces)",
        paragraphs: [
          "Chess is won by placing your opponent's King under attack ('check') with zero legal ways to escape ('checkmate'). Be careful when ahead by a Queen: if the opponent's King is not in check and they have no legal moves left, the game ends in a Stalemate draw!",
        ],
      },
      {
        heading: "2. Special Rules Every Beginner Should Know",
        paragraphs: [
          "Castling: Once per game, if neither your King nor your Rook has moved and the squares between them are empty and not under attack, your King can slide two squares toward the Rook while the Rook hops over. Castling tucks your King into safety early.",
          "En Passant: If an enemy pawn jumps two squares from its starting rank and lands directly beside your pawn, you may capture it diagonally on the very next move as though it had stepped one square.",
          "Pawn Promotion: Reaching the far 8th rank lets you promote your pawn—usually into a Queen!",
        ],
      },
      {
        heading: "3. Three Golden Opening Habits",
        paragraphs: [
          "First, fight for the central four squares (e4, d4, e5, d5) with pawns and minor pieces. Second, develop Knights and Bishops before bringing your Queen out into enemy crossfire. Third, castle early—usually within the first 7 to 10 moves.",
        ],
      },
      {
        heading: "4. Practice Immediately on PlayFree Chess",
        paragraphs: [
          "Open PlayFree Chess to see legal square highlights automatically when you tap any piece—an easy way to learn legal moves, practice castling, or play timed 3-minute, 5-minute, and 10-minute matches with a friend locally or via a 2P online link.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does PlayFree Chess highlight legal moves for beginners?",
        a: "Yes. Clicking or tapping any piece highlights every legal square it can move to, including castling and en passant captures.",
      },
      {
        q: "Can I turn on a chess clock?",
        a: "Yes, PlayFree Chess lets you toggle optional match clocks alongside unlimited untimed play.",
      },
    ],
  },
  {
    slug: "carrom-rules-and-scoring-explained",
    title: "Carrom Rules, Queen Cover, and Fouls Explained",
    seoTitle: "Carrom Rules, Queen Cover & Fouls Explained | PlayFree Guides",
    metaDescription:
      "Learn Carrom board rules fast: striker baseline placement, white vs black coins, how to cover the Red Queen, foul penalties, and angle-shot tips.",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readTime: "5 min read",
    author: "PlayFree Editorial Team",
    primaryKeyword: "carrom rules and scoring",
    secondaryKeywords: ["how to play carrom", "carrom queen cover rule", "carrom game online"],
    ogImage: "/og/guides/carrom-rules-and-scoring-explained.png",
    excerpt:
      "Want to beat your friends at Carrom? Understand baseline aiming, why pocketing the Red Queen requires an immediate cover shot, and how to avoid striker fouls.",
    targetGames: ["carrom", "mini-golf", "table-curling"],
    relatedCategories: ["sports", "physics", "skill"],
    sections: [
      {
        heading: "Objective & Coins on the Carrom Board",
        paragraphs: [
          "Carrom is played on a square wooden board with four corner pockets. Player 1 aims to pocket White coins while Player 2 aims for Black coins—plus both compete for the high-value Red Queen in the center.",
        ],
      },
      {
        heading: "How the Striker & Turn Rules Work",
        paragraphs: [
          "Before each shot, slide your striker anywhere along your side's baseline. Drag backward to set direction and strike velocity, then release. Pocketing one of your own coins cleanly keeps your turn active; missing passes the turn to your opponent.",
        ],
      },
      {
        heading: "The Red Queen & Cover Rule Explained",
        paragraphs: [
          "Pocketing the Red Queen does not permanently secure it by itself! You must 'cover' the Queen by pocketing one of your own assigned coins on your very next shot (or on the same strike). If you fail to pocket a cover coin, the Queen returns to the center of the board.",
        ],
      },
      {
        heading: "Avoiding Striker Fouls & Winning Shots",
        paragraphs: [
          "Never let your striker drop into a pocket! Pocketing the striker causes a foul penalty (returning a previously pocketed coin to the center and ending your turn). Use gentle rebound bank shots off the wooden borders when direct lines to a corner pocket are crowded.",
        ],
      },
    ],
    faqs: [
      {
        q: "When should you try to pocket the Red Queen in Carrom?",
        a: "Wait until you already have a clean, high-percentage coin lined up near a pocket so you can cover the Queen on the immediate follow-up shot.",
      },
      {
        q: "Can I play Carrom online with a friend on another phone?",
        a: "Yes. Open Carrom on PlayFree and switch to Play Online (2P Room) to share a room code or QR invite.",
      },
    ],
  },
];

export function getEnrichedGame(idOrSlug) {
  const base =
    typeof idOrSlug === "number"
      ? GAME_CATALOG[idOrSlug] || null
      : GAME_CATALOG.find((g) => g.slug === idOrSlug) || null;
  if (!base) return null;
  const seo = GAME_SEO_ENTRIES[base.slug];
  const categoryName = CATEGORIES[base.genre] || "Arcade";
  const categorySlug = categoryName.toLowerCase();
  const canonicalPath = `/games/${base.slug}`;
  const relatedGames = (seo?.relatedSlugs || [])
    .map((slug) => GAME_CATALOG.find((g) => g.slug === slug))
    .filter(Boolean);

  return {
    ...base,
    ...seo,
    categoryName,
    categorySlug,
    canonicalPath,
    canonicalUrl: `${SITE_URL}${canonicalPath}`,
    ogImage: `/og/games/${base.slug}.png`,
    relatedGames,
  };
}

export function getGamesForCategory(slug) {
  const cat = CATEGORY_DEFINITIONS.find((c) => c.slug === slug);
  if (!cat) return [];
  return GAME_CATALOG.filter(cat.filter);
}

export function getGamesForMode(path) {
  const mode = MODE_PAGES.find((m) => m.path === path);
  if (!mode) return [];
  return GAME_CATALOG.filter(mode.filter);
}

export function getAllIndexableRoutes() {
  const routes = [
    { path: "/", group: "pages", lastmod: HOME_SEO.lastmod, priority: "1.0", changefreq: "daily" },
    ...MODE_PAGES.map((m) => ({
      path: m.path,
      group: "pages",
      lastmod: m.lastmod,
      priority: "0.9",
      changefreq: "weekly",
    })),
    { path: "/categories", group: "categories", lastmod: "2026-12-15", priority: "0.8", changefreq: "weekly" },
    ...CATEGORY_DEFINITIONS.map((c) => ({
      path: `/category/${c.slug}`,
      group: "categories",
      lastmod: c.lastmod,
      priority: "0.85",
      changefreq: "weekly",
    })),
    ...GAME_CATALOG.map((g) => {
      const seo = GAME_SEO_ENTRIES[g.slug];
      return {
        path: `/games/${g.slug}`,
        group: "games",
        lastmod: seo?.updatedAt || "2026-12-15",
        priority: g.isNew ? "0.9" : "0.8",
        changefreq: "monthly",
      };
    }),
    { path: "/guides", group: "guides", lastmod: "2026-12-15", priority: "0.8", changefreq: "weekly" },
    ...GUIDES.map((guide) => ({
      path: `/guides/${guide.slug}`,
      group: "guides",
      lastmod: guide.updatedAt,
      priority: "0.75",
      changefreq: "monthly",
    })),
    ...INFO_PAGES.map((p) => ({
      path: p.path,
      group: "pages",
      lastmod: p.lastmod,
      priority: p.path === "/about" ? "0.6" : "0.4",
      changefreq: "yearly",
    })),
  ];
  return routes;
}

export function validateCatalogSeo() {
  const errors = [];
  const ids = new Set();
  const slugs = new Set();
  const titles = new Set();
  const descriptions = new Set();

  for (const g of GAME_CATALOG) {
    if (ids.has(g.id)) errors.push(`Duplicate game id: ${g.id}`);
    ids.add(g.id);

    if (!/^[a-z0-9-]+$/.test(g.slug)) errors.push(`Non-SEO slug format: ${g.slug}`);
    if (slugs.has(g.slug)) errors.push(`Duplicate game slug: ${g.slug}`);
    slugs.add(g.slug);

    const seo = GAME_SEO_ENTRIES[g.slug];
    if (!seo) {
      errors.push(`Missing GAME_SEO_ENTRIES entry for slug: ${g.slug}`);
      continue;
    }

    for (const field of [
      "seoTitle",
      "metaDescription",
      "primaryKeyword",
      "description",
      "objectives",
      "scoringSystem",
      "publishedAt",
      "updatedAt",
    ]) {
      if (!seo[field] || typeof seo[field] !== "string" || !seo[field].trim()) {
        errors.push(`Game "${g.slug}" missing string field "${field}"`);
      }
    }

    for (const arrField of ["howToPlay", "keyboardControls", "mobileControls", "tips", "gameModes", "relatedSlugs", "faqs"]) {
      if (!Array.isArray(seo[arrField]) || seo[arrField].length === 0) {
        errors.push(`Game "${g.slug}" missing non-empty array "${arrField}"`);
      }
    }

    if (titles.has(seo.seoTitle)) errors.push(`Duplicate seoTitle: ${seo.seoTitle}`);
    titles.add(seo.seoTitle);

    if (descriptions.has(seo.metaDescription)) errors.push(`Duplicate metaDescription: ${seo.metaDescription}`);
    descriptions.add(seo.metaDescription);

    for (const rel of seo.relatedSlugs || []) {
      if (rel === g.slug) errors.push(`Game "${g.slug}" references itself in relatedSlugs`);
      if (!GAME_CATALOG.some((item) => item.slug === rel)) {
        errors.push(`Game "${g.slug}" references unknown relatedSlug "${rel}"`);
      }
    }
  }

  for (const cat of CATEGORY_DEFINITIONS) {
    const games = getGamesForCategory(cat.slug);
    if (games.length < 4) {
      errors.push(`Category "${cat.slug}" has thin catalog (${games.length} games < 4)`);
    }
    if (titles.has(cat.seoTitle)) errors.push(`Duplicate category seoTitle: ${cat.seoTitle}`);
    titles.add(cat.seoTitle);
  }

  for (const mode of MODE_PAGES) {
    const games = getGamesForMode(mode.path);
    if (games.length === 0) errors.push(`Mode page "${mode.path}" matches 0 games`);
    if (titles.has(mode.seoTitle)) errors.push(`Duplicate mode seoTitle: ${mode.seoTitle}`);
    titles.add(mode.seoTitle);
  }

  for (const guide of GUIDES) {
    for (const slug of guide.targetGames) {
      if (!GAME_CATALOG.some((g) => g.slug === slug)) {
        errors.push(`Guide "${guide.slug}" references unknown game "${slug}"`);
      }
    }
    if (titles.has(guide.seoTitle)) errors.push(`Duplicate guide seoTitle: ${guide.seoTitle}`);
    titles.add(guide.seoTitle);
  }

  return errors;
}
