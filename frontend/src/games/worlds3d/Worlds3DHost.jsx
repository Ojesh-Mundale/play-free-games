import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { sfx3d } from "./audio3d";
import { startOutbreakCity3D } from "./outbreakCity3d";
import { startHorizonCruise3D } from "./horizonCruise3d";
import { startWildFox3D } from "./wildFox3d";
import { startStuntArena3D } from "./stuntArena3d";
import { startNeonSlope3D } from "./neonSlope3d";
import { useFullscreen } from "../../utils/fullscreen";
import "./worlds3d.css";

const STARTERS = {
  "sandbox-city": startOutbreakCity3D,
  "endless-highway": startHorizonCruise3D,
  "wild-fox-3d": startWildFox3D,
  "stunt-arena-3d": startStuntArena3D,
  "neon-slope-3d": startNeonSlope3D,
};

const HINTS = {
  "sandbox-city": "WASD: Move/Drive · Drag: Camera · Click/E: Shoot · F: Enter/Exit Car · Space: Jump/Brake",
  "endless-highway": "W/S or Up/Down: Speed · A/D: Steer · C: Auto-Cruise · L: Day/Sunset/Night",
  "wild-fox-3d": "WASD: Run · Shift: Sprint · Space: Jump · Drag: Rotate Camera",
  "stunt-arena-3d": "WASD/Arrows: Drive · Shift: Nitro Boost · Space: Brake · 1/2/3 or C: Switch Car",
  "neon-slope-3d": "A / D or Left / Right Arrows: Steer Neon Sphere down endless platforms",
};

