/* scenes.js — 10 chapter arena themes (meadow, candy town, snowfield, beach, autumn forest, night park, desert, rooftop, crystal cave, castle).
   Each level's arena is pre-rendered ONCE into an offscreen canvas (ground pattern + scattered props + border); per frame it is a single drawImage.
   Props are decoration only (drawn on the ground layer), so they never block movement. Per-level variation: seeded layout, density and a slight tint. */
(function (root) {
var ZS = root.ZS, OC = '#7b4b3b';
function rng(seed) { var a = seed >>> 0; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function E(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); F(g, fill, lw); }
function F(g, fill, lw) { if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { g.lineWidth = lw || 1.6; g.strokeStyle = OC; g.lineJoin = 'round'; g.stroke(); } }
function P(g, p, fill, lw) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); F(g, fill, lw); }
function L(g, x1, y1, x2, y2, w, c) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
function R(g, x, y, w, h, r, fill, lw) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); F(g, fill, lw); }
function sh(g, x, y, rx) { E(g, x, y, rx, rx * 0.32, 'rgba(60,30,20,.2)', 0); }
function star(g, x, y, r, fill, lw) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); F(g, fill, lw); }
function pick(r, a) { return a[(r() * a.length) | 0]; }
function scatter(g, w, h, r, n, fn, keepCentre) {                 // n props at random positions, sorted by y so they overlap naturally
  var pts = [], i; for (i = 0; i < n; i++) pts.push([r() * w, r() * h, 0.8 + r() * 0.55, r]);
  pts.sort(function (a, b) { return a[1] - b[1]; });
  for (i = 0; i < n; i++) { var p = pts[i]; fn(g, p[0], p[1], p[2], r); }
}
/* border painter: local +x runs along the edge, +y points inwards */
function border(g, w, h, step, fn, r) {
  var x, y;
  for (x = 0; x < w + step; x += step) { g.save(); g.translate(x, 0); fn(g, r); g.restore(); g.save(); g.translate(w - x, h); g.rotate(Math.PI); fn(g, r); g.restore(); }
  for (y = 0; y < h + step; y += step) { g.save(); g.translate(w, y); g.rotate(Math.PI / 2); fn(g, r); g.restore(); g.save(); g.translate(0, h - y); g.rotate(-Math.PI / 2); fn(g, r); g.restore(); }
}
function checker(g, w, h, s, c1, c2) { for (var y = 0; y * s < h; y++) for (var x = 0; x * s < w; x++) { g.fillStyle = (x + y) % 2 ? c1 : c2; g.fillRect(x * s, y * s, s, s); } }
function tint(c, d) {                                              // lighten/darken '#rrggbb' by d (-1..1 * 255)
  var n = parseInt(c.slice(1), 16), q = function (v) { return Math.max(0, Math.min(255, v + d)); };
  return 'rgb(' + q(n >> 16) + ',' + q((n >> 8) & 255) + ',' + q(n & 255) + ')';
}

var T = [];
/* 1 meadow ---------------------------------------------------------------------------------------------------------------------- */
T[0] = { wash: ['#fffbe8', 0.12], out: '#4e7a3a', vig: 'rgba(90,170,100,.18)', oc: '#7b5a3a',
  ground: function (g, w, h, r, v) { var a = tint('#a9de8c', v), b = tint('#9bd47e', v); for (var y = 0; y * 64 < h; y++) { g.fillStyle = y % 2 ? a : b; g.fillRect(0, y * 64, w, 64); }
    for (var i = 0; i < w * h / 900; i++) { var x = r() * w, y2 = r() * h; L(g, x, y2, x - 2, y2 - 5, 1.6, 'rgba(70,140,70,.5)'); L(g, x, y2, x + 2, y2 - 5, 1.6, 'rgba(70,140,70,.5)'); }
    for (i = 0; i < 30; i++) E(g, r() * w, r() * h, 22 + r() * 30, 9 + r() * 10, 'rgba(255,255,255,.07)', 0); },
  props: [
    function (g, x, y, s) { sh(g, x, y + 3, 6 * s); L(g, x, y, x, y + 3, 1.6, '#5a9a4a'); for (var i = 0; i < 6; i++) { var a = i * 1.047; E(g, x + Math.cos(a) * 4.4 * s, y + Math.sin(a) * 4.4 * s - 4, 3 * s, 2 * s, '#fff', 1.1, a); } E(g, x, y - 4, 2.4 * s, 2.4 * s, '#ffd75e', 1.1); },
    function (g, x, y, s, r) { var c = pick(r, ['#ff9db7', '#ffb3c6', '#c9a7ff', '#ffd1a0']); sh(g, x, y + 3, 6 * s); L(g, x, y + 3, x, y - 3, 1.8, '#5a9a4a'); E(g, x - 3 * s, y - 5, 3 * s, 3.6 * s, c, 1.2, -0.4); E(g, x + 3 * s, y - 5, 3 * s, 3.6 * s, c, 1.2, 0.4); E(g, x, y - 6, 3 * s, 4 * s, c, 1.2); },
    function (g, x, y, s) { sh(g, x, y + 4, 8 * s); R(g, x - 2.6 * s, y - 2, 5.2 * s, 7 * s, 2, '#fff1dc', 1.4); g.beginPath(); g.ellipse(x, y - 2, 8 * s, 6 * s, 0, Math.PI, 0); g.closePath(); F(g, '#ff7a8a', 1.5); E(g, x - 3 * s, y - 5, 1.3 * s, 1.3 * s, '#fff', 0); E(g, x + 2.5 * s, y - 4, 1.1 * s, 1.1 * s, '#fff', 0); E(g, x + 0.5 * s, y - 7.4, 1 * s, 1 * s, '#fff', 0); },
    function (g, x, y, s) { sh(g, x, y + 4, 9 * s); E(g, x - 3.6 * s, y, 3.4 * s, 3 * s, '#7fc66a', 1.3); E(g, x + 3.6 * s, y, 3.4 * s, 3 * s, '#7fc66a', 1.3); E(g, x, y - 3.4 * s, 3.4 * s, 3 * s, '#7fc66a', 1.3); },
    function (g, x, y, s) { sh(g, x, y + 4, 9 * s); E(g, x, y, 7 * s, 5 * s, '#d4d9d4', 1.5); E(g, x - 2 * s, y - 1.6 * s, 3 * s, 1.5 * s, 'rgba(255,255,255,.7)', 0); },
    function (g, x, y, s) { sh(g, x, y + 6, 12 * s); E(g, x - 6 * s, y, 7 * s, 6 * s, '#7fcf6a', 1.6); E(g, x + 5 * s, y + 1, 8 * s, 6.4 * s, '#6fc25c', 1.6); E(g, x, y - 3 * s, 8 * s, 6.4 * s, '#8fd97a', 1.6); E(g, x - 2 * s, y - 5 * s, 2.4 * s, 1.4 * s, 'rgba(255,255,255,.5)', 0); }],
  wall: function (g, r) { R(g, -2, 6, 30, 4, 2, '#fff1dc', 1.6); R(g, 1, 0, 8, 20, 3, '#fff1dc', 1.6); R(g, 14, 0, 8, 20, 3, '#fff1dc', 1.6); }, wallStep: 26, thick: 20 };
/* 2 candy town ------------------------------------------------------------------------------------------------------------------ */
T[1] = { wash: ['#ffffff', 0.1], out: '#c46a98', vig: 'rgba(200,90,150,.22)', oc: '#a5547a',
  ground: function (g, w, h, r, v) { checker(g, w, h, 64, tint('#ffd3e6', v), tint('#ffc2dc', v)); var cols = ['#ff7aa8', '#7fe0ff', '#ffe27a', '#a6f0b4', '#c9a7ff', '#fff'];
    for (var i = 0; i < w * h / 700; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3.14); R(g, -3, -1, 6, 2.2, 1, pick(r, cols), 0); g.restore(); }
    for (i = 0; i < 24; i++) E(g, r() * w, r() * h, 26, 10, 'rgba(255,255,255,.12)', 0); },
  props: [
    function (g, x, y, s, r) { var c = pick(r, ['#ff7aa8', '#7fd0ff', '#ffd75e', '#9be8a8']); sh(g, x, y + 8, 7 * s); L(g, x, y, x, y + 9 * s, 2.6, '#fff'); E(g, x, y - 4 * s, 7.4 * s, 7.4 * s, c, 1.7); g.beginPath(); g.arc(x, y - 4 * s, 4.4 * s, 0, 4.7); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(x, y - 4 * s, 1.6 * s, 0, 6.3); g.stroke(); },
    function (g, x, y, s) { sh(g, x + 3, y + 8, 8 * s); g.beginPath(); g.moveTo(x - 4 * s, y + 8 * s); g.lineTo(x - 4 * s, y - 4 * s); g.arc(x, y - 4 * s, 4 * s, Math.PI, 0); g.lineWidth = 5.6 * s; g.strokeStyle = OC; g.lineCap = 'round'; g.stroke(); g.lineWidth = 3.4 * s; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([3 * s, 3 * s]); g.strokeStyle = '#ff5f86'; g.stroke(); g.setLineDash([]); },
    function (g, x, y, s) { sh(g, x, y + 7, 8 * s); P(g, [x - 6 * s, y, x + 6 * s, y, x + 4.6 * s, y + 7 * s, x - 4.6 * s, y + 7 * s], '#ffe0a8', 1.5); E(g, x, y - 1, 7 * s, 4.4 * s, '#ff9ec4', 1.5); E(g, x, y - 5 * s, 5 * s, 3.4 * s, '#fff5fa', 1.4); E(g, x, y - 9 * s, 2 * s, 2 * s, '#ff3b5c', 1.2); },
    function (g, x, y, s, r) { var c = pick(r, ['#9be8a8', '#ffb86b', '#7fd0ff', '#ff9ec4']); sh(g, x, y + 4, 7 * s); g.beginPath(); g.ellipse(x, y + 3, 6.6 * s, 7 * s, 0, Math.PI, 0); g.closePath(); F(g, c, 1.6); E(g, x, y + 3, 6.6 * s, 1.8 * s, tint('#aaaaaa', 40), 1.2); E(g, x - 2 * s, y - 2 * s, 1.6 * s, 1.6 * s, 'rgba(255,255,255,.7)', 0); },
    function (g, x, y, s) { sh(g, x, y + 5, 9 * s); E(g, x, y, 8.4 * s, 7.4 * s, '#f6c18a', 1.6); E(g, x, y, 3 * s, 2.6 * s, '#ffd3e6', 1.4); [[-5, -2, '#ff7aa8'], [4, -3, '#7fe0ff'], [5, 3, '#ffe27a'], [-3, 4, '#a6f0b4']].forEach(function (d) { R(g, x + d[0] * s - 1.6, y + d[1] * s - 0.6, 3.2, 1.4, 0.6, d[2], 0); }); },
    function (g, x, y, s) { sh(g, x, y + 5, 8 * s); E(g, x, y, 7.4 * s, 7.4 * s, '#e9b985', 1.6); [[-2, -2], [3, 1], [-1, 3], [2, -4]].forEach(function (d) { E(g, x + d[0] * s, y + d[1] * s, 1.5 * s, 1.3 * s, '#7a4a3a', 0); }); }],
  wall: function (g, r) { R(g, 0, 0, 24, 14, 5, '#fff', 1.6); P(g, [3, 0, 9, 0, 3, 14, -3, 14], '#ff6f9c', 0); P(g, [15, 0, 21, 0, 15, 14, 9, 14], '#ff6f9c', 0); R(g, 0, 0, 24, 14, 5, null, 1.6); }, wallStep: 22, thick: 16 };
