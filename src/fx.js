/* fx.js — particles, floating text, screen shake, hurt flash (all pooled) */
(function (root) {
var ZS = root.ZS, U = ZS.U;
var SHAKE_LV = [0, 0.5, 1, 1.6], SHAKE_NAMES = ['关', '弱', '中', '强'];
var F = ZS.Fx = {
  parts: new ZS.Pool(function () { return { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, s: 2, c: '#fff', k: -1 }; }),
  texts: new ZS.Pool(function () { return { x: 0, y: 0, vy: 0, life: 0, t: '', c: '#fff', size: 12 }; }),
  rings: new ZS.Pool(function () { return { x: 0, y: 0, r: 0, life: 0, max: 1, c: '#fff' }; }),
  ring: function (x, y, r, c, life) { var o = F.rings.get(); o.x = x; o.y = y; o.r = r; o.c = c; o.max = o.life = life || 0.4; },
  trail: function (x, y, c) { var p = F.parts.get(); p.x = x; p.y = y; p.vx = p.vy = 0; p.max = p.life = 0.3; p.s = 9; p.c = c; p.k = -1; },
  amp: 0, sx: 0, sy: 0, hurt: 0, muzzle: 0, SHAKE_NAMES: SHAKE_NAMES,
  shakeScale: function () { return SHAKE_LV[ZS.Storage.data.shake] || 0; },
  shake: function (a) { var v = a * F.shakeScale(); if (v > F.amp) F.amp = Math.min(v, 12); },
  burst: function (x, y, n, color, spd, size) {
    if (F.parts.items.length > ZS.CFG.maxParticles) return;
    for (var i = 0; i < n; i++) {
      var p = F.parts.get(), a = Math.random() * 6.2832, v = U.rnd(0.3, 1) * spd;
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.max = p.life = U.rnd(0.25, 0.5); p.s = size || U.rnd(1.5, 3); p.c = color; p.k = -1;
    }
  },
  /* pastel puff of hearts / stars (sprite kinds = indices into Sprites.pf) instead of gore */
  puff: function (x, y, n, kinds, spd, size) {
    if (F.parts.items.length > ZS.CFG.maxParticles) return;
    for (var i = 0; i < n; i++) {
      var p = F.parts.get(), a = Math.random() * 6.2832, v = U.rnd(0.35, 1) * spd;
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 25; p.max = p.life = U.rnd(0.4, 0.75); p.s = (size || 9) * U.rnd(0.75, 1.2); p.k = kinds[(Math.random() * kinds.length) | 0];
    }
  },
  text: function (x, y, str, color, size) {
    if (F.texts.items.length > ZS.CFG.maxTexts) return;
    var t = F.texts.get(); t.x = x + U.rnd(-6, 6); t.y = y - 8; t.vy = -42; t.max = t.life = 0.7; t.t = str; t.c = color || '#ffd23a'; t.size = size || 13;
  },
  update: function (dt) {
    var a = F.parts.items, i, p;
    for (i = 0; i < a.length; i++) { p = a[i]; p.life -= dt; if (p.life <= 0) { p.alive = false; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
    F.parts.compact();
    a = F.texts.items;
    for (i = 0; i < a.length; i++) { p = a[i]; p.life -= dt; if (p.life <= 0) { p.alive = false; continue; } p.y += p.vy * dt; p.vy *= 0.95; }
    F.texts.compact();
    a = F.rings.items;
    for (i = 0; i < a.length; i++) { p = a[i]; p.life -= dt; if (p.life <= 0) p.alive = false; }
    F.rings.compact();
    F.amp *= Math.exp(-9 * dt); if (F.amp < 0.15) F.amp = 0;
    F.sx = (Math.random() * 2 - 1) * F.amp; F.sy = (Math.random() * 2 - 1) * F.amp;
    F.hurt = Math.max(0, F.hurt - dt * 2.2); F.muzzle = Math.max(0, F.muzzle - dt);
  },
  clear: function () { F.rings.clear(); F.parts.clear(); F.texts.clear(); F.amp = 0; F.hurt = 0; F.sx = F.sy = 0; },
  drawParts: function (g) {
    var a = F.parts.items, last = '', p;
    for (var i = 0; i < a.length; i++) {
      p = a[i]; g.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      if (p.k >= 0) { g.drawImage(ZS.Sprites.pf[p.k], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); continue; }
      if (p.c !== last) { g.fillStyle = p.c; last = p.c; }
      g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    g.globalAlpha = 1;
  },
  drawRings: function (g) {
    var a = F.rings.items, p, k;
    g.lineWidth = 4;
    for (var i = 0; i < a.length; i++) { p = a[i]; k = 1 - p.life / p.max; g.globalAlpha = (1 - k) * 0.85; g.strokeStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (0.25 + 0.75 * Math.sqrt(k)), 0, 6.2832); g.stroke(); }
    g.globalAlpha = 1;
  },
  drawTexts: function (g) {
    var a = F.texts.items, p;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)';
    for (var i = 0; i < a.length; i++) {
      p = a[i]; g.globalAlpha = Math.min(1, p.life / p.max * 2); g.font = 'bold ' + p.size + 'px sans-serif';
      g.strokeText(p.t, p.x, p.y); g.fillStyle = p.c; g.fillText(p.t, p.x, p.y);
    }
    g.globalAlpha = 1;
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
