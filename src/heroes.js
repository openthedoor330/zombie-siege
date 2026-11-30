/* heroes.js — playable hero roster (cosmetic only). Pre-rendered by sprites.js like the panda.
   7 free heroes; draw each in the same chibi pipeline (front / back / side_r; side_l is a flip). */
(function (root) {
var ZS = root.ZS, C = ZS.Chibi;
var pandaHero = C.hero, pandaLegs = C.legs, pandaArm = C.arm, pandaGlove = C.glove;
var OUT = '#4a3934', SKIN = '#f6cfa6', SKIN_L = '#fbe4c6', SKIN_D = '#e2a77c',
    HAIR = '#6b3d28', HAIR_L = '#8d5a3a', HAIR_D = '#4a2a18',
    CREAM = '#fff4dc', CREAM_D = '#ead5b0', WHITE = '#fffaf4', WHITE_D = '#efe2d0',
    PINK = '#ff9db7', BROWN = '#7a4a2a', BROWN_D = '#5a331c', BOOT = '#5c3a24',
    FLAME_Y = '#ffe066', FLAME_O = '#ff8a2a', FLAME_R = '#ef4a2a',
    SUN_Y = '#ffd24a', SUN_O = '#ff9a2a', SCARF = '#e03a32', SCARF_D = '#b02824';

C.ROSTER = [
  { id: 'mic',      name: '话筒少年', blurb: '拿着麦克风的蓝毛衣小哥哥', drawn: 'hero_mic', face: 'front' },
  { id: 'purple',   name: '紫兔兔',   blurb: '长耳朵粉爪的紫兔子', drawn: 'hero_bunny', face: 'front' },
  { id: 'sideboy',  name: '黄衫少年', blurb: '侧影黄T恤和红鞋子', drawn: 'hero_sideboy', face: 'left' },
  { id: 'pony',     name: '紫裙马尾', blurb: '粉蝴蝶结和超长马尾的小妹妹', drawn: 'hero_girl', face: 'front' },
  { id: 'panda',    name: '团子熊猫', blurb: '圆耳朵小熊猫,软软的黑白色' },
  { id: 'princess', name: '长发小公主', blurb: '超长马尾和白色大蝴蝶结' },
  { id: 'boy',      name: '棕发小勇士', blurb: '乱翘头发,奶油衬衫和棕色束腰' },
  { id: 'bunny',    name: '白兔兔',   blurb: '粉耳朵小白兔,肚皮上别着小鱼' },
  { id: 'deer',     name: '小鹿公主', blurb: '软软鹿角和波浪长发,奶油斗篷裙' },
  { id: 'flame',    name: '火焰少年', blurb: '橙黄刺发,火焰T恤和红围巾' },
  { id: 'sun',      name: '小太阳',   blurb: '花瓣绒毛小太阳,围着红围巾' }
];
C.isDrawn = function (id) { var h = C.heroOf(id); return !!(h && h.drawn); };

C.heroOf = function (id) {
  var i, r = C.ROSTER;
  for (i = 0; i < r.length; i++) if (r[i].id === id) return r[i];
  return r[0];
};
C.selected = function () { return C.heroOf(ZS.Storage && ZS.Storage.data && ZS.Storage.data.hero).id; };

function poly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
function fs(g, fill, lw) { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw == null ? 1.8 : lw; g.strokeStyle = OUT; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } }
function ell(g, x, y, rx, ry, fill, lw, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); fs(g, fill, lw); }
function rrect(g, x, y, w, h, r, fill, lw) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); fs(g, fill, lw);
}
function line(g, x1, y1, x2, y2, w, c) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.strokeStyle = c || OUT; g.lineCap = 'round'; g.stroke(); }
function pg(g, x, y, rx, ry, c0, c1, lw, rot) {
  var gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.15);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); fs(g, gr, lw);
}
function blush(g, x, y) { ell(g, x, y, 3.6, 2.2, 'rgba(255,115,150,.55)', 0); }
function smile(g, x, y, w) {
  g.beginPath(); g.arc(x, y, w, 0.15, Math.PI - 0.15); g.lineWidth = 1.45; g.strokeStyle = OUT; g.lineCap = 'round'; g.stroke();
}
function eye(g, x, y, k) {
  ell(g, x, y, 3.2 * k, 4.1 * k, '#2a2430', 0);
  var gr = g.createLinearGradient(0, y - 3 * k, 0, y + 3.6 * k);
  gr.addColorStop(0, '#3a2c4a'); gr.addColorStop(0.55, '#6a52a0'); gr.addColorStop(1, '#a98be0');
  g.beginPath(); g.ellipse(x, y + 0.3 * k, 2.5 * k, 3.3 * k, 0, 0, 6.2832); g.fillStyle = gr; g.fill();
  ell(g, x, y - 0.15 * k, 1.6 * k, 2.2 * k, '#1e1826', 0);
  ell(g, x - 1.05 * k, y - 1.5 * k, 1.3 * k, 1.4 * k, '#fff', 0);
  ell(g, x + 1.1 * k, y + 1.4 * k, 0.65 * k, 0.65 * k, 'rgba(255,255,255,.9)', 0);
}
function face(g, y, side) {
  if (side) {
    pg(g, 1.2, y, 13.8, 14.6, SKIN_L, SKIN, 2.3);
    ell(g, -1.5, y - 8.6, 5.2, 2.3, 'rgba(255,255,255,.7)', 0, -0.4);
    eye(g, 6.4, y - 1.2, 1.05);
    blush(g, 4.2, y + 5.6);
    ell(g, 13.4, y + 1.4, 2.1, 1.6, SKIN_D, 1.2);
    ell(g, 12.8, y + 0.9, 0.6, 0.4, 'rgba(255,255,255,.7)', 0);
    smile(g, 8.6, y + 5.8, 2.6);
  } else {
    pg(g, 0, y, 15.6, 14.8, SKIN_L, SKIN, 2.4);
    ell(g, -7.4, y - 8.2, 5.6, 2.4, 'rgba(255,255,255,.75)', 0, -0.45);
    eye(g, -6.2, y - 1.4, 1.08); eye(g, 6.2, y - 1.4, 1.08);
    blush(g, -11.2, y + 5.4); blush(g, 11.2, y + 5.4);
    ell(g, 0, y + 2.4, 2.1, 1.5, SKIN_D, 1.15);
    ell(g, -0.5, y + 1.8, 0.6, 0.4, 'rgba(255,255,255,.7)', 0);
    smile(g, 0, y + 6.2, 3.1);
  }
}
function bow(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
  ell(g, -6.2, -0.4, 6.2, 4.2, WHITE, 1.5, -0.25);
  ell(g, 6.2, -0.4, 6.2, 4.2, WHITE, 1.5, 0.25);
  ell(g, -6.2, -1.2, 3.2, 1.5, 'rgba(255,255,255,.85)', 0, -0.25);
  ell(g, 6.2, -1.2, 3.2, 1.5, 'rgba(255,255,255,.85)', 0, 0.25);
  poly(g, [-2, 3, -5.5, 11, -1.5, 8.5]); fs(g, WHITE_D, 1.3);
  poly(g, [2, 3, 5.5, 11, 1.5, 8.5]); fs(g, WHITE_D, 1.3);
  ell(g, 0, 0.4, 3.1, 2.6, WHITE, 1.5);
  g.restore();
}
function pouch(g, x, y) {
  rrect(g, x - 4.2, y - 2.4, 8.4, 6.4, 2, BROWN, 1.5);
  ell(g, x, y - 2.2, 4.2, 1.6, BROWN_D, 1.3);
  ell(g, x, y + 0.4, 1.3, 1.3, '#e8c56a', 1);
}
function flameMark(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  poly(g, [0, -6.2, 3.4, -1.2, 2.2, 0.6, 4.2, 3.6, 0, 6.2, -4.2, 3.6, -2.2, 0.6, -3.4, -1.2]); fs(g, FLAME_O, 1.3);
  poly(g, [0, -2.2, 1.6, 1.4, 0, 4.2, -1.6, 1.4]); fs(g, FLAME_Y, 0);
  g.restore();
}
function fishBadge(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  ell(g, 0, 0, 6.4, 3.6, '#5ec8e8', 1.5);
  poly(g, [5.6, 0, 10.2, -3.4, 8.4, 0, 10.2, 3.4]); fs(g, '#ff9a5a', 1.3);
  ell(g, -2.4, -0.4, 1.3, 1.3, '#fff', 0); ell(g, -2.2, -0.4, 0.7, 0.7, '#2a2430', 0);
  ell(g, 1.2, -2.6, 2.2, 1.2, '#5ec8e8', 1.2, -0.3);
  g.restore();
}
function scarfKnot(g, x, y) {
  ell(g, x, y, 4.6, 2.6, SCARF, 1.6);
  poly(g, [x - 2, y + 1, x - 6, y + 11, x - 1, y + 7]); fs(g, SCARF, 1.4);
  poly(g, [x + 2, y + 1, x + 7, y + 12, x + 1.5, y + 7]); fs(g, SCARF_D, 1.4);
}
function antler(g, x, y, dir) {
  g.save(); g.translate(x, y); g.scale(dir, 1);
  ell(g, 0.4, -1.6, 2.6, 5.4, CREAM, 1.8, 0.15);
  ell(g, 4.0, -4.2, 2.2, 3.8, CREAM, 1.7, 0.7);
  ell(g, 0.2, -3.4, 1.2, 1.6, 'rgba(255,255,255,.55)', 0, 0.15);
  g.restore();
}

