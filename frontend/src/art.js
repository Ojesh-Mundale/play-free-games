const paths = {
  Home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  Games: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Favorites: "M12 21 3 12C-3 4 8 0 12 7c4-7 15-3 9 5Z",
  Recent: "M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2",
  Arcade:
    "M7 20h10Q25 23 21 11L19 6Q18 4 14 6H9Q5 4 4 8L2 16Q1 23 7 20M6 12h5m-2.5-2.5v5M15 14h.5M18 11h.5",
  Action: "M14 2 3 14h8l-1 8 11-13h-8Z",
  Puzzle: "M3 4h6a3 3 0 1 1 6 0h5v6a3 3 0 1 0 0 6v5h-6a3 3 0 1 0-6 0H3Z",
  Skill:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1",
  Strategy: "m2 7 10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  panel: "M3 4h18v16H3zM9 4v16",
  dice: "M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4M7 7h.4M12 12h.4M17 17h.4M7 17h.4M17 7h.4",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6",
  moon: "M21 14A10 10 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z",
  list: "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.1",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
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
