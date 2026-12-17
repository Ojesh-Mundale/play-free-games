import { games, catalog } from "./catalog";
import { startTutorial, stopTutorial } from "./tutorial";
import { buildPhysicsGame } from "./games/physics";
import { buildPuzzleGame } from "./games/puzzles";
import { buildMusicStrategyGame } from "./games/musicStrategy";
import { buildAdventureGame } from "./games/adventure";
import { trackEvent } from "./seo/analytics";
import { enterFullscreen, exitFullscreen, isFullscreenActive } from "./utils/fullscreen";
let mod3dPromise = null;
const load3D = () => (mod3dPromise ??= import("./games/games3d"));
export function init(prefs, save, render, onExit) {
  const $ = (s) => document.querySelector(s),
    el = (id) => document.getElementById(id),
    rec = prefs.rec,
    dlg = $("#player");
  const cv = $("canvas"),
    ctx = cv.getContext("2d"),
    pi = Math.PI,
    rand = (n) => Math.random() * n,
    int = (n) => Math.floor(rand(n)),
    cl = (n, a, b) => Math.max(a, Math.min(n, b)),
    dist = (x, y, a, b) => Math.hypot(x - a, y - b),
    yellow = "#ffda57",
    red = "#ff716c",
    mint = "#7ff0c7",
    blue = "#82bfff",
    violet = "#b597ff",
    white = "#fffaf2",
    ink = "#201e30",
    colors = [red, yellow, mint, blue, violet],
    dirs = ["Left", "Up", "Down", "Right"],
    arrows = ["←", "↑", "↓", "→"],
    many = (n, f) => Array.from({ length: n }, (_, j) => f(j));
  ctx.scale(2, 2);
  function box(x, y, w, h, f, k = 4) {
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, k);
    ctx.fill();
  }
  function dot(x, y, r, f) {
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * pi);
    ctx.fill();
  }
  function line(x, y, a, b, f, w = 2) {
    ctx.strokeStyle = f;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }
  function label(s, x, y, f = white, size = 16) {
    ctx.fillStyle = f;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + size + "px Inter, sans-serif";
    ctx.fillText(s, x, y);
  }
  function guy(x, y, f = mint, r = 10) {
    box(x - r, y - r, r * 2, r * 2, f, r * 0.5);
    dot(x - r * 0.4, y - 1, 1.7, ink);
    dot(x + r * 0.4, y - 1, 1.7, ink);
  }
  function jewel(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pi / 4);
    box(-7, -7, 14, 14, yellow, 2);
    box(-5, -5, 4, 4, white, 1);
    ctx.restore();
  }
  let audio,
    id,
    mode,
    points,
    t,
    frame,
    prev,
    keys = {},
    update,
    action,
    drag,
    release,
    extraKeyDown,
    cleanupFn,
    buttons,
    particles = [],
    playedRun = false;
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function beep(hz = 550) {
    if (prefs.mute) return;
    try {
      audio ??= new AudioContext();
      audio.resume();
      let o = audio.createOscillator(),
        a = audio.createGain();
      o.frequency.value = hz;
      o.connect(a);
      a.connect(audio.destination);
      a.gain.value = 0.06;
      a.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.14);
      o.start();
      o.stop(audio.currentTime + 0.15);
    } catch {}
  }
  function add(n = 1, x = 180, y = 180) {
    points += n;
    beep(525 + (points % 6) * 60);
    if (!reducedMotion) {
      for (let j = 0; j < 12; j++)
        particles.push({ x, y, v: rand(180) - 90, u: -rand(120), life: 0.45 });
    }
  }
  function record() {
    if (points > (prefs.best[id] || 0)) {
      prefs.best[id] = points;
      save();
    }
  }
  function hud() {
    el("score").textContent = "Score " + points;
    el("best").textContent = "Best " + Math.max(points, prefs.best[id] || 0);
  }
  function cover(title, msg, btn, fn, showTut = false) {
    stopTutorial();
    el("cover").innerHTML =
      "<h2>" +
      title +
      "</h2>" +
      (showTut
        ? '<span class="tut-tag">HOW TO PLAY</span><canvas class="tut-cv" width="480" height="248"></canvas>'
        : "") +
      "<p>" +
      msg +
      "</p><button class=cta>" +
      btn +
      "</button>";
    if (showTut) startTutorial($(".tut-cv"), id, reducedMotion);
    $("#cover button").onclick = fn;
    el("pause").disabled = true;
  }
  function end(msg = "Game over", isWin = false) {
    if (mode != "play") return;
    mode = "end";
    record();
    trackEvent("game_complete", { game_slug: catalog[id]?.slug || String(id), score: points, win: Boolean(isWin) });
    if (isWin) {
      beep(580);
      setTimeout(() => beep(780), 90);
    } else {
      beep(156);
    }
    cover(
      msg,
      "Score " + points + " · Best " + (prefs.best[id] || 0),
      "Play again",
      () => start(id, true),
    );
  }
  function pause() {
    if (mode == "paused") return resume();
    if (mode != "play") return;
    mode = "paused";
    record();
    keys = {};
    release();
    cover("Paused", el("tip").textContent, "Resume", resume, true);
  }
  function resume() {
    stopTutorial();
    mode = "play";
    el("cover").innerHTML = "";
    el("pause").disabled = false;
    prev = performance.now();
    beep(420);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }
  function loop(now) {
    if (mode != "play") return;
    let dt = cl((now - prev) / 1000, 0, 0.035);
    prev = now;
    t += dt;
    paint(dt);
    if (mode == "play") frame = requestAnimationFrame(loop);
  }
  function paint(dt) {
    let bg = ctx.createLinearGradient(0, 0, 0, 360);
    bg.addColorStop(0, "#312d51");
    bg.addColorStop(1, "#19182a");
    box(0, 0, 360, 360, bg, 0);
    for (let z = 0; z < 62; z++)
      dot((z * 113) % 360, (z * z * 37 + z * 11) % 360, 1, "#ffffff32");
    update(dt);
    particles = particles.filter((p) => {
      p.x += p.v * dt;
      p.y += p.u * dt;
      p.u += 400 * dt;
      p.life -= dt;
      dot(p.x, p.y, 2, yellow);
      return p.life > 0;
    });
    hud();
  }
  function padMove(s) {
    return [
      ((keys.Right || 0) - (keys.Left || 0)) * s,
      ((keys.Down || 0) - (keys.Up || 0)) * s,
    ];
  }
  function renderControls(list) {
    el("controls").replaceChildren();
    list.forEach((v, j) => {
      let b = document.createElement("button");
      if (typeof v === "string") {
        let k = list === arrows ? dirs[j] : "Space";
        b.textContent = v;
        b.ariaLabel = k == "Space" ? v : k;
        b.onpointerdown = (e) => {
          e.preventDefault();
          b.setPointerCapture(e.pointerId);
          press(k);
        };
        b.onlostpointercapture =
          b.onpointerup =
          b.onpointercancel =
            () => delete keys[k];
        b.onclick = (e) => {
          if (e.detail === 0) {
            press(k);
            delete keys[k];
          }
        };
      } else {
        b.textContent = v.label;
        b.ariaLabel = v.ariaLabel || v.label;
        if (v.disabled) b.disabled = true;
        if (v.active) b.className = "ctrl-active";
        if (v.color) b.style.background = v.color;
        if (v.color) b.style.color = "#201e30";
        b.onpointerdown = (e) => {
          e.preventDefault();
          if (v.disabled) return;
          b.setPointerCapture(e.pointerId);
          if (v.key) keys[v.key] = 1;
          if (v.onPress) v.onPress();
          else if (v.key) action(v.key);
        };
        b.onlostpointercapture =
          b.onpointerup =
          b.onpointercancel =
            () => {
              if (v.key) delete keys[v.key];
              if (v.onRelease) v.onRelease();
            };
        b.onclick = (e) => {
          if (e.detail === 0 && !v.disabled) {
            if (v.onPress) v.onPress();
            else if (v.key) press(v.key);
            if (v.key) delete keys[v.key];
          }
        };
      }
      el("controls").append(b);
    });
  }
  let launchSeq = 0;
  async function start(i, auto = false) {
    const seq = ++launchSeq;
    cancelAnimationFrame(frame);
    if (cleanupFn) {
      try { cleanupFn(); } catch {}
      cleanupFn = null;
    }
    if (id != null) record();
    id = i;
    t = points = 0;
    particles = [],
    playedRun = false;
    keys = {};
    mode = "ready";
    drag = release = () => {};
    action = () => {};
    extraKeyDown = null;
    buttons = ["Tap"];
    el("nameplate").textContent = games[i];
    el("controls").replaceChildren();
    if (!dlg.open) dlg.showModal();
    if (i >= 20 && i <= 22) {
      cover(games[i], "Loading 3D scene...", "Play", () => {});
      await load3D();
      if (seq !== launchSeq || !dlg.open) return;
    }
    let tip = await build(i);
    if (seq !== launchSeq || !dlg.open) return;
    el("tip").textContent = tip;
    if (buttons.length && !el("controls").childElementCount) renderControls(buttons);
    paint(0);
    function play() {
      playedRun = true;
      if (rec.includes(i)) rec.splice(rec.indexOf(i), 1);
      rec.unshift(i);
      save();
      trackEvent(auto ? "game_restart" : "game_start", { game_slug: catalog[i]?.slug || String(i) });
      resume();
    }
    if (auto) play();
    else cover(games[i], tip, "Play", play, true);
  }
  function press(k) {
    if (mode != "play") return;
    keys[k] = 1;
    action(k);
  }
  function point(e) {
    let a = cv.getBoundingClientRect();
    return [
      ((e.clientX - a.left) * 360) / a.width,
      ((e.clientY - a.top) * 360) / a.height,
    ];
  }
  cv.onpointerdown = (e) => {
    if (mode != "play") return;
    cv.setPointerCapture(e.pointerId);
    action("Touch", ...point(e));
  };
  cv.onpointermove = (e) => {
    if (mode == "play" && cv.hasPointerCapture(e.pointerId)) drag(...point(e));
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (mode == "play") release();
  };
  function key(e) {
    return (
      { a: "Left", w: "Up", d: "Right", s: "Down", " ": "Space" }[
        e.key.toLowerCase()
      ] || e.key.replace("Arrow", "")
    );
  }
  async function toggleFullscreen() {
    if (isFullscreenActive()) {
      await exitFullscreen();
    } else {
      await enterFullscreen(dlg);
    }
  }
  window.addEventListener("keydown", (e) => {
    if (!dlg.open) return;
    if (e.key.toLowerCase() == "f" && !e.repeat) {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (e.key.toLowerCase() == "p" && !e.repeat) {
      pause();
      return;
    }
    if (mode == "play" && extraKeyDown && !e.repeat && extraKeyDown(e)) return;
    let k = key(e);
    if (!dirs.includes(k) && k != "Space") return;
    e.preventDefault();
    if (e.repeat) return;
    if (mode != "play" && k == "Space") $("#cover button")?.click();
    else press(k);
  });
  window.onkeyup = (e) => delete keys[key(e)];
  window.addEventListener("blur", () => {
    if (mode == "play") pause();
  });
  dlg.onclose = () => {
    if (isFullscreenActive()) {
      exitFullscreen();
    }
    stopTutorial();
    record();
    mode = "closed";
    cancelAnimationFrame(frame);
    if (cleanupFn) {
      try { cleanupFn(); } catch {}
      cleanupFn = null;
    }
    render();
    if (playedRun) {
      playedRun = false;
      onExit?.();
    }
  };
  el("back").onclick = () => dlg.close();
  el("pause").onclick = pause;
  el("reset").onclick = () => start(id, true);
  if (el("fullscreen-btn")) el("fullscreen-btn").onclick = toggleFullscreen;
  async function build(i) {
    if (i >= 20) {
      const api = {
        cv,
        ctx,
        pi,
        rand,
        int,
        cl,
        dist,
        many,
        box,
        dot,
        line,
        label,
        guy,
        jewel,
        colors,
        yellow,
        red,
        mint,
        blue,
        violet,
        white,
        ink,
        keys,
        getKeys: () => keys,
        padMove,
        reducedMotion,
        add,
        beep,
        end,
        getScore: () => points,
        setScore: (v) => {
          points = v;
        },
        getTime: () => t,
        setButtons(btns) {
          buttons = btns;
          renderControls(btns);
        },
        setHandlers(h) {
          if (h.update) update = h.update;
          if (h.action) action = h.action;
          if (h.drag) drag = h.drag;
          if (h.release) release = h.release;
          if (h.keyDown) extraKeyDown = h.keyDown;
          if (h.cleanup) cleanupFn = h.cleanup;
        },
      };
      if (i <= 22) {
        const { build3DGame } = await load3D();
        return build3DGame(i, api);
      }
      return (
        buildAdventureGame(api, i) ||
        buildPhysicsGame(i, api) ||
        buildPuzzleGame(i, api) ||
        buildMusicStrategyGame(i, api)
      );
    }
    let x = 180,
      y = 180,
      u = 0,
      v = 0,
      a = [],
      b = 0,
      m = 0,
      z = 0,
      L = 0;
    if ([0, 1, 4, 17, 19].includes(i)) {
      let kind = 0,
        N = i == 4 || i == 1 ? 3 : 2,
        goal = 1,
        gx = 395,
        passed = false;
      y = i == 0 ? 294 : 180;
      buttons = [
        {
          0: "Flip",
          1: "Change color",
          4: "Change shape",
          17: "Reverse polarity",
          19: "Switch world",
        }[i],
      ];
      action = () => {
        kind = (kind + 1) % N;
        beep(320);
      };
      function token(X, Y, k) {
        if (i == 4) {
          if (!k) dot(X, Y, 15, mint);
          else if (k == 1) box(X - 14, Y - 14, 28, 28, yellow);
          else {
            ctx.beginPath();
            ctx.moveTo(X, Y - 16);
            ctx.lineTo(X + 17, Y + 14);
            ctx.lineTo(X - 17, Y + 14);
            ctx.fillStyle = red;
            ctx.fill();
          }
        } else if (i == 17) {
          dot(X, Y, 18, k ? red : blue);
          label(k ? "+" : "−", X, Y, ink, 23);
        } else if (i == 1) {
          dot(X, Y, 16, colors[k]);
          label(k + 1, X, Y, ink);
        } else guy(X, Y, k ? violet : mint, 12);
      }
      update = (d) => {
        gx -= d * Math.min(355, 145 + points * 10);
        if (i == 0) {
          v += (kind ? -1450 : 1450) * d;
          y = cl(y + v * d, 65, 295);
          if (y == 65 || y == 295) v = 0;
          for (let h of [36, 308]) box(0, h, 360, 16, blue);
          box(gx - 15, goal ? 52 : 207, 30, 101, red);
          if (Math.abs(gx - 68) < 26 && (goal ? y < 165 : y > 195)) end();
        } else if (i == 19) {
          for (let k of [0, 1]) {
            box(0, 70 + k * 120, 360, 100, k ? "#695192" : "#216366");
            token(68, 120 + k * 120, k);
            if (kind != k) box(0, 70 + k * 120, 360, 100, "#10092eb0");
          }
          box(gx - 13, 86 + goal * 120, 26, 68, red);
          if (Math.abs(gx - 68) < 23 && kind == goal) end();
        } else {
          line(0, 180, 360, 180, "#ffffff33");
          for (let h of [30, 214])
            box(gx - 12, h, 24, 116, i == 1 ? colors[goal] : blue);
          token(gx, 180, goal);
          if (!passed && gx <= 68 && (goal == kind) == (i == 17))
            end("Missed gate");
        }
        if (i != 19) token(68, y, kind);
        if (gx <= (i == 0 || i == 19 ? 39 : 68) && !passed && mode == "play") {
          passed = true;
          add(1, 68, y);
        }
        if (gx < -20) {
          gx = 390;
          passed = false;
          goal = int(N);
        }
      };
      return {
        0: "Tap or use Space to flip gravity. Avoid the red pillars.",
        1: "Tap or use Space to match the color and number at each gate.",
        4: "Tap or use Space to cycle through circle, square and triangle. Match the gate.",
        17: "Tap or use Space to reverse your magnet. Pair opposite signs at each gate.",
        19: "Tap or use Space to switch lanes before you hit a red wall.",
      }[i];
    }
    if (i == 2) {
      let angle = 0,
        spin = 1,
        flight = false,
        planets = [
          [90, 249],
          [268, 105],
        ],
        cur = 0;
      buttons = ["Launch"];
      action = () => {
        if (!flight) {
          flight = true;
          u = Math.cos(angle) * 205;
          v = Math.sin(angle) * 205;
        }
      };
      update = (d) => {
        let [cx, cy] = planets[cur],
          [tx, ty] = planets[1 - cur];
        for (let [j, [X, Y]] of planets.entries()) {
          dot(X, Y, 47, "#ffffff18");
          dot(X, Y, 32, j == cur ? violet : yellow);
          dot(X - 9, Y - 11, 8, "#ffffff66");
          label(j == cur ? "" : "GO", X, Y, ink);
        }
        if (!flight) {
          angle += spin * d * (1.7 + Math.min(points * 0.12, 2));
          x = cx + 47 * Math.cos(angle);
          y = cy + 47 * Math.sin(angle);
          line(x, y, x + 31 * Math.cos(angle), y + 31 * Math.sin(angle), white);
        } else {
          x += u * d;
          y += v * d;
          if (dist(x, y, tx, ty) < 43) {
            add(1, x, y);
            angle = Math.atan2(y - ty, x - tx);
            flight = false;
            cur = 1 - cur;
            spin *= -1;
            planets[1 - cur] = [
              cur ? 55 + rand(86) : 220 + rand(80),
              cur ? 215 + rand(85) : 55 + rand(90),
            ];
          }
          if (x < 0 || x > 360 || y < 0 || y > 360) end("Lost in space");
        }
        guy(x, y);
      };
      return "Tap or press Space when the white guide points toward the gold planet.";
    }
    if (i == 5) {
      let left = 98,
        w = 164,
        h = 278;
      a = [[left, w]];
      x = 0;
      u = 1;
      buttons = ["Stack"];
      action = () => {
        let start = Math.max(x, left),
          over = Math.min(x + w, left + w) - start;
        if (over <= 0) return end("Tower complete");
        if (Math.abs(left - x) < 5) {
          start = left;
          over = w;
        }
        left = start;
        w = over;
        a.push([left, w]);
        add(1, left + w / 2, h - 22);
        if (a.length > 11) a.shift();
        h = 300 - 22 * a.length;
        u *= -1;
        x = u > 0 ? 0 : 360 - w;
      };
      update = (d) => {
        x += d * u * Math.min(355, 117 + points * 12);
        if (x < 0 || x > 360 - w) {
          u *= -1;
          x = cl(x, 0, 360 - w);
        }
        a.forEach(([l, W], j) => {
          let Y = 300 - 22 * j;
          box(l, Y, W, 21, colors[j % 5]);
          for (let n = 6; n < W - 6; n += 15) box(l + n, Y + 6, 6, 8, ink, 1);
        });
        box(x, h, w, 21, white);
        line(0, 322, 360, 322, mint, 4);
      };
      return "Tap or press Space to stack each floor. Overhangs fall away.";
    }
    if (i == 10) {
      let angle = (-2.6 * 114) / 64,
        r = 12,
        target = 0;
      buttons = ["Reverse"];
      action = () => (spin *= -1);
      let spin = 1;
      update = (d) => {
        angle += d * spin * 2.6;
        r += d * Math.min(175, 64 + points * 6);
        for (let n = 0; n < 5; n++) {
          ctx.beginPath();
          ctx.arc(180, 180, (r + n * 37) % 185, 0, pi * 2);
          ctx.strokeStyle = "#69549a";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(180, 180, r, target + 0.69, target + pi * 2 - 0.69);
        ctx.strokeStyle = red;
        ctx.lineWidth = 11;
        ctx.stroke();
        guy(180 + 126 * Math.cos(angle), 180 + 126 * Math.sin(angle));
        if (r >= 126) {
          if (Math.cos(angle - target) < Math.cos(0.64))
            return end("Tunnel closed");
          add();
          r = 12;
          target = rand(2 * pi);
        }
      };
      return "Tap or use Space to reverse orbit. Pass through the opening as each ring reaches you.";
    }
    if (i == 9) {
      buttons = [];
      let drawing = false,
        obstacles = [],
        pen = [];
      function level() {
        drawing = false;
        pen = [];
        obstacles = many(5, (j) => [
          73 + j * 53,
          55 + rand(250),
          Math.min(42, 22 + points * 2),
        ]);
      }
      level();
      action = (k, X, Y) => {
        if (k == "Touch" && dist(X, Y, 26, 180) < 23) {
          drawing = true;
          pen = [[26, 180]];
        }
      };
      drag = (X, Y) => {
        if (!drawing) return;
        let [A, B] = pen.at(-1),
          n = Math.ceil(dist(A, B, X, Y) / 3);
        for (let j = 1; j <= n; j++) {
          let h = A + ((X - A) * j) / n,
            l = B + ((Y - B) * j) / n;
          if (
            h < 0 ||
            l < 0 ||
            h > 360 ||
            l > 360 ||
            obstacles.some(([a, b, r]) => dist(h, l, a, b) < r + 3)
          ) {
            drawing = false;
            return end("Path blocked");
          }
        }
        pen.push([X, Y]);
        if (dist(X, Y, 334, 180) < 19) {
          add(1, 334, 180);
          level();
        }
      };
      release = () => {
        drawing = false;
        pen = [];
      };
      update = () => {
        dot(26, 180, 19, mint);
        dot(334, 180, 19, yellow);
        obstacles.forEach(([a, b, r]) => dot(a, b, r, red));
        pen.forEach(([a, b], j) => {
          if (j) line(...pen[j - 1], a, b, white, 5);
        });
      };
      return "Drag from the mint circle to the gold circle without touching red. Lift to redraw.";
    }
    if (i == 12) {
      buttons = [];
      let grid = many(5, () => many(5, () => -1)),
        next = 0,
        px = 2;
      function drop(j) {
        let h = 4;
        while (h >= 0 && grid[h][j] != -1) h--;
        if (h < 0) return;
        grid[h][j] = next;
        while (true) {
          let match = false;
          outer: for (let row = 4; row >= 0; row--)
            for (let col = 0; col < 5; col++) {
              let f = grid[row][col];
              if (f < 0) continue;
              for (let [R, C] of [
                [row, col + 1],
                [row - 1, col],
              ])
                if (grid[R]?.[C] === f) {
                  grid[row][col]++;
                  grid[R][C] = -1;
                  add(2 ** (f + 1), 52 + 64 * col, 82 + 60 * row);
                  for (let k = R; k > 0; k--) grid[k][C] = grid[k - 1][C];
                  grid[0][C] = -1;
                  match = true;
                  break outer;
                }
            }
          if (!match) break;
        }
        next = int(3);
        if (grid[0].every((n) => n >= 0)) end("Galaxy full");
      }
      action = (k, X) => {
        if (k == "Touch") drop(cl(Math.floor((X - 20) / 64), 0, 4));
        else if (k == "Space" || k == "Down") drop(px);
        else px = cl(px + (k == "Right" ? 1 : -1), 0, 4);
      };
      function orb(X, Y, n) {
        dot(X, Y, 24, colors[n % 5]);
        dot(X - 10, Y - 12, 5, "#ffffff88");
        label(2 ** n, X, Y, ink, 14);
      }
      update = () => {
        for (let j = 0; j < 5; j++) {
          box(22 + j * 64, 55, 60, 294, "#ffffff13");
          grid.forEach((row, h) => {
            if (row[j] >= 0) orb(52 + j * 64, 83 + h * 58, row[j]);
          });
        }
        orb(52 + px * 64, 27, next);
      };
      return "Tap a column to drop a planet. Equal neighbors merge. Or use left, right and Space.";
    }
    if (i == 13 || i == 16) {
      buttons = arrows;
      let grid,
        path,
        seen,
        timer,
        N = 6;
      function level() {
        x = y = 0;
        seen = new Set();
        grid = many(N * N, () => rand(1) > 0.54);
        let X = 0,
          Y = 0;
        path = [0];
        grid[0] = true;
        while (X + Y < 2 * N - 2) {
          if ((Math.random() < 0.5 && X < N - 1) || Y == N - 1) X++;
          else Y++;
          grid[X + N * Y] = true;
          path.push(X + N * Y);
        }
        timer = t + Math.max(1.4, 4 - points * 0.18);
      }
      level();
      action = (k, X, Y) => {
        let dx = +(k == "Right") - (k == "Left"),
          dy = +(k == "Down") - (k == "Up");
        if (k == "Touch") {
          dx = Math.floor((X - 15) / 55) - x;
          dy = Math.floor((Y - 15) / 55) - y;
        }
        if (
          Math.abs(dx) + Math.abs(dy) != 1 ||
          x + dx < 0 ||
          y + dy < 0 ||
          x + dx >= N ||
          y + dy >= N
        )
          return;
        let j = x + dx + N * (y + dy);
        if (i == 13 && !grid[j]) return end("Hidden wall");
        if (i == 16) {
          if (seen.has(j)) return;
          seen.add(x + N * y);
          add(1, 42 + x * 55, 42 + y * 55);
          timer = t + Math.max(0.6, 2.2 - points * 0.04);
        }
        x += dx;
        y += dy;
        if (i == 13 && j == 35) {
          add();
          level();
        }
        if (i == 16) {
          if (seen.size == 35) return end("All tiles cleared!");
          if (
            ![x > 0 ? j - 1 : -1, x < 5 ? j + 1 : -1, j - 6, j + 6].some(
              (h) => h >= 0 && h < 36 && !seen.has(h),
            )
          )
            end("No moves left");
        }
      };
      update = () => {
        grid.forEach((ok, j) => {
          if (!seen.has(j))
            box(
              17 + (j % 6) * 55,
              17 + Math.floor(j / 6) * 55,
              51,
              51,
              i == 13 && t < timer && !ok ? red : "#56547a",
            );
        });
        if (i == 13) jewel(317, 317);
        guy(42 + 55 * x, 42 + 55 * y, mint, 16);
        if (timer > t)
          box(
            15,
            349,
            (330 * (timer - t)) / (i == 13 ? 4 : seen.size ? 2.2 : 4),
            5,
            yellow,
          );
        else if (i == 16) end("Floor collapsed");
      };
      return i == 13
        ? "Memorize the red walls before they vanish. Move to the gem with arrows or tap adjacent tiles."
        : "Move one tile at a time before the timer runs out. Visit every tile once using arrows or taps.";
    }
    if (i == 15) {
      let count = 3,
        z = 0,
        left = true,
        choices;
      function gate() {
        choices = many(2, () =>
          Math.random() < 0.48 ? ["+", 2 + int(8)] : ["×", 2 + int(2)],
        );
        if (choices[0].join() == choices[1].join()) choices[1] = ["×", 4];
        b = Math.min(
          Math.ceil(count * 1.1) + int(3),
          Math.max(
            ...choices.map(([op, n]) => (op == "+" ? count + n : count * n)),
          ) - 1,
        );
        z = -20;
      }
      gate();
      buttons = ["Switch side"];
      action = (k, X) =>
        (left =
          k == "Touch"
            ? X < 180
            : k == "Left"
              ? true
              : k == "Right"
                ? false
                : !left);
      update = (d) => {
        z += d * Math.min(350, 134 + points * 12);
        label("Crew " + count + "   /   Toll " + b, 180, 24, white, 15);
        for (let j = 0; j < 2; j++) {
          let X = j ? 267 : 93;
          box(X - 74, z, 148, 44, j ? violet : blue);
          label(choices[j].join(" "), X, z + 22, ink, 20);
        }
        for (let j = 0; j < Math.min(35, count); j++)
          guy(
            (left ? 93 : 267) + ((j % 7) - 3) * 16,
            276 + Math.floor(j / 7) * 16,
            mint,
            6,
          );
        if (z > 259) {
          let [op, num] = choices[left ? 0 : 1];
          count = Math.min(999, (op == "+" ? count + num : count * num) - b);
          if (count <= 0) return end("Out of clones");
          add();
          gate();
        }
      };
      return "Pick a gate to grow your crew before paying the toll. Tap a side, use arrows or press Space.";
    }
    buttons = arrows;
    let target = null,
      goal = [285, 75],
      enemies = [],
      radius = 10,
      freeze = 0,
      trail = [],
      warn = 0,
      clock = 0;
    action = (k, X, Y) => {
      target = k == "Touch" ? [X, Y] : null;
    };
    drag = (X, Y) => (target = [X, Y]);
    release = () => (target = null);
    if (i == 8) {
      enemies = many(34, (j) => [
        16 + rand(328),
        16 + rand(328),
        j < 13 ? 4 + rand(6) : 10 + rand(14),
      ]);
      x = 27;
      y = 30;
    }
    if (i == 3 || i == 6) {
      x = 40;
      y = 305;
      enemies = many(3, (j) => [j * 110 + 45, 85 + 95 * j, j % 2 ? 85 : -95]);
    }
    if (i == 11) {
      x = 44;
      y = 312;
    }
    function newGoal() {
      for (let tries = 0; tries < 100; tries++) {
        goal = [24 + rand(312), 24 + rand(312)];
        if (dist(x, y, ...goal) > 130) break;
      }
    }
    function hitCar(A, B) {
      return a.some(
        ([X, Y, W, H]) =>
          A > X - 12 && A < X + W + 12 && B > Y - 17 && B < Y + H + 17,
      );
    }
    function parking() {
      a = [
        [95, 0, 33, 218],
        [224, 140, 36, 220],
      ];
      if (points % 2) a = a.map(([X, Y, W, H]) => [X, 360 - Y - H, W, H]);
      goal = [309, points % 2 ? 48 : 309];
      x = 44;
      y = points % 2 ? 48 : 312;
    }
    if (i == 11) parking();
    if (i == 14) goal = [76, 100];
    update = (d) => {
      let speed = (i == 11 ? 112 : i == 8 ? 133 : 166) * d,
        [dx, dy] = padMove(speed);
      if (target && !dx && !dy) {
        let D = Math.max(speed, dist(x, y, ...target), 0.01);
        dx = ((target[0] - x) * speed) / D;
        dy = ((target[1] - y) * speed) / D;
      }
      let X = cl(x + dx, 13, 347),
        Y = cl(y + dy, 18, 342);
      if (i == 11) {
        a.forEach(([A, B, W, H]) => box(A, B, W, H, red));
        box(goal[0] - 23, goal[1] - 32, 46, 64, mint);
        label("P", ...goal, ink, 24);
        if (hitCar(X, Y)) return end("Bumped the barrier");
        box(X - 12, Y - 17, 24, 34, yellow);
        box(X - 9, Y - 10, 18, 9, ink);
        box(X - 9, Y + 7, 18, 5, ink);
        clock += d;
        label(Math.max(0, 14 - clock).toFixed(1), 177, 22);
        if (clock > 14) return end("Time is up");
        if (dist(X, Y, ...goal) < 11) {
          add(1, X, Y);
          clock = 0;
          parking();
          target = null;
          return;
        }
      } else if (i == 8) {
        dot(X, Y, radius + 4, violet);
        dot(X, Y, radius, ink);
        enemies = enemies.filter(([A, B, R]) => {
          box(
            A - R * 0.65,
            B - R * 0.65,
            R * 1.3,
            R * 1.3,
            R <= radius ? mint : red,
          );
          if (R <= radius && dist(X, Y, A, B) < radius) {
            radius += 1.25;
            add(1, X, Y);
            return false;
          }
          return true;
        });
        label("Time " + Math.ceil(40 - t), 180, 17);
        if (!enemies.length) end("City cleared!");
        else if (t > 40) end("Time is up");
      } else {
        if (i == 14) {
          let half = Math.max(30, 177 - t * 7),
            cx = 180 + Math.sin(t * 1.5) * (177 - half) * 0.86,
            cy = 180 + Math.cos(t * 1.3) * (177 - half) * 0.86;
          box(cx - half, cy - half, half * 2, half * 2, "#515679");
          box(
            cx - half + 4,
            cy - half + 4,
            half * 2 - 8,
            half * 2 - 8,
            "#383a5c",
          );
          if (Math.abs(X - cx) > half || Math.abs(Y - cy) > half)
            end("Off the edge");
          points = Math.floor(t * 10);
        } else if (i == 7) {
          clock -= d;
          if (clock <= 0) {
            clock = Math.max(0.86, 1.8 - points * 0.055);
            a = many(Math.min(5, 2 + Math.floor(points / 6)), (j) => [
              j % 2,
              j ? rand(320) + 20 : j % 2 ? X : Y,
            ]);
            if (t > 0.05) add(1, X, Y);
          }
          for (let [vert, pos] of a) {
            let hot = clock < 0.36;
            box(
              vert ? pos - 6 : 0,
              vert ? 0 : pos - 6,
              vert ? 12 : 360,
              vert ? 360 : 12,
              hot ? red : "#ffdb5880",
            );
            if (hot && Math.abs((vert ? X : Y) - pos) < 15) end("Laser hit");
          }
        } else {
          jewel(...goal);
          if (dist(X, Y, ...goal) < 19) {
            add(1, X, Y);
            newGoal();
            if (i == 6) freeze = t + 1.5;
          }
          if (i == 18) {
            trail.push([X, Y, t]);
            while (
              trail.length &&
              trail[0][2] < t - Math.max(0.65, 2.5 - points * 0.12)
            )
              trail.shift();
            for (let j = 0; j < trail.length; j += 3)
              dot(trail[j][0], trail[j][1], 4, "#b291ea55");
            if (t > Math.max(0.65, 2.5 - points * 0.12)) {
              guy(trail[0][0], trail[0][1], violet);
              if (dist(X, Y, trail[0][0], trail[0][1]) < 18)
                end("Shadow caught you");
            }
          } else {
            if (i == 6 && t < freeze)
              label("Frozen " + (freeze - t).toFixed(1), 180, 20, blue);
            for (let e of enemies) {
              if (t >= freeze) e[0] += e[2] * d * (1 + points * 0.09);
              if (e[0] < 14 || e[0] > 346) {
                e[2] *= -1;
                e[0] = cl(e[0], 14, 346);
              }
              if (i == 3) {
                let side = Math.sign(e[2]);
                ctx.beginPath();
                ctx.moveTo(e[0], e[1]);
                ctx.lineTo(e[0] + side * 65, e[1] - 28);
                ctx.lineTo(e[0] + side * 65, e[1] + 28);
                ctx.fillStyle = "#ff696933";
                ctx.fill();
                let gap = (X - e[0]) * side;
                if (gap > 0 && gap < 65 && Math.abs(Y - e[1]) < gap * 0.43)
                  end("Spotted!");
              }
              guy(e[0], e[1], freeze > t ? blue : red);
              if (freeze <= t && dist(X, Y, e[0], e[1]) < 20) end("Caught!");
            }
          }
        }
        guy(X, Y);
      }
      x = X;
      y = Y;
    };
    return (
      {
        3: "Steal gold gems. Avoid the guards and their sight cones.",
        6: "Collect gold to freeze enemies for 1.5 seconds. Avoid red.",
        7: "Dodge the yellow warning lines before they turn red.",
        8: "Swallow mint buildings to grow. Clear the city in 40 seconds.",
        11: "Get the car into P within 14 seconds without touching red.",
        14: "Stay on the moving platform as it shrinks.",
        18: "Collect gems and outrun the shadow following your trail.",
      }[i] + " Hold arrows or drag to move."
    );
  }

  return { start, beep };
}
