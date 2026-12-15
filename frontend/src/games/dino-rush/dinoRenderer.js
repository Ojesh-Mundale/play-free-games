import { DINO_SKINS } from "./constants";

export function drawPowerupIcon(ctx, id, x, y, r, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = "#25221f";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (id) {
    case "wifi": {
      ctx.strokeStyle = "#0ea5e9";
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(0, r * 0.35, i * r * 0.28, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
      }
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.arc(0, r * 0.4, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "airplane": {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(r * 0.65, 0);
      ctx.lineTo(-r * 0.35, -r * 0.55);
      ctx.lineTo(-r * 0.15, -r * 0.12);
      ctx.lineTo(-r * 0.65, -r * 0.22);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(-r * 0.65, r * 0.22);
      ctx.lineTo(-r * 0.15, r * 0.12);
      ctx.lineTo(-r * 0.35, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "battery": {
      ctx.fillStyle = "#52b788";
      ctx.beginPath();
      ctx.roundRect(-r * 0.55, -r * 0.35, r * 1.0, r * 0.7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#25221f";
      ctx.fillRect(r * 0.45, -r * 0.16, r * 0.14, r * 0.32);
      ctx.fillStyle = "#ffda57";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.24);
      ctx.lineTo(-r * 0.14, r * 0.04);
      ctx.lineTo(r * 0.02, r * 0.04);
      ctx.lineTo(-r * 0.06, r * 0.26);
      ctx.lineTo(r * 0.16, -r * 0.04);
      ctx.lineTo(0, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "magnet": {
      ctx.lineWidth = r * 0.28;
      ctx.strokeStyle = "#f72585";
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.42, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-r * 0.56, -r * 0.05, r * 0.28, r * 0.5);
      ctx.fillRect(r * 0.28, -r * 0.05, r * 0.28, r * 0.5);
      break;
    }
    case "shield": {
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(r * 0.54, -r * 0.36);
      ctx.quadraticCurveTo(r * 0.5, r * 0.32, 0, r * 0.64);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.32, -r * 0.54, -r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "jetpack": {
      ctx.fillStyle = "#ff7a2f";
      ctx.beginPath();
      ctx.roundRect(-r * 0.46, -r * 0.45, r * 0.38, r * 0.72, 4);
      ctx.roundRect(r * 0.08, -r * 0.45, r * 0.38, r * 0.72, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffda57";
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, r * 0.28);
      ctx.lineTo(-r * 0.27, r * 0.65 + Math.sin(time * 20) * 2);
      ctx.lineTo(-r * 0.15, r * 0.28);
      ctx.moveTo(r * 0.19, r * 0.28);
      ctx.lineTo(r * 0.27, r * 0.65 + Math.cos(time * 20) * 2);
      ctx.lineTo(r * 0.39, r * 0.28);
      ctx.fill();
      break;
    }
    case "umbrella": {
      ctx.fillStyle = "#b597ff";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, r * 0.5);
      ctx.arc(-r * 0.14, r * 0.5, r * 0.14, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case "springs": {
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.45);
      ctx.lineTo(r * 0.4, -r * 0.2);
      ctx.lineTo(-r * 0.4, r * 0.05);
      ctx.lineTo(r * 0.4, r * 0.3);
      ctx.lineTo(-r * 0.35, r * 0.5);
      ctx.stroke();
      break;
    }
    case "clock": {
      ctx.fillStyle = "#bfdbfe";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.34);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.28, r * 0.12);
      ctx.stroke();
      break;
    }
    case "heart": {
      ctx.fillStyle = "#ff5a6e";
      ctx.beginPath();
      ctx.moveTo(0, r * 0.52);
      ctx.bezierCurveTo(-r * 0.8, r * 0.05, -r * 0.55, -r * 0.65, 0, -r * 0.22);
      ctx.bezierCurveTo(r * 0.55, -r * 0.65, r * 0.8, r * 0.05, 0, r * 0.52);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "ghost": {
      ctx.fillStyle = "#eef2ff";
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.46, Math.PI, 0);
      ctx.lineTo(r * 0.46, r * 0.5);
      ctx.lineTo(r * 0.18, r * 0.34);
      ctx.lineTo(0, r * 0.52);
      ctx.lineTo(-r * 0.18, r * 0.34);
      ctx.lineTo(-r * 0.46, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#25221f";
      ctx.beginPath();
      ctx.arc(-r * 0.16, -r * 0.12, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.16, -r * 0.12, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "rocket": {
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = "#ff595e";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.28, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "mystery": {
      ctx.fillStyle = "#ffda57";
      ctx.beginPath();
      ctx.roundRect(-r * 0.48, -r * 0.48, r * 0.96, r * 0.96, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#25221f";
      ctx.font = `900 ${Math.round(r * 0.9)}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", 0, 1);
      break;
    }
    case "lightning": {
      ctx.fillStyle = "#ffe600";
      ctx.beginPath();
      ctx.moveTo(r * 0.15, -r * 0.62);
      ctx.lineTo(-r * 0.34, r * 0.06);
      ctx.lineTo(r * 0.04, r * 0.06);
      ctx.lineTo(-r * 0.16, r * 0.62);
      ctx.lineTo(r * 0.38, -r * 0.08);
      ctx.lineTo(0, -r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "goldenEgg": {
      ctx.fillStyle = "#ffbe0b";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.42, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.ellipse(-r * 0.14, -r * 0.18, r * 0.1, r * 0.18, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function drawDino(ctx, dino, state) {
  const skin = DINO_SKINS.find((s) => s.id === state.skinId) || DINO_SKINS[0];
  const t = state.time;
  const active = state.activePowers;
  const hasGhost = active.ghost > 0;
  const hasWifi = active.wifi > 0;
  const hasShield = active.shield > 0;
  const hasJetpack = active.jetpack > 0;
  const hasRocket = active.rocket > 0;
  const hasUmbrella = active.umbrella > 0;
  const hasAirplane = active.airplane > 0;

  ctx.save();
  ctx.translate(dino.x, dino.y);

  // Night glow halo
  if (state.weatherId === "night" || state.envId === "caves" || state.envId === "neon") {
    const glow = ctx.createRadialGradient(0, -24, 6, 0, -24, 88);
    glow.addColorStop(0, "rgba(255, 240, 175, 0.32)");
    glow.addColorStop(1, "rgba(255, 240, 175, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -24, 88, 0, Math.PI * 2);
    ctx.fill();
  }

  // Invincibility / blink / ghost alpha
  if (dino.invuln > 0 && Math.floor(t * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  } else if (hasGhost) {
    ctx.globalAlpha = 0.52 + Math.sin(t * 12) * 0.12;
  }

  // Squash & stretch + lean
  const isSliding = dino.sliding;
  const isGliding = dino.gliding;
  const squashX = dino.squashX || 1;
  const squashY = dino.squashY || 1;
  const tilt = hasRocket
    ? 0.25
    : isSliding
      ? -0.06
      : isGliding
        ? -0.08
        : !dino.onGround
          ? Math.max(-0.24, Math.min(0.24, dino.vy * 0.00035))
          : Math.sin(t * 18) * 0.03;

  ctx.scale(squashX, squashY);
  ctx.rotate(tilt);

  // Umbrella canopy above dino when gliding or umbrella active
  if (isGliding || (hasUmbrella && !dino.onGround)) {
    ctx.save();
    ctx.translate(6, isSliding ? -42 : -62);
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = hasUmbrella ? "#b597ff" : skin.scarf;
    ctx.beginPath();
    ctx.arc(0, -8, 28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Airplane Mode glider wings
  if (hasAirplane) {
    ctx.save();
    ctx.fillStyle = "#e0f2fe";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(36, -28);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Jetpack or Rocket pack on back
  if (hasJetpack || hasRocket) {
    ctx.save();
    ctx.fillStyle = hasRocket ? "#ff4d4d" : "#ff7a2f";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-28, isSliding ? -28 : -44, 15, 26, 5);
    ctx.fill();
    ctx.stroke();
    // Thrust flame
    ctx.fillStyle = "#ffda57";
    ctx.beginPath();
    ctx.moveTo(-26, isSliding ? -2 : -18);
    ctx.lineTo(-22, isSliding ? 14 : -2 + Math.sin(t * 36) * 5);
    ctx.lineTo(-15, isSliding ? -2 : -18);
    ctx.fill();
    ctx.restore();
  }

  // Flowing multi-node scarf trail
  ctx.save();
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 9.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const scarfY = isSliding ? -22 : -36;
  const scarfStartX = isSliding ? 0 : -4;
  ctx.beginPath();
  ctx.moveTo(scarfStartX, scarfY);
  for (let i = 1; i <= 4; i++) {
    const wave =
      Math.sin(t * 14 - i * 0.9) * (3.5 + i * 1.3) +
      (state.windForce || 0) * -0.02 * i;
    ctx.lineTo(scarfStartX - i * 11, scarfY + wave + i * 1.4);
  }
  ctx.stroke();
  ctx.strokeStyle = skin.scarf;
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.restore();

  // Legs (animated run / jump / slide)
  const legPhase = dino.onGround && !isSliding ? t * 18 : 0;
  const drawLeg = (offsetX, phase, color) => {
    ctx.save();
    ctx.translate(offsetX, isSliding ? -10 : -18);
    ctx.rotate(
      isSliding
        ? -1.1
        : !dino.onGround
          ? 0.45
          : Math.sin(phase) * 0.62,
    );
    ctx.fillStyle = color;
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 18, 5);
    ctx.fill();
    ctx.stroke();
    // Foot
    ctx.fillStyle = state.activePowers.springs > 0 ? "#7ff0c7" : color;
    ctx.beginPath();
    ctx.roundRect(-5, 13, 15, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // Back leg
  drawLeg(-5, legPhase + Math.PI, "#168f72");

  // Tail + dorsal orange spikes
  ctx.save();
  const tailWag = Math.sin(t * 10) * 3;
  ctx.fillStyle = skin.body;
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (isSliding) {
    ctx.moveTo(-10, -14);
    ctx.quadraticCurveTo(-36, -12 + tailWag, -44, -22 + tailWag);
    ctx.quadraticCurveTo(-28, -28, -8, -24);
  } else {
    ctx.moveTo(-10, -18);
    ctx.quadraticCurveTo(-34, -14 + tailWag, -42, -28 + tailWag);
    ctx.quadraticCurveTo(-28, -34, -8, -32);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Orange dorsal spikes along neck/back/tail
  const spikePts = isSliding
    ? [
        [-22, -24],
        [-12, -26],
        [-2, -28],
      ]
    : [
        [-22, -32],
        [-15, -40],
        [-10, -49],
        [-3, -55],
      ];
  ctx.fillStyle = skin.spikes;
  for (const [sx, sy] of spikePts) {
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy + 5);
    ctx.lineTo(sx - 9, sy - 6);
    ctx.lineTo(sx + 4, sy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Main rounded baby dino body & head
  ctx.save();
  if (isSliding) {
    ctx.translate(4, 14);
    ctx.scale(1.16, 0.72);
  }
  ctx.fillStyle = skin.body;
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 2.8;

  // Torso
  ctx.beginPath();
  ctx.ellipse(-2, -25, 16, 17, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly patch
  ctx.fillStyle = skin.belly;
  ctx.beginPath();
  ctx.ellipse(4, -24, 9, 12, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Cute front arm
  ctx.fillStyle = skin.body;
  ctx.beginPath();
  ctx.roundRect(7, -27, 11, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.ellipse(9, -46, 17, 14, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheek blush
  ctx.fillStyle = "rgba(255, 122, 138, 0.45)";
  ctx.beginPath();
  ctx.arc(10, -41, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eye (blinks periodically or wide when airborne/danger)
  const blinking = Math.sin(t * 2.2) > 0.97;
  if (blinking) {
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(11, -49);
    ctx.lineTo(18, -49);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#fffaf2";
    ctx.beginPath();
    ctx.arc(14, -49, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#201e30";
    ctx.beginPath();
    ctx.arc(15.6, -49, dino.happyTimer > 0 ? 2.8 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(16.4, -50.2, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive brow & smile
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (dino.hurtTimer > 0) {
    ctx.moveTo(10, -56);
    ctx.lineTo(17, -54);
    ctx.moveTo(18, -38);
    ctx.arc(20, -37, 2.5, Math.PI, 0);
  } else if (dino.happyTimer > 0) {
    ctx.moveTo(11, -56);
    ctx.lineTo(18, -57);
    ctx.moveTo(17, -40);
    ctx.quadraticCurveTo(21, -36, 25, -40);
  } else {
    ctx.moveTo(11, -55);
    ctx.lineTo(18, -54);
    ctx.moveTo(18, -40);
    ctx.quadraticCurveTo(22, -38, 25, -41);
  }
  ctx.stroke();

  // Scarf collar knot
  ctx.fillStyle = skin.scarf;
  ctx.strokeStyle = "#25221f";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-6, -37, 22, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Unlockable accessories
  if (state.accessoryId === "shades") {
    ctx.fillStyle = "#18181b";
    ctx.strokeStyle = "#ffda57";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(9, -53, 14, 7, 2);
    ctx.fill();
    ctx.stroke();
  } else if (state.accessoryId === "cap") {
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(9, -55, 13, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffda57";
    ctx.beginPath();
    ctx.roundRect(14, -56, 15, 5, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (state.accessoryId === "crown") {
    ctx.fillStyle = "#ffda57";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, -58);
    ctx.lineTo(3, -68);
    ctx.lineTo(8, -62);
    ctx.lineTo(12, -70);
    ctx.lineTo(16, -62);
    ctx.lineTo(20, -67);
    ctx.lineTo(20, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (state.accessoryId === "visor") {
    ctx.fillStyle = "rgba(34, 211, 238, 0.7)";
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, -47, 18, -Math.PI * 0.78, Math.PI * 0.25);
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();

  // Front leg
  drawLeg(5, legPhase, skin.body);

  // Protective overlays (WiFi energy field & Shield bubble)
  if (hasWifi) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(2, -28, 42 + Math.sin(t * 14) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (hasShield) {
    ctx.fillStyle = "rgba(255, 209, 102, 0.22)";
    ctx.strokeStyle = "#ffda57";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(2, -28, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
