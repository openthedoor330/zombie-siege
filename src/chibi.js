/* chibi.js — ORIGINAL procedural chibi-cartoon art (hero, guns, zombies). Pure canvas path drawing, no images.
   Everything is drawn once into offscreen sprites by sprites.js; only legs/arms/gun are drawn live for animation. */
(function (root) {
var ZS = root.ZS;
var OUT = '#1d1530', SKIN = '#f6cfa6', SKIN_D = '#e2a77c', HAIR = '#2a2340', CAP = '#25386f', CAP_L = '#3c56a0', BRIM = '#dcedf6', PINK = '#ee8fa6',
    SCARF = '#d8392f', SHIRT = '#d3dae2', VEST = '#3566ad', VEST_D = '#27508c', BELT = '#7b4a2b', PANTS = '#3d4263', BOOT = '#4b3426', GLOVE = '#2b2733',
    PU1 = '#b794f6', PU2 = '#ff9ec4', PU3 = '#f1e4ff', DK = '#7a62b8';
function poly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
function fs(g, fill, lw) { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 1.5; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); } }
function ell(g, x, y, rx, ry, fill, lw) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); fs(g, fill, lw); }
function rrect(g, x, y, w, h, r, fill, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); fs(g, fill, lw);
}
function line(g, x1, y1, x2, y2, w, c) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
function bones(g, x, y, s) {                                   // crossbones-style emblem (no skull) on the cap
  g.lineCap = 'round';
  [[-1, -1, 1, 1], [1, -1, -1, 1]].forEach(function (b) {
    line(g, x + b[0] * 4.6 * s, y + b[1] * 3.8 * s, x + b[2] * 4.6 * s, y + b[3] * 3.8 * s, 4.2 * s, OUT);
  });
  [[-1, -1, 1, 1], [1, -1, -1, 1]].forEach(function (b) {
    line(g, x + b[0] * 4.6 * s, y + b[1] * 3.8 * s, x + b[2] * 4.6 * s, y + b[3] * 3.8 * s, 2.3 * s, '#fff');
    [[b[0], b[1]], [b[2], b[3]]].forEach(function (e) { ell(g, x + e[0] * 5 * s, y + e[1] * 4.2 * s, 1.7 * s, 1.7 * s, '#fff', 0.9); });
  });
}
var C = ZS.Chibi = {};
C.HERO = { w: 72, h: 84, ox: 36, oy: 38 };                   // extra padding for long hair / manes / antlers                   // sprite canvas + origin (collision centre)

/* ---------- HERO: kawaii chibi PANDA (round white head, black ears / eye patches / arms, white belly, blush, tiny smile) ----------
   views: front / back / side_r / side_l. Upper body + head are pre-rendered; legs, arms, paws and the gun are drawn live. */
