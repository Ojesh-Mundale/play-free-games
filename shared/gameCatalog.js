export const CATEGORIES = ["Arcade", "Action", "Puzzle", "Skill", "Strategy"];

export const SIDEBAR_NAVS = [
  "Home",
  "All Games",
  "Single Player",
  "2 Player",
  "Online Multiplayer",
  "Recently Played",
  "Favorites",
  "New Games",
];

// Preserves IDs 0..34 for all existing PlayFree games, followed by Dino Rush (35),
// 12 Local 2-Player games (36..47), and 10 Online Multiplayer games (48..57).
export const GAME_CATALOG = [
  { id: 0, slug: "gravity-flip", name: "Gravity Flip", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "gravity flip runner" },
  { id: 1, slug: "color-rush", name: "Color Rush", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "color match gate" },
  { id: 2, slug: "orbit-escape", name: "Orbit Escape", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "orbit planet launch" },
  { id: 3, slug: "thief-dash", name: "Thief Dash", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "stealth guard thief" },
  { id: 4, slug: "shape-shift", name: "Shape Shift", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "shape match gate" },
  { id: 5, slug: "stack-the-city", name: "Stack the City", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tower stack timing" },
  { id: 6, slug: "time-freeze", name: "Time Freeze", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "freeze enemies collect" },
  { id: 7, slug: "laser-escape", name: "Laser Escape", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "laser dodge survival" },
  { id: 8, slug: "black-hole-rush", name: "Black Hole Rush", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "black hole grow" },
  { id: 9, slug: "draw-to-escape", name: "Draw to Escape", genre: 2, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "draw path avoid" },
  { id: 10, slug: "speed-tunnel", name: "Speed Tunnel", genre: 0, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "tunnel orbit ring" },
  { id: 11, slug: "perfect-parking", name: "Perfect Parking", genre: 3, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: false, engineType: "legacy", tags: "parking car steer" },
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

  // Phase 1 — Premium Single-Player Dinosaur Adventure
  { id: 35, slug: "dino-rush", name: "Dino Rush", genre: 1, playMode: "single", minPlayers: 1, maxPlayers: 1, playerLabel: "1P", isNew: true, engineType: "dino-rush", tags: "dinosaur endless runner biomes weather powerups offline" },

  // Phase 2 — Online Two-Player Games (2P Rooms)
  { id: 36, slug: "chess", name: "Chess", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online chess board strategy clock castling" },
  { id: 37, slug: "carrom", name: "Carrom", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online carrom board striker queen physics" },
  { id: 38, slug: "air-hockey", name: "Air Hockey", genre: 0, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online air hockey neon puck multitouch" },
  { id: 39, slug: "table-tennis", name: "Table Tennis", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online ping pong table tennis paddle" },
  { id: 40, slug: "connect-four", name: "Connect Four", genre: 2, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online connect four discs grid" },
  { id: 41, slug: "checkers", name: "Checkers", genre: 4, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online checkers draughts king capture" },
  { id: 42, slug: "dots-and-boxes", name: "Dots and Boxes", genre: 2, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online dots boxes territory grid" },
  { id: 43, slug: "mini-golf", name: "Mini Golf", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online mini golf course slopes putt" },
  { id: 44, slug: "finger-football", name: "Finger Football", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online finger football soccer flick discs" },
  { id: 45, slug: "tug-of-war", name: "Tug of War", genre: 1, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online tug of war stamina mash tap" },
  { id: 46, slug: "reaction-duel", name: "Reaction Duel", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online reaction speed milliseconds duel" },
  { id: 47, slug: "table-curling", name: "Table Curling", genre: 3, playMode: "local2p", minPlayers: 2, maxPlayers: 2, playerLabel: "2P Online", isNew: true, engineType: "online2p", tags: "2 player online curling ice stone spin target" },

  // Phase 4 — Online Multiplayer Games (Socket.IO)
  { id: 48, slug: "draw-and-guess", name: "Draw & Guess", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 12, playerLabel: "2–12 Online", isNew: true, engineType: "online", tags: "online multiplayer pictionary draw guess party" },
  { id: 49, slug: "secret-imposter", name: "Secret Imposter", genre: 4, playMode: "online", minPlayers: 4, maxPlayers: 12, playerLabel: "4–12 Online", isNew: true, engineType: "online", tags: "online multiplayer social deduction imposter secret word vote" },
  { id: 50, slug: "typing-battle", name: "Typing Battle", genre: 3, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: true, engineType: "online", tags: "online multiplayer typing race wpm accuracy speed" },
  { id: 51, slug: "memory-battle", name: "Memory Battle", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 6, playerLabel: "2–6 Online", isNew: true, engineType: "online", tags: "online multiplayer memory pattern sequence" },
  { id: 52, slug: "word-chain", name: "Word Chain", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 10, playerLabel: "2–10 Online", isNew: true, engineType: "online", tags: "online multiplayer word chain last letter vocabulary" },
  { id: 53, slug: "mini-golf-online", name: "Mini Golf Online", genre: 3, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: true, engineType: "online", tags: "online multiplayer mini golf physics course" },
  { id: 54, slug: "blind-builder", name: "Blind Builder", genre: 4, playMode: "online", minPlayers: 2, maxPlayers: 2, playerLabel: "2 Online", isNew: true, engineType: "online", tags: "online multiplayer coop communication blind builder blocks" },
  { id: 55, slug: "invisible-tag", name: "Invisible Tag", genre: 1, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: true, engineType: "online", tags: "online multiplayer arena tag stealth invisible" },
  { id: 56, slug: "territory-capture", name: "Territory Capture", genre: 4, playMode: "online", minPlayers: 2, maxPlayers: 8, playerLabel: "2–8 Online", isNew: true, engineType: "online", tags: "online multiplayer territory capture enclosed path arena" },
  { id: 57, slug: "brain-battle", name: "Brain Battle", genre: 2, playMode: "online", minPlayers: 2, maxPlayers: 10, playerLabel: "2–10 Online", isNew: true, engineType: "online", tags: "online multiplayer trivia logic math visual reasoning quiz" },
];

export const DINO_RUSH_ID = 35;

export function getGameById(id) {
  return GAME_CATALOG[id] || null;
}

export function getGameBySlug(slug) {
  return GAME_CATALOG.find((g) => g.slug === slug) || null;
}
