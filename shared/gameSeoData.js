import {
  GAME_CATALOG,
  AVAILABLE_GAMES,
  AVAILABLE_GAME_SLUGS,
  CATEGORIES,
} from "./gameCatalog.js";
import { GAME_SEO_ENTRIES } from "./gameSeoEntries.js";

export const SITE_URL = "https://play-free.games";
export const SITE_NAME = "PlayFree Games";
export const SITE_SHORT_NAME = "PlayFree";
export const CONTACT_EMAIL = "computerscienceconnect@gmail.com";
export const COFFEE_URL = "https://buymeacoffee.com/ojesh";
export const DEFAULT_OG_IMAGE = "/og/home.png";

export const HOME_SEO = {
  path: "/",
  seoTitle: "Play Free Online Games – No Downloads | PlayFree",
  metaDescription:
    "Play 47 classic, 3D open-world & arcade browser games instantly on PlayFree: Desi Streets 3D, Outbreak City 3D, Stunt Arena 3D, Metro Surfer, Crossy Hop, Cube Beat & Chess.",
  h1: "Play Free Online Games",
  subtitle:
    "Jump straight into 3D open-world exploration, stunt driving, famous solo arcade hits, fighting duels, and 2-player online or vs AI games.",
  primaryKeyword: "free online games",
  secondaryKeywords: [
    "desi streets 3d",
    "play free games",
    "browser games no download",
    "2 player games online",
    "multiplayer browser games",
  ],
  ogImage: "/og/home.png",
  lastmod: "2026-12-17",
  faqs: [
    {
      q: "Do I need to download anything or create an account to play on PlayFree?",
      a: "No. All 47 games on PlayFree run directly inside your mobile or desktop web browser with zero downloads and zero account sign-ups.",
    },
    {
      q: "Can I play 2-player games online with friends or solo against an AI Bot?",
      a: "Yes. Every 2-player game lets you choose Play Online with Friends (Quick Match or room code) or Play vs AI Bot anytime.",
    },
    {
      q: "What is Desi Streets 3D?",
      a: "Desi Streets 3D is PlayFree's original 3D cartoon Indian open-world adventure powered by Three.js and Rapier physics with 9 drivable vehicles, day/night cycles, weather, and free roam.",
    },
  ],
};

