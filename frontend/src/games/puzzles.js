/* Puzzle, Creative & Story Games: Alibi Matrix (25), Pixel Forge (29), Lantern Hollow (32), Signal Relay (33) */

/* ==========================================================================
   ID 25: ALIBI MATRIX (Procedural Detective Logic-Grid Deduction)
   ========================================================================== */
function buildAlibiMatrix(api) {
  const { cl, int, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  const suspects = ["Mira", "Jules", "Soren"];
  const rooms = ["Vault", "Studio", "Garden"];
  const relics = ["Crown", "Scroll", "Gem"];

  let caseNum = 1;
  let strikes = 3;
  let clues = [];
  let solution = null; // { roomOf: [r0,r1,r2], relicOf: [k0,k1,k2], culprit: s }
  let gridR = []; // 3x3: 0=?, 1=X, 2=Check
  let gridK = []; // 3x3: 0=?, 1=X, 2=Check
  let guess = { s: 0, r: 0, k: 0 };
  let cursor = { tab: 0, row: 0, col: 0 };
  let accuseMode = false;
  let feedback = "";
  let feedbackT = 0;

  function perms3() {
    return [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ];
  }

  function generateCase() {
    const P = perms3();
    const roomOf = P[int(6)];
    const relicOf = P[int(6)];
    const culprit = int(3);
    const stolenRelic = relicOf[culprit];
    const theftRoom = roomOf[culprit];

    // Candidate true clue builders with predicate functions(rm, rl)
    const pool = [];
    for (let s = 0; s < 3; s++) {
      for (let r = 0; r < 3; r++) {
        if (roomOf[s] !== r) {
          pool.push({
            text: `${suspects[s]} was never in the ${rooms[r]}.`,
            test: (rm) => rm[s] !== r,
          });
        } else {
          pool.push({
            text: `${suspects[s]} spent the night in the ${rooms[r]}.`,
            test: (rm) => rm[s] === r,
          });
        }
      }
      for (let k = 0; k < 3; k++) {
        if (relicOf[s] !== k) {
          pool.push({
            text: `${suspects[s]} never touched the ${relics[k]}.`,
            test: (_rm, rl) => rl[s] !== k,
          });
        }
      }
    }
    // Cross clues linking room <-> relic
    for (let s = 0; s < 3; s++) {
      const r = roomOf[s],
        k = relicOf[s];
      pool.push({
        text: `Whoever entered the ${rooms[r]} held the ${relics[k]}.`,
        test: (rm, rl) => rm.findIndex((x) => x === r) === rl.findIndex((x) => x === k),
      });
    }

    // Pick minimal subset of clues that uniquely pins down all 3x3 pairings
    let chosen = [];
    for (let attempt = 0; attempt < 60; attempt++) {
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const picked = [];
      for (const c of shuffled) {
        picked.push(c);
        let matches = 0;
        for (const rm of P) {
          for (const rl of P) {
            if (picked.every((clItem) => clItem.test(rm, rl))) matches++;
          }
        }
        if (matches === 1) {
          chosen = picked;
          break;
        }
        if (picked.length >= 5) break;
      }
      if (chosen.length) break;
    }

    // Fallback guaranteed deterministic clues if random subset didn't hit 1
    if (!chosen.length) {
      chosen = [
        { text: `${suspects[0]} was in the ${rooms[roomOf[0]]}.` },
        { text: `${suspects[1]} was not in the ${rooms[roomOf[2]]}.` },
        { text: `The ${relics[relicOf[0]]} was in the ${rooms[roomOf[0]]}.` },
        { text: `${suspects[2]} held the ${relics[relicOf[2]]}.` },
      ];
    }

    // Final crime-scene clue identifies which room/relic was the theft
    const crimeClue =
      int(2) === 0
        ? `Alarm triggered in the ${rooms[theftRoom]}!`
        : `Witness saw the ${relics[stolenRelic]} go missing!`;

    clues = [...chosen.map((c) => c.text), crimeClue];
    solution = { roomOf, relicOf, culprit, theftRoom, stolenRelic };
    gridR = Array.from({ length: 3 }, () => [0, 0, 0]);
    gridK = Array.from({ length: 3 }, () => [0, 0, 0]);
    accuseMode = false;
    feedback = "";
    syncButtons();
  }

  function submitAccusation() {
    if (guess.s === solution.culprit && guess.r === solution.theftRoom && guess.k === solution.stolenRelic) {
      api.add(90 + strikes * 20, 180, 180);
      caseNum++;
      generateCase();
    } else {
      strikes--;
      api.beep(155);
      if (strikes <= 0) return api.end("Case dismissed!");
      feedback = "Wrong accusation! Check clues (" + strikes + " left)";
      feedbackT = 2.4;
      accuseMode = false;
      syncButtons();
    }
  }

  function clearMarks() {
    gridR = Array.from({ length: 3 }, () => [0, 0, 0]);
    gridK = Array.from({ length: 3 }, () => [0, 0, 0]);
    api.beep(300);
  }

  function syncButtons() {
    api.setButtons([
      {
        label: accuseMode ? "Back to Grid" : "Accuse!",
        color: accuseMode ? "#82bfff" : "#ffda57",
        onPress: () => {
          accuseMode = !accuseMode;
          syncButtons();
        },
      },
      {
        label: accuseMode ? "Confirm Arrest" : "Clear Marks",
        color: accuseMode ? "#7ff0c7" : undefined,
        key: "Space",
        onPress: () => (accuseMode ? submitAccusation() : clearMarks()),
      },
    ]);
  }

  generateCase();

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return accuseMode ? submitAccusation() : clearMarks();
      if (k === "Left") cursor.col = (cursor.col + 2) % 3;
      if (k === "Right") cursor.col = (cursor.col + 1) % 3;
      if (k === "Up") cursor.row = (cursor.row + 2) % 3;
      if (k === "Down") cursor.row = (cursor.row + 1) % 3;
      if (k !== "Touch") return;

      if (accuseMode) {
        // 3 columns of selector pills: Suspect (y: 120..255), Room, Relic
        if (y >= 115 && y <= 265) {
          const r = Math.floor((y - 115) / 50);
          if (r >= 0 && r < 3) {
            if (x >= 18 && x <= 120) guess.s = r;
            else if (x >= 129 && x <= 231) guess.r = r;
            else if (x >= 240 && x <= 342) guess.k = r;
            api.beep(480);
          }
        }
        if (y >= 285 && y <= 332 && x >= 70 && x <= 290) submitAccusation();
        return;
      }

      // Deduction matrix touch:
      // Left matrix (Rooms): x 74..194, Right matrix (Relics): x 214..334, rows y 196..328 (44px each)
      if (y >= 196 && y <= 328) {
        const row = Math.floor((y - 196) / 44);
        if (row >= 0 && row < 3) {
          if (x >= 74 && x <= 194) {
            const col = Math.floor((x - 74) / 40);
            gridR[row][col] = (gridR[row][col] + 1) % 3;
            api.beep(gridR[row][col] === 2 ? 620 : 400);
          } else if (x >= 214 && x <= 334) {
            const col = Math.floor((x - 214) / 40);
            gridK[row][col] = (gridK[row][col] + 1) % 3;
            api.beep(gridK[row][col] === 2 ? 620 : 400);
          }
        }
      }
    },
    update(dt) {
      if (feedbackT > 0) feedbackT -= dt;

      box(0, 0, 360, 360, "#1d1b34", 0);
      // Header
      box(8, 8, 344, 24, "#2d2a4e", 6);
      label("Case #" + caseNum + "  ·  Chances " + strikes, 180, 20, yellow, 12);

      // Clue dossier
      box(8, 38, 344, accuseMode ? 62 : 114, "#272445", 8);
      const showClues = accuseMode ? clues.slice(-2) : clues.slice(0, 5);
      showClues.forEach((c, idx) => {
        const isLast = (!accuseMode && idx === showClues.length - 1) || (accuseMode && idx === 1);
        label(c, 180, (accuseMode ? 55 : 51) + idx * 20, isLast ? yellow : white, 10.5);
      });

      if (accuseMode) {
        label("SELECT CULPRIT, ROOM & RELIC", 180, 108, mint, 11);
        const cols = [suspects, rooms, relics];
        const picks = [guess.s, guess.r, guess.k];
        cols.forEach((arr, ci) => {
          const bx = 18 + ci * 111;
          arr.forEach((name, ri) => {
            const on = picks[ci] === ri;
            box(bx, 120 + ri * 48, 102, 40, on ? yellow : "#322e56", 7);
            label(name, bx + 51, 140 + ri * 48, on ? ink : white, 13);
          });
        });
        box(70, 285, 220, 42, mint, 8);
        label("Confirm Arrest", 180, 306, ink, 15);
      } else {
        // Matrix Column Headers
        rooms.forEach((rm, c) => label(rm.slice(0, 5), 94 + c * 40, 180, blue, 10.5));
        relics.forEach((rl, c) => label(rl.slice(0, 5), 234 + c * 40, 180, mint, 10.5));

        for (let r = 0; r < 3; r++) {
          const ry = 196 + r * 44;
          box(8, ry + 2, 60, 38, "#2d2a4e", 6);
          label(suspects[r], 38, ry + 21, white, 12);

          for (let c = 0; c < 3; c++) {
            const valR = gridR[r][c];
            box(75 + c * 40, ry + 2, 36, 38, valR === 2 ? mint : valR === 1 ? "#3a2538" : "#2f2c52", 6);
            label(valR === 2 ? "✓" : valR === 1 ? "✗" : "·", 93 + c * 40, ry + 21, valR === 2 ? ink : valR === 1 ? red : "#ffffff55", 16);

            const valK = gridK[r][c];
            box(215 + c * 40, ry + 2, 36, 38, valK === 2 ? mint : valK === 1 ? "#3a2538" : "#2f2c52", 6);
            label(valK === 2 ? "✓" : valK === 1 ? "✗" : "·", 233 + c * 40, ry + 21, valK === 2 ? ink : valK === 1 ? red : "#ffffff55", 16);
          }
        }
        label("Tap grid cells (? → ✗ → ✓), then press Accuse!", 180, 345, "#ffffff99", 11);
      }

      if (feedbackT > 0) {
        box(36, 152, 288, 36, red, 8);
        label(feedback, 180, 170, ink, 12);
      }
    },
  });

  return "Read the witness clues, tap cells in the deduction grid to rule out suspects, then Accuse the culprit, room, and relic!";
}

