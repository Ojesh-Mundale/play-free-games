import React, { useEffect, useRef, useState, useCallback } from "react";
import { Maximize2, Minimize2, Pause, RotateCcw, X } from "lucide-react";
import { useFullscreen } from "../../utils/fullscreen";
import {
  CANVAS_W,
  CANVAS_H,
  GROUND_Y,
  ENVIRONMENTS,
  WEATHERS,
  POWERUPS,
  DINO_SKINS,
  DINO_ACCESSORIES,
  ACHIEVEMENTS,
} from "./constants";
import {
  loadDinoSave,
  saveDinoSave,
  getDailyChallenge,
  getTodayKey,
  evaluateAchievements,
} from "./storage";
import { dinoAudio } from "./audio";
import { drawDino, drawPowerupIcon } from "./dinoRenderer";
import { drawEnvironmentAndWeather, drawWeatherOverlay } from "./envRenderer";
import { trackEvent } from "../../seo/analytics";
import {
  spawnSequence,
  updateObstacle,
  drawObstacle,
  drawCollectible,
  getObstacleHazardBox,
} from "./obstacles";
import "./dinoRush.css";

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function PowerupBadgeCanvas({ powerId }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 28, 28);
    drawPowerupIcon(ctx, powerId, 14, 14, 11, 0);
  }, [powerId]);
  return <canvas ref={ref} width={28} height={28} style={{ width: 22, height: 22, flex: "none" }} />;
}