/* ---------- bodies (upper body + head; legs/arms drawn live) ---------- */
function drawPrincess(g, v) {
  if (v === 'front') {
    /* long ponytail behind */
    g.beginPath(); g.moveTo(8, -8); g.quadraticCurveTo(26, -6, 22, 10); g.quadraticCurveTo(20, 28, 14, 32); g.quadraticCurveTo(8, 22, 10, 8); g.quadraticCurveTo(14, -4, 6, -10); g.closePath(); fs(g, HAIR, 2.1);
    ell(g, 18, 16, 4.2, 9, HAIR_L, 0, 0.5);
    ell(g, 0, 16, 12.4, 10.6, WHITE, 2.2); ell(g, 0, 17.6, 7, 5.2, WHITE_D, 0);          /* dress */
    rrect(g, -11, 8, 22, 6, 3, WHITE, 2);
    face(g, -4, false);
    /* hair bangs + crown of hair */
    g.beginPath(); g.moveTo(-15, -8); g.quadraticCurveTo(-16, -20, -4, -21); g.quadraticCurveTo(0, -23, 4, -21); g.quadraticCurveTo(16, -20, 15, -8); g.quadraticCurveTo(8, -14, 0, -13); g.quadraticCurveTo(-8, -14, -15, -8); g.closePath(); fs(g, HAIR, 2.1);
    ell(g, -8, -14, 4.2, 2.4, HAIR_L, 0, -0.4); ell(g, 7, -14.4, 3.8, 2.2, HAIR_L, 0, 0.3);
    bow(g, 0, -22, 0.92, 0);
  } else if (v === 'back') {
    ell(g, 0, 16, 12.4, 10.6, WHITE, 2.2);
    rrect(g, -11, 8, 22, 6, 3, WHITE, 2);
    pg(g, 0, -4, 15.6, 14.8, SKIN_L, SKIN, 2.3);
    /* ponytail down the back — the signature silhouette */
    g.beginPath(); g.moveTo(-6, -12); g.quadraticCurveTo(-4, -22, 0, -22); g.quadraticCurveTo(4, -22, 6, -12); g.quadraticCurveTo(16, 4, 10, 28); g.quadraticCurveTo(0, 36, -4, 26); g.quadraticCurveTo(-14, 6, -6, -12); g.closePath(); fs(g, HAIR, 2.2);
    ell(g, 2, 18, 5, 11, HAIR_L, 0, 0.15);
    g.beginPath(); g.moveTo(-15, -6); g.quadraticCurveTo(-14, -20, 0, -21); g.quadraticCurveTo(14, -20, 15, -6); g.closePath(); fs(g, HAIR, 2.1);
    bow(g, 0, -22, 0.92, 0);
  } else {
    /* side: pony streams back (left) */
    g.beginPath(); g.moveTo(-2, -10); g.quadraticCurveTo(-22, -8, -24, 8); g.quadraticCurveTo(-26, 26, -18, 32); g.quadraticCurveTo(-12, 18, -14, 6); g.quadraticCurveTo(-10, -8, 2, -12); g.closePath(); fs(g, HAIR, 2.1);
    ell(g, -20, 14, 4, 9, HAIR_L, 0, -0.4);
    ell(g, 0.4, 16, 11, 10.4, WHITE, 2.2); ell(g, 1.6, 17.6, 6.2, 5, WHITE_D, 0);
    rrect(g, -9, 8, 19, 6, 3, WHITE, 2);
    face(g, -4, true);
    g.beginPath(); g.moveTo(-10, -8); g.quadraticCurveTo(-8, -21, 4, -21.5); g.quadraticCurveTo(14, -18, 13, -6); g.quadraticCurveTo(6, -14, -2, -12); g.closePath(); fs(g, HAIR, 2.1);
    bow(g, 3, -22, 0.78, -0.2);
  }
}
function drawBoy(g, v) {
  if (v === 'front') {
    ell(g, 0, 16.4, 12.2, 9.6, BROWN, 2.2);                 /* tunic / skirt */
    rrect(g, -10.5, 6, 21, 9, 3, CREAM, 2.1);               /* cream shirt */
    line(g, -11, 12.6, 11, 12.6, 2.2, BROWN_D);             /* belt */
    pouch(g, 9.5, 15.4);
    face(g, -4.2, false);
    messyHair(g, false);
  } else if (v === 'back') {
    ell(g, 0, 16.4, 12.2, 9.6, BROWN, 2.2);
    rrect(g, -10.5, 6, 21, 9, 3, CREAM, 2.1);
    line(g, -11, 12.6, 11, 12.6, 2.2, BROWN_D);
    pouch(g, -8.5, 15.4);
    pg(g, 0, -4.2, 15.6, 14.8, SKIN_L, SKIN, 2.3);
    messyHair(g, true);
  } else {
    ell(g, 0.2, 16.4, 11, 9.6, BROWN, 2.2);
    rrect(g, -9, 6, 19, 9, 3, CREAM, 2.1);
    line(g, -9, 12.6, 10, 12.6, 2.2, BROWN_D);
    pouch(g, 8, 15.6);
    face(g, -4.2, true);
    messyHair(g, false, true);
  }
}
function messyHair(g, back, side) {
  var tufts, i, a;
  pg(g, side ? 1 : 0, -12.5, side ? 13.4 : 15.2, 10.4, HAIR_L, HAIR, 2.1);   /* hair cap covers the skull */
  tufts = back
    ? [[-12, -10, -15, -22, 5.4], [-6, -14, -7, -28, 5], [0, -15, 3, -30, 5.4], [6, -14, 9, -27, 5], [12, -10, 16, -21, 5.2], [-16, -6, -20, -16, 4.4], [16, -6, 20, -15, 4.4]]
    : side
      ? [[-6, -12, -10, -24, 4.8], [0, -15, -1, -29, 5.2], [6, -14, 8, -27, 5], [12, -10, 16, -22, 4.8], [15, -6, 20, -14, 4.2], [-12, -7, -16, -16, 4.2]]
      : [[-12, -11, -16, -24, 5.2], [-6, -14, -8, -29, 5], [0, -16, 1, -31, 5.6], [6, -14, 9, -28, 5], [12, -11, 16, -24, 5.2], [-16, -6, -20, -16, 4.4], [16, -6, 20, -16, 4.4], [-3, -12, -2, -22, 3.6]];
  for (i = 0; i < tufts.length; i++) {
    a = tufts[i];
    poly(g, [a[0] - a[4] * 0.5, a[1], a[2], a[3], a[0] + a[4] * 0.5, a[1]]);
    fs(g, i % 2 ? HAIR_L : HAIR, 1.7);
  }
  if (!back) { ell(g, side ? 3 : -5, -12.6, 3.6, 1.8, HAIR_L, 0, -0.35); }
}
function drawBunny(g, v) {
  /* floppy left ear, upright right ear, white body, fish badge */
  function ears(front, side) {
    if (side) {
      /* far ear hangs down behind, near ear stands up */
      pg(g, -14, -6, 9.6, 4.2, '#fff', '#f4e6dc', 2, 0.55);
      ell(g, -14.2, -6, 6.6, 2.2, PINK, 0, 0.55);
      pg(g, 5, -24, 4.4, 10.8, '#fff', '#f4e6dc', 2.1); ell(g, 5, -24.5, 2.3, 7.4, PINK, 0);
    } else {
      /* floppy left ear hangs down to the side, right ear stands up */
      pg(g, -18, -8, 10.8, 4.6, '#fff', '#f4e6dc', 2.1, 0.55);
      ell(g, -18.2, -8, 7.4, 2.4, PINK, 0, 0.55);
      pg(g, 11, -25, 4.8, 11.4, '#fff', '#f4e6dc', 2.1); ell(g, 11, -25.4, 2.5, 7.8, PINK, 0);
    }
  }
  if (v === 'front') {
    ears(true, false);
    pg(g, 0, 15.4, 13, 10.6, '#fff', '#f1e4d6', 2.3);          /* body */
    fishBadge(g, 0, 16.2, 0.92);
    pg(g, 0, -5, 16.4, 14.8, '#fff', '#f2e6da', 2.5);
    ell(g, -8, -13.4, 5.4, 2.4, 'rgba(255,255,255,.9)', 0, -0.4);
    eye(g, -6.4, -3.6, 1.12); eye(g, 6.4, -3.6, 1.12);
    blush(g, -12, 4.2); blush(g, 12, 4.2);
    ell(g, 0, 1.6, 2.6, 2, PINK, 1.2); ell(g, -0.6, 1.1, 0.8, 0.5, 'rgba(255,255,255,.8)', 0);
    smile(g, 0, 5.4, 3.2);
    /* whiskers */
    line(g, -16, 2, -10, 3, 0.9, OUT); line(g, -16, 5, -10, 4.4, 0.9, OUT);
    line(g, 16, 2, 10, 3, 0.9, OUT); line(g, 16, 5, 10, 4.4, 0.9, OUT);
  } else if (v === 'back') {
    ears(false, false);
    pg(g, 0, 15.4, 13, 10.6, '#fff', '#f1e4d6', 2.3);
    pg(g, 0, 22, 4.2, 3.6, '#fff', '#f1e4d6', 2);              /* tail puff */
    pg(g, 0, -5, 16.4, 14.8, '#fff', '#f2e6da', 2.5);
    ell(g, 7, -13, 5, 2.2, 'rgba(255,255,255,.85)', 0, 0.4);
  } else {
    ears(false, true);
    pg(g, -10, 20, 3.8, 3.4, '#fff', '#f1e4d6', 2);
    pg(g, 0, 15.4, 11.4, 10.4, '#fff', '#f1e4d6', 2.3);
    fishBadge(g, 2.4, 16, 0.75);
    pg(g, 1, -5, 14.8, 14.8, '#fff', '#f2e6da', 2.5);
    ell(g, -2, -13, 5, 2.3, 'rgba(255,255,255,.85)', 0, -0.35);
    eye(g, 6.6, -3.4, 1.08);
    blush(g, 4, 4.6);
    ell(g, 13.6, 1.4, 2.4, 1.8, PINK, 1.2);
    smile(g, 8.8, 5.2, 2.6);
    line(g, 16, 3, 12, 3.6, 0.9, OUT);
  }
}
function drawDeer(g, v) {
  function wavy(back, side) {
    /* long wavy hair masses */
    if (side) {
      g.beginPath(); g.moveTo(-2, -8); g.bezierCurveTo(-18, -6, -16, 10, -14, 20); g.bezierCurveTo(-18, 30, -8, 32, -6, 22); g.bezierCurveTo(-8, 8, -4, -6, 4, -10); g.closePath(); fs(g, HAIR, 2.1);
      ell(g, -12, 12, 4.2, 8, HAIR_L, 0, -0.3);
    } else if (back) {
      g.beginPath(); g.moveTo(-14, -8); g.bezierCurveTo(-20, 6, -18, 24, -10, 30); g.quadraticCurveTo(0, 26, 10, 30); g.bezierCurveTo(18, 24, 20, 6, 14, -8); g.quadraticCurveTo(0, -4, -14, -8); g.closePath(); fs(g, HAIR, 2.1);
      ell(g, -8, 16, 4.4, 8, HAIR_L, 0, 0.2); ell(g, 8, 16, 4.4, 8, HAIR_L, 0, -0.2);
    } else {
      g.beginPath(); g.moveTo(-16, -6); g.bezierCurveTo(-22, 8, -18, 24, -12, 30); g.quadraticCurveTo(-6, 18, -8, 6); g.closePath(); fs(g, HAIR, 2);
      g.beginPath(); g.moveTo(16, -6); g.bezierCurveTo(22, 8, 18, 24, 12, 30); g.quadraticCurveTo(6, 18, 8, 6); g.closePath(); fs(g, HAIR, 2);
      ell(g, -14, 14, 3.8, 8, HAIR_L, 0, 0.25); ell(g, 14, 14, 3.8, 8, HAIR_L, 0, -0.25);
    }
  }
  if (v === 'front') {
    wavy(false, false);
    /* cream cape dress — wide drape from the shoulders */
    g.beginPath(); g.moveTo(-13, 5); g.quadraticCurveTo(-20, 14, -17, 26); g.quadraticCurveTo(0, 30, 17, 26); g.quadraticCurveTo(20, 14, 13, 5); g.quadraticCurveTo(0, 12, -13, 5); g.closePath(); fs(g, CREAM, 2.2);
    ell(g, 0, 18, 8, 6, CREAM_D, 0);
    rrect(g, -8, 6, 16, 7, 3, WHITE, 2);
    face(g, -4.2, false);
    g.beginPath(); g.moveTo(-15, -7); g.quadraticCurveTo(-14, -20, 0, -21); g.quadraticCurveTo(14, -20, 15, -7); g.quadraticCurveTo(6, -14, 0, -13); g.quadraticCurveTo(-6, -14, -15, -7); g.closePath(); fs(g, HAIR, 2.1);
    antler(g, -6.4, -20, -1); antler(g, 6.4, -20, 1);
    bow(g, -11.5, -12, 0.42, -0.4); bow(g, 11.5, -12, 0.42, 0.4);
  } else if (v === 'back') {
    wavy(true, false);
    g.beginPath(); g.moveTo(-13, 5); g.quadraticCurveTo(-20, 16, -16, 26); g.quadraticCurveTo(0, 31, 16, 26); g.quadraticCurveTo(20, 16, 13, 5); g.closePath(); fs(g, CREAM, 2.2);
    rrect(g, -8, 6, 16, 7, 3, WHITE, 2);
    pg(g, 0, -4.2, 15.6, 14.8, SKIN_L, SKIN, 2.3);
    g.beginPath(); g.moveTo(-15, -6); g.quadraticCurveTo(-13, -20, 0, -21); g.quadraticCurveTo(13, -20, 15, -6); g.closePath(); fs(g, HAIR, 2.1);
    antler(g, -6.4, -20, -1); antler(g, 6.4, -20, 1);
    bow(g, 0, -14, 0.42, 0);
  } else {
    wavy(false, true);
    g.beginPath(); g.moveTo(-8, 5); g.quadraticCurveTo(-16, 16, -12, 26); g.quadraticCurveTo(4, 30, 15, 22); g.lineTo(14, 6); g.quadraticCurveTo(4, 11, -8, 5); g.closePath(); fs(g, CREAM, 2.2);
    rrect(g, -7, 6, 16, 7, 3, WHITE, 2);
    face(g, -4.2, true);
    g.beginPath(); g.moveTo(-8, -8); g.quadraticCurveTo(-6, -20, 5, -21); g.quadraticCurveTo(14, -17, 13, -6); g.closePath(); fs(g, HAIR, 2.1);
    antler(g, 2, -20.5, 1);
    bow(g, 10, -13, 0.38, 0.3);
  }
}
function drawFlame(g, v) {
  function flamePetal(g, x, y, tx, ty, w, col) {
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo((x + tx) / 2 - w * 0.8, (y + ty) / 2, tx, ty);
    g.quadraticCurveTo((x + tx) / 2 + w * 0.8, (y + ty) / 2, x + w, y);
    g.closePath(); fs(g, col, 1.7);
  }
  function spikes(side, back) {
    var pts = back
      ? [[-11, -12, -16, -24, 5.2], [-5, -15, -8, -32, 5], [2, -16, 0, -36, 5.6], [8, -15, 12, -31, 5], [13, -11, 19, -23, 5], [-16, -7, -22, -16, 4.2], [16, -7, 22, -15, 4.2]]
      : side
        ? [[-5, -13, -11, -26, 4.8], [1, -16, -2, -34, 5.2], [7, -16, 10, -33, 5], [13, -12, 18, -24, 4.8], [16, -7, 22, -16, 4], [-12, -8, -18, -18, 4.2]]
        : [[-12, -13, -17, -26, 5.2], [-6, -16, -9, -33, 5], [0, -17, 2, -37, 5.6], [6, -16, 11, -32, 5], [12, -13, 18, -26, 5.2], [-16, -7, -22, -17, 4.4], [16, -7, 22, -17, 4.4], [-2, -14, -4, -26, 3.6]];
    var i, a;
    ell(g, side ? 1 : 0, -12, side ? 13 : 15, 9, FLAME_Y, 2.1);
    for (i = 0; i < pts.length; i++) { a = pts[i]; flamePetal(g, a[0], a[1], a[2], a[3], a[4], i % 2 ? FLAME_O : FLAME_Y); }
    ell(g, side ? 3 : -5, -14, 3.6, 1.8, '#fff3a0', 0, -0.35);
  }
  if (v === 'front') {
    spikes(false, false);
    /* red cape behind shoulders */
    poly(g, [-16, 6, -18, 20, -8, 14, -10, 6]); fs(g, SCARF, 1.8);
    poly(g, [16, 6, 18, 20, 8, 14, 10, 6]); fs(g, SCARF_D, 1.8);
    rrect(g, -11, 14, 22, 8, 3, '#2a2a32', 2.1);            /* black shorts */
    rrect(g, -11.5, 5.5, 23, 11, 4, WHITE, 2.2);            /* white tee */
    flameMark(g, 0, 11.4, 1);
    scarfKnot(g, 0, 8.4);
    face(g, -4.4, false);
    /* short fringe */
    g.beginPath(); g.moveTo(-14, -7); g.quadraticCurveTo(-8, -16, 0, -12); g.quadraticCurveTo(8, -16, 14, -7); g.quadraticCurveTo(4, -10, 0, -9); g.quadraticCurveTo(-4, -10, -14, -7); g.closePath(); fs(g, FLAME_O, 1.8);
  } else if (v === 'back') {
    spikes(false, true);
    poly(g, [-15, 6, -8, 8, 8, 8, 15, 6, 18, 22, 8, 16, 0, 24, -8, 16, -18, 22]); fs(g, SCARF, 2);
    rrect(g, -11, 14, 22, 8, 3, '#2a2a32', 2.1);
    rrect(g, -11.5, 5.5, 23, 11, 4, WHITE, 2.2);
    pg(g, 0, -4.4, 15.6, 14.8, SKIN_L, SKIN, 2.3);
    g.beginPath(); g.moveTo(-14, -6); g.quadraticCurveTo(-10, -16, 0, -14); g.quadraticCurveTo(10, -16, 14, -6); g.closePath(); fs(g, FLAME_O, 1.8);
  } else {
    spikes(true, false);
    poly(g, [-8, 6, -14, 22, -4, 12, 2, 6]); fs(g, SCARF, 1.8);
    rrect(g, -9, 14, 19, 8, 3, '#2a2a32', 2.1);
    rrect(g, -9.5, 5.5, 20, 11, 4, WHITE, 2.2);
    flameMark(g, 2, 11.4, 0.8);
    scarfKnot(g, 2, 8.2);
    face(g, -4.4, true);
    g.beginPath(); g.moveTo(-8, -7); g.quadraticCurveTo(-2, -16, 8, -12); g.quadraticCurveTo(14, -14, 14, -6); g.closePath(); fs(g, FLAME_O, 1.8);
  }
}
function drawSun(g, v) {
  function petals(side) {
    var i, n = 12, a, px, py, rot;
    for (i = 0; i < n; i++) {
      a = (i / n) * 6.2832 - 1.57;
      px = Math.cos(a) * 16.5; py = -5 + Math.sin(a) * 15.2;
      rot = a + 1.57;
      pg(g, px, py, 5.2, 8.4, i % 2 ? SUN_Y : SUN_O, i % 2 ? SUN_O : '#ff7a18', 1.8, rot);
    }
  }
  if (v === 'front') {
    petals(false);
    /* red scarf under the face */
    poly(g, [-12, 8, -14, 20, -4, 14, 0, 10, 4, 14, 14, 20, 12, 8]); fs(g, SCARF, 2);
    scarfKnot(g, 0, 11);
    pg(g, 0, 17, 11, 8.6, CREAM, CREAM_D, 2.2);              /* little body */
    pg(g, 0, -5, 14.6, 14.2, CREAM, '#f0d9a8', 2.4);        /* cream face */
    ell(g, -6.4, -12.4, 5, 2.3, 'rgba(255,255,255,.8)', 0, -0.4);
    eye(g, -5.6, -3.6, 1.1); eye(g, 5.6, -3.6, 1.1);
    blush(g, -10.6, 4.2); blush(g, 10.6, 4.2);
    ell(g, 0, 1.6, 2.2, 1.6, '#e2a77c', 1.15);
    smile(g, 0, 5.6, 3.2);
  } else if (v === 'back') {
    petals(false);
    poly(g, [-12, 8, -16, 22, 0, 16, 16, 22, 12, 8]); fs(g, SCARF, 2);
    pg(g, 0, 17, 11, 8.6, CREAM, CREAM_D, 2.2);
    pg(g, 0, -5, 14.6, 14.2, CREAM, '#f0d9a8', 2.4);
    ell(g, 6, -12, 5, 2.2, 'rgba(255,255,255,.75)', 0, 0.4);
  } else {
    petals(true);
    poly(g, [-6, 8, -16, 22, 0, 14, 10, 8]); fs(g, SCARF, 1.9);
    scarfKnot(g, 3, 10.5);
    pg(g, 0.6, 17, 10, 8.4, CREAM, CREAM_D, 2.2);
    pg(g, 1, -5, 13.6, 14.2, CREAM, '#f0d9a8', 2.4);
    ell(g, -2, -12, 4.6, 2.2, 'rgba(255,255,255,.75)', 0, -0.35);
    eye(g, 6.2, -3.4, 1.05);
    blush(g, 4, 4.4);
    ell(g, 12.8, 1.4, 2, 1.5, '#e2a77c', 1.15);
    smile(g, 8.2, 5.4, 2.6);
  }
}

