import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 680;
const H = 360;
const GROUND = 296;

function makeFighter(x, facing, name) {
  return {
    x,
    y: GROUND,
    vy: 0,
    facing,
    hp: 100,
    stamina: 100,
    state: "idle", // idle | walk | jump | block | punch | kick | slash | hurt | ko
    timer: 0,
    hitDone: false,
    name,
    wins: 0,
  };
}

export default function ShadowDuelGame({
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
  const myInputRef = useRef({ left: false, right: false, jump: false, block: false });
  const simRef = useRef({
    p1: makeFighter(170, 1, "Shadow"),
    p2: makeFighter(510, -1, aiMode ? "Master AI" : "Rival"),
    round: 1,
    clock: 60,
    banner: "ROUND 1 · FIGHT!",
    bannerT: 1.5,
    sparks: [],
    matchOver: false,
    aiCD: 0.35,
  });
  const sharedRef = useRef(syncedState);
  sharedRef.current = syncedState;
  const lastSeqRef = useRef(0);

  const [hud, setHud] = useState({ p1Hp: 100, p2Hp: 100, p1Wins: 0, p2Wins: 0, round: 1, clock: 60, winner: null });

  const isHost = !onlineRole || onlineRole === 1;

  const triggerAttack = (who, kind) => {
    const f = who === 1 ? simRef.current.p1 : simRef.current.p2;
    if (f.state === "hurt" || f.state === "ko" || f.timer > 0) return;
    if (kind === "slash" && f.stamina < 25) return;
    if (kind === "slash") f.stamina -= 25;
    f.state = kind;
    f.timer = kind === "punch" ? 0.24 : kind === "kick" ? 0.34 : 0.42;
    f.hitDone = false;
    sfx2p.hit();
  };

  const triggerMoveBtn = (kind, down) => {
    if (!isHost) {
      if (down) onP2Action?.({ kind });
      else if (kind === "left" || kind === "right" || kind === "block") onP2Action?.({ kind: `stop_${kind}` });
      return;
    }
    if (kind === "left") myInputRef.current.left = down;
    else if (kind === "right") myInputRef.current.right = down;
    else if (kind === "block") myInputRef.current.block = down;
    else if (kind === "jump" && down) myInputRef.current.jump = true;
    else if (down) triggerAttack(1, kind);
  };

  useEffect(() => {
    const onKD = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (e.repeat) return;
      const atk = k === "j" || k === "z" ? "punch" : k === "k" || k === "x" ? "kick" : k === "l" || k === "c" ? "slash" : null;
      if (atk) {
        if (isHost) triggerAttack(1, atk);
        else onP2Action?.({ kind: atk });
      }
      if (!isHost && (k === "w" || k === "arrowup")) onP2Action?.({ kind: "jump" });
    };
    const onKU = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onKD);
    window.addEventListener("keyup", onKU);
    return () => {
      window.removeEventListener("keydown", onKD);
      window.removeEventListener("keyup", onKU);
    };
  }, [isHost]);

  // Apply P2 remote actions when online host
  useEffect(() => {
    if (!isHost || !lastP2Action || lastP2Action.seq === lastSeqRef.current) return;
    lastSeqRef.current = lastP2Action.seq;
    const act = lastP2Action.action;
    if (!act) return;
    const p2 = simRef.current.p2;
    if (act.kind === "punch" || act.kind === "kick" || act.kind === "slash") triggerAttack(2, act.kind);
    else if (act.kind === "jump" && p2.y >= GROUND - 1) p2.vy = -440;
    else if (act.kind === "state") {
      p2._remoteMove = act.move || 0;
      p2._remoteBlock = Boolean(act.block);
    }
  }, [lastP2Action, isHost]);

  // Send P2 continuous movement in online mode
  useEffect(() => {
    if (isHost || !onlineRole) return;
    const id = setInterval(() => {
      const k = keysRef.current;
      const move = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
      const block = Boolean(k.s || k.arrowdown);
      onP2Action?.({ kind: "state", move, block });
    }, 50);
    return () => clearInterval(id);
  }, [isHost, onlineRole]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let syncAcc = 0;

    const drawShadowFighter = (ctx, f, color, glow) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.facing, 1);

      const t = performance.now() * 0.006;
      const bob = f.state === "idle" ? Math.sin(t) * 2.5 : 0;

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(0, GROUND - f.y + 4, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Head & flowing headband
      ctx.beginPath();
      ctx.arc(0, -82 + bob, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -86 + bob);
      ctx.quadraticCurveTo(-24, -84 + Math.sin(t * 1.8) * 5, -34, -76 + Math.cos(t * 1.5) * 4);
      ctx.stroke();

      // Torso
      ctx.strokeStyle = color;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, -68 + bob);
      ctx.lineTo(f.state === "kick" ? -6 : 2, -36 + bob);
      ctx.stroke();

      // Legs
      ctx.lineWidth = 9;
      const stride = f.state === "walk" ? Math.sin(t * 2.4) * 18 : 13;
      ctx.beginPath();
      ctx.moveTo(0, -36 + bob);
      ctx.lineTo(-stride, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -36 + bob);
      if (f.state === "kick") {
        ctx.lineTo(48, -42);
      } else {
        ctx.lineTo(stride, 0);
      }
      ctx.stroke();

      // Arms + Katana
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, -64 + bob);
      if (f.state === "block") {
        ctx.lineTo(18, -56);
        ctx.lineTo(14, -76);
      } else if (f.state === "punch") {
        ctx.lineTo(44, -62);
      } else if (f.state === "slash") {
        ctx.lineTo(38, -58);
      } else {
        ctx.lineTo(18, -48 + bob);
      }
      ctx.stroke();

      // Katana blade
      ctx.strokeStyle = glow;
      ctx.lineWidth = f.state === "slash" ? 5 : 3;
      ctx.beginPath();
      if (f.state === "slash") {
        ctx.moveTo(34, -60);
        ctx.lineTo(74, -44);
        ctx.stroke();
        // Slash crescent arc
        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(18, -58, 56, -0.7, 0.45);
        ctx.stroke();
      } else if (f.state === "block") {
        ctx.moveTo(14, -84);
        ctx.lineTo(20, -38);
        ctx.stroke();
      } else {
        ctx.moveTo(16, -48 + bob);
        ctx.lineTo(36, -74 + bob);
        ctx.stroke();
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
        const mi = myInputRef.current;

        // P1 Input
        const p1Move = (k.d || k.arrowright || mi.right ? 1 : 0) - (k.a || k.arrowleft || mi.left ? 1 : 0);
        const p1Block = Boolean(k.s || k.arrowdown || mi.block);
        const p1Jump = Boolean(k.w || k.arrowup || mi.jump);
        mi.jump = false;

        // P2 AI Bot or Remote
        let p2Move = s.p2._remoteMove || 0;
        let p2Block = Boolean(s.p2._remoteBlock);
        let p2Jump = false;

        if (aiMode) {
          const distX = s.p1.x - s.p2.x;
          const absD = Math.abs(distX);
          s.aiCD -= dt;
          if (absD > 72) {
            p2Move = Math.sign(distX);
          } else if (absD < 44) {
            p2Move = -Math.sign(distX);
          }
          if ((s.p1.state === "slash" || s.p1.state === "kick") && absD < 95) {
            p2Block = Math.random() < 0.72;
          }
          if (s.aiCD <= 0 && s.p2.timer <= 0 && s.p2.state !== "hurt") {
            s.aiCD = 0.36 + Math.random() * 0.42;
            if (absD < 82) {
              const r = Math.random();
              if (r < 0.42) triggerAttack(2, "punch");
              else if (r < 0.76) triggerAttack(2, "kick");
              else triggerAttack(2, "slash");
            } else if (Math.random() < 0.18) {
              p2Jump = true;
            }
          }
        }

        const stepFighter = (f, foe, moveDir, wantBlock, wantJump) => {
          f.facing = foe.x >= f.x ? 1 : -1;
          f.stamina = Math.min(100, f.stamina + 14 * dt);

          if (f.timer > 0) {
            f.timer -= dt;
            if (f.timer <= 0) {
              f.timer = 0;
              f.state = "idle";
            }
          }

          if (f.state !== "hurt" && f.state !== "ko" && f.timer === 0) {
            if (wantBlock) {
              f.state = "block";
            } else if (moveDir !== 0) {
              f.x += moveDir * 215 * dt;
              if (f.y >= GROUND - 1) f.state = "walk";
            } else if (f.y >= GROUND - 1) {
              f.state = "idle";
            }
            if (wantJump && f.y >= GROUND - 1) {
              f.vy = -440;
              f.state = "jump";
              sfx2p.hit();
            }
          }

          f.vy += 1250 * dt;
          f.y += f.vy * dt;
          if (f.y > GROUND) {
            f.y = GROUND;
            f.vy = 0;
            if (f.state === "jump") f.state = "idle";
          }
          f.x = Math.max(44, Math.min(W - 44, f.x));

          // Hit resolution
          if ((f.state === "punch" || f.state === "kick" || f.state === "slash") && !f.hitDone && f.timer < 0.2) {
            const reach = f.state === "punch" ? 64 : f.state === "kick" ? 74 : 92;
            const d = (foe.x - f.x) * f.facing;
            if (d > -10 && d <= reach && Math.abs(foe.y - f.y) < 62) {
              f.hitDone = true;
              const baseDmg = f.state === "punch" ? 9 : f.state === "kick" ? 13 : 20;
              const blocked = foe.state === "block";
              const dmg = blocked ? Math.ceil(baseDmg * 0.25) : baseDmg;
              foe.hp = Math.max(0, foe.hp - dmg);
              foe.x = Math.max(44, Math.min(W - 44, foe.x + f.facing * (blocked ? 10 : 22)));
              if (!blocked) {
                foe.state = "hurt";
                foe.timer = 0.22;
              }
              sfx2p.score();
              for (let i = 0; i < 8; i++) {
                s.sparks.push({
                  x: (f.x + foe.x) / 2,
                  y: foe.y - 54,
                  vx: (Math.random() - 0.5) * 260,
                  vy: -Math.random() * 180,
                  life: 0.28,
                });
              }
            }
          }
        };

        stepFighter(s.p1, s.p2, p1Move, p1Block, p1Jump);
        stepFighter(s.p2, s.p1, p2Move, p2Block, p2Jump);

        // Update sparks
        s.sparks = s.sparks.filter((sp) => {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          return sp.life > 0;
        });

        // Round End Check
        if (s.p1.hp <= 0 || s.p2.hp <= 0 || s.clock <= 0) {
          const roundWinner = s.p1.hp > s.p2.hp ? 1 : 2;
          if (roundWinner === 1) s.p1.wins += 1;
          else s.p2.wins += 1;

          if (s.p1.wins >= 2 || s.p2.wins >= 2) {
            s.matchOver = true;
            s.banner = `${roundWinner === 1 ? s.p1.name : s.p2.name} WINS!`;
            s.bannerT = 5;
            sfx2p.win();
            onMatchEnd?.(roundWinner);
          } else {
            s.round += 1;
            s.p1.hp = 100;
            s.p2.hp = 100;
            s.p1.x = 170;
            s.p2.x = 510;
            s.clock = 60;
            s.banner = `ROUND ${s.round} · FIGHT!`;
            s.bannerT = 1.6;
          }
        }

        syncAcc += dt;
        if (onSyncState && syncAcc > 0.05) {
          syncAcc = 0;
          onSyncState({
            p1: s.p1,
            p2: s.p2,
            round: s.round,
            clock: s.clock,
            banner: s.banner,
            bannerT: s.bannerT,
            sparks: s.sparks,
            matchOver: s.matchOver,
          });
        }
        setHud({
          p1Hp: s.p1.hp,
          p2Hp: s.p2.hp,
          p1Wins: s.p1.wins,
          p2Wins: s.p2.wins,
          round: s.round,
          clock: Math.ceil(s.clock),
          winner: s.matchOver ? (s.p1.wins >= 2 ? 1 : 2) : null,
        });
      }

      // Render atmospheric Shadow Duel sunset dojo
      const ctx = cvRef.current?.getContext("2d");
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#fb923c");
      grad.addColorStop(0.55, "#f43f5e");
      grad.addColorStop(1, "#31102f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Giant setting sun
      ctx.fillStyle = "#fde04788";
      ctx.beginPath();
      ctx.arc(W / 2, 168, 78, 0, Math.PI * 2);
      ctx.fill();

      // Bamboo silhouettes
      ctx.fillStyle = "#1f0c1d88";
      for (const bx of [65, 92, 130, 540, 588, 616]) {
        ctx.fillRect(bx, 0, 8, GROUND);
      }

      // Dojo floor
      ctx.fillStyle = "#180a18";
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.strokeStyle = "#fde04755";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, GROUND);
      ctx.lineTo(W, GROUND);
      ctx.stroke();

      drawShadowFighter(ctx, s.p1, "#0f0714", "#38bdf8");
      drawShadowFighter(ctx, s.p2, "#0f0714", "#ff716c");

      // Sparks
      ctx.fillStyle = "#ffda57";
      for (const sp of s.sparks || []) {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.bannerT > 0 && s.banner) {
        ctx.fillStyle = "#fffaf2";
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
          <strong>{simRef.current.p1.name} ({hud.p1Wins}W)</strong>
          <div style={{ height: 12, background: "#334155", borderRadius: 6, overflow: "hidden", border: "2px solid #25221f" }}>
            <div style={{ width: `${hud.p1Hp}%`, height: "100%", background: "#38bdf8", transition: "width 0.1s" }} />
          </div>
        </div>
        <span className="tp-pill" style={{ background: "#ffda57" }}>R{hud.round} · {hud.clock}s</span>
        <div style={{ flex: 1, textAlign: "right" }}>
          <strong>{simRef.current.p2.name} ({hud.p2Wins}W)</strong>
          <div style={{ height: 12, background: "#334155", borderRadius: 6, overflow: "hidden", border: "2px solid #25221f" }}>
            <div style={{ width: `${hud.p2Hp}%`, height: "100%", background: "#ff716c", marginLeft: "auto", transition: "width 0.1s" }} />
          </div>
        </div>
      </div>

      <canvas ref={cvRef} width={W} height={H} className="tp-canvas" style={{ width: "100%", maxWidth: 680 }} />

      <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
        <button className="tp-btn" onPointerDown={() => triggerMoveBtn("left", true)} onPointerUp={() => triggerMoveBtn("left", false)} onPointerLeave={() => triggerMoveBtn("left", false)}>◀ A</button>
        <button className="tp-btn" onPointerDown={() => triggerMoveBtn("right", true)} onPointerUp={() => triggerMoveBtn("right", false)} onPointerLeave={() => triggerMoveBtn("right", false)}>D ▶</button>
        <button className="tp-btn" onPointerDown={() => triggerMoveBtn("jump", true)} onPointerUp={() => triggerMoveBtn("jump", false)}>Jump (W)</button>
        <button className="tp-btn" onPointerDown={() => triggerMoveBtn("block", true)} onPointerUp={() => triggerMoveBtn("block", false)} onPointerLeave={() => triggerMoveBtn("block", false)}>Block (S)</button>
        <button className="tp-btn tp-btn-yellow" onClick={() => triggerMoveBtn("punch", true)}>Punch (J)</button>
        <button className="tp-btn tp-btn-mint" onClick={() => triggerMoveBtn("kick", true)}>Kick (K)</button>
        <button className="tp-btn tp-btn-p2" onClick={() => triggerMoveBtn("slash", true)}>Katana (L)</button>
      </div>
    </div>
  );
}
