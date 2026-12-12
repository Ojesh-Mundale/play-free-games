/* Music, Strategy & Isometric Games: Pulse Sequencer (26), Chord Weaver (27), Terra Balance (30), Gridiron Tactics (31), Tidepool Forge (34) */

/* ==========================================================================
   ID 26: PULSE SEQUENCER (4-Lane Beat Rhythm & Live Synth Game)
   ========================================================================== */
function buildPulseSequencer(api) {
  const { cl, int, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  const laneColors = [red, yellow, mint, blue];
  const laneKeys = ["D", "F", "J", "K"];
  const laneFreqs = [261.63, 329.63, 392.0, 523.25]; // C4, E4, G4, C5
  const strikeY = 292;
  const trackDuration = 58;

  let bpm = 112;
  let beatTimer = 0;
  let stepCount = 0;
  let notes = []; // { lane, y, hit, missed }
  let flashes = [0, 0, 0, 0];
  let groove = 65;
  let combo = 0;
  let maxCombo = 0;
  let judgeText = "";
  let judgeCol = white;
  let judgeT = 0;

  // Musical step patterns across 4 lanes
  const patterns = [
    [0, 1, 2, 3, 2, 1, 0, 2],
    [0, 2, 1, 3, 0, 2, 3, 1],
    [0, 0, 2, 1, 3, 3, 1, 2],
    [0, 1, 3, 2, 1, 0, 2, 3],
  ];

  function hitLane(lane) {
    flashes[lane] = 0.18;
    // Find closest unhit note in this lane near strikeY
    let bestIdx = -1,
      bestDist = 48;
    notes.forEach((n, idx) => {
      if (!n.hit && !n.missed && n.lane === lane) {
        const d = Math.abs(n.y - strikeY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
    });

    if (bestIdx >= 0) {
      const n = notes[bestIdx];
      n.hit = true;
      const perfect = bestDist < 19;
      combo++;
      maxCombo = Math.max(maxCombo, combo);
      groove = cl(groove + (perfect ? 6 : 3), 0, 100);
      const pts = (perfect ? 20 : 10) + Math.min(20, combo * 2);
      api.add(pts, 60 + lane * 80, strikeY);
      api.beep(laneFreqs[lane]);
      judgeText = perfect ? "PERFECT! x" + combo : "GOOD! x" + combo;
      judgeCol = perfect ? yellow : mint;
      judgeT = 0.55;
    } else {
      combo = 0;
      groove = cl(groove - 5, 0, 100);
      api.beep(140);
      judgeText = "EARLY / EMPTY";
      judgeCol = red;
      judgeT = 0.45;
      if (groove <= 0) api.end("Lost the groove!");
    }
  }

  api.setButtons([
    { label: "D", key: "Left", color: red, onPress: () => hitLane(0) },
    { label: "F", key: "Down", color: yellow, onPress: () => hitLane(1) },
    { label: "J", key: "Up", color: mint, onPress: () => hitLane(2) },
    { label: "K", key: "Right", color: blue, onPress: () => hitLane(3) },
  ]);

  api.setHandlers({
    action(k, x) {
      if (k === "Left") hitLane(0);
      else if (k === "Down") hitLane(1);
      else if (k === "Up") hitLane(2);
      else if (k === "Right") hitLane(3);
      else if (k === "Touch") {
        const lane = cl(Math.floor((x - 20) / 80), 0, 3);
        hitLane(lane);
      }
    },
    keyDown(e) {
      const map = { d: 0, f: 1, j: 2, k: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
      const idx = map[e.key.toLowerCase()];
      if (idx != null) {
        e.preventDefault();
        hitLane(idx);
        return true;
      }
      return false;
    },
    update(dt) {
      const elapsed = api.getTime();
      if (elapsed >= trackDuration) {
        api.add(100 + maxCombo * 5, 180, 180);
        return api.end("Track Cleared!", true);
      }

      bpm = 112 + (elapsed / trackDuration) * 32;
      const beatInt = 60 / bpm;
      beatTimer += dt;
      if (beatTimer >= beatInt) {
        beatTimer -= beatInt;
        const pat = patterns[Math.floor(stepCount / 8) % patterns.length];
        const lane = pat[stepCount % 8];
        notes.push({ lane, y: 28, hit: false, missed: false });
        // Occasional double beat at higher tempo
        if (elapsed > 22 && stepCount % 4 === 0) {
          notes.push({ lane: (lane + 2) % 4, y: 28, hit: false, missed: false });
        }
        // Subtle bass pulse beep on downbeats
        if (stepCount % 2 === 0) api.beep(110);
        stepCount++;
      }

      if (judgeT > 0) judgeT -= dt;

      box(0, 0, 360, 360, "#151428", 0);

      // Beat pulse backdrop ring (subtle, respects reduced motion)
      const beatPhase = beatTimer / beatInt;
      if (!api.reducedMotion) {
        dot(180, strikeY, 130 - beatPhase * 24, "#ffffff07");
      }

      // 4 Lanes
      for (let l = 0; l < 4; l++) {
        if (flashes[l] > 0) flashes[l] -= dt;
        const lx = 24 + l * 80;
        box(lx, 36, 72, 296, flashes[l] > 0 ? laneColors[l] + "44" : "#22203f", 8);
        // Strike target pad
        box(lx + 4, strikeY - 12, 64, 24, flashes[l] > 0 ? laneColors[l] : "#34325c", 6);
        label(laneKeys[l], lx + 36, strikeY, flashes[l] > 0 ? ink : white, 14);
      }

      // Move & draw falling notes
      const noteSpeed = 165 + (elapsed / trackDuration) * 55;
      notes = notes.filter((n) => {
        if (n.hit) return false;
        n.y += noteSpeed * dt;
        if (n.y > strikeY + 40 && !n.missed) {
          n.missed = true;
          combo = 0;
          groove = cl(groove - 8, 0, 100);
          judgeText = "MISS";
          judgeCol = red;
          judgeT = 0.45;
          if (groove <= 0) {
            api.end("Lost the groove!");
            return false;
          }
        }
        const lx = 24 + n.lane * 80;
        box(lx + 8, n.y - 10, 56, 20, laneColors[n.lane], 6);
        box(lx + 16, n.y - 4, 40, 8, white, 3);
        return n.y < 355;
      });

      // Top HUD: Groove & Progress
      box(10, 8, 340, 22, "#22203f", 6);
      box(16, 13, 140, 12, "#ffffff22", 4);
      box(16, 13, (140 * groove) / 100, 12, groove < 25 ? red : mint, 4);
      label("Groove " + Math.round(groove) + "%", 86, 19, ink, 10);
      label(Math.ceil(trackDuration - elapsed) + "s left", 295, 19, yellow, 11);

      if (judgeT > 0) label(judgeText, 180, 150, judgeCol, 18);
    },
  });

  return "Tap the 4 lanes (D, F, J, K, arrows, or tap pads) in time with the falling beats! Works with or without sound.";
}

/* ==========================================================================
   ID 27: CHORD WEAVER (Step-Sequencer Musical Memory & Harmony Puzzle)
   ========================================================================== */
function buildChordWeaver(api) {
  const { int, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  // 4 pitches x 4 beat steps
  const freqs = [523.25, 440.0, 392.0, 329.63]; // C5, A4, G4, E4
  const noteNames = ["C5", "A4", "G4", "E4"];
  const rowCols = [yellow, mint, blue, violet];

  let round = 1;
  let strikes = 3;
  let target = []; // 4x4 booleans
  let player = []; // 4x4 booleans
  let phase = "listen"; // 'listen' | 'input'
  let playStep = 0;
  let stepTimer = 0;
  let cursor = [0, 0];
  let feedback = "";
  let feedbackT = 0;

  function makeRound() {
    target = Array.from({ length: 4 }, () => [false, false, false, false]);
    player = Array.from({ length: 4 }, () => [false, false, false, false]);
    const notesPerBar = Math.min(6, 3 + Math.floor((round + 1) / 2));
    // Place guaranteed pattern across steps
    for (let k = 0; k < notesPerBar; k++) {
      const col = k < 4 ? k : int(4);
      const row = int(4);
      target[row][col] = true;
    }
    phase = "listen";
    playStep = 0;
    stepTimer = 0.25;
    syncButtons();
  }

  function replayTarget() {
    if (phase === "listen") return;
    phase = "listen";
    playStep = 0;
    stepTimer = 0.1;
    syncButtons();
  }

  function checkComposition() {
    if (phase !== "input") return;
    let ok = true;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (target[r][c] !== player[r][c]) ok = false;
      }
    }
    if (ok) {
      api.add(70 + round * 15, 180, 180);
      round++;
      feedback = "Harmony Matched!";
      feedbackT = 1.1;
      makeRound();
    } else {
      strikes--;
      api.beep(155);
      if (strikes <= 0) return api.end("Harmony broken!");
      feedback = "Mismatch! Listen again (" + strikes + " left)";
      feedbackT = 1.6;
      replayTarget();
    }
  }

  function toggleCell(r, c) {
    if (phase !== "input") return;
    player[r][c] = !player[r][c];
    if (player[r][c]) api.beep(freqs[r]);
    else api.beep(240);
  }

  function syncButtons() {
    api.setButtons([
      { label: "Replay", disabled: phase === "listen", onPress: replayTarget },
      { label: "Clear", disabled: phase === "listen", onPress: () => { player = Array.from({ length: 4 }, () => [false, false, false, false]); } },
      { label: "Check!", key: "Space", color: "#ffda57", disabled: phase === "listen", onPress: checkComposition },
    ]);
  }

  makeRound();

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return checkComposition();
      if (k === "Left") cursor[1] = (cursor[1] + 3) % 4;
      else if (k === "Right") cursor[1] = (cursor[1] + 1) % 4;
      else if (k === "Up") cursor[0] = (cursor[0] + 3) % 4;
      else if (k === "Down") cursor[0] = (cursor[0] + 1) % 4;
      else if (k === "Touch" && phase === "input") {
        const col = Math.floor((x - 66) / 68);
        const row = Math.floor((y - 68) / 62);
        if (col >= 0 && col < 4 && row >= 0 && row < 4) {
          cursor = [row, col];
          toggleCell(row, col);
        }
      }
    },
    update(dt) {
      if (feedbackT > 0) feedbackT -= dt;

      if (phase === "listen") {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          if (playStep < 4) {
            for (let r = 0; r < 4; r++) {
              if (target[r][playStep]) api.beep(freqs[r]);
            }
            playStep++;
            stepTimer = 0.52;
          } else {
            phase = "input";
            playStep = -1;
            syncButtons();
          }
        }
      }

      box(0, 0, 360, 360, "#19172f", 0);
      box(8, 8, 344, 26, "#27244a", 7);
      label("Bar #" + round + "  ·  Chances " + strikes + "  ·  " + (phase === "listen" ? "LISTEN" : "YOUR TURN"), 180, 21, phase === "listen" ? yellow : mint, 12);

      // Step beat labels
      for (let c = 0; c < 4; c++) {
        const activeCol = phase === "listen" && playStep - 1 === c;
        label("Beat " + (c + 1), 100 + c * 68, 52, activeCol ? yellow : "#ffffff88", 11);
      }

      // 4x4 Sequencer Matrix
      const gridData = phase === "listen" ? target : player;
      for (let r = 0; r < 4; r++) {
        label(noteNames[r], 36, 98 + r * 62, rowCols[r], 13);
        for (let c = 0; c < 4; c++) {
          const x = 68 + c * 68,
            y = 70 + r * 62;
          const active = gridData[r][c];
          const litBeat = phase === "listen" && playStep - 1 === c && active;
          box(x, y, 60, 54, litBeat ? white : active ? rowCols[r] : "#29264d", 8);
          if (active) {
            // Distinct shape per pitch for sound-free visual accessibility
            if (r === 0) dot(x + 30, y + 27, 10, ink);
            else if (r === 1) box(x + 21, y + 18, 18, 18, ink, 3);
            else if (r === 2) label("◆", x + 30, y + 27, ink, 18);
            else label("★", x + 30, y + 27, ink, 18);
          }
        }
      }

      if (feedbackT > 0) {
        box(44, 322, 272, 28, feedback.includes("Matched") ? mint : red, 7);
        label(feedback, 180, 336, ink, 12);
      } else {
        label(phase === "listen" ? "Watch & hear the 4-beat pattern..." : "Tap grid pads to copy the loop, then press Check!", 180, 338, "#ffffff99", 11);
      }
    },
  });

  return "Watch and listen to the 4-beat melody loop, then tap the sequencer grid to weave the matching notes and press Check!";
}