/* 3 snowfield ------------------------------------------------------------------------------------------------------------------- */
T[2] = { wash: ['#e6efff', 0.12], out: '#8fb7d9', vig: 'rgba(140,180,230,.2)', oc: '#5d7fa8',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#eef6ff', v); g.fillRect(0, 0, w, h); for (var i = 0; i < 70; i++) E(g, r() * w, r() * h, 30 + r() * 50, 12 + r() * 16, 'rgba(150,185,225,.22)', 0);
    for (i = 0; i < 40; i++) E(g, r() * w, r() * h, 24 + r() * 30, 8 + r() * 8, 'rgba(255,255,255,.9)', 0);
    for (i = 0; i < w * h / 1500; i++) { var x = r() * w, y = r() * h; L(g, x - 2, y, x + 2, y, 1.2, 'rgba(120,170,220,.55)'); L(g, x, y - 2, x, y + 2, 1.2, 'rgba(120,170,220,.55)'); } },
  props: [
    function (g, x, y, s) { sh(g, x, y + 10, 10 * s); E(g, x, y + 5 * s, 8 * s, 7.4 * s, '#fff', 1.7); E(g, x, y - 4 * s, 5.6 * s, 5.4 * s, '#fff', 1.7); R(g, x - 4.6 * s, y - 13 * s, 9.2 * s, 5 * s, 1.6, '#4b6fb0', 1.5); R(g, x - 6.4 * s, y - 9 * s, 12.8 * s, 2 * s, 1, '#4b6fb0', 1.3); P(g, [x, y - 4 * s, x + 6 * s, y - 3 * s, x, y - 2 * s], '#ff9a3a', 1.1); E(g, x - 2 * s, y - 6 * s, 0.9 * s, 0.9 * s, '#333', 0); E(g, x + 2 * s, y - 6 * s, 0.9 * s, 0.9 * s, '#333', 0); R(g, x - 5 * s, y - 1.6 * s, 10 * s, 2.4 * s, 1, '#ff6f9c', 1.2); },
    function (g, x, y, s) { sh(g, x, y + 9, 9 * s); R(g, x - 1.6, y + 3 * s, 3.2, 6 * s, 1, '#9a6a3a', 1.2); P(g, [x, y - 12 * s, x + 8 * s, y - 2 * s, x - 8 * s, y - 2 * s], '#7fc59a', 1.5); P(g, [x, y - 6 * s, x + 10 * s, y + 5 * s, x - 10 * s, y + 5 * s], '#6fb88c', 1.5); P(g, [x, y - 12 * s, x + 4 * s, y - 7 * s, x, y - 8 * s, x - 4 * s, y - 7 * s], '#fff', 0); },
    function (g, x, y, s) { sh(g, x, y + 3, 11 * s); g.beginPath(); g.ellipse(x, y + 3, 10 * s, 7 * s, 0, Math.PI, 0); g.closePath(); F(g, '#fff', 1.6); E(g, x - 3 * s, y - 1, 3 * s, 1.2 * s, 'rgba(150,185,225,.5)', 0); },
    function (g, x, y, s) { sh(g, x, y + 7, 7 * s); P(g, [x, y - 10 * s, x + 5 * s, y, x, y + 8 * s, x - 5 * s, y], 'rgba(160,225,255,.9)', 1.5); L(g, x, y - 10 * s, x, y + 8 * s, 1, 'rgba(255,255,255,.8)'); },
    function (g, x, y, s) { for (var i = 0; i < 3; i++) { var a = i * 1.047; L(g, x - Math.cos(a) * 6 * s, y - Math.sin(a) * 6 * s, x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, 2, '#bfe3ff'); } E(g, x, y, 1.6 * s, 1.6 * s, '#fff', 0); },
    function (g, x, y, s) { sh(g, x, y + 5, 8 * s); R(g, x - 6 * s, y - 3 * s, 12 * s, 9 * s, 2, '#ff7a8a', 1.5); L(g, x, y - 3 * s, x, y + 6 * s, 2.6, '#fff1dc'); L(g, x - 6 * s, y + 1, x + 6 * s, y + 1, 2.6, '#fff1dc'); E(g, x - 2.4 * s, y - 5 * s, 2.6 * s, 2 * s, '#fff1dc', 1.2); E(g, x + 2.4 * s, y - 5 * s, 2.6 * s, 2 * s, '#fff1dc', 1.2); }],
  wall: function (g, r) { R(g, 0, 0, 24, 15, 5, '#d7edff', 1.6); R(g, 2, 2, 20, 4, 2, 'rgba(255,255,255,.8)', 0); L(g, 12, 6, 12, 15, 1, 'rgba(120,170,220,.6)'); }, wallStep: 22, thick: 17 };