var PK = '#4a3934', PB = '#3a3338', PBL = '#5b5260', PW = '#fffaf2', PW2 = '#f1e6d8', PP = '#ff9db7';
function pk(g, fill, lw) { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 2.2; g.strokeStyle = PK; g.lineJoin = 'round'; g.stroke(); } }
function pe(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); pk(g, fill, lw); }
function pg(g, x, y, rx, ry, c0, c1, lw, rot) {                        // soft radial-shaded ellipse (glossy plush look)
  var gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.15); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); pk(g, gr, lw);
}
function peye(g, x, y, k) {                                             // BIG shiny eye: dark iris with violet glow, 3 highlights + tiny star
  pe(g, x, y, 3.6 * k, 4.5 * k, '#2a2430', 0);
  var gr = g.createLinearGradient(0, y - 3.6 * k, 0, y + 4 * k); gr.addColorStop(0, '#3a2c4a'); gr.addColorStop(0.6, '#6a52a0'); gr.addColorStop(1, '#a98be0');
  g.beginPath(); g.ellipse(x, y + 0.4 * k, 2.9 * k, 3.8 * k, 0, 0, 6.2832); g.fillStyle = gr; g.fill();
  pe(g, x, y - 0.2 * k, 1.9 * k, 2.6 * k, '#1e1826', 0);
  pe(g, x - 1.2 * k, y - 1.7 * k, 1.5 * k, 1.6 * k, '#fff', 0); pe(g, x + 1.3 * k, y + 1.7 * k, 0.8 * k, 0.8 * k, 'rgba(255,255,255,.9)', 0); pe(g, x + 1.5 * k, y - 0.6 * k, 0.5 * k, 0.5 * k, 'rgba(255,255,255,.85)', 0);
}
function psmile(g, x, y, w) { g.beginPath(); g.arc(x - w * 0.5, y, w * 0.55, 0.15, Math.PI - 0.15); g.moveTo(x + w * 1.05, y); g.arc(x + w * 0.5, y, w * 0.55, 0.15, Math.PI - 0.15); g.lineWidth = 1.5; g.strokeStyle = PK; g.lineCap = 'round'; g.stroke(); }
function pclip(g, x, y, rot, k) {                                       // bamboo hair clip: pink clip bar + green bamboo stalk + two leaves
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
  pe(g, -3.8, -5.6, 5, 2.1, '#8fd18a', 1.3, -0.95); pe(g, 3.6, -6.4, 5.4, 2.2, '#79c982', 1.3, 0.8);
  g.beginPath(); g.moveTo(-1.8, 4.6); g.lineTo(-1.8, -4); g.quadraticCurveTo(0, -5.6, 1.8, -4); g.lineTo(1.8, 4.6); g.closePath(); pk(g, '#b9ec9a', 1.4);
  line(g, -1.8, -0.6, 1.8, -0.6, 1.1, '#6fb36a'); line(g, -1.8, 2, 1.8, 2, 1.1, '#6fb36a'); pe(g, 0, 5, 2.8, 1.8, '#ff9db7', 1.2); pe(g, -0.6, 4.5, 0.8, 0.5, 'rgba(255,255,255,.8)', 0);
  g.restore();
}
function pear(g, x, y, rx, ry, inner) { pg(g, x, y, rx, ry, PBL, PB, 2.2); if (inner) pe(g, x, y + 0.4, rx * 0.5, ry * 0.5, '#ff9db7', 0); }
C.hero = function (g, view) {
  if (view === 'side_l') { g.scale(-1, 1); view = 'side_r'; }
  if (view === 'front') {
    pear(g, -13.6, -17.4, 6.8, 6.5, true); pear(g, 13.6, -17.4, 6.8, 6.5, true);
    pg(g, 0, 15, 12.8, 10, '#ffffff', PW2, 2.4); pe(g, 0, 17.6, 7.4, 5, 'rgba(241,230,216,.8)', 0);                          // belly
    pg(g, 0, 10.5, 14, 4.8, PBL, PB, 2.2);                                                                                  // black shoulder band
    pg(g, 0, -4.8, 18.6, 15.8, '#ffffff', '#f2e8da', 2.6); pe(g, -9.6, -14.2, 6.4, 2.8, 'rgba(255,255,255,.95)', 0, -0.5);    // rounder head + gloss
    pg(g, -7.6, -3.2, 5.6, 7, PBL, PB, 1.8, 0.36); pg(g, 7.6, -3.2, 5.6, 7, PBL, PB, 1.8, -0.36);                           // eye patches
    peye(g, -7, -3.5, 1.3); peye(g, 7, -3.5, 1.3);
    pe(g, -12.4, 4.4, 3.8, 2.4, 'rgba(255,115,150,.62)', 0); pe(g, 12.4, 4.4, 3.8, 2.4, 'rgba(255,115,150,.62)', 0);
    line(g, -13.6, 4, -12.6, 5.2, 0.7, 'rgba(255,255,255,.7)'); line(g, 13.6, 4, 12.6, 5.2, 0.7, 'rgba(255,255,255,.7)');
    pe(g, 0, 2.2, 2.4, 1.7, PB, 1.2); pe(g, -0.7, 1.5, 0.75, 0.45, 'rgba(255,255,255,.75)', 0); psmile(g, 0, 4.3, 2.6);
    pclip(g, 13, -14.5, 0.45, 1);
  } else if (view === 'back') {
    pear(g, -13.6, -17.4, 6.8, 6.5, false); pear(g, 13.6, -17.4, 6.8, 6.5, false);
    pg(g, 0, 15, 12.8, 10, '#ffffff', PW2, 2.4); pg(g, 0, 10.5, 14, 5, PBL, PB, 2.2); pg(g, 0, 22, 4, 3.6, '#ffffff', PW2, 2);   // black back band + round tail
    pg(g, 0, -4.8, 18.6, 15.8, '#ffffff', '#f2e8da', 2.6); pe(g, 8.6, -13.4, 6.2, 2.5, 'rgba(255,255,255,.95)', 0, 0.5);
    pclip(g, 13, -14.5, 0.45, 1);
  } else {                                                                // side_r (facing right)
    pear(g, -8, -18.4, 5.6, 5.4, false); pear(g, 5.4, -19.2, 6.4, 6.1, true);
    pg(g, -10.2, 17.8, 4, 3.7, '#ffffff', PW2, 2);                                                                           // tail
    pg(g, 0, 15, 11, 10, '#ffffff', PW2, 2.4); pe(g, 1.4, 17.6, 6.4, 5, 'rgba(241,230,216,.8)', 0); pg(g, 0.4, 10.5, 11.8, 4.8, PBL, PB, 2.2);
    pg(g, 0.8, -4.8, 16.8, 15.8, '#ffffff', '#f2e8da', 2.6); pe(g, -3.2, -14, 5.8, 2.7, 'rgba(255,255,255,.95)', 0, -0.4);
    pg(g, 6.8, -3, 4.8, 6.4, PBL, PB, 1.8, 0.3); peye(g, 7.1, -3.4, 1.22);
    pe(g, 4, 4.4, 3.2, 2.2, 'rgba(255,115,150,.62)', 0); pe(g, 15.2, 1, 2.5, 1.9, PB, 1.2); pe(g, 14.5, 0.4, 0.75, 0.45, 'rgba(255,255,255,.75)', 0); psmile(g, 11.8, 4.6, 2.3);
    pclip(g, 11.6, -14.6, 0.35, 1);
  }
};
/* dynamic parts */
C.legs = function (g, view, ph, moving, tuck) {
  var s = Math.sin(ph) * moving, a = Math.max(0, s) * 3.2, b = Math.max(0, -s) * 3.2, side = view === 'side_r' || view === 'side_l';
  var lx = side ? s * 4.5 : -5, rx = side ? -s * 4.5 : 5;
  var y0 = 21, ya = tuck ? 3 : 0;
  pe(g, lx + (side ? 1 : 0), y0 + 4.2 - a - ya, 4.6, 4.4 - ya * 0.3, PB, 2.1); pe(g, rx + (side ? 1 : 0), y0 + 4.2 - b - ya, 4.6, 4.4 - ya * 0.3, PB, 2.1);
  if (!side && view === 'front') { pe(g, lx, y0 + 5.4 - a - ya, 2.1, 1.6, PP, 0); pe(g, rx, y0 + 5.4 - b - ya, 2.1, 1.6, PP, 0); }
};
C.glove = function (g, x, y) { pe(g, x, y, 3.9, 3.7, PB, 2); pe(g, x - 0.4, y + 0.9, 1.7, 1.4, PP, 0); };       // black paw with a pink pad
C.arm = function (g, x1, y1, x2, y2) { line(g, x1, y1, x2, y2, 8.2, PK); line(g, x1, y1, x2, y2, 5.2, PB); line(g, x1, y1 - 1, x2, y2 - 1, 1.3, PBL); };