var DRAW = {
  panda: pandaHero,
  princess: drawPrincess,
  boy: drawBoy,
  bunny: drawBunny,
  deer: drawDeer,
  flame: drawFlame,
  sun: drawSun
};

C.hero = function (g, view, id) {
  id = id || C.selected();
  if (C.isDrawn(id)) return;
  if (view === 'side_l') { g.scale(-1, 1); view = 'side_r'; }
  (DRAW[id] || pandaHero)(g, view);
};

/* live limbs */
var STYLE = {
  panda:    { arm: '#3a3338', hi: '#5b5260', out: '#4a3934', hand: 'paw',  hf: '#3a3338', pad: '#ff9db7', foot: 'paw',  ff: '#3a3338', pad2: '#ff9db7' },
  princess: { arm: '#f6cfa6', hi: '#fbe4c6', out: '#4a3934', hand: 'skin', hf: '#f6cfa6', foot: 'flat', ff: '#fffaf4' },
  boy:      { arm: '#f6cfa6', hi: '#fbe4c6', out: '#4a3934', hand: 'skin', hf: '#f6cfa6', foot: 'boot', ff: '#5c3a24' },
  bunny:    { arm: '#fffaf4', hi: '#fff',    out: '#4a3934', hand: 'paw',  hf: '#fffaf4', pad: '#ff9db7', foot: 'paw',  ff: '#fffaf4', pad2: '#ff9db7' },
  deer:     { arm: '#f6cfa6', hi: '#fbe4c6', out: '#4a3934', hand: 'skin', hf: '#f6cfa6', foot: 'boot', ff: '#5c3a24' },
  flame:    { arm: '#f6cfa6', hi: '#fbe4c6', out: '#4a3934', hand: 'glove',hf: '#2b2733', skin: '#f6cfa6', foot: 'sneak', ff: '#ff8a2a' },
  sun:      { arm: '#ffe29a', hi: '#fff3c4', out: '#4a3934', hand: 'paw',  hf: '#ffe29a', pad: '#ffb35a', foot: 'paw',  ff: '#ffb35a', pad2: '#ffe066' }
};