/* 4 beach ----------------------------------------------------------------------------------------------------------------------- */
T[3] = { wash: ['#fff6e0', 0.1], out: '#4fb0d8', vig: 'rgba(255,190,100,.2)', oc: '#9a6a3a',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#ffe7b0', v); g.fillRect(0, 0, w, h); for (var y = 20; y < h; y += 26) { g.beginPath(); for (var x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.lineWidth = 1.6; g.strokeStyle = 'rgba(214,170,100,.35)'; g.stroke(); }
    for (var i = 0; i < w * h / 1200; i++) E(g, r() * w, r() * h, 1.2, 1, 'rgba(180,130,70,.4)', 0);
    for (i = 0; i < 14; i++) { var px = r() * w, py = r() * h; E(g, px, py, 24 + r() * 14, 11 + r() * 5, 'rgba(110,200,235,.55)', 0); E(g, px, py, 24, 11, null, 0); } },
  props: [
    function (g, x, y, s) { sh(g, x, y + 5, 8 * s); g.beginPath(); g.moveTo(x, y + 5 * s); for (var i = 0; i <= 5; i++) { var a = Math.PI + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * 8 * s, y + 5 * s + Math.sin(a) * 9 * s); } g.closePath(); F(g, '#ffb3c6', 1.6); for (i = 1; i < 5; i++) { var b = Math.PI + i * Math.PI / 5; L(g, x, y + 5 * s, x + Math.cos(b) * 7 * s, y + 5 * s + Math.sin(b) * 8 * s, 1, 'rgba(160,80,100,.5)'); } },
    function (g, x, y, s) { star(g, x, y, 8 * s, '#ff9a5a', 1.6); E(g, x - 1.5 * s, y - 1.5 * s, 1.2 * s, 1.2 * s, '#ffd3a0', 0); },
    function (g, x, y, s) { sh(g, x, y + 8 * s, 8 * s); E(g, x, y, 8 * s, 8 * s, '#fff', 1.6); [['#ff5f86', 0], ['#ffd75e', 2.1], ['#4fb0ff', 4.2]].forEach(function (d) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 8 * s, d[1], d[1] + 1.05); g.closePath(); g.fillStyle = d[0]; g.fill(); }); E(g, x, y, 8 * s, 8 * s, null, 1.6); E(g, x, y, 1.6 * s, 1.6 * s, '#fff', 1); },
    function (g, x, y, s) { sh(g, x, y + 7, 11 * s); R(g, x - 9 * s, y - 1, 18 * s, 8 * s, 2, '#f4cf7a', 1.6); [-6, 0, 6].forEach(function (d) { R(g, x + d * s - 2.6, y - 6 * s, 5.2 * s, 6 * s, 1, '#f4cf7a', 1.4); R(g, x + d * s - 2.6, y - 8.6 * s, 1.8, 2.6, 0.4, '#f4cf7a', 1); R(g, x + d * s + 0.8, y - 8.6 * s, 1.8, 2.6, 0.4, '#f4cf7a', 1); }); R(g, x - 1.6, y + 2, 3.2, 5, 1.4, '#7a5a3a', 1); P(g, [x + 4 * s, y - 14 * s, x + 12 * s, y - 12 * s, x + 4 * s, y - 10 * s], '#ff5f86', 1); L(g, x + 4 * s, y - 14 * s, x + 4 * s, y - 8 * s, 1.2, OC); },
    function (g, x, y, s) { sh(g, x, y + 5, 9 * s); E(g, x, y, 7.6 * s, 5.4 * s, '#ff7a6a', 1.6); E(g, x - 4 * s, y - 6 * s, 2.2 * s, 2.2 * s, '#fff', 1.2); E(g, x + 4 * s, y - 6 * s, 2.2 * s, 2.2 * s, '#fff', 1.2); E(g, x - 4 * s, y - 6 * s, 0.9 * s, 0.9 * s, '#333', 0); E(g, x + 4 * s, y - 6 * s, 0.9 * s, 0.9 * s, '#333', 0); L(g, x - 7 * s, y, x - 11 * s, y - 3, 2.4, '#ff7a6a'); L(g, x + 7 * s, y, x + 11 * s, y - 3, 2.4, '#ff7a6a'); },
    function (g, x, y, s) { sh(g, x, y + 5, 7 * s); P(g, [x - 5 * s, y - 4 * s, x + 5 * s, y - 4 * s, x + 4 * s, y + 6 * s, x - 4 * s, y + 6 * s], '#ff9ec4', 1.6); E(g, x, y - 4 * s, 5 * s, 1.6 * s, '#ffc8dc', 1.3); g.beginPath(); g.arc(x, y - 4 * s, 5 * s, Math.PI, 0); g.lineWidth = 1.4; g.strokeStyle = OC; g.stroke(); },
    function (g, x, y, s) { sh(g, x, y + 6, 6 * s); L(g, x, y + 8 * s, x + 2 * s, y - 4 * s, 3.4, OC); L(g, x, y + 8 * s, x + 2 * s, y - 4 * s, 1.8, '#c9965a'); for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + (i - 2) * 0.7; g.beginPath(); g.moveTo(x + 2 * s, y - 4 * s); g.quadraticCurveTo(x + 2 * s + Math.cos(a) * 8 * s, y - 4 * s + Math.sin(a) * 10 * s - 4, x + 2 * s + Math.cos(a) * 13 * s, y - 4 * s + Math.sin(a) * 6 * s + 5); g.lineWidth = 4; g.strokeStyle = OC; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#6fd18a'; g.stroke(); } }],
  wall: function (g, r) { g.fillStyle = '#6cc7ea'; g.fillRect(0, 0, 24, 11); g.beginPath(); g.moveTo(0, 11); for (var i = 0; i < 4; i++) g.arc(3 + i * 6, 11, 3, Math.PI, 0, true); g.lineTo(24, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = '#6cc7ea'; g.fill(); for (i = 0; i < 4; i++) { g.beginPath(); g.arc(3 + i * 6, 11, 3.6, 0, Math.PI); g.lineWidth = 2.4; g.strokeStyle = '#fff'; g.stroke(); } }, wallStep: 24, thick: 15 };
/* 5 autumn forest -------------------------------------------------------------------------------------------------------------- */
T[4] = { wash: ['#ffe0cc', 0.18], out: '#8a4a22', vig: 'rgba(230,150,90,.2)', oc: '#6a3a20',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#e49a66', v); g.fillRect(0, 0, w, h); for (var i = 0; i < 40; i++) E(g, r() * w, r() * h, 30 + r() * 40, 12 + r() * 14, 'rgba(150,100,50,.2)', 0);
    var cols = ['#ff9a3a', '#e8602a', '#ffc94a', '#c94a2a', '#e0a030'];
    for (i = 0; i < w * h / 500; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.globalAlpha = 0.55; E(g, 0, 0, 4, 2.2, pick(r, cols), 0); g.globalAlpha = 1; g.restore(); } },
  props: [
    function (g, x, y, s, r) { var c = pick(r, ['#ff8a3a', '#e8502a', '#ffc13a']); g.save(); g.translate(x, y); g.rotate(r() * 6); g.scale(s, s); P(g, [0, -8, 3, -4, 7, -5, 5, -1, 9, 1, 4, 3, 5, 8, 0, 5, -5, 8, -4, 3, -9, 1, -5, -1, -7, -5, -3, -4], c, 1.5); L(g, 0, -4, 0, 9, 1.4, OC); g.restore(); },
    function (g, x, y, s) { sh(g, x, y + 5, 5 * s); E(g, x, y + 1, 4 * s, 5 * s, '#c98a4a', 1.5); g.beginPath(); g.ellipse(x, y - 2, 4.6 * s, 3.4 * s, 0, Math.PI, 0); g.closePath(); F(g, '#8a5a2a', 1.5); L(g, x, y - 5 * s, x + 1, y - 8 * s, 1.8, OC); },
    function (g, x, y, s) { sh(g, x, y + 8, 11 * s); E(g, x - 5 * s, y, 7 * s, 7.4 * s, '#ff9a3a', 1.6); E(g, x + 5 * s, y, 7 * s, 7.4 * s, '#ff9a3a', 1.6); E(g, x, y, 7 * s, 8 * s, '#ffab50', 1.6); R(g, x - 1.2, y - 11 * s, 2.6, 5 * s, 1, '#6a8a3a', 1.2); E(g, x - 3 * s, y - 1, 1 * s, 1 * s, '#7a3a10', 0); E(g, x + 3 * s, y - 1, 1 * s, 1 * s, '#7a3a10', 0); },
    function (g, x, y, s) { sh(g, x, y + 4, 8 * s); R(g, x - 2.4 * s, y - 1, 4.8 * s, 6 * s, 2, '#fff1dc', 1.4); g.beginPath(); g.ellipse(x, y - 1, 7 * s, 5.4 * s, 0, Math.PI, 0); g.closePath(); F(g, '#c9783a', 1.5); E(g, x - 2.4 * s, y - 4 * s, 1.2 * s, 1.2 * s, '#ffe6c0', 0); E(g, x + 2.4 * s, y - 3 * s, 1 * s, 1 * s, '#ffe6c0', 0); },
    function (g, x, y, s) { sh(g, x, y + 7, 10 * s); R(g, x - 7 * s, y - 2, 14 * s, 9 * s, 3, '#b8824a', 1.6); E(g, x, y - 2, 7 * s, 3 * s, '#e0b27a', 1.5); g.beginPath(); g.ellipse(x, y - 2, 3.6 * s, 1.4 * s, 0, 0, 6.3); g.lineWidth = 1; g.strokeStyle = 'rgba(122,80,40,.7)'; g.stroke(); },
    function (g, x, y, s) { sh(g, x, y + 6, 13 * s); E(g, x - 6 * s, y + 1, 7 * s, 6 * s, '#ef8a3a', 1.6); E(g, x + 6 * s, y + 1, 7 * s, 6 * s, '#e0602a', 1.6); E(g, x, y - 3 * s, 8 * s, 6.4 * s, '#ffa84a', 1.6); E(g, x - 2 * s, y - 5 * s, 2 * s, 1.2 * s, 'rgba(255,255,255,.4)', 0); }],
  wall: function (g, r) { E(g, 6, 8, 9, 9, '#e8892f', 1.6); E(g, 17, 10, 8, 8, '#d9692a', 1.6); E(g, 11, 5, 7, 7, '#ffa84a', 1.5); }, wallStep: 18, thick: 18 };