/* ==========================================================================
   ID 30: TERRA BALANCE (Tiny Island Ecosystem Resource Simulator)
   ========================================================================== */
function buildTerraBalance(api) {
  const { cl, int, label, box, dot, ink, white, yellow, red, mint, blue, violet } = api;

  // 5x5 island grid
  // terrain: 'soil' | 'water' | 'lush'
  const N = 5;
  let tiles = [];
  let season = 1;
  const maxSeasons = 12;
  let ap = 3;
  let tool = "lush"; // 'lush' | 'water' | 'rabbit' | 'fox'
  let msg = "Grow flora, add ponds, balance rabbits & foxes!";

  function initIsland() {
    tiles = Array.from({ length: N * N }, (_, idx) => {
      const x = idx % N,
        y = Math.floor(idx / N);
      const center = x === 2 && y === 2;
      return {
        terrain: center ? "water" : (x + y) % 3 === 0 ? "lush" : "soil",
        rabbits: x === 1 && y === 2 ? 2 : 0,
        foxes: 0,
      };
    });
    season = 1;
    ap = 3;
    syncButtons();
  }

  function neighbors(idx) {
    const x = idx % N,
      y = Math.floor(idx / N);
    const out = [];
    if (x > 0) out.push(idx - 1);
    if (x < N - 1) out.push(idx + 1);
    if (y > 0) out.push(idx - N);
    if (y < N - 1) out.push(idx + N);
    return out;
  }

  function applyTool(idx) {
    if (ap <= 0) {
      msg = "No AP left — press Next Season!";
      api.beep(180);
      return;
    }
    const t = tiles[idx];
    if (tool === "water") {
      if (t.terrain === "water") return;
      t.terrain = "water";
      t.rabbits = 0;
      t.foxes = 0;
      ap--;
      api.beep(520);
      msg = "Pond dug! Adjacent soil stays fertile.";
    } else if (tool === "lush") {
      if (t.terrain === "water" || t.terrain === "lush") return;
      t.terrain = "lush";
      ap--;
      api.beep(600);
      msg = "Sprouts planted!";
    } else if (tool === "rabbit") {
      if (t.terrain === "water") return;
      t.rabbits = Math.min(4, t.rabbits + 1);
      ap--;
      api.beep(660);
      msg = "Rabbit introduced (eats lush grass).";
    } else if (tool === "fox") {
      if (t.terrain === "water") return;
      t.foxes = Math.min(3, t.foxes + 1);
      ap--;
      api.beep(420);
      msg = "Fox introduced (hunts excess rabbits).";
    }
    syncButtons();
  }

  function nextSeason() {
    // 1. Moisture spreads lush grass from water; rabbits graze lush -> soil
    const next = tiles.map((t) => ({ ...t }));
    for (let i = 0; i < N * N; i++) {
      const t = tiles[i];
      const nbs = neighbors(i);
      const nearWater = nbs.some((j) => tiles[j].terrain === "water");

      if (t.terrain === "soil" && nearWater && Math.random() < 0.55) {
        next[i].terrain = "lush";
      }

      // Rabbits eat lush grass & breed; starve on bare soil
      if (t.rabbits > 0) {
        if (t.terrain === "lush") {
          if (t.rabbits >= 2) next[i].terrain = "soil"; // overgrazing!
          if (t.rabbits === 1 && Math.random() < 0.6) next[i].rabbits = 2;
        } else {
          next[i].rabbits = Math.max(0, t.rabbits - 1);
        }
      }

      // Foxes hunt rabbits on same or adjacent tile
      if (t.foxes > 0) {
        let fed = false;
        if (next[i].rabbits > 0) {
          next[i].rabbits--;
          fed = true;
        } else {
          for (const j of nbs) {
            if (next[j].rabbits > 0) {
              next[j].rabbits--;
              fed = true;
              break;
            }
          }
        }
        if (!fed) next[i].foxes = Math.max(0, next[i].foxes - 1);
        else if (next[i].foxes === 1 && Math.random() < 0.35) next[i].foxes = 2;
      }
    }
    tiles = next;

    // Tally biodiversity & harmony score
    let lushC = 0,
      waterC = 0,
      rabC = 0,
      foxC = 0;
    for (const t of tiles) {
      if (t.terrain === "lush") lushC++;
      if (t.terrain === "water") waterC++;
      rabC += t.rabbits;
      foxC += t.foxes;
    }

    const harmony = lushC * 3 + waterC * 2 + Math.min(10, rabC) * 4 + Math.min(6, foxC) * 6;
    if (lushC === 0 && rabC === 0 && foxC === 0) {
      return api.end("Ecosystem collapsed!");
    }

    api.add(harmony, 180, 180);
    if (season >= maxSeasons) {
      return api.end("Island Thrived! (12/12)", true);
    }
    season++;
    ap = 3;
    msg = `Season ${season}: +${harmony} Harmony!`;
    syncButtons();
  }

  function syncButtons() {
    api.setButtons([
      { label: "Sprout", active: tool === "lush", onPress: () => { tool = "lush"; syncButtons(); } },
      { label: "Pond", active: tool === "water", onPress: () => { tool = "water"; syncButtons(); } },
      { label: "Rabbit", active: tool === "rabbit", onPress: () => { tool = "rabbit"; syncButtons(); } },
      { label: "Fox", active: tool === "fox", onPress: () => { tool = "fox"; syncButtons(); } },
      { label: "Next (" + ap + " AP)", key: "Space", color: "#ffda57", onPress: nextSeason },
    ]);
  }

  initIsland();

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return nextSeason();
      if (k !== "Touch") return;
      const gx = Math.floor((x - 45) / 54),
        gy = Math.floor((y - 52) / 54);
      if (gx >= 0 && gx < N && gy >= 0 && gy < N) {
        applyTool(gy * N + gx);
      }
    },
    update() {
      box(0, 0, 360, 360, "#192130", 0);
      let lushC = 0,
        rabC = 0,
        foxC = 0;
      tiles.forEach((t) => {
        if (t.terrain === "lush") lushC++;
        rabC += t.rabbits;
        foxC += t.foxes;
      });

      box(8, 8, 344, 28, "#243045", 7);
      label(`Season ${season}/${maxSeasons} · AP ${ap} · Flora ${lushC} · Rab ${rabC} · Fox ${foxC}`, 180, 22, white, 11);

      const ox = 45,
        oy = 52,
        sz = 54;
      tiles.forEach((t, idx) => {
        const gx = idx % N,
          gy = Math.floor(idx / N);
        const tx = ox + gx * sz,
          ty = oy + gy * sz;
        const bg = t.terrain === "water" ? blue : t.terrain === "lush" ? mint : "#8f7960";
        box(tx + 2, ty + 2, sz - 4, sz - 4, bg, 8);
        if (t.rabbits > 0) {
          box(tx + 7, ty + 28, 18, 16, white, 4);
          label("R" + t.rabbits, tx + 16, ty + 36, ink, 10);
        }
        if (t.foxes > 0) {
          box(tx + 29, ty + 28, 18, 16, red, 4);
          label("F" + t.foxes, tx + 38, ty + 36, white, 10);
        }
      });

      box(8, 328, 344, 24, "#243045", 6);
      label(msg, 180, 340, yellow, 11);
    },
  });

  return "Spend 3 Action Points each season to shape a living island: Ponds grow nearby grass, Rabbits graze grass, Foxes keep rabbits in check!";
}