/* ==========================================================================
   ID 29: PIXEL FORGE (Creative Pixel-Art Studio & Efficiency Challenge)
   ========================================================================== */
function buildPixelForge(api) {
  const { cl, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  // 8x8 pixel blueprints (0=empty, 1=yellow, 2=mint, 3=red, 4=blue)
  const sprites = [
    {
      name: "Space Invader",
      par: 18,
      grid: [
        "00100100",
        "00011000",
        "00111100",
        "01311310",
        "11111111",
        "10111101",
        "10100101",
        "00011000",
      ],
    },
    {
      name: "Heart Gem",
      par: 14,
      grid: [
        "03300330",
        "31333333",
        "31333333",
        "33333333",
        "03333330",
        "00333300",
        "00033000",
        "00000000",
      ],
    },
    {
      name: "Rocket",
      par: 18,
      grid: [
        "00033000",
        "00344300",
        "00344300",
        "00222200",
        "03222230",
        "33222233",
        "00100100",
        "00111100",
      ],
    },
    {
      name: "Crown",
      par: 16,
      grid: [
        "00000000",
        "10011001",
        "11011011",
        "11111111",
        "13122131",
        "11111111",
        "44444444",
        "00000000",
      ],
    },
  ];

  const palette = ["#24223c", yellow, mint, red, blue];
  let idx = 0;
  let canvas8 = [];
  let target8 = [];
  let activeColor = 1;
  let tool = "paint"; // 'paint' | 'fill' | 'erase'
  let mirror = true;
  let moves = 0;
  let par = 18;
  let timer = 55;
  let cursor = [3, 3];

  function loadSprite() {
    const sp = sprites[idx % sprites.length];
    target8 = sp.grid.map((row) => row.split("").map(Number));
    canvas8 = Array.from({ length: 8 }, () => Array(8).fill(0));
    moves = 0;
    par = sp.par;
    timer = Math.max(35, 60 - idx * 4);
    syncButtons();
  }

  function floodFill(r, c, targetVal, newVal) {
    if (targetVal === newVal) return;
    const stack = [[r, c]];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      if (cr < 0 || cr >= 8 || cc < 0 || cc >= 8) continue;
      if (canvas8[cr][cc] !== targetVal) continue;
      canvas8[cr][cc] = newVal;
      stack.push([cr + 1, cc], [cr - 1, cc], [cr, cc + 1], [cr, cc - 1]);
    }
  }

  function applyAt(r, c, isDrag = false) {
    if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
    const col = tool === "erase" ? 0 : activeColor;
    if (tool === "fill" && !isDrag) {
      if (canvas8[r][c] === col) return;
      floodFill(r, c, canvas8[r][c], col);
      if (mirror && canvas8[r][7 - c] !== col) floodFill(r, 7 - c, canvas8[r][7 - c], col);
      moves++;
      api.beep(580);
    } else {
      if (canvas8[r][c] === col && (!mirror || canvas8[r][7 - c] === col)) return;
      canvas8[r][c] = col;
      if (mirror) canvas8[r][7 - c] = col;
      moves++;
      api.beep(440 + col * 55);
    }
    checkComplete();
  }

  function checkComplete() {
    let match = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (canvas8[r][c] === target8[r][c]) match++;
      }
    }
    if (match === 64) {
      const bonus = Math.max(0, (par - moves) * 8) + Math.round(timer);
      api.add(80 + bonus, 200, 180);
      idx++;
      loadSprite();
    }
  }

  function syncButtons() {
    api.setButtons([
      { label: "Paint", active: tool === "paint", onPress: () => { tool = "paint"; syncButtons(); } },
      { label: "Fill", active: tool === "fill", onPress: () => { tool = "fill"; syncButtons(); } },
      { label: "Erase", active: tool === "erase", onPress: () => { tool = "erase"; syncButtons(); } },
      { label: mirror ? "Mirror: ON" : "Mirror: OFF", active: mirror, color: mirror ? "#7ff0c7" : undefined, onPress: () => { mirror = !mirror; syncButtons(); } },
    ]);
  }

  loadSprite();

  api.setHandlers({
    action(k, x, y) {
      if (k === "Left") cursor[1] = (cursor[1] + 7) % 8;
      else if (k === "Right") cursor[1] = (cursor[1] + 1) % 8;
      else if (k === "Up") cursor[0] = (cursor[0] + 7) % 8;
      else if (k === "Down") cursor[0] = (cursor[0] + 1) % 8;
      else if (k === "Space") applyAt(cursor[0], cursor[1], false);
      else if (k === "Touch") {
        // Palette swatches at left column (x: 16..68, y: 150..320)
        if (x >= 14 && x <= 74 && y >= 150 && y <= 330) {
          const sw = Math.floor((y - 150) / 44);
          if (sw >= 0 && sw < 4) {
            activeColor = sw + 1;
            if (tool === "erase") tool = "paint";
            api.beep(500 + sw * 60);
            syncButtons();
            return;
          }
        }
        // Main 8x8 canvas: x 92..332 (240px -> 30px/cell), y 68..308
        if (x >= 92 && x <= 332 && y >= 68 && y <= 308) {
          const c = cl(Math.floor((x - 92) / 30), 0, 7);
          const r = cl(Math.floor((y - 68) / 30), 0, 7);
          cursor = [r, c];
          applyAt(r, c, false);
        }
      }
    },
    drag(x, y) {
      if (tool === "fill") return;
      if (x >= 92 && x <= 332 && y >= 68 && y <= 308) {
        const c = cl(Math.floor((x - 92) / 30), 0, 7);
        const r = cl(Math.floor((y - 68) / 30), 0, 7);
        cursor = [r, c];
        applyAt(r, c, true);
      }
    },
    update(dt) {
      timer -= dt;
      if (timer <= 0) return api.end("Studio time is up!");

      const sp = sprites[idx % sprites.length];
      box(0, 0, 360, 360, "#1c1a33", 0);
      box(8, 8, 344, 26, "#2a274a", 7);
      label(sp.name + "  ·  Moves " + moves + "/" + par + "  ·  " + Math.ceil(timer) + "s", 180, 21, white, 12);

      // Reference Blueprint (top-left)
      box(12, 46, 70, 84, "#292647", 7);
      label("TARGET", 47, 56, yellow, 9.5);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          box(19 + c * 7, 66 + r * 7, 6.5, 6.5, palette[target8[r][c]], 1);
        }
      }

      // Color Swatches (left)
      for (let s = 1; s <= 4; s++) {
        const sy = 152 + (s - 1) * 44;
        const on = activeColor === s && tool !== "erase";
        box(18, sy, 56, 36, on ? white : "#343059", 7);
        box(22, sy + 4, 48, 28, palette[s], 5);
      }

      // 8x8 Interactive Studio Grid
      box(88, 64, 248, 248, "#292647", 10);
      let match = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const val = canvas8[r][c];
          if (val === target8[r][c]) match++;
          box(93 + c * 30, 69 + r * 30, 28, 28, palette[val], 4);
          // Subtle ghost hint dot if mismatched
          if (val !== target8[r][c] && target8[r][c] !== 0) {
            dot(107 + c * 30, 83 + r * 30, 2.5, palette[target8[r][c]] + "88");
          }
        }
      }
      if (mirror) line(212, 68, 212, 308, "#ffffff44", 1.5);
      label("Match: " + Math.round((match / 64) * 100) + "%", 212, 334, mint, 13);
    },
  });

  return "Paint the 8×8 blueprint using Paint, Fill Bucket, and Mirror X symmetry! Tap swatches on the left and match the target before time expires.";
}