export default function DinoRushGame({ bestScore = 0, onSaveScore, onExit }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const touchRef = useRef({ startY: 0, startTime: 0, lastTap: 0, holding: false });

  const [saveData, setSaveData] = useState(() => loadDinoSave());
  const [phase, setPhase] = useState("menu"); // menu | playing | paused | gameover
  const [tab, setTab] = useState("play"); // play | garage | challenges
  const [hud, setHud] = useState({
    score: 0,
    dist: 0,
    coins: 0,
    eggs: 0,
    lives: 3,
    envName: ENVIRONMENTS[0].name,
    weatherName: WEATHERS[0].name,
    weatherHint: WEATHERS[0].hint,
    heldPower: null,
    activePowers: [],
    cooldowns: {},
    banner: "",
    windForce: 0,
  });
  const [summary, setSummary] = useState(null);

  const dailyChallenge = getDailyChallenge();

  const createInitialRun = useCallback((currentSave) => {
    return {
      running: true,
      time: 0,
      score: 0,
      dist: 0,
      runCoins: 0,
      runEggs: 0,
      runPowerups: 0,
      lives: 3,
      speed: 315,
      envIndex: 0,
      env: ENVIRONMENTS[0],
      weatherIndex: 0,
      weatherId: "clear",
      weatherTimer: 16,
      weatherDuration: 16,
      weatherProgress: 0,
      windForce: 0,
      lightningFlash: 0,
      thunderTimer: 3,
      thunderZones: [],
      meteorTimer: 2.2,
      meteorStrikes: [],
      puddles: [],
      puddleTimer: 1.5,
      shake: 0,
      banner: "Prehistoric Jungle",
      bannerTimer: 2.5,
      skinId: currentSave.skin,
      accessoryId: currentSave.accessory,
      dino: {
        x: 155,
        y: GROUND_Y,
        vy: 0,
        onGround: true,
        jumpsLeft: 2,
        sliding: false,
        slideTimer: 0,
        gliding: false,
        jumpHeld: false,
        invuln: 0,
        squashX: 1,
        squashY: 1,
        happyTimer: 0,
        hurtTimer: 0,
        footprintTimer: 0,
      },
      heldPower: null,
      activePowers: {},
      cooldowns: {},
      obstacles: [],
      collectibles: [],
      particles: [],
      footprints: [],
      nextSpawnDist: 160,
    };
  }, []);

  const persistSave = useCallback((updater) => {
    setSaveData((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveDinoSave(next);
      return next;
    });
  }, []);

  const startRun = useCallback(() => {
    const isRestart = phase === "gameover" || phase === "playing" || phase === "paused";
    const latest = loadDinoSave();
    setSaveData(latest);
    stateRef.current = createInitialRun(latest);
    setSummary(null);
    setTab("play");
    setPhase("playing");
    dinoAudio.biomeShift(0);
    trackEvent(isRestart ? "game_restart" : "game_start", { game_slug: "dino-rush" });
    if (latest.completedDailyDate !== getTodayKey()) {
      trackEvent("daily_challenge_started", { game_slug: "dino-rush", date: getTodayKey() });
    }
  }, [createInitialRun, phase]);

  const activatePowerup = useCallback((powerId, s, fromMystery = false) => {
    const def = POWERUPS.find((p) => p.id === powerId);
    if (!def) return;
    s.runPowerups += 1;
    dinoAudio.powerup();

    if (powerId === "heart") {
      s.lives = Math.min(3, s.lives + 1);
      s.banner = "+1 Heart!";
      s.bannerTimer = 1.6;
      return;
    }
    if (powerId === "battery") {
      s.cooldowns = {};
      s.speed += 35;
      s.banner = "Battery: Cooldowns Reset!";
      s.bannerTimer = 1.8;
      return;
    }
    if (powerId === "mystery" && !fromMystery) {
      const candidates = POWERUPS.filter((p) => p.id !== "mystery");
      const roll = candidates[Math.floor(Math.random() * candidates.length)];
      if (Math.random() < 0.25) {
        s.runCoins += 15;
        s.score += 150;
        s.banner = "Mystery Jackpot: +15 Coins!";
        s.bannerTimer = 1.8;
      } else {
        activatePowerup(roll.id, s, true);
        s.banner = `Mystery → ${roll.name}!`;
        s.bannerTimer = 2.0;
      }
      return;
    }
    if (powerId === "lightning") {
      dinoAudio.zap();
      s.lightningFlash = 0.85;
      s.obstacles = s.obstacles.filter((o) => {
        if (o.isPit || o.hasPitBelow) return true;
        if (o.x > s.dino.x - 40 && o.x < CANVAS_W) {
          for (let i = 0; i < 8; i++) {
            s.particles.push({
              x: o.x + 20,
              y: Math.min(GROUND_Y - 20, o.y || GROUND_Y - 30),
              vx: (Math.random() - 0.5) * 240,
              vy: -Math.random() * 220,
              life: 0.5,
              color: "#ffe600",
              r: 4,
            });
          }
          return false;
        }
        return true;
      });
      s.activePowers.lightning = def.duration;
      s.cooldowns.lightning = def.cooldown;
      return;
    }
    if (powerId === "goldenEgg") {
      s.runEggs += 1;
      s.score += 200;
      s.activePowers.goldenEgg = def.duration;
      s.banner = "Golden Egg: 2× Score!";
      s.bannerTimer = 1.8;
      return;
    }

    s.activePowers[powerId] = def.duration;
    if (def.cooldown > 0) s.cooldowns[powerId] = def.cooldown;
    s.banner = `${def.name} Activated!`;
    s.bannerTimer = 1.6;
  }, []);

  const triggerHeldPower = useCallback(() => {
    const s = stateRef.current;
    if (!s || !s.heldPower || phase !== "playing") return;
    const id = s.heldPower;
    if ((s.cooldowns[id] || 0) > 0) return;
    s.heldPower = null;
    activatePowerup(id, s);
  }, [activatePowerup, phase]);

  const performJump = useCallback((isHold = true) => {
    const s = stateRef.current;
    if (!s || phase !== "playing") return;
    const d = s.dino;
    d.jumpHeld = isHold;
    if (d.sliding) {
      d.sliding = false;
      d.slideTimer = 0;
    }
    const springMult = s.activePowers.springs > 0 ? 1.24 : 1;
    const windArc = s.windForce * 0.16;
    if (d.onGround) {
      d.vy = (-565 + windArc) * springMult;
      d.onGround = false;
      d.jumpsLeft = 1;
      d.squashX = 0.84;
      d.squashY = 1.18;
      dinoAudio.jump(false);
      for (let i = 0; i < 6; i++) {
        s.particles.push({
          x: d.x + (Math.random() - 0.5) * 18,
          y: GROUND_Y - 2,
          vx: -60 - Math.random() * 80,
          vy: -20 - Math.random() * 60,
          life: 0.35,
          color: "#e2e8f0",
          r: 4,
        });
      }
    } else if (d.jumpsLeft > 0) {
      d.vy = (-520 + windArc) * springMult;
      d.jumpsLeft -= 1;
      d.squashX = 0.86;
      d.squashY = 1.16;
      dinoAudio.jump(true);
      for (let i = 0; i < 8; i++) {
        s.particles.push({
          x: d.x + (Math.random() - 0.5) * 24,
          y: d.y - 12,
          vx: (Math.random() - 0.5) * 120,
          vy: 40 + Math.random() * 60,
          life: 0.38,
          color: "#7ff0c7",
          r: 3.5,
        });
      }
    }
  }, [phase]);

  const performSlide = useCallback(() => {
    const s = stateRef.current;
    if (!s || phase !== "playing") return;
    const d = s.dino;
    if (!d.onGround) {
      d.vy = Math.max(d.vy, 540);
      d.gliding = false;
    } else {
      d.sliding = true;
      d.slideTimer = s.weatherId === "snow" || s.weatherId === "rain" ? 0.72 : 0.52;
      d.squashX = 1.18;
      d.squashY = 0.78;
      dinoAudio.slide();
    }
  }, [phase]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (phase === "playing") setPhase("paused");
        else onExit();
        return;
      }
      if (e.key.toLowerCase() === "p" && !e.repeat) {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (e.key.toLowerCase() === "r" && !e.repeat && (phase === "playing" || phase === "paused" || phase === "gameover")) {
        e.preventDefault();
        startRun();
        return;
      }
      if (phase !== "playing") {
        if ((e.key === " " || e.key === "Enter") && (phase === "menu" || phase === "gameover") && tab === "play") {
          e.preventDefault();
          startRun();
        }
        return;
      }
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        if (!e.repeat) performJump(true);
        else if (stateRef.current) stateRef.current.dino.jumpHeld = true;
      } else if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!e.repeat) performSlide();
      } else if (e.key === "Shift" && !e.repeat) {
        e.preventDefault();
        triggerHeldPower();
      }
    };
    const onKeyUp = (e) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        if (stateRef.current) {
          stateRef.current.dino.jumpHeld = false;
          stateRef.current.dino.gliding = false;
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [phase, tab, onExit, performJump, performSlide, startRun, triggerHeldPower]);

  // Main requestAnimationFrame simulation & render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudSync = 0;

    const finishRun = (s) => {
      s.running = false;
      dinoAudio.hit();
      const prev = loadDinoSave();
      const finalScore = Math.floor(s.score);
      const finalDist = Math.floor(s.dist);
      const today = getTodayKey();
      const daily = getDailyChallenge(today);
      const dailyVal =
        daily.metric === "runCoins"
          ? s.runCoins
          : daily.metric === "runDist"
            ? finalDist
            : daily.metric === "runEggs"
              ? s.runEggs
              : s.runPowerups;

      let dailyJustCompleted = false;
      let reward = 0;
      if (prev.completedDailyDate !== today && dailyVal >= daily.target) {
        dailyJustCompleted = true;
        reward = daily.rewardCoins;
      }

      const next = {
        ...prev,
        bestScore: Math.max(prev.bestScore, finalScore),
        bestDist: Math.max(prev.bestDist, finalDist),
        coins: prev.coins + s.runCoins + reward,
        totalCoins: prev.totalCoins + s.runCoins + reward,
        totalEggs: prev.totalEggs + s.runEggs,
        powerupsUsed: prev.powerupsUsed + s.runPowerups,
        runs: prev.runs + 1,
        completedDailyDate: dailyJustCompleted ? today : prev.completedDailyDate,
      };
      const unlocked = evaluateAchievements(next);
      saveDinoSave(next);
      setSaveData(next);
      onSaveScore?.(finalScore);
      trackEvent("game_complete", { game_slug: "dino-rush", score: finalScore, distance: finalDist });
      setSummary({
        score: finalScore,
        dist: finalDist,
        coins: s.runCoins,
        eggs: s.runEggs,
        envName: s.env.name,
        dailyJustCompleted,
        reward,
        unlocked,
      });
      setPhase("gameover");
    };

    const tick = (now) => {
      const rawDt = Math.min(0.035, Math.max(0.001, (now - last) / 1000));
      last = now;

      const cv = canvasRef.current;
      const ctx = cv?.getContext("2d");
      const s = stateRef.current;

      if (ctx && s) {
        if (phase === "playing" && s.running) {
          const clockMult = s.activePowers.clock > 0 ? 0.55 : 1;
          const rocketMult = s.activePowers.rocket > 0 ? 1.72 : 1;
          const dt = rawDt * clockMult;
          s.time += dt;

          // Update active power-up timers & cooldowns
          for (const k of Object.keys(s.activePowers)) {
            s.activePowers[k] -= rawDt;
            if (s.activePowers[k] <= 0) delete s.activePowers[k];
          }
          for (const k of Object.keys(s.cooldowns)) {
            s.cooldowns[k] -= rawDt;
            if (s.cooldowns[k] <= 0) delete s.cooldowns[k];
          }

          // Environment progression by distance
          for (let idx = ENVIRONMENTS.length - 1; idx >= 0; idx--) {
            if (s.dist >= ENVIRONMENTS[idx].minDist) {
              if (idx !== s.envIndex) {
                s.envIndex = idx;
                s.env = ENVIRONMENTS[idx];
                s.banner = `Entering ${s.env.name}!`;
                s.bannerTimer = 2.6;
                dinoAudio.biomeShift(idx);
              }
              break;
            }
          }

          // Dynamic Weather cycle
          s.weatherTimer -= rawDt;
          s.weatherProgress = 1 - Math.max(0, s.weatherTimer / s.weatherDuration);
          if (s.weatherTimer <= 0) {
            s.weatherIndex = (s.weatherIndex + 1 + Math.floor(Math.random() * 3)) % WEATHERS.length;
            const w = WEATHERS[s.weatherIndex];
            s.weatherId = w.id;
            s.weatherDuration = w.duration;
            s.weatherTimer = w.duration;
            s.windForce =
              w.id === "wind"
                ? (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 40)
                : w.id === "sandstorm"
                  ? -42
                  : 0;
            s.banner = `Weather: ${w.name}`;
            s.bannerTimer = 2.2;
          }

          if (s.bannerTimer > 0) s.bannerTimer -= rawDt;
          if (s.lightningFlash > 0) s.lightningFlash = Math.max(0, s.lightningFlash - rawDt * 2.2);
          if (s.shake > 0) s.shake = Math.max(0, s.shake - rawDt * 24);

          // Speed & distance
          const targetSpeed = (315 + Math.min(250, s.dist * 0.055) + s.env.speedBonus) * rocketMult;
          s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 3);
          const worldStep = (s.speed + (s.weatherId === "wind" ? s.windForce * 0.4 : 0)) * dt;
          s.dist += worldStep / 24;
          const scoreMult = (s.activePowers.goldenEgg > 0 ? 2 : 1) * (s.weatherId === "rainbow" ? 2 : 1);
          s.score += (worldStep / 8) * scoreMult;

          // Rain puddles & Thunderstorm & Meteor shower events
          if (s.weatherId === "rain" || s.weatherId === "thunder") {
            s.puddleTimer -= dt;
            if (s.puddleTimer <= 0) {
              s.puddles.push({ x: CANVAS_W + 40, w: 68 + Math.random() * 44 });
              s.puddleTimer = 1.6 + Math.random() * 1.4;
            }
          }
          for (const pud of s.puddles) pud.x -= s.speed * dt;
          s.puddles = s.puddles.filter((p) => p.x + p.w > -40);

          if (s.weatherId === "thunder") {
            s.thunderTimer -= dt;
            if (s.thunderTimer <= 0) {
              s.thunderZones.push({ x: 160 + Math.random() * 640, timer: 1.05, hit: false });
              s.thunderTimer = 2.8 + Math.random() * 1.5;
            }
          }
          for (const tz of s.thunderZones) {
            tz.x -= s.speed * 0.3 * dt;
            tz.timer -= dt;
            if (tz.timer <= 0.35 && !tz.hit) {
              tz.hit = true;
              s.lightningFlash = 0.5;
              dinoAudio.thunder();
              if (Math.abs(s.dino.x - tz.x) < 28 && s.dino.invuln <= 0 && !s.activePowers.ghost && !s.activePowers.rocket) {
                if (s.activePowers.shield > 0 || s.activePowers.wifi > 0) {
                  delete s.activePowers.shield;
                  delete s.activePowers.wifi;
                  s.dino.invuln = 1.1;
                  dinoAudio.shieldBreak();
                } else {
                  s.lives -= 1;
                  s.dino.invuln = 1.3;
                  s.dino.hurtTimer = 0.6;
                  s.shake = 10;
                  if (s.lives <= 0) return finishRun(s);
                }
              }
            }
          }
          s.thunderZones = s.thunderZones.filter((tz) => tz.timer > 0);

          if (s.weatherId === "meteorShower") {
            s.meteorTimer -= dt;
            if (s.meteorTimer <= 0) {
              s.meteorStrikes.push({ x: 150 + Math.random() * 650, y: -30, vy: 390 });
              s.meteorTimer = 1.5 + Math.random() * 1.2;
            }
          }
          for (const ms of s.meteorStrikes) {
            ms.x -= s.speed * 0.25 * dt;
            ms.y += ms.vy * dt;
            if (ms.y >= GROUND_Y - 12 && ms.y < GROUND_Y + 8) {
              if (Math.abs(s.dino.x - ms.x) < 26 && Math.abs(s.dino.y - GROUND_Y) < 35 && s.dino.invuln <= 0 && !s.activePowers.ghost && !s.activePowers.rocket) {
                if (s.activePowers.shield > 0) {
                  delete s.activePowers.shield;
                  s.dino.invuln = 1.1;
                  dinoAudio.shieldBreak();
                } else {
                  s.lives -= 1;
                  s.dino.invuln = 1.3;
                  s.shake = 10;
                  if (s.lives <= 0) return finishRun(s);
                }
              }
            }
          }
          s.meteorStrikes = s.meteorStrikes.filter((ms) => ms.y < GROUND_Y + 30);

          // Dino physics
          const d = s.dino;
          if (d.invuln > 0) d.invuln = Math.max(0, d.invuln - rawDt);
          if (d.happyTimer > 0) d.happyTimer = Math.max(0, d.happyTimer - rawDt);
          if (d.hurtTimer > 0) d.hurtTimer = Math.max(0, d.hurtTimer - rawDt);
          d.squashX += (1 - d.squashX) * Math.min(1, rawDt * 14);
          d.squashY += (1 - d.squashY) * Math.min(1, rawDt * 14);

          if (d.sliding) {
            d.slideTimer -= dt;
            if (d.slideTimer <= 0) d.sliding = false;
          }

          // Flight / Glide / Gravity
          if (s.activePowers.airplane > 0 || s.activePowers.rocket > 0) {
            const targetY = GROUND_Y - 135;
            d.y += (targetY - d.y) * Math.min(1, dt * 8);
            d.vy = 0;
            d.onGround = false;
          } else if (s.activePowers.jetpack > 0 && d.jumpHeld) {
            d.vy = Math.max(-340, d.vy - 1650 * dt);
            d.y += d.vy * dt;
            d.onGround = false;
          } else {
            const grav = 1480 * (s.env.gravityScale || 1);
            const canGlide = !d.onGround && d.vy > 0 && (d.jumpHeld || s.activePowers.umbrella > 0);
            d.gliding = canGlide;
            if (canGlide) {
              const maxFall = s.activePowers.umbrella > 0 ? 95 : 175;
              d.vy = Math.min(maxFall, d.vy + grav * 0.25 * dt);
            } else {
              d.vy += grav * dt;
            }
            d.y += d.vy * dt;
          }

          if (d.y < 64) {
            d.y = 64;
            d.vy = 0;
          }

          // Platform & pit support check
          let standingOnPlatform = false;
          let overPit = false;

          for (const obs of s.obstacles) {
            if (obs.isPit) {
              const pitLeft = obs.type === "crumblingEdge" && !obs.crumbled ? obs.x + obs.lipW : obs.x;
              if (d.x > pitLeft + 10 && d.x < obs.x + obs.w - 10) overPit = true;
              if (obs.type === "crumblingEdge" && !obs.crumbled && d.x >= obs.x && d.x <= obs.x + obs.lipW && d.y >= GROUND_Y - 4) {
                if (obs.crumbleTimer < 0) obs.crumbleTimer = 0.28;
              }
            }
            if (obs.hasPitBelow && d.x > obs.x + 8 && d.x < obs.x + obs.w - 8) {
              overPit = true;
            }
            if (obs.isPlatform && !obs.collapsed && !obs.gone && (obs.solid !== false)) {
              if (d.x + 14 > obs.x && d.x - 14 < obs.x + obs.w && d.vy >= 0 && d.y >= obs.y - 6 && d.y <= obs.y + 20) {
                d.y = obs.y;
                d.vy = 0;
                d.onGround = true;
                d.jumpsLeft = 2;
                d.gliding = false;
                standingOnPlatform = true;
                if (obs.type === "collapsingBridge" && obs.collapseTimer < 0) obs.collapseTimer = 0.42;
                if (obs.type === "disappearingIsland" && obs.stepTimer < 0) obs.stepTimer = 0.55;
              }
            }
            // Giant mushroom bouncy cap!
            if (obs.isBouncer && d.vy >= 0 && d.x + 16 > obs.x && d.x - 16 < obs.x + obs.w && d.y >= obs.y - 8 && d.y <= obs.y + 18) {
              d.y = obs.y;
              d.vy = -760;
              d.onGround = false;
              d.jumpsLeft = 2;
              obs.bounceSquash = 1;
              dinoAudio.bounce();
            }
            // Quicksand sink & drag
            if (obs.isQuicksand && d.onGround && d.x > obs.x && d.x < obs.x + obs.w) {
              d.vy = Math.min(d.vy + 140 * dt, 60);
              s.speed = Math.max(180, s.speed - 280 * dt);
            }
            // Water current push
            if (obs.isCurrent && d.onGround && d.x > obs.x && d.x < obs.x + obs.w) {
              s.speed = Math.max(200, s.speed - 200 * dt);
            }
            // Waterfall downward push
            if (obs.isWaterfall && !d.onGround && d.x > obs.x && d.x < obs.x + obs.w && !d.gliding) {
              d.vy += 640 * dt;
            }
          }

          if (!standingOnPlatform && !overPit && d.y >= GROUND_Y) {
            if (!d.onGround && d.vy > 140) {
              d.squashX = 1.2;
              d.squashY = 0.82;
              dinoAudio.land();
              for (let i = 0; i < 5; i++) {
                s.particles.push({
                  x: d.x + (Math.random() - 0.5) * 20,
                  y: GROUND_Y - 2,
                  vx: (Math.random() - 0.5) * 140,
                  vy: -30 - Math.random() * 55,
                  life: 0.3,
                  color: "#e2e8f0",
                  r: 3.5,
                });
              }
            }
            d.y = GROUND_Y;
            d.vy = 0;
            d.onGround = true;
            d.jumpsLeft = 2;
            d.gliding = false;
          } else if (!standingOnPlatform && overPit && d.y >= GROUND_Y) {
            d.onGround = false;
          }

          // Footprints & puddle splashes
          if (d.onGround) {
            d.footprintTimer -= dt;
            if (d.footprintTimer <= 0) {
              d.footprintTimer = 0.14;
              s.footprints.push({ x: d.x - 6, y: d.y + 4, life: 0.7 });
              const inPuddle = s.puddles.some((p) => d.x >= p.x - p.w / 2 && d.x <= p.x + p.w / 2);
              if (inPuddle) {
                for (let i = 0; i < 4; i++) {
                  s.particles.push({
                    x: d.x,
                    y: GROUND_Y,
                    vx: (Math.random() - 0.7) * 110,
                    vy: -70 - Math.random() * 80,
                    life: 0.32,
                    color: "#7dd3fc",
                    r: 3,
                  });
                }
              }
            }
          }

          // Spawn obstacles & sequences
          s.nextSpawnDist -= worldStep;
          if (s.nextSpawnDist <= 0) {
            s.nextSpawnDist = spawnSequence(s);
          }

          // Update obstacles + collision check
          const dinoBox = {
            x: d.x - 14,
            y: d.sliding ? d.y - 28 : d.y - 52,
            w: 30,
            h: d.sliding ? 26 : 50,
          };

          for (const obs of s.obstacles) {
            updateObstacle(obs, dt, s.speed, d, s);
            const hz = getObstacleHazardBox(obs);
            if (hz && rectsOverlap(dinoBox, hz)) {
              if (s.activePowers.ghost > 0 || s.activePowers.rocket > 0 || d.invuln > 0) {
                // Phase through or invincible
              } else if (s.activePowers.wifi > 0 || s.activePowers.shield > 0) {
                if (s.activePowers.wifi > 0) delete s.activePowers.wifi;
                else delete s.activePowers.shield;
                d.invuln = 1.25;
                d.y = Math.min(d.y, GROUND_Y - 60);
                d.vy = -340;
                s.shake = 6;
                dinoAudio.shieldBreak();
              } else {
                s.lives -= 1;
                d.invuln = 1.4;
                d.hurtTimer = 0.7;
                d.y = Math.min(d.y, GROUND_Y - 70);
                d.vy = -380;
                s.shake = 11;
                dinoAudio.hit();
                if (s.lives <= 0) return finishRun(s);
              }
            }
          }
          s.obstacles = s.obstacles.filter((o) => o.x + (o.w || 80) > -140);

          // Collectibles + Magnet attraction
          for (const item of s.collectibles) {
            item.x -= s.speed * dt;
            if (s.activePowers.magnet > 0 && item.kind !== "powerup") {
              const dx = d.x - item.x;
              const dy = d.y - 28 - item.y;
              const distToDino = Math.hypot(dx, dy);
              if (distToDino < 240 && distToDino > 1) {
                item.x += (dx / distToDino) * 440 * dt;
                item.y += (dy / distToDino) * 440 * dt;
              }
            }
            const cx = item.x;
            const cy = item.y;
            if (Math.abs(cx - d.x) < 28 && Math.abs(cy - (d.y - 28)) < 34) {
              item.collected = true;
              d.happyTimer = 0.45;
              if (item.kind === "coin") {
                s.runCoins += s.weatherId === "rainbow" ? 2 : 1;
                s.score += 15 * scoreMult;
                dinoAudio.coin();
              } else if (item.kind === "egg") {
                s.runEggs += 1;
                s.score += 100 * scoreMult;
                dinoAudio.egg();
              } else if (item.kind === "powerup") {
                const def = POWERUPS.find((p) => p.id === item.powerId);
                if (!def || def.duration === 0 || item.powerId === "goldenEgg") {
                  activatePowerup(item.powerId, s);
                } else if (!s.heldPower) {
                  s.heldPower = item.powerId;
                  dinoAudio.powerup();
                  s.banner = `Stored: ${def.name} (Press Shift!)`;
                  s.bannerTimer = 2.0;
                } else {
                  activatePowerup(s.heldPower, s);
                  s.heldPower = item.powerId;
                }
              }
            }
          }
          s.collectibles = s.collectibles.filter((c) => !c.collected && c.x > -60);

          // Particles & footprints
          for (const p of s.particles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 320 * dt;
            p.life -= dt;
          }
          s.particles = s.particles.filter((p) => p.life > 0);
          for (const f of s.footprints) {
            f.x -= s.speed * dt;
            f.life -= dt;
          }
          s.footprints = s.footprints.filter((f) => f.life > 0);
        }

        // Render frame
        ctx.save();
        if (s.shake > 0.2) {
          ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
        }
        drawEnvironmentAndWeather(ctx, s);

        // Footprints
        for (const f of s.footprints) {
          ctx.fillStyle = `rgba(37, 34, 31, ${f.life * 0.4})`;
          ctx.beginPath();
          ctx.ellipse(f.x, f.y, 7, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const obs of s.obstacles) drawObstacle(ctx, obs, s.time);
        for (const item of s.collectibles) drawCollectible(ctx, item, s.time);
        drawDino(ctx, s.dino, s);

        for (const p of s.particles) {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life * 2);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawWeatherOverlay(ctx, s);

        // Biome / Weather / Power-up toast banner inside canvas
        if (s.bannerTimer > 0 && s.banner) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, s.bannerTimer * 1.5);
          ctx.fillStyle = "#ffda57";
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 3;
          ctx.font = "800 16px Inter, sans-serif";
          const tw = Math.min(440, ctx.measureText(s.banner).width + 36);
          ctx.beginPath();
          ctx.roundRect(CANVAS_W / 2 - tw / 2, 18, tw, 36, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#25221f";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(s.banner, CANVAS_W / 2, 36);
          ctx.restore();
        }
        ctx.restore();

        // Throttled React HUD sync
        if (now - hudSync > 85) {
          hudSync = now;
          const wObj = WEATHERS.find((w) => w.id === s.weatherId) || WEATHERS[0];
          const actives = Object.entries(s.activePowers).map(([id, rem]) => {
            const def = POWERUPS.find((p) => p.id === id);
            return { id, name: def?.name || id, color: def?.color || "#ffda57", remaining: rem, total: def?.duration || 8 };
          });
          setHud({
            score: Math.floor(s.score),
            dist: Math.floor(s.dist),
            coins: s.runCoins,
            eggs: s.runEggs,
            lives: s.lives,
            envName: s.env.name,
            weatherName: wObj.name,
            weatherHint: wObj.hint,
            heldPower: s.heldPower,
            activePowers: actives,
            cooldowns: { ...s.cooldowns },
            windForce: s.windForce,
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };

    // Draw idle preview on menu load
    if (!stateRef.current) {
      stateRef.current = createInitialRun(loadDinoSave());
      stateRef.current.running = false;
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [createInitialRun, onSaveScore, phase, activatePowerup]);

  // Mobile gesture handlers on canvas
  const handlePointerDown = (e) => {
    if (phase !== "playing") return;
    const now = performance.now();
    touchRef.current.startY = e.clientY;
    touchRef.current.startTime = now;
    touchRef.current.holding = true;
    performJump(true);
    touchRef.current.lastTap = now;
  };

  const handlePointerMove = (e) => {
    if (phase !== "playing" || !touchRef.current.holding) return;
    if (e.clientY - touchRef.current.startY > 36) {
      touchRef.current.holding = false;
      performSlide();
    }
  };

  const handlePointerUp = () => {
    touchRef.current.holding = false;
    if (stateRef.current) {
      stateRef.current.dino.jumpHeld = false;
      stateRef.current.dino.gliding = false;
    }
  };

  const { isFullscreen, toggleFullscreen } = useFullscreen(wrapRef);

  const buyOrEquipSkin = (skin) => {
    if (saveData.unlockedSkins.includes(skin.id)) {
      persistSave((p) => ({ ...p, skin: skin.id }));
      if (stateRef.current) stateRef.current.skinId = skin.id;
    } else if (saveData.coins >= skin.cost) {
      persistSave((p) => ({
        ...p,
        coins: p.coins - skin.cost,
        skin: skin.id,
        unlockedSkins: [...p.unlockedSkins, skin.id],
      }));
      if (stateRef.current) stateRef.current.skinId = skin.id;
      dinoAudio.powerup();
    }
  };

  const buyOrEquipAcc = (acc) => {
    if (saveData.unlockedAccessories.includes(acc.id)) {
      persistSave((p) => ({ ...p, accessory: acc.id }));
      if (stateRef.current) stateRef.current.accessoryId = acc.id;
    } else if (saveData.coins >= acc.cost) {
      persistSave((p) => ({
        ...p,
        coins: p.coins - acc.cost,
        accessory: acc.id,
        unlockedAccessories: [...p.unlockedAccessories, acc.id],
      }));
      if (stateRef.current) stateRef.current.accessoryId = acc.id;
      dinoAudio.powerup();
    }
  };

  const displayBest = Math.max(bestScore, saveData.bestScore, hud.score);
  const heldDef = hud.heldPower ? POWERUPS.find((p) => p.id === hud.heldPower) : null;

  return (
    <div ref={wrapRef} className="dr-overlay" role="dialog" aria-label="Dino Rush">
      <header className="dr-topbar">
        <div className="dr-row">
          <button type="button" className="dr-btn dr-btn-coral" aria-label="Exit game" onClick={onExit}>
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <strong style={{ fontSize: 18 }}>Dino Rush</strong>
          <span className="dr-pill">{hud.envName}</span>
          <span className="dr-pill" title={hud.weatherHint}>
            {hud.weatherName}
            {hud.windForce !== 0 ? (hud.windForce > 0 ? " →" : " ←") : ""}
          </span>
        </div>

        <div className="dr-row">
          <span className="dr-pill">Score {hud.score.toLocaleString()}</span>
          <span className="dr-pill">{hud.dist}m</span>
          <span className="dr-pill" style={{ background: "#ffda57", color: "#25221f" }}>
            Coins {hud.coins}
          </span>
          <span className="dr-pill">Eggs {hud.eggs}</span>
          <span className="dr-pill" style={{ background: "#ff786b", color: "#25221f" }}>
            {"♥".repeat(Math.max(0, hud.lives))}
          </span>
          <span className="dr-pill">Best {displayBest.toLocaleString()}</span>
          {phase === "playing" && (
            <button type="button" className="dr-btn" aria-label="Pause game" onClick={() => setPhase("paused")}>
              <Pause size={15} strokeWidth={2.4} aria-hidden="true" />
              <span>Pause</span>
            </button>
          )}
          <button type="button" className="dr-btn dr-btn-mint" onClick={startRun} title="Restart (R)" aria-label="Restart game">
            <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            className="dr-btn dr-icon-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
        </div>
      </header>

      <div className="dr-stage-wrap">
        <div className="dr-stage-frame">
          <canvas
            ref={canvasRef}
            className="dr-canvas"
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          {/* Active Power-Up Timers & Cooldown HUD */}
          <div className="dr-hud-powers">
            {hud.activePowers.map((ap) => (
              <div key={ap.id} className="dr-power-chip">
                <PowerupBadgeCanvas powerId={ap.id} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
                    <span>{ap.name}</span>
                    <span>{ap.remaining.toFixed(1)}s</span>
                  </div>
                  <div className="dr-power-bar">
                    <div
                      style={{
                        width: `${Math.max(0, Math.min(100, (ap.remaining / ap.total) * 100))}%`,
                        background: ap.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {Object.entries(hud.cooldowns).map(([id, cd]) => {
              const def = POWERUPS.find((p) => p.id === id);
              if (!def || cd <= 0) return null;
              return (
                <div key={`cd-${id}`} className="dr-power-chip" style={{ opacity: 0.78 }}>
                  <PowerupBadgeCanvas powerId={id} />
                  <span>{def.name} CD: {cd.toFixed(1)}s</span>
                </div>
              );
            })}
          </div>

          {/* Start / Pause / Gameover / Garage Overlay */}
          {phase !== "playing" && (
            <div className="dr-modal-backdrop">
              <div className="dr-modal-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 28 }}>
                      {phase === "gameover"
                        ? "Run Complete!"
                        : phase === "paused"
                          ? "Game Paused"
                          : "Dino Rush"}
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: 14 }}>
                      Banked Coins: <strong>{saveData.coins}</strong> · Best Distance:{" "}
                      <strong>{saveData.bestDist}m</strong> · Total Eggs: <strong>{saveData.totalEggs}</strong>
                    </p>
                  </div>
                  <div className="dr-row">
                    {phase === "paused" ? (
                      <button className="dr-btn dr-btn-yellow" onClick={() => setPhase("playing")}>
                        Resume
                      </button>
                    ) : (
                      <button className="dr-btn dr-btn-yellow" onClick={startRun}>
                        {phase === "gameover" ? "Play Again (R)" : "Start Adventure"}
                      </button>
                    )}
                  </div>
                </div>

                {phase === "gameover" && summary && (
                  <div
                    className="dr-card"
                    style={{ marginTop: 12, background: "#fff8db", color: "#25221f", borderColor: "#25221f" }}
                  >
                    <strong>
                      Score {summary.score.toLocaleString()} · {summary.dist}m reached ({summary.envName})
                    </strong>
                    <span>
                      Collected {summary.coins} coins &amp; {summary.eggs} eggs
                      {summary.dailyJustCompleted ? ` · Daily Challenge Complete (+${summary.reward} coins!)` : ""}
                    </span>
                    {summary.unlocked.length > 0 && (
                      <span>
                        Achievements Unlocked: {summary.unlocked.map((a) => a.title).join(", ")}
                      </span>
                    )}
                  </div>
                )}

                <div className="dr-tabs">
                  <button className={`dr-btn ${tab === "play" ? "dr-btn-mint" : ""}`} onClick={() => setTab("play")}>
                    Overview &amp; Controls
                  </button>
                  <button className={`dr-btn ${tab === "garage" ? "dr-btn-mint" : ""}`} onClick={() => setTab("garage")}>
                    Dino Skins &amp; Gear
                  </button>
                  <button className={`dr-btn ${tab === "challenges" ? "dr-btn-mint" : ""}`} onClick={() => setTab("challenges")}>
                    Daily &amp; Achievements
                  </button>
                </div>

                {tab === "play" && (
                  <div className="dr-grid">
                    <div className="dr-card">
                      <strong>10 Biomes</strong>
                      <small>Jungle → Canyon → Rainforest → Frozen → Volcano → Caves → Ruins → Islands → Neon City → Space</small>
                    </div>
                    <div className="dr-card">
                      <strong>10 Weather Systems</strong>
                      <small>Rain puddles, thunderbolts, slippery snow, sandstorms, fog, wind gusts, meteor showers &amp; rainbows</small>
                    </div>
                    <div className="dr-card">
                      <strong>15 Power-Ups</strong>
                      <small>WiFi Shield, Airplane Mode, Jetpack, Umbrella, Magnet, Ghost, Rocket, Clock, Lightning &amp; more</small>
                    </div>
                    <div className="dr-card">
                      <strong>25+ Obstacles</strong>
                      <small>Boulders, cave crushers, geysers, bouncy mushrooms, collapsing bridges, crocodiles &amp; more</small>
                    </div>
                  </div>
                )}

                {tab === "garage" && (
                  <>
                    <h4 style={{ margin: "8px 0 4px" }}>Dino Skins</h4>
                    <div className="dr-grid">
                      {DINO_SKINS.map((sk) => {
                        const owned = saveData.unlockedSkins.includes(sk.id);
                        const equipped = saveData.skin === sk.id;
                        return (
                          <div key={sk.id} className="dr-card">
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 6,
                                  background: sk.body,
                                  border: "2px solid #25221f",
                                }}
                              />
                              <strong>{sk.name}</strong>
                            </div>
                            <button
                              className={`dr-btn ${equipped ? "dr-btn-mint" : "dr-btn-yellow"}`}
                              disabled={!owned && saveData.coins < sk.cost}
                              onClick={() => buyOrEquipSkin(sk)}
                            >
                              {equipped ? "Equipped" : owned ? "Equip" : `Unlock (${sk.cost} coins)`}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <h4 style={{ margin: "14px 0 4px" }}>Accessories</h4>
                    <div className="dr-grid">
                      {DINO_ACCESSORIES.map((ac) => {
                        const owned = saveData.unlockedAccessories.includes(ac.id);
                        const equipped = saveData.accessory === ac.id;
                        return (
                          <div key={ac.id} className="dr-card">
                            <strong>{ac.name}</strong>
                            <button
                              className={`dr-btn ${equipped ? "dr-btn-mint" : "dr-btn-yellow"}`}
                              disabled={!owned && saveData.coins < ac.cost}
                              onClick={() => buyOrEquipAcc(ac)}
                            >
                              {equipped ? "Equipped" : owned ? "Equip" : `Unlock (${ac.cost} coins)`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {tab === "challenges" && (
                  <>
                    <div className="dr-card" style={{ marginBottom: 10 }}>
                      <strong>
                        Daily Challenge ({dailyChallenge.date}): {dailyChallenge.title}
                      </strong>
                      <span>
                        {dailyChallenge.desc} — Reward: {dailyChallenge.rewardCoins} coins{" "}
                        {saveData.completedDailyDate === dailyChallenge.date ? "✓ Completed Today" : ""}
                      </span>
                    </div>
                    <div className="dr-grid">
                      {ACHIEVEMENTS.map((a) => {
                        const done = saveData.unlockedAchievements.includes(a.id);
                        return (
                          <div key={a.id} className="dr-card" style={{ opacity: done ? 1 : 0.72 }}>
                            <strong>
                              {done ? "✓ " : ""}
                              {a.title}
                            </strong>
                            <small>{a.desc}</small>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Unobstructed Mobile & Quick Action Controls below stage */}
        {phase === "playing" && (
          <div className="dr-mobile-bar">
            <button
              className="dr-action-fab"
              style={{ background: "#82bfff" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                performJump(true);
              }}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              Jump ↑
            </button>
            <button
              className="dr-action-fab"
              style={{ background: "#a1edcf" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                performSlide();
              }}
            >
              Slide ↓
            </button>
            <button
              className="dr-action-fab"
              disabled={!heldDef || (hud.cooldowns[heldDef.id] || 0) > 0}
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerHeldPower();
              }}
            >
              {heldDef ? `Use ${heldDef.name}` : "Power"}
            </button>
          </div>
        )}
      </div>

      <div className="dr-controls-hint">
        <span><strong>Space / Tap:</strong> Jump &amp; Double Jump</span>
        <span><strong>Down / Swipe Down:</strong> Slide</span>
        <span><strong>Hold Space / Touch:</strong> Glide</span>
        <span><strong>Shift:</strong> Power-Up</span>
        <span><strong>P:</strong> Pause</span>
        <span><strong>R:</strong> Instant Restart</span>
      </div>
    </div>
  );
}