/* 6 night amusement park -------------------------------------------------------------------------------------------------------- */
T[5] = { wash: ['#d4c6ff', 0.3], out: '#4a3f80', vig: 'rgba(120,90,190,.2)', oc: '#5a4a8a',
  ground: function (g, w, h, r, v) { checker(g, w, h, 64, tint('#5d52a0', v), tint('#6a5eb0', v)); var i, x, y;
    for (x = 0; x < w; x += 64) for (y = 0; y < h; y += 64) E(g, x, y, 2, 2, 'rgba(255,225,120,.8)', 0);
    var cols = ['#ff7aa8', '#7fe0ff', '#ffe27a', '#a6f0b4'];
    for (i = 0; i < w * h / 1800; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.globalAlpha = 0.7; R(g, -2.6, -1, 5.2, 2, 1, pick(r, cols), 0); g.globalAlpha = 1; g.restore(); }
    for (i = 0; i < 90; i++) E(g, r() * w, r() * h, 1.2, 1.2, 'rgba(255,255,255,.65)', 0); },
  props: [
    function (g, x, y, s, r) { var c = pick(r, ['#ff5f6a', '#ffb347', '#ff7aa8']); sh(g, x, y + 10, 6 * s); g.globalAlpha = 0.3; E(g, x, y, 14 * s, 14 * s, c, 0); g.globalAlpha = 1; L(g, x, y - 7 * s, x, y - 10 * s, 2, '#ffd75e'); E(g, x, y, 6 * s, 7.6 * s, c, 1.5); L(g, x - 2 * s, y - 7 * s, x - 2 * s, y + 7 * s, 1, 'rgba(255,255,255,.4)'); L(g, x + 2 * s, y - 7 * s, x + 2 * s, y + 7 * s, 1, 'rgba(255,255,255,.4)'); R(g, x - 3 * s, y + 7 * s, 6 * s, 2.4, 1, '#ffd75e', 1); L(g, x, y + 9 * s, x, y + 14 * s, 1.4, '#ffd75e'); },
    function (g, x, y, s, r) { var c = pick(r, ['#ff7aa8', '#7fd0ff', '#ffe27a', '#b8f0a0', '#c9a7ff']); L(g, x, y + 8 * s, x + 2, y + 18 * s, 1, 'rgba(255,255,255,.6)'); E(g, x, y, 6 * s, 7.4 * s, c, 1.5); E(g, x - 2 * s, y - 2.6 * s, 1.6 * s, 2.4 * s, 'rgba(255,255,255,.65)', 0); P(g, [x - 1.4, y + 7.4 * s, x + 1.4, y + 7.4 * s, x, y + 9.4 * s], c, 1); },
    function (g, x, y, s) { sh(g, x, y + 8, 8 * s); P(g, [x - 6 * s, y - 2 * s, x + 6 * s, y - 2 * s, x + 4.4 * s, y + 8 * s, x - 4.4 * s, y + 8 * s], '#fff', 1.5); [-4, 0, 4].forEach(function (d) { P(g, [x + d * s - 1.4, y - 2 * s, x + d * s + 1.4, y - 2 * s, x + d * s + 1, y + 8 * s, x + d * s - 1, y + 8 * s], '#ff5f6a', 0); }); [[-4, -4], [0, -5.4], [4, -4], [-2, -7.4], [2, -7.2]].forEach(function (d) { E(g, x + d[0] * s, y + d[1] * s, 2.8 * s, 2.6 * s, '#fff6cf', 1.1); }); },
    function (g, x, y, s) { g.globalAlpha = 0.4; E(g, x, y, 9 * s, 9 * s, '#ffe27a', 0); g.globalAlpha = 1; star(g, x, y, 5 * s, '#ffe27a', 1.2); },
    function (g, x, y, s) { sh(g, x, y + 12, 6 * s); R(g, x - 1.4, y - 4 * s, 2.8, 17 * s, 1, '#5a4a7a', 1.2); g.globalAlpha = 0.35; E(g, x, y - 7 * s, 11 * s, 11 * s, '#ffe9a0', 0); g.globalAlpha = 1; E(g, x, y - 7 * s, 4.4 * s, 4.4 * s, '#fff1b0', 1.3); },
    function (g, x, y, s) { sh(g, x, y + 8, 7 * s); P(g, [x - 3 * s, y, x + 3 * s, y, x + 1.6 * s, y + 9 * s, x - 1.6 * s, y + 9 * s], '#ffd2a0', 1.4); E(g, x - 3 * s, y - 2 * s, 4 * s, 3.6 * s, '#ff9ec4', 1.4); E(g, x + 3 * s, y - 3 * s, 4.4 * s, 4 * s, '#ffc0d8', 1.4); E(g, x, y - 5 * s, 4.4 * s, 4 * s, '#ffb0cf', 1.4); }],
  wall: function (g, r) { R(g, 0, 0, 24, 10, 3, '#5a4c9c', 1.4); var c = ['#ff5f86', '#ffe27a', '#7fe0ff', '#a6f0b4'][(r() * 4) | 0]; E(g, 6, 12, 5.4, 5.4, c, 1.3); E(g, 6, 12, 8, 8, 'rgba(255,255,255,.12)', 0); E(g, 18, 12, 4, 4, '#ffe9a0', 1.2); }, wallStep: 24, thick: 17 };
/* 7 desert ---------------------------------------------------------------------------------------------------------------------- */
T[6] = { wash: ['#fff0d0', 0.16], out: '#b8743a', vig: 'rgba(240,170,90,.2)', oc: '#8a5a30',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#f6cf86', v); g.fillRect(0, 0, w, h); for (var i = 0; i < 46; i++) { var x = r() * w, y = r() * h, rw = 40 + r() * 70; g.beginPath(); g.ellipse(x, y, rw, 10 + r() * 14, 0, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 2; g.strokeStyle = 'rgba(190,130,60,.35)'; g.stroke(); g.beginPath(); g.ellipse(x, y + 3, rw, 9, 0, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,200,.35)'; g.stroke(); }
    for (i = 0; i < w * h / 1400; i++) E(g, r() * w, r() * h, 1.6, 1.2, 'rgba(150,100,50,.4)', 0); },
  props: [
    function (g, x, y, s) { sh(g, x, y + 10, 8 * s); R(g, x - 4.6 * s, y - 10 * s, 9.2 * s, 20 * s, 4.6 * s, '#8fd18a', 1.6); R(g, x - 11 * s, y - 3 * s, 5 * s, 3.4 * s, 1.7, '#8fd18a', 1.5); R(g, x - 11 * s, y - 9 * s, 3.4 * s, 8 * s, 1.7, '#8fd18a', 1.5); R(g, x + 6 * s, y - 1 * s, 5 * s, 3.4 * s, 1.7, '#8fd18a', 1.5); R(g, x + 8 * s, y - 8 * s, 3.4 * s, 8 * s, 1.7, '#8fd18a', 1.5); E(g, x, y - 11 * s, 2.4 * s, 2 * s, '#ff9ec4', 1.2); E(g, x - 1.6 * s, y - 4 * s, 0.8 * s, 0.8 * s, '#3a2a20', 0); E(g, x + 1.6 * s, y - 4 * s, 0.8 * s, 0.8 * s, '#3a2a20', 0); },
    function (g, x, y, s) { sh(g, x, y + 6, 10 * s); E(g, x - 4 * s, y, 7 * s, 5.4 * s, '#d9a566', 1.6); E(g, x + 4 * s, y + 1, 6 * s, 4.6 * s, '#c99456', 1.6); E(g, x - 5 * s, y - 2 * s, 2.4 * s, 1.2 * s, 'rgba(255,255,255,.4)', 0); },
    function (g, x, y, s) { E(g, x, y, 6.4 * s, 6.4 * s, null, 1.6); g.globalAlpha = 0.9; for (var i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x, y, 6 * s, 3 * s, i * 0.52, 0, 6.3); g.lineWidth = 1.3; g.strokeStyle = '#9a6a3a'; g.stroke(); } g.globalAlpha = 1; },
    function (g, x, y, s) { g.beginPath(); g.ellipse(x, y + 4, 12 * s, 6 * s, 0, Math.PI, 0); g.closePath(); g.fillStyle = 'rgba(190,130,60,.35)'; g.fill(); g.beginPath(); g.ellipse(x - 2, y + 2, 8 * s, 3 * s, 0, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,200,.5)'; g.stroke(); },
    function (g, x, y, s, r) { L(g, x, y + 3, x, y - 1, 1.6, '#6fa05a'); var c = pick(r, ['#ff9ec4', '#ffd75e', '#fff']); for (var i = 0; i < 5; i++) { var a = i * 1.257; E(g, x + Math.cos(a) * 3.2 * s, y - 4 + Math.sin(a) * 3.2 * s, 2.4 * s, 2 * s, c, 1.1, a); } E(g, x, y - 4, 1.6 * s, 1.6 * s, '#ff8a3a', 0); },
    function (g, x, y, s) { sh(g, x, y + 4, 8 * s); L(g, x - 6 * s, y - 2 * s, x + 6 * s, y + 2 * s, 5, OC); L(g, x - 6 * s, y - 2 * s, x + 6 * s, y + 2 * s, 3, '#fff6e0'); E(g, x - 6 * s, y - 3 * s, 2.6 * s, 2.6 * s, '#fff6e0', 1.3); E(g, x - 7 * s, y, 2.4 * s, 2.4 * s, '#fff6e0', 1.3); E(g, x + 6 * s, y + 1 * s, 2.6 * s, 2.6 * s, '#fff6e0', 1.3); E(g, x + 7 * s, y + 4 * s, 2.4 * s, 2.4 * s, '#fff6e0', 1.3); }],
  wall: function (g, r) { E(g, 5, 7, 8, 8, '#d9a566', 1.6); E(g, 16, 9, 9, 9, '#c99456', 1.6); E(g, 24, 5, 6, 6, '#e0b278', 1.5); E(g, 3, 4, 2.6, 1.6, 'rgba(255,255,255,.4)', 0); }, wallStep: 22, thick: 18 };
