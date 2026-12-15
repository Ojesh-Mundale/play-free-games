import { CANVAS_W, GROUND_Y, POWERUPS } from "./constants";
import { drawPowerupIcon } from "./dinoRenderer";

export function createObstacle(type, x, env, dist) {
  const difficulty = Math.min(1, dist / 3800);
  switch (type) {
    case "boulder":
      return {
        type,
        x,
        y: GROUND_Y - 26,
        r: 25,
        w: 50,
        h: 50,
        extraVx: 75 + difficulty * 55,
        rot: 0,
        actionHint: "JUMP",
      };
    case "fallingTree":
      return {
        type,
        x,
        y: GROUND_Y,
        w: 72,
        h: 95,
        angle: -0.15,
        triggered: false,
        highClear: Math.random() < 0.45,
        actionHint: "SLIDE / JUMP",
      };
    case "pterosaur": {
      const mid = Math.random() < 0.6;
      return {
        type,
        x,
        y: mid ? GROUND_Y - 56 : GROUND_Y - 122,
        w: 58,
        h: 28,
        extraVx: 55 + difficulty * 45,
        flap: Math.random() * 6,
        actionHint: mid ? "SLIDE!" : "STAY LOW / JUMP",
      };
    }
    case "lavaRiver":
      return {
        type,
        x,
        y: GROUND_Y,
        w: 112 + difficulty * 32,
        h: 110,
        isPit: true,
        actionHint: "LONG JUMP / GLIDE",
      };
    case "collapsingBridge":
      return {
        type,
        x,
        y: GROUND_Y - 34,
        w: 128,
        h: 18,
        isPlatform: true,
        hasPitBelow: true,
        collapseTimer: -1,
        collapsed: false,
        fallY: 0,
        actionHint: "KEEP MOVING!",
      };
    case "quicksand":
      return {
        type,
        x,
        y: GROUND_Y,
        w: 118,
        h: 36,
        isQuicksand: true,
        actionHint: "JUMP OUT!",
      };
    case "movingPlatform":
      return {
        type,
        x,
        y: GROUND_Y - 82,
        baseY: GROUND_Y - 82,
        w: 108,
        h: 18,
        isPlatform: true,
        hasPitBelow: true,
        phase: Math.random() * Math.PI * 2,
        ampY: 28,
        actionHint: "TIME LANDING",
      };
    case "fallingCoconut":
      return {
        type,
        x,
        y: 88,
        startY: 88,
        w: 28,
        h: 28,
        r: 14,
        vy: 0,
        dropped: false,
        landed: false,
        actionHint: "WATCH SHADOW",
      };
    case "electricFence":
      return {
        type,
        x,
        y: GROUND_Y - 96,
        w: 36,
        h: 96,
        highGap: Math.random() < 0.5,
        phase: Math.random() * 3,
        active: true,
        actionHint: "TIME PULSE / SLIDE",
      };
    case "windmill":
      return {
        type,
        x,
        y: GROUND_Y - 84,
        w: 94,
        h: 94,
        angle: Math.random() * Math.PI,
        bladeLen: 56,
        actionHint: "TIME BLADES",
      };
    case "giantMushroom":
      return {
        type,
        x,
        y: GROUND_Y - 46,
        w: 66,
        h: 46,
        isBouncer: true,
        bounceSquash: 0,
        actionHint: "BOUNCE!",
      };
    case "waterfall":
      return {
        type,
        x,
        y: 0,
        w: 58,
        h: GROUND_Y,
        isWaterfall: true,
        actionHint: "GLIDE / JUMP",
      };
    case "icicle":
      return {
        type,
        x,
        y: 26,
        w: 26,
        h: 58,
        vy: 0,
        dropped: false,
        shattered: false,
        actionHint: "DODGE DROP",
      };
    case "meteor":
      return {
        type,
        x,
        y: -40,
        w: 44,
        h: 44,
        vy: 0,
        impacted: false,
        shockR: 0,
        actionHint: "JUMP SHOCKWAVE",
      };
    case "vine":
      return {
        type,
        x,
        y: 40,
        w: 32,
        h: 280,
        phase: Math.random() * Math.PI * 2,
        len: 300,
        actionHint: "SLIDE / TIME",
      };
    case "rollingLog":
      return {
        type,
        x,
        y: GROUND_Y - 22,
        r: 22,
        w: 44,
        h: 44,
        extraVx: 105 + difficulty * 60,
        rot: 0,
        actionHint: "EARLY JUMP",
      };
    case "crumblingEdge":
      return {
        type,
        x,
        y: GROUND_Y,
        w: 112,
        h: 110,
        lipW: 44,
        crumbleTimer: -1,
        crumbled: false,
        isPit: true,
        actionHint: "JUMP EARLY!",
      };
    case "geyser":
      return {
        type,
        x,
        y: GROUND_Y,
        w: 44,
        h: 160,
        timer: Math.random() * 2.2,
        erupting: false,
        actionHint: "WAIT STEAM!",
      };
    case "tornado":
      return {
        type,
        x,
        y: GROUND_Y - 145,
        w: 58,
        h: 145,
        extraVx: 30,
        phase: 0,
        actionHint: "GLIDE / DODGE",
      };
    case "giantFootstep":
      return {
        type,
        x,
        y: -160,
        w: 84,
        h: 140,
        cycle: 0,
        stomped: false,
        actionHint: "WATCH STOMP!",
      };
    case "caveCeiling":
      return {
        type,
        x,
        y: 0,
        w: 112,
        h: GROUND_Y - 46, // Leaves 46px clearance -> MUST SLIDE!
        osc: Math.random() * 6,
        actionHint: "SLIDE UNDER!",
      };
    case "flippingPlatform":
      return {
        type,
        x,
        y: GROUND_Y - 56,
        w: 112,
        h: 18,
        isPlatform: true,
        hasPitBelow: true,
        cycle: Math.random() * 2.4,
        solid: true,
        actionHint: "TIMED STEP",
      };
    case "waterCurrent":
      return {
        type,
        x,
        y: GROUND_Y - 12,
        w: 130,
        h: 26,
        isCurrent: true,
        actionHint: "JUMP CURRENT",
      };
    case "croc":
      return {
        type,
        x,
        y: GROUND_Y + 6,
        w: 62,
        h: 34,
        vy: 0,
        leaped: false,
        actionHint: "LEAP OVER!",
      };
    case "disappearingIsland":
      return {
        type,
        x,
        y: GROUND_Y - 62,
        w: 108,
        h: 22,
        isPlatform: true,
        hasPitBelow: true,
        stepTimer: -1,
        gone: false,
        actionHint: "QUICK HOP!",
      };
    default:
      return {
        type: "boulder",
        x,
        y: GROUND_Y - 24,
        r: 24,
        w: 48,
        h: 48,
        extraVx: 70,
        rot: 0,
        actionHint: "JUMP",
      };
  }
}

