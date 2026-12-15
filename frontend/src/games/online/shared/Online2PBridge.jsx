import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { sfx2p } from "../../two-player/shared/sfx";

const ChessGame = lazy(() => import("../../two-player/chess/ChessGame"));
const ConnectFourGame = lazy(() => import("../../two-player/connect-four/ConnectFourGame"));
const CheckersGame = lazy(() => import("../../two-player/checkers/CheckersGame"));
const DotsAndBoxesGame = lazy(() => import("../../two-player/dots-and-boxes/DotsAndBoxesGame"));

// Online synchronized realtime/physics 2P arena for Air Hockey, Table Tennis,
// Tug of War, Reaction Duel, Carrom, Mini Golf, Finger Football, and Table Curling.
function OnlineRealtime2PArena({ slug, myRole, gameState, onAction }) {
  const cvRef = useRef(null);
  const shared = gameState?.sharedState;
  const p2Act = gameState?.lastP2Action;
  const p1SimRef = useRef(null);
  const lastSeqRef = useRef(0);
  const keysRef = useRef({});
  const pointerPtRef = useRef(null);
  const [uiMsg, setUiMsg] = useState("");
  const [curlAim, setCurlAim] = useState({ angle: 0, power: 65, curl: 0 });
  const dragRef = useRef({ active: false, x: 0, y: 0, target: null });

  const sendState = (st) => onAction({ type: "syncState", state: st });
  const sendP2 = (action) => onAction({ type: "p2Action", action });
  const finish = (winner) => onAction({ type: "finishMatch", winner });

  useEffect(() => {
    const kd = (e) => {
      const key = e.key.toLowerCase();
      keysRef.current[key] = true;
      if (e.repeat) return;
      if (slug === "tug-of-war" && (key === " " || key === "w" || key === "arrowup" || key === "enter")) {
        e.preventDefault();
        if (myRole === 1 && p1SimRef.current && p1SimRef.current.s1 >= 12) {
          p1SimRef.current.vel -= p1SimRef.current.s1 > 35 ? 10 : 5;
          p1SimRef.current.s1 = Math.max(0, p1SimRef.current.s1 - 12);
          sfx2p.hit();
        } else if (myRole === 2) {
          sendP2({ kind: "pull" });
          sfx2p.hit();
        }
      } else if (slug === "reaction-duel" && (key === " " || key === "w" || key === "arrowup" || key === "enter")) {
        e.preventDefault();
        if (myRole === 1 && p1SimRef.current) handleReactionTap(1, p1SimRef.current);
        else if (myRole === 2) sendP2({ kind: "tap" });
      }
    };
    const ku = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [myRole, slug]);

  // Initialize P1 authoritative simulation state once
  useEffect(() => {
    if (myRole !== 1 || p1SimRef.current) return;
    if (slug === "air-hockey") {
      p1SimRef.current = {
        p1: { x: 90, y: 180 },
        p2: { x: 550, y: 180 },
        puck: { x: 320, y: 180, vx: 180, vy: 110 },
        s1: 0,
        s2: 0,
      };
    } else if (slug === "table-tennis") {
      p1SimRef.current = { p1Y: 180, p2Y: 180, ball: { x: 320, y: 180, vx: 290, vy: 110 }, s1: 0, s2: 0 };
    } else if (slug === "tug-of-war") {
      p1SimRef.current = { pos: 0, vel: 0, s1: 100, s2: 100 };
    } else if (slug === "reaction-duel") {
      p1SimRef.current = { round: 1, s1: 0, s2: 0, phase: "waiting", goAt: Date.now() + 2000 + Math.random() * 2000, msg: "Wait for GREEN!" };
    } else if (slug === "carrom") {
      const coins = [{ kind: "q", x: 240, y: 240, vx: 0, vy: 0, r: 10, col: "#ef4444" }];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        coins.push({ kind: i % 2 === 0 ? "w" : "b", x: 240 + Math.cos(a) * 32, y: 240 + Math.sin(a) * 32, vx: 0, vy: 0, r: 10, col: i % 2 === 0 ? "#fff8e7" : "#25221f" });
      }
      p1SimRef.current = { coins, striker: { x: 240, y: 400, vx: 0, vy: 0, r: 14 }, turn: 1, s1: 0, s2: 0, moving: false };
    } else if (slug === "mini-golf") {
      p1SimRef.current = {
        b1: { x: 80, y: 170, vx: 0, vy: 0, strokes: 0, holed: false },
        b2: { x: 80, y: 195, vx: 0, vy: 0, strokes: 0, holed: false },
        turn: 1,
        hole: { x: 550, y: 180 },
        moving: false,
      };
    } else if (slug === "finger-football") {
      p1SimRef.current = {
        discs: [
          { team: 1, x: 100, y: 180, vx: 0, vy: 0, r: 18 },
          { team: 1, x: 200, y: 110, vx: 0, vy: 0, r: 18 },
          { team: 1, x: 200, y: 250, vx: 0, vy: 0, r: 18 },
          { team: 2, x: 540, y: 180, vx: 0, vy: 0, r: 18 },
          { team: 2, x: 440, y: 110, vx: 0, vy: 0, r: 18 },
          { team: 2, x: 440, y: 250, vx: 0, vy: 0, r: 18 },
        ],
        ball: { x: 320, y: 180, vx: 0, vy: 0, r: 12 },
        turn: 1,
        s1: 0,
        s2: 0,
        moving: false,
      };
    } else if (slug === "table-curling") {
      p1SimRef.current = { stones: [], turn: 1, throwsLeft: 6, s1: 0, s2: 0, moving: false };
    }
    if (p1SimRef.current) sendState(p1SimRef.current);
  }, [myRole, slug]);

  // Process incoming P2 actions on P1 host
  useEffect(() => {
    if (myRole !== 1 || !p2Act || !p1SimRef.current || p2Act.seq <= lastSeqRef.current) return;
    lastSeqRef.current = p2Act.seq;
    const s = p1SimRef.current;

    if (slug === "air-hockey" && p2Act.kind === "pad") {
      s.p2.x = Math.max(350, Math.min(610, p2Act.x));
      s.p2.y = Math.max(30, Math.min(330, p2Act.y));
    } else if (slug === "table-tennis" && p2Act.kind === "padY") {
      s.p2Y = Math.max(45, Math.min(315, p2Act.y));
    } else if (slug === "tug-of-war" && p2Act.kind === "pull" && s.s2 >= 12) {
      s.vel += s.s2 > 35 ? 10 : 5;
      s.s2 = Math.max(0, s.s2 - 12);
    } else if (slug === "reaction-duel" && p2Act.kind === "tap") {
      handleReactionTap(2, s);
    } else if (slug === "carrom" && p2Act.kind === "shot" && s.turn === 2 && !s.moving) {
      s.striker.x = p2Act.sx;
      s.striker.vx = p2Act.vx;
      s.striker.vy = p2Act.vy;
      s.moving = true;
    } else if (slug === "mini-golf" && p2Act.kind === "putt" && s.turn === 2 && !s.moving) {
      s.b2.vx = p2Act.vx;
      s.b2.vy = p2Act.vy;
      s.b2.strokes += 1;
      s.moving = true;
    } else if (slug === "finger-football" && p2Act.kind === "flick" && s.turn === 2 && !s.moving) {
      const d = s.discs[p2Act.idx];
      if (d) { d.vx = p2Act.vx; d.vy = p2Act.vy; s.moving = true; }
    } else if (slug === "table-curling" && p2Act.kind === "throw" && s.turn === 2 && !s.moving) {
      s.stones.push({ team: 2, x: 80, y: 170, vx: p2Act.vx, vy: p2Act.vy, curl: p2Act.curl, r: 15 });
      s.throwsLeft -= 1;
      s.moving = true;
    }
  }, [p2Act, myRole, slug]);

  const handleReactionTap = (who, s) => {
    const opp = who === 1 ? 2 : 1;
    if (s.phase === "result") return;
    if (s.phase === "waiting") {
      if (opp === 1) s.s1 += 1; else s.s2 += 1;
      s.msg = `P${who} false started! Point to P${opp}!`;
    } else {
      const ms = Date.now() - s.goAt;
      if (who === 1) s.s1 += 1; else s.s2 += 1;
      s.msg = `P${who} reacted in ${ms}ms!`;
    }
    if (s.s1 >= 3 || s.s2 >= 3 || s.round >= 5) {
      const w = s.s1 > s.s2 ? 1 : 2;
      sendState({ ...s });
      finish(w);
    } else {
      s.phase = "result";
      sendState({ ...s });
      setTimeout(() => {
        if (!p1SimRef.current) return;
        p1SimRef.current.round += 1;
        p1SimRef.current.phase = "waiting";
        p1SimRef.current.goAt = Date.now() + 1800 + Math.random() * 2400;
        p1SimRef.current.msg = `Round ${p1SimRef.current.round}/5 — Wait for GREEN!`;
        sendState({ ...p1SimRef.current });
      }, 1500);
    }
  };

  // Authoritative P1 simulation tick (20Hz sync)
  useEffect(() => {
    if (myRole !== 1) return;
    const id = setInterval(() => {
      const s = p1SimRef.current;
      if (!s) return;
      const k = keysRef.current;

      if (slug === "air-hockey") {
        if (k.w) s.p1.y -= 9;
        if (k.s) s.p1.y += 9;
        if (k.a) s.p1.x -= 9;
        if (k.d) s.p1.x += 9;
        if (pointerPtRef.current) {
          s.p1.x = Math.max(30, Math.min(290, pointerPtRef.current.x));
          s.p1.y = Math.max(30, Math.min(330, pointerPtRef.current.y));
        }
        s.puck.x += s.puck.vx * 0.05;
        s.puck.y += s.puck.vy * 0.05;
        if (s.puck.y < 18 || s.puck.y > 342) s.puck.vy *= -0.95;
        for (const pad of [s.p1, s.p2]) {
          const dx = s.puck.x - pad.x, dy = s.puck.y - pad.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 38) {
            s.puck.vx = (dx / dist) * 340;
            s.puck.vy = (dy / dist) * 340;
          }
        }
        if (s.puck.x < 14) {
          if (Math.abs(s.puck.y - 180) < 62) { s.s2 += 1; s.puck = { x: 320, y: 180, vx: 200, vy: 90 }; if (s.s2 >= 7) return finish(2); }
          else s.puck.vx = Math.abs(s.puck.vx);
        }
        if (s.puck.x > 626) {
          if (Math.abs(s.puck.y - 180) < 62) { s.s1 += 1; s.puck = { x: 320, y: 180, vx: -200, vy: 90 }; if (s.s1 >= 7) return finish(1); }
          else s.puck.vx = -Math.abs(s.puck.vx);
        }
        sendState({ ...s });
      } else if (slug === "table-tennis") {
        if (k.w) s.p1Y -= 10;
        if (k.s) s.p1Y += 10;
        if (pointerPtRef.current) s.p1Y = pointerPtRef.current.y;
        s.p1Y = Math.max(45, Math.min(315, s.p1Y));
        s.ball.x += s.ball.vx * 0.05;
        s.ball.y += s.ball.vy * 0.05;
        if (s.ball.y < 14 || s.ball.y > 346) s.ball.vy *= -1;
        if (s.ball.vx < 0 && s.ball.x <= 40 && Math.abs(s.ball.y - s.p1Y) <= 44) s.ball.vx = Math.abs(s.ball.vx) * 1.05;
        if (s.ball.vx > 0 && s.ball.x >= 600 && Math.abs(s.ball.y - s.p2Y) <= 44) s.ball.vx = -Math.abs(s.ball.vx) * 1.05;
        if (s.ball.x < 0) { s.s2 += 1; s.ball = { x: 320, y: 180, vx: 290, vy: 110 }; if (s.s2 >= 7) return finish(2); }
        if (s.ball.x > 640) { s.s1 += 1; s.ball = { x: 320, y: 180, vx: -290, vy: 110 }; if (s.s1 >= 7) return finish(1); }
        sendState({ ...s });
      } else if (slug === "tug-of-war") {
        s.pos += s.vel * 0.45;
        s.vel *= 0.84;
        s.s1 = Math.min(100, s.s1 + 1.5);
        s.s2 = Math.min(100, s.s2 + 1.5);
        if (s.pos <= -100) return finish(1);
        if (s.pos >= 100) return finish(2);
        sendState({ ...s });
      } else if (slug === "reaction-duel") {
        if (s.phase === "waiting" && Date.now() >= s.goAt) {
          s.phase = "go";
          s.msg = "TAP NOW!";
          sendState({ ...s });
        }
      } else if (s.moving) {
        if (slug === "carrom") {
          const all = [...s.coins, s.striker];
          for (const d of all) {
            d.x += d.vx * 0.05; d.y += d.vy * 0.05; d.vx *= 0.94; d.vy *= 0.94;
            if (d.x < 38 || d.x > 442) d.vx *= -0.85;
            if (d.y < 38 || d.y > 442) d.vy *= -0.85;
          }
          for (let i = 0; i < all.length; i++) {
            for (let j = i + 1; j < all.length; j++) {
              const a = all[i], b = all[j];
              const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
              if (dist > 0 && dist < a.r + b.r) {
                const nx = dx / dist, ny = dy / dist;
                const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                if (vn > 0) { a.vx -= vn * nx; a.vy -= vn * ny; b.vx += vn * nx; b.vy += vn * ny; }
              }
            }
          }
          const pockets = [[44, 44], [436, 44], [44, 436], [436, 436]];
          s.coins = s.coins.filter((c) => {
            if (pockets.some(([px, py]) => Math.hypot(c.x - px, c.y - py) < 20)) {
              if (c.kind === "w") s.s1 += 1; else if (c.kind === "b") s.s2 += 1; else { if (s.turn === 1) s.s1 += 3; else s.s2 += 3; }
              return false;
            }
            return true;
          });
          if (all.every((d) => Math.hypot(d.vx, d.vy) < 8)) {
            for (const d of all) { d.vx = 0; d.vy = 0; }
            s.moving = false;
            s.turn = s.turn === 1 ? 2 : 1;
            s.striker = { x: 240, y: s.turn === 1 ? 400 : 80, vx: 0, vy: 0, r: 14 };
            if (!s.coins.some((c) => c.kind === "w") || !s.coins.some((c) => c.kind === "b")) return finish(s.s1 >= s.s2 ? 1 : 2);
          }
          sendState({ ...s });
        } else if (slug === "mini-golf") {
          const b = s.turn === 1 ? s.b1 : s.b2;
          b.x += b.vx * 0.05; b.y += b.vy * 0.05; b.vx *= 0.94; b.vy *= 0.94;
          if (b.x < 26 || b.x > 614) b.vx *= -0.82;
          if (b.y < 26 || b.y > 334) b.vy *= -0.82;
          if (Math.hypot(b.x - s.hole.x, b.y - s.hole.y) < 16) { b.holed = true; b.vx = 0; b.vy = 0; }
          if (Math.hypot(b.vx, b.vy) < 8) {
            b.vx = 0; b.vy = 0; s.moving = false;
            if (s.b1.holed && s.b2.holed) return finish(s.b1.strokes <= s.b2.strokes ? 1 : 2);
            const nextT = s.turn === 1 ? 2 : 1;
            s.turn = (nextT === 1 ? s.b1.holed : s.b2.holed) ? s.turn : nextT;
          }
          sendState({ ...s });
        } else if (slug === "finger-football") {
          const all = [...s.discs, s.ball];
          for (const d of all) {
            d.x += d.vx * 0.05; d.y += d.vy * 0.05; d.vx *= 0.94; d.vy *= 0.94;
            if (d.y < 24 || d.y > 336) d.vy *= -0.85;
            if (d === s.ball && Math.abs(d.y - 180) < 55) {
              if (d.x < 18) { s.s2 += 1; s.ball = { x: 320, y: 180, vx: 0, vy: 0, r: 12 }; s.moving = false; if (s.s2 >= 3) return finish(2); }
              if (d.x > 622) { s.s1 += 1; s.ball = { x: 320, y: 180, vx: 0, vy: 0, r: 12 }; s.moving = false; if (s.s1 >= 3) return finish(1); }
            }
            if (d.x < 24 || d.x > 616) d.vx *= -0.85;
          }
          for (let i = 0; i < all.length; i++) {
            for (let j = i + 1; j < all.length; j++) {
              const a = all[i], b = all[j];
              const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
              if (dist > 0 && dist < a.r + b.r) {
                const nx = dx / dist, ny = dy / dist;
                const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                if (vn > 0) { a.vx -= vn * nx; a.vy -= vn * ny; b.vx += vn * nx; b.vy += vn * ny; }
              }
            }
          }
          if (s.moving && all.every((d) => Math.hypot(d.vx, d.vy) < 8)) {
            for (const d of all) { d.vx = 0; d.vy = 0; }
            s.moving = false;
            s.turn = s.turn === 1 ? 2 : 1;
          }
          sendState({ ...s });
        } else if (slug === "table-curling") {
          for (const st of s.stones) {
            st.x += st.vx * 0.05; st.y += st.vy * 0.05;
            if (Math.hypot(st.vx, st.vy) > 15) st.vy += st.curl * 0.05;
            st.vx *= 0.94; st.vy *= 0.94;
          }
          if (s.stones.every((st) => Math.hypot(st.vx, st.vy) < 8)) {
            for (const st of s.stones) { st.vx = 0; st.vy = 0; }
            s.moving = false;
            if (s.throwsLeft <= 0) {
              const sorted = [...s.stones].sort((a, b) => Math.hypot(a.x - 520, a.y - 170) - Math.hypot(b.x - 520, b.y - 170));
              const w = sorted[0]?.team || 1;
              return finish(w);
            }
            s.turn = s.turn === 1 ? 2 : 1;
          }
          sendState({ ...s });
        }
      }
    }, 50);
    return () => clearInterval(id);
  }, [myRole, slug]);

  // Render canvas for canvas-based 2P games
  useEffect(() => {
    const cv = cvRef.current;
    const ctx = cv?.getContext("2d");
    if (!ctx || !shared) return;

    if (slug === "air-hockey") {
      ctx.fillStyle = "#101828"; ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 632, 352);
      ctx.beginPath(); ctx.moveTo(320, 4); ctx.lineTo(320, 356); ctx.stroke();
      ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(shared.p1.x, shared.p1.y, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fb7185"; ctx.beginPath(); ctx.arc(shared.p2.x, shared.p2.y, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffda57"; ctx.beginPath(); ctx.arc(shared.puck.x, shared.puck.y, 14, 0, Math.PI * 2); ctx.fill();
    } else if (slug === "table-tennis") {
      ctx.fillStyle = "#1d4ed8"; ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.strokeRect(8, 8, 624, 344);
      ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(320, 8); ctx.lineTo(320, 352); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#ffda57"; ctx.fillRect(24, shared.p1Y - 40, 14, 80);
      ctx.fillStyle = "#ff716c"; ctx.fillRect(602, shared.p2Y - 40, 14, 80);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(shared.ball.x, shared.ball.y, 9, 0, Math.PI * 2); ctx.fill();
    } else if (slug === "carrom") {
      ctx.fillStyle = "#7c421d"; ctx.fillRect(0, 0, 480, 480);
      ctx.fillStyle = "#f9e3be"; ctx.fillRect(30, 30, 420, 420);
      for (const [px, py] of [[44, 44], [436, 44], [44, 436], [436, 436]]) {
        ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.arc(px, py, 18, 0, Math.PI * 2); ctx.fill();
      }
      for (const c of shared.coins || []) {
        ctx.fillStyle = c.col; ctx.strokeStyle = "#25221f"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#ffda57"; ctx.beginPath(); ctx.arc(shared.striker.x, shared.striker.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (slug === "mini-golf") {
      ctx.fillStyle = "#4ade80"; ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.arc(shared.hole.x, shared.hole.y, 14, 0, Math.PI * 2); ctx.fill();
      if (!shared.b1.holed) { ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.arc(shared.b1.x, shared.b1.y, 9, 0, Math.PI * 2); ctx.fill(); }
      if (!shared.b2.holed) { ctx.fillStyle = "#ffda57"; ctx.beginPath(); ctx.arc(shared.b2.x, shared.b2.y, 9, 0, Math.PI * 2); ctx.fill(); }
    } else if (slug === "finger-football") {
      ctx.fillStyle = "#22c55e"; ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.strokeRect(16, 16, 608, 328);
      ctx.beginPath(); ctx.moveTo(320, 16); ctx.lineTo(320, 344); ctx.stroke();
      for (const d of shared.discs || []) {
        ctx.fillStyle = d.team === 1 ? "#3b82f6" : "#ef4444";
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(shared.ball.x, shared.ball.y, 12, 0, Math.PI * 2); ctx.fill();
    } else if (slug === "table-curling") {
      ctx.fillStyle = "#e0f2fe"; ctx.fillRect(0, 0, 640, 340);
      for (const [r, col] of [[70, "#3b82f6"], [48, "#fff"], [26, "#ef4444"]]) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(520, 170, r, 0, Math.PI * 2); ctx.fill();
      }
      for (const st of shared.stones || []) {
        ctx.fillStyle = st.team === 1 ? "#ffda57" : "#ff716c";
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, [shared, slug]);

  if (!shared) return <div className="on-card">Syncing online match...</div>;

  const toPt = (e, w = 640, h = 360) => {
    const r = cvRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * w) / r.width, y: ((e.clientY - r.top) * h) / r.height };
  };

  if (slug === "tug-of-war") {
    const doPull = () => {
      if (myRole === 1 && p1SimRef.current && p1SimRef.current.s1 >= 12) {
        p1SimRef.current.vel -= p1SimRef.current.s1 > 35 ? 10 : 5;
        p1SimRef.current.s1 = Math.max(0, p1SimRef.current.s1 - 12);
        sfx2p.hit();
      } else if (myRole === 2) {
        sendP2({ kind: "pull" });
        sfx2p.hit();
      }
    };
    return (
      <div className="on-card" style={{ textAlign: "center" }}>
        <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <span className="on-pill">P1 Stamina: {Math.round(shared.s1)}%</span>
          <strong>You are Player {myRole}</strong>
          <span className="on-pill">P2 Stamina: {Math.round(shared.s2)}%</span>
        </div>
        <div style={{ height: 28, borderRadius: 99, border: "2.5px solid #25221f", background: "#e2e8f0", position: "relative", marginBottom: 14 }}>
          <div style={{ position: "absolute", left: `${50 + shared.pos * 0.45}%`, top: -6, width: 16, height: 36, background: "#ef4444", border: "2px solid #25221f", transform: "translateX(-50%)" }} />
        </div>
        <button className="on-btn on-btn-yellow" style={{ padding: "18px 28px", fontSize: 18 }} onPointerDown={doPull}>
          PULL ROPE!
        </button>
      </div>
    );
  }

  if (slug === "reaction-duel") {
    const doTap = () => {
      if (myRole === 1 && p1SimRef.current) handleReactionTap(1, p1SimRef.current);
      else if (myRole === 2) sendP2({ kind: "tap" });
    };
    return (
      <div className="on-card" style={{ textAlign: "center" }}>
        <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <span className="on-pill">P1: {shared.s1}</span>
          <strong>Round {shared.round}/5 · You are P{myRole}</strong>
          <span className="on-pill">P2: {shared.s2}</span>
        </div>
        <div
          style={{
            padding: 30,
            borderRadius: 14,
            border: "3px solid #25221f",
            background: shared.phase === "go" ? "#4ade80" : "#ff786b",
            color: "#25221f",
            fontWeight: 900,
            fontSize: 22,
            marginBottom: 14,
          }}
        >
          {shared.msg}
        </div>
        <button className="on-btn on-btn-yellow" style={{ padding: "22px 32px", fontSize: 18 }} onPointerDown={doTap}>
          REACT NOW!
        </button>
      </div>
    );
  }

  const cw = slug === "carrom" ? 480 : 640;
  const ch = slug === "carrom" ? 480 : slug === "table-curling" ? 340 : 360;

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <span className="on-pill">You: Player {myRole}</span>
        <strong>
          {shared.s1 != null ? `P1: ${shared.s1} · P2: ${shared.s2}` : `Turn: Player ${shared.turn || 1}`}
        </strong>
        {shared.turn && <span className="on-pill" style={{ background: shared.turn === myRole ? "#a1edcf" : "#e2e8f0" }}>{shared.turn === myRole ? "YOUR TURN" : "OPPONENT TURN"}</span>}
      </div>

      <canvas
        ref={cvRef}
        width={cw}
        height={ch}
        style={{ width: "100%", maxWidth: cw, height: "auto", borderRadius: 12, border: "2.5px solid #25221f", touchAction: "none" }}
        onPointerDown={(e) => {
          const pt = toPt(e, cw, ch);
          if (slug === "air-hockey" || slug === "table-tennis") {
            cvRef.current.setPointerCapture(e.pointerId);
            if (myRole === 1) pointerPtRef.current = pt;
            else sendP2(slug === "air-hockey" ? { kind: "pad", x: pt.x, y: pt.y } : { kind: "padY", y: pt.y });
          } else if (shared.turn === myRole && !shared.moving) {
            cvRef.current.setPointerCapture(e.pointerId);
            dragRef.current = { active: true, x: pt.x, y: pt.y, target: pt };
          }
        }}
        onPointerMove={(e) => {
          const pt = toPt(e, cw, ch);
          if (slug === "air-hockey" || slug === "table-tennis") {
            if (e.buttons || e.pointerType === "touch") {
              if (myRole === 1) pointerPtRef.current = pt;
              else sendP2(slug === "air-hockey" ? { kind: "pad", x: pt.x, y: pt.y } : { kind: "padY", y: pt.y });
            }
          } else if (dragRef.current.active) {
            dragRef.current.x = pt.x;
            dragRef.current.y = pt.y;
          }
        }}
        onPointerUp={() => {
          if (!dragRef.current.active) return;
          dragRef.current.active = false;
          const dx = dragRef.current.target.x - dragRef.current.x;
          const dy = dragRef.current.target.y - dragRef.current.y;
          if (Math.hypot(dx, dy) < 8) return;
          if (slug === "carrom") {
            const vx = dx * 4, vy = dy * 4;
            if (myRole === 1 && p1SimRef.current) { p1SimRef.current.striker.vx = vx; p1SimRef.current.striker.vy = vy; p1SimRef.current.moving = true; }
            else sendP2({ kind: "shot", sx: shared.striker.x, vx, vy });
          } else if (slug === "mini-golf") {
            const vx = dx * 4.2, vy = dy * 4.2;
            if (myRole === 1 && p1SimRef.current) { p1SimRef.current.b1.vx = vx; p1SimRef.current.b1.vy = vy; p1SimRef.current.b1.strokes += 1; p1SimRef.current.moving = true; }
            else sendP2({ kind: "putt", vx, vy });
          } else if (slug === "finger-football") {
            const idx = (shared.discs || []).findIndex((d) => d.team === myRole && Math.hypot(d.x - dragRef.current.target.x, d.y - dragRef.current.target.y) < 34);
            if (idx >= 0) {
              const vx = dx * 5, vy = dy * 5;
              if (myRole === 1 && p1SimRef.current) { p1SimRef.current.discs[idx].vx = vx; p1SimRef.current.discs[idx].vy = vy; p1SimRef.current.moving = true; }
              else sendP2({ kind: "flick", idx, vx, vy });
            }
          }
        }}
      />

      {slug === "table-curling" && (
        <div className="on-row" style={{ justifyContent: "center", marginTop: 10 }}>
          <label style={{ fontSize: 12 }}>Aim {curlAim.angle}° <input type="range" min={-20} max={20} value={curlAim.angle} onChange={(e) => setCurlAim({ ...curlAim, angle: Number(e.target.value) })} /></label>
          <label style={{ fontSize: 12 }}>Power {curlAim.power}% <input type="range" min={30} max={100} value={curlAim.power} onChange={(e) => setCurlAim({ ...curlAim, power: Number(e.target.value) })} /></label>
          <label style={{ fontSize: 12 }}>Curl {curlAim.curl > 0 ? "R" : curlAim.curl < 0 ? "L" : "0"} <input type="range" min={-1} max={1} step={0.5} value={curlAim.curl} onChange={(e) => setCurlAim({ ...curlAim, curl: Number(e.target.value) })} /></label>
          <button
            className="on-btn on-btn-yellow"
            disabled={shared.turn !== myRole || shared.moving}
            onClick={() => {
              const rad = (curlAim.angle * Math.PI) / 180;
              const spd = 220 + curlAim.power * 3.8;
              const vx = Math.cos(rad) * spd, vy = Math.sin(rad) * spd;
              const curlForce = curlAim.curl * 48;
              if (myRole === 1 && p1SimRef.current) {
                p1SimRef.current.stones.push({ team: 1, x: 80, y: 170, vx, vy, curl: curlForce, r: 15 });
                p1SimRef.current.throwsLeft -= 1;
                p1SimRef.current.moving = true;
              } else sendP2({ kind: "throw", vx, vy, curl: curlForce });
            }}
          >
            Slide Stone
          </button>
        </div>
      )}
      {uiMsg && <p>{uiMsg}</p>}
    </div>
  );
}