/* 8 rooftop city ---------------------------------------------------------------------------------------------------------------- */
T[7] = { wash: ['#eaf0ff', 0.18], out: '#8a96b8', vig: 'rgba(130,140,200,.18)', oc: '#6a7298',
  ground: function (g, w, h, r, v) { checker(g, w, h, 96, tint('#c4cde4', v), tint('#bac4de', v)); g.strokeStyle = 'rgba(70,80,110,.28)'; g.lineWidth = 2; for (var x = 0; x < w; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = 0; y < h; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.setLineDash([14, 10]); L(g, w * 0.16, 0, w * 0.16, h, 3, 'rgba(255,225,120,.7)'); L(g, w * 0.84, 0, w * 0.84, h, 3, 'rgba(255,225,120,.7)'); g.setLineDash([]);
    var cx = w / 2, cy = h / 2; E(g, cx, cy, 70, 70, null, 0); g.beginPath(); g.arc(cx, cy, 68, 0, 6.3); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.65)'; g.stroke(); L(g, cx - 18, cy - 24, cx - 18, cy + 24, 6, 'rgba(255,255,255,.7)'); L(g, cx + 18, cy - 24, cx + 18, cy + 24, 6, 'rgba(255,255,255,.7)'); L(g, cx - 18, cy, cx + 18, cy, 6, 'rgba(255,255,255,.7)');
    for (var i = 0; i < w * h / 2200; i++) E(g, r() * w, r() * h, 1.4, 1.2, 'rgba(60,70,100,.35)', 0); },
  props: [
    function (g, x, y, s) { sh(g, x, y + 10, 12 * s); R(g, x - 10 * s, y - 8 * s, 20 * s, 16 * s, 4, '#e6ebf5', 1.6); E(g, x, y, 6 * s, 6 * s, '#b8c4dc', 1.5); for (var i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.57); E(g, 0, -3 * s, 1.4 * s, 3 * s, '#8a97b5', 0); g.restore(); } },
    function (g, x, y, s) { sh(g, x, y + 12, 10 * s); R(g, x - 7 * s, y - 6 * s, 14 * s, 18 * s, 3, '#c98a5a', 1.6); g.beginPath(); g.ellipse(x, y - 6 * s, 7 * s, 3 * s, 0, 0, 6.3); F(g, '#e0a878', 1.5); L(g, x - 7 * s, y, x + 7 * s, y, 1.2, 'rgba(90,50,30,.5)'); L(g, x - 7 * s, y + 6 * s, x + 7 * s, y + 6 * s, 1.2, 'rgba(90,50,30,.5)'); },
    function (g, x, y, s, r) { sh(g, x, y + 8, 11 * s); R(g, x - 9 * s, y, 18 * s, 8 * s, 2, '#b8734a', 1.6); for (var i = 0; i < 3; i++) E(g, x - 5 * s + i * 5 * s, y - 2 * s, 3.4 * s, 4.4 * s, pick(r, ['#7fcf6a', '#6fc25c', '#8fd97a']), 1.4); E(g, x + 2 * s, y - 6 * s, 2 * s, 2 * s, '#ff9ec4', 1.1); },
    function (g, x, y, s) { sh(g, x, y + 8, 10 * s); R(g, x - 9 * s, y - 8 * s, 18 * s, 16 * s, 3, '#7fc7f0', 1.6); L(g, x, y - 8 * s, x, y + 8 * s, 1.2, 'rgba(255,255,255,.7)'); L(g, x - 9 * s, y, x + 9 * s, y, 1.2, 'rgba(255,255,255,.7)'); E(g, x - 5 * s, y - 4 * s, 2.4 * s, 1.4 * s, 'rgba(255,255,255,.8)', 0, -0.5); },
    function (g, x, y, s) { sh(g, x, y + 6, 6 * s); R(g, x - 2.6 * s, y - 4 * s, 5.2 * s, 12 * s, 2, '#d9dfef', 1.5); g.beginPath(); g.ellipse(x, y - 5 * s, 4.4 * s, 3 * s, 0, 0, 6.3); F(g, '#c3cbe0', 1.5); },
    function (g, x, y, s, r) { sh(g, x, y + 6, 10 * s); E(g, x, y, 8 * s, 6 * s, pick(r, ['#ffd1e0', '#d9f0ff', '#fff1c0']), 1.6); E(g, x - 2 * s, y - 2 * s, 2.4 * s, 1.4 * s, 'rgba(255,255,255,.7)', 0); L(g, x, y - 6 * s, x, y - 11 * s, 1.4, OC); P(g, [x, y - 11 * s, x + 6 * s, y - 9 * s, x, y - 7 * s], '#ff5f86', 1.1); }],
  wall: function (g, r) { R(g, 0, 0, 26, 17, 3, '#b3bdd8', 1.6); R(g, -1, 0, 28, 5, 2, '#d6def0', 1.5); L(g, 13, 5, 13, 17, 1, 'rgba(50,60,90,.45)'); L(g, 0, 11, 26, 11, 1, 'rgba(50,60,90,.35)'); }, wallStep: 26, thick: 17 };
/* 9 crystal cave ---------------------------------------------------------------------------------------------------------------- */
T[8] = { wash: ['#c2f2ee', 0.24], out: '#5a52a0', vig: 'rgba(120,100,200,.2)', oc: '#5a4a8a',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#4a9db0', v); g.fillRect(0, 0, w, h); var cols = ['rgba(170,255,240,.34)', 'rgba(255,140,220,.18)', 'rgba(170,140,255,.2)'];
    for (var i = 0; i < 26; i++) { var x = r() * w, y = r() * h, rad = 40 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad), c = pick(r, cols); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (i = 0; i < w * h / 1500; i++) { var gx = r() * w, gy = r() * h; E(g, gx, gy, 1.4, 1.4, 'rgba(255,255,255,.6)', 0); } for (i = 0; i < 60; i++) E(g, r() * w, r() * h, 6 + r() * 8, 3 + r() * 3, 'rgba(20,18,60,.35)', 0); },
  props: [
    function (g, x, y, s, r) { var c = pick(r, [['#7fe6ff', '#bff5ff'], ['#ff9ee0', '#ffd0f2'], ['#b59cff', '#d9ccff']]); sh(g, x, y + 7, 10 * s); g.globalAlpha = 0.3; E(g, x, y, 15 * s, 12 * s, c[0], 0); g.globalAlpha = 1; P(g, [x - 8 * s, y + 7 * s, x - 5 * s, y - 4 * s, x - 2 * s, y + 7 * s], c[0], 1.5); P(g, [x - 3 * s, y + 8 * s, x + 1 * s, y - 13 * s, x + 6 * s, y + 8 * s], c[0], 1.6); L(g, x + 1 * s, y - 13 * s, x + 1 * s, y + 8 * s, 1, c[1]); P(g, [x + 4 * s, y + 7 * s, x + 8 * s, y - 2 * s, x + 11 * s, y + 7 * s], c[0], 1.5); },
    function (g, x, y, s) { sh(g, x, y + 6, 8 * s); g.globalAlpha = 0.35; E(g, x, y - 2, 14 * s, 11 * s, '#7fe6ff', 0); g.globalAlpha = 1; R(g, x - 2.4 * s, y - 1, 4.8 * s, 8 * s, 2, '#e8f8ff', 1.4); g.beginPath(); g.ellipse(x, y - 1, 7.4 * s, 5.6 * s, 0, Math.PI, 0); g.closePath(); F(g, '#7fe6ff', 1.5); E(g, x - 2.4 * s, y - 4 * s, 1.2 * s, 1.2 * s, '#fff', 0); E(g, x + 2.6 * s, y - 3 * s, 1 * s, 1 * s, '#fff', 0); },
    function (g, x, y, s) { sh(g, x, y + 8, 7 * s); P(g, [x - 6 * s, y + 8 * s, x, y - 12 * s, x + 6 * s, y + 8 * s], '#8a84b8', 1.5); P(g, [x - 2 * s, y - 2 * s, x, y - 12 * s, x + 2.4 * s, y - 2 * s], '#a8a2d4', 0); },
    function (g, x, y, s, r) { var c = pick(r, ['#ffd0f2', '#bff5ff', '#d9ccff']); E(g, x, y, 5 * s, 4 * s, c, 1.4); E(g, x - 1.5 * s, y - 1.2 * s, 1.4 * s, 1 * s, '#fff', 0); g.globalAlpha = 0.3; E(g, x, y, 9 * s, 7 * s, c, 0); g.globalAlpha = 1; },
    function (g, x, y, s) { var gr = g.createRadialGradient(x, y, 0, x, y, 22 * s); gr.addColorStop(0, 'rgba(160,240,255,.75)'); gr.addColorStop(1, 'rgba(160,240,255,0)'); g.fillStyle = gr; g.fillRect(x - 22 * s, y - 22 * s, 44 * s, 44 * s); E(g, x, y, 14 * s, 7 * s, 'rgba(120,225,255,.55)', 1.4); E(g, x - 3 * s, y - 2 * s, 5 * s, 1.6 * s, 'rgba(255,255,255,.6)', 0); },
    function (g, x, y, s) { star(g, x, y, 3.4 * s, '#fff6c8', 0.8); }],
  wall: function (g, r) { P(g, [-1, 0, 26, 0, 26, 8, 18, 18, 12, 8, 5, 19, -1, 9], '#8a80d0', 1.6); P(g, [4, 0, 10, 0, 7, 14], '#7fe6ff', 1.2); P(g, [17, 0, 22, 0, 19, 11], '#ff9ee0', 1.2); }, wallStep: 24, thick: 19 };