/* ---------- GUNS (pointing +x, chunky purple). origin passed back as ox/oy ---------- */
C.GUN = {
  pistol:  { w: 30, h: 22, ox: 3, oy: 9, tip: 26 },
  shotgun: { w: 50, h: 24, ox: 3, oy: 10, tip: 45 },
  smg:     { w: 42, h: 26, ox: 3, oy: 10, tip: 38 },
  sniper:  { w: 54, h: 28, ox: 3, oy: 15, tip: 50 },
  cannon:  { w: 44, h: 30, ox: 4, oy: 16, tip: 40 },
  boomerang:{ w: 34, h: 26, ox: 4, oy: 13, tip: 28 },
  mine:    { w: 28, h: 26, ox: 5, oy: 13, tip: 20 }
};
function gstar(g, x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = OUT; g.stroke(); }
C.gun = function (g, id) {
  if (id === 'pistol') {
    rrect(g, 0, -5.5, 19, 9, 3, PU1, 1.5); rrect(g, 2, -4.2, 14, 2.4, 1, PU3, 0); rrect(g, 18, -4, 8, 5.5, 1.5, DK, 1.3);
    poly(g, [3, 3.4, 10.5, 3.4, 8.5, 12.5, 1, 12.5]); fs(g, PU2, 1.4); rrect(g, 12, 3.4, 5, 1.6, 0.8, DK, 0);
  } else if (id === 'smg') {
    rrect(g, 0, -6, 25, 10.5, 3, PU1, 1.5); rrect(g, 2, -4.6, 18, 2.6, 1, PU3, 0); rrect(g, 24, -5, 10, 7.5, 2, DK, 1.3); rrect(g, 33, -2.4, 6, 3.6, 1, DK, 1.2);
    rrect(g, 10, -9, 9, 3, 1, DK, 1.1); poly(g, [10, 4, 16.5, 4, 17.5, 14, 11, 14]); fs(g, PU2, 1.4); poly(g, [2, 4, 8.5, 4, 6.5, 13, 0.5, 13]); fs(g, PU2, 1.4);
  } else if (id === 'shotgun') {
    rrect(g, 0, -5.5, 22, 10, 3, PU1, 1.5); rrect(g, 2, -4.2, 16, 2.4, 1, PU3, 0);
    rrect(g, 20, -5, 25, 4.2, 1.5, DK, 1.3); rrect(g, 20, -0.6, 25, 4.2, 1.5, '#3b2c5e', 1.3); rrect(g, 24, 3.8, 13, 5.6, 2, '#9a6a3a', 1.3);
    poly(g, [3, 4.3, 10, 4.3, 8, 13, 1, 13]); fs(g, PU2, 1.4);
  } else if (id === 'cannon') {
    ell(g, 8, 8, 6, 6, '#6b4a5e', 1.4); ell(g, 22, 8, 6, 6, '#6b4a5e', 1.4);
    ell(g, 8, 8, 4, 4, '#c9a35a', 1.2); ell(g, 22, 8, 4, 4, '#c9a35a', 1.2);
    rrect(g, 2, -6, 18, 12, 3, PU1, 1.5); rrect(g, 4, -4.2, 12, 3, 1, PU3, 0);
    rrect(g, 18, -5, 20, 8, 3, DK, 1.4); rrect(g, 34, -3.2, 8, 5, 1.5, '#3b2c5e', 1.2);
    poly(g, [4, 6, 12, 6, 10, 13, 2, 13]); fs(g, PU2, 1.4);
  } else if (id === 'boomerang') {
    g.save(); g.translate(14, 0); g.rotate(-0.4);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = OUT; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 12, 0.35, 2.5); g.stroke();
    g.strokeStyle = '#e8a04a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 12, 0.35, 2.5); g.stroke();
    g.strokeStyle = '#ffe9b8'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0.5, 2.2); g.stroke();
    g.restore();
  } else if (id === 'mine') {
    ell(g, 12, 1, 10, 9, '#5a4a62', 1.6); ell(g, 12, -1, 6, 5, '#7a6578', 0);
    ell(g, 12, -3, 2.4, 2.4, '#ff6b6b', 1.1);
    line(g, 12, -10, 12, -14, 2, OUT); line(g, 3, 1, -1, 1, 2, OUT); line(g, 21, 1, 25, 1, 2, OUT);
  } else {
    rrect(g, 0, -5.5, 28, 10, 3, PU1, 1.5); rrect(g, 2, -4.2, 20, 2.4, 1, PU3, 0); rrect(g, 27, -2.5, 24, 4, 1.5, DK, 1.3);
    rrect(g, 8, -12, 18, 6, 2.5, DK, 1.3); ell(g, 25.5, -9, 2.6, 2.6, '#7fe0ff', 1.1); line(g, 14, -6, 14, -4, 1.5, OUT);
    poly(g, [3, 4.3, 10, 4.3, 8, 13, 1, 13]); fs(g, PU2, 1.4); line(g, 38, 1.5, 34, 10, 1.6, OUT);
  }
  if (id !== 'boomerang' && id !== 'mine') gstar(g, id === 'sniper' ? 20 : id === 'pistol' ? 9.5 : id === 'cannon' ? 16 : 13, 0.4, 2.6);
  ell(g, id === 'pistol' ? 22 : id === 'smg' ? 28 : id === 'shotgun' ? 16 : id === 'cannon' ? 36 : id === 'mine' ? 16 : 40, -3.6, 1.3, 1.3, 'rgba(255,255,255,.8)', 0);
};

