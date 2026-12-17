import { H, soloAudio, W } from "./soloAudio";

/**
 * Trap Devil (Level Devil style):
 * Retro brown troll platformer where floors collapse, spikes pop out, and the exit door runs away!
 */
export function createTrapDevil() {
  const LEVELS = [
    {
      name: "Floor Betrayal",
      floors: [
        { x: 0, y: 360, w: 300, h: 100 },
        { x: 300, y: 360, w: 120, h: 100, trap: "fallOnApproach" },
        { x: 420, y: 360, w: 380, h: 100 },
      ],
      spikes: [{ x: 560, y: 360, w: 32, h: 28 }],
      door: { x: 720, y: 304 },
    },
    {
      name: "Sliding Spikes",
      floors: [{ x: 0, y: 360, w: 800, h: 100 }],
      spikes: [
        { x: 290, y: 360, w: 34, h: 30, slideX: 220 },
        { x: 540, y: 360, w: 34, h: 30, popOnNear: true },
      ],
      door: { x: 720, y: 304 },
    },
    {
      name: "Runaway Exit",
      floors: [
        { x: 0, y: 360, w: 280, h: 100 },
        { x: 340, y: 320, w: 140, h: 140 },
        { x: 540, y: 360, w: 260, h: 100 },
      ],
      spikes: [{ x: 400, y: 320, w: 32, h: 28 }],
      door: { x: 670, y: 304, fleeOnce: true },
    },
    {
      name: "Crushed Ceiling",
      floors: [
        { x: 0, y: 360, w: 360, h: 100 },
        { x: 420, y: 360, w: 380, h: 100 },
      ],
      spikes: [
        { x: 260, y: 120, w: 70, h: 34, dropOnNear: true },
        { x: 560, y: 360, w: 36, h: 30 },
      ],
      door: { x: 730, y: 304 },
    },
    {
      name: "Double Troll",
      floors: [
        { x: 0, y: 360, w: 210, h: 100 },
        { x: 210, y: 360, w: 95, h: 100, trap: "fallOnApproach" },
        { x: 365, y: 320, w: 135, h: 140 },
        { x: 560, y: 360, w: 240, h: 100 },
      ],
      spikes: [
        { x: 430, y: 320, w: 32, h: 28, slideX: 375 },
        { x: 620, y: 360, w: 34, h: 30, popOnNear: true },
      ],
      door: { x: 730, y: 304, fleeOnce: true },
    },
  ];

  let lvlIdx = 0;
  let deaths = 0;
  let cleared = 0;
  let px = 60;
  let py = 328;
  let vx = 0;
  let vy = 0;
  let grounded = false;
  let curFloors = [];
  let curSpikes = [];
  let curDoor = { x: 720, y: 304 };
  let gameWon = false;
  const keys = {};
  const touch = { left: false, right: false, jump: false };

  const loadLevel = (idx) => {
    lvlIdx = idx;
    const src = LEVELS[idx];
    px = 55;
    py = 328;
    vx = 0;
    vy = 0;
    grounded = false;
    curFloors = src.floors.map((f) => ({ ...f, triggered: false, oy: f.y }));
    curSpikes = src.spikes.map((s) => ({ ...s, hidden: Boolean(s.popOnNear), ox: s.x, oy: s.y }));
    curDoor = { ...src.door, fled: false };
  };
  loadLevel(0);

  const die = () => {
    deaths++;
    soloAudio.hit();
    loadLevel(lvlIdx);
  };

  return {
    tip: "Arrows / WASD: Run · Space / Up: Jump · Watch out for hidden floor traps & moving spikes!",
    controls: [
      { label: "◀ Left", onDown: () => { touch.left = true; }, onUp: () => { touch.left = false; } },
      { label: "▲ Jump", onDown: () => { touch.jump = true; }, onUp: () => { touch.jump = false; } },
      { label: "Right ▶", onDown: () => { touch.right = true; }, onUp: () => { touch.right = false; } },
    ],
    onKeyDown(k) { keys[k] = true; },
    onKeyUp(k) { keys[k] = false; },
    update(dt) {
      if (gameWon) {
        return { score: cleared * 250, stat: `Cleared All! Deaths ${deaths}`, dead: true, msg: `You Beat All ${LEVELS.length} Trap Levels! (${deaths} deaths)` };
      }
      const left = keys.arrowleft || keys.a || touch.left;
      const right = keys.arrowright || keys.d || touch.right;
      const jump = keys.arrowup || keys.w || keys[" "] || touch.jump;

      vx = (right ? 245 : 0) - (left ? 245 : 0);
      px = Math.max(8, Math.min(W - 36, px + vx * dt));

      if (jump && grounded) {
        vy = -515;
        grounded = false;
        soloAudio.jump();
      }
      vy += 1320 * dt;
      py += vy * dt;
      grounded = false;

      for (const f of curFloors) {
        if (f.trap === "fallOnApproach" && px + 28 > f.x - 10) f.triggered = true;
        if (f.triggered) f.y += 420 * dt;
        if (px + 24 > f.x && px + 4 < f.x + f.w && py + 32 >= f.y && py + 32 <= f.y + 24 && vy >= 0) {
          py = f.y - 32;
          vy = 0;
          grounded = true;
        }
      }

      for (const s of curSpikes) {
        if (s.popOnNear && Math.abs(px - s.x) < 75) s.hidden = false;
        if (s.slideX !== undefined && Math.abs(px - s.ox) < 120) {
          s.x += (s.slideX - s.x) * Math.min(1, 9 * dt);
        }
        if (s.dropOnNear && Math.abs(px - s.x) < 90) {
          s.y = Math.min(330, s.y + 520 * dt);
        }
        if (!s.hidden && px + 22 > s.x + 4 && px + 6 < s.x + s.w - 4 && py + 30 > s.y - s.h + 6 && py + 4 < s.y) {
          die();
          return { score: cleared * 250, stat: `Lvl ${lvlIdx + 1}/${LEVELS.length} · 💀 ${deaths}`, dead: false, msg: "" };
        }
      }

      if (curDoor.fleeOnce && !curDoor.fled && Math.abs(px - curDoor.x) < 75) {
        curDoor.fled = true;
        curDoor.x -= 170;
        soloAudio.cut();
      }

      if (py > H + 40) {
        die();
      } else if (Math.hypot(px - curDoor.x, py - curDoor.y) < 34) {
        cleared++;
        soloAudio.win();
        if (lvlIdx + 1 >= LEVELS.length) {
          gameWon = true;
        } else {
          loadLevel(lvlIdx + 1);
        }
      }

      return { score: cleared * 250, stat: `Lvl ${lvlIdx + 1}/${LEVELS.length} · 💀 ${deaths}`, dead: false, msg: "" };
    },
    draw(ctx) {
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#78350f";
      ctx.font = "bold 16px Inter, sans-serif";
      ctx.fillText(`Stage ${lvlIdx + 1}: ${LEVELS[lvlIdx].name}`, 20, 32);

      for (const f of curFloors) {
        ctx.fillStyle = f.triggered ? "#b45309" : "#78350f";
        ctx.fillRect(f.x, f.y, f.w, f.h);
      }

      for (const s of curSpikes) {
        if (s.hidden) continue;
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.w / 2, s.y - s.h);
        ctx.lineTo(s.x + s.w, s.y);
        ctx.closePath();
        ctx.fill();
      }

      // Exit Door
      ctx.fillStyle = "#111827";
      ctx.fillRect(curDoor.x, curDoor.y, 34, 56);
      ctx.fillStyle = "#ffda57";
      ctx.beginPath();
      ctx.arc(curDoor.x + 26, curDoor.y + 30, 4, 0, Math.PI * 2);
      ctx.fill();

      // Player cube character
      ctx.fillStyle = "#25221f";
      ctx.fillRect(px, py, 28, 32);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px + 6, py + 8, 5, 5);
      ctx.fillRect(px + 17, py + 8, 5, 5);
    },
    reset: () => {
      deaths = 0;
      cleared = 0;
      gameWon = false;
      loadLevel(0);
    },
  };
}