/* 10 final castle --------------------------------------------------------------------------------------------------------------- */
T[9] = { wash: ['#ffd8e6', 0.22], out: '#5a4a80', vig: 'rgba(130,90,170,.2)', oc: '#6a4a7a',
  ground: function (g, w, h, r, v) { g.fillStyle = tint('#a67c92', v); g.fillRect(0, 0, w, h); for (var y = 0; y * 32 < h; y++) for (var x = -1; x * 64 < w; x++) { var xo = x * 64 + (y % 2 ? 32 : 0); g.fillStyle = (x * 7 + y * 3) % 3 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.08)'; g.fillRect(xo + 1, y * 32 + 1, 62, 30); }
    g.strokeStyle = 'rgba(20,10,40,.45)'; g.lineWidth = 2; for (y = 0; y * 32 < h; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(w, y * 32); g.stroke(); for (x = -1; x * 64 < w; x++) { var xx = x * 64 + (y % 2 ? 32 : 0); g.beginPath(); g.moveTo(xx, y * 32); g.lineTo(xx, y * 32 + 32); g.stroke(); } }
    var cx = w / 2; R(g, cx - 46, 0, 92, h, 0, '#b3304a', 0); R(g, cx - 40, 0, 80, h, 0, '#c93c58', 0); L(g, cx - 46, 0, cx - 46, h, 4, '#f1c95a'); L(g, cx + 46, 0, cx + 46, h, 4, '#f1c95a');
    for (var i = 0; i < h; i += 40) star(g, cx, i + 20, 5, 'rgba(255,225,130,.75)', 0); },
  props: [
    function (g, x, y, s) { sh(g, x, y + 12, 8 * s); R(g, x - 1.8, y - 2, 3.6, 14 * s, 1, '#6a5a7a', 1.3); R(g, x - 5 * s, y - 6 * s, 10 * s, 6 * s, 2, '#8a7a9a', 1.4); g.globalAlpha = 0.4; E(g, x, y - 11 * s, 11 * s, 11 * s, '#ffb347', 0); g.globalAlpha = 1; P(g, [x, y - 17 * s, x + 4 * s, y - 9 * s, x, y - 6 * s, x - 4 * s, y - 9 * s], '#ffb347', 1.3); P(g, [x, y - 13 * s, x + 2 * s, y - 9 * s, x, y - 8 * s, x - 2 * s, y - 9 * s], '#ffe27a', 0); },
    function (g, x, y, s) { sh(g, x, y + 12, 9 * s); L(g, x - 6 * s, y - 12 * s, x - 6 * s, y + 12 * s, 2.6, '#9a8aa8'); P(g, [x - 6 * s, y - 11 * s, x + 8 * s, y - 11 * s, x + 8 * s, y + 3 * s, x + 1 * s, y + 8 * s, x - 6 * s, y + 3 * s], '#c93c58', 1.6); star(g, x + 1 * s, y - 3 * s, 3.6 * s, '#ffd75e', 1.1); },
    function (g, x, y, s) { sh(g, x, y + 8, 7 * s); R(g, x - 3 * s, y - 2 * s, 6 * s, 10 * s, 1.6, '#fff1dc', 1.4); L(g, x, y - 2 * s, x, y - 4 * s, 1.2, OC); g.globalAlpha = 0.35; E(g, x, y - 7 * s, 8 * s, 8 * s, '#ffd75e', 0); g.globalAlpha = 1; P(g, [x, y - 11 * s, x + 2.6 * s, y - 6 * s, x, y - 4 * s, x - 2.6 * s, y - 6 * s], '#ffb347', 1.1); },
    function (g, x, y, s) { sh(g, x, y + 8, 7 * s); g.beginPath(); g.moveTo(x - 6 * s, y + 8 * s); g.quadraticCurveTo(x - 8 * s, y - 8 * s, x, y - 8 * s); g.quadraticCurveTo(x + 8 * s, y - 8 * s, x + 6 * s, y + 8 * s); g.lineTo(x + 3 * s, y + 5 * s); g.lineTo(x, y + 8 * s); g.lineTo(x - 3 * s, y + 5 * s); g.closePath(); F(g, '#fff', 1.6); E(g, x - 2.4 * s, y - 2 * s, 1 * s, 1.3 * s, '#3a2a40', 0); E(g, x + 2.4 * s, y - 2 * s, 1 * s, 1.3 * s, '#3a2a40', 0); E(g, x - 4 * s, y + 1, 1.8 * s, 1 * s, 'rgba(255,120,150,.6)', 0); E(g, x + 4 * s, y + 1, 1.8 * s, 1 * s, 'rgba(255,120,150,.6)', 0); },
    function (g, x, y, s) { sh(g, x, y + 8, 8 * s); R(g, x - 6 * s, y - 6 * s, 12 * s, 14 * s, 4, '#a8693a', 1.6); L(g, x - 6 * s, y - 1, x + 6 * s, y - 1, 1.6, '#6a3a20'); L(g, x - 6 * s, y + 5 * s, x + 6 * s, y + 5 * s, 1.6, '#6a3a20'); },
    function (g, x, y, s) { E(g, x, y, 6 * s, 3.6 * s, '#a58cff', 1.4); P(g, [x - 5 * s, y - 1, x - 11 * s, y - 6 * s, x - 9 * s, y + 3 * s], '#a58cff', 1.3); P(g, [x + 5 * s, y - 1, x + 11 * s, y - 6 * s, x + 9 * s, y + 3 * s], '#a58cff', 1.3); E(g, x - 1.6 * s, y - 0.4, 0.8 * s, 0.8 * s, '#fff', 0); E(g, x + 1.6 * s, y - 0.4, 0.8 * s, 0.8 * s, '#fff', 0); }],
  wall: function (g, r) { R(g, 0, 8, 26, 12, 1, '#a592c4', 1.6); R(g, 2, 0, 8, 10, 1.4, '#b6a4d4', 1.6); R(g, 16, 0, 8, 10, 1.4, '#b6a4d4', 1.6); L(g, 0, 14, 26, 14, 1, 'rgba(20,10,40,.45)'); }, wallStep: 26, thick: 20 };


/* ---- shared kawaii props (mixed into every chapter): faces, clouds, stars, hearts, rainbow bits, bunny-ear bushes ---- */
function face(g, x, y, s) {                                       // tiny kawaii face: bead eyes, blush, ':3'
  E(g, x - 2.3 * s, y, 0.95 * s, 1.15 * s, '#4a2f3a', 0); E(g, x + 2.3 * s, y, 0.95 * s, 1.15 * s, '#4a2f3a', 0);
  E(g, x - 2.1 * s, y - 0.4 * s, 0.35 * s, 0.35 * s, '#fff', 0); E(g, x + 2.5 * s, y - 0.4 * s, 0.35 * s, 0.35 * s, '#fff', 0);
  E(g, x - 3.9 * s, y + 1.5 * s, 1.5 * s, 0.9 * s, 'rgba(255,120,150,.55)', 0); E(g, x + 3.9 * s, y + 1.5 * s, 1.5 * s, 0.9 * s, 'rgba(255,120,150,.55)', 0);
  g.beginPath(); g.moveTo(x - 1.2 * s, y + 1.6 * s); g.quadraticCurveTo(x - 0.6 * s, y + 2.5 * s, x, y + 1.6 * s); g.quadraticCurveTo(x + 0.6 * s, y + 2.5 * s, x + 1.2 * s, y + 1.6 * s); g.lineWidth = 0.9; g.strokeStyle = '#4a2f3a'; g.lineCap = 'round'; g.stroke();
}
function heart(g, x, y, r, fill, lw) { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.9, y - r * 1.4, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); g.closePath(); F(g, fill, lw); }
function sparkle4(g, x, y, r, c) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = c; g.fill(); }
var SH = [
  function (g, x, y, s) { E(g, x + 2, y + 9 * s, 12 * s, 3 * s, 'rgba(90,60,120,.14)', 0); E(g, x - 7 * s, y + 1 * s, 6 * s, 5.4 * s, '#fff', 1.4); E(g, x + 7 * s, y + 1 * s, 6 * s, 5.4 * s, '#fff', 1.4); E(g, x - 2.5 * s, y - 3 * s, 7 * s, 6.4 * s, '#fff', 1.4); E(g, x + 3 * s, y - 1 * s, 7 * s, 6 * s, '#fff', 1.4); E(g, x, y + 2 * s, 11 * s, 4.4 * s, '#fff', 0); face(g, x, y, s * 0.9); },
  function (g, x, y, s, r) { var c = pick(r, ['#ffe27a', '#ffd1e6', '#c9e8ff', '#d6ffd9']); E(g, x, y + 7 * s, 6 * s, 1.8 * s, 'rgba(90,60,120,.14)', 0); star(g, x, y, 8 * s, c, 1.5); face(g, x, y + 0.5 * s, s * 0.8); },
  function (g, x, y, s, r) { E(g, x, y + 6 * s, 5 * s, 1.6 * s, 'rgba(90,60,120,.14)', 0); heart(g, x, y, 5.4 * s, pick(r, ['#ff9ec4', '#ffb3c6', '#ffc6e0', '#d9b3ff']), 1.5); E(g, x - 2 * s, y - 2 * s, 1.4 * s, 1 * s, 'rgba(255,255,255,.75)', 0); },
  function (g, x, y, s) { var cs = ['#ff9ec4', '#ffd27a', '#b8f0a0', '#9fd8ff', '#c7a8ff']; for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(x, y + 5 * s, (13 - i * 2) * s, Math.PI, 0); g.lineWidth = 2.1 * s; g.strokeStyle = cs[i]; g.stroke(); } E(g, x - 12 * s, y + 6 * s, 4.4 * s, 3.2 * s, '#fff', 1.2); E(g, x + 12 * s, y + 6 * s, 4.4 * s, 3.2 * s, '#fff', 1.2); },
  function (g, x, y, s) { sh(g, x, y + 8, 12 * s); E(g, x - 6 * s, y + 1, 6 * s, 5 * s, '#9fe29a', 1.5); E(g, x + 6 * s, y + 1, 6 * s, 5 * s, '#9fe29a', 1.5); E(g, x, y - 2 * s, 8 * s, 6.6 * s, '#aef0a6', 1.5);
    E(g, x - 4 * s, y - 12 * s, 2.6 * s, 7 * s, '#aef0a6', 1.5, -0.2); E(g, x + 4 * s, y - 12 * s, 2.6 * s, 7 * s, '#aef0a6', 1.5, 0.2); E(g, x - 4 * s, y - 11.5 * s, 1.2 * s, 4.6 * s, '#ffc0d8', 0, -0.2); E(g, x + 4 * s, y - 11.5 * s, 1.2 * s, 4.6 * s, '#ffc0d8', 0, 0.2); face(g, x, y - 1 * s, s * 1.1); },
  function (g, x, y, s, r) { var c = pick(r, ['#ffb3d1', '#fff1a8', '#d9c4ff', '#ffd1b0']); sh(g, x, y + 8, 6 * s); L(g, x, y + 2, x, y + 9 * s, 2, '#7fc66a'); E(g, x - 8 * s, y + 7 * s, 4 * s, 2 * s, '#9fe29a', 1.1, -0.4); for (var i = 0; i < 6; i++) { var a = i * 1.047; E(g, x + Math.cos(a) * 5.4 * s, y - 1 + Math.sin(a) * 5.4 * s, 3.6 * s, 3 * s, c, 1.3, a); } E(g, x, y - 1, 3.6 * s, 3.6 * s, '#ffe27a', 1.3); face(g, x, y - 1.6, s * 0.7); },
  function (g, x, y, s, r) { var c = pick(r, ['#ff9ec4', '#9fd8ff', '#ffd27a', '#b8f0a0']); sh(g, x, y + 5, 8 * s); P(g, [x - 9 * s, y - 3 * s, x - 4 * s, y, x - 9 * s, y + 3 * s], c, 1.3); P(g, [x + 9 * s, y - 3 * s, x + 4 * s, y, x + 9 * s, y + 3 * s], c, 1.3); E(g, x, y, 6 * s, 4 * s, c, 1.5); L(g, x - 2 * s, y - 3 * s, x - 3 * s, y + 3 * s, 1.4, 'rgba(255,255,255,.7)'); L(g, x + 2 * s, y - 3 * s, x + 1 * s, y + 3 * s, 1.4, 'rgba(255,255,255,.7)'); },
  function (g, x, y, s) { sparkle4(g, x, y, 7 * s, '#fffbe0'); sparkle4(g, x + 7 * s, y - 5 * s, 3.4 * s, '#ffe27a'); sparkle4(g, x - 6 * s, y + 5 * s, 2.8 * s, '#ffd1f0'); }
];
function pickProp(r, pr) { return r() < 0.3 ? SH[(r() * SH.length) | 0] : pr[(r() * pr.length) | 0]; }
function wf(t, i, dx, dy, sc) { var f = t.props[i]; t.props[i] = function (g, x, y, s, r) { f(g, x, y, s, r); face(g, x + dx * s, y + dy * s, s * sc); }; }
wf(T[0], 2, 0, -3.6, 0.8); wf(T[0], 4, 0, 0, 1); wf(T[0], 5, 0, -1, 1.1); wf(T[1], 3, 0, 1, 1); wf(T[1], 2, 0, -0.6, 0.9); wf(T[1], 5, 0, 0, 1); wf(T[2], 2, 0, 0, 1); wf(T[3], 1, 0, 0, 0.9); wf(T[4], 4, 0, 3, 1); wf(T[4], 1, 0, 2, 0.7); wf(T[6], 1, -3.6, 0, 0.9);

