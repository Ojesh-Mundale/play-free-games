import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 680;
const H = 360;
const GROUND = 296;

function makeBrawler(x, facing, name, color) {
  return {
    x,
    y: GROUND,
    vy: 0,
    facing,
    hp: 100,
    superMeter: 30,
    state: "idle", // idle | walk | jump | block | punch | kick | blast | hurt
    timer: 0,
    hitDone: false,
    name,
    color,
    wins: 0,
  };
}

export default function StreetBrawlGame({
  aiMode = false,
  onlineRole = null,
  syncedState = null,
  lastP2Action = null,
  onSyncState = null,
  onP2Action = null,
  onMatchEnd = null,
}) {
  const cvRef = useRef(null);
  const keysRef = useRef({});
  const btnRef = useRef({ left: false, right: false, block: false, jump: false });
  const simRef = useRef({
    p1: makeBrawler(165, 1, "Blaze", "#3b82f6"),
    p2: makeBrawler(515, -1, aiMode ? "Brawler AI" : "Viper", "#ef4444"),
    blasts: [],
    round: 1,
    clock: 60,
    banner: "ROUND 1 · BRAWL!",
    bannerT: 1.5,
    matchOver: false,
    aiCD: 0.35,
  });
  const sharedRef = useRef(syncedState);
  sharedRef.current = syncedState;
  const lastSeqRef = useRef(0);
  const [hud, setHud] = useState({ p1Hp: 100, p2Hp: 100, p1Sup: 30, p2Sup: 30, p1Wins: 0, p2Wins: 0, round: 1, clock: 60 });

  const isHost = !onlineRole || onlineRole === 1;

  const fireAttack = (who, kind) => {
    const s = simRef.current;
    const f = who === 1 ? s.p1 : s.p2;
    if (f.state === "hurt" || f.timer > 0) return;
    if (kind === "blast") {
      if (f.superMeter < 40) return;
      f.superMeter -= 40;
      s.blasts.push({ owner: who, x: f.x + f.facing * 26, y: f.y - 52, vx: f.facing * 430, color: f.color });
      f.state = "blast";
      f.timer = 0.25;
      sfx2p.score();
      return;
    }
    f.state = kind;
    f.timer = kind === "punch" ? 0.22 : 0.34;
    f.hitDone = false;
    sfx2p.hit();
  };

  const triggerBtn = (kind, down) => {
    if (!isHost) {
      if (down) onP2Action?.({ kind });
      return;
    }
    if (kind === "left") btnRef.current.left = down;
    else if (kind === "right") btnRef.current.right = down;
    else if (kind === "block") btnRef.current.block = down;
    else if (kind === "jump" && down) btnRef.current.jump = true;
    else if (down) fireAttack(1, kind);
  };

  useEffect(() => {
    const onKD = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (e.repeat) return;
      const atk = k === "j" || k === "z" ? "punch" : k === "k" || k === "x" ? "kick" : k === "l" || k === "c" ? "blast" : null;
      if (atk) {
        if (isHost) fireAttack(1, atk);
        else onP2Action?.({ kind: atk });
      }
      if (!isHost && (k === "w" || k === "arrowup")) onP2Action?.({ kind: "jump" });
    };
    const onKU = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKD);
    window.addEventListener("keyup", onKU);
    return () => {
      window.removeEventListener("keydown", onKD);
      window.removeEventListener("keyup", onKU);
    };
  }, [isHost]);

  useEffect(() => {
    if (!isHost || !lastP2Action || lastP2Action.seq === lastSeqRef.current) return;
    lastSeqRef.current = lastP2Action.seq;
    const act = lastP2Action.action;
    if (!act) return;
    if (act.kind === "punch" || act.kind === "kick" || act.kind === "blast") fireAttack(2, act.kind);
    else if (act.kind === "jump" && simRef.current.p2.y >= GROUND - 1) simRef.current.p2.vy = -440;
    else if (act.kind === "state") {
      simRef.current.p2._remoteMove = act.move || 0;
      simRef.current.p2._remoteBlock = Boolean(act.block);
    }
  }, [lastP2Action, isHost]);

  useEffect(() => {
    if (isHost || !onlineRole) return;
    const id = setInterval(() => {
      const k = keysRef.current;
      onP2Action?.({
        kind: "state",
        move: (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0),
        block: Boolean(k.s || k.arrowdown),
      });
    }, 50);
    return () => clearInterval(id);
  }, [isHost, onlineRole]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let syncAcc = 0;

    const drawBrawler = (ctx, f) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.facing, 1);

      const bob = f.state === "idle" ? Math.sin(performance.now() * 0.008) * 2 : 0;
      // Legs
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-12, -32 + bob, 9, 32);
      if (f.state === "kick") {
        ctx.fillRect(4, -36 + bob, 36, 9);
      } else {
        ctx.fillRect(3, -32 + bob, 9, 32);
      }

      // Torso
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(-14, -70 + bob, 28, 40, 6);
      ctx.fill();

      // Head & headband
      ctx.fillStyle = "#f4c89c";
      ctx.beginPath();
      ctx.arc(0, -84 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffda57";
      ctx.fillRect(-13, -91 + bob, 26, 6);

      // Punch / Guard arm
      ctx.fillStyle = "#f4c89c";
      if (f.state === "punch") {
        ctx.fillRect(8, -62 + bob, 34, 9);
      } else if (f.state === "block") {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(10, -74 + bob, 10, 26);
      } else {
        ctx.fillRect(8, -58 + bob, 16, 8);
      }
      ctx.restore();
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = isHost ? simRef.current : (sharedRef.current || simRef.current);

      if (isHost && !s.matchOver) {
        s.clock = Math.max(0, s.clock - dt);
        if (s.bannerT > 0) s.bannerT = Math.max(0, s.bannerT - dt);

        const k = keysRef.current;
        const b = btnRef.current;
        const p1Move = (k.d || k.arrowright || b.right ? 1 : 0) - (k.a || k.arrowleft || b.left ? 1 : 0);
        const p1Block = Boolean(k.s || k.arrowdown || b.block);
        const p1Jump = Boolean(k.w || k.arrowup || b.jump);
        b.jump = false;

        let p2Move = s.p2._remoteMove || 0;
        let p2Block = Boolean(s.p2._remoteBlock);
        let p2Jump = false;

        if (aiMode) {
          const d = s.p1.x - s.p2.x;
          const absD = Math.abs(d);
          s.aiCD -= dt;
          if (absD > 74) p2Move = Math.sign(d);
          else if (absD < 40) p2Move = -Math.sign(d);
          if ((s.p1.state === "punch" || s.p1.state === "kick") && absD < 84) p2Block = Math.random() < 0.65;
          if (s.aiCD <= 0 && s.p2.timer <= 0) {
            s.aiCD = 0.35 + Math.random() * 0.4;
            if (absD > 140 && s.p2.superMeter >= 40 && Math.random() < 0.45) fireAttack(2, "blast");
            else if (absD < 78) fireAttack(2, Math.random() < 0.55 ? "punch" : "kick");
            else if (Math.random() < 0.16) p2Jump = true;
          }
        }

        const stepF = (f, foe, move, block, jump) => {
          f.facing = foe.x >= f.x ? 1 : -1;
          f.superMeter = Math.min(100, f.superMeter + 6 * dt);
          if (f.timer > 0) {
            f.timer -= dt;
            if (f.timer <= 0) { f.timer = 0; f.state = "idle"; }
          }
          if (f.state !== "hurt" && f.timer === 0) {
            if (block) f.state = "block";
            else if (move !== 0) { f.x += move * 230 * dt; f.state = "walk"; }
            else f.state = "idle";
            if (jump && f.y >= GROUND - 1) { f.vy = -450; f.state = "jump"; }
          }
          f.vy += 1280 * dt;
          f.y += f.vy * dt;
          if (f.y > GROUND) { f.y = GROUND; f.vy = 0; }
          f.x = Math.max(42, Math.min(W - 42, f.x));

          if ((f.state === "punch" || f.state === "kick") && !f.hitDone && f.timer < 0.18) {
            const reach = f.state === "punch" ? 60 : 72;
            const d = (foe.x - f.x) * f.facing;
            if (d > -8 && d <= reach && Math.abs(foe.y - f.y) < 58) {
              f.hitDone = true;
              const base = f.state === "punch" ? 10 : 15;
              const dmg = foe.state === "block" ? Math.ceil(base * 0.25) : base;
              foe.hp = Math.max(0, foe.hp - dmg);
              f.superMeter = Math.min(100, f.superMeter + 14);
              if (foe.state !== "block") { foe.state = "hurt"; foe.timer = 0.2; }
              sfx2p.score();
            }
          }
        };

        stepF(s.p1, s.p2, p1Move, p1Block, p1Jump);
        stepF(s.p2, s.p1, p2Move, p2Block, p2Jump);

        s.blasts = s.blasts.filter((bl) => {
          bl.x += bl.vx * dt;
          const target = bl.owner === 1 ? s.p2 : s.p1;
          if (Math.abs(bl.x - target.x) < 28 && Math.abs(bl.y - (target.y - 50)) < 42) {
            const dmg = target.state === "block" ? 7 : 22;
            target.hp = Math.max(0, target.hp - dmg);
            target.state = "hurt";
            target.timer = 0.24;
            sfx2p.score();
            return false;
          }
          return bl.x > 0 && bl.x < W;
        });

        if (s.p1.hp <= 0 || s.p2.hp <= 0 || s.clock <= 0) {
          const rw = s.p1.hp > s.p2.hp ? 1 : 2;
          if (rw === 1) s.p1.wins += 1;
          else s.p2.wins += 1;
          if (s.p1.wins >= 2 || s.p2.wins >= 2) {
            s.matchOver = true;
            s.banner = `${rw === 1 ? s.p1.name : s.p2.name} WINS!`;
            s.bannerT = 5;
            sfx2p.win();
            onMatchEnd?.(rw);
          } else {
            s.round += 1;
            s.p1.hp = 100; s.p2.hp = 100;
            s.p1.x = 165; s.p2.x = 515;
            s.blasts = [];
            s.clock = 60;
            s.banner = `ROUND ${s.round} · BRAWL!`;
            s.bannerT = 1.6;
          }
        }

        syncAcc += dt;
        if (onSyncState && syncAcc > 0.05) {
          syncAcc = 0;
          onSyncState({ p1: s.p1, p2: s.p2, blasts: s.blasts, round: s.round, clock: s.clock, banner: s.banner, bannerT: s.bannerT, matchOver: s.matchOver });
        }
        setHud({ p1Hp: s.p1.hp, p2Hp: s.p2.hp, p1Sup: Math.floor(s.p1.superMeter), p2Sup: Math.floor(s.p2.superMeter), p1Wins: s.p1.wins, p2Wins: s.p2.wins, round: s.round, clock: Math.ceil(s.clock) });
      }

      const ctx = cvRef.current?.getContext("2d");
      if (!ctx) return;

      // Neon Street Alley Arena
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#312e81" : "#1e293b";
        ctx.fillRect(i * 88, 60 + (i % 3) * 20, 82, GROUND - 60);
      }
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "#ffda57";
      ctx.fillRect(0, GROUND, W, 4);

      drawBrawler(ctx, s.p1);
      drawBrawler(ctx, s.p2);

      for (const bl of s.blasts || []) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bl.color;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.bannerT > 0 && s.banner) {
        ctx.fillStyle = "#ffda57";
        ctx.font = "900 28px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.banner, W / 2, 118);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [aiMode, isHost]);

  return (
    <div className="tp-board-card" style={{ textAlign: "center", width: "min(100%, 740px)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
        <div style={{ flex: 1, textAlign: "left" }}>
          <strong>{simRef.current.p1.name} ({hud.p1Wins}W) · Energy {hud.p1Sup}%</strong>
          <div style={{ height: 12, background: "#334155", borderRadius: 6, overflow: "hidden", border: "2px solid #25221f" }}>
            <div style={{ width: `${hud.p1Hp}%`, height: "100%", background: "#3b82f6" }} />
          </div>
        </div>
        <span className="tp-pill" style={{ background: "#ffda57" }}>R{hud.round} · {hud.clock}s</span>
        <div style={{ flex: 1, textAlign: "right" }}>
          <strong>{simRef.current.p2.name} ({hud.p2Wins}W) · Energy {hud.p2Sup}%</strong>
          <div style={{ height: 12, background: "#334155", borderRadius: 6, overflow: "hidden", border: "2px solid #25221f" }}>
            <div style={{ width: `${hud.p2Hp}%`, height: "100%", background: "#ef4444", marginLeft: "auto" }} />
          </div>
        </div>
      </div>

      <canvas ref={cvRef} width={W} height={H} className="tp-canvas" style={{ width: "100%", maxWidth: 680 }} />

      <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
        <button className="tp-btn" onPointerDown={() => triggerBtn("left", true)} onPointerUp={() => triggerBtn("left", false)} onPointerLeave={() => triggerBtn("left", false)}>◀ A</button>
        <button className="tp-btn" onPointerDown={() => triggerBtn("right", true)} onPointerUp={() => triggerBtn("right", false)} onPointerLeave={() => triggerBtn("right", false)}>D ▶</button>
        <button className="tp-btn" onPointerDown={() => triggerBtn("jump", true)} onPointerUp={() => triggerBtn("jump", false)}>Jump (W)</button>
        <button className="tp-btn" onPointerDown={() => triggerBtn("block", true)} onPointerUp={() => triggerBtn("block", false)} onPointerLeave={() => triggerBtn("block", false)}>Guard (S)</button>
        <button className="tp-btn tp-btn-yellow" onClick={() => triggerBtn("punch", true)}>Punch (J)</button>
        <button className="tp-btn tp-btn-mint" onClick={() => triggerBtn("kick", true)}>Kick (K)</button>
        <button className="tp-btn tp-btn-p2" disabled={hud.p1Sup < 40} onClick={() => triggerBtn("blast", true)}>Blast (L · 40%)</button>
      </div>
    </div>
  );
}