export function spawnSequence(state) {
  const { env, dist } = state;
  const pool = env.obstaclePool;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const baseX = CANVAS_W + 90;
  const obs = createObstacle(pick, baseX, env, dist);
  state.obstacles.push(obs);

  // Add rewarding coin arcs & occasional eggs / power-ups above or past obstacle
  const arcX = obs.x + (obs.w || 40) * 0.5;
  const arcCount = state.weatherId === "rainbow" ? 7 : 5;
  const arcBaseY =
    obs.type === "caveCeiling"
      ? GROUND_Y - 22
      : obs.isPlatform
        ? obs.y - 44
        : GROUND_Y - 108;

  for (let i = 0; i < arcCount; i++) {
    const t = (i / Math.max(1, arcCount - 1)) * Math.PI;
    const cy = obs.type === "caveCeiling" ? GROUND_Y - 22 : arcBaseY - Math.sin(t) * 44;
    state.collectibles.push({
      kind: "coin",
      x: arcX - 55 + i * 28,
      y: cy,
      r: 11,
      bob: i * 0.6,
    });
  }

  // Dinosaur egg spawn (~14% chance)
  if (Math.random() < 0.14) {
    state.collectibles.push({
      kind: "egg",
      x: arcX + 120,
      y: GROUND_Y - 96,
      r: 14,
      bob: 0,
    });
  }

  // Illustrated Power-Up spawn (~22% chance)
  if (Math.random() < 0.22) {
    const p = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    state.collectibles.push({
      kind: "powerup",
      powerId: p.id,
      name: p.name,
      color: p.color,
      x: arcX + 145,
      y: GROUND_Y - (Math.random() < 0.5 ? 58 : 124),
      r: 18,
      bob: Math.random() * 4,
    });
  }

  // Survivable gap calculation scaled by current speed + obstacle width
  const widthFactor = (obs.w || 60) + (obs.hasPitBelow ? 80 : 0);
  const reactionGap = 275 + state.speed * 0.34;
  return widthFactor + reactionGap + Math.random() * 110;
}

