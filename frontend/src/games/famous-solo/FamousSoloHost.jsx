import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { H, soloAudio, W } from "./soloAudio";
import { useFullscreen } from "../../utils/fullscreen";
import { createMetroSurfer } from "./metroSurfer";
import { createCrossyHop } from "./crossyHop";
import { createCubeBeat } from "./cubeBeat";
import { createJetpackDash } from "./jetpackDash";
import { createMotoStuntX } from "./motoStuntX";
import { createBridgeMad } from "./bridgeMad";
import { createTrapDevil } from "./trapDevil";
import { createSwingHook } from "./swingHook";
import { createRopeCandy } from "./ropeCandy";
import { createJungleMart } from "./jungleMart";
import ElementMixGame from "./ElementMixGame";
import CookieFactoryGame from "./CookieFactoryGame";
import "./famousSolo.css";

const CANVAS_FACTORIES = {
  "metro-surfer": createMetroSurfer,
  "crossy-hop": createCrossyHop,
  "cube-beat": createCubeBeat,
  "jetpack-dash": createJetpackDash,
  "moto-stunt-x": createMotoStuntX,
  "bridge-mad": createBridgeMad,
  "trap-devil": createTrapDevil,
  "swing-hook": createSwingHook,
  "rope-candy": createRopeCandy,
  "jungle-mart": createJungleMart,
};

export default function FamousSoloHost({ game, bestScore = 0, onSaveScore, onExit }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [runKey, setRunKey] = useState(0);
  const [muted, setMuted] = useState(soloAudio.muted);
  const [best, setBest] = useState(bestScore);
  const [hud, setHud] = useState({ score: 0, stat: "", dead: false, msg: "" });
  const [controls, setControls] = useState([]);
  const [tip, setTip] = useState("");

  const isHtmlGame = game.slug === "element-mix" || game.slug === "cookie-factory";

  useEffect(() => {
    if (isHtmlGame) {
      setControls([]);
      setTip(
        game.slug === "element-mix"
          ? "Combine 2 elements to discover 45+ unique items in your lab!"
          : "Tap the giant cookie & buy upgrades to grow your bakery empire!",
      );
      return undefined;
    }

    const factory = CANVAS_FACTORIES[game.slug];
    const canvas = canvasRef.current;
    if (!factory || !canvas) return undefined;

    const ctx = canvas.getContext("2d");
    const inst = factory();
    gameRef.current = inst;
    setControls(inst.controls || []);
    setTip(inst.tip || "");
    setHud({ score: 0, stat: "", dead: false, msg: "" });

    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect();
      return [
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
        ((e.clientY - rect.top) / Math.max(1, rect.height)) * H,
      ];
    };

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      inst.onKeyDown?.(k);
    };
    const onKeyUp = (e) => inst.onKeyUp?.(e.key.toLowerCase());
    const onDown = (e) => {
      const [x, y] = toLocal(e);
      inst.onPointerDown?.(x, y);
    };
    const onMove = (e) => {
      const [x, y] = toLocal(e);
      inst.onPointerMove?.(x, y);
    };
    const onUp = () => inst.onPointerUp?.();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let prev = performance.now();
    let raf = 0;
    let lastHud = 0;

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.035, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      const res = inst.update(dt);
      ctx.clearRect(0, 0, W, H);
      inst.draw(ctx);

      if (now - lastHud > 80 || res.dead) {
        lastHud = now;
        setHud(res);
        if (res.score > best) {
          setBest(res.score);
          onSaveScore?.(res.score);
        }
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      gameRef.current = null;
    };
  }, [game.slug, runKey, isHtmlGame]);

  const { isFullscreen, toggleFullscreen } = useFullscreen(wrapRef);

  const toggleMute = () => {
    soloAudio.muted = !soloAudio.muted;
    setMuted(soloAudio.muted);
  };

  const restart = () => {
    if (gameRef.current?.reset) {
      gameRef.current.reset();
      setHud({ score: 0, stat: "", dead: false, msg: "" });
    } else {
      setRunKey((k) => k + 1);
    }
  };

  return (
    <div ref={wrapRef} className="fs-overlay" role="dialog" aria-label={game.name}>
      <div className="fs-bar">
        <div className="fs-group">
          <button type="button" className="fs-btn is-coral" aria-label="Exit game" onClick={onExit}>
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <span className="fs-pill">{game.name}</span>
          <span className="fs-pill" style={{ background: "#ffda57", color: "#25221f" }}>
            Score {hud.score} · Best {Math.max(best, hud.score)}
          </span>
          {hud.stat && <span className="fs-pill">{hud.stat}</span>}
        </div>

        <div className="fs-group">
          <button type="button" className="fs-btn is-mint" aria-label="Restart game" onClick={restart}>
            <RotateCcw size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            className="fs-btn fs-icon-btn"
            title={muted ? "Unmute Sound" : "Mute Sound"}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            onClick={toggleMute}
          >
            {muted ? <VolumeX size={18} strokeWidth={2.2} aria-hidden="true" /> : <Volume2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="fs-btn fs-icon-btn is-sky"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="fs-stage">
        {game.slug === "element-mix" ? (
          <ElementMixGame
            onScoreUpdate={(sc, stat) => {
              setHud({ score: sc, stat, dead: false, msg: "" });
              if (sc > best) {
                setBest(sc);
                onSaveScore?.(sc);
              }
            }}
          />
        ) : game.slug === "cookie-factory" ? (
          <CookieFactoryGame
            onScoreUpdate={(sc, stat) => {
              setHud({ score: sc, stat, dead: false, msg: "" });
              if (sc > best) {
                setBest(sc);
                onSaveScore?.(sc);
              }
            }}
          />
        ) : (
          <>
            <canvas ref={canvasRef} width={W} height={H} className="fs-canvas" />
            {controls.length > 0 && (
              <div className="fs-controls">
                {controls.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    className="fs-tbtn"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      c.onDown?.();
                    }}
                    onPointerUp={() => c.onUp?.()}
                    onPointerCancel={() => c.onUp?.()}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {tip && <div className="fs-tip">{tip}</div>}

        {hud.dead && (
          <div className="w3d-modal-backdrop" style={{ position: "absolute", inset: 0, zIndex: 10, background: "rgba(15,23,42,0.72)", display: "grid", placeItems: "center" }}>
            <div style={{ background: "#f7f5f0", color: "#25221f", border: "3px solid #25221f", borderRadius: 16, boxShadow: "6px 6px 0 #25221f", padding: 20, maxWidth: 380, width: "92%", textAlign: "center" }}>
              <h2 style={{ margin: "0 0 8px" }}>{game.name}</h2>
              <p style={{ margin: "0 0 14px", fontWeight: 700 }}>{hud.msg || `Score: ${hud.score}`}</p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                <button type="button" className="fs-btn is-mint" onClick={restart}>
                  Continue / Play Again
                </button>
                <button type="button" className="fs-btn is-coral" onClick={onExit}>
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
