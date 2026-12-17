import { H, soloAudio, W } from "./soloAudio";

/**
 * Jungle Mart (Monkey Mart style):
 * Harvest bananas & corn, stock shelves, ring up shoppers at the register, and unlock store upgrades!
 */
export function createJungleMart() {
  let coins = 25;
  let totalEarned = 25;
  let mx = 400;
  let my = 250;
  let targetPt = null;
  let carry = []; // e.g. ["banana", "corn", "milk"]
  const MAX_CARRY = 5;

  const plots = [
    { id: "banana", label: "Bananas", x: 110, y: 120, color: "#facc15", stock: 3, max: 4, grow: 0, unlocked: true },
    { id: "corn", label: "Corn", x: 110, y: 310, color: "#fde047", stock: 3, max: 4, grow: 0, unlocked: true },
    { id: "dairy", label: "Milk", x: 260, y: 100, color: "#e0f2fe", stock: 0, max: 4, grow: 0, unlocked: false, cost: 40 },
  ];

  const stands = [
    { kind: "banana", label: "Banana Shelf", x: 380, y: 130, color: "#facc15", items: 2, max: 6 },
    { kind: "corn", label: "Corn Shelf", x: 380, y: 300, color: "#fde047", items: 2, max: 6 },
    { kind: "dairy", label: "Milk Cooler", x: 520, y: 130, color: "#93c5fd", items: 0, max: 6 },
  ];

  const cashPad = { x: 645, y: 265 };
  let helperCashier = false;
  let shoppers = [];
  let spawnTimer = 0.8;
  let harvestCd = 0;
  let ringCd = 0;
  const keys = {};
  const touch = { up: false, down: false, left: false, right: false };

  const reset = () => {
    coins = 25;
    totalEarned = 25;
    mx = 400;
    my = 250;
    targetPt = null;
    carry = [];
    plots[0].stock = 3;
    plots[1].stock = 3;
    plots[2].unlocked = false;
    plots[2].stock = 0;
    stands[0].items = 2;
    stands[1].items = 2;
    stands[2].items = 0;
    helperCashier = false;
    shoppers = [];
    spawnTimer = 0.6;
  };

  return {
    tip: "WASD / Arrows or Click to Walk · Harvest Trees -> Restock Shelves -> Ring Up Register!",
    controls: [
      { label: "◀", onDown: () => { touch.left = true; }, onUp: () => { touch.left = false; } },
      { label: "▲", onDown: () => { touch.up = true; }, onUp: () => { touch.up = false; } },
      { label: "▼", onDown: () => { touch.down = true; }, onUp: () => { touch.down = false; } },
      { label: "▶", onDown: () => { touch.right = true; }, onUp: () => { touch.right = false; } },
      {
        label: "Unlock Milk (40c)",
        onDown: () => {
          if (!plots[2].unlocked && coins >= 40) {
            coins -= 40;
            plots[2].unlocked = true;
            plots[2].stock = 4;
            soloAudio.win();
          }
        },
      },
      {
        label: "Hire Cashier (75c)",
        onDown: () => {
          if (!helperCashier && coins >= 75) {
            coins -= 75;
            helperCashier = true;
            soloAudio.win();
          }
        },
      },
    ],
    onKeyDown(k) { keys[k] = true; targetPt = null; },
    onKeyUp(k) { keys[k] = false; },
    onPointerDown(x, y) { targetPt = { x, y }; },
    onPointerMove(x, y) { if (targetPt) targetPt = { x, y }; },
    onPointerUp() { targetPt = null; },
    update(dt) {
      harvestCd = Math.max(0, harvestCd - dt);
      ringCd = Math.max(0, ringCd - dt);

      let dx = (keys.arrowright || keys.d || touch.right ? 1 : 0) - (keys.arrowleft || keys.a || touch.left ? 1 : 0);
      let dy = (keys.arrowdown || keys.s || touch.down ? 1 : 0) - (keys.arrowup || keys.w || touch.up ? 1 : 0);
      if (targetPt && dx === 0 && dy === 0) {
        const tx = targetPt.x - mx;
        const ty = targetPt.y - my;
        const d = Math.hypot(tx, ty);
        if (d > 8) {
          dx = tx / d;
          dy = ty / d;
        }
      }
      const len = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        mx = Math.max(40, Math.min(W - 40, mx + (dx / len) * 235 * dt));
        my = Math.max(45, Math.min(H - 40, my + (dy / len) * 235 * dt));
      }

      // Grow crops + harvest when monkey walks close
      for (const p of plots) {
        if (!p.unlocked) {
          if (Math.hypot(mx - p.x, my - p.y) < 50 && coins >= p.cost) {
            coins -= p.cost;
            p.unlocked = true;
            p.stock = 4;
            soloAudio.win();
          }
          continue;
        }
        if (p.stock < p.max) {
          p.grow += dt;
          if (p.grow > 2.2) {
            p.grow = 0;
            p.stock++;
          }
        }
        if (p.stock > 0 && carry.length < MAX_CARRY && harvestCd <= 0 && Math.hypot(mx - p.x, my - p.y) < 58) {
          p.stock--;
          carry.push(p.id);
          harvestCd = 0.24;
          soloAudio.jump();
        }
      }

      // Stock stands
      for (const st of stands) {
        if (st.kind === "dairy" && !plots[2].unlocked) continue;
        if (Math.hypot(mx - st.x, my - st.y) < 58 && st.items < st.max) {
          const idx = carry.indexOf(st.kind);
          if (idx >= 0) {
            carry.splice(idx, 1);
            st.items++;
            soloAudio.coin();
          }
        }
      }

      // Spawn shoppers
      spawnTimer -= dt;
      if (spawnTimer <= 0 && shoppers.length < 4) {
        spawnTimer = 2.8;
        const activeKinds = plots.filter((p) => p.unlocked).map((p) => p.id);
        const want = activeKinds[Math.floor(Math.random() * activeKinds.length)];
        shoppers.push({ x: 740, y: 420, want, state: "toShelf", waitTimer: 0 });
      }

      // Update shoppers
      for (let i = shoppers.length - 1; i >= 0; i--) {
        const s = shoppers[i];
        const stand = stands.find((st) => st.kind === s.want);
        if (s.state === "toShelf") {
          const tx = stand.x + 28;
          const ty = stand.y + 32;
          const d = Math.hypot(tx - s.x, ty - s.y);
          if (d > 6) {
            s.x += ((tx - s.x) / d) * 115 * dt;
            s.y += ((ty - s.y) / d) * 115 * dt;
          } else if (stand.items > 0) {
            stand.items--;
            s.state = "toCashier";
          }
        } else if (s.state === "toCashier") {
          const qSlot = shoppers.filter((x) => x.state === "toCashier").indexOf(s);
          const tx = cashPad.x - 42 - qSlot * 34;
          const ty = cashPad.y;
          const d = Math.hypot(tx - s.x, ty - s.y);
          if (d > 6) {
            s.x += ((tx - s.x) / d) * 125 * dt;
            s.y += ((ty - s.y) / d) * 125 * dt;
          } else if ((helperCashier || Math.hypot(mx - cashPad.x, my - cashPad.y) < 62) && ringCd <= 0) {
            const reward = s.want === "dairy" ? 18 : 10;
            coins += reward;
            totalEarned += reward;
            ringCd = 0.45;
            soloAudio.coin();
            s.state = "leaving";
          }
        } else {
          s.y += 160 * dt;
          if (s.y > H + 30) shoppers.splice(i, 1);
        }
      }

      return { score: totalEarned, stat: `💰 ${coins} Coins · Bag ${carry.length}/${MAX_CARRY}`, dead: false, msg: "" };
    },
    draw(ctx) {
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(0, 0, W, H);

      // Market checkered floor
      ctx.fillStyle = "#fde68a";
      for (let gx = 40; gx < W - 40; gx += 64) {
        for (let gy = 40; gy < H - 40; gy += 64) {
          ctx.fillRect(gx, gy, 32, 32);
        }
      }

      // Farm Plots
      for (const p of plots) {
        ctx.fillStyle = p.unlocked ? "#22c55e" : "#94a3b8";
        ctx.fillRect(p.x - 42, p.y - 36, 84, 72);
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x - 42, p.y - 36, 84, 72);
        ctx.fillStyle = "#111827";
        ctx.font = "bold 12px Inter, sans-serif";
        ctx.fillText(p.unlocked ? `${p.label} (${p.stock})` : `Unlock ${p.cost}c`, p.x - 36, p.y - 42);
        for (let i = 0; i < p.stock; i++) {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x - 22 + i * 15, p.y + 4, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Display Stands
      for (const st of stands) {
        if (st.kind === "dairy" && !plots[2].unlocked) continue;
        ctx.fillStyle = "#b45309";
        ctx.fillRect(st.x - 42, st.y - 28, 84, 56);
        ctx.fillStyle = "#111827";
        ctx.font = "bold 12px Inter, sans-serif";
        ctx.fillText(`${st.label}: ${st.items}`, st.x - 38, st.y - 34);
        for (let i = 0; i < st.items; i++) {
          ctx.fillStyle = st.color;
          ctx.fillRect(st.x - 32 + (i % 3) * 22, st.y - 16 + Math.floor(i / 3) * 20, 14, 14);
        }
      }

      // Register Counter
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cashPad.x - 38, cashPad.y - 44, 76, 88);
      ctx.strokeStyle = "#25221f";
      ctx.lineWidth = 3;
      ctx.strokeRect(cashPad.x - 38, cashPad.y - 44, 76, 88);
      ctx.fillStyle = "#111827";
      ctx.font = "bold 12px Inter, sans-serif";
      ctx.fillText(helperCashier ? "AUTO CASHIER" : "CASHIER", cashPad.x - 34, cashPad.y - 50);

      // Shoppers
      for (const s of shoppers) {
        ctx.fillStyle = s.want === "banana" ? "#ec4899" : s.want === "corn" ? "#8b5cf6" : "#0ea5e9";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px Inter, sans-serif";
        ctx.fillText(s.want[0].toUpperCase(), s.x - 4, s.y + 4);
      }

      // Monkey Manager
      ctx.fillStyle = "#92400e";
      ctx.beginPath();
      ctx.arc(mx, my, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(mx, my + 3, 10, 0, Math.PI * 2);
      ctx.fill();
      // Carried stack above monkey
      for (let i = 0; i < carry.length; i++) {
        ctx.fillStyle = carry[i] === "banana" ? "#facc15" : carry[i] === "corn" ? "#fde047" : "#93c5fd";
        ctx.fillRect(mx - 8, my - 28 - i * 10, 16, 8);
      }
    },
    reset,
  };
}