export const MODE_PAGES = [
  {
    path: "/games",
    navName: "All Games",
    seoTitle: "All 47 Free Online Browser Games – Instant Play | PlayFree",
    metaDescription:
      "Browse all 47 renowned browser games on PlayFree: Desi Streets 3D, Outbreak City 3D, Stunt Arena 3D, Metro Surfer, Crossy Hop, Cube Beat, Shadow Duel & Chess.",
    h1: "All Free Browser Games",
    intro:
      "Play 47 well-known, easy-to-understand browser games across 3D open-world adventures, stunt driving, famous solo classics, fighting duels, 2-player online/AI matches, and multiplayer rooms.",
    primaryKeyword: "free browser games",
    secondaryKeywords: ["all free online games", "no download games", "instant play games"],
    ogImage: "/og/games.png",
    lastmod: "2026-12-17",
    filter: () => true,
    faqs: [
      {
        q: "How many games are available on PlayFree?",
        a: "PlayFree features 47 curated 3D, fighting, arcade, and board games: 28 single-player games, 13 two-player online/AI games, and 6 online multiplayer party games.",
      },
      {
        q: "Can I play in full screen?",
        a: "Yes, every game has a Big Screen / Fullscreen button for distraction-free play.",
      },
    ],
  },
  {
    path: "/single-player",
    navName: "Single Player",
    seoTitle: "Free Single Player Browser Games – 3D Worlds & Classics | PlayFree",
    metaDescription:
      "Play 28 renowned single-player games online: Desi Streets 3D, Outbreak City 3D, Stunt Arena 3D, Horizon Cruise 3D, Metro Surfer, Crossy Hop, Cube Beat, Moto Stunt X & 2048.",
    h1: "Single Player Games",
    intro:
      "Jump straight into 28 iconic solo games—including Desi Streets 3D, Outbreak City 3D, Stunt Arena 3D, Horizon Cruise 3D, Wild Fox 3D, Neon Slope 3D, Metro Surfer, Crossy Hop, Cube Beat, Jetpack Dash, Moto Stunt X, Bridge Mad, Trap Devil, Swing Hook, Rope Candy, Jungle Mart, Element Mix, Cookie Factory, and classics.",
    primaryKeyword: "single player browser games",
    secondaryKeywords: ["desi streets 3d", "hill driver online", "jungle dash online", "city driver online"],
    ogImage: "/og/single-player.png",
    lastmod: "2026-12-17",
    filter: (g) => g.playMode === "single",
    faqs: [
      {
        q: "Which adventure and driving games are included?",
        a: "Play Desi Streets 3D, Dino Rush, Hill Driver, City Driver, Jungle Dash, and Car Parking right in your browser.",
      },
    ],
  },
  {
    path: "/two-player",
    navName: "2 Player Online",
    seoTitle: "2 Player Games Online & vs AI Bot – Free | PlayFree",
    metaDescription:
      "Play 13 classic 2-player games online with friends or vs AI Bot: Shadow Duel, Street Brawl, Chess, Checkers, Connect Four, Carrom, Air Hockey, Table Tennis & Mini Golf.",
    h1: "2 Player Online & vs AI Games",
    intro:
      "Challenge a friend online or play immediately against a smart AI Bot in 13 classics: Shadow Duel, Street Brawl, Chess, Checkers, Connect Four, Dots and Boxes, Carrom, Air Hockey, Table Tennis, Mini Golf, Finger Football, Tug of War, and Reaction Duel.",
    primaryKeyword: "2 player games online",
    secondaryKeywords: ["2 player online rooms", "2 player vs ai", "shadow duel online", "chess online free"],
    ogImage: "/og/two-player.png",
    lastmod: "2026-12-17",
    filter: (g) => g.playMode === "local2p",
    faqs: [
      {
        q: "Can I play 2-player games online with a friend or solo against an AI bot?",
        a: "Yes! Every 2-player game lets you pick Play Online (Quick Match / Private Room) or Play vs AI Bot.",
      },
    ],
  },
  {
    path: "/multiplayer",
    navName: "Multiplayer",
    seoTitle: "Online Multiplayer Browser Games With Friends – Free | PlayFree",
    metaDescription:
      "Play 6 free online multiplayer party games with room codes and Quick Match: Draw & Guess, Word Chain, Memory Battle, Typing Battle, Brain Battle & Mini Golf Online.",
    h1: "Online Multiplayer Games",
    intro:
      "Host private rooms or join Quick Match for 2 to 12 players in Draw & Guess, Word Chain, Memory Battle, Typing Battle, Brain Battle, and Mini Golf Online.",
    primaryKeyword: "online multiplayer games with friends",
    secondaryKeywords: ["online party games", "multiplayer games without login", "private room games"],
    ogImage: "/og/multiplayer.png",
    lastmod: "2026-12-17",
    filter: (g) => g.playMode === "online",
    faqs: [
      {
        q: "How do I invite friends to a multiplayer game?",
        a: "Open any multiplayer game, click Create Private Room, and share the invite link, 6-character room code, or QR code.",
      },
    ],
  },
  {
    path: "/new-games",
    navName: "New Games",
    seoTitle: "New Free Browser Games – Adventure & Arcade | PlayFree",
    metaDescription:
      "Play the newest games on PlayFree: Hill Driver, City Driver, Jungle Dash, Dino Rush, Snake, Flappy Dash, Brick Breaker, and 2048.",
    h1: "New Adventure & Classic Games",
    intro:
      "Explore the newest additions to PlayFree: Dino Rush, Hill Driver, City Driver, Jungle Dash, Snake, Flappy Dash, Brick Breaker, and 2048.",
    primaryKeyword: "new free browser games",
    secondaryKeywords: ["new online games", "hill driver online", "jungle dash browser"],
    ogImage: "/og/new-games.png",
    lastmod: "2026-12-17",
    filter: (g) => Boolean(g.isNew),
    faqs: [
      {
        q: "Which games were added most recently?",
        a: "Hill Driver, City Driver, Jungle Dash, Dino Rush, Snake, Flappy Dash, Brick Breaker, and 2048.",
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
    seoTitle: "Free Arcade Games Online – Snake, Flappy Dash & Air Hockey | PlayFree",
    metaDescription:
      "Play classic arcade games online free: Snake, Flappy Dash, Brick Breaker, and Air Hockey. Instant play with Big Screen support.",
    h1: "Free Arcade Games Online",
    intro:
      "Timeless arcade classics built for instant fun: Snake, Flappy Dash, Brick Breaker, and Air Hockey.",
    primaryKeyword: "free arcade games",
    secondaryKeywords: ["arcade games online", "snake online", "brick breaker online"],
    ogImage: "/og/category/arcade.png",
    lastmod: "2026-12-17",
    filter: (g) => g.genre === 0,
    faqs: [
      { q: "Do arcade games work with keyboard and touch?", a: "Yes. Every arcade title supports both keyboard controls and on-screen touch buttons." },
    ],
  },
  {
    slug: "action",
    name: "Action",
    genreIndex: 1,
    isCoreGenre: true,
    seoTitle: "Free Action Games Online – Dino Rush & Jungle Dash | PlayFree",
    metaDescription:
      "Play fast action games online: Dino Rush, Jungle Dash, Table Tennis, Finger Football, and Tug of War.",
    h1: "Free Action Games Online",
    intro:
      "Run, jump, and compete in Dino Rush, Jungle Dash, Table Tennis, Finger Football, and Tug of War.",
    primaryKeyword: "free action browser games",
    secondaryKeywords: ["jungle dash online", "dino rush online", "action browser games"],
    ogImage: "/og/category/action.png",
    lastmod: "2026-12-17",
    filter: (g) => g.genre === 1,
    faqs: [
      { q: "Are there both solo and online action games?", a: "Yes—play solo in Dino Rush and Jungle Dash, or duel online in Table Tennis, Finger Football, and Tug of War." },
    ],
  },
  {
    slug: "puzzle",
    name: "Puzzle",
    genreIndex: 2,
    isCoreGenre: true,
    seoTitle: "Free Puzzle Games Online – 2048, Draw & Guess, Word Chain | PlayFree",
    metaDescription:
      "Play classic puzzle and word games online: 2048, Draw & Guess, Word Chain, Memory Battle, and Brain Battle.",
    h1: "Free Online Puzzle Games",
    intro:
      "Merge tiles in 2048 or challenge friends online in Draw & Guess, Word Chain, Memory Battle, and Brain Battle.",
    primaryKeyword: "free puzzle games",
    secondaryKeywords: ["2048 online", "draw and guess online", "word chain online"],
    ogImage: "/og/category/puzzle.png",
    lastmod: "2026-12-17",
    filter: (g) => g.genre === 2,
    faqs: [
      { q: "Which puzzle games can I play with friends?", a: "Play Draw & Guess, Word Chain, Memory Battle, and Brain Battle in online rooms." },
    ],
  },
  {
    slug: "skill",
    name: "Skill",
    genreIndex: 3,
    isCoreGenre: true,
    seoTitle: "Free Skill Games Online – Hill Driver, City Driver & Carrom | PlayFree",
    metaDescription:
      "Play free skill and driving games online: Hill Driver, City Driver, Car Parking, Tower Stack, Carrom, Mini Golf, Reaction Duel, and Typing Battle.",
    h1: "Free Skill & Driving Games",
    intro:
      "Test your driving, aiming, and timing across Hill Driver, City Driver, Car Parking, Tower Stack, Carrom, Mini Golf, Reaction Duel, and Typing Battle.",
    primaryKeyword: "free skill games online",
    secondaryKeywords: ["hill driver online", "city driver online", "carrom online", "mini golf online"],
    ogImage: "/og/category/skill.png",
    lastmod: "2026-12-17",
    filter: (g) => g.genre === 3,
    faqs: [
      { q: "Which skill games support online play?", a: "Carrom, Mini Golf, Reaction Duel, Typing Battle, and Mini Golf Online all support online rooms." },
    ],
  },
  {
    slug: "strategy",
    name: "Strategy",
    genreIndex: 4,
    isCoreGenre: true,
    seoTitle: "Free Strategy Games Online – Chess, Checkers & Connect Four | PlayFree",
    metaDescription:
      "Play classic board strategy games online with friends: Chess, Checkers, Connect Four, and Dots and Boxes.",
    h1: "Free Online Strategy Games",
    intro:
      "Outthink opponents online in timeless board classics: Chess, Checkers, Connect Four, and Dots and Boxes.",
    primaryKeyword: "free strategy games online",
    secondaryKeywords: ["chess online", "checkers online", "connect four online"],
    ogImage: "/og/category/strategy.png",
    lastmod: "2026-12-17",
    filter: (g) => g.genre === 4,
    faqs: [
      { q: "Can I play Chess and Checkers online with a friend?", a: "Yes. Every strategy board game supports private room invites and Quick Match." },
    ],
  },
  {
    slug: "driving-adventure",
    name: "Driving & Adventure",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Driving & Adventure Games – Hill Driver, City Driver & Jungle Dash | PlayFree",
    metaDescription:
      "Play Hill Driver, City Driver, Jungle Dash, Dino Rush, and Car Parking free online with Big Screen support.",
    h1: "Driving & Adventure Games",
    intro:
      "Climb steep hills in Hill Driver, weave city highways in City Driver, dash through ruins in Jungle Dash, sprint 10 biomes in Dino Rush, and nail Car Parking.",
    primaryKeyword: "hill driver and city driver online",
    secondaryKeywords: ["hill driver online", "city driver online", "jungle dash online", "dino rush"],
    ogImage: "/og/category/action.png",
    lastmod: "2026-12-17",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("driving-adventure"),
    faqs: [
      { q: "Do driving and adventure games work in full screen?", a: "Yes. Click the Big Screen button on any game card or inside the game bar." },
    ],
  },
  {
    slug: "sports",
    name: "Sports & Table",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Online Sports & Table Games – Carrom, Golf & Hockey | PlayFree",
    metaDescription:
      "Play free online sports and tabletop games: Carrom, Air Hockey, Table Tennis, Mini Golf, Finger Football, and Tug of War.",
    h1: "Free Online Sports & Table Games",
    intro:
      "Compete online in Carrom, Air Hockey, Table Tennis, Mini Golf, Finger Football, Tug of War, and Mini Golf Online.",
    primaryKeyword: "online sports games",
    secondaryKeywords: ["free sports browser games", "carrom online", "air hockey online", "table tennis online"],
    ogImage: "/og/category/sports.png",
    lastmod: "2026-12-17",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("sports"),
    faqs: [
      { q: "Can I play all sports games online?", a: "Yes! Every sports game on PlayFree connects you online via Quick Match or room codes." },
    ],
  },
  {
    slug: "physics",
    name: "Physics",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Physics Games Online – Hill Driver, Carrom & Mini Golf | PlayFree",
    metaDescription:
      "Play physics-powered browser games online: Hill Driver, Brick Breaker, Carrom, Air Hockey, Mini Golf, and Finger Football.",
    h1: "Free Physics Browser Games",
    intro:
      "Experience crisp physics in Hill Driver, Brick Breaker, Carrom, Air Hockey, Mini Golf, and Finger Football.",
    primaryKeyword: "free physics games online",
    secondaryKeywords: ["physics browser games", "hill driver physics", "mini golf online"],
    ogImage: "/og/category/physics.png",
    lastmod: "2026-12-17",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("physics"),
    faqs: [
      { q: "Which physics games can I play solo or online?", a: "Hill Driver and Brick Breaker are instant solo games, while Carrom, Air Hockey, and Mini Golf are playable online." },
    ],
  },
  {
    slug: "brain-games",
    name: "Brain Games",
    genreIndex: null,
    isCoreGenre: false,
    seoTitle: "Free Brain Games Online – 2048, Chess, Memory & Word Chain | PlayFree",
    metaDescription:
      "Train your brain with 2048, Chess, Checkers, Connect Four, Dots and Boxes, Memory Battle, Word Chain, and Brain Battle.",
    h1: "Free Brain & Board Games Online",
    intro:
      "Sharpen strategy, memory, math, and vocabulary across 2048, Chess, Checkers, Connect Four, Dots and Boxes, Memory Battle, Word Chain, and Brain Battle.",
    primaryKeyword: "brain games online",
    secondaryKeywords: ["2048 online", "memory games online", "chess online"],
    ogImage: "/og/category/brain-games.png",
    lastmod: "2026-12-17",
    filter: (g) => (GAME_SEO_ENTRIES[g.slug]?.themes || []).includes("brain-games"),
    faqs: [
      { q: "Which brain games can I play with friends?", a: "Challenge friends online in Chess, Checkers, Connect Four, Dots and Boxes, Memory Battle, Word Chain, and Brain Battle." },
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
      "Learn about PlayFree Games: 27 classic and adventure single-player, 2-player online, and multiplayer browser games with zero downloads or sign-ups.",
    h1: "About PlayFree Games",
    lead: "PlayFree Games is a clean, instant browser gaming platform built around well-known classic and adventure games—with zero downloads and zero accounts.",
    lastmod: "2026-12-17",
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
    targetGames: ["dino-rush", "hill-driver", "city-driver", "jungle-dash", "chess", "draw-and-guess"],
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
    targetGames: ["dino-rush", "jungle-dash", "hill-driver", "flappy-dash"],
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
    targetGames: ["carrom", "mini-golf", "air-hockey"],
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
    .filter((g) => g && AVAILABLE_GAME_SLUGS.has(g.slug));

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
  return AVAILABLE_GAMES.filter(cat.filter);
}

export function getGamesForMode(path) {
  const mode = MODE_PAGES.find((m) => m.path === path);
  if (!mode) return [];
  return AVAILABLE_GAMES.filter(mode.filter);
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
    ...AVAILABLE_GAMES.map((g) => {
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