export default function Worlds3DHost({ game, bestScore = 0, onSaveScore, onExit }) {
  const wrapRef = useRef(null);
  const mountRef = useRef(null);
  const ctrlRef = useRef(null);
  const [runKey, setRunKey] = useState(0);
  const [muted, setMuted] = useState(sfx3d.muted);
  const [hud, setHud] = useState({ score: 0, stat: "", speedKmh: 0, vehicleName: "", prompt: "" });
  const [gameOverMsg, setGameOverMsg] = useState("");
  const [best, setBest] = useState(bestScore);

  useEffect(() => {
    const mount = mountRef.current;
    const starter = STARTERS[game.slug];
    if (!mount || !starter) return undefined;

    mount.innerHTML = "";
    setGameOverMsg("");

    const ctrl = starter(mount, {
      onHud: (next) => {
        setHud(next);
        if (next.score > best) {
          setBest(next.score);
          onSaveScore?.(next.score);
        }
      },
      onGameOver: (finalScore, msg) => {
        if (finalScore > best) {
          setBest(finalScore);
        }
        onSaveScore?.(finalScore);
        setGameOverMsg(msg || `Final Score: ${finalScore}`);
      },
    });
    ctrlRef.current = ctrl;

    return () => {
      ctrl?.dispose();
      ctrlRef.current = null;
      mount.innerHTML = "";
    };
  }, [game.slug, runKey]);

  const { isFullscreen, toggleFullscreen } = useFullscreen(wrapRef);

  const toggleMute = () => {
    sfx3d.muted = !sfx3d.muted;
    setMuted(sfx3d.muted);
  };

  return (
    <div ref={wrapRef} className="w3d-overlay" role="dialog" aria-label={game.name}>
      <div ref={mountRef} className="w3d-canvas" />

      <div className="w3d-top-bar">
        <div className="w3d-group">
          <button type="button" className="w3d-btn is-coral" aria-label="Exit game" onClick={onExit}>
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <span className="w3d-pill">{game.name}</span>
          <span className="w3d-pill is-yellow" style={{ background: "#ffda57", color: "#25221f" }}>
            Score {hud.score} · Best {Math.max(best, hud.score)}
          </span>
          {hud.stat && <span className="w3d-pill">{hud.stat}</span>}
        </div>

        <div className="w3d-group">
          <button type="button" className="w3d-btn is-mint" aria-label="Restart game" onClick={() => setRunKey((k) => k + 1)}>
            <RotateCcw size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            className="w3d-btn w3d-icon-btn"
            title={muted ? "Unmute Sound" : "Mute Sound"}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            onClick={toggleMute}
          >
            {muted ? <VolumeX size={18} strokeWidth={2.2} aria-hidden="true" /> : <Volume2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="w3d-btn w3d-icon-btn is-sky"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {hud.prompt && (
        <button
          type="button"
          className="w3d-prompt"
          onClick={() => ctrlRef.current?.actionSecondary?.()}
        >
          {hud.prompt}
        </button>
      )}

      {hud.vehicleName && (
        <div className="w3d-speedo">
          <strong>{hud.speedKmh}</strong>
          <span>km/h · {hud.vehicleName}</span>
        </div>
      )}

      <div className="w3d-hint">{HINTS[game.slug] || ""}</div>

      {/* Touch Controls for Phones/Tablets */}
      <div className="w3d-touch-pad">
        <div className="w3d-touch-row">
          <button
            type="button"
            className="w3d-tbtn"
            onPointerDown={() => ctrlRef.current?.setTouch("left", true)}
            onPointerUp={() => ctrlRef.current?.setTouch("left", false)}
            onPointerCancel={() => ctrlRef.current?.setTouch("left", false)}
          >
            ◀
          </button>
          {game.slug !== "neon-slope-3d" && (
            <>
              <button
                type="button"
                className="w3d-tbtn"
                onPointerDown={() => ctrlRef.current?.setTouch("up", true)}
                onPointerUp={() => ctrlRef.current?.setTouch("up", false)}
                onPointerCancel={() => ctrlRef.current?.setTouch("up", false)}
              >
                ▲
              </button>
              <button
                type="button"
                className="w3d-tbtn"
                onPointerDown={() => ctrlRef.current?.setTouch("down", true)}
                onPointerUp={() => ctrlRef.current?.setTouch("down", false)}
                onPointerCancel={() => ctrlRef.current?.setTouch("down", false)}
              >
                ▼
              </button>
            </>
          )}
          <button
            type="button"
            className="w3d-tbtn"
            onPointerDown={() => ctrlRef.current?.setTouch("right", true)}
            onPointerUp={() => ctrlRef.current?.setTouch("right", false)}
            onPointerCancel={() => ctrlRef.current?.setTouch("right", false)}
          >
            ▶
          </button>
        </div>

        <div className="w3d-touch-row">
          {game.slug === "sandbox-city" && (
            <>
              <button type="button" className="w3d-tbtn" style={{ background: "#ff786b" }} onClick={() => ctrlRef.current?.actionPrimary()}>
                Fire
              </button>
              <button type="button" className="w3d-tbtn" style={{ background: "#ffda57" }} onClick={() => ctrlRef.current?.actionSecondary()}>
                Car (F)
              </button>
            </>
          )}
          {game.slug === "stunt-arena-3d" && (
            <>
              <button type="button" className="w3d-tbtn" style={{ background: "#a1edcf" }} onClick={() => ctrlRef.current?.actionPrimary()}>
                Car
              </button>
              <button type="button" className="w3d-tbtn" style={{ background: "#ffda57" }} onClick={() => ctrlRef.current?.actionSecondary()}>
                Nitro
              </button>
            </>
          )}
          {game.slug === "endless-highway" && (
            <>
              <button type="button" className="w3d-tbtn" style={{ background: "#a1edcf" }} onClick={() => ctrlRef.current?.actionPrimary()}>
                Cruise
              </button>
              <button type="button" className="w3d-tbtn" style={{ background: "#ffda57" }} onClick={() => ctrlRef.current?.actionSecondary()}>
                Sky
              </button>
            </>
          )}
          {game.slug === "wild-fox-3d" && (
            <button type="button" className="w3d-tbtn" style={{ background: "#a1edcf" }} onClick={() => ctrlRef.current?.actionPrimary()}>
              Jump
            </button>
          )}
        </div>
      </div>

      {gameOverMsg && (
        <div className="w3d-modal-backdrop">
          <div className="w3d-modal">
            <h2 style={{ margin: "0 0 8px" }}>{game.name}</h2>
            <p style={{ margin: "0 0 14px", fontWeight: 700 }}>{gameOverMsg}</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button type="button" className="w3d-btn is-mint" onClick={() => setRunKey((k) => k + 1)}>
                Play Again
              </button>
              <button type="button" className="w3d-btn is-coral" onClick={onExit}>
                Back to Games
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
