/* sprites.js — pre-rendered geometry+emoji sprites (offscreen canvases) so 150+ enemies cost only drawImage */
(function (root) {
var ZS = root.ZS;
var EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
var S = ZS.Sprites = { img: {}, white: {}, vig: null, EMOJI: EMOJI };
/* draw checkered floor for the screen rectangle (cx,cy,W,H) clipped to world rect (0,0,ww,wh) */
S.floor = function (g, cx, cy, W, H, ww, wh) {
  var t = S.img.tile, x0 = Math.max(0, Math.floor(cx / 80) * 80), y0 = Math.max(0, Math.floor(cy / 80) * 80), x1 = Math.min(ww, cx + W), y1 = Math.min(wh, cy + H);
  for (var y = y0; y < y1; y += 80) for (var x = x0; x < x1; x += 80) g.drawImage(t, x, y, 80, 80);
};
/* soft plush sheen over a finished sprite: bright top-left, gentle plum shade at the bottom (source-atop = only on painted pixels) */
function glossy(g, W, H) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  var a = g.createRadialGradient(W * 0.36, H * 0.26, 0, W * 0.36, H * 0.26, Math.max(W, H) * 0.62); a.addColorStop(0, 'rgba(255,255,255,.34)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, W, H);
  var b = g.createLinearGradient(0, H * 0.5, 0, H); b.addColorStop(0, 'rgba(120,60,110,0)'); b.addColorStop(1, 'rgba(120,60,110,.14)'); g.fillStyle = b; g.fillRect(0, 0, W, H); g.restore();
}
function make(name, w, h, draw, withWhite, sheen) {
  var s = ZS.Platform.scale, c = ZS.Platform.createCanvas(Math.ceil(w * s), Math.ceil(h * s)), g = c.getContext('2d');
  g.scale(s, s); draw(g, w, h); if (sheen) glossy(g, c.width, c.height); S.img[name] = c;
  if (withWhite) {
    var c2 = ZS.Platform.createCanvas(c.width, c.height), g2 = c2.getContext('2d');
    g2.drawImage(c, 0, 0); g2.globalCompositeOperation = 'source-atop'; g2.fillStyle = '#fff'; g2.fillRect(0, 0, c2.width, c2.height);
    S.white[name] = c2;
  }
}
function disc(g, cx, cy, r, fill, stroke, lw) {
  g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fillStyle = fill; g.fill(); g.lineWidth = lw || 2; g.strokeStyle = stroke; g.stroke();
}
function emoji(g, ch, cx, cy, size) {
  g.font = size + 'px ' + EMOJI; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, cx, cy + size * 0.06);
}
S.build = function () {
  var CH = ZS.Chibi, Z = CH.Z, H = CH.HERO, k;
  S.dims = {}; S.gun = {};
  function zspr(type, mult) {
    var d = Z[type], m = mult || 1;
    make(type + (mult ? '_big' : ''), d.w * m, d.h * m, function (g) { g.translate(d.ox * m, d.oy * m); g.scale(m, m); CH.zombie(g, type); }, !mult, true);
    S.dims[type + (mult ? '_big' : '')] = [d.w * m, d.h * m, d.ox * m, d.oy * m];
  }
  ['normal', 'fast', 'runner', 'tank', 'mid', 'boss'].forEach(function (t) { zspr(t); });
  zspr('normal', 2.4); zspr('fast', 2.2); zspr('tank', 1.5);
  (CH.ROSTER || [{ id: 'panda' }]).forEach(function (h) {
    ['front', 'back', 'side_r', 'side_l'].forEach(function (v) {
      make('hero_' + h.id + '_' + v, H.w, H.h, function (g) { g.translate(H.ox, H.oy); CH.hero(g, v, h.id); }, true);
    });
    make('hero_' + h.id + '_big', H.w * 2.6, H.h * 2.6, function (g) { g.translate(H.ox * 2.6, H.oy * 2.6); g.scale(2.6, 2.6); CH.hero(g, 'front', h.id); CH.legs(g, 'front', 0, 0, false, h.id); }, false);
  });
  /* aliases for the selected / default panda so older call sites still work */
  function aliasHero(id) {
    id = id || 'panda';
    ['front', 'back', 'side_r', 'side_l'].forEach(function (v) { S.img['hero_' + v] = S.img['hero_' + id + '_' + v]; S.white['hero_' + v] = S.white['hero_' + id + '_' + v]; });
    S.img.hero_big = S.img['hero_' + id + '_big'];
  }
  S.aliasHero = aliasHero; aliasHero('panda');
  for (k in CH.GUN) (function (id) { var d = CH.GUN[id]; make('gun_' + id, d.w, d.h, function (g) { g.translate(d.ox, d.oy); CH.gun(g, id); }); S.gun[id] = d; })(k);
  // pastel puff particles: 0 pink heart, 1 peach heart, 2 yellow star, 3 lilac star, 4 mint star, 5 cream dot, 6 rose heart, 7 gold star, 8 orange heart
  S.pf = [];
  [['h', '#ffb3c6'], ['h', '#ffc89a'], ['s', '#ffe28a'], ['s', '#cdb9f5'], ['s', '#a8e6cf'], ['d', '#fff3dc'], ['h', '#ff8fa3'], ['s', '#ffd75e'], ['h', '#ffa23a']].forEach(function (d, i) {
    make('pf' + i, 14, 14, function (g) {
      g.translate(7, 7); g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#7b4b3b'; g.fillStyle = d[1]; g.beginPath();
      if (d[0] === 'h') { g.moveTo(0, 5.4); g.bezierCurveTo(-8, -0.5, -6.5, -6.5, -3, -5.2); g.bezierCurveTo(-1, -4.6, 0, -3.4, 0, -2.6); g.bezierCurveTo(0, -3.4, 1, -4.6, 3, -5.2); g.bezierCurveTo(6.5, -6.5, 8, -0.5, 0, 5.4); }
      else if (d[0] === 's') { for (var j = 0; j < 10; j++) { var a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.8 : 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
      else g.arc(0, 0, 4, 0, 6.2832);
      g.closePath(); g.fill(); g.stroke();
    }); S.pf.push(S.img['pf' + i]);
  });
  make('coin', 14, 14, function (g) { disc(g, 7, 7, 5.5, '#ffd23a', '#b8860b', 1.5); g.beginPath(); g.arc(5.6, 5.6, 1.8, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); });
  // floor tile (80x80 checker) + screen-space vignette
  make('tile', 80, 80, function (g) {
    g.fillStyle = '#1c241d'; g.fillRect(0, 0, 80, 80); g.fillStyle = '#212b22'; g.fillRect(0, 0, 40, 40); g.fillRect(40, 40, 40, 40);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 80, 1); g.fillRect(0, 0, 1, 80);
  });
  var W = ZS.Platform.W, H = ZS.Platform.H, s2 = ZS.Platform.scale, vc = ZS.Platform.createCanvas(Math.ceil(W * s2), Math.ceil(H * s2)), v = vc.getContext('2d');
  v.scale(s2, s2); var gr = v.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.78); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); v.fillStyle = gr; v.fillRect(0, 0, W, H);
  S.vig = vc;
  stampDrawn();
};
function stampDrawn() {
  var D = ZS.Drawn, CH = ZS.Chibi, H = CH.HERO, Z = CH.Z;
  if (!D || !D.ready) return;
  function stamp(name, art, w, h, ox, oy, withWhite, align) {
    make(name, w, h, function (g) { D.contain(g, art, 0, 0, w, h, { align: align || 'bottom' }); }, withWhite, false);
    S.dims[name] = [w, h, ox == null ? w / 2 : ox, oy == null ? h * 0.78 : oy];
  }
  var map = D.MONSTER || {}, t, d, art;
  ['normal', 'fast', 'runner', 'tank', 'mid', 'boss'].forEach(function (type) {
    art = map[type]; if (!D.has(art)) return;
    d = Z[type]; stamp(type, art, d.w, d.h, d.ox, d.oy, true);
  });
  if (D.has('slime') && Z.normal) stamp('normal_big', 'slime', Z.normal.w * 2.4, Z.normal.h * 2.4, Z.normal.ox * 2.4, Z.normal.oy * 2.4, false);
  if (D.has('mushroom') && Z.fast) stamp('fast_big', 'mushroom', Z.fast.w * 2.2, Z.fast.h * 2.2, Z.fast.ox * 2.2, Z.fast.oy * 2.2, false);
  if (D.has('broccoli') && Z.tank) stamp('tank_big', 'broccoli', Z.tank.w * 1.5, Z.tank.h * 1.5, Z.tank.ox * 1.5, Z.tank.oy * 1.5, false);
  if (D.has('candy') && Z.normal) stamp('candy', 'candy', Z.normal.w, Z.normal.h, Z.normal.ox, Z.normal.oy, true);
  if (D.has('mask') && Z.fast) stamp('mask', 'mask', Z.fast.w, Z.fast.h, Z.fast.ox, Z.fast.oy, true);
  (CH.ROSTER || []).forEach(function (h) {
    if (!h.drawn || !D.has(h.drawn)) return;
    ['front', 'back', 'side_r', 'side_l'].forEach(function (v) {
      var flip = h.face === 'left' ? (v === 'side_r') : (v === 'side_l');
      var shade = v === 'back' ? 0.18 : 0;
      make('hero_' + h.id + '_' + v, H.w, H.h, function (g) {
        D.contain(g, h.drawn, 0, 0, H.w, H.h, { flip: flip, shade: shade, align: 'bottom' });
      }, true, false);
    });
    make('hero_' + h.id + '_big', H.w * 2.6, H.h * 2.6, function (g) {
      D.contain(g, h.drawn, 0, 0, H.w * 2.6, H.h * 2.6, { align: 'bottom' });
    }, false, false);
  });
  if (D.has('pouch')) { make('coin', 28, 28, function (g) { D.contain(g, 'pouch', 0, 0, 28, 28, { align: 'center' }); }, false, false); }
}
ZS.Platform.onResize(function () { if (S.img.normal) S.build(); });
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
