/* Physics & Creative Contraption Games: Bridgeworks (23), Cannon Trajectory (24), Sketchwright (28) */

/* ==========================================================================
   ID 23: BRIDGEWORKS (Structural Truss Bridge Builder + Live Stress Physics)
   ========================================================================== */
function buildBridgeworks(api) {
  const { ctx, cl, dist, label, box, dot, line, ink, white, yellow, red, mint, blue, violet } = api;

  const levels = [
    { name: "Canyon Creek", leftX: 45, rightX: 315, y: 215, budget: 180, mass: 1.0, pillar: null },
    { name: "Wide Gorge", leftX: 45, rightX: 315, y: 215, budget: 210, mass: 1.25, pillar: [180, 290] },
    { name: "Iron Chasm", leftX: 45, rightX: 315, y: 215, budget: 240, mass: 1.5, pillar: null },
    { name: "Heavy Freight", leftX: 45, rightX: 315, y: 215, budget: 270, mass: 1.85, pillar: [180, 300] },
  ];

  let lvlIdx = 0;
  let nodes = []; // { x, y, ox, oy, fixed, sx, sy }
  let beams = []; // { a, b, type: 'road'|'strut', rest, broken, stress }
  let tool = "road"; // 'road' | 'strut' | 'erase'
  let simState = "build"; // 'build' | 'test' | 'fail'
  let selectedNode = null;
  let hoverNode = null;
  let attempts = 3;
  let truck = { x: 24, y: 200, vx: 0, vy: 0 };
  let budget = 180;
  let spent = 0;

  const COST = { road: 22, strut: 12 };

  function initLevel(keepDesign = false) {
    const L = levels[lvlIdx % levels.length];
    budget = L.budget;
    simState = "build";
    selectedNode = null;
    truck = { x: 24, y: L.y - 16, vx: 0, vy: 0 };

    if (!keepDesign) {
      nodes = [];
      beams = [];
      spent = 0;
      attempts = 3;
      // Snap grid nodes (7 cols x 4 rows across canyon)
      const cols = [45, 90, 135, 180, 225, 270, 315];
      const rows = [125, 170, 215, 260];
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < cols.length; c++) {
          const x = cols[c],
            y = rows[r];
          const fixed =
            (c === 0 && (y === L.y || y === L.y + 45)) ||
            (c === 6 && (y === L.y || y === L.y + 45)) ||
            (L.pillar && x === L.pillar[0] && y === 260);
          nodes.push({ x, y, ox: x, oy: y, sx: x, sy: y, fixed });
        }
      }
      // Pre-place edge road anchors to guide player
      const nIdx = (c, r) => r * 7 + c;
      addBeam(nIdx(0, 2), nIdx(1, 2), "road", true);
      addBeam(nIdx(5, 2), nIdx(6, 2), "road", true);
      addBeam(nIdx(0, 3), nIdx(1, 2), "strut", true);
      addBeam(nIdx(6, 3), nIdx(5, 2), "strut", true);
    } else {
      for (const n of nodes) {
        n.x = n.ox;
        n.y = n.oy;
        n.sx = n.ox;
        n.sy = n.oy;
      }
      for (const b of beams) {
        b.broken = false;
        b.stress = 0;
      }
    }
    syncButtons();
  }

  function addBeam(a, b, type, free = false) {
    if (a === b) return false;
    const exist = beams.find((bm) => (bm.a === a && bm.b === b) || (bm.a === b && bm.b === a));
    if (exist) return false;
    const na = nodes[a],
      nb = nodes[b];
    const rest = dist(na.ox, na.oy, nb.ox, nb.oy);
    if (rest > 75) return false; // max beam span (allows orthogonal & diagonal 1-cell)
    const cost = free ? 0 : COST[type];
    if (spent + cost > budget) {
      api.beep(180);
      return false;
    }
    spent += cost;
    beams.push({ a, b, type, rest, cost, broken: false, stress: 0 });
    api.beep(type === "road" ? 520 : 620);
    return true;
  }

  function removeBeamNear(x, y) {
    for (let j = beams.length - 1; j >= 0; j--) {
      const bm = beams[j];
      if (bm.cost === 0) continue; // keep starter anchors
      const na = nodes[bm.a],
        nb = nodes[bm.b];
      const vx = nb.ox - na.ox,
        vy = nb.oy - na.oy;
      const t = cl(((x - na.ox) * vx + (y - na.oy) * vy) / (vx * vx + vy * vy || 1), 0, 1);
      const px = na.ox + vx * t,
        py = na.oy + vy * t;
      if (dist(x, y, px, py) < 13) {
        spent -= bm.cost;
        beams.splice(j, 1);
        api.beep(300);
        return true;
      }
    }
    return false;
  }

  function nearestNode(x, y, maxD = 20) {
    let best = -1,
      bd = maxD;
    nodes.forEach((n, idx) => {
      const d = dist(x, y, n.ox, n.oy);
      if (d < bd) {
        bd = d;
        best = idx;
      }
    });
    return best;
  }

  function toggleSim() {
    if (simState === "build") {
      simState = "test";
      selectedNode = null;
      for (const n of nodes) {
        n.x = n.ox;
        n.y = n.oy;
        n.sx = n.ox;
        n.sy = n.oy;
      }
      for (const b of beams) {
        b.broken = false;
        b.stress = 0;
      }
      const L = levels[lvlIdx % levels.length];
      truck = { x: 24, y: L.y - 16, vx: 58, vy: 0 };
      api.beep(660);
      syncButtons();
    } else {
      initLevel(true);
    }
  }

  function undoBeam() {
    if (simState !== "build") return;
    for (let j = beams.length - 1; j >= 0; j--) {
      if (beams[j].cost > 0) {
        spent -= beams[j].cost;
        beams.splice(j, 1);
        api.beep(310);
        return;
      }
    }
  }

  function syncButtons() {
    api.setButtons([
      { label: "Road ($22)", active: tool === "road", disabled: simState !== "build", onPress: () => { tool = "road"; syncButtons(); } },
      { label: "Strut ($12)", active: tool === "strut", disabled: simState !== "build", onPress: () => { tool = "strut"; syncButtons(); } },
      { label: "Erase", active: tool === "erase", disabled: simState !== "build", onPress: () => { tool = "erase"; syncButtons(); } },
      { label: "Undo", disabled: simState !== "build", onPress: undoBeam },
      { label: simState === "build" ? "Test!" : "Edit", key: "Space", color: "#ffda57", onPress: toggleSim },
    ]);
  }

  initLevel(false);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return toggleSim();
      if (k !== "Touch") return;
      if (simState === "fail") return initLevel(true);
      if (simState !== "build") return;
      if (tool === "erase") {
        removeBeamNear(x, y);
        return;
      }
      const ni = nearestNode(x, y, 22);
      if (ni >= 0) {
        if (selectedNode === null) {
          selectedNode = ni;
          api.beep(420);
        } else if (selectedNode === ni) {
          selectedNode = null;
        } else {
          if (addBeam(selectedNode, ni, tool)) selectedNode = ni;
          else selectedNode = ni;
        }
      } else {
        selectedNode = null;
      }
    },
    drag(x, y) {
      if (simState !== "build") return;
      if (tool === "erase") {
        removeBeamNear(x, y);
        return;
      }
      const ni = nearestNode(x, y, 19);
      hoverNode = ni >= 0 ? ni : null;
      if (selectedNode !== null && ni >= 0 && ni !== selectedNode) {
        if (addBeam(selectedNode, ni, tool)) selectedNode = ni;
      }
    },
    release() {
      hoverNode = null;
    },
    update(dt) {
      const L = levels[lvlIdx % levels.length];

      // Blueprint grid
      box(0, 0, 360, 360, "#1d2745", 0);
      for (let g = 45; g < 360; g += 45) {
        line(g, 0, g, 360, "#ffffff0e", 1);
        line(0, g, 360, g, "#ffffff0e", 1);
      }

      // Water below canyon
      box(0, 326, 360, 34, "#295d8a", 0);
      // Cliffs
      box(0, L.y, 46, 145, "#424a6e", 0);
      box(0, L.y, 46, 10, mint, 0);
      box(314, L.y, 46, 145, "#424a6e", 0);
      box(314, L.y, 46, 10, mint, 0);
      if (L.pillar) {
        box(L.pillar[0] - 10, 260, 20, 100, "#515a82", 3);
      }
      // Flag at right cliff
      line(342, L.y, 342, L.y - 34, white, 2.5);
      box(342, L.y - 34, 15, 11, yellow, 2);

      // Physics simulation during 'test'
      if (simState === "test") {
        const sub = 8;
        const sdt = dt / sub;
        for (let s = 0; s < sub; s++) {
          // Node Verlet integration
          for (const n of nodes) {
            if (n.fixed) continue;
            // Only simulate nodes attached to at least one unbroken beam
            const connected = beams.some((b) => !b.broken && (nodes[b.a] === n || nodes[b.b] === n));
            if (!connected) continue;
            const vx = (n.x - n.sx) * 0.985;
            const vy = (n.y - n.sy) * 0.985;
            n.sx = n.x;
            n.sy = n.y;
            n.x += vx;
            n.y += vy + 180 * sdt * sdt;
          }

          // Truck load onto road deck under wheels
          let supported = false;
          let groundY = 999;
          if (truck.x <= 46 || truck.x >= 314) {
            groundY = L.y;
            supported = true;
          } else {
            for (const bm of beams) {
              if (bm.broken || bm.type !== "road") continue;
              const na = nodes[bm.a],
                nb = nodes[bm.b];
              const minX = Math.min(na.x, nb.x) - 4,
                maxX = Math.max(na.x, nb.x) + 4;
              if (truck.x >= minX && truck.x <= maxX && Math.abs(nb.x - na.x) > 4) {
                const ratio = cl((truck.x - na.x) / (nb.x - na.x), 0, 1);
                const roadY = na.y + (nb.y - na.y) * ratio;
                if (truck.y + 15 >= roadY - 7 && truck.y + 15 <= roadY + 18) {
                  if (roadY < groundY) {
                    groundY = roadY;
                    supported = true;
                  }
                  const load = L.mass * 280 * sdt * sdt;
                  if (!na.fixed) na.y += load * (1 - ratio);
                  if (!nb.fixed) nb.y += load * ratio;
                }
              }
            }
          }

          if (supported) {
            truck.y = groundY - 15;
            truck.vy = 0;
            truck.x += 58 * sdt;
          } else {
            truck.vy += 380 * sdt;
            truck.y += truck.vy * sdt;
            truck.x += 42 * sdt;
          }

          // Beam constraints + strain fracture
          for (let iter = 0; iter < 4; iter++) {
            for (const bm of beams) {
              if (bm.broken) continue;
              const na = nodes[bm.a],
                nb = nodes[bm.b];
              const dx = nb.x - na.x,
                dy = nb.y - na.y;
              const d = Math.hypot(dx, dy) || 0.001;
              const diff = (d - bm.rest) / d;
              bm.stress = Math.abs(d - bm.rest) / bm.rest;
              const limit = bm.type === "road" ? 0.17 : 0.145;
              if (bm.stress > limit) {
                bm.broken = true;
                api.beep(150);
                continue;
              }
              const stiff = bm.type === "road" ? 0.85 : 0.72;
              if (na.fixed && !nb.fixed) {
                nb.x -= dx * diff * stiff;
                nb.y -= dy * diff * stiff;
              } else if (nb.fixed && !na.fixed) {
                na.x += dx * diff * stiff;
                na.y += dy * diff * stiff;
              } else if (!na.fixed && !nb.fixed) {
                na.x += dx * diff * 0.5 * stiff;
                na.y += dy * diff * 0.5 * stiff;
                nb.x -= dx * diff * 0.5 * stiff;
                nb.y -= dy * diff * 0.5 * stiff;
              }
            }
          }
        }

        if (truck.x >= 334 && truck.y <= L.y + 8) {
          const leftBudget = Math.max(0, budget - spent);
          api.add(100 + leftBudget, 330, L.y - 20);
          lvlIdx++;
          initLevel(false);
          return;
        }
        if (truck.y > 322) {
          attempts--;
          api.beep(140);
          if (attempts <= 0) return api.end("Bridge collapsed!");
          simState = "fail";
          syncButtons();
        }
      }

      // Draw struts first, then road beams
      for (const bm of beams) {
        if (bm.broken) continue;
        const na = nodes[bm.a],
          nb = nodes[bm.b];
        const stressCol =
          simState === "build"
            ? bm.type === "road"
              ? yellow
              : blue
            : bm.stress > 0.09
              ? red
              : bm.stress > 0.045
                ? yellow
                : mint;
        line(na.x, na.y, nb.x, nb.y, stressCol, bm.type === "road" ? 7 : 3.5);
      }

      // Draw snap nodes
      nodes.forEach((n, idx) => {
        if (simState !== "build" && !n.fixed && !beams.some((b) => !b.broken && (b.a === idx || b.b === idx))) return;
        const sel = idx === selectedNode || idx === hoverNode;
        dot(n.x, n.y, n.fixed ? 5.5 : sel ? 6 : 3.5, n.fixed ? red : sel ? yellow : "#ffffff88");
      });

      // Draw truck
      box(truck.x - 14, truck.y - 8, 28, 16, yellow, 4);
      box(truck.x + 2, truck.y - 14, 12, 8, white, 2);
      dot(truck.x - 8, truck.y + 9, 5, ink);
      dot(truck.x + 8, truck.y + 9, 5, ink);

      // HUD
      box(8, 8, 344, 26, "#14182ed8", 7);
      label(
        L.name + "  ·  $" + (budget - spent) + " left  ·  Tries " + attempts,
        180,
        21,
        white,
        12,
      );

      if (simState === "fail") {
        box(70, 145, 220, 62, "#151429ee", 10);
        label("Truck fell! Tries left: " + attempts, 180, 168, red, 14);
        label("Tap canvas or Edit to reinforce", 180, 190, white, 12);
      }
    },
  });

  return "Connect anchor nodes with Road ($) and Strut ($) beams to carry the truck across. Tap two nodes or drag to build, then press Test!";
}

