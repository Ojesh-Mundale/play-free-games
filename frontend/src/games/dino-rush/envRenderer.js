import { CANVAS_W, CANVAS_H, GROUND_Y } from "./constants";

function drawParallaxHills(ctx, offset, baseY, amp, freq, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H);
  for (let x = 0; x <= CANVAS_W + 40; x += 40) {
    const wx = x + offset;
    const y =
      baseY +
      Math.sin(wx * freq) * amp +
      Math.cos(wx * freq * 0.53) * (amp * 0.45);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

export function drawEnvironmentAndWeather(ctx, state) {
  const { env, weatherId, time, dist, weatherProgress } = state;

  // Sky gradient (shifted dynamically during sunrise/sunset/night/thunder)
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (weatherId === "sunset") {
    sky.addColorStop(0, "#ff6b6b");
    sky.addColorStop(0.5, "#ffa94d");
    sky.addColorStop(1, "#ffe066");
  } else if (weatherId === "night") {
    sky.addColorStop(0, "#0b1026");
    sky.addColorStop(1, "#26285a");
  } else if (weatherId === "thunder") {
    sky.addColorStop(0, "#1f2437");
    sky.addColorStop(1, "#4a5568");
  } else {
    sky.addColorStop(0, env.skyTop);
    sky.addColorStop(1, env.skyBottom);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Rainbow bonus arc
  if (weatherId === "rainbow") {
    const rainbowCols = [
      "rgba(255,90,95,0.45)",
      "rgba(255,159,28,0.45)",
      "rgba(255,218,87,0.45)",
      "rgba(127,240,199,0.45)",
      "rgba(130,191,255,0.45)",
      "rgba(181,151,255,0.45)",
    ];
    rainbowCols.forEach((c, idx) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(CANVAS_W * 0.55, GROUND_Y + 20, 290 - idx * 10, Math.PI, 0);
      ctx.stroke();
    });
  }

  // Sun / Moon / Space Planets
  if (env.id === "space") {
    for (let i = 0; i < 45; i++) {
      const sx = ((i * 197 - dist * 1.6) % CANVAS_W + CANVAS_W) % CANVAS_W;
      const sy = (i * 89) % (GROUND_Y - 40);
      ctx.fillStyle = i % 3 === 0 ? "#72efdd" : "#fffaf2";
      ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
    }
    // Ringed planet
    ctx.save();
    ctx.fillStyle = "#ff9f1c";
    ctx.beginPath();
    ctx.arc(730, 118, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(730, 118, 72, 16, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (weatherId === "night" || env.id === "neon") {
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 173 - dist * 0.9) % CANVAS_W + CANVAS_W) % CANVAS_W;
      const sy = (i * 67) % 210;
      ctx.fillStyle = `rgba(255,255,240,${0.4 + 0.5 * Math.sin(time * 3 + i)})`;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(790, 92, 30, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sunY = weatherId === "sunset" ? 210 - Math.sin(weatherProgress * Math.PI) * 50 : 96;
    ctx.fillStyle = weatherId === "sunset" ? "#ff595e" : "rgba(255, 243, 176, 0.9)";
    ctx.beginPath();
    ctx.arc(780, sunY, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far parallax mountains / skyline / cave ceiling
  if (env.id === "neon") {
    // Cyberpunk skyline
    ctx.fillStyle = env.farHill;
    for (let i = 0; i < 16; i++) {
      const bx = (((i * 95 - dist * 1.6) % (CANVAS_W + 120)) + CANVAS_W + 120) % (CANVAS_W + 120) - 90;
      const bh = 110 + ((i * 53) % 140);
      ctx.fillRect(bx, GROUND_Y - bh, 72, bh);
      ctx.fillStyle = i % 2 === 0 ? "#00f5d4" : "#ff4ecd";
      ctx.fillRect(bx + 12, GROUND_Y - bh + 18, 48, 6);
      ctx.fillStyle = env.farHill;
    }
  } else {
    drawParallaxHills(ctx, dist * 1.4, 290, 44, 0.0055, env.farHill);
  }

  // Mid-ground biome silhouettes
  drawParallaxHills(ctx, dist * 2.8, 345, 26, 0.009, env.midHill);

  // Biome-specific mid decorations
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const px = (((i * 170 - dist * 4.5) % (CANVAS_W + 140)) + CANVAS_W + 140) % (CANVAS_W + 140) - 70;
    if (env.id === "jungle" || env.id === "rainforest") {
      // Palm / fern silhouettes
      ctx.fillStyle = "#22664d";
      ctx.fillRect(px - 4, GROUND_Y - 76, 8, 76);
      ctx.beginPath();
      ctx.ellipse(px - 16, GROUND_Y - 76, 20, 7, -0.35, 0, Math.PI * 2);
      ctx.ellipse(px + 16, GROUND_Y - 76, 20, 7, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (env.id === "canyon") {
      // Saguaro cactus
      ctx.fillStyle = "#5b8e3e";
      ctx.beginPath();
      ctx.roundRect(px - 5, GROUND_Y - 62, 10, 62, 5);
      ctx.roundRect(px - 16, GROUND_Y - 46, 12, 7, 3);
      ctx.roundRect(px - 16, GROUND_Y - 56, 7, 16, 3);
      ctx.fill();
    } else if (env.id === "frozen") {
      // Pine trees
      ctx.fillStyle = "#4875a3";
      ctx.beginPath();
      ctx.moveTo(px, GROUND_Y - 78);
      ctx.lineTo(px - 22, GROUND_Y - 12);
      ctx.lineTo(px + 22, GROUND_Y - 12);
      ctx.closePath();
      ctx.fill();
    } else if (env.id === "caves") {
      // Glowing crystal stalactites & background pillars
      ctx.fillStyle = i % 2 === 0 ? "#72efdd" : "#b597ff";
      ctx.beginPath();
      ctx.moveTo(px - 12, 0);
      ctx.lineTo(px, 58 + (i % 3) * 18);
      ctx.lineTo(px + 12, 0);
      ctx.closePath();
      ctx.fill();
    } else if (env.id === "ruins") {
      // Broken ancient columns
      ctx.fillStyle = "#9aa5b1";
      ctx.fillRect(px - 10, GROUND_Y - 64, 20, 64);
      ctx.fillRect(px - 14, GROUND_Y - 68, 28, 7);
    } else if (env.id === "islands") {
      // Floating cloud tufts
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(px, 140 + (i % 3) * 35, 24, 0, Math.PI * 2);
      ctx.arc(px + 22, 145 + (i % 3) * 35, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Ground track
  if (env.id === "islands") {
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(0, GROUND_Y + 42, CANVAS_W, CANVAS_H - GROUND_Y);
  }
  ctx.fillStyle = env.groundBody;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = weatherId === "snow" ? "#f0f9ff" : env.groundTop;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, 16);
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_W, GROUND_Y);
  ctx.stroke();

  // Scrolling ground detail dashes
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  const dashStep = 56;
  const dashShift = (dist * 10) % dashStep;
  for (let x = -dashShift; x < CANVAS_W; x += dashStep) {
    ctx.fillRect(x, GROUND_Y + 26, 22, 5);
  }

  // Rain puddles
  if (state.puddles?.length) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.72)";
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 2;
    for (const pud of state.puddles) {
      ctx.beginPath();
      ctx.ellipse(pud.x, GROUND_Y + 5, pud.w / 2, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function drawWeatherOverlay(ctx, state) {
  const { weatherId, time, windForce, lightningFlash, thunderZones, meteorStrikes } = state;

  if (weatherId === "rain" || weatherId === "thunder") {
    ctx.save();
    ctx.strokeStyle = "rgba(186, 230, 253, 0.72)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 73 + time * 420) % (CANVAS_W + 80)) - 40;
      const ry = ((i * 137 + time * 720) % CANVAS_H);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Thunderstorm warning zones & bolt strikes
  if (thunderZones?.length) {
    for (const tz of thunderZones) {
      ctx.save();
      if (tz.timer > 0.35) {
        ctx.fillStyle = "rgba(255, 218, 87, 0.25)";
        ctx.fillRect(tz.x - 24, 0, 48, GROUND_Y);
        ctx.fillStyle = "#ffda57";
        ctx.font = "900 18px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⚡!", tz.x, 78);
      } else {
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(tz.x, 0);
        ctx.lineTo(tz.x - 16, 150);
        ctx.lineTo(tz.x + 14, 290);
        ctx.lineTo(tz.x, GROUND_Y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (weatherId === "snow") {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    for (let i = 0; i < 55; i++) {
      const sx = ((i * 97 + Math.sin(time * 2 + i) * 28) % CANVAS_W + CANVAS_W) % CANVAS_W;
      const sy = ((i * 61 + time * 95) % GROUND_Y);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (weatherId === "sandstorm") {
    ctx.save();
    ctx.fillStyle = "rgba(217, 119, 6, 0.24)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = "rgba(254, 215, 170, 0.65)";
    for (let i = 0; i < 50; i++) {
      const sx = (((i * 113 - time * 640) % CANVAS_W) + CANVAS_W) % CANVAS_W;
      const sy = (i * 57) % CANVAS_H;
      ctx.fillRect(sx, sy, 14, 2.5);
    }
    ctx.restore();
  }

  if (weatherId === "fog") {
    const fogGrad = ctx.createLinearGradient(120, 0, CANVAS_W, 0);
    fogGrad.addColorStop(0, "rgba(226, 232, 240, 0.05)");
    fogGrad.addColorStop(0.45, "rgba(226, 232, 240, 0.58)");
    fogGrad.addColorStop(1, "rgba(226, 232, 240, 0.88)");
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  if (weatherId === "wind") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.48)";
    ctx.lineWidth = 2.2;
    const dir = windForce >= 0 ? 1 : -1;
    for (let i = 0; i < 14; i++) {
      const wx = (((i * 150 + time * 480 * dir) % CANVAS_W) + CANVAS_W) % CANVAS_W;
      const wy = 70 + (i * 29) % 310;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 48 * dir, wy - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Meteor shower streaks & target warnings
  if (meteorStrikes?.length) {
    for (const ms of meteorStrikes) {
      ctx.save();
      if (ms.y < GROUND_Y) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
        ctx.beginPath();
        ctx.ellipse(ms.x, GROUND_Y, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ff7a2f";
        ctx.beginPath();
        ctx.arc(ms.x, ms.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffda57";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ms.x, ms.y);
        ctx.lineTo(ms.x + 28, ms.y - 44);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (lightningFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${lightningFlash * 0.65})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
}