export function updateObstacle(obs, dt, speed, dino, state) {
  obs.x -= (speed + (obs.extraVx || 0)) * dt;

  switch (obs.type) {
    case "boulder":
    case "rollingLog":
      obs.rot -= ((speed + (obs.extraVx || 0)) * dt) / (obs.r || 24);
      break;
    case "fallingTree":
      if (!obs.triggered && obs.x < dino.x + 290) obs.triggered = true;
      if (obs.triggered && obs.angle < 1.48) {
        obs.angle = Math.min(1.48, obs.angle + dt * 2.5);
      }
      break;
    case "pterosaur":
      obs.flap += dt * 11;
      break;
    case "collapsingBridge":
      if (obs.collapseTimer > 0) {
        obs.collapseTimer -= dt;
        if (obs.collapseTimer <= 0) obs.collapsed = true;
      }
      if (obs.collapsed) obs.fallY += 380 * dt;
      break;
    case "movingPlatform":
      obs.phase += dt * 2.2;
      obs.y = obs.baseY + Math.sin(obs.phase) * obs.ampY;
      break;
    case "fallingCoconut":
      if (!obs.dropped && obs.x < dino.x + 215) obs.dropped = true;
      if (obs.dropped && !obs.landed) {
        obs.vy += 980 * dt;
        obs.y += obs.vy * dt;
        if (obs.y >= GROUND_Y - 14) {
          obs.y = GROUND_Y - 14;
          obs.landed = true;
        }
      }
      break;
    case "electricFence":
      obs.phase += dt;
      obs.active = Math.sin(obs.phase * 2.6) > -0.35;
      break;
    case "windmill":
      obs.angle += dt * 2.4;
      break;
    case "giantMushroom":
      if (obs.bounceSquash > 0) obs.bounceSquash = Math.max(0, obs.bounceSquash - dt * 4);
      break;
    case "icicle":
      if (!obs.dropped && obs.x < dino.x + 200) obs.dropped = true;
      if (obs.dropped && !obs.shattered) {
        obs.vy += 1060 * dt;
        obs.y += obs.vy * dt;
        if (obs.y >= GROUND_Y - obs.h) {
          obs.y = GROUND_Y - obs.h;
          obs.shattered = true;
        }
      }
      break;
    case "meteor":
      if (!obs.impacted && obs.x < dino.x + 320) {
        obs.vy += 1100 * dt;
        obs.y += obs.vy * dt;
        if (obs.y >= GROUND_Y - 22) {
          obs.y = GROUND_Y - 22;
          obs.impacted = true;
          state.shake = Math.max(state.shake, 7);
        }
      } else if (obs.impacted) {
        obs.shockR = Math.min(115, obs.shockR + dt * 210);
      }
      break;
    case "vine":
      obs.phase += dt * 2.6;
      break;
    case "crumblingEdge":
      if (obs.crumbleTimer > 0) {
        obs.crumbleTimer -= dt;
        if (obs.crumbleTimer <= 0) obs.crumbled = true;
      }
      break;
    case "geyser":
      obs.timer = (obs.timer + dt) % 2.4;
      obs.erupting = obs.timer > 1.35;
      break;
    case "tornado":
      obs.phase += dt * 12;
      break;
    case "giantFootstep":
      if (obs.x < dino.x + 270) {
        obs.cycle += dt;
        if (obs.cycle > 0.45 && obs.cycle < 1.15) {
          obs.y = Math.min(GROUND_Y - obs.h, obs.y + 1200 * dt);
          if (!obs.stomped && obs.y >= GROUND_Y - obs.h) {
            obs.stomped = true;
            state.shake = Math.max(state.shake, 9);
          }
        } else if (obs.cycle >= 1.15) {
          obs.y = Math.max(-160, obs.y - 420 * dt);
        }
      }
      break;
    case "caveCeiling":
      obs.osc += dt * 3;
      break;
    case "flippingPlatform":
      obs.cycle = (obs.cycle + dt) % 2.4;
      obs.solid = obs.cycle < 1.55;
      break;
    case "croc":
      if (!obs.leaped && obs.x < dino.x + 190) {
        obs.leaped = true;
        obs.vy = -440;
      }
      if (obs.leaped) {
        obs.vy += 980 * dt;
        obs.y = Math.min(GROUND_Y + 6, obs.y + obs.vy * dt);
      }
      break;
    case "disappearingIsland":
      if (obs.stepTimer > 0) {
        obs.stepTimer -= dt;
        if (obs.stepTimer <= 0) obs.gone = true;
      }
      break;
    default:
      break;
  }
}