/* ==========================================================================
   ID 24: CANNON TRAJECTORY (Slingshot Artillery & Stacked Tower Demolition)
   ========================================================================== */
function buildCannonTrajectory(api) {
  const { cl, rand, dist, label, box, dot, line, jewel, ink, white, yellow, red, mint, blue, violet } = api;

  let stage = 1;
  let aim = -0.62; // radians
  let power = 350;
  let wind = 0;
  let shots = 5;
  let blocks = []; // { x, y, w, h, vx, vy, kind: 'wood'|'stone'|'tnt'|'core', alive }
  let ball = null; // { x, y, vx, vy, active, timer }
  let dragging = false;
  let dragPt = null;

  function buildFortress(n) {
    blocks = [];
    ball = null;
    shots = Math.max(3, 6 - Math.floor(n / 3));
    wind = n === 1 ? 0 : Math.round((rand(2) - 1) * Math.min(85, 25 + n * 12));

    const baseX = 215 + (n % 2) * 18;
    const floorY = 312;
    const cols = n >= 3 ? 3 : 2;

    for (let c = 0; c < cols; c++) {
      const cx = baseX + c * 42;
      blocks.push({ x: cx, y: floorY - 36, w: 16, h: 36, vx: 0, vy: 0, kind: c === 1 && n > 1 ? "stone" : "wood", alive: true });
      blocks.push({ x: cx + 22, y: floorY - 36, w: 16, h: 36, vx: 0, vy: 0, kind: "wood", alive: true });
      // Crossbeam
      blocks.push({ x: cx - 2, y: floorY - 48, w: 42, h: 12, vx: 0, vy: 0, kind: "wood", alive: true });
      // Target core on shelf
      blocks.push({ x: cx + 11, y: floorY - 68, w: 18, h: 18, vx: 0, vy: 0, kind: "core", alive: true });
      // Upper pillar or TNT
      if ((c + n) % 2 === 0) {
        blocks.push({ x: cx + 10, y: floorY - 22, w: 20, h: 20, vx: 0, vy: 0, kind: "tnt", alive: true });
      }
    }
  }

  function fire() {
    if (ball?.active || shots <= 0) return;
    shots--;
    ball = {
      x: 54 + Math.cos(aim) * 24,
      y: 292 + Math.sin(aim) * 24,
      vx: Math.cos(aim) * power,
      vy: Math.sin(aim) * power,
      active: true,
      timer: 5.5,
    };
    api.beep(260);
  }

  function explode(ex, ey) {
    api.beep(120);
    for (const b of blocks) {
      if (!b.alive) continue;
      const cx = b.x + b.w / 2,
        cy = b.y + b.h / 2;
      const d = dist(ex, ey, cx, cy);
      if (d < 62) {
        const force = (1 - d / 62) * 260;
        const ang = Math.atan2(cy - ey, cx - ex);
        b.vx += Math.cos(ang) * force;
        b.vy += Math.sin(ang) * force - 60;
        if (b.kind === "core" || b.kind === "wood") {
          b.alive = false;
          if (b.kind === "core") api.add(35, cx, cy);
        }
      }
    }
  }

  buildFortress(1);

  api.setButtons([
    { label: "Aim ↑", key: "Up", onPress: () => { aim = cl(aim - 0.08, -1.35, -0.15); } },
    { label: "Aim ↓", key: "Down", onPress: () => { aim = cl(aim + 0.08, -1.35, -0.15); } },
    { label: "Pow −", key: "Left", onPress: () => { power = cl(power - 25, 180, 480); } },
    { label: "Pow +", key: "Right", onPress: () => { power = cl(power + 25, 180, 480); } },
    { label: "Fire!", key: "Space", color: "#ffda57", onPress: fire },
  ]);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return fire();
      if (k === "Up") aim = cl(aim - 0.08, -1.35, -0.15);
      else if (k === "Down") aim = cl(aim + 0.08, -1.35, -0.15);
      else if (k === "Left") power = cl(power - 25, 180, 480);
      else if (k === "Right") power = cl(power + 25, 180, 480);
      else if (k === "Touch" && !ball?.active) {
        dragging = true;
        dragPt = [x, y];
      }
    },
    drag(x, y) {
      if (!dragging || ball?.active) return;
      // Slingshot pull back from cannon (54, 292) OR aim directly if pulling forward
      const dx = 54 - x,
        dy = 292 - y;
      if (x < 120) {
        aim = cl(Math.atan2(dy, Math.max(12, dx)), -1.35, -0.12);
        power = cl(Math.hypot(dx, dy) * 5.2, 180, 480);
      } else {
        aim = cl(Math.atan2(y - 292, Math.max(15, x - 54)), -1.35, -0.12);
        power = cl(Math.hypot(x - 54, y - 292) * 1.8, 180, 480);
      }
      dragPt = [x, y];
    },
    release() {
      if (dragging) {
        dragging = false;
        dragPt = null;
        fire();
      }
    },
    update(dt) {
      // Ground
      box(0, 312, 360, 48, "#3e5e4f", 0);
      box(0, 312, 360, 6, mint, 0);

      // Wind HUD
      box(10, 10, 340, 26, "#161529d8", 7);
      const windTxt = wind === 0 ? "Calm" : (wind > 0 ? "Wind → " : "Wind ← ") + Math.abs(wind);
      label("Stage " + stage + "  ·  Shots " + shots + "  ·  " + windTxt, 180, 23, white, 12);

      // Cannon + trajectory preview
      if (!ball?.active && shots > 0) {
        for (let step = 1; step <= 8; step++) {
          const tt = step * 0.075;
          const px = 54 + Math.cos(aim) * power * tt + 0.5 * wind * tt * tt;
          const py = 292 + Math.sin(aim) * power * tt + 0.5 * 340 * tt * tt;
          dot(px, py, 2.5, "#ffda5799");
        }
      }
      line(54, 292, 54 + Math.cos(aim) * 26, 292 + Math.sin(aim) * 26, white, 9);
      dot(54, 298, 12, blue);
      dot(54, 298, 5, ink);

      // Update cannonball
      if (ball?.active) {
        ball.timer -= dt;
        ball.vx += wind * dt;
        ball.vy += 340 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.y > 304) {
          ball.y = 304;
          ball.vy *= -0.52;
          ball.vx *= 0.78;
          if (Math.abs(ball.vy) < 25) ball.vy = 0;
        }
        if (ball.x > 352) {
          ball.x = 352;
          ball.vx *= -0.6;
        }

        // Collide with blocks
        for (const b of blocks) {
          if (!b.alive) continue;
          const cx = cl(ball.x, b.x, b.x + b.w),
            cy = cl(ball.y, b.y, b.y + b.h);
          const d = dist(ball.x, ball.y, cx, cy);
          if (d < 8) {
            if (b.kind === "core") {
              b.alive = false;
              api.add(40, b.x + 9, b.y + 9);
            } else if (b.kind === "tnt") {
              b.alive = false;
              explode(b.x + 10, b.y + 10);
            } else {
              b.vx += ball.vx * (b.kind === "stone" ? 0.35 : 0.65);
              b.vy += ball.vy * 0.35 - 30;
              ball.vx *= 0.58;
              ball.vy *= -0.45;
              api.beep(320);
            }
          }
        }

        dot(ball.x, ball.y, 7, yellow);
        dot(ball.x - 2, ball.y - 2, 2, white);

        if (ball.timer <= 0 || ball.x < -10 || (Math.abs(ball.vx) < 12 && Math.abs(ball.vy) < 12 && ball.y > 300)) {
          ball.active = false;
        }
      }

      // Simple block gravity & domino impulse
      for (let j = 0; j < blocks.length; j++) {
        const b = blocks[j];
        if (!b.alive) continue;
        b.vy += 360 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.pow(0.25, dt);

        if (b.y + b.h > 312) {
          b.y = 312 - b.h;
          if (b.kind === "core" && b.vy > 135) {
            b.alive = false;
            api.add(40, b.x + 9, b.y + 9);
          }
          b.vy = 0;
        }

        // Stack support against blocks below
        for (let k = 0; k < blocks.length; k++) {
          if (j === k) continue;
          const o = blocks[k];
          if (!o.alive) continue;
          if (b.x + b.w > o.x + 2 && b.x < o.x + o.w - 2 && b.y + b.h >= o.y && b.y + b.h <= o.y + 12 && b.vy >= 0) {
            b.y = o.y - b.h;
            b.vy = 0;
          } else if (
            Math.abs(b.vx) > 35 &&
            b.x + b.w > o.x &&
            b.x < o.x + o.w &&
            b.y + b.h > o.y + 2 &&
            b.y < o.y + o.h - 2
          ) {
            o.vx += b.vx * 0.55;
            b.vx *= 0.4;
            if (o.kind === "core" && Math.abs(o.vx) > 40) {
              o.alive = false;
              api.add(40, o.x + 9, o.y + 9);
            }
            if (o.kind === "tnt") {
              o.alive = false;
              explode(o.x + 10, o.y + 10);
            }
          }
        }

        if (b.x > 365 || b.y > 360) {
          b.alive = false;
          if (b.kind === "core") api.add(40, 340, 290);
        }

        if (b.kind === "core") jewel(b.x + b.w / 2, b.y + b.h / 2);
        else if (b.kind === "tnt") {
          box(b.x, b.y, b.w, b.h, red, 3);
          label("!", b.x + b.w / 2, b.y + b.h / 2, white, 13);
        } else {
          box(b.x, b.y, b.w, b.h, b.kind === "stone" ? "#8b93b8" : "#d99b52", 2);
        }
      }

      // Check stage clear or fail
      const remainingCores = blocks.filter((b) => b.alive && b.kind === "core").length;
      if (remainingCores === 0) {
        api.add(50 + shots * 25, 220, 180);
        stage++;
        buildFortress(stage);
      } else if (shots === 0 && !ball?.active) {
        api.end("Out of cannonballs!");
      }
    },
  });

  return "Drag back from the cannon (or use Aim/Pow buttons) and Fire to smash all gold gems within the shot limit. Account for wind!";
}

