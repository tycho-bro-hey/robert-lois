/* Draws the instrument board as flat SVG. This is the fallback for scene3d.js.
   Everything here is geometry; CV text lives in cv-data.js. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var ENG = "#e4e1d4", INK = "#1b1917";
  var GLOW = { amber: "#ffb23e", red: "#ff3b24", green: "#49e07a", white: "#ffe9b0" };
  var base, em;

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function polar(r, deg) { var a = deg * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; }

  function screw(p, x, y, r, rot) {
    r = r || 4.5;
    el("circle", { cx: x, cy: y, r: r, fill: "url(#g-screw)", stroke: "#141412", "stroke-width": 0.8 }, p);
    el("line", { x1: x - r * 0.7, y1: y, x2: x + r * 0.7, y2: y, stroke: "#191917", "stroke-width": r * 0.32, transform: "rotate(" + (rot || 0) + " " + x + " " + y + ")" }, p);
  }

  /* engraved laminate nameplate */
  function plate(p, x, y, w, h, text, fs) {
    var g = el("g", { "class": "np" }, p);
    el("rect", { x: x + 1, y: y + 2, width: w, height: h, rx: 1.5, fill: "#000", opacity: 0.5 }, g);
    el("rect", { x: x, y: y, width: w, height: h, rx: 1.5, fill: "#0c0c0b", stroke: "#33332f", "stroke-width": 1 }, g);
    el("line", { x1: x + 1, y1: y + 1, x2: x + w - 1, y2: y + 1, stroke: "#5a5a54", "stroke-width": 0.8, opacity: 0.7 }, g);
    el("text", { x: x + w / 2, y: y + h / 2 + fs * 0.36, "text-anchor": "middle", "font-size": fs, "font-weight": 600, "letter-spacing": fs * 0.1, fill: ENG }, g, text);
    if (w >= 200) { screw(g, x + 9, y + h / 2, 2.6, 30); screw(g, x + w - 9, y + h / 2, 2.6, -50); }
    return g;
  }

  function gauge(p, x, y, r, o) {
    var g = el("g", { transform: "translate(" + x + " " + y + ")" }, p);
    el("circle", { r: r + 11, fill: "url(#g-chrome)", filter: "url(#f-shadow)" }, g);
    el("circle", { r: r + 5, fill: "#141312" }, g);
    el("circle", { r: r, fill: "url(#g-face)" }, g);
    var n = o.major, i, a, p1, p2;
    if (o.red != null) {
      var a0 = -120 + 240 * (o.red - o.min) / (o.max - o.min), s = polar(r * 0.9, a0), e = polar(r * 0.9, 120);
      el("path", { d: "M" + s[0] + " " + s[1] + " A" + r * 0.9 + " " + r * 0.9 + " 0 0 1 " + e[0] + " " + e[1], fill: "none", stroke: "#9e2b1f", "stroke-width": r * 0.07, opacity: 0.85 }, g);
    }
    for (i = 0; i <= n * 5; i++) {
      a = -120 + 240 * i / (n * 5);
      p1 = polar(r * 0.88, a); p2 = polar(r * (i % 5 ? 0.81 : 0.74), a);
      el("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: INK, "stroke-width": i % 5 ? 1 : 2.2 }, g);
    }
    for (i = 0; i <= n; i++) {
      p1 = polar(r * 0.6, -120 + 240 * i / n);
      el("text", { x: p1[0], y: p1[1] + r * 0.06, "text-anchor": "middle", "font-size": r * 0.17, "font-weight": 600, fill: INK }, g, String(Math.round((o.min + (o.max - o.min) * i / n) * 10) / 10));
    }
    el("text", { y: r * 0.42, "text-anchor": "middle", "font-size": r * 0.125, "font-weight": 600, "letter-spacing": 1, fill: INK }, g, o.label);
    el("text", { y: r * 0.6, "text-anchor": "middle", "font-size": r * 0.1, "letter-spacing": 1, fill: "#4a463d" }, g, o.unit);
    var ang = -120 + 240 * (o.value - o.min) / (o.max - o.min);
    var nd = el("g", { "class": "needle", style: "--a:" + ang + "deg;--d:" + (o.dur || 6) + "s;--j:" + (o.jit == null ? 1 : o.jit) + "deg" }, g);
    el("path", { d: "M-2 " + r * 0.16 + " L-0.7 " + -r * 0.8 + " L0.7 " + -r * 0.8 + " L2 " + r * 0.16 + " Z", fill: "#161412" }, nd);
    el("circle", { r: r * 0.09, fill: "url(#g-bakelite)", stroke: "#000", "stroke-width": 0.8 }, g);
    el("ellipse", { cy: -r * 0.36, rx: r * 0.74, ry: r * 0.5, fill: "url(#g-glass)", opacity: 0.55 }, g);
    return g;
  }

  function lamp(p, x, y, r, color, on, extra) {
    el("circle", { cx: x + 1.5, cy: y + 2.5, r: r + 4, fill: "#000", opacity: 0.45 }, p);
    el("circle", { cx: x, cy: y, r: r + 3.5, fill: "url(#g-chrome)" }, p);
    el("circle", { cx: x, cy: y, r: r, fill: "url(#g-lamp-off)", stroke: "#0c0b0a", "stroke-width": 1 }, p);
    el("ellipse", { cx: x - r * 0.3, cy: y - r * 0.35, rx: r * 0.3, ry: r * 0.2, fill: "#fff", opacity: 0.35 }, p);
    var g = el("g", { "class": (on ? "em-on" : "em-off") + (extra ? " " + extra : "") }, em);
    el("circle", { cx: x, cy: y, r: r * 2.8, fill: GLOW[color], opacity: 0.4, filter: "url(#f-glow)" }, g);
    el("circle", { cx: x, cy: y, r: r, fill: "url(#g-lamp-" + color + ")" }, g);
    return g;
  }

  function toggle(p, x, y, up) {
    el("circle", { cx: x + 1, cy: y + 2, r: 11, fill: "#000", opacity: 0.5 }, p);
    el("circle", { cx: x, cy: y, r: 10, fill: "url(#g-chrome)" }, p);
    el("circle", { cx: x, cy: y, r: 5.5, fill: "#1a1a18" }, p);
    var lever = el("line", { x1: x, y1: y, x2: x, y2: y + (up ? -17 : 17), stroke: "#c9c9c3", "stroke-width": 6.5, "stroke-linecap": "round" }, p);
    var hi = el("line", { x1: x - 1.5, y1: y, x2: x - 1.5, y2: y + (up ? -16 : 16), stroke: "#fff", "stroke-width": 1.5, "stroke-linecap": "round", opacity: 0.7 }, p);
    return function (isUp) { lever.setAttribute("y2", y + (isUp ? -17 : 17)); hi.setAttribute("y2", y + (isUp ? -16 : 16)); };
  }

  function knob(p, x, y, r, deg) {
    el("circle", { cx: x + 2, cy: y + 3, r: r + 2, fill: "#000", opacity: 0.55 }, p);
    el("circle", { cx: x, cy: y, r: r, fill: "url(#g-bakelite)", stroke: "#000", "stroke-width": 1 }, p);
    var t = polar(r * 0.85, deg), s = polar(r * 0.3, deg);
    el("line", { x1: x + s[0], y1: y + s[1], x2: x + t[0], y2: y + t[1], stroke: ENG, "stroke-width": 2, "stroke-linecap": "round" }, p);
  }

  function counter(p, x, y, str) {
    var w = 26, nodes = [];
    el("rect", { x: x - 5, y: y - 5, width: w * str.length + 10, height: 44, rx: 2, fill: "url(#g-chrome)" }, p);
    for (var i = 0; i < str.length; i++) {
      el("rect", { x: x + i * w + 1, y: y, width: w - 2, height: 34, fill: "url(#g-wheel)" }, p);
      nodes.push(el("text", { x: x + i * w + w / 2, y: y + 25, "text-anchor": "middle", "font-size": 24, "font-weight": 600, fill: "#eceadf" }, p, str[i]));
    }
    return function (s) { for (var j = 0; j < nodes.length; j++) nodes[j].textContent = s[j] || "0"; };
  }

  function hot(id, label, x, y, w, h) {
    var g = el("g", { "class": "hot", "data-section": id, role: "button", tabindex: 0, "aria-label": label }, base);
    g._b = [x, y, w, h];
    return g;
  }
  function egg(id, label) { return el("g", { "class": "egg", id: id, role: "button", tabindex: 0, "aria-label": label }, base); }
  function close(g) {
    var b = g._b;
    el("rect", { x: b[0], y: b[1], width: b[2], height: b[3], rx: 4, "class": "ring" }, g);
    el("rect", { x: b[0], y: b[1], width: b[2], height: b[3], fill: "#000", "fill-opacity": 0 }, g);
  }

  function build() {
    var CV = window.CV, i, g, api = {};
    base = document.getElementById("base");
    em = document.getElementById("emissive");

    /* ---- shell: ceiling shadow, light trough, painted steel board ---- */
    el("rect", { x: 0, y: 0, width: 1600, height: 900, fill: "#060706" }, base);
    el("rect", { x: 150, y: 18, width: 1300, height: 9, rx: 4, fill: "#e6efe0", opacity: 0.85, filter: "url(#f-blur)" }, base);
    el("rect", { x: 30, y: 40, width: 1540, height: 664, fill: "url(#g-panel)" }, base);
    el("rect", { x: 30, y: 40, width: 1540, height: 664, filter: "url(#f-speckle)", opacity: 0.55 }, base);
    el("rect", { x: 30, y: 40, width: 1540, height: 664, filter: "url(#f-grime)", opacity: 0.5 }, base);
    el("rect", { x: 30, y: 40, width: 1540, height: 22, fill: "url(#g-inshadow)" }, base);
    var seams = [30, 335, 645, 955, 1265, 1570];
    for (i = 0; i < seams.length; i++) {
      el("line", { x1: seams[i], y1: 40, x2: seams[i], y2: 704, stroke: "#151a17", "stroke-width": 3 }, base);
      el("line", { x1: seams[i] + 2.5, y1: 40, x2: seams[i] + 2.5, y2: 704, stroke: "#a3b0a6", "stroke-width": 1, opacity: 0.35 }, base);
      if (i < seams.length - 1) {
        screw(base, seams[i] + 16, 56, 4.5, i * 40); screw(base, seams[i + 1] - 16, 56, 4.5, i * 70 + 20);
        screw(base, seams[i] + 16, 690, 4.5, i * 25 + 60); screw(base, seams[i + 1] - 16, 690, 4.5, i * 55);
      }
    }
    el("line", { x1: 30, y1: 412, x2: 1570, y2: 412, stroke: "#1a201c", "stroke-width": 2, opacity: 0.7 }, base);
    el("line", { x1: 30, y1: 414, x2: 1570, y2: 414, stroke: "#a3b0a6", "stroke-width": 1, opacity: 0.22 }, base);

    /* ---- ABOUT: operator card holder ---- */
    g = hot("about", "About the operator: card holder", 668, 66, 264, 116);
    el("rect", { x: 688, y: 72, width: 224, height: 80, rx: 3, fill: "url(#g-chrome)", filter: "url(#f-shadow)" }, g);
    el("rect", { x: 696, y: 80, width: 208, height: 64, fill: "url(#g-paper)" }, g);
    el("rect", { x: 696, y: 80, width: 208, height: 8, fill: "url(#g-inshadow)", opacity: 0.6 }, g);
    el("text", { x: 800, y: 102, "text-anchor": "middle", "font-size": 9, "letter-spacing": 0.6, fill: "#3a362e", "font-family": "'Courier Prime', monospace" }, g, "SENIOR CYBERSECURITY R&D ENGINEER");
    el("text", { x: 800, y: 130, "text-anchor": "middle", "font-size": 21, fill: "#211e19", "font-family": "'Special Elite', 'Courier Prime', monospace" }, g, "R. S. LOIS II, Ph.D.");
    plate(g, 700, 158, 200, 20, "ABOUT THE OPERATOR", 11);
    close(g);

    /* ---- INDUSTRY: service gauge ---- */
    g = hot("industry", "Industry experience: plant service gauge", 48, 66, 274, 336);
    gauge(g, 185, 200, 100, { label: "PLANT SERVICE", unit: "YEARS IN INDUSTRY", min: 0, max: 10, major: 5, value: CV.board.serviceYears, jit: 0.25, dur: 9 });
    plate(g, 75, 350, 220, 34, "INDUSTRY EXPERIENCE", 14);
    close(g);

    /* ---- EDUCATION: qualification lamps ---- */
    g = hot("education", "Education: four qualification lamps", 48, 424, 274, 250);
    plate(g, 120, 440, 130, 20, "QUALIFICATION", 10);
    var deg = ["B.A.", "B.S.", "M.S.", "Ph.D."];
    for (i = 0; i < 4; i++) {
      lamp(g, 92 + i * 62, 505, 17, i === 3 ? "amber" : "white", true);
      plate(g, 68 + i * 62, 538, 48, 18, deg[i], 10);
    }
    plate(g, 75, 620, 220, 34, "EDUCATION", 14);
    close(g);

    /* ---- RESEARCH: oscilloscope ---- */
    g = hot("research", "Research experience: oscilloscope", 350, 66, 280, 336);
    el("rect", { x: 378, y: 76, width: 224, height: 250, rx: 14, fill: "url(#g-bakelite)", filter: "url(#f-shadow)" }, g);
    el("circle", { cx: 490, cy: 190, r: 104, fill: "url(#g-chrome)" }, g);
    el("circle", { cx: 490, cy: 190, r: 97, fill: "#050505" }, g);
    el("circle", { cx: 490, cy: 190, r: 94, fill: "url(#g-crt)" }, g);
    var grat = el("g", { transform: "translate(490 190)", "clip-path": "url(#c-crt)", stroke: "#3f8a62", "stroke-width": 0.8, opacity: 0.45 }, g);
    for (i = -4; i <= 4; i++) { el("line", { x1: i * 22, y1: -94, x2: i * 22, y2: 94 }, grat); el("line", { x1: -94, y1: i * 22, x2: 94, y2: i * 22 }, grat); }
    knob(g, 402, 304, 12, -40); knob(g, 578, 304, 12, 65);
    var crt = el("g", { transform: "translate(490 190)", "clip-path": "url(#c-crt)", "class": "em-on" }, em);
    el("circle", { r: 94, fill: "#2cff84", opacity: 0.05 }, crt);
    el("path", { id: "crt-glow", fill: "none", stroke: "#4dff9a", "stroke-width": 7, opacity: 0.55, filter: "url(#f-blur)" }, crt);
    el("path", { id: "crt-trace", fill: "none", stroke: "#c9ffe0", "stroke-width": 1.8, "stroke-linecap": "round" }, crt);
    el("ellipse", { cx: 490, cy: 152, rx: 70, ry: 44, fill: "url(#g-glass)", opacity: 0.3 }, g);
    plate(g, 380, 350, 220, 34, "RESEARCH EXPERIENCE", 14);
    close(g);

    /* ---- PUBLICATIONS: strip-chart recorder with a total counter ---- */
    g = hot("publications", "Publications: strip-chart recorder", 350, 424, 280, 250);
    el("rect", { x: 372, y: 434, width: 236, height: 172, rx: 5, fill: "url(#g-chrome)", filter: "url(#f-shadow)" }, g);
    el("rect", { x: 379, y: 441, width: 222, height: 158, rx: 3, fill: "#202422" }, g);
    el("rect", { x: 388, y: 450, width: 204, height: 100, fill: "url(#g-paper)" }, g);
    for (i = 1; i < 10; i++) el("line", { x1: 388 + i * 20.4, y1: 450, x2: 388 + i * 20.4, y2: 550, stroke: "#a89f82", "stroke-width": 0.6 }, g);
    for (i = 1; i < 5; i++) el("line", { x1: 388, y1: 450 + i * 20, x2: 592, y2: 450 + i * 20, stroke: "#a89f82", "stroke-width": 0.6 }, g);
    var d = "", px, py;
    for (i = 0; i <= 56; i++) {
      px = 392 + i * 3; py = 512 - i * 0.45 + 13 * Math.sin(i * 0.42) + 6 * Math.sin(i * 1.3 + 1) + 3 * Math.sin(i * 2.9);
      d += (i ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1);
    }
    el("path", { d: d, fill: "none", stroke: "#9a2a1c", "stroke-width": 1.4, opacity: 0.9 }, g);
    el("line", { x1: px, y1: 450, x2: px, y2: py, stroke: "#55554f", "stroke-width": 2 }, g);
    el("circle", { cx: px, cy: py, r: 3, fill: "#9a2a1c" }, g);
    el("rect", { x: 388, y: 450, width: 204, height: 14, fill: "url(#g-inshadow)" }, g);
    el("rect", { x: 388, y: 450, width: 204, height: 100, fill: "url(#g-glass)", opacity: 0.18 }, g);
    el("text", { x: 392, y: 584, "font-size": 11, "font-weight": 600, "letter-spacing": 1.5, fill: ENG }, g, "TOTAL RECORDS");
    var pubs = String(CV.publications.length);
    counter(g, 492, 560, ("0000" + pubs).slice(-4));
    plate(g, 380, 620, 220, 34, "PUBLICATIONS", 14);
    close(g);

    /* ---- AWARDS: annunciator windows ---- */
    g = hot("awards", "Awards and activities: annunciator panel", 970, 66, 280, 336);
    el("rect", { x: 984, y: 72, width: 252, height: 252, rx: 4, fill: "url(#g-chrome)", filter: "url(#f-shadow)" }, g);
    el("rect", { x: 990, y: 78, width: 240, height: 240, fill: "#0b0b0a" }, g);
    var lit = CV.board.annunciator;
    for (i = 0; i < 16; i++) {
      var tx = 994 + (i % 4) * 59, ty = 82 + Math.floor(i / 4) * 59, lines = (lit[i] || "SPARE").split("|"), k;
      el("rect", { x: tx, y: ty, width: 55, height: 55, rx: 2, fill: "#3a372f", stroke: "#070706", "stroke-width": 1 }, g);
      el("rect", { x: tx, y: ty, width: 55, height: 20, fill: "url(#g-glass)", opacity: 0.2 }, g);
      for (k = 0; k < lines.length; k++) el("text", { x: tx + 27.5, y: ty + 30 + (k - (lines.length - 1) / 2) * 10, "text-anchor": "middle", "font-size": 8.5, "font-weight": 600, fill: "#15130f", opacity: 0.8 }, g, lines[k]);
      var tg = el("g", { "class": (lit[i] ? "em-on" : "em-off") + " tile" }, em);
      el("rect", { x: tx - 3, y: ty - 3, width: 61, height: 61, fill: "#ffd27a", opacity: 0.35, filter: "url(#f-glow)" }, tg);
      el("rect", { x: tx, y: ty, width: 55, height: 55, rx: 2, fill: "url(#g-tile)" }, tg);
      for (k = 0; k < lines.length; k++) el("text", { x: tx + 27.5, y: ty + 30 + (k - (lines.length - 1) / 2) * 10, "text-anchor": "middle", "font-size": 8.5, "font-weight": 600, fill: "#2a1c06" }, tg, lines[k]);
    }
    plate(g, 1000, 350, 220, 34, "AWARDS & ACTIVITIES", 14);
    close(g);

    /* ---- PRESENTATIONS: public address unit ---- */
    g = hot("presentations", "Presentations: public address unit", 970, 424, 280, 250);
    el("rect", { x: 990, y: 434, width: 240, height: 172, rx: 6, fill: "#25292b", stroke: "#0d0f10", "stroke-width": 2, filter: "url(#f-shadow)" }, g);
    el("rect", { x: 990, y: 434, width: 240, height: 30, fill: "url(#g-glass)", opacity: 0.12 }, g);
    el("circle", { cx: 1076, cy: 520, r: 72, fill: "url(#g-chrome)" }, g);
    el("circle", { cx: 1076, cy: 520, r: 66, fill: "#080807" }, g);
    el("circle", { cx: 1076, cy: 520, r: 66, fill: "url(#p-perf)" }, g);
    el("circle", { cx: 1076, cy: 520, r: 66, fill: "url(#g-inshadow)", opacity: 0.5 }, g);
    knob(g, 1188, 492, 17, 20);
    el("text", { x: 1188, y: 462, "text-anchor": "middle", "font-size": 9.5, "font-weight": 600, "letter-spacing": 1.2, fill: ENG }, g, "VOLUME");
    lamp(g, 1188, 556, 9, "red", false);
    el("text", { x: 1188, y: 588, "text-anchor": "middle", "font-size": 9.5, "font-weight": 600, "letter-spacing": 1.2, fill: ENG }, g, "ON AIR");
    plate(g, 1000, 620, 220, 34, "PRESENTATIONS", 14);
    close(g);

    /* ---- SOFTWARE & PATENTS: flush safe ---- */
    g = hot("software", "Software and patents: panel safe", 1280, 66, 274, 336);
    el("rect", { x: 1304, y: 72, width: 226, height: 252, rx: 4, fill: "#1b1f1d", filter: "url(#f-shadow)" }, g);
    el("rect", { x: 1310, y: 78, width: 214, height: 240, rx: 3, fill: "url(#g-steel)" }, g);
    el("rect", { x: 1310, y: 78, width: 214, height: 240, rx: 3, filter: "url(#f-speckle)", opacity: 0.5 }, g);
    el("rect", { x: 1322, y: 90, width: 190, height: 216, rx: 2, fill: "none", stroke: "#1a1e1c", "stroke-width": 2 }, g);
    el("rect", { x: 1323.5, y: 91.5, width: 190, height: 216, rx: 2, fill: "none", stroke: "#98a39c", "stroke-width": 0.8, opacity: 0.4 }, g);
    el("rect", { x: 1300, y: 104, width: 14, height: 34, rx: 2, fill: "url(#g-chrome)" }, g);
    el("rect", { x: 1300, y: 258, width: 14, height: 34, rx: 2, fill: "url(#g-chrome)" }, g);
    el("circle", { cx: 1392, cy: 206, r: 50, fill: "url(#g-chrome)" }, g);
    el("circle", { cx: 1392, cy: 206, r: 43, fill: "url(#g-bakelite)" }, g);
    for (i = 0; i < 50; i++) {
      var q1 = polar(41, i * 7.2), q2 = polar(i % 5 ? 36 : 32, i * 7.2);
      el("line", { x1: 1392 + q1[0], y1: 206 + q1[1], x2: 1392 + q2[0], y2: 206 + q2[1], stroke: ENG, "stroke-width": i % 5 ? 0.7 : 1.4 }, g);
    }
    el("circle", { cx: 1392, cy: 206, r: 17, fill: "url(#g-chrome)" }, g);
    el("path", { d: "M1392 150 l-5 -9 h10 Z", fill: "#b3261a" }, g);
    el("circle", { cx: 1478, cy: 206, r: 17, fill: "url(#g-chrome)" }, g);
    el("rect", { x: 1471, y: 200, width: 14, height: 70, rx: 7, fill: "url(#g-chrome)", stroke: "#2a2a28", "stroke-width": 0.8 }, g);
    plate(g, 1352, 100, 130, 18, "CIPHER MATERIAL", 9.5);
    plate(g, 1307, 350, 220, 34, "SOFTWARE & PATENTS", 14);
    close(g);

    /* ---- centre bay: clock, incident counter, SCRAM, switches ---- */
    var ck = el("g", { transform: "translate(800 262)" }, base);
    el("circle", { r: 66, fill: "url(#g-chrome)", filter: "url(#f-shadow)" }, ck);
    el("circle", { r: 59, fill: "url(#g-face)" }, ck);
    for (i = 0; i < 60; i++) {
      var c1 = polar(55, i * 6), c2 = polar(i % 5 ? 51 : 45, i * 6);
      el("line", { x1: c1[0], y1: c1[1], x2: c2[0], y2: c2[1], stroke: INK, "stroke-width": i % 5 ? 0.8 : 2.4 }, ck);
    }
    el("text", { y: 26, "text-anchor": "middle", "font-size": 7, "letter-spacing": 1.5, fill: "#4a463d" }, ck, "SYNCHRONOUS");
    api.clock = {
      h: el("line", { x1: 0, y1: 6, x2: 0, y2: -30, stroke: INK, "stroke-width": 4.5, "stroke-linecap": "round" }, ck),
      m: el("line", { x1: 0, y1: 8, x2: 0, y2: -44, stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, ck),
      s: el("line", { x1: 0, y1: 12, x2: 0, y2: -48, stroke: "#9e2b1f", "stroke-width": 1.2 }, ck)
    };
    el("circle", { r: 4, fill: "#111" }, ck);
    el("ellipse", { cy: -22, rx: 44, ry: 28, fill: "url(#g-glass)", opacity: 0.5 }, ck);

    plate(base, 700, 346, 200, 18, "DAYS WITHOUT INCIDENT", 10);
    api.setDays = counter(base, 748, 374, "1337");

    g = egg("egg-scram", "Reactor scram button under a guard. Do not operate.");
    el("rect", { x: 716, y: 436, width: 168, height: 168, rx: 6, fill: "url(#p-hazard)", stroke: "#0e0e0d", "stroke-width": 2, filter: "url(#f-shadow)" }, g);
    el("rect", { x: 716, y: 436, width: 168, height: 168, rx: 6, filter: "url(#f-speckle)", opacity: 0.7 }, g);
    el("circle", { cx: 800, cy: 520, r: 66, fill: "#111110", stroke: "#000", "stroke-width": 2 }, g);
    el("circle", { cx: 800, cy: 520, r: 52, fill: "url(#g-chrome)" }, g);
    el("circle", { cx: 801, cy: 524, r: 46, fill: "#000", opacity: 0.6 }, g);
    el("circle", { id: "scram-btn", cx: 800, cy: 520, r: 44, fill: "url(#g-red)", stroke: "#3a0703", "stroke-width": 1 }, g);
    el("ellipse", { cx: 788, cy: 503, rx: 20, ry: 11, fill: "#fff", opacity: 0.22, transform: "rotate(-25 788 503)" }, g);
    var guard = el("g", { id: "scram-guard" }, g), btn = document.getElementById("scram-btn");
    api.setGuard = function (open) { guard.classList.toggle("open", open); };
    api.setBtn = function (down) { btn.classList.toggle("down", down); };
    el("rect", { x: 738, y: 452, width: 124, height: 136, rx: 10, fill: "#dfeee8", "fill-opacity": 0.13, stroke: "#c9d4ce", "stroke-width": 2, "stroke-opacity": 0.7 }, guard);
    el("path", { d: "M750 462 L790 462 L760 580 L746 580 Z", fill: "#fff", opacity: 0.1 }, guard);
    el("rect", { x: 770, y: 446, width: 60, height: 10, rx: 3, fill: "url(#g-chrome)" }, g);
    plate(g, 722, 614, 156, 22, "REACTOR SCRAM", 12);

    g = egg("egg-ltg", "Panel lighting switch");
    api.setLtg = toggle(g, 690, 664, true);
    el("text", { x: 716, y: 668, "font-size": 9.5, "font-weight": 600, "letter-spacing": 1.2, fill: ENG }, g, "PANEL LTG");
    el("rect", { x: 670, y: 642, width: 110, height: 44, fill: "#000", "fill-opacity": 0 }, g);

    g = egg("egg-test", "Lamp test switch");
    api.setTest = toggle(g, 822, 664, false);
    el("text", { x: 848, y: 668, "font-size": 9.5, "font-weight": 600, "letter-spacing": 1.2, fill: ENG }, g, "LAMP TEST");
    el("rect", { x: 802, y: 642, width: 120, height: 44, fill: "#000", "fill-opacity": 0 }, g);

    /* ---- right lower bay: loop instruments (decor) ---- */
    plate(base, 1352, 436, 130, 20, "PRIMARY LOOP", 10);
    gauge(base, 1348, 526, 50, { label: "CORE TEMP", unit: "°F × 100", min: 0, max: 12, major: 6, value: 5.7, red: 10, jit: 1.6, dur: 5 });
    gauge(base, 1486, 526, 50, { label: "COOLANT", unit: "GPM × 1000", min: 0, max: 8, major: 4, value: 5.1, red: 7, jit: 2.4, dur: 3.7 });
    var lc = ["green", "green", "amber", "red", "red"];
    for (i = 0; i < 5; i++) lamp(base, 1322 + i * 48, 626, 9, lc[i], i < 3, i === 2 ? "blink" : "");
    for (i = 0; i < 5; i++) toggle(base, 1322 + i * 48, 664, i !== 3);

    /* ---- light falloff over the board ---- */
    el("rect", { x: 30, y: 40, width: 1540, height: 664, fill: "url(#g-pool)", "pointer-events": "none" }, base);

    /* ---- desk ---- */
    el("rect", { x: 0, y: 704, width: 1600, height: 196, fill: "url(#g-desk)" }, base);
    el("rect", { x: 0, y: 704, width: 1600, height: 196, filter: "url(#f-speckle)", opacity: 0.45 }, base);
    el("rect", { x: 0, y: 704, width: 1600, height: 26, fill: "url(#g-inshadow)" }, base);
    el("line", { x1: 0, y1: 704, x2: 1600, y2: 704, stroke: "#070807", "stroke-width": 3 }, base);

    el("rect", { x: 0, y: 712, width: 1600, height: 46, fill: "url(#g-sheen)" }, base);
    function rnd(n) { var v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }

    /* ---- telephone: desk set seen from the front, handset across the cradle ---- */
    g = egg("egg-phone", "Rotary telephone");
    el("ellipse", { cx: 270, cy: 888, rx: 160, ry: 12, fill: "#000", opacity: 0.9, filter: "url(#f-contact)" }, g);
    /* coiled handset cord, falling behind the set */
    var cord = "M152 786 q-34 26 -28 60 q5 24 -18 34 q-20 8 -44 6";
    el("path", { d: cord, fill: "none", stroke: "#040404", "stroke-width": 9, "stroke-linecap": "round" }, g);
    el("path", { d: cord, fill: "none", stroke: "#403c37", "stroke-width": 7, "stroke-dasharray": "1.5 3.2" }, g);
    /* housing */
    var house = "M158 886 Q140 886 142 868 L170 806 Q176 792 192 786 L214 776 Q222 770 234 770 H306 Q318 770 326 776 L348 786 Q364 792 370 806 L398 868 Q400 886 382 886 Z";
    el("path", { d: house, fill: "url(#g-phone)", stroke: "#000", "stroke-width": 1 }, g);
    el("path", { d: "M178 804 Q270 780 362 804", fill: "none", stroke: "#fff", "stroke-width": 7, opacity: 0.13, filter: "url(#f-blur)", "stroke-linecap": "round" }, g);
    el("path", { d: "M172 808 Q177 794 192 788", fill: "none", stroke: "#fff", "stroke-width": 1.6, opacity: 0.3, filter: "url(#f-soft)" }, g);
    el("path", { d: "M368 808 Q363 794 348 788", fill: "none", stroke: "#fff", "stroke-width": 1.6, opacity: 0.16, filter: "url(#f-soft)" }, g);
    el("path", { d: "M150 866 L172 814", fill: "none", stroke: "#fff", "stroke-width": 5, opacity: 0.07, filter: "url(#f-blur)" }, g);
    el("path", { d: "M152 878 H388", fill: "none", stroke: "#fff", "stroke-width": 0.9, opacity: 0.13 }, g);
    el("rect", { x: 168, y: 885, width: 26, height: 5, rx: 2, fill: "#050505" }, g);
    el("rect", { x: 346, y: 885, width: 26, height: 5, rx: 2, fill: "#050505" }, g);
    /* dial */
    var dx = 270, dy = 833;
    el("ellipse", { cx: dx, cy: dy + 2, rx: 60, ry: 50, fill: "#000" }, g);
    el("ellipse", { cx: dx, cy: dy, rx: 57.5, ry: 47.5, fill: "url(#g-chrome)" }, g);
    el("ellipse", { cx: dx, cy: dy, rx: 55, ry: 45.5, fill: "#d3ccb5" }, g);
    el("ellipse", { cx: dx, cy: dy, rx: 53, ry: 43.8, fill: "url(#g-bakelite)" }, g);
    var digits = "1234567890";
    for (i = 0; i < 10; i++) {
      var ha = (-55 - 30 * i) * Math.PI / 180, hx = dx + 38.5 * Math.cos(ha), hy = dy + 31.6 * Math.sin(ha);
      el("ellipse", { cx: hx, cy: hy, rx: 8.6, ry: 7.3, fill: "#000" }, g);
      el("ellipse", { cx: hx, cy: hy + 0.9, rx: 7.9, ry: 6.5, fill: "#d3ccb5" }, g);
      el("path", { d: "M" + (hx - 7.9) + " " + (hy + 0.4) + " A7.9 6.5 0 0 1 " + (hx + 7.9) + " " + (hy + 0.4) + " A7.9 4.6 0 0 0 " + (hx - 7.9) + " " + (hy + 0.4) + " Z", fill: "#000", opacity: 0.5 }, g);
      el("text", { x: hx, y: hy + 4.2, "text-anchor": "middle", "font-size": 9, "font-weight": 600, fill: "#1d1b17" }, g, digits[i]);
    }
    el("path", { d: "M" + (dx - 44) + " " + (dy - 20) + " A53 43.8 0 0 1 " + (dx + 14) + " " + (dy - 42), fill: "none", stroke: "#fff", "stroke-width": 3, opacity: 0.22, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    el("path", { d: "M" + (dx - 30) + " " + (dy + 36) + " A53 43.8 0 0 0 " + (dx + 30) + " " + (dy + 36), fill: "none", stroke: "#fff", "stroke-width": 1, opacity: 0.12 }, g);
    el("ellipse", { cx: dx, cy: dy, rx: 22.5, ry: 18.6, fill: "url(#g-chrome)" }, g);
    el("ellipse", { cx: dx, cy: dy, rx: 19.5, ry: 16, fill: "#ddd7c2" }, g);
    el("ellipse", { cx: dx, cy: dy - 4, rx: 15, ry: 9, fill: "url(#g-glass)", opacity: 0.6 }, g);
    el("line", { x1: dx - 12, y1: dy - 2.5, x2: dx + 12, y2: dy - 2.5, stroke: "#2c2922", "stroke-width": 1 }, g);
    el("line", { x1: dx - 9, y1: dy + 3, x2: dx + 9, y2: dy + 3, stroke: "#2c2922", "stroke-width": 1 }, g);
    el("path", { d: "M" + (dx + 50) + " " + (dy + 30) + " q-8 6 -20 -3", fill: "none", stroke: "#111", "stroke-width": 6.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M" + (dx + 50) + " " + (dy + 30) + " q-8 6 -20 -3", fill: "none", stroke: "url(#g-chrome)", "stroke-width": 4.5, "stroke-linecap": "round" }, g);
    /* cradle forks */
    var fork = function (x) {
      el("path", { d: "M" + x + " 778 V757 Q" + x + " 748 " + (x + 8) + " 748 Q" + (x + 16) + " 748 " + (x + 16) + " 757 V763 H" + (x + 28) + " V757 Q" + (x + 28) + " 748 " + (x + 36) + " 748 Q" + (x + 44) + " 748 " + (x + 44) + " 757 V778 Z", fill: "url(#g-phone)", stroke: "#000", "stroke-width": 1 }, g);
      el("path", { d: "M" + (x + 3) + " 756 Q" + (x + 4) + " 751 " + (x + 9) + " 751 M" + (x + 31) + " 756 Q" + (x + 32) + " 751 " + (x + 37) + " 751", fill: "none", stroke: "#fff", "stroke-width": 1.4, opacity: 0.35, "stroke-linecap": "round" }, g);
    };
    fork(200); fork(296);
    /* handset: shadow on the housing, then grip and the two caps */
    el("path", { d: "M186 772 Q270 762 354 772 L350 786 Q270 776 190 786 Z", fill: "#000", opacity: 0.7, filter: "url(#f-blur)" }, g);
    el("path", { d: "M196 738 Q270 726 344 738 Q358 728 378 728 Q410 730 410 762 Q410 792 380 792 Q352 792 348 768 Q346 760 338 759 Q270 750 202 759 Q194 760 192 768 Q188 792 160 792 Q130 792 130 762 Q130 730 162 728 Q182 728 196 738 Z", fill: "url(#g-handset)", stroke: "#000", "stroke-width": 1 }, g);
    el("ellipse", { cx: 161, cy: 782, rx: 26, ry: 9, fill: "#070707", stroke: "#2e2b28", "stroke-width": 1 }, g);
    el("ellipse", { cx: 379, cy: 782, rx: 26, ry: 9, fill: "#070707", stroke: "#2e2b28", "stroke-width": 1 }, g);
    el("path", { d: "M137 780 A26 9 0 0 1 185 780", fill: "none", stroke: "#fff", "stroke-width": 1, opacity: 0.25 }, g);
    el("path", { d: "M355 780 A26 9 0 0 1 403 780", fill: "none", stroke: "#fff", "stroke-width": 1, opacity: 0.25 }, g);
    el("path", { d: "M204 736 Q270 725 336 736", fill: "none", stroke: "#fff", "stroke-width": 3.5, opacity: 0.42, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    el("path", { d: "M140 746 Q146 733 166 732", fill: "none", stroke: "#fff", "stroke-width": 3, opacity: 0.36, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    el("path", { d: "M374 732 Q394 733 400 746", fill: "none", stroke: "#fff", "stroke-width": 3, opacity: 0.3, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    el("path", { d: "M210 757 Q270 749 330 757", fill: "none", stroke: "#fff", "stroke-width": 1, opacity: 0.12 }, g);

    /* ---- log book ---- */
    g = egg("egg-log", "Operator log book");
    el("path", { d: "M486 892 L536 772 H844 L894 892 Z", fill: "#000", opacity: 0.8, filter: "url(#f-contact)" }, g);
    el("path", { d: "M538 766 H842 L886 890 H494 Z", fill: "#18231d", stroke: "#070a08", "stroke-width": 1 }, g);
    el("path", { d: "M538 766 H842 L886 890 H494 Z", filter: "url(#f-speckle)", opacity: 0.6 }, g);
    el("path", { d: "M540 768 H840", stroke: "#6f8377", "stroke-width": 1, opacity: 0.5 }, g);
    /* page block thickness along the near edge */
    for (i = 3; i >= 1; i--) el("path", { d: "M" + (510 - i) + " " + (881 + i * 1.6) + " L690 " + (879 + i * 1.6) + " L" + (870 + i) + " " + (881 + i * 1.6), fill: "none", stroke: i % 2 ? "#8e866c" : "#cfc7ab", "stroke-width": 1.6 }, g);
    el("path", { d: "M548 774 L690 772 L690 880 L510 882 Z", fill: "url(#g-pageL)" }, g);
    el("path", { d: "M690 772 L832 774 L870 882 L690 880 Z", fill: "url(#g-pageR)" }, g);
    el("path", { d: "M548 774 L832 774 L870 882 L510 882 Z", filter: "url(#f-speckle)", opacity: 0.22 }, g);
    var rowY = [], rk;
    for (rk = 0; rk < 9; rk++) rowY.push(785 + rk * 8 + rk * rk * 0.42);
    function pageX(y, outer, left) { var t = (y - 774) / 108; return left ? outer + (510 - 548) * t : outer + (870 - 832) * t; }
    function scribble(x0, x1, y, seed, scale) {
      var dd = "", x = x0, n = 0;
      while (x < x1 - 12) {
        var wl = Math.min(10 + rnd(seed + n * 3.1) * 26, x1 - x);
        dd += "M" + x.toFixed(1) + " " + (y - 1).toFixed(1);
        for (var q = x; q < x + wl; q += 1.9) dd += "L" + q.toFixed(1) + " " + (y - 1 - Math.abs(Math.sin(q * 1.45 + seed)) * (1.2 + 3.4 * rnd(seed + q)) * scale).toFixed(1);
        x += wl + 5 + rnd(seed + n) * 4; n++;
      }
      return dd;
    }
    for (rk = 0; rk < rowY.length; rk++) {
      var ry = rowY[rk], sc = 0.7 + rk * 0.06, lx = pageX(ry, 548, true) + 9, rx2 = pageX(ry, 832, false) - 9;
      el("line", { x1: lx - 3, y1: ry, x2: 684, y2: ry - 0.2, stroke: "#6f8fa0", "stroke-width": 0.6, opacity: 0.55 }, g);
      el("line", { x1: 696, y1: ry - 0.2, x2: rx2 + 3, y2: ry, stroke: "#6f8fa0", "stroke-width": 0.6, opacity: 0.55 }, g);
      if (rk < 8) {
        el("path", { d: scribble(lx, lx + 22, ry, rk * 7 + 1, sc), fill: "none", stroke: "#1b2540", "stroke-width": 0.9, opacity: 0.85 }, g);
        el("path", { d: scribble(lx + 34, 680 - (rk * 37) % 50, ry, rk * 13 + 5, sc), fill: "none", stroke: "#1b2540", "stroke-width": 0.9, opacity: 0.85 }, g);
      }
      if (rk < 3) {
        el("path", { d: scribble(700, 722, ry, rk * 5 + 40, sc), fill: "none", stroke: "#1b2540", "stroke-width": 0.9, opacity: 0.85 }, g);
        el("path", { d: scribble(734, 800 - rk * 22, ry, rk * 11 + 60, sc), fill: "none", stroke: "#1b2540", "stroke-width": 0.9, opacity: 0.85 }, g);
      }
    }
    el("line", { x1: 578, y1: 774, x2: 548, y2: 882, stroke: "#a3352a", "stroke-width": 0.7, opacity: 0.6 }, g);
    el("line", { x1: 726, y1: 773, x2: 730, y2: 881, stroke: "#a3352a", "stroke-width": 0.7, opacity: 0.6 }, g);
    el("path", { d: "M674 772 L706 772 L708 880 L672 880 Z", fill: "#000", opacity: 0.32, filter: "url(#f-blur)" }, g);
    el("line", { x1: 690, y1: 772, x2: 690, y2: 880, stroke: "#4b4534", "stroke-width": 1 }, g);
    el("path", { d: "M700 772 q4 60 -4 122", fill: "none", stroke: "#7a1f18", "stroke-width": 3 }, g);
    /* pen */
    var pen = el("g", { transform: "translate(752 856) rotate(-21)" }, g);
    el("rect", { x: -8, y: 1, width: 112, height: 9, rx: 4, fill: "#000", opacity: 0.55, filter: "url(#f-blur)" }, pen);
    el("path", { d: "M-15 0 L0 -3.6 L0 3.6 Z", fill: "url(#g-chrome)" }, pen);
    el("rect", { x: 0, y: -4.6, width: 98, height: 9.2, rx: 4, fill: "url(#g-pen)" }, pen);
    el("rect", { x: 16, y: -4.6, width: 3, height: 9.2, fill: "url(#g-chrome)" }, pen);
    el("rect", { x: 60, y: -4.8, width: 4, height: 9.6, fill: "url(#g-chrome)" }, pen);
    el("rect", { x: 62, y: -6.4, width: 32, height: 2.4, rx: 1.2, fill: "url(#g-chrome)" }, pen);
    el("line", { x1: 4, y1: -2.6, x2: 94, y2: -2.6, stroke: "#fff", "stroke-width": 0.9, opacity: 0.35 }, pen);

    /* ---- coffee ---- */
    g = egg("egg-coffee", "Cup of coffee");
    var cx = 1290;
    el("ellipse", { cx: cx, cy: 872, rx: 96, ry: 13, fill: "#000", opacity: 0.85, filter: "url(#f-contact)" }, g);
    el("ellipse", { cx: cx, cy: 863, rx: 84, ry: 17, fill: "#4c4941" }, g);
    el("ellipse", { cx: cx, cy: 860, rx: 84, ry: 17, fill: "url(#g-saucer)", stroke: "#3d3a33", "stroke-width": 0.8 }, g);
    el("ellipse", { cx: cx, cy: 860, rx: 60, ry: 11.5, fill: "none", stroke: "#57544b", "stroke-width": 1, opacity: 0.7 }, g);
    el("path", { d: "M" + (cx - 70) + " 855 q30 -10 74 -11", fill: "none", stroke: "#fff", "stroke-width": 1.6, opacity: 0.4, filter: "url(#f-soft)" }, g);
    el("ellipse", { cx: cx + 4, cy: 860, rx: 50, ry: 9, fill: "#000", opacity: 0.5, filter: "url(#f-soft)" }, g);
    /* handle */
    var hd = "M" + (cx + 43) + " 804 q40 -3 38 20 q-2 21 -42 20";
    el("path", { d: hd, fill: "none", stroke: "#3d3a33", "stroke-width": 11.5, "stroke-linecap": "round" }, g);
    el("path", { d: hd, fill: "none", stroke: "#bcb7a7", "stroke-width": 9.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M" + (cx + 46) + " 801.5 q34 -3 34 16", fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.45, filter: "url(#f-soft)" }, g);
    /* body */
    var cupD = "M" + (cx - 46) + " 792 L" + (cx - 37) + " 850 A37 9.5 0 0 0 " + (cx + 37) + " 850 L" + (cx + 46) + " 792 Z";
    el("path", { d: cupD, fill: "url(#g-ceramic)", stroke: "#3d3a33", "stroke-width": 0.8 }, g);
    el("path", { d: "M" + (cx - 45.2) + " 808 A45 10 0 0 0 " + (cx + 45.2) + " 808 L" + (cx + 43.8) + " 818 A44 10 0 0 1 " + (cx - 43.8) + " 818 Z", fill: "#32503f", opacity: 0.82 }, g);
    el("path", { d: cupD, fill: "url(#g-inshadow)", opacity: 0.45, transform: "rotate(180 " + cx + " 826)" }, g);
    el("path", { d: "M" + (cx - 27) + " 800 L" + (cx - 22) + " 850", fill: "none", stroke: "#fff", "stroke-width": 5, opacity: 0.42, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    /* rim, inner wall, coffee */
    el("ellipse", { cx: cx, cy: 792, rx: 46, ry: 11, fill: "#e4dfd0", stroke: "#3d3a33", "stroke-width": 0.8 }, g);
    el("ellipse", { cx: cx, cy: 792.6, rx: 42.5, ry: 9.2, fill: "#77736a" }, g);
    el("ellipse", { cx: cx, cy: 795.5, rx: 39.5, ry: 7.2, fill: "url(#g-coffee)" }, g);
    el("path", { d: "M" + (cx - 26) + " 794.5 q16 -4.5 34 -3.6", fill: "none", stroke: "#e9d9c2", "stroke-width": 1.6, opacity: 0.35, filter: "url(#f-soft)", "stroke-linecap": "round" }, g);
    el("path", { d: "M" + (cx - 44) + " 789 A46 11 0 0 1 " + cx + " 781", fill: "none", stroke: "#fff", "stroke-width": 1.2, opacity: 0.6 }, g);

    return api;
  }

  window.Scene = { build: build };
})();