export function drawObstacle(ctx, obs, time) {
  ctx.save();
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 2.6;

  // Draw hazard pit beneath elevated platforms or standalone pits
  if (obs.isPit || obs.hasPitBelow) {
    const pitX = obs.type === "crumblingEdge" && !obs.crumbled ? obs.x + obs.lipW : obs.x;
    const pitW = obs.type === "crumblingEdge" && !obs.crumbled ? obs.w - obs.lipW : obs.w;
    ctx.fillStyle = obs.type === "lavaRiver" ? "#ff4d2e" : "#1c1917";
    ctx.fillRect(pitX, GROUND_Y, pitW, 120);
    if (obs.type === "lavaRiver" || obs.hasPitBelow) {
      ctx.fillStyle = "#ffaa2b";
      for (let bx = pitX + 10; bx < pitX + pitW - 10; bx += 22) {
        const by = GROUND_Y + 12 + Math.sin(time * 7 + bx) * 4;
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (obs.type === "crumblingEdge" && !obs.crumbled) {
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(obs.x, GROUND_Y, obs.lipW, 18);
      ctx.strokeRect(obs.x, GROUND_Y, obs.lipW, 18);
    }
  }

  switch (obs.type) {
    case "boulder": {
      ctx.translate(obs.x + obs.r, obs.y);
      ctx.rotate(obs.rot);
      ctx.fillStyle = "#8c8279";
      ctx.beginPath();
      ctx.arc(0, 0, obs.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#57534e";
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(4, 2);
      ctx.lineTo(-4, 14);
      ctx.stroke();
      break;
    }
    case "fallingTree": {
      ctx.translate(obs.x + 12, GROUND_Y);
      ctx.rotate(obs.angle);
      ctx.fillStyle = "#85583a";
      ctx.beginPath();
      ctx.roundRect(-8, -90, 16, 90, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#48bb78";
      ctx.beginPath();
      ctx.arc(0, -92, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "pterosaur": {
      const wing = Math.sin(obs.flap) * 14;
      ctx.translate(obs.x + 28, obs.y + 14);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(0, -8);
      ctx.lineTo(26, 2);
      ctx.lineTo(4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wings
      ctx.fillStyle = "#fda4af";
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(4, -22 + wing);
      ctx.lineTo(14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "collapsingBridge": {
      if (obs.fallY < 130) {
        const jx = obs.collapseTimer > 0 ? Math.sin(time * 48) * 3 : 0;
        ctx.fillStyle = "#b4693e";
        ctx.beginPath();
        ctx.roundRect(obs.x + jx, obs.y + obs.fallY, obs.w, obs.h, 5);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "quicksand": {
      ctx.fillStyle = "#d99f59";
      ctx.fillRect(obs.x, GROUND_Y - 2, obs.w, 34);
      ctx.strokeStyle = "#9a5b25";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(obs.x + 20 + i * 26, GROUND_Y + 8, 12, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case "movingPlatform": {
      ctx.fillStyle = "#7ff0c7";
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 7);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "fallingCoconut": {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(obs.x + 14, GROUND_Y + 2, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6f4e37";
      ctx.beginPath();
      ctx.arc(obs.x + 14, obs.y + 14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "electricFence": {
      ctx.fillStyle = "#64748b";
      ctx.fillRect(obs.x, obs.y, 8, obs.h);
      ctx.fillRect(obs.x + obs.w - 8, obs.y, 8, obs.h);
      ctx.strokeRect(obs.x, obs.y, 8, obs.h);
      ctx.strokeRect(obs.x + obs.w - 8, obs.y, 8, obs.h);
      if (obs.active) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        const startY = obs.highGap ? obs.y + 8 : obs.y + 38;
        ctx.beginPath();
        ctx.moveTo(obs.x + 4, startY);
        ctx.lineTo(obs.x + obs.w * 0.5, startY + 8);
        ctx.lineTo(obs.x + obs.w - 4, startY);
        ctx.stroke();
      }
      break;
    }
    case "windmill": {
      const cx = obs.x + 47;
      const cy = obs.y + 42;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - 6, cy, 12, GROUND_Y - cy);
      ctx.strokeRect(cx - 6, cy, 12, GROUND_Y - cy);
      ctx.translate(cx, cy);
      ctx.rotate(obs.angle);
      ctx.fillStyle = "#ffda57";
      for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.roundRect(-7, -obs.bladeLen, 14, obs.bladeLen * 2, 5);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "giantMushroom": {
      const sy = 1 - obs.bounceSquash * 0.35;
      ctx.translate(obs.x + 33, GROUND_Y);
      ctx.scale(1 + obs.bounceSquash * 0.25, sy);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-11, -30, 22, 30);
      ctx.strokeRect(-11, -30, 22, 30);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, -30, 32, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath();
      ctx.arc(-14, -42, 6, 0, Math.PI * 2);
      ctx.arc(10, -46, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "waterfall": {
      ctx.fillStyle = "rgba(56, 189, 248, 0.58)";
      ctx.fillRect(obs.x, 0, obs.w, GROUND_Y);
      ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
      for (let i = 0; i < 6; i++) {
        const wy = ((time * 360 + i * 75) % GROUND_Y);
        ctx.fillRect(obs.x + 8 + (i % 3) * 16, wy, 5, 24);
      }
      break;
    }
    case "icicle": {
      ctx.fillStyle = "#bae6fd";
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y);
      ctx.lineTo(obs.x + obs.w, obs.y);
      ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "meteor": {
      ctx.fillStyle = "#ff6b35";
      ctx.beginPath();
      ctx.arc(obs.x + 22, obs.y + 22, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (obs.impacted && obs.shockR < 110) {
        ctx.strokeStyle = "#ffda57";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(obs.x + 22, GROUND_Y, obs.shockR, 12, 0, Math.PI, 0);
        ctx.stroke();
      }
      break;
    }
    case "vine": {
      const tipX = obs.x + 16 + Math.sin(obs.phase) * 70;
      const tipY = 300;
      ctx.strokeStyle = "#2f855a";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(obs.x + 16, 0);
      ctx.quadraticCurveTo(obs.x + 16, 140, tipX, tipY);
      ctx.stroke();
      ctx.fillStyle = "#68d391";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "rollingLog": {
      ctx.translate(obs.x + 22, obs.y);
      ctx.rotate(obs.rot);
      ctx.fillStyle = "#925e37";
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e7c697";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "crumblingEdge": {
      // Pit + crumbling ledge already drawn above
      break;
    }
    case "geyser": {
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.moveTo(obs.x, GROUND_Y);
      ctx.lineTo(obs.x + 12, GROUND_Y - 14);
      ctx.lineTo(obs.x + obs.w - 12, GROUND_Y - 14);
      ctx.lineTo(obs.x + obs.w, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (obs.erupting) {
        ctx.fillStyle = "rgba(125, 211, 252, 0.85)";
        ctx.fillRect(obs.x + 10, GROUND_Y - 155, obs.w - 20, 145);
      } else if (obs.timer > 0.75) {
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(obs.x + obs.w / 2, GROUND_Y - 26 - Math.sin(time * 20) * 5, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "tornado": {
      ctx.fillStyle = "rgba(203, 213, 225, 0.78)";
      for (let i = 0; i < 6; i++) {
        const w = 58 - i * 7;
        const ox = Math.sin(obs.phase + i) * 7;
        ctx.beginPath();
        ctx.ellipse(obs.x + 29 + ox, GROUND_Y - 130 + i * 24, w / 2, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "giantFootstep": {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(obs.x + 42, GROUND_Y + 2, 42, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6b705c";
      ctx.beginPath();
      ctx.roundRect(obs.x + 8, obs.y, 68, obs.h, 12);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "caveCeiling": {
      const yOff = Math.sin(obs.osc) * 6;
      ctx.fillStyle = "#4c3b6e";
      ctx.beginPath();
      ctx.roundRect(obs.x, -8, obs.w, obs.h + yOff, 10);
      ctx.fill();
      ctx.stroke();
      // Warning arrow badge
      ctx.fillStyle = "#ffda57";
      ctx.font = "900 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SLIDE ↓", obs.x + obs.w / 2, obs.h + yOff - 14);
      break;
    }
    case "flippingPlatform": {
      ctx.globalAlpha = obs.solid ? 1 : 0.35;
      ctx.fillStyle = obs.solid ? "#ffda57" : "#94a3b8";
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.solid ? obs.h : 7, 5);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "waterCurrent": {
      ctx.fillStyle = "#0ea5e9";
      ctx.fillRect(obs.x, GROUND_Y - 6, obs.w, 16);
      ctx.strokeStyle = "#e0f2fe";
      for (let i = 0; i < 4; i++) {
        const ax = obs.x + 20 + i * 28 - ((time * 70) % 24);
        ctx.beginPath();
        ctx.moveTo(ax + 10, GROUND_Y);
        ctx.lineTo(ax, GROUND_Y + 4);
        ctx.lineTo(ax + 10, GROUND_Y + 8);
        ctx.stroke();
      }
      break;
    }
    case "croc": {
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(obs.x - 6, GROUND_Y - 4, obs.w + 12, 22);
      ctx.fillStyle = "#4d7c0f";
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y - 24, obs.w, 26, 8);
      ctx.fill();
      ctx.stroke();
      // Teeth
      ctx.fillStyle = "#fffaf2";
      ctx.fillRect(obs.x + 8, obs.y - 8, 6, 6);
      ctx.fillRect(obs.x + 20, obs.y - 8, 6, 6);
      break;
    }
    case "disappearingIsland": {
      if (!obs.gone) {
        if (obs.stepTimer > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
        ctx.fillStyle = "#a1edcf";
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    default:
      break;
  }

  ctx.restore();
}

export function drawCollectible(ctx, item, time) {
  const y = item.y + Math.sin(time * 5 + item.bob) * 5;
  ctx.save();
  if (item.kind === "coin") {
    ctx.fillStyle = "#ffda57";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(item.x, y, item.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff8dc";
    ctx.fillRect(item.x - 2, y - 5, 4, 10);
  } else if (item.kind === "egg") {
    ctx.fillStyle = "#7ff0c7";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(item.x, y, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff7a2f";
    ctx.beginPath();
    ctx.arc(item.x - 3, y - 3, 3, 0, Math.PI * 2);
    ctx.arc(item.x + 4, y + 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "powerup") {
    ctx.fillStyle = "#fffaf2";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(item.x, y, item.r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPowerupIcon(ctx, item.powerId, item.x, y, item.r - 2, time);
  }
  ctx.restore();
}

export function getObstacleHazardBox(obs) {
  switch (obs.type) {
    case "boulder":
    case "rollingLog":
      return { x: obs.x + 6, y: obs.y - obs.r + 5, w: obs.r * 2 - 12, h: obs.r * 2 - 8 };
    case "fallingTree":
      return obs.angle > 0.7
        ? { x: obs.x + 12, y: GROUND_Y - 26, w: 68, h: 24 }
        : { x: obs.x + 4, y: GROUND_Y - 82, w: 18, h: 82 };
    case "pterosaur":
      return { x: obs.x + 6, y: obs.y + 4, w: 46, h: 22 };
    case "lavaRiver":
      return { x: obs.x + 10, y: GROUND_Y + 4, w: obs.w - 20, h: 80 };
    case "crumblingEdge":
      return {
        x: obs.crumbled ? obs.x + 8 : obs.x + obs.lipW + 8,
        y: GROUND_Y + 4,
        w: obs.crumbled ? obs.w - 16 : obs.w - obs.lipW - 16,
        h: 80,
      };
    case "collapsingBridge":
    case "movingPlatform":
    case "flippingPlatform":
    case "disappearingIsland":
      return { x: obs.x + 10, y: GROUND_Y + 6, w: obs.w - 20, h: 80 };
    case "fallingCoconut":
      return { x: obs.x + 2, y: obs.y + 2, w: 24, h: 24 };
    case "electricFence":
      if (!obs.active) return null;
      return obs.highGap
        ? { x: obs.x + 2, y: obs.y, w: obs.w - 4, h: 52 }
        : { x: obs.x + 2, y: obs.y + 32, w: obs.w - 4, h: 64 };
    case "windmill": {
      const cx = obs.x + 47;
      const cy = obs.y + 42;
      const tipX = cx + Math.cos(obs.angle) * obs.bladeLen;
      const tipY = cy + Math.sin(obs.angle) * obs.bladeLen;
      return { x: Math.min(cx, tipX) - 10, y: Math.min(cy, tipY) - 10, w: Math.abs(tipX - cx) + 20, h: Math.abs(tipY - cy) + 20 };
    }
    case "icicle":
      return obs.shattered ? null : { x: obs.x + 3, y: obs.y + 4, w: obs.w - 6, h: obs.h - 6 };
    case "meteor":
      if (!obs.impacted) return { x: obs.x + 6, y: obs.y + 6, w: 32, h: 32 };
      if (obs.shockR < 105) return { x: obs.x + 22 - obs.shockR, y: GROUND_Y - 16, w: obs.shockR * 2, h: 16 };
      return null;
    case "vine": {
      const tipX = obs.x + 16 + Math.sin(obs.phase) * 70;
      return { x: tipX - 14, y: 265, w: 28, h: 48 };
    }
    case "geyser":
      return obs.erupting ? { x: obs.x + 10, y: GROUND_Y - 145, w: obs.w - 20, h: 145 } : null;
    case "tornado":
      return { x: obs.x + 14, y: GROUND_Y - 125, w: 30, h: 125 };
    case "giantFootstep":
      return obs.y > -40 ? { x: obs.x + 12, y: obs.y + 10, w: 60, h: obs.h - 10 } : null;
    case "caveCeiling":
      return { x: obs.x + 6, y: 0, w: obs.w - 12, h: obs.h };
    case "croc":
      return { x: obs.x + 6, y: obs.y - 22, w: obs.w - 12, h: 24 };
    default:
      return null;
  }
}