/* ==========================================================================
   ID 31: GRIDIRON TACTICS (Turn-Based Territory & Supply-Line Strategy)
   ========================================================================== */
function buildGridironTactics(api) {
  const { cl, int, label, box, dot, ink, white, yellow, red, mint, blue } = api;

  const N = 5;
  // owner: 0=neutral, 1=player(blue), 2=ai(red); hp: 1 or 2 (fortified)
  let board = [];
  let ap = 3;
  let turn = 1;
  let tool = "relay"; // 'relay' (1AP) | 'fortify' (2AP) | 'pulse' (2AP)
  let msg = "Claim tiles adjacent to your blue network!";

  function resetMatch() {
    board = Array.from({ length: N * N }, () => ({ owner: 0, hp: 0, core: false }));
    board[20] = { owner: 1, hp: 2, core: true }; // bottom-left blue core
    board[21] = { owner: 1, hp: 1, core: false };
    board[4] = { owner: 2, hp: 2, core: true }; // top-right red core
    board[3] = { owner: 2, hp: 1, core: false };
    ap = 3;
    turn = 1;
    syncButtons();
  }

  function nbs(i) {
    const x = i % N,
      y = Math.floor(i / N),
      out = [];
    if (x > 0) out.push(i - 1);
    if (x < N - 1) out.push(i + 1);
    if (y > 0) out.push(i - N);
    if (y < N - 1) out.push(i + N);
    return out;
  }

  function pruneDisconnected(owner) {
    const coreIdx = board.findIndex((c) => c.owner === owner && c.core);
    if (coreIdx < 0) return;
    const seen = new Set([coreIdx]);
    const q = [coreIdx];
    while (q.length) {
      const cur = q.shift();
      for (const j of nbs(cur)) {
        if (board[j].owner === owner && !seen.has(j)) {
          seen.add(j);
          q.push(j);
        }
      }
    }
    board.forEach((c, idx) => {
      if (c.owner === owner && !seen.has(idx)) {
        c.owner = 0;
        c.hp = 0;
      }
    });
  }

  function actOnTile(idx) {
    const c = board[idx];
    const adjBlue = nbs(idx).some((j) => board[j].owner === 1);
    if (tool === "relay") {
      if (ap < 1 || c.owner !== 0 || !adjBlue) {
        api.beep(180);
        msg = "Relay (1 AP): tap empty tile next to blue!";
        return;
      }
      c.owner = 1;
      c.hp = 1;
      ap -= 1;
      api.add(10, 45 + (idx % N) * 54 + 27, 52 + Math.floor(idx / N) * 54 + 27);
      msg = "Relay deployed!";
    } else if (tool === "fortify") {
      if (ap < 2 || c.owner !== 1 || c.hp >= 2) {
        api.beep(180);
        msg = "Fortify (2 AP): tap one of your 1-HP blue tiles!";
        return;
      }
      c.hp = 2;
      ap -= 2;
      api.beep(620);
      msg = "Node fortified (2 HP)!";
    } else if (tool === "pulse") {
      if (ap < 2 || c.owner !== 2 || !adjBlue) {
        api.beep(180);
        msg = "Pulse (2 AP): tap adjacent red tile!";
        return;
      }
      c.hp--;
      ap -= 2;
      if (c.hp <= 0) {
        const wasCore = c.core;
        c.owner = 1;
        c.hp = 1;
        c.core = false;
        api.add(35, 180, 180);
        pruneDisconnected(2);
        if (wasCore) return api.end("Enemy Hive Captured!", true);
      } else {
        api.beep(480);
      }
      msg = "Pulse strike landed!";
    }
    checkWinLoss();
    syncButtons();
  }

  function endTurn() {
    // AI gets 2 moves: attack adjacent blue or claim neutral toward player
    for (let step = 0; step < 2; step++) {
      const attackTargets = [];
      const expandTargets = [];
      board.forEach((c, idx) => {
        if (!nbs(idx).some((j) => board[j].owner === 2)) return;
        if (c.owner === 1) attackTargets.push(idx);
        else if (c.owner === 0) expandTargets.push(idx);
      });
      if (attackTargets.length && Math.random() < 0.65) {
        const pick = attackTargets[int(attackTargets.length)];
        board[pick].hp--;
        if (board[pick].hp <= 0) {
          const wasCore = board[pick].core;
          board[pick] = { owner: 2, hp: 1, core: false };
          pruneDisconnected(1);
          if (wasCore) return api.end("Your Core was captured!");
        }
      } else if (expandTargets.length) {
        const pick = expandTargets[int(expandTargets.length)];
        board[pick] = { owner: 2, hp: 1, core: false };
      }
    }
    turn++;
    ap = 3;
    msg = "Turn " + turn + ": 3 AP ready.";
    checkWinLoss();
    syncButtons();
  }

  function checkWinLoss() {
    const blueCount = board.filter((c) => c.owner === 1).length;
    const redCount = board.filter((c) => c.owner === 2).length;
    if (blueCount >= 16 || redCount === 0) {
      api.add(120, 180, 180);
      api.end("Sector Liberated!", true);
    } else if (blueCount === 0) {
      api.end("Network Lost!");
    }
  }

  function syncButtons() {
    api.setButtons([
      { label: "Relay (1)", active: tool === "relay", onPress: () => { tool = "relay"; syncButtons(); } },
      { label: "Fortify (2)", active: tool === "fortify", onPress: () => { tool = "fortify"; syncButtons(); } },
      { label: "Pulse (2)", active: tool === "pulse", onPress: () => { tool = "pulse"; syncButtons(); } },
      { label: "End Turn (" + ap + ")", key: "Space", color: "#ffda57", onPress: endTurn },
    ]);
  }

  resetMatch();

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return endTurn();
      if (k !== "Touch") return;
      const gx = Math.floor((x - 45) / 54),
        gy = Math.floor((y - 52) / 54);
      if (gx >= 0 && gx < N && gy >= 0 && gy < N) actOnTile(gy * N + gx);
    },
    update() {
      box(0, 0, 360, 360, "#17182c", 0);
      const blueCount = board.filter((c) => c.owner === 1).length;
      const redCount = board.filter((c) => c.owner === 2).length;
      box(8, 8, 344, 26, "#252645", 7);
      label(`Turn ${turn} · AP ${ap} · Blue ${blueCount}/16 · Red ${redCount}`, 180, 21, white, 11.5);

      const ox = 45,
        oy = 52,
        sz = 54;
      board.forEach((c, idx) => {
        const gx = idx % N,
          gy = Math.floor(idx / N);
        const tx = ox + gx * sz,
          ty = oy + gy * sz;
        const col = c.owner === 1 ? blue : c.owner === 2 ? red : "#2c2e50";
        box(tx + 2, ty + 2, sz - 4, sz - 4, col, 8);
        if (c.core) {
          dot(tx + 27, ty + 27, 13, yellow);
          label("★", tx + 27, ty + 27, ink, 14);
        } else if (c.owner > 0) {
          label("HP " + c.hp, tx + 27, ty + 27, ink, 12);
        }
      });

      box(8, 328, 344, 24, "#252645", 6);
      label(msg, 180, 340, yellow, 11);
    },
  });

  return "Command the Blue network! Spend 3 AP per turn to build Relays, Fortify shields, or Pulse red tiles. Capture 16 tiles or the enemy ★ Core to win!";
}