export default function Online2PBridge({ slug, gameState, onAction }) {
  const myRole = gameState?.myRole || 1;
  const syncedState = gameState?.sharedState || null;
  const onSyncState = (st) => onAction({ type: "syncState", state: st });
  const onMatchEnd = (winner) => onAction({ type: "finishMatch", winner });

  return (
    <Suspense fallback={<div className="on-card">Loading {slug}...</div>}>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <span className="on-pill" style={{ background: myRole === 1 ? "#82bfff" : "#ff716c" }}>
          Online 2-Player · You are Player {myRole}
        </span>
        {slug === "chess" ? (
          <ChessGame onlineRole={myRole} syncedState={syncedState} onSyncState={onSyncState} onMatchEnd={onMatchEnd} onRematch={() => {}} />
        ) : slug === "connect-four" ? (
          <ConnectFourGame onlineRole={myRole} syncedState={syncedState} onSyncState={onSyncState} onMatchEnd={onMatchEnd} onRematch={() => {}} />
        ) : slug === "checkers" ? (
          <CheckersGame onlineRole={myRole} syncedState={syncedState} onSyncState={onSyncState} onMatchEnd={onMatchEnd} onRematch={() => {}} />
        ) : slug === "dots-and-boxes" ? (
          <DotsAndBoxesGame onlineRole={myRole} syncedState={syncedState} onSyncState={onSyncState} onMatchEnd={onMatchEnd} onRematch={() => {}} />
        ) : (
          <OnlineRealtime2PArena slug={slug} myRole={myRole} gameState={gameState} onAction={onAction} />
        )}
      </div>
    </Suspense>
  );
}