/* ==========================================================================
   ID 32: LANTERN HOLLOW (Top-Down Exploration & Multi-Ending Short Story)
   ========================================================================== */
function buildLanternHollow(api) {
  const { cl, dist, label, box, dot, line, jewel, ink, white, yellow, red, mint, blue, violet } = api;

  // 4 interconnected 7x7 rooms arranged 2x2:
  // (0,0) Entry Hall   | (1,0) Star Archive
  // (0,1) Moss Cloister| (1,1) Astral Core
  const ROOM_W = 7;
  // Tiles: .=floor, #=wall, B=brazier(oil), C=clue tablet, K=brass key, D=locked gate, S=shrine/story event
  const roomMaps = {
    "0,0": {
      name: "Entry Hall",
      grid: [
        "#######",
        "#B..C.#",
        "#.##..>",
        "#.....#",
        "#.#.###",
        "#C....#",
        "###v###",
      ],
    },
    "1,0": {
      name: "Star Archive",
      grid: [
        "#######",
        "#..#..#",
        "<..#K.#",
        "#..D..#",
        "#.##.##",
        "#C..B.#",
        "###v###",
      ],
    },
    "0,1": {
      name: "Moss Cloister",
      grid: [
        "###^###",
        "#..S..#",
        "#.#.#.#",
        "#B...C>",
        "#.#.#.#",
        "#.....#",
        "#######",
      ],
    },
    "1,1": {
      name: "Astral Core",
      grid: [
        "###^###",
        "#..#..#",
        "<..D..#",
        "#..#..#",
        "#B...B#",
        "#..S..#",
        "#######",
      ],
    },
  };

  let rx = 0,
    ry = 0; // current room
  let px = 3,
    py = 3; // player tile inside 7x7 room
  let oil = 100;
  let clues = new Set();
  let hasKey = false;
  let unlocked = new Set();
  let usedBraziers = new Set();
  let visitedShrine = false;
  let pactBoost = false;
  let dialog = null; // { title, lines, choices: [{ label, fn }] }
  let toast = "Find clues & explore the Hollow.";
  let toastT = 3.5;

  function tileAt(x, y) {
    return roomMaps[`${rx},${ry}`].grid[y]?.[x] || "#";
  }

  function showToast(msg) {
    toast = msg;
    toastT = 3.2;
  }

  function openDialog(title, lines, choices) {
    dialog = { title, lines, choices };
    api.setButtons(
      choices.map((ch, idx) => ({
        label: ch.label,
        key: idx === 0 ? "Space" : undefined,
        color: idx === 0 ? "#ffda57" : undefined,
        onPress: () => ch.fn(),
      })),
    );
  }

  function closeDialog() {
    dialog = null;
    syncNavButtons();
  }

  function triggerEnd(endingTitle, bonus) {
    api.add(200 + clues.size * 45 + Math.round(oil) + bonus, 180, 180);
    api.end("Ending: " + endingTitle, true);
  }

  function interact() {
    if (dialog) return dialog.choices[0].fn();
    // Check current and adjacent 4 tiles for interactables
    const spots = [
      [px, py],
      [px + 1, py],
      [px - 1, py],
      [px, py + 1],
      [px, py - 1],
    ];
    for (const [sx, sy] of spots) {
      const ch = tileAt(sx, sy);
      const keyId = `${rx},${ry},${sx},${sy}`;
      if (ch === "B" && !usedBraziers.has(keyId)) {
        usedBraziers.add(keyId);
        oil = Math.min(100, oil + 45);
        api.add(15, 180, 180);
        showToast("Lantern refilled (+45% oil)");
        return;
      }
      if (ch === "C" && !clues.has(keyId)) {
        clues.add(keyId);
        api.add(35, 180, 150);
        const lore = [
          "Tablet 1: 'The lens cracked when fear sealed the sky.'",
          "Tablet 2: 'Two keys turn as one: truth and mercy.'",
          "Tablet 3: 'Keeper Orin hid the Brass Key in the Archive.'",
          "Tablet 4: 'Light the Core only if you read the four stars.'",
        ];
        showToast(lore[clues.size - 1] || "Clue recorded!");
        return;
      }
      if (ch === "K" && !hasKey) {
        hasKey = true;
        api.add(40, 180, 160);
        showToast("Found the Brass Archive Key!");
        return;
      }
      if (ch === "D" && !unlocked.has(keyId)) {
        if (hasKey) {
          unlocked.add(keyId);
          api.beep(700);
          showToast("Unlocked gate with Brass Key!");
        } else {
          api.beep(180);
          showToast("Locked! Search the Archive for a Brass Key.");
        }
        return;
      }
      if (ch === "S") {
        if (rx === 0 && ry === 1 && !visitedShrine) {
          openDialog("The Moss Shrine", ["A carved spirit offers lantern flame", "in exchange for one secret vow."], [
            {
              label: "Share a clue (+Oil)",
              fn: () => {
                oil = Math.min(100, oil + 35);
                pactBoost = true;
                visitedShrine = true;
                api.add(30, 180, 180);
                showToast("Spirit blessed your lantern!");
                closeDialog();
              },
            },
            {
              label: "Keep silent (+Score)",
              fn: () => {
                visitedShrine = true;
                api.add(45, 180, 180);
                showToast("You kept your discoveries secret.");
                closeDialog();
              },
            },
          ]);
          return;
        }
        if (rx === 1 && ry === 1) {
          const choices = [];
          if (clues.size >= 3) {
            choices.push({
              label: "Align Stars (Scholar)",
              fn: () => triggerEnd("The Scholar's Dawn", 120),
            });
          }
          choices.push({
            label: "Seal the Flame (Keeper)",
            fn: () => triggerEnd(pactBoost ? "The Eternal Pact" : "The Keeper's Watch", 70),
          });
          choices.push({
            label: "Shatter the Lens",
            fn: () => triggerEnd("The Shattered Seal", 35),
          });
          openDialog(
            "The Astral Core",
            [
              `Clues found: ${clues.size}/4.`,
              clues.size >= 3
                ? "You deciphered enough to restore the dome!"
                : "Missing clues—restoration is locked!",
            ],
            choices,
          );
          return;
        }
      }
    }
    showToast("Nothing nearby to inspect.");
  }

  function step(dx, dy) {
    if (dialog) return;
    const nx = px + dx,
      ny = py + dy;
    const t = tileAt(nx, ny);
    if (t === ">") {
      rx++;
      px = 1;
      oil = Math.max(0, oil - 2.5);
      api.beep(480);
      return;
    }
    if (t === "<") {
      rx--;
      px = ROOM_W - 2;
      oil = Math.max(0, oil - 2.5);
      api.beep(480);
      return;
    }
    if (t === "v") {
      ry++;
      py = 1;
      oil = Math.max(0, oil - 2.5);
      api.beep(480);
      return;
    }
    if (t === "^") {
      ry--;
      py = ROOM_W - 2;
      oil = Math.max(0, oil - 2.5);
      api.beep(480);
      return;
    }
    const keyId = `${rx},${ry},${nx},${ny}`;
    if (t === "#" || (t === "D" && !unlocked.has(keyId))) {
      if (t === "D") interact();
      return;
    }
    px = nx;
    py = ny;
    oil -= 2.2;
    api.beep(320);
    if (oil <= 0) {
      oil = 0;
      api.end("Your lantern went dark...");
      return;
    }
    // Auto-hint when stepping onto/beside special object
    if (["B", "C", "K", "S"].includes(t)) interact();
  }

  function syncNavButtons() {
    api.setButtons([
      { label: "←", key: "Left", onPress: () => step(-1, 0) },
      { label: "↑", key: "Up", onPress: () => step(0, -1) },
      { label: "↓", key: "Down", onPress: () => step(0, 1) },
      { label: "→", key: "Right", onPress: () => step(1, 0) },
      { label: "Inspect", key: "Space", color: "#ffda57", onPress: interact },
    ]);
  }

  syncNavButtons();

  api.setHandlers({
    action(k, x, y) {
      if (dialog) {
        if (k === "Space") dialog.choices[0].fn();
        if (k === "Touch") {
          dialog.choices.forEach((ch, idx) => {
            const cy = 175 + idx * 44;
            if (x >= 44 && x <= 316 && y >= cy && y <= cy + 36) ch.fn();
          });
        }
        return;
      }
      if (k === "Left") step(-1, 0);
      else if (k === "Right") step(1, 0);
      else if (k === "Up") step(0, -1);
      else if (k === "Down") step(0, 1);
      else if (k === "Space") interact();
      else if (k === "Touch") {
        // Tap adjacent tile or tap center to interact
        const gx = Math.floor((x - 42) / 40),
          gy = Math.floor((y - 44) / 40);
        if (gx === px && gy === py) interact();
        else if (Math.abs(gx - px) + Math.abs(gy - py) === 1) step(gx - px, gy - py);
        else {
          const dx = gx - px,
            dy = gy - py;
          if (Math.abs(dx) > Math.abs(dy)) step(Math.sign(dx), 0);
          else if (dy !== 0) step(0, Math.sign(dy));
        }
      }
    },
    update(dt) {
      if (toastT > 0) toastT -= dt;
      const room = roomMaps[`${rx},${ry}`];

      box(0, 0, 360, 360, "#121121", 0);
      // Top HUD
      box(8, 6, 344, 28, "#211f3d", 6);
      label(`${room.name}  ·  Clues ${clues.size}/4  ·  Oil ${Math.ceil(oil)}%`, 180, 20, white, 11.5);

      // 7x7 Room grid (40px tiles starting at 40, 44)
      const ox = 40,
        oy = 44,
        sz = 40;
      const lightR = 1.4 + (oil / 100) * 2.4;

      for (let y = 0; y < ROOM_W; y++) {
        for (let x = 0; x < ROOM_W; x++) {
          const ch = room.grid[y][x];
          const keyId = `${rx},${ry},${x},${y}`;
          const d = dist(x, y, px, py);
          const lit = d <= lightR;
          const tx = ox + x * sz,
            ty = oy + y * sz;

          if (!lit) {
            box(tx + 1, ty + 1, sz - 2, sz - 2, "#17162a", 4);
            continue;
          }
          if (ch === "#") {
            box(tx + 1, ty + 1, sz - 2, sz - 2, "#3a385c", 5);
          } else {
            box(tx + 1, ty + 1, sz - 2, sz - 2, "#242342", 4);
            if ("<>v^".includes(ch)) {
              label(ch === "<" ? "◀" : ch === ">" ? "▶" : ch === "^" ? "▲" : "▼", tx + 20, ty + 20, mint, 15);
            } else if (ch === "B") {
              dot(tx + 20, ty + 20, 9, usedBraziers.has(keyId) ? "#555" : yellow);
            } else if (ch === "C") {
              box(tx + 11, ty + 9, 18, 22, clues.has(keyId) ? "#555a77" : blue, 3);
              label("?", tx + 20, ty + 20, ink, 12);
            } else if (ch === "K" && !hasKey) {
              jewel(tx + 20, ty + 20);
            } else if (ch === "D" && !unlocked.has(keyId)) {
              box(tx + 4, ty + 4, sz - 8, sz - 8, red, 4);
              label("LOCK", tx + 20, ty + 20, ink, 9);
            } else if (ch === "S") {
              dot(tx + 20, ty + 20, 12, violet);
              dot(tx + 20, ty + 20, 5, yellow);
            }
          }
        }
      }

      // Player with lantern glow
      dot(ox + px * sz + 20, oy + py * sz + 20, 18, "#ffda5728");
      api.guy(ox + px * sz + 20, oy + py * sz + 20, yellow, 11);

      // Bottom toast bar
      box(8, 328, 344, 26, "#211f3d", 6);
      label(toastT > 0 ? toast : (hasKey ? "Brass Key held · Reach Astral Core (bottom-right)" : "Tap adjacent tiles or arrows to explore"), 180, 341, toastT > 0 ? yellow : "#ffffff99", 10.5);

      if (dialog) {
        box(24, 62, 312, 256, "#16152df2", 12);
        label(dialog.title, 180, 88, yellow, 17);
        dialog.lines.forEach((ln, i) => label(ln, 180, 118 + i * 22, white, 12));
        dialog.choices.forEach((ch, i) => {
          box(44, 175 + i * 44, 272, 36, i === 0 ? yellow : blue, 7);
          label(ch.label, 180, 193 + i * 44, ink, 13);
        });
      }
    },
  });

  return "Explore the 4 ruins chambers before your lantern runs out! Gather clues & the Brass Key to unlock one of 3 story endings at the Astral Core.";
}

