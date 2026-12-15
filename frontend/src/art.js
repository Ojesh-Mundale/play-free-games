const paths = {
  Home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  "All Games": "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Games: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "Single Player": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9v-1a6 6 0 0 1 12 0v1",
  "2 Player": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 1a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20v-1a5 5 0 0 1 10 0v1m3-1a4.5 4.5 0 0 1 6 0v1",
  "Online Multiplayer": "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z",
  "Recently Played": "M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2",
  Recent: "M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2",
  Favorites: "M12 21 3 12C-3 4 8 0 12 7c4-7 15-3 9 5Z",
  "New Games": "M12 2l2.6 6.2L21 9l-4.8 4.4L17.4 20 12 16.7 6.6 20l1.2-6.6L3 9l6.4-.8Z",
  Arcade:
    "M7 20h10Q25 23 21 11L19 6Q18 4 14 6H9Q5 4 4 8L2 16Q1 23 7 20M6 12h5m-2.5-2.5v5M15 14h.5M18 11h.5",
  Action: "M14 2 3 14h8l-1 8 11-13h-8Z",
  Puzzle: "M3 4h6a3 3 0 1 1 6 0h5v6a3 3 0 1 0 0 6v5h-6a3 3 0 1 0-6 0H3Z",
  Skill:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1",
  Strategy: "m2 7 10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  panel: "M3 4h18v16H3zM9 4v16",
  hamburger: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6l-12 12",
  coffee: "M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z M6 2v3M10 2v3M14 2v3",
  shield: "M12 3l8 4v5c0 5-3.5 9-8 10-4.5-1-8-5-8-10V7Z",
  scales: "M12 3v18M5 21h14M4 8h16M4 8l-2 5h4ZM20 8l-2 5h4Z",
  scroll: "M8 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2v10M11 8h6M11 12h6M11 16h4",
  mail: "M3 5h18v14H3ZM3 7l9 6 9-6",
  dice: "M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4M7 7h.4M12 12h.4M17 17h.4M7 17h.4M17 7h.4",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6",
  moon: "M21 14A10 10 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z",
  list: "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.1",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z",
  spark: "M13 2 4 14h7l-1 8 9-12h-7Z",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0V4Zm-3 2h3m10 0h3M9 19h6M12 14v5",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
};
function icon(n, fill = "none", size = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    fill +
    '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[n] +
    '"/></svg>'
  );
}
function art(i) {
  let ink = "#29242a",
    w = "#fffdf4",
    y = "#ffda4c",
    r = "#ff7269",
    g = "#7be1b1",
    b = "#6daefa",
    v = "#986dea";
  let bg = [
    "#cfc0ff",
    "#ffc5a8",
    "#afdafa",
    "#ffdd78",
    "#b4ebc7",
    "#ffd09b",
    "#badff4",
    "#f8b6c7",
    "#c5b4ee",
    "#afe4ce",
    "#ffba98",
    "#b5d6ff",
    "#ffcf83",
    "#c1befb",
    "#f5b4bc",
    "#9ce1df",
    "#ffe392",
    "#c2ccfd",
    "#f5ae9b",
    "#b7e9c5",
    "#b9d7ff",
    "#f9d6a5",
    "#c9f0e4",
    "#ffd1b3",
    "#f7b7c8",
    "#d4c5ff",
    "#ffb9c9",
    "#bde3ff",
    "#b8ebd0",
    "#ffe1a8",
    "#c5ecc0",
    "#b8d4ff",
    "#e5c8ff",
    "#a8ede5",
    "#ffcca8",
    "#b8f5dc", // 35: Dino Rush
    "#f2d9b6", // 36: Chess
    "#ffcf9c", // 37: Carrom
    "#a8e5ff", // 38: Air Hockey
    "#b9dcff", // 39: Table Tennis
    "#ffe08e", // 40: Connect Four
    "#f7bfb8", // 41: Checkers
    "#d4e8ff", // 42: Dots and Boxes
    "#b7efc2", // 43: Mini Golf
    "#a6e6b6", // 44: Finger Football
    "#ffd3a8", // 45: Tug of War
    "#ffc4d6", // 46: Reaction Duel
    "#cdefff", // 47: Table Curling
    "#fff0a6", // 48: Draw & Guess
    "#d8c6ff", // 49: Secret Imposter
    "#b8e8ff", // 50: Typing Battle
    "#c9c4ff", // 51: Memory Battle
    "#ffe19c", // 52: Word Chain
    "#a9f0d8", // 53: Mini Golf Online
    "#ffd8b8", // 54: Blind Builder
    "#c5d0ff", // 55: Invisible Tag
    "#f6c1e8", // 56: Territory Capture
    "#ffe89e", // 57: Brain Battle
  ][i];
  let p = (d, f = "none") => '<path d="' + d + '" fill="' + f + '"/>',
    c = (x, Y, a, f) =>
      '<circle cx="' + x + '" cy="' + Y + '" r="' + a + '" fill="' + f + '"/>',
    box = (x, Y, a, h, f, k = 7) =>
      '<rect x="' +
      x +
      '" y="' +
      Y +
      '" width="' +
      a +
      '" height="' +
      h +
      '" rx="' +
      k +
      '" fill="' +
      f +
      '"/>',
    group = (s, t) => '<g transform="' + t + '">' + s + "</g>",
    turn = (s, d) => group(s, "rotate(" + d + " 120 73)"),
    face = (x, Y) =>
      group(
        p("M-10 -6v6M10 -6v6m-14 5q4 5 8 0"),
        "translate(" + x + " " + Y + ")",
      ),
    star = (x, Y, s) =>
      group(
        p("M0-13Q2-2 11 0Q2 2 0 13Q-2 2-11 0Q-2-2 0-13", w),
        "translate(" + x + " " + Y + ") scale(" + s + ")",
      );
  let cube =
    box(91, 43, 62, 62, ink, 13) +
    box(87, 38, 62, 62, w, 13) +
    face(118, 67) +
    p("M91 51q1-8 9-8", w);
  let ball = (x, Y, f) => c(x, Y, 27, f) + face(x, Y),
    planet =
      c(120, 73, 38, y) +
      p("M86 62q32 9 62-14M96 99q43 4 61-23") +
      p("M82 75C5 139 211 68 155 59l-3-7C249 47 6 163 82 66Z", w) +
      face(115, 66);
  let gem =
    p("M71 56 91 33h57l21 23-49 61Z", "#77ebdc") +
    p("M71 56h98M91 33l12 23 17-23 17 23 11-23M103 56l17 61 17-61");
  let s = [
    turn(cube, -17) +
      p("M57 98V47L46 58M57 47l11 11M183 47v51l-11-11m11 11 11-11"),
    p("M35 97 86 53M48 108l32-24M65 116l23-20") +
      c(129, 74, 43, w) +
      p("M129 31a43 43 0 0 1 43 43h-43Z", r) +
      p("M172 74a43 43 0 0 1-43 43V74Z", y) +
      p("M129 117a43 43 0 0 1-43-43h43Z", g) +
      p("M86 74a43 43 0 0 1 43-43v43Z", b) +
      c(129, 74, 24, w) +
      face(129, 74),
    turn(planet, -12) + c(173, 32, 8, r),
    turn(gem, -9) + p("M50 75h14M44 90h28M157 90h18"),
    box(66, 66, 49, 49, b) +
      c(150, 90, 26, r) +
      p("M120 22l30 48H90Z", y) +
      face(120, 53),
    box(78, 87, 85, 32, v) +
      box(68, 54, 85, 32, g) +
      box(93, 21, 85, 32, y) +
      face(135, 36),
    box(109, 18, 22, 20, r) +
      c(120, 79, 44, b) +
      c(120, 79, 35, w) +
      p("M120 54v26l20-11M92 31l-11 9M151 31l9 9"),
    turn(cube, 20) +
      p("M36 46l152 72M59 16l147 69", r) +
      p("M34 40l152 72M59 10l147 69", r),
    c(120, 75, 47, v) +
      c(120, 75, 33, ink) +
      turn(p("M76 67C-5 135 225 66 163 63l-2-8C263 49-12 165 76 59Z", y), -17) +
      c(105, 64, 4, w) +
      c(124, 63, 4, w),
    p("M41 101q22-42 36-13t30 4") +
      turn(
        box(107, 24, 28, 73, y) +
          box(107, 21, 28, 18, r) +
          p("M107 97h28l-14 26Z", w),
        38,
      ),
    [55, 42, 29, 16].map((a, j) => c(120, 73, a, [r, y, w, ink][j])).join("") +
      p("M65 73h39m32 0h39M120 18v39m0 32v39"),
    turn(
      box(91, 24, 58, 100, r, 16) +
        box(97, 45, 46, 51, ink) +
        box(99, 56, 42, 28, w) +
        p("M100 33h8m24 0h8"),
      25,
    ),
    ball(95, 87, b) + ball(148, 87, g) + ball(122, 40, r),
    box(73, 25, 94, 94, w) +
      p("M73 48h47V25m24 24v46h-24V72H96v47m24-24v24m24-47h23") +
      c(107, 60, 7, r),
    turn(cube, 9) + box(51, 111, 140, 15, y),
    ball(81, 84, y) + ball(158, 84, b) + ball(120, 57, w),
    p("M51 56l67-34 67 34-67 35z", g) +
      p("M51 56v22l67 35 67-35V56l-67 35z", b) +
      p("M118 91v22M85 39l67 34v22m0-56L85 73v22"),
    turn(
      p("M77 28h28v51a15 15 0 0 0 30 0V28h28v51a43 43 0 0 1-86 0Z", r) +
        box(77, 28, 28, 23, w, 1) +
        box(135, 28, 28, 23, b, 1),
      25,
    ),
    box(65, 54, 60, 60, ink, 14) +
      c(80, 75, 4, w) +
      c(96, 75, 4, w) +
      group(cube, "translate(20 -5)"),
    turn(
      box(63, 37, 54, 80, v) +
        box(126, 37, 54, 80, y) +
        face(89, 75) +
        face(152, 75),
      -10,
    ),
    // 20: Rooftop Courier
    box(50, 62, 54, 58, b, 6) +
      box(134, 44, 56, 76, v, 6) +
      p("M98 76h42v12H98Z", y) +
      box(102, 26, 34, 24, y, 7) +
      p("M94 22h50", ink) +
      box(112, 48, 16, 14, g, 3),
    // 21: Tilt Labyrinth 3D
    turn(
      box(62, 30, 116, 86, "#f7e6bf", 10) +
        p("M96 30v48M144 68v48", r) +
        c(82, 95, 9, ink) +
        c(160, 50, 10, g) +
        c(118, 72, 13, y),
      -11,
    ),
    // 22: Skyhopper 3D
    box(46, 94, 48, 18, g, 5) +
      box(98, 68, 48, 18, y, 5) +
      box(150, 44, 48, 18, b, 5) +
      c(122, 40, 15, "none") +
      box(62, 62, 24, 24, y, 6) +
      face(74, 73),
    // 23: Bridgeworks
    box(32, 86, 36, 36, "#55608a", 4) +
      box(172, 86, 36, 36, "#55608a", 4) +
      p("M66 90h108M66 90l27-34 27 34 27-34 27 34M93 56h54") +
      box(98, 68, 38, 20, y, 4) +
      c(106, 90, 6, ink) +
      c(128, 90, 6, ink),
    // 24: Cannon Trajectory
    turn(box(46, 72, 44, 18, b, 4), -25) +
      c(56, 98, 14, ink) +
      p("M92 64q34-36 66-4", "none") +
      box(150, 82, 22, 36, "#e39d54", 3) +
      box(176, 82, 22, 36, "#e39d54", 3) +
      box(148, 66, 52, 14, y, 3) +
      gem,
    // 25: Alibi Matrix
    box(60, 26, 88, 90, w, 10) +
      p("M89 26v90M119 26v90M60 56h88M60 86h88") +
      p("M68 41l6 6 10-12M127 65l12 12m0-12-12 12") +
      c(154, 84, 24, b) +
      c(154, 84, 15, w) +
      p("M171 101l20 18"),
    // 26: Pulse Sequencer
    box(52, 26, 28, 94, r, 6) +
      box(88, 26, 28, 94, y, 6) +
      box(124, 26, 28, 94, g, 6) +
      box(160, 26, 28, 94, b, 6) +
      box(46, 92, 148, 16, w, 5) +
      box(92, 44, 20, 14, w, 3) +
      box(164, 62, 20, 14, w, 3),
    // 27: Chord Weaver
    box(54, 34, 132, 80, w, 10) +
      p("M54 60h132M54 88h132") +
      c(84, 60, 11, y) +
      c(120, 88, 11, g) +
      c(156, 46, 11, b) +
      p("M95 60V38M131 88V64M167 46V24"),
    // 28: Sketchwright
    p("M44 96q54-36 112 4", "none") +
      c(88, 66, 14, y) +
      box(150, 96, 36, 20, g, 5) +
      turn(box(126, 20, 18, 48, r, 4) + p("M126 68h18l-9 14Z", w), 35),
    // 29: Pixel Forge
    box(76, 26, 88, 88, w, 8) +
      box(84, 34, 22, 22, r, 2) +
      box(110, 34, 22, 22, y, 2) +
      box(136, 34, 22, 22, r, 2) +
      box(84, 60, 22, 22, y, 2) +
      box(110, 60, 22, 22, g, 2) +
      box(136, 60, 22, 22, y, 2) +
      box(110, 86, 22, 22, b, 2),
    // 30: Terra Balance
    p("M46 112q74-36 148 0Z", g) +
      c(152, 104, 16, b) +
      box(82, 66, 12, 34, "#8a5d42", 2) +
      c(88, 52, 24, g) +
      c(126, 86, 11, w) +
      c(176, 84, 10, r),
    // 31: Gridiron Tactics
    box(54, 42, 42, 42, b, 7) +
      box(99, 64, 42, 42, y, 7) +
      box(144, 42, 42, 42, r, 7) +
      p("M75 42l12-16 12 16M165 42l12-16 12 16") +
      p("M96 62l48 0", y),
    // 32: Lantern Hollow
    p("M68 118V66a52 46 0 0 1 104 0v52Z", "#3e3a5c") +
      p("M90 118V74a30 28 0 0 1 60 0v44Z", ink) +
      p("M120 26v18") +
      box(106, 44, 28, 36, y, 6) +
      c(120, 62, 7, w),
    // 33: Signal Relay
    box(56, 30, 128, 86, "#2c2f4f", 10) +
      p("M78 52h42v42h42", "none") +
      c(78, 52, 12, g) +
      c(162, 94, 12, y) +
      c(120, 52, 8, w) +
      c(120, 94, 8, w),
    // 34: Tidepool Forge
    p("M52 74l68-36 68 36-68 36Z", b) +
      c(120, 48, 12, r) +
      c(82, 74, 12, g) +
      c(158, 74, 12, y) +
      c(120, 100, 12, v) +
      p("M120 60l12 14-12 14-12-14Z", y),
    // 35: Dino Rush
    p("M28 118l44-48 34 32 38-46 68 62Z", "#83d8a8") +
      p("M44 114q34-2 68 0", "none") +
      p("M92 64l-14-10-4 12-12-6 4 13", "#ff8b3d") +
      p("M76 80q-18-8-26 6 18 4 28 14Z", r) +
      p("M80 96c-4-20 8-42 32-48 16-4 34 0 38 14 4 12-8 20-20 20l-6 22-16 2-4 12h-12l2-12-14-10Z", "#22b89a") +
      c(130, 59, 4.2, w) +
      c(131, 59, 2, ink) +
      p("M135 71q8 4 14 0", "none") +
      c(178, 42, 10, y),
    // 36: Chess
    box(64, 24, 112, 98, w, 8) +
      box(64, 24, 28, 25, ink, 0) +
      box(120, 24, 28, 25, ink, 0) +
      box(92, 49, 28, 25, ink, 0) +
      box(148, 49, 28, 25, ink, 0) +
      box(64, 74, 28, 24, ink, 0) +
      box(120, 74, 28, 24, ink, 0) +
      box(92, 98, 28, 24, ink, 0) +
      box(148, 98, 28, 24, ink, 0) +
      p("M102 106h36l-4-14c6-8 6-22-4-30l6-12-14 4-8-10-12 18 12 8-8 14Z", y) +
      c(114, 58, 2.5, ink),
    // 37: Carrom
    box(64, 20, 112, 106, "#9e5c2e", 12) +
      box(75, 31, 90, 84, "#fce9c7", 6) +
      c(82, 38, 6, ink) +
      c(158, 38, 6, ink) +
      c(82, 108, 6, ink) +
      c(158, 108, 6, ink) +
      c(120, 73, 17, "none") +
      c(120, 73, 7, r) +
      c(106, 67, 6, w) +
      c(134, 67, 6, ink) +
      c(120, 96, 8, y),
    // 38: Air Hockey
    box(46, 26, 148, 94, "#18243b", 18) +
      p("M120 26v94", "#47e6ff") +
      c(120, 73, 18, "none") +
      box(46, 55, 8, 36, r, 3) +
      box(186, 55, 8, 36, b, 3) +
      c(82, 66, 12, r) +
      c(158, 80, 12, b) +
      c(120, 56, 8, y),
    // 39: Table Tennis
    p("M52 54h136l16 56H36Z", "#2b7de9") +
      p("M44 82h152", w) +
      turn(c(76, 54, 15, r) + box(72, 69, 8, 18, "#d49b57", 3), -24) +
      turn(c(164, 54, 15, y) + box(160, 69, 8, 18, "#d49b57", 3), 24) +
      c(122, 42, 7, w) +
      p("M106 54q14-18 28 0", "none"),
    // 40: Connect Four
    box(62, 24, 116, 94, "#2d6cdf", 10) +
      [0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) =>
          c(
            82 + col * 25,
            42 + row * 26,
            9,
            (col === 1 && row >= 1) || (col === 2 && row === 2) || (col === 0 && row === 2)
              ? y
              : (col === 2 && row === 1) || (col === 3 && row >= 1)
                ? r
                : w,
          ),
        ).join(""),
      ).join("") +
      p("M76 96l56-28", y),
    // 41: Checkers
    box(66, 24, 108, 96, w, 8) +
      box(66, 24, 36, 32, ink, 0) +
      box(138, 24, 36, 32, ink, 0) +
      box(102, 56, 36, 32, ink, 0) +
      box(66, 88, 36, 32, ink, 0) +
      box(138, 88, 36, 32, ink, 0) +
      c(120, 76, 15, r) +
      c(120, 66, 15, r) +
      p("M111 68l4-8 5 6 5-6 4 8Z", y) +
      c(84, 40, 12, y),
    // 42: Dots and Boxes
    box(80, 35, 40, 38, b, 2) +
      box(120, 73, 40, 38, r, 2) +
      p("M80 35h80M80 73h80M120 35v76M80 35v76M160 73v38") +
      [80, 120, 160].map((dx) =>
        [35, 73, 111].map((dy) => c(dx, dy, 5, ink)).join(""),
      ).join(""),
    // 43: Mini Golf
    p("M44 106q30-40 76-24t76-18v48H44Z", g) +
      c(142, 92, 14, "#fce39d") +
      c(164, 72, 6, ink) +
      p("M164 72V28l24 10-24 10", r) +
      c(74, 88, 7, w) +
      p("M82 88q38-14 74-14", "none"),
    // 44: Finger Football
    box(44, 24, 152, 96, "#3bc472", 12) +
      p("M120 24v96M44 50h18v44H44M196 50h-18v44h18", "none") +
      c(120, 72, 18, "none") +
      c(82, 58, 12, b) +
      c(156, 84, 12, r) +
      c(120, 72, 8, w),
    // 45: Tug of War
    p("M42 74h156", "#d99d58") +
      box(114, 62, 12, 24, r, 3) +
      c(66, 52, 12, b) +
      box(54, 66, 24, 34, b, 6) +
      c(174, 52, 12, y) +
      box(162, 66, 24, 34, y, 6),
    // 46: Reaction Duel
    box(52, 30, 62, 84, b, 10) +
      box(126, 30, 62, 84, r, 10) +
      p("M122 24l-16 44h16l-6 44 22-50h-16Z", y),
    // 47: Table Curling
    box(44, 34, 152, 78, w, 12) +
      c(152, 73, 28, b) +
      c(152, 73, 18, w) +
      c(152, 73, 9, r) +
      c(86, 73, 15, y) +
      box(78, 67, 16, 6, r, 3) +
      p("M56 62q18 8 44 0", "none"),
    // 48: Draw & Guess
    box(58, 28, 102, 88, w, 10) +
      p("M74 84q20-34 38-8t30-14", "none") +
      turn(box(144, 24, 16, 52, y, 4) + p("M144 76h16l-8 14Z", r), 28) +
      box(140, 84, 56, 28, g, 8),
    // 49: Secret Imposter
    c(80, 66, 18, b) +
      c(160, 66, 18, g) +
      c(120, 60, 22, r) +
      box(106, 52, 28, 12, w, 5) +
      p("M88 106q32-24 64 0", "none") +
      c(158, 92, 16, y),
    // 50: Typing Battle
    box(46, 32, 148, 82, w, 10) +
      box(58, 44, 26, 22, y, 4) +
      box(90, 44, 26, 22, g, 4) +
      box(122, 44, 26, 22, b, 4) +
      box(154, 44, 28, 22, r, 4) +
      box(64, 76, 112, 22, v, 5),
    // 51: Memory Battle
    box(66, 22, 108, 100, w, 10) +
      box(78, 32, 24, 24, y, 4) +
      box(108, 32, 24, 24, b, 4) +
      box(138, 32, 24, 24, y, 4) +
      box(78, 62, 24, 24, g, 4) +
      box(108, 62, 24, 24, y, 4) +
      box(138, 62, 24, 24, r, 4) +
      box(108, 92, 24, 24, v, 4),
    // 52: Word Chain
    box(44, 46, 42, 48, y, 8) +
      box(99, 46, 42, 48, g, 8) +
      box(154, 46, 42, 48, b, 8) +
      p("M86 70h13M141 70h13", "none") +
      p("M58 78V60h14M114 60v18M168 60h14v18", "none"),
    // 53: Mini Golf Online
    p("M44 96l76-36 76 36-76 28Z", g) +
      p("M120 74V30l24 10-24 10", r) +
      c(88, 92, 7, w) +
      c(142, 86, 7, y) +
      p("M102 28q18-14 36 0M108 36q12-9 24 0", "none"),
    // 54: Blind Builder
    box(44, 30, 68, 84, w, 8) +
      box(128, 30, 68, 84, "#312d51", 8) +
      box(56, 78, 44, 22, b, 4) +
      box(66, 52, 26, 24, y, 4) +
      c(162, 72, 16, w) +
      c(162, 72, 6, ink),
    // 55: Invisible Tag
    c(86, 72, 22, r) +
      face(86, 72) +
      '<circle cx="154" cy="72" r="22" fill="#fffdf488" stroke-dasharray="6 5"/>' +
      p("M116 72h18", "none"),
    // 56: Territory Capture
    box(56, 26, 128, 92, w, 10) +
      p("M56 26h74v48H96v44H56Z", b) +
      p("M130 26h54v92H96V74h34Z", r) +
      c(88, 52, 8, y) +
      c(152, 92, 8, g),
    // 57: Brain Battle
    c(104, 68, 28, r) +
      c(136, 68, 28, v) +
      box(86, 90, 68, 20, y, 6) +
      p("M120 26l-10 22h12l-6 20 16-24h-12Z", y),
  ][i];
  return (
    '<svg class="art" aria-hidden="true" viewBox="0 0 240 144" style="background:' +
    bg +
    '" stroke="' +
    ink +
    '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">' +
    star(46, 37, 0.8) +
    star(193, 102, 0.68) +
    c(58, 115, 2, ink) +
    c(190, 48, 2, ink) +
    '<ellipse cx="120" cy="127" rx="46" ry="4" stroke="none" fill="#29242a23"/><g class="subject">' +
    s +
    "</g></svg>"
  );
}
export { icon, art };