/* ==========================================================================
   ID 34: TIDEPOOL FORGE (Pseudo-3D Isometric Alchemy Diverter)
   ========================================================================== */
function buildTidepoolForge(api) {
  const { cl, int, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  // Elements: 0=Fire(red), 1=Water(blue), 2=Earth(mint), 3=Spark(yellow)
  const elemNames = ["Fire", "Water", "Earth", "Spark"];
  const elemCols = [red, blue, mint, yellow];

  // 4 Isometric Cauldrons around center (East=0, South=1, West=2, North=3)
  // Recipes require 2 elements in a matching cauldron!
  const recipes = [
    { name: "Steam", need: [0, 1], col: white },
    { name: "Crystal", need: [2, 3], col: violet },
    { name: "Magma", need: [0, 2], col: "#ff9b54" },
    { name: "Storm", need: [1, 3], col: blue },
  ];

  let diverter = 0; // 0..3 selects which exit arm (0=Right,1=Down,2=Left,3=Up) receives incoming top pearl
  let pots = [[], [], [], []]; // elements buffered in the 4 isometric cauldrons (max 2)
  let order = recipes[0];
  let pearls = []; // { progress: 0..1, elem, arm: -1 if falling in, else 0..3 }
  let spawnT = 1.1;
  let spoil = 0;
  let maxSpoil = 5;

  function pickOrder() {
    order = recipes[int(recipes.length)];
  }

  function rotateDiv(dir) {
    diverter = (diverter + dir + 4) % 4;
    api.beep(480 + diverter * 50);
  }

  function purgePot() {
    // Space/Purge clears oldest non-matching pot slot to save overflow
    pots = [[], [], [], []];
    api.beep(300);
  }

  pickOrder();
  api.setButtons([
    { label: "↺ Turn", key: "Left", onPress: () => rotateDiv(-1) },
    { label: "↻ Turn", key: "Right", onPress: () => rotateDiv(1) },
    { label: "Flush Pots", key: "Space", color: "#ffda57", onPress: purgePot },
  ]);

  // Isometric diamond tile helper
  function isoTile(cx, cy, rx, ry, topCol, sideCol) {
    const ctx = api.ctx;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fillStyle = topCol;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3D extruded front rim
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx + rx, cy + 10);
    ctx.lineTo(cx, cy + ry + 10);
    ctx.lineTo(cx - rx, cy + 10);
    ctx.closePath();
    ctx.fillStyle = sideCol;
    ctx.fill();
    ctx.stroke();
  }

  api.setHandlers({
    action(k, x) {
      if (k === "Left") rotateDiv(-1);
      else if (k === "Right") rotateDiv(1);
      else if (k === "Space") purgePot();
      else if (k === "Touch") rotateDiv(x < 180 ? -1 : 1);
    },
    update(dt) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = Math.max(1.35, 2.5 - api.getScore() * 0.004);
        // Bias slightly toward recipe elements so player has tactical flow
        const el = Math.random() < 0.65 ? order.need[int(2)] : int(4);
        pearls.push({ progress: 0, elem: el, arm: -1 });
      }

      box(0, 0, 360, 360, "#1c2238", 0);

      // Isometric stone platform
      isoTile(180, 205, 148, 86, "#323b61", "#202642");

      // 4 Isometric Cauldron pedestals (Right, Bottom, Left, Top-right)
      const potPos = [
        [278, 205],
        [180, 266],
        [82, 205],
        [180, 142],
      ];

      // Draw chute paths from center (180, 205) to cauldrons
      potPos.forEach(([px, py], idx) => {
        line(180, 205, px, py, idx === diverter ? yellow : "#515a88", idx === diverter ? 8 : 5);
      });

      // Input chute from top-left
      line(65, 95, 180, 205, "#6b74a8", 7);
      label("FEED", 58, 82, white, 10);

      // Update & draw pearls
      pearls = pearls.filter((p) => {
        p.progress += dt * (p.arm < 0 ? 0.52 : 0.95);
        if (p.arm < 0 && p.progress >= 1) {
          p.arm = diverter;
          p.progress = 0;
        } else if (p.arm >= 0 && p.progress >= 1) {
          const pot = pots[p.arm];
          pot.push(p.elem);
          api.beep(520);
          // Check if pot completes current recipe
          if (
            pot.length === 2 &&
            ((pot[0] === order.need[0] && pot[1] === order.need[1]) ||
              (pot[0] === order.need[1] && pot[1] === order.need[0]))
          ) {
            pots[p.arm] = [];
            api.add(45, ...potPos[p.arm]);
            pickOrder();
          } else if (pot.length > 2) {
            pots[p.arm] = [];
            spoil++;
            api.beep(150);
            if (spoil >= maxSpoil) api.end("Cauldrons overflowed!");
          }
          return false;
        }
        const px =
          p.arm < 0
            ? 65 + (180 - 65) * p.progress
            : 180 + (potPos[p.arm][0] - 180) * p.progress;
        const py =
          p.arm < 0
            ? 95 + (205 - 95) * p.progress
            : 205 + (potPos[p.arm][1] - 205) * p.progress;
        dot(px, py, 10, elemCols[p.elem]);
        dot(px - 3, py - 3, 3, white);
        return true;
      });

      // Draw Cauldrons + held elements
      potPos.forEach(([px, py], idx) => {
        isoTile(px, py, 28, 17, idx === diverter ? "#49558a" : "#3a426e", "#20243d");
        pots[idx].forEach((el, s) => {
          dot(px - 8 + s * 16, py - 3, 6.5, elemCols[el]);
        });
      });

      // Central 3D rotating crystal diverter
      isoTile(180, 205, 22, 13, yellow, "#c99f22");
      const [tx, ty] = potPos[diverter];
      const ang = Math.atan2(ty - 205, tx - 180);
      line(180, 205, 180 + Math.cos(ang) * 24, 205 + Math.sin(ang) * 24, ink, 4);

      // Top HUD: Target Alchemy Order + Overflow meter
      box(8, 8, 344, 42, "#15172be6", 8);
      label(`BREW ${order.name.toUpperCase()}:`, 88, 29, order.col, 13);
      dot(162, 29, 9, elemCols[order.need[0]]);
      label("+", 180, 29, white, 13);
      dot(198, 29, 9, elemCols[order.need[1]]);
      label(`Spoil ${spoil}/${maxSpoil}`, 296, 29, spoil >= 3 ? red : mint, 12);
    },
  });

  return "Tap left/right (or arrows) to aim the central diverter crystal! Route two matching elements into the same cauldron to brew the recipe.";
}

export function buildMusicStrategyGame(id, api) {
  if (id === 26) return buildPulseSequencer(api);
  if (id === 27) return buildChordWeaver(api);
  if (id === 30) return buildTerraBalance(api);
  if (id === 31) return buildGridironTactics(api);
  if (id === 34) return buildTidepoolForge(api);
  return null;
}