C.legs = function (g, view, ph, moving, tuck, id) {
  id = id || C.selected();
  if (C.isDrawn(id)) return;
  if (id === 'panda') { pandaLegs(g, view, ph, moving, tuck); return; }
  var st = STYLE[id] || STYLE.princess;
  var s = Math.sin(ph) * moving, a = Math.max(0, s) * 3.2, b = Math.max(0, -s) * 3.2, side = view === 'side_r' || view === 'side_l';
  var lx = side ? s * 4.5 : -5, rx = side ? -s * 4.5 : 5, y0 = 21, ya = tuck ? 3 : 0, x, y, k;
  function one(x, y) {
    if (st.foot === 'flat') {
      ell(g, x, y, 5.2, 3.2, st.ff, 2);
      ell(g, x + (side ? 2.2 : 0), y + 0.4, 2.2, 1.4, WHITE, 0);
    } else if (st.foot === 'boot') {
      rrect(g, x - 4.2, y - 3.4, 8.4, 8.2, 2.4, st.ff, 2);
      ell(g, x + (side ? 1.6 : 0), y + 3.6, 5, 2.4, BROWN_D, 1.6);
    } else if (st.foot === 'sneak') {
      rrect(g, x - 4.4, y - 3, 8.8, 7.6, 2.6, st.ff, 2);
      rrect(g, x - 4.4, y + 2.2, 8.8, 2.6, 1.4, WHITE, 1.4);
      ell(g, x - 1, y - 0.6, 1.5, 1.5, '#fff', 0);
    } else {
      ell(g, x, y, 4.6, 4.4, st.ff, 2.1);
      if (!side && view === 'front' && st.pad2) ell(g, x, y + 1.2, 2.1, 1.6, st.pad2, 0);
    }
  }
  one(lx + (side ? 1 : 0), y0 + 4.2 - a - ya);
  one(rx + (side ? 1 : 0), y0 + 4.2 - b - ya);
};
C.arm = function (g, x1, y1, x2, y2, id) {
  id = id || C.selected();
  if (C.isDrawn(id)) return;
  if (id === 'panda') { pandaArm(g, x1, y1, x2, y2); return; }
  var st = STYLE[id] || STYLE.princess;
  line(g, x1, y1, x2, y2, 8.0, st.out);
  line(g, x1, y1, x2, y2, 5.2, st.arm);
  line(g, x1, y1 - 1, x2, y2 - 1, 1.3, st.hi);
};
C.glove = function (g, x, y, id) {
  id = id || C.selected();
  if (C.isDrawn(id)) return;
  if (id === 'panda') { pandaGlove(g, x, y); return; }
  var st = STYLE[id] || STYLE.princess;
  if (st.hand === 'glove') {
    ell(g, x, y, 3.9, 3.7, st.hf, 2);
    /* fingerless: skin fingertips */
    ell(g, x + 2.2, y - 1.4, 1.3, 1.3, st.skin, 1.2);
    ell(g, x + 2.4, y + 0.6, 1.3, 1.3, st.skin, 1.2);
    ell(g, x + 1.2, y + 2.2, 1.2, 1.2, st.skin, 1.2);
  } else if (st.hand === 'paw') {
    ell(g, x, y, 3.9, 3.7, st.hf, 2);
    if (st.pad) ell(g, x - 0.3, y + 0.8, 1.7, 1.4, st.pad, 0);
  } else {
    ell(g, x, y, 3.7, 3.5, st.hf, 2);
    ell(g, x - 0.6, y - 0.8, 1.3, 1.0, 'rgba(255,255,255,.55)', 0);
  }
};

/* ---------- selection helpers ---------- */
var H = ZS.Heroes = {
  roster: function () { return C.ROSTER; },
  selected: C.selected,
  def: C.heroOf,
  open: function (first) {
    ZS.UI.heroPick = C.selected();
    ZS.UI.heroFirst = !!first;
    ZS.UI.open('heroes');
  },
  preview: function (id) { if (C.heroOf(id).id === id) ZS.UI.heroPick = id; },
  confirm: function () {
    var d = ZS.Storage.data, id = C.heroOf(ZS.UI.heroPick).id;
    d.hero = id; d.heroPicked = true; ZS.Storage.save();
    ZS.UI.heroFirst = false; ZS.UI.modal = null;
    return id;
  },
  close: function () {
    if (ZS.UI.heroFirst) return;
    ZS.UI.modal = null;
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
