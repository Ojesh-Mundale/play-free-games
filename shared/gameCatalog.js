export const CATEGORIES = ["Arcade", "Action", "Puzzle", "Skill", "Strategy"];

export const SIDEBAR_NAVS = [
  "Home",
  "All Games",
  "Single Player",
  "2 Player Online",
  "Multiplayer",
  "Recently Played",
  "Favorites",
];

// Existing IDs 0..57 remain stable so saved profiles and older game links keep working.
export const GAME_CATALOG = [
  { id: 0, slug: "gravity-flip", name: "Gravity Flip", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "gravity flip runner" },
  { id: 1, slug: "color-rush", name: "Color Rush", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "color match gate" },
  { id: 2, slug: "orbit-escape", name: "Orbit Escape", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "orbit planet launch" },
  { id: 3, slug: "thief-dash", name: "Thief Dash", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "stealth guard thief" },
  { id: 4, slug: "shape-shift", name: "Shape Shift", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "shape match gate" },
  { id: 5, slug: "stack-the-city", name: "Tower Stack", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tower stack timing blocks" },
  { id: 6, slug: "time-freeze", name: "Time Freeze", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "freeze enemies collect" },
  { id: 7, slug: "laser-escape", name: "Laser Escape", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "laser dodge survival" },
  { id: 8, slug: "black-hole-rush", name: "Black Hole Rush", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "black hole grow" },
  { id: 9, slug: "draw-to-escape", name: "Draw to Escape", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "draw path avoid" },
  { id: 10, slug: "speed-tunnel", name: "Speed Tunnel", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tunnel orbit ring" },
  { id: 11, slug: "perfect-parking", name: "Car Parking", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "parking car driving steer" },
  { id: 12, slug: "merge-planets", name: "Merge Planets", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "merge 2048 planets" },
  { id: 13, slug: "invisible-maze", name: "Invisible Maze", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "memory invisible maze" },
  { id: 14, slug: "one-pixel-left", name: "One Pixel Left", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "shrinking platform" },
  { id: 15, slug: "clone-runner", name: "Clone Runner", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "math gate clone" },
  { id: 16, slug: "floor-collapse", name: "Floor Collapse", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tile collapse path" },
  { id: 17, slug: "magnet-mayhem", name: "Magnet Mayhem", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "magnet polarity gate" },
  { id: 18, slug: "shadow-chase", name: "Shadow Chase", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "shadow trail chase" },
  { id: 19, slug: "dimension-switch", name: "Dimension Switch", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "dimension lane switch" },
  { id: 20, slug: "rooftop-courier", name: "Rooftop Courier", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "3d rooftop delivery route jump" },
  { id: 21, slug: "tilt-labyrinth-3d", name: "Tilt Labyrinth 3D", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "3d marble maze tilt physics" },
  { id: 22, slug: "skyhopper-3d", name: "Skyhopper 3D", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "3d sky platform hopper jump" },
  { id: 23, slug: "bridgeworks", name: "Bridgeworks", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "physics bridge builder truck" },
  { id: 24, slug: "cannon-trajectory", name: "Cannon Trajectory", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "physics cannon demolition tower" },
  { id: 25, slug: "alibi-matrix", name: "Alibi Matrix", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "detective deduction clue logic" },
  { id: 26, slug: "pulse-sequencer", name: "Pulse Sequencer", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "rhythm music beat tap" },
  { id: 27, slug: "chord-weaver", name: "Chord Weaver", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "sound music chord melody" },
  { id: 28, slug: "sketchwright", name: "Sketchwright", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "drawing physics sketch contraption" },
  { id: 29, slug: "pixel-forge", name: "Pixel Forge", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "pixel art creative drawing" },
  { id: 30, slug: "terra-balance", name: "Terra Balance", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "ecosystem nature resource strategy" },
  { id: 31, slug: "gridiron-tactics", name: "Gridiron Tactics", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tactical grid turn strategy" },
  { id: 32, slug: "lantern-hollow", name: "Lantern Hollow", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "exploration short story endings" },
  { id: 33, slug: "signal-relay", name: "Signal Relay", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "circuit logic pipe relay" },
  { id: 34, slug: "tidepool-forge", name: "Tidepool Forge", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "isometric 3d alchemy sorting" },

  // Flagship Dinosaur Adventure
  { id: 35, slug: "dino-rush", name: "Dino Rush", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "dino-rush", tags: "dinosaur endless runner adventure biomes weather" },

  // Renowned 2-Player Online / vs AI Games
  { id: 36, slug: "chess", name: "Chess", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online chess board strategy ai bot" },
  { id: 37, slug: "carrom", name: "Carrom", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online carrom board striker queen ai bot" },
  { id: 38, slug: "air-hockey", name: "Air Hockey", genre: 0, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online air hockey puck neon ai bot" },
  { id: 39, slug: "table-tennis", name: "Table Tennis", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online ping pong table tennis paddle ai bot" },
  { id: 40, slug: "connect-four", name: "Connect Four", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online connect four discs strategy ai bot" },
  { id: 41, slug: "checkers", name: "Checkers", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online checkers draughts board ai bot" },
  { id: 42, slug: "dots-and-boxes", name: "Dots and Boxes", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online dots boxes grid strategy ai bot" },
  { id: 43, slug: "mini-golf", name: "Mini Golf", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online mini golf putt course ai bot" },
  { id: 44, slug: "finger-football", name: "Finger Football", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online finger football soccer ai bot" },
  { id: 45, slug: "tug-of-war", name: "Tug of War", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online tug of war rope ai bot" },
  { id: 46, slug: "reaction-duel", name: "Reaction Duel", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: false, engineType: "online2p", tags: "2 player online reaction speed reflex ai bot" },
  { id: 47, slug: "table-curling", name: "Table Curling", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: false, engineType: "online2p", tags: "2 player online curling ice stone" },

  // Renowned Online Multiplayer Party Games
  { id: 48, slug: "draw-and-guess", name: "Draw & Guess", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 12, playerLabel: "2–12 Online", isNew: false, engineType: "online", tags: "online multiplayer pictionary draw guess party" },
  { id: 49, slug: "secret-imposter", name: "Secret Imposter", genre: 4, playMode: "online", minPlayers: 4, maxPlayers: 12, playerLabel: "4–12 Online", isNew: false, engineType: "online", tags: "online multiplayer social deduction imposter" },
  { id: 50, slug: "typing-battle", name: "Typing Battle", genre: 3, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: false, engineType: "online", tags: "online multiplayer typing race wpm speed" },
  { id: 51, slug: "memory-battle", name: "Memory Battle", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 6, playerLabel: "2–6 Online", isNew: false, engineType: "online", tags: "online multiplayer memory pattern sequence" },
  { id: 52, slug: "word-chain", name: "Word Chain", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 10, playerLabel: "2–10 Online", isNew: false, engineType: "online", tags: "online multiplayer word chain vocabulary" },
  { id: 53, slug: "mini-golf-online", name: "Mini Golf Online", genre: 3, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: false, engineType: "online", tags: "online multiplayer mini golf course" },
  { id: 54, slug: "blind-builder", name: "Blind Builder", genre: 4, playMode: "online", minPlayers: 2, maxPlayers: 2, playerLabel: "2 Online", isNew: false, engineType: "online", tags: "online multiplayer coop blind builder" },
  { id: 55, slug: "invisible-tag", name: "Invisible Tag", genre: 1, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: false, engineType: "online", tags: "online multiplayer arena tag stealth" },
  { id: 56, slug: "territory-capture", name: "Territory Capture", genre: 4, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: false, engineType: "online", tags: "online multiplayer territory capture" },
  { id: 57, slug: "brain-battle", name: "Brain Battle", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 10, playerLabel: "2–10 Online", isNew: false, engineType: "online", tags: "online multiplayer trivia quiz math brain" },

  // Original Adventure, Driving & Arcade Classics
  { id: 58, slug: "hill-driver", name: "Hill Driver", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "hill driving car racing adventure fuel coins" },
  { id: 59, slug: "jungle-dash", name: "Jungle Dash", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "jungle runner endless adventure lanes jump slide" },
  { id: 60, slug: "city-driver", name: "City Driver", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "city driving car highway traffic steering adventure" },
  { id: 61, slug: "snake-classic", name: "Snake", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "snake classic arcade apple retro" },
  { id: 62, slug: "flappy-dash", name: "Flappy Dash", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "flap dash pipes flying arcade" },
  { id: 63, slug: "brick-breaker", name: "Brick Breaker", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "brick breaker breakout paddle ball arcade" },
  { id: 64, slug: "game-2048", name: "2048", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "adventure", tags: "2048 puzzle numbers merge tiles" },

  // Flagship 3D Open-World Adventure + Fighting Games
  { id: 65, slug: "desi-streets-3d", name: "Desi Streets 3D", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Open World", isNew: true, engineType: "desi-streets-3d", tags: "3d open world indian adventure vehicles driving walking rapier" },
  { id: 66, slug: "shadow-duel", name: "Shadow Duel", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: true, engineType: "online2p", tags: "shadow martial arts fighting katana duel ai bot" },
  { id: 67, slug: "street-brawl", name: "Street Brawl", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online / AI", isNew: true, engineType: "online2p", tags: "street brawler fighting combo arcade duel ai bot" },

  // Open-World 3D Exploration, Stunt Driving & Survival (5)
  { id: 68, slug: "sandbox-city", name: "Outbreak City 3D", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Sandbox", isNew: true, engineType: "worlds3d", tags: "3d open world sandbox city cars zombies shooter survival" },
  { id: 69, slug: "endless-highway", name: "Horizon Cruise 3D", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Drive", isNew: true, engineType: "worlds3d", tags: "3d endless scenic highway driving hills sunset relax" },
  { id: 70, slug: "wild-fox-3d", name: "Wild Fox 3D", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Explore", isNew: true, engineType: "worlds3d", tags: "3d animal simulator fox forest survival rabbits adventure" },
  { id: 71, slug: "stunt-arena-3d", name: "Stunt Arena 3D", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Stunts", isNew: true, engineType: "worlds3d", tags: "3d stunt cars ramps loops nitro drift driving simulator" },
  { id: 72, slug: "neon-slope-3d", name: "Neon Slope 3D", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P · 3D Slope", isNew: true, engineType: "worlds3d", tags: "3d slope neon ball endless speed downhill arcade" },

  // Famous Single-Player Arcade, Physics & Sim Hits (12)
  { id: 73, slug: "metro-surfer", name: "Metro Surfer", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "subway surfer train runner hoverboard jetpack coins endless" },
  { id: 74, slug: "crossy-hop", name: "Crossy Hop", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "crossy chicken road hop traffic river logs trains arcade" },
  { id: 75, slug: "cube-beat", name: "Cube Beat", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "geometry cube rhythm dash spikes ship portal jump" },
  { id: 76, slug: "jetpack-dash", name: "Jetpack Dash", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "jetpack lab shooter zappers missiles coins arcade" },
  { id: 77, slug: "moto-stunt-x", name: "Moto Stunt X", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "motorcycle dirtbike stunts backflip ramps tnt racing" },
  { id: 78, slug: "bridge-mad", name: "Bridge Mad", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "monster truck driving bridges physics obstacle car" },
  { id: 79, slug: "trap-devil", name: "Trap Devil", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "troll platformer traps spikes floor devil challenge" },
  { id: 80, slug: "swing-hook", name: "Swing Hook", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "stickman rope grapple hook physics swing bounce" },
  { id: 81, slug: "rope-candy", name: "Rope Candy", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "cut rope physics candy monster stars puzzle" },
  { id: 82, slug: "jungle-mart", name: "Jungle Mart", genre: 4, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "supermarket shopkeeper monkey mart harvest store sim" },
  { id: 83, slug: "element-mix", name: "Element Mix", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "alchemy combine elements water fire earth air puzzle" },
  { id: 84, slug: "cookie-factory", name: "Cookie Factory", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "famous-solo", tags: "cookie clicker tapper idle bakery upgrades gold" },
];

export const DINO_RUSH_ID = 35;
export const DESI_STREETS_ID = 65;

export const AVAILABLE_GAME_SLUGS = new Set([
  // Flagship & Single Player 3D Worlds, Adventures & Classics (28)
  "desi-streets-3d",
  "sandbox-city",
  "endless-highway",
  "wild-fox-3d",
  "stunt-arena-3d",
  "neon-slope-3d",
  "metro-surfer",
  "crossy-hop",
  "cube-beat",
  "jetpack-dash",
  "moto-stunt-x",
  "bridge-mad",
  "trap-devil",
  "swing-hook",
  "rope-candy",
  "jungle-mart",
  "element-mix",
  "cookie-factory",
  "dino-rush",
  "hill-driver",
  "city-driver",
  "jungle-dash",
  "perfect-parking",
  "snake-classic",
  "flappy-dash",
  "brick-breaker",
  "stack-the-city",
  "game-2048",

  // Renowned 2-Player Online / vs AI Bot Games & Fighters (13)
  "shadow-duel",
  "street-brawl",
  "chess",
  "checkers",
  "connect-four",
  "dots-and-boxes",
  "carrom",
  "air-hockey",
  "table-tennis",
  "mini-golf",
  "finger-football",
  "tug-of-war",
  "reaction-duel",

  // Renowned Online Multiplayer Party Games (6)
  "draw-and-guess",
  "word-chain",
  "memory-battle",
  "typing-battle",
  "brain-battle",
  "mini-golf-online",
]);

export const AVAILABLE_GAMES = GAME_CATALOG.filter((g) =>
  AVAILABLE_GAME_SLUGS.has(g.slug),
);

export function getGameById(id) {
  return GAME_CATALOG[id] || null;
}

export function getGameBySlug(slug) {
  return GAME_CATALOG.find((g) => g.slug === slug) || null;
}
