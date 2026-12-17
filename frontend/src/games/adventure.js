export function buildAdventureGame(api, gameId) {
  const {
    ctx,
    cl,
    box,
    dot,
    line,
    label,
    yellow,
    red,
    mint,
    blue,
    violet,
    white,
    ink,
    beep,
    setButtons,
    setHandlers,
    getKeys,
    getTime,
    setScore,
    end,
  } = api;

  // 58: Hill Driver (Authentic Suspension, Backflips, Air-Time & Fuel)
  if (gameId === 58) {
    let distance = 0;
    let speed = 0;
    let fuel = 100;
    let carAngle = 0;
    let angVel = 0;
    let carY = 200;
    let carVy = 0;
    let bonus = 0;
    let coins = 0;
    let nextPickX = 260;
    let pickups = [];
    let touchSide = 0;
    let airTime = 0;
    let airRot = 0;
    let wheelRot = 0;
    let popText = "";
    let popTimer = 0;

    const groundAt = (worldX) => {
      const ampScale = 1 + Math.min(0.75, worldX / 4000);
      return (
        248 +
        Math.sin(worldX * 0.011) * 38 * ampScale +
        Math.sin(worldX * 0.029 + 1.1) * 14 * ampScale
      );
    };

    const spawnPickups = (upToX) => {
      while (nextPickX < upToX) {
        const isFuel = nextPickX % 500 < 105;
        pickups.push({
          x: nextPickX,
          type: isFuel ? "fuel" : "coin",
          taken: false,
        });
        nextPickX += isFuel ? 115 : 80;
      }
    };
    spawnPickups(750);

    setButtons([
      { label: "◀ Brake", key: "Left" },
      { label: "Gas ▶", key: "Right", color: yellow },
    ]);

    setHandlers({
      action(k, x) {
        if (k === "Touch") touchSide = x < 180 ? -1 : 1;
      },
      drag(x) {
        touchSide = x < 180 ? -1 : 1;
      },
      release() {
        touchSide = 0;
      },
      update(dt) {
        const keys = getKeys();
        const gas = Boolean(keys.Right || keys.Up || keys.Space || touchSide === 1);
        const brake = Boolean(keys.Left || keys.Down || touchSide === -1);

        const carWorldX = distance + 118;
        const gY = groundAt(carWorldX);
        const slope = Math.atan2(groundAt(carWorldX + 20) - groundAt(carWorldX - 20), 40);
        const onGround = carY >= gY - 22;

        if (onGround) {
          if (airTime > 0.45) {
            const flips = Math.floor(Math.abs(airRot) / (Math.PI * 1.55));
            if (flips > 0) {
              const pts = flips * 50;
              bonus += pts;
              popText = `FLIP BONUS +${pts}!`;
              popTimer = 1.4;
              beep(820);
            } else {
              bonus += 15;
              popText = "AIR TIME +15!";
              popTimer = 1.0;
            }
          }
          airTime = 0;
          airRot = 0;
          carY = gY - 21;
          carVy = 0;
          const gravitySlope = Math.sin(slope) * 165;
          if (gas && fuel > 0) speed += 295 * dt;
          else if (brake) speed -= 340 * dt;
          else speed *= Math.pow(0.45, dt);
          speed += gravitySlope * dt;
          speed = cl(speed, -95, 315);
          carAngle += (slope - carAngle) * Math.min(1, 15 * dt);
          angVel = 0;

          if (speed > 205 && slope < -0.25) {
            carVy = -125;
          }
        } else {
          airTime += dt;
          carVy += 460 * dt;
          carY += carVy * dt;
          if (gas) angVel -= 3.6 * dt;
          if (brake) angVel += 3.6 * dt;
          angVel = cl(angVel, -4.2, 4.2);
          carAngle += angVel * dt;
          airRot += angVel * dt;

          const nextGY = groundAt(carWorldX);
          if (carY >= nextGY - 21) {
            carY = nextGY - 21;
            carVy = 0;
            let normAng = ((carAngle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
            if (Math.abs(normAng) > 1.85) {
              return end("Neck flip! Crash!");
            }
          }
        }

        wheelRot += speed * dt * 0.14;
        if (gas) fuel = Math.max(0, fuel - 5.0 * dt);
        else fuel = Math.max(0, fuel - 1.0 * dt);

        distance = Math.max(0, distance + speed * dt);
        spawnPickups(distance + 540);
        setScore(Math.floor(distance / 6) + bonus);
        if (popTimer > 0) popTimer = Math.max(0, popTimer - dt);

        // Sky & layered mountains
        box(0, 0, 360, 360, "#7dd3fc", 0);
        dot(304, 56, 24, "#fde047");
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 115 - distance * 0.08) % 440 + 440) % 440 - 40;
          dot(cx, 54 + (i % 2) * 22, 15, "#ffffffcc");
          dot(cx + 16, 56 + (i % 2) * 22, 12, "#ffffffcc");
        }
        for (let x = -40; x < 420; x += 70) {
          const ridge = 184 + Math.sin((x + distance * 0.16) * 0.015) * 26;
          line(x, 265, x + 70, ridge, "#65a30d", 18);
        }

        // Terrain dirt + grass
        ctx.beginPath();
        ctx.moveTo(0, 360);
        for (let x = 0; x <= 360; x += 8) ctx.lineTo(x, groundAt(distance + x));
        ctx.lineTo(360, 360);
        ctx.closePath();
        ctx.fillStyle = "#854d0e";
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x <= 360; x += 8) {
          const y = groundAt(distance + x);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 10;
        ctx.stroke();

        // Pickups
        pickups = pickups.filter((p) => !p.taken && p.x > distance - 60);
        for (const p of pickups) {
          const sx = p.x - distance;
          const sy = groundAt(p.x) - 20;
          if (sx < -25 || sx > 385) continue;
          if (p.type === "fuel") {
            box(sx - 11, sy - 12, 22, 24, red, 4);
            box(sx - 7, sy - 16, 9, 4, "#fde047", 1);
            label("FUEL", sx, sy, white, 7);
          } else {
            dot(sx, sy, 9.5, yellow);
            dot(sx, sy, 5, "#fef08a");
          }
          if (Math.hypot(sx - 118, sy - carY) < 34) {
            p.taken = true;
            if (p.type === "fuel") {
              fuel = Math.min(100, fuel + 36);
              bonus += 15;
              popText = "FUEL +36%";
              popTimer = 1.0;
              beep(640);
            } else {
              coins += 1;
              bonus += 10;
              beep(760);
            }
          }
        }

        // Articulated Jeep + Driver + Suspension Wheels
        ctx.save();
        ctx.translate(118, carY);
        ctx.rotate(carAngle);
        line(-20, -2, -20, 9, "#cbd5e1", 3);
        line(20, -2, 20, 9, "#cbd5e1", 3);
        box(-32, -14, 64, 17, red, 6);
        box(-16, -28, 32, 16, "#dc2626", 5);
        dot(-2, -23, 6.5, "#f4c89c");
        box(-8, -31, 13, 6, yellow, 3);
        for (const wx of [-20, 20]) {
          ctx.save();
          ctx.translate(wx, 8);
          ctx.rotate(wheelRot);
          dot(0, 0, 11, "#1e293b");
          box(-9, -2, 18, 4, "#475569", 1);
          box(-2, -9, 4, 18, "#475569", 1);
          dot(0, 0, 4.5, white);
          ctx.restore();
        }
        ctx.restore();

        // HUD
        box(12, 10, 336, 28, "#0f172acc", 8);
        box(20, 18, 92, 12, "#ffffff33", 4);
        box(20, 18, 92 * (fuel / 100), 12, fuel < 25 ? red : mint, 4);
        label("FUEL", 136, 24, white, 10);
        label(`${Math.floor(distance / 6)}m · ${coins}c`, 284, 24, yellow, 12);

        if (popTimer > 0) label(popText, 180, 62, yellow, 16);
        if (fuel <= 0 && Math.abs(speed) < 12) end("Out of fuel!");
      },
    });

    return "Hold Gas (Right / Space) to climb steep hills and Brake (Left) to balance landings & land flips!";
  }

  // 59: Jungle Dash (True 3D Vanishing-Point Jungle Corridor)
  if (gameId === 59) {
    let lane = 1;
    let visualLane = 1;
    let jumpTime = 0;
    let slideTime = 0;
    let spawnTime = 0;
    let distance = 0;
    let bonus = 0;
    let coinsCollected = 0;
    let obstacles = [];
    let coins = [];
    let swipeStart = null;

    const changeLane = (dir) => {
      lane = cl(lane + dir, 0, 2);
      beep(390);
    };
    const jump = () => {
      if (jumpTime <= 0) {
        slideTime = 0;
        jumpTime = 0.65;
        beep(540);
      }
    };
    const slide = () => {
      if (jumpTime <= 0 && slideTime <= 0) {
        slideTime = 0.62;
        beep(310);
      }
    };

    setButtons([
      { label: "◀ Left", key: "Left" },
      { label: "Jump ▲", key: "Up", color: yellow },
      { label: "Slide ▼", key: "Down", color: mint },
      { label: "Right ▶", key: "Right" },
    ]);

    setHandlers({
      action(key, x, y) {
        if (key === "Left") changeLane(-1);
        else if (key === "Right") changeLane(1);
        else if (key === "Up" || key === "Space") jump();
        else if (key === "Down") slide();
        else if (key === "Touch") swipeStart = { x, y };
      },
      drag(x, y) {
        if (!swipeStart) return;
        const dx = x - swipeStart.x;
        const dy = y - swipeStart.y;
        if (Math.abs(dx) > 24 || Math.abs(dy) > 24) {
          if (Math.abs(dx) > Math.abs(dy)) changeLane(dx > 0 ? 1 : -1);
          else if (dy < 0) jump();
          else slide();
          swipeStart = null;
        }
      },
      release() {
        if (swipeStart) {
          const sx = swipeStart.x;
          swipeStart = null;
          if (sx < 120) changeLane(-1);
          else if (sx > 240) changeLane(1);
          else jump();
        }
      },
      update(dt) {
        const time = getTime();
        const speed = 0.68 + Math.min(0.65, time * 0.012); // depth z/sec (0 = horizon, 1 = player)
        distance += speed * 42 * dt;
        setScore(Math.floor(distance) + bonus);

        jumpTime = Math.max(0, jumpTime - dt);
        slideTime = Math.max(0, slideTime - dt);
        visualLane += (lane - visualLane) * Math.min(1, 16 * dt);

        spawnTime += dt;
        const interval = Math.max(0.55, 1.15 - time * 0.008);
        if (spawnTime >= interval) {
          spawnTime = 0;
          const obsLane = Math.floor(Math.random() * 3);
          const kinds = ["flame", "arch", "pillar"];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          obstacles.push({ lane: obsLane, d: 0.02, kind });

          const coinLane = (obsLane + 1 + Math.floor(Math.random() * 2)) % 3;
          coins.push({ lane: coinLane, d: 0.02, taken: false });
          coins.push({ lane: coinLane, d: 0.08, taken: false });
        }

        // Perspective projection helper: d=0 at horizon (y=88), d=1 at player (y=325)
        const proj = (laneIdx, d) => {
          const p = Math.pow(d, 1.45);
          const y = 88 + p * 238;
          const halfW = 24 + p * 142;
          const x = 180 + (laneIdx - 1) * (halfW * 0.66);
          const scale = 0.22 + p * 0.95;
          return { x, y, halfW, scale };
        };

        // Jungle night-sunset sky & canopy
        box(0, 0, 360, 92, "#14532d", 0);
        box(0, 88, 360, 272, "#1e3a2f", 0);
        dot(180, 46, 26, "#fb923c88");

        // Perspective Stone Temple Corridor
        ctx.beginPath();
        ctx.moveTo(156, 88);
        ctx.lineTo(204, 88);
        ctx.lineTo(324, 360);
        ctx.lineTo(36, 360);
        ctx.closePath();
        ctx.fillStyle = "#c89f68";
        ctx.fill();

        // Stone wall ledges
        line(156, 88, 36, 360, "#7c5836", 10);
        line(204, 88, 324, 360, "#7c5836", 10);
        // Lane dividers
        line(172, 88, 132, 360, "#fff5d655", 2);
        line(188, 88, 228, 360, "#fff5d655", 2);

        // Moving perspective stone tiles & torches
        for (let i = 0; i < 8; i++) {
          const d = ((i / 8) + (distance * 0.03) % (1 / 8)) % 1;
          const { y, halfW, scale } = proj(1, d);
          line(180 - halfW, y, 180 + halfW, y, "#9d794c88", 2 * scale);
          if (i % 2 === 0) {
            dot(180 - halfW - 6 * scale, y - 14 * scale, 5 * scale, "#f97316");
            dot(180 + halfW + 6 * scale, y - 14 * scale, 5 * scale, "#f97316");
          }
        }

        // Sort & draw coins + obstacles back-to-front
        coins = coins.filter((c) => !c.taken && c.d < 1.12);
        for (const c of coins) {
          c.d += speed * dt;
          const { x, y, scale } = proj(c.lane, Math.min(1.05, c.d));
          dot(x, y - 12 * scale, 10 * scale, yellow);
          dot(x, y - 12 * scale, 5 * scale, "#fef9c3");
          if (c.d > 0.86 && c.d < 1.02 && Math.abs(c.lane - visualLane) < 0.45) {
            c.taken = true;
            coinsCollected += 1;
            bonus += 10;
            beep(740);
          }
        }

        obstacles = obstacles.filter((o) => o.d < 1.12);
        obstacles.sort((a, b) => a.d - b.d);
        for (const o of obstacles) {
          o.d += speed * dt;
          const { x, y, scale } = proj(o.lane, Math.min(1.05, o.d));
          if (o.kind === "flame") {
            box(x - 24 * scale, y - 24 * scale, 48 * scale, 24 * scale, "#5c4d42", 4);
            dot(x - 10 * scale, y - 26 * scale, 7 * scale, "#f97316");
            dot(x + 10 * scale, y - 26 * scale, 7 * scale, "#facc15");
            label("JUMP", x, y - 11 * scale, white, Math.max(7, Math.round(9 * scale)));
          } else if (o.kind === "arch") {
            box(x - 26 * scale, y - 54 * scale, 7 * scale, 54 * scale, "#57534e", 2);
            box(x + 19 * scale, y - 54 * scale, 7 * scale, 54 * scale, "#57534e", 2);
            box(x - 28 * scale, y - 54 * scale, 56 * scale, 22 * scale, "#78350f", 4);
            label("SLIDE", x, y - 43 * scale, mint, Math.max(7, Math.round(9 * scale)));
          } else {
            box(x - 24 * scale, y - 56 * scale, 48 * scale, 56 * scale, "#475569", 5);
            box(x - 18 * scale, y - 48 * scale, 36 * scale, 14 * scale, "#64748b", 3);
          }

          if (o.d > 0.88 && o.d < 0.99 && o.lane === lane) {
            const jumpingHigh = jumpTime > 0.12 && jumpTime < 0.54;
            const slidingLow = slideTime > 0.05;
            if (o.kind === "flame" && !jumpingHigh) return end("Tripped on fire trap!");
            if (o.kind === "arch" && !slidingLow) return end("Hit temple beam!");
            if (o.kind === "pillar") return end("Crashed into stone pillar!");
          }
        }

        // Runner at d = 0.94
        const pPos = proj(visualLane, 0.94);
        const lift = jumpTime > 0 ? Math.sin((jumpTime / 0.65) * Math.PI) * 44 : 0;
        dot(pPos.x, pPos.y, 16, "#00000055");
        if (slideTime > 0) {
          box(pPos.x - 15, pPos.y - 16, 30, 14, "#2563eb", 6);
          dot(pPos.x, pPos.y - 20, 8, "#f4c89c");
        } else {
          const swing = Math.sin(time * 18) * 6;
          box(pPos.x - 11, pPos.y - 34 - lift, 22, 22, "#2563eb", 5);
          box(pPos.x - 9, pPos.y - 14 - lift + swing * 0.4, 7, 13, "#1e293b", 3);
          box(pPos.x + 2, pPos.y - 14 - lift - swing * 0.4, 7, 13, "#1e293b", 3);
          dot(pPos.x, pPos.y - 44 - lift, 10, "#f4c89c");
          box(pPos.x - 10, pPos.y - 52 - lift, 20, 5, red, 2);
        }

        // Demon Monkey Chaser silhouette at bottom edge
        dot(pPos.x, 352, 16, "#18181b");
        dot(pPos.x - 6, 348, 3.2, red);
        dot(pPos.x + 6, 348, 3.2, red);

        box(68, 8, 224, 24, "#0f172ad9", 8);
        label(`${Math.floor(distance)}m · Coins ${coinsCollected}`, 180, 20, yellow, 12);
      },
    });

    return "Run the 3D temple path! Arrows/Swipe to dodge pillars, Jump over fire traps, and Slide under beams!";
  }

  // 60: City Driver (3D Perspective Highway + Dashboard Steering Wheel + Near-Miss Bonus)
  if (gameId === 60) {
    let lane = 1;
    let visualLane = 1;
    let speed = 110;
    let fuel = 100;
    let distance = 0;
    let bonus = 0;
    let coinsCount = 0;
    let traffic = [];
    let roadItems = [];
    let spawnTimer = 0;
    let wheelAngle = 0;
    let nearMissMsg = "";
    let nearMissTimer = 0;
    const CAR_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#a855f7", "#cbd5e1"];

    setButtons([
      { label: "◀ Steer", key: "Left" },
      { label: "Brake ▼", key: "Down" },
      { label: "Gas ▲", key: "Up", color: yellow },
      { label: "Steer ▶", key: "Right" },
    ]);

    setHandlers({
      action(k, x) {
        if (k === "Left") lane = cl(lane - 1, 0, 3);
        else if (k === "Right") lane = cl(lane + 1, 0, 3);
        else if (k === "Touch") {
          if (x < 180) lane = cl(lane - 1, 0, 3);
          else lane = cl(lane + 1, 0, 3);
        }
      },
      update(dt) {
        const keys = getKeys();
        if (keys.Up || keys.Space) speed += 130 * dt;
        else if (keys.Down) speed -= 190 * dt;
        else speed += (120 - speed) * 2.0 * dt;
        speed = cl(speed, 65, 225);

        fuel = Math.max(0, fuel - (2.1 + (speed - 65) * 0.015) * dt);
        const relRate = speed / 145;
        distance += speed * 0.25 * dt;
        setScore(Math.floor(distance) + bonus);
        visualLane += (lane - visualLane) * Math.min(1, 14 * dt);
        wheelAngle += ((lane - visualLane) * 1.15 - wheelAngle) * Math.min(1, 14 * dt);
        if (nearMissTimer > 0) nearMissTimer = Math.max(0, nearMissTimer - dt);

        spawnTimer += dt;
        if (spawnTimer > Math.max(0.55, 1.05 - getTime() * 0.007)) {
          spawnTimer = 0;
          const tLane = Math.floor(Math.random() * 4);
          const isTruck = Math.random() < 0.28;
          traffic.push({
            lane: tLane,
            d: 0.02,
            spd: isTruck ? 0.35 : 0.45 + Math.random() * 0.16,
            color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
            isTruck,
            passed: false,
          });
          if (Math.random() < 0.72) {
            const itemLane = (tLane + 1 + Math.floor(Math.random() * 3)) % 4;
            roadItems.push({ lane: itemLane, d: 0.02, kind: Math.random() < 0.2 ? "fuel" : "coin", taken: false });
          }
        }

        const proj = (laneIdx, d) => {
          const p = Math.pow(d, 1.5);
          const y = 92 + p * 212;
          const halfW = 28 + p * 144;
          const laneOffset = (laneIdx - 1.5) * (halfW * 0.46);
          return { x: 180 + laneOffset, y, halfW, scale: 0.2 + p * 0.95 };
        };

        // City Skyline & Horizon
        box(0, 0, 360, 94, "#60a5fa", 0);
        for (let i = 0; i < 9; i++) {
          const bh = 24 + ((i * 19) % 34);
          box(i * 40, 94 - bh, 36, bh, i % 2 === 0 ? "#334155" : "#475569", 2);
        }
        box(0, 92, 360, 268, "#4ade80", 0);

        // Perspective 4-lane Asphalt Highway
        ctx.beginPath();
        ctx.moveTo(152, 92);
        ctx.lineTo(208, 92);
        ctx.lineTo(352, 305);
        ctx.lineTo(8, 305);
        ctx.closePath();
        ctx.fillStyle = "#334155";
        ctx.fill();

        for (let i = 0; i < 8; i++) {
          const d = ((i / 8) + (distance * 0.03) % (1 / 8)) % 1;
          const { y, halfW, scale } = proj(1.5, d);
          for (const div of [-0.46, 0, 0.46]) {
            box(180 + div * halfW - 1.5 * scale, y, 3 * scale, 9 * scale, div === 0 ? yellow : "#ffffffaa", 1);
          }
        }

        // Collectibles
        roadItems = roadItems.filter((it) => !it.taken && it.d < 1.1);
        for (const it of roadItems) {
          it.d += relRate * 0.72 * dt;
          const { x, y, scale } = proj(it.lane, Math.min(1.05, it.d));
          if (it.kind === "fuel") {
            box(x - 10 * scale, y - 16 * scale, 20 * scale, 20 * scale, mint, 3);
            label("F", x, y - 6 * scale, ink, Math.max(7, Math.round(10 * scale)));
          } else {
            dot(x, y - 8 * scale, 9 * scale, yellow);
            dot(x, y - 8 * scale, 4 * scale, white);
          }
          if (it.d > 0.85 && it.d < 1.0 && Math.abs(it.lane - visualLane) < 0.48) {
            it.taken = true;
            if (it.kind === "fuel") {
              fuel = Math.min(100, fuel + 35);
              bonus += 20;
              beep(640);
            } else {
              coinsCount += 1;
              bonus += 15;
              beep(760);
            }
          }
        }

        // Traffic Cars
        traffic = traffic.filter((t) => t.d < 1.15);
        traffic.sort((a, b) => a.d - b.d);
        for (const t of traffic) {
          t.d += Math.max(0.15, relRate - t.spd) * 0.75 * dt;
          const { x, y, scale } = proj(t.lane, Math.min(1.08, t.d));
          const w = (t.isTruck ? 46 : 38) * scale;
          const h = (t.isTruck ? 46 : 28) * scale;
          box(x - w / 2, y - h, w, h, t.color, 5 * scale);
          box(x - w * 0.36, y - h * 0.85, w * 0.72, h * 0.35, "#0f172a", 2);
          // Brake / Tail lights
          dot(x - w * 0.34, y - h * 0.22, 3.2 * scale, red);
          dot(x + w * 0.34, y - h * 0.22, 3.2 * scale, red);

          if (!t.passed && t.d > 0.94 && Math.abs(t.lane - lane) === 1 && speed > 145) {
            t.passed = true;
            bonus += 25;
            nearMissMsg = "NEAR MISS +25!";
            nearMissTimer = 0.9;
            beep(820);
          }

          if (t.d > 0.86 && t.d < 0.98 && t.lane === lane) {
            return end("Traffic collision!");
          }
        }

        // Player Car Hood + Dashboard + Steering Wheel (City Driver Cockpit Feel!)
        const pPos = proj(visualLane, 0.93);
        box(pPos.x - 24, pPos.y - 22, 48, 24, red, 6);
        box(pPos.x - 18, pPos.y - 30, 36, 12, "#991b1b", 4);

        // Cockpit Dashboard Strip at bottom
        box(0, 298, 360, 62, "#111827", 0);
        // Steering Wheel
        ctx.save();
        ctx.translate(92, 336);
        ctx.rotate(wheelAngle);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.stroke();
        line(-22, 0, 22, 0, "#94a3b8", 5);
        line(0, 0, 0, 22, "#94a3b8", 5);
        dot(0, 0, 7, red);
        ctx.restore();

        // Speedometer & Fuel on Dashboard
        label(`${Math.round(speed)} km/h`, 194, 322, yellow, 16);
        box(248, 314, 96, 12, "#334155", 4);
        box(248, 314, 96 * (fuel / 100), 12, fuel < 25 ? red : mint, 4);
        label("FUEL", 296, 338, white, 10);
        label(`${Math.floor(distance)}m · ${coinsCount}c`, 194, 344, mint, 11);

        if (nearMissTimer > 0) label(nearMissMsg, 180, 66, yellow, 15);
        if (fuel <= 0) end("Out of fuel!");
      },
    });

    return "Steer Left/Right across the 4-lane highway! Speed past cars for Near-Miss bonuses & grab Fuel!";
  }

  // 61: Snake Classic
  if (gameId === 61) {
    const N = 18;
    const CELL = 20;
    let snake = [
      [8, 9],
      [7, 9],
      [6, 9],
    ];
    let dir = [1, 0];
    let queue = [];
    let apple = [13, 9];
    let gold = null;
    let goldTimer = 0;
    let tickAcc = 0;
    let score = 0;
    let swipe = null;

    const placeApple = () => {
      for (let t = 0; t < 200; t++) {
        const ax = Math.floor(Math.random() * N);
        const ay = Math.floor(Math.random() * N);
        if (!snake.some(([sx, sy]) => sx === ax && sy === ay)) {
          apple = [ax, ay];
          return;
        }
      }
    };

    const queueDir = (nx, ny) => {
      const last = queue.length ? queue[queue.length - 1] : dir;
      if (last[0] + nx === 0 && last[1] + ny === 0) return;
      if (last[0] === nx && last[1] === ny) return;
      if (queue.length < 2) queue.push([nx, ny]);
    };

    setButtons(["←", "↑", "↓", "→"]);

    setHandlers({
      action(k, x, y) {
        if (k === "Left") queueDir(-1, 0);
        else if (k === "Right") queueDir(1, 0);
        else if (k === "Up") queueDir(0, -1);
        else if (k === "Down") queueDir(0, 1);
        else if (k === "Touch") swipe = { x, y };
      },
      drag(x, y) {
        if (!swipe) return;
        const dx = x - swipe.x;
        const dy = y - swipe.y;
        if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
          if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
          else queueDir(0, dy > 0 ? 1 : -1);
          swipe = null;
        }
      },
      release() {
        swipe = null;
      },
      update(dt) {
        const stepTime = Math.max(0.072, 0.135 - score * 0.00045);
        tickAcc += dt;
        if (gold) {
          goldTimer -= dt;
          if (goldTimer <= 0) gold = null;
        }

        while (tickAcc >= stepTime) {
          tickAcc -= stepTime;
          if (queue.length) dir = queue.shift();
          const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
          if (head[0] < 0 || head[0] >= N || head[1] < 0 || head[1] >= N) {
            return end("Hit the wall!");
          }
          if (snake.some(([sx, sy]) => sx === head[0] && sy === head[1])) {
            return end("Ran into yourself!");
          }
          snake.unshift(head);

          if (head[0] === apple[0] && head[1] === apple[1]) {
            score += 10;
            setScore(score);
            beep(660);
            placeApple();
            if (!gold && Math.random() < 0.25) {
              for (let t = 0; t < 80; t++) {
                const gx = Math.floor(Math.random() * N);
                const gy = Math.floor(Math.random() * N);
                if (!snake.some(([sx, sy]) => sx === gx && sy === gy) && (gx !== apple[0] || gy !== apple[1])) {
                  gold = [gx, gy];
                  goldTimer = 5.5;
                  break;
                }
              }
            }
          } else if (gold && head[0] === gold[0] && head[1] === gold[1]) {
            score += 30;
            setScore(score);
            beep(880);
            gold = null;
          } else {
            snake.pop();
          }
        }

        // Board grid
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            box(c * CELL, r * CELL, CELL, CELL, (r + c) % 2 === 0 ? "#1f2544" : "#252b4f", 0);
          }
        }

        // Apple & Golden Apple
        dot(apple[0] * CELL + 10, apple[1] * CELL + 10, 7.5, red);
        dot(apple[0] * CELL + 8, apple[1] * CELL + 7, 2.5, "#ffffffaa");
        if (gold) {
          dot(gold[0] * CELL + 10, gold[1] * CELL + 10, 8, yellow);
          dot(gold[0] * CELL + 8, gold[1] * CELL + 7, 3, white);
        }

        // Snake body
        snake.forEach(([sx, sy], idx) => {
          const isHead = idx === 0;
          box(sx * CELL + 1.5, sy * CELL + 1.5, CELL - 3, CELL - 3, isHead ? "#4ade80" : mint, isHead ? 6 : 4);
          if (isHead) {
            dot(sx * CELL + 6 + dir[0] * 3, sy * CELL + 7 + dir[1] * 3, 2, ink);
            dot(sx * CELL + 14 + dir[0] * 3, sy * CELL + 7 + dir[1] * 3, 2, ink);
          }
        });
      },
    });

    return "Use Arrow keys, WASD, or swipe to eat apples and grow your snake without hitting walls or your tail.";
  }

  // 62: Flappy Dash
  if (gameId === 62) {
    let birdY = 165;
    let birdVy = 0;
    let pipes = [];
    let spawnDist = 0;
    let scroll = 0;
    let score = 0;

    const flap = () => {
      birdVy = -245;
      beep(520);
    };

    setButtons([{ label: "Flap ▲", key: "Space", color: yellow }]);

    setHandlers({
      action(k) {
        if (k === "Space" || k === "Up" || k === "Touch") flap();
      },
      update(dt) {
        const pipeSpeed = 128 + Math.min(48, score * 1.6);
        scroll += pipeSpeed * dt;
        birdVy += 680 * dt;
        birdY += birdVy * dt;

        spawnDist += pipeSpeed * dt;
        if (spawnDist >= 175 || pipes.length === 0) {
          spawnDist = 0;
          const gapY = 92 + Math.random() * 145;
          pipes.push({ x: 385, gapY, gapH: 96, passed: false });
        }

        // Sky & clouds
        box(0, 0, 360, 322, "#7dd3fc", 0);
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 110 - scroll * 0.25) % 440 + 440) % 440 - 40;
          dot(cx, 66 + (i % 2) * 28, 16, "#ffffffcc");
          dot(cx + 16, 68 + (i % 2) * 28, 13, "#ffffffcc");
        }

        // Pipes
        pipes = pipes.filter((p) => p.x > -55);
        for (const p of pipes) {
          p.x -= pipeSpeed * dt;
          const topH = p.gapY - p.gapH / 2;
          const botY = p.gapY + p.gapH / 2;
          box(p.x - 20, 0, 40, topH, "#22c55e", 3);
          box(p.x - 23, topH - 14, 46, 14, "#16a34a", 3);
          box(p.x - 20, botY, 40, 322 - botY, "#22c55e", 3);
          box(p.x - 23, botY, 46, 14, "#16a34a", 3);

          if (!p.passed && p.x < 96) {
            p.passed = true;
            score += 1;
            setScore(score);
            beep(700);
          }

          if (Math.abs(96 - p.x) < 29 && (birdY - 11 < topH || birdY + 11 > botY)) {
            return end("Hit a pipe!");
          }
        }

        // Ground
        box(0, 322, 360, 38, "#d9a05b", 0);
        box(0, 322, 360, 8, "#4ade80", 0);
        for (let x = -(scroll % 32); x < 360; x += 32) {
          box(x, 322, 16, 8, "#22c55e", 0);
        }

        if (birdY > 310 || birdY < 10) return end("Crashed!");

        // Bird
        ctx.save();
        ctx.translate(96, birdY);
        ctx.rotate(cl(birdVy * 0.0025, -0.5, 0.75));
        dot(0, 0, 13, yellow);
        dot(-4, 2, 7, "#fde047");
        dot(5, -4, 4.5, white);
        dot(6.5, -4, 2, ink);
        box(8, 0, 10, 6, "#f97316", 2);
        ctx.restore();

        label(`${score}`, 180, 36, white, 24);
      },
    });

    return "Tap, click, or press Space to flap through the green pipes!";
  }

  // 63: Brick Breaker
  if (gameId === 63) {
    let px = 180;
    let pw = 76;
    let lives = 3;
    let score = 0;
    let wave = 1;
    let bx = 180;
    let by = 270;
    let bvx = 145;
    let bvy = -195;
    let bricks = [];
    let pointerX = null;

    const ROW_COLORS = [red, "#fb923c", yellow, mint, blue];
    const buildBricks = () => {
      bricks = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 6; c++) {
          bricks.push({ x: 18 + c * 55, y: 42 + r * 22, w: 49, h: 16, color: ROW_COLORS[r], alive: true });
        }
      }
    };
    buildBricks();

    setButtons([
      { label: "◀ Left", key: "Left" },
      { label: "Right ▶", key: "Right" },
    ]);

    setHandlers({
      action(k, x) {
        if (k === "Touch") pointerX = x;
      },
      drag(x) {
        pointerX = x;
      },
      release() {
        pointerX = null;
      },
      update(dt) {
        const keys = getKeys();
        if (keys.Left) px -= 290 * dt;
        if (keys.Right) px += 290 * dt;
        if (pointerX != null) px += (pointerX - px) * Math.min(1, 20 * dt);
        px = cl(px, pw / 2 + 6, 360 - pw / 2 - 6);

        bx += bvx * dt;
        by += bvy * dt;

        if (bx < 8) { bx = 8; bvx = Math.abs(bvx); beep(320); }
        if (bx > 352) { bx = 352; bvx = -Math.abs(bvx); beep(320); }
        if (by < 28) { by = 28; bvy = Math.abs(bvy); beep(320); }

        // Paddle collision
        if (bvy > 0 && by >= 312 && by <= 328 && Math.abs(bx - px) <= pw / 2 + 7) {
          const offset = (bx - px) / (pw / 2);
          const speed = Math.min(340, Math.hypot(bvx, bvy) + 4);
          const angle = offset * 1.1;
          bvx = Math.sin(angle) * speed;
          bvy = -Math.cos(angle) * speed;
          by = 311;
          beep(480);
        }

        // Brick collision
        for (const br of bricks) {
          if (!br.alive) continue;
          if (bx + 7 > br.x && bx - 7 < br.x + br.w && by + 7 > br.y && by - 7 < br.y + br.h) {
            br.alive = false;
            bvy *= -1;
            score += 10;
            setScore(score);
            beep(620);
            break;
          }
        }

        if (bricks.every((br) => !br.alive)) {
          wave += 1;
          score += 50;
          setScore(score);
          buildBricks();
          bx = px;
          by = 280;
          bvx = 155 * (Math.random() < 0.5 ? 1 : -1);
          bvy = -(205 + wave * 14);
          beep(820);
        }

        if (by > 366) {
          lives -= 1;
          beep(170);
          if (lives <= 0) return end("Out of balls!");
          bx = px;
          by = 280;
          bvx = 140 * (Math.random() < 0.5 ? 1 : -1);
          bvy = -(195 + wave * 12);
        }

        for (const br of bricks) {
          if (br.alive) box(br.x, br.y, br.w, br.h, br.color, 4);
        }
        box(px - pw / 2, 318, pw, 12, white, 6);
        dot(bx, by, 7, yellow);
        label(`Wave ${wave}   ·   ${"♥".repeat(lives)}`, 180, 18, white, 13);
      },
    });

    return "Slide the paddle with Left/Right Arrows or drag on screen to shatter all bricks!";
  }

  // 64: 2048
  if (gameId === 64) {
    let grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    let score = 0;
    let swipe = null;

    const TILE_COLORS = {
      0: "#cdc1b4",
      2: "#eee4da",
      4: "#ede0c8",
      8: "#f2b179",
      16: "#f59563",
      32: "#f67c5f",
      64: "#f65e3b",
      128: "#edcf72",
      256: "#edcc61",
      512: "#edc850",
      1024: "#edc53f",
      2048: "#edc22e",
    };

    const spawnTile = () => {
      const empty = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) empty.push([r, c]);
        }
      }
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    };
    spawnTile();
    spawnTile();

    const slideLine = (arr) => {
      const nums = arr.filter((v) => v !== 0);
      const out = [];
      let gained = 0;
      for (let i = 0; i < nums.length; i++) {
        if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
          const val = nums[i] * 2;
          out.push(val);
          gained += val;
          i++;
        } else {
          out.push(nums[i]);
        }
      }
      while (out.length < 4) out.push(0);
      return { out, gained };
    };

    const canMove = () => {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) return true;
          if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
          if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
        }
      }
      return false;
    };

    const move = (dir) => {
      let changed = false;
      let gainedTotal = 0;
      for (let i = 0; i < 4; i++) {
        let lineArr = [];
        for (let j = 0; j < 4; j++) {
          if (dir === "Left") lineArr.push(grid[i][j]);
          else if (dir === "Right") lineArr.push(grid[i][3 - j]);
          else if (dir === "Up") lineArr.push(grid[j][i]);
          else lineArr.push(grid[3 - j][i]);
        }
        const { out, gained } = slideLine(lineArr);
        gainedTotal += gained;
        for (let j = 0; j < 4; j++) {
          const r = dir === "Left" || dir === "Right" ? i : dir === "Up" ? j : 3 - j;
          const c = dir === "Up" || dir === "Down" ? i : dir === "Left" ? j : 3 - j;
          if (grid[r][c] !== out[j]) changed = true;
          grid[r][c] = out[j];
        }
      }
      if (changed) {
        score += gainedTotal;
        setScore(score);
        beep(gainedTotal > 0 ? 580 : 340);
        spawnTile();
        if (!canMove()) end("No moves left!");
      }
    };

    setButtons(["←", "↑", "↓", "→"]);

    setHandlers({
      action(k, x, y) {
        if (k === "Left" || k === "Right" || k === "Up" || k === "Down") move(k);
        else if (k === "Touch") swipe = { x, y };
      },
      drag(x, y) {
        if (!swipe) return;
        const dx = x - swipe.x;
        const dy = y - swipe.y;
        if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "Right" : "Left");
          else move(dy > 0 ? "Down" : "Up");
          swipe = null;
        }
      },
      release() {
        swipe = null;
      },
      update() {
        box(16, 16, 328, 328, "#bbada0", 12);
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const val = grid[r][c];
            const tx = 26 + c * 79;
            const ty = 26 + r * 79;
            box(tx, ty, 71, 71, TILE_COLORS[val] || "#3c3a32", 8);
            if (val > 0) {
              const txtColor = val <= 4 ? "#776e65" : white;
              const fontSize = val >= 1024 ? 20 : val >= 128 ? 24 : 28;
              label(String(val), tx + 35.5, ty + 35.5, txtColor, fontSize);
            }
          }
        }
      },
    });

    return "Use Arrow keys, WASD, or swipe to slide and merge matching numbers toward 2048!";
  }

  return null;
}