/* ==========================================================================
   ID 33: SIGNAL RELAY (Circuit-Tile Rotation & Power Routing Puzzle)
   ========================================================================== */
function buildSignalRelay(api) {
  const { cl, int, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  // Bitmask directions: 1=Up, 2=Right, 4=Down, 8=Left
  const N = 5;
  let board = []; // { mask, kind: 'pipe'|'src'|'dst'|'block', color: 0|1, lit: false }
  let level = 1;
  let moves = 0;
  let timer = 50;
  let cursor = [2, 2];

  function rotMask(m, times = 1) {
    let out = m;
    for (let k = 0; k < times; k++) {
      out = ((out & 1) << 1) | ((out & 2) << 1) | ((out & 4) << 1) | ((out & 8) >> 3);
    }
    return out;
  }

  function makeLevel() {
    moves = 0;
    timer = Math.max(30, 56 - level * 3);
    // Build a guaranteed solvable layout with 2 paths (Mint=0 from left->right, Gold=1 from top->bottom)
    // Using simple non-crossing or T-junction layouts
    board = Array.from({ length: N * N }, () => ({ mask: 0, kind: "pipe", color: -1, lit0: false, lit1: false }));

    const carvePath = (pts) => {
      for (let j = 0; j < pts.length; j++) {
        const [x, y] = pts[j];
        const cell = board[y * N + x];
        if (j > 0) {
          const [px, py] = pts[j - 1];
          if (px < x) cell.mask |= 8;
          if (px > x) cell.mask |= 2;
          if (py < y) cell.mask |= 1;
          if (py > y) cell.mask |= 4;
        }
        if (j < pts.length - 1) {
          const [nx, ny] = pts[j + 1];
          if (nx < x) cell.mask |= 8;
          if (nx > x) cell.mask |= 2;
          if (ny < y) cell.mask |= 1;
          if (ny > y) cell.mask |= 4;
        }
      }
    };

    const patterns = [
      [
        [[0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [3, 1], [4, 1]],
        [[2, 0], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [2, 4]], // shared junction or separate
      ],
      [
        [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [4, 1]],
        [[0, 3], [1, 3], [2, 3], [2, 4], [3, 4], [4, 4]],
      ],
      [
        [[0, 2], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0], [4, 0]],
        [[1, 4], [1, 3], [2, 3], [3, 3], [3, 2], [4, 2]],
      ],
    ];

    const pat = patterns[(level - 1) % patterns.length];
    const p0 = pat[0],
      p1 = pat[1];
    // Ensure paths don't accidentally overwrite cleanly: use pat 1 & 2 which are disjoint, or bridge pat 0
    if ((level - 1) % patterns.length === 0) {
      // Disjoint clean paths for level 1
      carvePath([[0, 1], [1, 1], [2, 1], [2, 0], [3, 0], [4, 0]]);
      carvePath([[0, 3], [1, 3], [1, 4], [2, 4], [3, 4], [3, 3], [4, 3]]);
    } else {
      carvePath(p0);
      carvePath(p1);
    }

    const markEnd = (pt, kind, col) => {
      const c = board[pt[1] * N + pt[0]];
      c.kind = kind;
      c.color = col;
    };
    const s0 = (level - 1) % patterns.length === 0 ? [0, 1] : p0[0];
    const d0 = (level - 1) % patterns.length === 0 ? [4, 0] : p0.at(-1);
    const s1 = (level - 1) % patterns.length === 0 ? [0, 3] : p1[0];
    const d1 = (level - 1) % patterns.length === 0 ? [4, 3] : p1.at(-1);

    markEnd(s0, "src", 0);
    markEnd(d0, "dst", 0);
    markEnd(s1, "src", 1);
    markEnd(d1, "dst", 1);

    // Fill unused tiles with decoy pipes or blocks, and scramble rotatable pipes
    for (const c of board) {
      if (c.mask === 0) {
        c.mask = [5, 10, 3, 6, 12, 9][int(6)];
      }
      if (c.kind === "pipe") {
        c.mask = rotMask(c.mask, 1 + int(3));
      }
    }
    propagate();
  }

  function propagate() {
    for (const c of board) {
      c.lit0 = false;
      c.lit1 = false;
    }
    const flow = (col) => {
      const q = [];
      board.forEach((c, idx) => {
        if (c.kind === "src" && c.color === col) {
          if (col === 0) c.lit0 = true;
          else c.lit1 = true;
          q.push(idx);
        }
      });
      const dirs = [
        [0, -1, 1, 4],
        [1, 0, 2, 8],
        [0, 1, 4, 1],
        [-1, 0, 8, 2],
      ];
      while (q.length) {
        const i = q.shift();
        const cx = i % N,
          cy = Math.floor(i / N);
        const cur = board[i];
        for (const [dx, dy, bit, opp] of dirs) {
          if (!(cur.mask & bit)) continue;
          const nx = cx + dx,
            ny = cy + dy;
          if (nx < 0 || nx >= N || ny < 0 || ny >= N) continue;
          const nb = board[ny * N + nx];
          if (!(nb.mask & opp)) continue;
          if (col === 0 && !nb.lit0) {
            nb.lit0 = true;
            q.push(ny * N + nx);
          } else if (col === 1 && !nb.lit1) {
            nb.lit1 = true;
            q.push(ny * N + nx);
          }
        }
      }
    };
    flow(0);
    flow(1);

    // Check if all destinations are lit by matching color and NOT short-circuited
    const dst0 = board.find((c) => c.kind === "dst" && c.color === 0);
    const dst1 = board.find((c) => c.kind === "dst" && c.color === 1);
    const shorted = board.some((c) => c.lit0 && c.lit1);
    if (!shorted && dst0?.lit0 && dst1?.lit1) {
      api.add(70 + Math.round(timer * 1.5), 180, 180);
      level++;
      makeLevel();
    }
  }

  function rotateTile(x, y) {
    const c = board[y * N + x];
    if (!c || c.kind !== "pipe") return;
    c.mask = rotMask(c.mask, 1);
    moves++;
    api.beep(520);
    propagate();
  }

  makeLevel();
  api.setButtons([
    { label: "←", key: "Left" },
    { label: "↑", key: "Up" },
    { label: "↓", key: "Down" },
    { label: "→", key: "Right" },
    { label: "Rotate", key: "Space", color: "#ffda57", onPress: () => rotateTile(cursor[0], cursor[1]) },
  ]);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Left") cursor[0] = (cursor[0] + N - 1) % N;
      else if (k === "Right") cursor[0] = (cursor[0] + 1) % N;
      else if (k === "Up") cursor[1] = (cursor[1] + N - 1) % N;
      else if (k === "Down") cursor[1] = (cursor[1] + 1) % N;
      else if (k === "Space") rotateTile(cursor[0], cursor[1]);
      else if (k === "Touch") {
        const gx = Math.floor((x - 30) / 60),
          gy = Math.floor((y - 44) / 60);
        if (gx >= 0 && gx < N && gy >= 0 && gy < N) {
          cursor = [gx, gy];
          rotateTile(gx, gy);
        }
      }
    },
    update(dt) {
      timer -= dt;
      if (timer <= 0) return api.end("Overload timer expired!");

      box(0, 0, 360, 360, "#17182d", 0);
      box(8, 8, 344, 24, "#242647", 6);
      label("Circuit " + level + "  ·  Moves " + moves + "  ·  " + Math.ceil(timer) + "s", 180, 20, white, 12);

      const ox = 30,
        oy = 44,
        sz = 60;
      board.forEach((c, idx) => {
        const gx = idx % N,
          gy = Math.floor(idx / N);
        const cx = ox + gx * sz + 30,
          cy = oy + gy * sz + 30;
        const selected = cursor[0] === gx && cursor[1] === gy;
        box(ox + gx * sz + 2, oy + gy * sz + 2, sz - 4, sz - 4, selected ? "#353969" : "#242647", 8);

        const wireCol = c.lit0 && c.lit1 ? red : c.lit0 ? mint : c.lit1 ? yellow : "#696e9c";
        if (c.mask & 1) line(cx, cy, cx, cy - 28, wireCol, 8);
        if (c.mask & 2) line(cx, cy, cx + 28, cy, wireCol, 8);
        if (c.mask & 4) line(cx, cy, cx, cy + 28, wireCol, 8);
        if (c.mask & 8) line(cx, cy, cx - 28, cy, wireCol, 8);

        if (c.kind === "src" || c.kind === "dst") {
          dot(cx, cy, 15, c.color === 0 ? mint : yellow);
          label(c.kind === "src" ? "IN" : "OUT", cx, cy, ink, 9.5);
        } else {
          dot(cx, cy, 6, wireCol);
        }
      });

      const shorted = board.some((c) => c.lit0 && c.lit1);
      label(
        shorted ? "Short circuit! Separate Mint & Gold wires" : "Tap tiles to rotate & connect Mint → Mint and Gold → Gold",
        180,
        351,
        shorted ? red : "#ffffff99",
        10.5,
      );
    },
  });

  return "Tap circuit tiles to rotate them! Route Mint IN to Mint OUT and Gold IN to Gold OUT without crossing live signals.";
}

export function buildPuzzleGame(id, api) {
  if (id === 25) return buildAlibiMatrix(api);
  if (id === 29) return buildPixelForge(api);
  if (id === 32) return buildLanternHollow(api);
  if (id === 33) return buildSignalRelay(api);
  return null;
}