/* ==========================================================================
   ID 28: SKETCHWRIGHT (Draw Solid Physics Ramps & Contraptions)
   ========================================================================== */
function buildSketchwright(api) {
  const { cl, dist, label, box, dot, line, jewel, ink, white, yellow, red, mint, blue, violet } = api;

  const chambers = [
    { emit: [56, 56], goal: [302, 294], hazards: [[180, 200, 22]], gems: [[180, 120]], ink: 380 },
    { emit: [56, 52], goal: [56, 296], hazards: [[165, 165, 24], [250, 230, 20]], gems: [[280, 130]], ink: 430 },
    { emit: [300, 54], goal: [60, 296], hazards: [[180, 140, 22], [180, 260, 22]], gems: [[110, 190], [250, 200]], ink: 460 },
  ];

  let lvl = 0;
  let strokes = []; // array of point arrays [[x,y], ...]
  let currentStroke = null;
  let tool = "draw"; // 'draw' | 'erase'
  let sim = false;
  let tries = 3;
  let inkLeft = 380;
  let marble = { x: 56, y: 56, vx: 0, vy: 0 };
  let gems = [];

  function loadChamber(resetInk = true) {
    const c = chambers[lvl % chambers.length];
    sim = false;
    marble = { x: c.emit[0], y: c.emit[1], vx: 0, vy: 0 };
    gems = c.gems.map(([gx, gy]) => ({ x: gx, y: gy, taken: false }));
    if (resetInk) {
      strokes = [];
      inkLeft = c.ink;
      tries = 3;
    }
    syncButtons();
  }

  function strokeLength(pts) {
    let s = 0;
    for (let j = 1; j < pts.length; j++) s += dist(...pts[j - 1], ...pts[j]);
    return s;
  }

  function recalcInk() {
    const c = chambers[lvl % chambers.length];
    let used = 0;
    for (const st of strokes) used += strokeLength(st);
    inkLeft = Math.max(0, c.ink - Math.round(used));
  }

  function toggleDrop() {
    const c = chambers[lvl % chambers.length];
    if (!sim) {
      sim = true;
      marble = { x: c.emit[0], y: c.emit[1], vx: 12, vy: 0 };
      gems.forEach((g) => (g.taken = false));
      api.beep(540);
    } else {
      loadChamber(false);
    }
    syncButtons();
  }

  function undo() {
    if (sim || !strokes.length) return;
    strokes.pop();
    recalcInk();
    api.beep(320);
  }

  function syncButtons() {
    api.setButtons([
      { label: "Draw", active: tool === "draw", disabled: sim, onPress: () => { tool = "draw"; syncButtons(); } },
      { label: "Erase", active: tool === "erase", disabled: sim, onPress: () => { tool = "erase"; syncButtons(); } },
      { label: "Undo", disabled: sim, onPress: undo },
      { label: sim ? "Edit" : "Drop!", key: "Space", color: "#ffda57", onPress: toggleDrop },
    ]);
  }

  loadChamber(true);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") return toggleDrop();
      if (k !== "Touch" || sim) return;
      if (tool === "erase") {
        strokes = strokes.filter((st) => !st.some(([px, py]) => dist(px, py, x, y) < 15));
        recalcInk();
        return;
      }
      if (inkLeft <= 4) return;
      currentStroke = [[x, y]];
      strokes.push(currentStroke);
    },
    drag(x, y) {
      if (sim) return;
      if (tool === "erase") {
        strokes = strokes.filter((st) => !st.some(([px, py]) => dist(px, py, x, y) < 15));
        recalcInk();
        return;
      }
      if (!currentStroke) return;
      const last = currentStroke.at(-1);
      const d = dist(last[0], last[1], x, y);
      if (d >= 5 && inkLeft >= d) {
        currentStroke.push([x, y]);
        inkLeft -= Math.round(d);
      }
    },
    release() {
      if (currentStroke && currentStroke.length < 2) strokes.pop();
      currentStroke = null;
      recalcInk();
    },
    update(dt) {
      const c = chambers[lvl % chambers.length];

      // Subtle craft grid
      box(0, 0, 360, 360, "#24233d", 0);
      for (let g = 30; g < 360; g += 30) {
        line(g, 0, g, 360, "#ffffff0c", 1);
        line(0, g, 360, g, "#ffffff0c", 1);
      }

      // Emitter & Goal cup
      box(c.emit[0] - 14, c.emit[1] - 20, 28, 16, mint, 4);
      box(c.goal[0] - 20, c.goal[1] - 12, 40, 24, yellow, 6);
      label("GOAL", c.goal[0], c.goal[1] + 1, ink, 11);

      // Hazards
      for (const [hx, hy, hr] of c.hazards) {
        dot(hx, hy, hr, red);
        dot(hx, hy, hr * 0.45, ink);
      }

      // Bonus gems
      for (const g of gems) {
        if (!g.taken) jewel(g.x, g.y);
      }

      // Draw all player contraptions
      for (const st of strokes) {
        for (let j = 1; j < st.length; j++) {
          line(st[j - 1][0], st[j - 1][1], st[j][0], st[j][1], blue, 7);
        }
      }

      // Simulate marble physics
      if (sim) {
        const sub = 5;
        const sdt = dt / sub;
        const rad = 9;
        for (let s = 0; s < sub; s++) {
          marble.vy += 430 * sdt;
          marble.x += marble.vx * sdt;
          marble.y += marble.vy * sdt;

          // Wall bounce
          if (marble.x < rad) {
            marble.x = rad;
            marble.vx = Math.abs(marble.vx) * 0.7;
          }
          if (marble.x > 360 - rad) {
            marble.x = 360 - rad;
            marble.vx = -Math.abs(marble.vx) * 0.7;
          }

          // Collide against all drawn line segments
          for (const st of strokes) {
            for (let j = 1; j < st.length; j++) {
              const [ax, ay] = st[j - 1],
                [bx, by] = st[j];
              const vx = bx - ax,
                vy = by - ay;
              const l2 = vx * vx + vy * vy || 0.001;
              const t = cl(((marble.x - ax) * vx + (marble.y - ay) * vy) / l2, 0, 1);
              const cx = ax + vx * t,
                cy = ay + vy * t;
              const dx = marble.x - cx,
                dy = marble.y - cy;
              const d = Math.hypot(dx, dy);
              const minD = rad + 3.5;
              if (d < minD && d > 0.001) {
                const nx = dx / d,
                  ny = dy / d;
                marble.x = cx + nx * minD;
                marble.y = cy + ny * minD;
                const vn = marble.vx * nx + marble.vy * ny;
                if (vn < 0) {
                  marble.vx -= 1.45 * vn * nx;
                  marble.vy -= 1.45 * vn * ny;
                }
              }
            }
          }
        }

        for (const g of gems) {
          if (!g.taken && dist(marble.x, marble.y, g.x, g.y) < 18) {
            g.taken = true;
            api.add(25, g.x, g.y);
          }
        }

        // Hazard hit or out of bounds
        const hitHazard = c.hazards.some(([hx, hy, hr]) => dist(marble.x, marble.y, hx, hy) < hr + 8);
        if (hitHazard || marble.y > 370) {
          tries--;
          api.beep(160);
          if (tries <= 0) return api.end("Contraption failed!");
          loadChamber(false);
          return;
        }

        // Goal reached!
        if (dist(marble.x, marble.y, c.goal[0], c.goal[1]) < 22) {
          api.add(80 + Math.round(inkLeft * 0.2), c.goal[0], c.goal[1]);
          lvl++;
          loadChamber(true);
          return;
        }
      }

      // Draw marble
      dot(marble.x, marble.y, 9, white);
      dot(marble.x - 3, marble.y - 3, 2.5, mint);

      // HUD
      box(8, 8, 344, 24, "#151429d8", 6);
      label("Chamber " + (lvl + 1) + "  ·  Ink " + inkLeft + "  ·  Drops " + tries, 180, 20, white, 12);
    },
  });

  return "Sketch solid blue ramps & catchers with your finger or mouse, then press Drop! Guide the marble into the gold GOAL cup.";
}

export function buildPhysicsGame(id, api) {
  if (id === 23) return buildBridgeworks(api);
  if (id === 24) return buildCannonTrajectory(api);
  if (id === 28) return buildSketchwright(api);
  return null;
}
