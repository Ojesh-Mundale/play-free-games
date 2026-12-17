// Animated pre-start "How to Play" tutorial renderer for all 35 PlayFree games
let rafId = 0;

export function stopTutorial() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

export function startTutorial(canvas, id, reducedMotion = false) {
  stopTutorial();
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = 240,
    H = 124;
  ctx.setTransform(2, 0, 0, 2, 0, 0);

  const ink = "#201e30",
    white = "#fffaf2",
    yellow = "#ffda57",
    red = "#ff716c",
    mint = "#7ff0c7",
    blue = "#82bfff",
    violet = "#b597ff";

  function box(x, y, w, h, f, r = 4) {
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function dot(x, y, r, f) {
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x1, y1, x2, y2, f, w = 2) {
    ctx.strokeStyle = f;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function txt(s, x, y, f = white, size = 10) {
    ctx.fillStyle = f;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold ${size}px Inter, sans-serif`;
    ctx.fillText(s, x, y);
  }
  function badge(label, active = false, x = 120, y = 109) {
    const w = Math.max(58, label.length * 6.5 + 16);
    box(x - w / 2, y - 9, w, 18, active ? yellow : "#323054", 5);
    txt(label, x, y, active ? ink : white, 9);
  }
  function guy(x, y, f = mint, r = 8) {
    box(x - r, y - r, r * 2, r * 2, f, r * 0.45);
    dot(x - r * 0.35, y - 1, 1.3, ink);
    dot(x + r * 0.35, y - 1, 1.3, ink);
  }
  function hand(x, y, pressing = false) {
    dot(x, y, pressing ? 7 : 5.5, pressing ? yellow : "#ffffffbb");
    if (pressing) {
      ctx.strokeStyle = yellow;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function renderFrame(t) {
    // Freeze at an informative midpoint when user prefers reduced motion
    const p = reducedMotion ? 0.55 : (t % 3.2) / 3.2; // 0..1 loop

    // Background card
    box(0, 0, W, H, "#1c1a34", 8);
    for (let z = 0; z < 12; z++) dot((z * 43 + 17) % W, (z * 29 + 11) % 95, 1, "#ffffff22");

    // 0: Gravity Flip
    if (id === 0) {
      box(0, 14, W, 6, blue, 0);
      box(0, 88, W, 6, blue, 0);
      const px = 220 - p * 200;
      box(px, 20, 14, 34, red, 2);
      const flipped = p < 0.25 || p > 0.72;
      const py = flipped ? 30 : 78;
      guy(66, py, mint, 7);
      badge("TAP / SPACE", p > 0.2 && p < 0.36);
    }
    // 1: Color Rush
    else if (id === 1) {
      const cols = [red, yellow, mint];
      const gx = 215 - p * 190;
      const goal = 2;
      box(gx, 16, 12, 74, cols[goal], 3);
      dot(gx + 6, 53, 9, cols[goal]);
      txt("3", gx + 6, 53, ink, 9);
      const k = p < 0.22 ? 0 : p < 0.44 ? 1 : 2;
      dot(56, 53, 11, cols[k]);
      txt(k + 1, 56, 53, ink, 10);
      badge("TAP TO MATCH", (p > 0.18 && p < 0.27) || (p > 0.4 && p < 0.49));
    }
    // 2: Orbit Escape
    else if (id === 2) {
      dot(58, 60, 15, violet);
      dot(186, 38, 15, yellow);
      txt("GO", 186, 38, ink, 9);
      const launched = p > 0.48;
      if (!launched) {
        const ang = -0.3 + p * 4;
        const ox = 58 + Math.cos(ang) * 24,
          oy = 60 + Math.sin(ang) * 24;
        line(ox, oy, ox + Math.cos(ang) * 14, oy + Math.sin(ang) * 14, white, 2);
        guy(ox, oy, mint, 5);
      } else {
        const k = (p - 0.48) / 0.52;
        guy(80 + k * 95, 56 - k * 18, mint, 5);
      }
      badge("LAUNCH ON AIM", p > 0.42 && p < 0.56);
    }
    // 3: Thief Dash
    else if (id === 3) {
      const gx = 95 + Math.sin(p * Math.PI * 2) * 32;
      ctx.fillStyle = "#ff696933";
      ctx.beginPath();
      ctx.moveTo(gx, 42);
      ctx.lineTo(gx + 44, 24);
      ctx.lineTo(gx + 44, 60);
      ctx.fill();
      guy(gx, 42, red, 6);
      dot(192, 74, 6, yellow);
      const px = 34 + p * 150,
        py = 74 - Math.sin(p * Math.PI) * 14;
      guy(px, py, mint, 6);
      badge("STEAL GEMS · AVOID CONE");
    }
    // 4: Shape Shift
    else if (id === 4) {
      const gx = 210 - p * 180;
      box(gx, 16, 10, 74, blue, 2);
      box(gx - 2, 45, 14, 14, yellow, 2);
      const step = p < 0.35 ? 0 : 1;
      if (step === 0) dot(56, 52, 10, mint);
      else box(46, 42, 20, 20, yellow, 3);
      badge("TAP TO SHIFT SHAPE", p > 0.3 && p < 0.44);
    }
    // 5: Stack the City
    else if (id === 5) {
      box(90, 78, 60, 14, violet, 3);
      box(94, 63, 52, 14, mint, 3);
      const dropped = p > 0.55;
      const sx = dropped ? 96 : 30 + Math.sin(p * 6) * 65 + 60;
      const sy = dropped ? 48 : 26;
      box(sx, sy, 48, 14, white, 3);
      badge("DROP ON CENTER", p > 0.5 && p < 0.65);
    }
    // 6: Time Freeze
    else if (id === 6) {
      const frozen = p > 0.45;
      if (!frozen) dot(120, 52, 7, yellow);
      else txt("FROZEN!", 120, 20, blue, 10);
      guy(frozen ? 120 : 40 + p * 170, 52, mint, 7);
      guy(frozen ? 175 : 175 + Math.sin(p * 12) * 18, 52, frozen ? blue : red, 7);
      badge("GRAB GOLD TO FREEZE");
    }
    // 7: Laser Escape
    else if (id === 7) {
      const hot = p > 0.55;
      box(0, 44, W, 12, hot ? red : "#ffda5788", 0);
      const py = p < 0.3 ? 50 : 76;
      guy(110, py, mint, 7);
      badge(hot ? "ZAP! STAY CLEAR" : "DODGE YELLOW LINES");
    }
    // 8: Black Hole Rush
    else if (id === 8) {
      const r = 10 + p * 8;
      dot(45 + p * 130, 52, r + 3, violet);
      dot(45 + p * 130, 52, r, ink);
      if (p < 0.45) box(112, 46, 12, 12, mint, 2);
      if (p < 0.78) box(165, 44, 15, 15, mint, 2);
      box(205, 36, 22, 22, red, 3);
      badge("EAT MINT · AVOID RED");
    }
    // 9: Draw to Escape
    else if (id === 9) {
      dot(28, 54, 10, mint);
      dot(212, 54, 10, yellow);
      dot(95, 38, 13, red);
      dot(150, 70, 13, red);
      const pts = [
        [28, 54],
        [68, 72],
        [120, 52],
        [176, 34],
        [212, 54],
      ];
      const maxIdx = Math.floor(p * 4.5);
      for (let j = 1; j <= Math.min(4, maxIdx); j++) line(...pts[j - 1], ...pts[j], white, 3);
      const cur = pts[Math.min(4, maxIdx)];
      hand(cur[0], cur[1], true);
      badge("DRAG SAFE PATH");
    }
    // 10: Speed Tunnel
    else if (id === 10) {
      const rad = 14 + p * 34;
      ctx.strokeStyle = red;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(120, 54, rad, 0.55, Math.PI * 2 - 0.55);
      ctx.stroke();
      const ang = p < 0.45 ? p * 4 : 1.8 - (p - 0.45) * 3.2;
      guy(120 + Math.cos(ang) * 38, 54 + Math.sin(ang) * 38, mint, 6);
      badge("TAP TO REVERSE ORBIT", p > 0.4 && p < 0.55);
    }
    // 11: Perfect Parking
    else if (id === 11) {
      box(85, 10, 14, 52, red, 2);
      box(145, 34, 14, 58, red, 2);
      box(190, 62, 28, 28, mint, 4);
      txt("P", 204, 76, ink, 13);
      const cx = 34 + p * 170,
        cy = p < 0.4 ? 76 : p < 0.7 ? 24 : 76;
      box(cx - 8, cy - 11, 16, 22, yellow, 3);
      badge("STEER INTO P SLOT");
    }
    // 12: Merge Planets
    else if (id === 12) {
      for (let c = 0; c < 4; c++) box(54 + c * 34, 24, 28, 68, "#ffffff16", 4);
      const dy = p < 0.55 ? 20 + p * 95 : 74;
      dot(102, 74, 11, mint);
      txt("2", 102, 74, ink, 9);
      if (p < 0.55) {
        dot(102, dy, 11, mint);
        txt("2", 102, dy, ink, 9);
      } else {
        dot(102, 74, 13, yellow);
        txt("4", 102, 74, ink, 10);
      }
      badge("TAP COLUMN TO MERGE", p > 0.5 && p < 0.65);
    }
    // 13: Invisible Maze
    else if (id === 13) {
      const vis = p < 0.4;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const wall = (r === 0 && c === 1) || (r === 1 && c === 2);
          box(58 + c * 32, 16 + r * 26, 28, 22, vis && wall ? red : "#3b3963", 3);
        }
      }
      dot(168, 79, 6, yellow);
      const step = p < 0.45 ? 0 : Math.floor((p - 0.45) * 7);
      const pos = [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 2],
        [2, 3],
      ][Math.min(4, step)];
      guy(72 + pos[1] * 32, 27 + pos[0] * 26, mint, 6);
      badge(vis ? "MEMORIZE RED WALLS" : "WALK TO GEM");
    }
    // 14: One Pixel Left
    else if (id === 14) {
      const sz = 76 - p * 34;
      const cx = 120 + Math.sin(p * 6) * 28;
      box(cx - sz / 2, 50 - sz / 2, sz, sz, "#474a73", 4);
      guy(cx, 50, mint, 6);
      badge("STAY ON SHRINKING PAD");
    }
    // 15: Clone Runner
    else if (id === 15) {
      const y = 14 + p * 54;
      box(44, y, 66, 20, blue, 4);
      txt("+3", 77, y + 10, ink, 11);
      box(130, y, 66, 20, violet, 4);
      txt("×3", 163, y + 10, ink, 11);
      const gx = p < 0.35 ? 77 : 163;
      guy(gx - 8, 82, mint, 4);
      guy(gx + 8, 82, mint, 4);
      badge("PICK BIGGER GATE", p > 0.3 && p < 0.45);
    }
    // 16: Floor Collapse
    else if (id === 16) {
      const visited = Math.floor(p * 5);
      for (let c = 0; c < 4; c++) {
        if (c >= visited) box(56 + c * 33, 36, 28, 28, "#56547a", 4);
      }
      guy(70 + Math.min(3, visited) * 33, 50, mint, 7);
      box(48, 78, 144 * (1 - p * 0.6), 5, yellow, 2);
      badge("VISIT EVERY TILE ONCE");
    }
    // 17: Magnet Mayhem
    else if (id === 17) {
      const gx = 206 - p * 165;
      dot(gx, 52, 11, red);
      txt("+", gx, 52, ink, 13);
      const plus = p < 0.35;
      dot(58, 52, 11, plus ? red : blue);
      txt(plus ? "+" : "−", 58, 52, ink, 13);
      badge("PAIR OPPOSITE SIGNS", p > 0.3 && p < 0.45);
    }
    // 18: Shadow Chase
    else if (id === 18) {
      const px = 42 + p * 145,
        py = 52 + Math.sin(p * 7) * 16;
      const sx = 42 + Math.max(0, p - 0.25) * 145,
        sy = 52 + Math.sin(Math.max(0, p - 0.25) * 7) * 16;
      dot(200, 52, 6, yellow);
      guy(sx, sy, violet, 7);
      guy(px, py, mint, 7);
      badge("OUTRUN YOUR SHADOW");
    }
    // 19: Dimension Switch
    else if (id === 19) {
      box(20, 16, 200, 34, "#216366", 5);
      box(20, 56, 200, 34, "#695192", 5);
      const wx = 195 - p * 165;
      box(wx, 20, 12, 26, red, 2);
      guy(58, p < 0.35 ? 33 : 73, mint, 7);
      badge("TAP TO SWITCH LANES", p > 0.3 && p < 0.45);
    }
    // 20: Rooftop Courier (3D)
    else if (id === 20) {
      box(26, 48, 64, 42, "#383a5c", 6);
      box(148, 42, 68, 48, "#383a5c", 6);
      line(88, 62, 148, 62, "#ffa65c", 5);
      dot(185, 62, 10, mint);
      const px = 48 + p * 135;
      const jump = p > 0.42 && p < 0.65 ? Math.sin(((p - 0.42) / 0.23) * Math.PI) * 20 : 0;
      box(px - 8, 56 - jump, 16, 12, yellow, 3);
      badge("STEER + JUMP TO BEACON", p > 0.42 && p < 0.65);
    }
    // 21: Tilt Labyrinth 3D
    else if (id === 21) {
      ctx.save();
      ctx.translate(120, 54);
      ctx.rotate(Math.sin(p * Math.PI * 2) * 0.14);
      box(-64, -36, 128, 72, "#f4e3be", 6);
      box(-18, -32, 8, 42, red, 2);
      dot(-38, 18, 7, ink);
      dot(42, -16, 9, mint);
      dot(-30 + p * 72, 2 - Math.sin(p * Math.PI) * 22, 7, yellow);
      ctx.restore();
      badge("DRAG / ARROWS TO TILT");
    }
    // 22: Skyhopper 3D
    else if (id === 22) {
      box(34, 70, 48, 14, mint, 4);
      box(98, 54, 48, 14, yellow, 4);
      box(164, 34, 48, 14, blue, 4);
      const px = 56 + p * 130;
      const py = 58 - Math.sin(p * Math.PI) * 34 - p * 22;
      box(px - 7, py, 14, 14, yellow, 3);
      badge("STEER ← → & DOUBLE JUMP", p > 0.35 && p < 0.6);
    }
    // 23: Bridgeworks
    else if (id === 23) {
      box(16, 62, 34, 30, "#424a6e", 3);
      box(190, 62, 34, 30, "#424a6e", 3);
      line(50, 62, 120, 62, yellow, 4);
      line(120, 62, 190, 62, yellow, 4);
      line(50, 62, 85, 36, blue, 2.5);
      line(85, 36, 120, 62, blue, 2.5);
      line(120, 62, 155, 36, blue, 2.5);
      line(155, 36, 190, 62, blue, 2.5);
      line(85, 36, 155, 36, blue, 2.5);
      const tx = p > 0.45 ? 36 + ((p - 0.45) / 0.55) * 165 : 36;
      box(tx - 10, 48, 20, 11, yellow, 3);
      badge("BUILD TRUSS → TEST!", p > 0.42 && p < 0.56);
    }
    // 24: Cannon Trajectory
    else if (id === 24) {
      line(34, 78, 52, 62, white, 5);
      dot(34, 82, 8, blue);
      for (let s = 1; s <= 5; s++) dot(52 + s * 22, 62 - s * 10 + s * s * 2.8, 2, "#ffda5788");
      box(174, 56, 14, 30, "#d99b52", 2);
      box(198, 56, 14, 30, "#d99b52", 2);
      dot(193, 46, 6, yellow);
      if (p > 0.45) {
        const k = (p - 0.45) / 0.55;
        dot(52 + k * 140, 62 - Math.sin(k * Math.PI) * 34, 5, yellow);
      }
      badge("DRAG TO AIM & FIRE", p > 0.4 && p < 0.55);
    }
    // 25: Alibi Matrix
    else if (id === 25) {
      box(34, 14, 172, 16, "#2d2a4e", 4);
      txt("CLUE: Mira wasn't in Vault", 120, 22, yellow, 8.5);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const mark = r === 0 && c === 0 ? "✗" : r === 0 && c === 1 && p > 0.5 ? "✓" : "·";
          box(58 + c * 42, 38 + r * 26, 36, 22, mark === "✓" ? mint : "#2f2c52", 4);
          txt(mark, 76 + c * 42, 49 + r * 26, mark === "✓" ? ink : mark === "✗" ? red : white, 12);
        }
      }
      badge("MARK CLUES → ACCUSE", p > 0.48 && p < 0.65);
    }
    // 26: Pulse Sequencer
    else if (id === 26) {
      const cols = [red, yellow, mint, blue];
      const keys = ["D", "F", "J", "K"];
      for (let l = 0; l < 4; l++) {
        const lx = 34 + l * 46;
        box(lx, 14, 34, 78, "#262448", 5);
        const lit = l === 1 && p > 0.62 && p < 0.8;
        box(lx + 3, 72, 28, 16, lit ? yellow : "#3a3866", 4);
        txt(keys[l], lx + 17, 80, lit ? ink : white, 10);
      }
      box(84, 18 + p * 60, 26, 12, yellow, 3);
      badge("TAP LANES ON THE BEAT", p > 0.62 && p < 0.8);
    }
    // 27: Chord Weaver
    else if (id === 27) {
      const activeBeat = Math.floor(p * 4);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const on = (r === 0 && (c === 0 || c === 2)) || (r === 1 && c === 1);
          box(46 + c * 38, 22 + r * 32, 32, 26, on && c <= activeBeat ? (r === 0 ? yellow : mint) : "#2c2952", 5);
        }
      }
      badge("COPY MELODY → CHECK");
    }
    // 28: Sketchwright
    else if (id === 28) {
      box(34, 16, 20, 12, mint, 3);
      box(178, 72, 32, 16, yellow, 4);
      txt("GOAL", 194, 80, ink, 8);
      line(42, 54, 108, 74, blue, 4);
      line(108, 74, 182, 76, blue, 4);
      if (p < 0.38) hand(42 + (p / 0.38) * 130, 54 + (p / 0.38) * 22, true);
      else {
        const k = (p - 0.38) / 0.62;
        dot(44 + k * 145, 32 + Math.min(40, k * 65), 6, white);
      }
      badge("DRAW RAMP → DROP!", p > 0.35 && p < 0.48);
    }
    // 29: Pixel Forge
    else if (id === 29) {
      line(135, 16, 135, 86, "#ffffff44", 1.5);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const painted = (c === 1 || (p > 0.4 && c === 2)) && r <= 1;
          box(80 + c * 28, 16 + r * 23, 24, 20, painted ? yellow : "#2d2a52", 3);
        }
      }
      if (p > 0.35 && p < 0.58) hand(122, 28, true);
      badge("PAINT & MIRROR TARGET");
    }
    // 30: Terra Balance
    else if (id === 30) {
      const cols = [blue, mint, mint, "#8f7960"];
      for (let c = 0; c < 4; c++) {
        box(34 + c * 44, 26, 38, 42, cols[c], 6);
      }
      txt("Pond", 53, 47, ink, 9);
      txt("Flora", 97, 47, ink, 9);
      txt("Rab", 141, 47, ink, 9);
      box(168, 42, 22, 14, red, 3);
      txt("Fox", 179, 49, white, 8.5);
      badge("BALANCE ECOSYSTEM");
    }
    // 31: Gridiron Tactics
    else if (id === 31) {
      box(48, 30, 38, 38, blue, 6);
      box(92, 30, 38, 38, p > 0.45 ? blue : "#2c2e50", 6);
      box(136, 30, 38, 38, p > 0.78 ? blue : red, 6);
      txt("★", 67, 49, yellow, 13);
      txt("★", 155, 49, yellow, 13);
      badge("RELAY · FORTIFY · PULSE");
    }
    // 32: Lantern Hollow
    else if (id === 32) {
      box(40, 14, 160, 76, "#242342", 6);
      dot(68 + p * 95, 52, 24, "#ffda5725");
      guy(68 + p * 95, 52, yellow, 7);
      box(106, 40, 16, 20, blue, 3);
      txt("?", 114, 50, ink, 10);
      dot(176, 52, 9, violet);
      badge("EXPLORE · COLLECT CLUES");
    }
    // 33: Signal Relay
    else if (id === 33) {
      dot(56, 50, 10, mint);
      dot(184, 50, 10, mint);
      const connected = p > 0.48;
      box(102, 32, 36, 36, "#2f335c", 6);
      if (connected) {
        line(66, 50, 174, 50, mint, 6);
      } else {
        line(66, 50, 102, 50, mint, 6);
        line(120, 34, 120, 66, "#696e9c", 6);
        hand(120, 50, p > 0.35 && p < 0.48);
      }
      badge("TAP TILES TO CONNECT", p > 0.42 && p < 0.56);
    }
    // 58: Hill Driver
    else if (id === 58) {
      box(0, 0, W, 94, "#8ad6f8", 4);
      line(0, 76, 80, 68, "#3e8b47", 10);
      line(80, 68, 160, 82, "#3e8b47", 10);
      line(160, 82, 240, 62, "#3e8b47", 10);
      const cx = 42 + p * 140;
      const cy = 58 + Math.sin(p * 4) * 5;
      box(cx - 18, cy - 8, 36, 12, red, 4);
      dot(cx - 10, cy + 5, 5, ink);
      dot(cx + 10, cy + 5, 5, ink);
      dot(195, 58, 6, yellow);
      badge("GAS / BRAKE · GRAB FUEL", p > 0.25);
    }
    // 59: Jungle Dash
    else if (id === 59) {
      box(64, 10, 112, 84, "#c89f68", 4);
      line(101, 10, 101, 94, "#fff5d655", 1.5);
      line(139, 10, 139, 94, "#fff5d655", 1.5);
      const laneX = p < 0.4 ? 120 : 158;
      box(106, 20 + p * 54, 28, 14, "#5c4d42", 3);
      dot(laneX, 74, 8, blue);
      badge("LANES · JUMP · SLIDE", p > 0.35 && p < 0.55);
    }
    // 60: City Driver
    else if (id === 60) {
      box(58, 10, 124, 84, "#4b5563", 4);
      line(99, 10, 99, 94, "#ffffff88", 1.5);
      line(141, 10, 141, 94, "#ffffff88", 1.5);
      box(72, 18 + p * 52, 16, 24, blue, 4);
      const carX = p < 0.4 ? 72 : 112;
      box(carX, 62, 16, 24, red, 4);
      badge("STEER LANES · AVOID TRAFFIC", p > 0.35);
    }
    // 61: Snake
    else if (id === 61) {
      box(48, 12, 144, 80, "#1f2544", 6);
      const sx = 66 + p * 95;
      box(sx - 24, 46, 32, 10, mint, 4);
      dot(172, 51, 5, red);
      badge("ARROWS / SWIPE TO EAT");
    }
    // 62: Flappy Dash
    else if (id === 62) {
      box(0, 0, W, 94, "#7dd3fc", 4);
      box(156, 0, 22, 34, "#22c55e", 2);
      box(156, 62, 22, 32, "#22c55e", 2);
      const by = 48 - Math.sin(p * Math.PI * 3) * 14;
      dot(84, by, 9, yellow);
      badge("TAP / SPACE TO FLAP", p > 0.2 && p < 0.4);
    }
    // 63: Brick Breaker
    else if (id === 63) {
      box(52, 18, 36, 10, red, 3);
      box(94, 18, 36, 10, yellow, 3);
      box(136, 18, 36, 10, blue, 3);
      const px = 86 + Math.sin(p * Math.PI * 2) * 34;
      box(px, 80, 44, 8, white, 4);
      dot(110 + Math.sin(p * 6) * 25, 52 - Math.abs(Math.sin(p * Math.PI * 2)) * 20, 5, yellow);
      badge("MOVE PADDLE · BREAK BRICKS");
    }
    // 64: 2048
    else if (id === 64) {
      box(76, 12, 88, 82, "#bbada0", 6);
      box(84, 20, 32, 30, "#eee4da", 4);
      txt("4", 100, 35, "#776e65", 11);
      box(124, 20, 32, 30, "#f2b179", 4);
      txt("8", 140, 35, white, 11);
      box(124, 56, 32, 30, yellow, 4);
      txt("16", 140, 71, ink, 10);
      badge("SLIDE & MERGE NUMBERS");
    }
    // 34: Tidepool Forge
    else {
      ctx.beginPath();
      ctx.moveTo(120, 22);
      ctx.lineTo(188, 54);
      ctx.lineTo(120, 86);
      ctx.lineTo(52, 54);
      ctx.closePath();
      ctx.fillStyle = "#323b61";
      ctx.fill();
      line(120, 54, p < 0.5 ? 174 : 66, 54, yellow, 4);
      dot(120, 54, 9, yellow);
      dot(174, 54, 10, red);
      dot(66, 54, 10, blue);
      badge("TURN DIVERTER TO BREW");
    }
  }

  if (reducedMotion) {
    renderFrame(0);
    return;
  }

  const t0 = performance.now();
  function tick(now) {
    renderFrame((now - t0) / 1000);
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);
}