/* ---- cheap animated touches: drifting particles (parallax 0.5, ~26 sprites) + twinkling sparkles; all sprites pre-rendered ---- */
var FXC = [
  { k: ['petalP', 'petalW', 'fly'], vx: 14, vy: 10, sway: 16, rot: 1 },
  { k: ['bubP', 'heartP', 'starY'], vx: 4, vy: -12, sway: 10, rot: 0 },
  { k: ['flake', 'flake', 'dotW'], vx: -6, vy: 20, sway: 12, rot: 0 },
  { k: ['bubB', 'bubW', 'starY'], vx: 5, vy: -11, sway: 9, rot: 0 },
  { k: ['leafO', 'leafR', 'leafY'], vx: 10, vy: 16, sway: 20, rot: 1 },
  { k: ['glowY', 'glowP', 'starY'], vx: 0, vy: -4, sway: 14, rot: 0 },
  { k: ['starY', 'dotY', 'starW'], vx: 12, vy: -3, sway: 6, rot: 0 },
  { k: ['bubW', 'bubP', 'starW'], vx: 5, vy: -13, sway: 8, rot: 0 },
  { k: ['glowC', 'glowP', 'starW'], vx: 0, vy: -7, sway: 8, rot: 0 },
  { k: ['heartV', 'starY', 'glowP'], vx: 0, vy: -9, sway: 12, rot: 0 }
];
function fxSprite(name) {
  var P_ = ZS.Platform, sc = P_.scale, c = P_.createCanvas(Math.ceil(24 * sc), Math.ceil(24 * sc)), g = c.getContext('2d'), cx = 12, cy = 12; g.scale(sc, sc); OC = '#a0708a';
  function glow(col) { var gr = g.createRadialGradient(cx, cy, 0, cx, cy, 11); gr.addColorStop(0, col); gr.addColorStop(0.35, col.replace(/[\d.]+\)$/, '.35)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(0, 0, 24, 24); }
  switch (name) {
    case 'petalP': E(g, cx, cy, 5.4, 3.2, '#ffc2da', 1, 0.6); break;
    case 'petalW': E(g, cx, cy, 5.4, 3.2, '#fff', 1, -0.5); break;
    case 'fly': E(g, cx - 3.4, cy - 1.4, 3.6, 4.6, '#ffe27a', 1, -0.5); E(g, cx + 3.4, cy - 1.4, 3.6, 4.6, '#ffe27a', 1, 0.5); E(g, cx, cy + 0.6, 1.1, 4, '#7b4b3b', 0); break;
    case 'bubP': E(g, cx, cy, 6.5, 6.5, 'rgba(255,200,230,.35)', 0); g.beginPath(); g.arc(cx, cy, 6.5, 0, 6.3); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); E(g, cx - 2.4, cy - 2.4, 1.8, 1.2, '#fff', 0, -0.7); break;
    case 'bubB': E(g, cx, cy, 6.5, 6.5, 'rgba(180,225,255,.4)', 0); g.beginPath(); g.arc(cx, cy, 6.5, 0, 6.3); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); E(g, cx - 2.4, cy - 2.4, 1.8, 1.2, '#fff', 0, -0.7); break;
    case 'bubW': E(g, cx, cy, 5, 5, 'rgba(255,255,255,.3)', 0); g.beginPath(); g.arc(cx, cy, 5, 0, 6.3); g.lineWidth = 1.3; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); E(g, cx - 1.8, cy - 1.8, 1.4, 1, '#fff', 0, -0.7); break;
    case 'heartP': heart(g, cx, cy, 4.6, '#ffa6c9', 1.2); break;
    case 'heartV': heart(g, cx, cy, 4.6, '#d2b3ff', 1.2); break;
    case 'starY': star(g, cx, cy, 6.4, '#ffe27a', 1.2); break;
    case 'starW': star(g, cx, cy, 5.4, '#fffbe6', 1); break;
    case 'flake': for (var i = 0; i < 3; i++) { var a = i * 1.047; L(g, cx - Math.cos(a) * 5, cy - Math.sin(a) * 5, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 1.8, '#fff'); } E(g, cx, cy, 1.8, 1.8, '#dff1ff', 0); break;
    case 'dotW': E(g, cx, cy, 3, 3, '#fff', 0); break;
    case 'dotY': E(g, cx, cy, 2.4, 2.4, '#fff1a8', 0); break;
    case 'leafO': P(g, [cx, cy - 6, cx + 3.6, cy - 2, cx + 6, cy, cx + 2, cy + 2, cx, cy + 6, cx - 2, cy + 2, cx - 6, cy, cx - 3.6, cy - 2], '#ffab4a', 1.1); break;
    case 'leafR': P(g, [cx, cy - 6, cx + 3.6, cy - 2, cx + 6, cy, cx + 2, cy + 2, cx, cy + 6, cx - 2, cy + 2, cx - 6, cy, cx - 3.6, cy - 2], '#f26a4a', 1.1); break;
    case 'leafY': P(g, [cx, cy - 6, cx + 3.6, cy - 2, cx + 6, cy, cx + 2, cy + 2, cx, cy + 6, cx - 2, cy + 2, cx - 6, cy, cx - 3.6, cy - 2], '#ffd75e', 1.1); break;
    case 'glowY': glow('rgba(255,236,140,.95)'); E(g, cx, cy, 2, 2, '#fff', 0); break;
    case 'glowP': glow('rgba(255,170,220,.95)'); E(g, cx, cy, 2, 2, '#fff', 0); break;
    case 'glowC': glow('rgba(140,240,255,.95)'); E(g, cx, cy, 2, 2, '#fff', 0); break;
  }
  return c;
}
var fxCache = {};
function fxSet(ti) { var s = fxCache[ti + ':' + ZS.Platform.scale]; if (!s) { s = {}; FXC[ti].k.forEach(function (n) { if (!s[n]) s[n] = fxSprite(n); }); fxCache[ti + ':' + ZS.Platform.scale] = s; } return s; }
var sprk = null;
function sparkSprite() { if (sprk && sprk.sc === ZS.Platform.scale) return sprk.c; var P_ = ZS.Platform, sc = P_.scale, c = P_.createCanvas(Math.ceil(20 * sc), Math.ceil(20 * sc)), g = c.getContext('2d'); g.scale(sc, sc); sparkle4(g, 10, 10, 9, '#ffffff'); sparkle4(g, 10, 10, 4.4, '#fff3a8'); sprk = { c: c, sc: sc }; return c; }