/* ---------- MONSTERS: soft kawaii "paper squishy" blobs (round chubby bodies, thick soft-brown outlines, bead eyes, blush, :3).
   Front-facing; shadow baked in; origin = collision centre. ---------- */
C.Z = { normal: { w: 54, h: 66, ox: 27, oy: 38 }, fast: { w: 48, h: 58, ox: 24, oy: 30 }, runner: { w: 58, h: 66, ox: 29, oy: 34 }, tank: { w: 84, h: 78, ox: 42, oy: 38 },
        mid: { w: 92, h: 96, ox: 46, oy: 48 }, boss: { w: 136, h: 140, ox: 68, oy: 70 } };
var KO = '#7b4b3b', KO2 = '#5a3428';                              // soft brown outline / darker detail
function kfs(g, fill, lw) { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 2.4; g.strokeStyle = KO; g.lineJoin = 'round'; g.stroke(); } }
function kell(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); kfs(g, fill, lw); }
function klimb(g, x1, y1, x2, y2, w, fill) { line(g, x1, y1, x2, y2, w + 4.4, KO); line(g, x1, y1, x2, y2, w, fill); }
function kbead(g, x, y, r) {                                      // tiny shiny bead eye
  r *= 1.18; kell(g, x, y, r, r * 1.2, '#3a2420', 0); kell(g, x, y + r * 0.35, r * 0.7, r * 0.6, 'rgba(150,110,200,.45)', 0); kell(g, x - r * 0.35, y - r * 0.45, r * 0.42, r * 0.42, '#fff', 0); kell(g, x + r * 0.38, y + r * 0.5, r * 0.2, r * 0.2, 'rgba(255,255,255,.85)', 0);
}
function kx(g, x, y, r) { line(g, x - r, y - r, x + r, y + r, 2, KO2); line(g, x + r, y - r, x - r, y + r, 2, KO2); }     // stitched "x" eye (the zombie bit)
function kblush(g, x, y, rx, ry) { kell(g, x, y, rx, ry, 'rgba(255,110,140,.55)', 0); }
function kmouth(g, x, y, w) {                                      // :3
  g.beginPath(); g.arc(x - w * 0.5, y, w * 0.55, 0.1, Math.PI - 0.1); g.moveTo(x + w * 0.5 + w * 0.55, y); g.arc(x + w * 0.5, y, w * 0.55, 0.1, Math.PI - 0.1);
  g.lineWidth = 1.6; g.strokeStyle = KO2; g.lineCap = 'round'; g.stroke();
}
function kpatch(g, x, y, s, rot, fill) {                           // stitched cloth patch
  g.save(); g.translate(x, y); g.rotate(rot || 0);
  rrect(g, -s / 2, -s / 2, s, s, s * 0.22, fill || '#f4dfbd', 1.8);
  g.setLineDash([2, 2]); g.lineWidth = 1.1; g.strokeStyle = KO2; g.strokeRect(-s / 2 + 2, -s / 2 + 2, s - 4, s - 4); g.setLineDash([]);
  line(g, -s * 0.2, -s * 0.2, s * 0.2, s * 0.2, 1.3, KO2); line(g, s * 0.2, -s * 0.2, -s * 0.2, s * 0.2, 1.3, KO2); g.restore();
}
function kshine(g, x, y, rx, ry, rot) { kell(g, x, y, rx, ry, 'rgba(255,255,255,.5)', 0, rot); }
function kstar(g, x, y, r, fill) {
  g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); kfs(g, fill, 1.6);
}
function kleaf(g, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); kell(g, s * 0.55, 0, s, s * 0.5, '#8fd18a', 1.8, 0); line(g, 0, 0, s * 1.2, 0, 1, '#5aa35a'); g.restore(); }
C.zombie = function (g, type) {
  if (type === 'normal') {                                          // pink zombie bunny: floppy ear, stitched patch, one x eye
    kell(g, 0, 22, 17, 4.4, 'rgba(90,50,40,.22)', 0);
    kell(g, -8, 20, 5.6, 3.8, '#f59ab3', 2.2); kell(g, 8, 20, 5.6, 3.8, '#f59ab3', 2.2);
    klimb(g, -14, 6, -22, 14, 6.6, '#ffc2d1'); klimb(g, 14, 5, 23, 11, 6.6, '#ffc2d1');
    kell(g, -9, -21, 5.6, 13, '#ffc2d1', 2.4, -0.1); kell(g, -9, -20, 2.6, 8.4, '#ff9db7', 0, -0.1);
    kell(g, 15, -13, 5.4, 12, '#ffc2d1', 2.4, -1.05); kell(g, 14.2, -12.5, 2.4, 8, '#ff9db7', 0, -1.05);
    kell(g, 0, 3, 19.5, 19, '#ffc2d1', 2.8); kell(g, 0, 12, 11, 6.4, '#ffe6ec', 0); kshine(g, -9, -8, 5, 3, -0.6);
    kpatch(g, 10, 7, 9, 0.35, '#f4dfbd');
    kbead(g, -6.5, -2, 2.4); kx(g, 6.8, -2.2, 2.3); kblush(g, -12, 4, 3.6, 2.2); kblush(g, 12.5, 4, 3.6, 2.2);
    kell(g, 0, 1.2, 1.6, 1.2, '#f2799a', 0); kmouth(g, 0, 3.4, 2.2);
  } else if (type === 'fast') {                                      // butter-yellow zombie chick: tuft, little wings, beak, speed marks
    kell(g, 0, 21, 14, 3.8, 'rgba(90,50,40,.22)', 0);
    kell(g, -5, 19, 4.4, 3, '#ffb347', 2); kell(g, 5, 19, 4.4, 3, '#ffb347', 2);
    line(g, -19, -2, -22, 6, 2, 'rgba(120,80,60,.35)'); line(g, 19, -2, 22, 6, 2, 'rgba(120,80,60,.35)'); line(g, -21, 8, -24, 14, 2, 'rgba(120,80,60,.3)');
    kell(g, -16, 4, 6.4, 4.2, '#ffe28a', 2.2, 0.7); kell(g, 16, 4, 6.4, 4.2, '#ffe28a', 2.2, -0.7);
    kell(g, -3, -17, 2.6, 6, '#ffe28a', 2, -0.4); kell(g, 3, -18, 2.6, 6.4, '#ffe28a', 2, 0.35); kell(g, 0, -17, 2.4, 6.8, '#ffe28a', 2, 0);
    kell(g, 0, 2, 16.5, 16, '#ffe28a', 2.7); kell(g, 0, 8, 9, 5.6, '#fff3c4', 0); kshine(g, -8, -7, 4.2, 2.6, -0.6);
    g.beginPath(); g.moveTo(-3, 2); g.lineTo(3, 2); g.lineTo(0, 6.4); g.closePath(); kfs(g, '#ffa94d', 1.6);
    kbead(g, -6, -3, 2.2); kx(g, 6.2, -3, 2.1); kblush(g, -11, 3, 3.2, 2); kblush(g, 11.5, 3, 3.2, 2);
    kpatch(g, 8, -11, 6.5, 0.5, '#fff0d4');
  } else if (type === 'runner') {                                    // lilac zombie cat: pointy ears, narrow determined eyes, fang, curly tail
    kell(g, 0, 24, 14, 4, 'rgba(90,50,40,.22)', 0);
    g.beginPath(); g.moveTo(10, 14); g.bezierCurveTo(26, 14, 28, -2, 21, -6); g.lineWidth = 8; g.strokeStyle = KO; g.lineCap = 'round'; g.stroke(); g.lineWidth = 3.6; g.strokeStyle = '#cdb9f5'; g.stroke();
    kell(g, -6.5, 22, 5, 3.4, '#b79ae6', 2); kell(g, 6.5, 22, 5, 3.4, '#b79ae6', 2);
    klimb(g, -11, 5, -21, 15, 5.4, '#cdb9f5'); klimb(g, 11, 5, 21, 15, 5.4, '#cdb9f5');
    [[-22, 18], [-19.5, 20.5], [20, 20.5], [22.5, 18]].forEach(function (c) { kell(g, c[0], c[1], 1.5, 2, '#fff', 1.1); });
    g.beginPath(); g.moveTo(-15, -10); g.lineTo(-17, -26); g.lineTo(-4, -16); g.closePath(); kfs(g, '#cdb9f5', 2.4); g.beginPath(); g.moveTo(-13.5, -14); g.lineTo(-14.8, -22); g.lineTo(-8, -16.5); g.closePath(); kfs(g, '#ff9db7', 0);
    g.beginPath(); g.moveTo(15, -10); g.lineTo(17, -26); g.lineTo(4, -16); g.closePath(); kfs(g, '#cdb9f5', 2.4); g.beginPath(); g.moveTo(13.5, -14); g.lineTo(14.8, -22); g.lineTo(8, -16.5); g.closePath(); kfs(g, '#ff9db7', 0);
    kell(g, 0, 4, 15.5, 19, '#cdb9f5', 2.7); kell(g, 0, 12, 8.4, 7, '#efe6ff', 0); kshine(g, -8, -8, 4.2, 2.6, -0.6);
    kbead(g, -5.8, -3, 2.1); kbead(g, 5.8, -3, 2.1); line(g, -9.5, -8, -2.6, -5.6, 2, KO2); line(g, 9.5, -8, 2.6, -5.6, 2, KO2);
    kblush(g, -10.5, 3, 3.2, 2); kblush(g, 10.5, 3, 3.2, 2); kell(g, 0, 1.2, 1.5, 1.1, '#f2799a', 0); kmouth(g, 0, 3.2, 2.1);
    g.beginPath(); g.moveTo(-3.4, 5.4); g.lineTo(-1.4, 5.4); g.lineTo(-2.4, 8); g.closePath(); kfs(g, '#fff', 1);
    line(g, -14, 2, -22, 0, 1.1, KO2); line(g, -14, 4.5, -22, 6, 1.1, KO2); line(g, 14, 2, 22, 0, 1.1, KO2); line(g, 14, 4.5, 22, 6, 1.1, KO2);
    kpatch(g, 0, -12.6, 5.2, 0.2, '#f4dfbd');
  } else if (type === 'tank') {                                      // capybara: wide tan blob, orange + leaf on head, boba cup, sleepy eyes
    kell(g, 0, 31, 28, 5.4, 'rgba(90,50,40,.24)', 0);
    kell(g, -17, 28, 8, 4.6, '#c18f5c', 2.4); kell(g, -5, 29.5, 7, 4.2, '#c18f5c', 2.4); kell(g, 5, 29.5, 7, 4.2, '#c18f5c', 2.4); kell(g, 17, 28, 8, 4.6, '#c18f5c', 2.4);
    kell(g, -22, -10, 7, 7, '#d6a574', 2.6); kell(g, 22, -10, 7, 7, '#d6a574', 2.6); kell(g, -22, -10, 3.4, 3.4, '#f3b9a2', 0); kell(g, 22, -10, 3.4, 3.4, '#f3b9a2', 0);
    kell(g, 0, 8, 31, 25, '#e0b684', 3); kell(g, 0, 17, 20, 11, '#f4dcb5', 0); kshine(g, -14, -3, 8, 3.6, -0.5);
    kell(g, 0, -4, 24, 17, '#e0b684', 3); kell(g, 0, -1, 21, 13, '#e0b684', 0);
    kell(g, 0, 3, 13, 8.4, '#f4dcb5', 2); rrect(g, -5.2, -1.6, 10.4, 6, 3, '#8a5a48', 1.6); kell(g, -2, 1, 1.1, 1.3, '#4a2c22', 0); kell(g, 2, 1, 1.1, 1.3, '#4a2c22', 0);
    kbead(g, -12, -8, 2.3); kbead(g, 12, -8, 2.3); line(g, -15, -12, -9, -11, 1.8, KO2); line(g, 15, -12, 9, -11, 1.8, KO2);
    kblush(g, -17, -1, 4.2, 2.6); kblush(g, 17, -1, 4.2, 2.6); kmouth(g, 0, 7.4, 3);
    kell(g, -2, -21, 9, 8.4, '#ffa23a', 2.6); kshine(g, -5, -24, 3, 2, -0.6); kleaf(g, -1.5, -29, 7, -0.6); kell(g, -2, -29.4, 1.3, 1.3, '#7a9a3a', 0);
    kpatch(g, 14, 17, 9, -0.3, '#f9e6c9');
    rrect(g, 26, 8, 12, 17, 3.4, '#fff1dc', 2.2); rrect(g, 25, 6.5, 14, 4, 2, '#f3a6bd', 1.8); line(g, 32, 6, 35, -4, 2, KO); line(g, 32, 6, 35, -4, 1.1, '#ff8fb0');
    [[29.5, 21], [33, 21], [31.5, 17.6], [35, 17.6]].forEach(function (p) { kell(g, p[0], p[1], 1.6, 1.6, '#5a3428', 0); });
  } else if (type === 'mid') {                                       // peach zombie bear king-lite: gold crown, angry brows, fangs, heart patch
    kell(g, 0, 38, 30, 5.6, 'rgba(90,50,40,.24)', 0);
    kell(g, -13, 35, 9, 5, '#f2a977', 2.6); kell(g, 13, 35, 9, 5, '#f2a977', 2.6);
    klimb(g, -23, 8, -35, 24, 10, '#ffc89a'); klimb(g, 23, 8, 35, 24, 10, '#ffc89a');
    kell(g, -36, 26, 6.4, 6, '#ffc89a', 2.6); kell(g, 36, 26, 6.4, 6, '#ffc89a', 2.6); [-39, -36, -33].forEach(function (x) { kell(g, x, 31, 1.6, 2, '#fff', 1.1); }); [33, 36, 39].forEach(function (x) { kell(g, x, 31, 1.6, 2, '#fff', 1.1); });
    kell(g, -19, -22, 9, 9, '#ffc89a', 2.8); kell(g, 19, -22, 9, 9, '#ffc89a', 2.8); kell(g, -19, -22, 4.6, 4.6, '#ff9db7', 0); kell(g, 19, -22, 4.6, 4.6, '#ff9db7', 0);
    kell(g, 0, 8, 29, 30, '#ffc89a', 3.2); kell(g, 0, 20, 18, 12, '#ffe4cb', 0);
    kell(g, 0, -8, 26, 22, '#ffc89a', 3.2); kell(g, 0, -4, 23, 18, '#ffc89a', 0); kshine(g, -13, -14, 7, 3.6, -0.6);
    kell(g, 0, 0, 10, 7, '#ffe4cb', 1.8); kell(g, 0, -1.4, 2.4, 1.8, '#8a4a3a', 0);
    kbead(g, -11, -9, 2.6); kbead(g, 11, -9, 2.6); line(g, -17, -16, -6, -12, 3.2, KO2); line(g, 17, -16, 6, -12, 3.2, KO2);
    kblush(g, -17, -1, 4.6, 2.8); kblush(g, 17, -1, 4.6, 2.8); kmouth(g, 0, 4, 3.2);
    g.beginPath(); g.moveTo(-6, 5.6); g.lineTo(-3.4, 5.6); g.lineTo(-4.7, 9.4); g.closePath(); kfs(g, '#fff', 1.2); g.beginPath(); g.moveTo(6, 5.6); g.lineTo(3.4, 5.6); g.lineTo(4.7, 9.4); g.closePath(); kfs(g, '#fff', 1.2);
    g.save(); g.translate(0, 22); g.rotate(-0.15); (function () { var k = 1.15; g.beginPath(); g.moveTo(0, 8 * k); g.bezierCurveTo(-11 * k, 0, -9 * k, -9 * k, -4 * k, -7 * k); g.bezierCurveTo(-1.5 * k, -6 * k, 0, -4 * k, 0, -3 * k); g.bezierCurveTo(0, -4 * k, 1.5 * k, -6 * k, 4 * k, -7 * k); g.bezierCurveTo(9 * k, -9 * k, 11 * k, 0, 0, 8 * k); g.closePath(); kfs(g, '#ff8fa8', 2); })(); g.restore();
    kpatch(g, 14, 12, 8, 0.4, '#f4dfbd');
    g.beginPath(); g.moveTo(-14, -26); g.lineTo(-13, -37); g.lineTo(-6, -30); g.lineTo(0, -40); g.lineTo(6, -30); g.lineTo(13, -37); g.lineTo(14, -26); g.closePath(); kfs(g, '#ffd75e', 2.4); kell(g, 0, -31, 2.2, 2.2, '#ff7a9a', 1.2);
  } else {                                                           // big boss: strawberry-rose demon bun — cream horns, lilac wings, crown, fanged grin, x stitches
    kell(g, 0, 60, 46, 8, 'rgba(90,50,40,.26)', 0);
    g.save(); kell(g, -44, -4, 18, 27, '#d9b8f0', 3.2, 0.5); kell(g, 44, -4, 18, 27, '#d9b8f0', 3.2, -0.5); kell(g, -44, -4, 9, 16, '#efdcfb', 0, 0.5); kell(g, 44, -4, 9, 16, '#efdcfb', 0, -0.5); g.restore();
    g.beginPath(); g.moveTo(26, 40); g.bezierCurveTo(60, 44, 60, 10, 50, 6); g.lineWidth = 11; g.strokeStyle = KO; g.lineCap = 'round'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ff8fa3'; g.stroke();
    g.beginPath(); g.moveTo(46, 0); g.lineTo(60, 6); g.lineTo(50, 14); g.closePath(); kfs(g, '#ffd75e', 2.2);
    kell(g, -20, 55, 14, 6.4, '#f06a86', 3); kell(g, 20, 55, 14, 6.4, '#f06a86', 3);
    klimb(g, -36, 14, -52, 36, 14, '#ff8fa3'); klimb(g, 36, 14, 52, 36, 14, '#ff8fa3');
    kell(g, -54, 40, 9, 8, '#ff8fa3', 3); kell(g, 54, 40, 9, 8, '#ff8fa3', 3); [-58, -54, -50].forEach(function (x) { kell(g, x, 47, 2.2, 2.8, '#fff', 1.2); }); [50, 54, 58].forEach(function (x) { kell(g, x, 47, 2.2, 2.8, '#fff', 1.2); });
    kell(g, 0, 18, 44, 40, '#ff8fa3', 3.6); kell(g, 0, 32, 27, 18, '#ffd4dc', 0); kshine(g, -22, 2, 11, 5, -0.6);
    kpatch(g, 26, 26, 13, 0.4, '#f4dfbd'); kpatch(g, -28, 12, 9, -0.4, '#f9e6c9');
    g.beginPath(); g.moveTo(-30, -26); g.bezierCurveTo(-52, -32, -50, -58, -40, -62); g.bezierCurveTo(-42, -46, -34, -40, -22, -38); g.closePath(); kfs(g, '#fff2dc', 3);
    g.beginPath(); g.moveTo(30, -26); g.bezierCurveTo(52, -32, 50, -58, 40, -62); g.bezierCurveTo(42, -46, 34, -40, 22, -38); g.closePath(); kfs(g, '#fff2dc', 3);
    kell(g, -40, -58, 2.6, 3, '#ff9db7', 0); kell(g, 40, -58, 2.6, 3, '#ff9db7', 0);
    kell(g, 0, -12, 40, 33, '#ff8fa3', 3.6); kell(g, 0, -7, 36, 27, '#ff8fa3', 0); kshine(g, -20, -26, 10, 4.6, -0.6);
    kbead(g, -15, -14, 3.7); kbead(g, 15, -14, 3.7); line(g, -25, -26, -8, -19, 4.6, KO2); line(g, 25, -26, 8, -19, 4.6, KO2);
    kblush(g, -26, -2, 6.4, 3.8); kblush(g, 26, -2, 6.4, 3.8); kell(g, 0, -6, 3, 2.2, '#c2456a', 0);
    g.beginPath(); g.ellipse(0, 3, 13, 8.4, 0, 0, Math.PI); g.closePath(); kfs(g, '#8a2e48', 2.4); g.save(); g.beginPath(); g.ellipse(0, 3, 13, 8.4, 0, 0, Math.PI); g.clip(); kell(g, 0, 11, 8, 4.6, '#ff9db7', 0); g.restore();
    g.beginPath(); g.moveTo(-9, 3.2); g.lineTo(-4, 3.2); g.lineTo(-6.5, 9.6); g.closePath(); kfs(g, '#fff', 1.4); g.beginPath(); g.moveTo(9, 3.2); g.lineTo(4, 3.2); g.lineTo(6.5, 9.6); g.closePath(); kfs(g, '#fff', 1.4);
    g.beginPath(); g.moveTo(-22, -42); g.lineTo(-20, -58); g.lineTo(-10, -48); g.lineTo(0, -62); g.lineTo(10, -48); g.lineTo(20, -58); g.lineTo(22, -42); g.closePath(); kfs(g, '#ffd75e', 3);
    kell(g, 0, -50, 3.2, 3.2, '#ff5f86', 1.4); kell(g, -13, -47, 2, 2, '#7fe0ff', 1.1); kell(g, 13, -47, 2, 2, '#7fe0ff', 1.1); kstar(g, 0, -56, 3, '#fff3b0');
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