var PAPER_TINT = ['#5a9a3a', '#e070a0', '#7ec0e8', '#2aa8c0', '#c85820', '#5a40b0', '#d4a010', '#5a6a88', '#2a98a8', '#c03860'];
function paperBase(g, w, h, r, v, th) {
  if (ZS.Drawn && ZS.Drawn.has('paper')) {
    ZS.Drawn.paper(g, 0, 0, w, h);
    g.save(); g.globalAlpha = 0.7; g.globalCompositeOperation = 'multiply';
    th.ground(g, w, h, r, v); g.restore();
    var ti = T.indexOf(th), tint = PAPER_TINT[ti] || th.oc;
    if (tint) { g.save(); g.globalAlpha = 0.28; g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, w, h); g.restore(); }
  } else th.ground(g, w, h, r, v);
}
function scatterArt(g, w, h, r, nPalm) {
  var D = ZS.Drawn, i, x, y, s, n;
  if (!D || !D.has('palm')) return;
  n = nPalm == null ? 4 : nPalm;
  for (i = 0; i < n; i++) {
    x = 30 + r() * (w - 60); y = 70 + r() * (h - 90); s = 0.65 + r() * 0.75;
    D.contain(g, 'palm', x - 40 * s, y - 108 * s, 80 * s, 108 * s, { align: 'bottom' });
  }
  if (D.has('easel') && r() < 0.55) {
    x = 40 + r() * (w - 80); y = 80 + r() * (h - 100); s = 0.55 + r() * 0.5;
    D.contain(g, 'easel', x - 28 * s, y - 80 * s, 56 * s, 80 * s, { align: 'bottom' });
  }
}
var S = ZS.Scenes = {
  cur: null, level: 0, canvas: null, vig: null, themeIdx: 0, menuCache: {},
  idx: function (L) { return ZS.Levels.themeIdx ? ZS.Levels.themeIdx(L) : ((Math.ceil(Math.max(1, L) / 10) - 1) % 10); },
  /* pre-render the arena for level L (seeded, slight per-level variation) into one offscreen canvas */
  build: function (L) {
    var Wd = ZS.World, P_ = ZS.Platform, ti = S.idx(L), th = T[ti], w = Wd.w, h = Wd.h, sc = P_.scale, r = rng(L * 7919 + ti * 131 + 17);
    var cyc = ZS.Levels.cycle ? ZS.Levels.cycle(L) : 0;
    var v = ((L - 1) % 10 - 4.5) * 2.2 + (cyc ? ((cyc % 7) - 3) * 1.6 : 0), dens = 0.85 + ((L - 1) % 10) * 0.035;                   // per-level tint + prop density; later loops shift tint
    if (S.canvas) { S.canvas.width = 1; S.canvas.height = 1; S.canvas = null; }               // free the previous arena's bitmap right away (it is the biggest allocation)
    var c = P_.createCanvas(Math.ceil(w * sc), Math.ceil(h * sc)), g = c.getContext('2d');
    g.scale(sc, sc); OC = th.oc;
    paperBase(g, w, h, r, v, th); g.fillStyle = th.wash[0]; g.globalAlpha = th.wash[1]; g.fillRect(0, 0, w, h); g.globalAlpha = 1;       // soft pastel wash over the paper
    var n = Math.round(w * h / 5200 * dens * 0.7), pr = th.props, i;
    scatter(g, w, h, r, n, function (g2, x, y, s) { pickProp(r, pr)(g2, x, y, s, r); });
    scatterArt(g, w, h, r, 3 + ((L + ti) % 4));
    border(g, w, h, th.wallStep, th.wall, r);                                                    // arena border (inside the world rect)
    S.tw = []; for (i = 0; i < Math.round(w * h / 14000); i++) S.tw.push([r() * w, r() * h, r() * 6.3, 0.7 + r() * 0.6]);
    S.canvas = c; S.level = L; S.themeIdx = ti; S.cur = th; S.sc = sc; S.size = [w, h, P_.scale];
    S.buildVig(th);
  },
  buildVig: function (th) {
    var P_ = ZS.Platform, W = P_.W, H = P_.H, s2 = P_.scale, vc = P_.createCanvas(Math.ceil(W * s2), Math.ceil(H * s2)), v = vc.getContext('2d');
    v.scale(s2, s2); var gr = v.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, th.vig); v.fillStyle = gr; v.fillRect(0, 0, W, H); S.vig = vc;
  },
  ensure: function (L) { var Wd = ZS.World, P_ = ZS.Platform; if (!S.canvas || S.level !== L || S.size[0] !== Wd.w || S.size[1] !== Wd.h || S.size[2] !== P_.scale) S.build(L); },
  /* draw the visible part of the arena (world transform already applied by the caller) */
  draw: function (g, cx, cy, W, H) {
    var Wd = ZS.World, sc = S.sc, x0 = Math.max(0, cx - 14), y0 = Math.max(0, cy - 14), x1 = Math.min(Wd.w, cx + W + 14), y1 = Math.min(Wd.h, cy + H + 14);
    if (cx < 14 || cy < 14 || cx + W + 14 > Wd.w || cy + H + 14 > Wd.h) { g.fillStyle = S.cur.out; g.fillRect(cx - 14, cy - 14, W + 28, H + 28); }   // only the shake margin at the world edge
    var sx = Math.floor(x0 * sc), sy = Math.floor(y0 * sc), sw = Math.min(S.canvas.width - sx, Math.ceil(x1 * sc) - sx), sh2 = Math.min(S.canvas.height - sy, Math.ceil(y1 * sc) - sy);
    g.imageSmoothingEnabled = false;                                                            // integer device-pixel 1:1 copy = cheapest path (camera is pixel-snapped in main.js)
    g.drawImage(S.canvas, sx, sy, sw, sh2, sx / sc, sy / sc, sw / sc, sh2 / sc);
    g.imageSmoothingEnabled = true;
  },

  /* ---- animated overlay: twinkling sparkles (world positions) + drifting particles; call right after draw() inside the world transform ---- */
  fxStep: function () { var n = ZS.Platform.now(), dt = Math.min(0.05, Math.max(0, (n - (S.lastT || n)) / 1000)); S.lastT = n; S.clock = (S.clock || 0) + dt; return dt; },
  parts: function (ti, W, H) {
    var key = ti + ':' + W + 'x' + H;
    if (S.pk !== key) { var r = rng(ti * 4441 + 3), a = [], i; for (i = 0; i < 26; i++) a.push({ x: r() * (W + 60), y: r() * (H + 60), k: (r() * 3) | 0, ph: r() * 6.3, sp: 0.7 + r() * 0.6, sz: 0.8 + r() * 0.5, rot: r() * 6.3 }); S.plist = a; S.pk = key; }
    return S.plist;
  },
  drawParts: function (g, ti, ox, oy, W, H) {
    var cfg = FXC[ti], set = fxSet(ti), L = S.parts(ti, W, H), t = S.clock, FW = W + 60, FH = H + 60, i, p, sp, px, py;
    for (i = 0; i < L.length; i++) {
      p = L[i]; p.x += (cfg.vx + Math.sin(t * 0.9 + p.ph) * cfg.sway * 0.5) * S.dt * p.sp; p.y += cfg.vy * S.dt * p.sp;
      if (p.x < 0) p.x += FW; else if (p.x >= FW) p.x -= FW; if (p.y < 0) p.y += FH; else if (p.y >= FH) p.y -= FH;
      px = p.x - ox * 0.5; px = px - Math.floor(px / FW) * FW; py = p.y - oy * 0.5; py = py - Math.floor(py / FH) * FH;
      sp = set[cfg.k[p.k]]; var sz = 15 * p.sz;
      g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.6 + p.ph);
      if (cfg.rot) { g.save(); g.translate(ox + px - 30, oy + py - 30); g.rotate(p.rot + t * 0.8 * p.sp); g.drawImage(sp, -sz / 2, -sz / 2, sz, sz); g.restore(); }
      else g.drawImage(sp, ox + px - 30 - sz / 2, oy + py - 30 - sz / 2, sz, sz);
    }
    g.globalAlpha = 1;
  },
  drawFx: function (g, cx, cy, W, H) {
    S.dt = S.fxStep(); var sk = sparkSprite(), tw = S.tw, i, q, k, z;
    for (i = 0; i < tw.length; i++) { q = tw[i]; if (q[0] < cx - 12 || q[0] > cx + W + 12 || q[1] < cy - 12 || q[1] > cy + H + 12) continue; k = Math.sin(S.clock * 2.2 + q[2]); if (k < -0.2) continue; z = (6 + 9 * k) * q[3]; g.globalAlpha = 0.35 + 0.65 * k; g.drawImage(sk, q[0] - z / 2, q[1] - z / 2, z, z); }
    g.globalAlpha = 1; S.drawParts(g, S.themeIdx, cx, cy, W, H);
  },
  menuFx: function (g, L) { var P_ = ZS.Platform; S.dt = S.fxStep(); S.drawParts(g, S.idx(L), 0, 0, P_.W, P_.H); },
  /* menu backdrop for the selected level's chapter (cached per chapter + size) */
  menu: function (g, L) {
    var P_ = ZS.Platform, W = P_.W, H = P_.H, ti = S.idx(L), cyc = ZS.Levels.cycle ? ZS.Levels.cycle(L) : 0, key = ti + ':' + cyc + ':' + W + 'x' + H + ':' + P_.scale, m = S.menuCache[key];
    if (!m) {
      var th = T[ti], c = P_.createCanvas(Math.ceil(W * P_.scale), Math.ceil(H * P_.scale)), q = c.getContext('2d'), r = rng(ti * 977 + 5 + cyc * 131), pr = th.props, saved = OC;
      q.scale(P_.scale, P_.scale); OC = th.oc; paperBase(q, W, H, r, cyc ? ((cyc % 7) - 3) * 1.6 : 0, th); q.fillStyle = th.wash[0]; q.globalAlpha = th.wash[1]; q.fillRect(0, 0, W, H); q.globalAlpha = 1; scatter(q, W, H, r, 18, function (g2, x, y, s) { pickProp(r, pr)(g2, x, y, s, r); }); scatterArt(q, W, H, r, 3); border(q, W, H, th.wallStep, th.wall, r); OC = saved;
      var gr = q.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, th.vig); q.fillStyle = gr; q.fillRect(0, 0, W, H);
      q.fillStyle = 'rgba(255,248,230,.28)'; q.fillRect(0, 0, W, H);
      m = S.menuCache[key] = c;
    }
    g.drawImage(m, 0, 0, W, H);
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
