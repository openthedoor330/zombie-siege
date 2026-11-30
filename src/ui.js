/* ui.js — ALL UI is drawn on the canvas (no DOM) so it ports to wx canvas unchanged. Buttons are registered each frame (UI.btns) and hit-tested by UI.tap. */
(function (root) {
var ZS = root.ZS, C = ZS.CFG;
var FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC",sans-serif';
var UI = ZS.UI = { modal: null, btns: [], ad: null, adPrev: null, confirm: null, press: null, pressT: 0, res: null, t: 0 };
UI.FONT = FONT;

var PLUM = '#6b4a5e', PLUM2 = '#5b3f55';
function hexRgb(c) { if (c[0] !== '#') return null; if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1); }
function mixHex(c, t, to) { var a = hexRgb(c), b = hexRgb(to || '#ffffff'); if (!a || !b) return c; return rgbHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); }
var dcache = {};
function darkText(c) {                                        // text drawn on a cream panel: light colours -> plum/dark tones of the same hue
  var r = dcache[c]; if (r) return r; var a = hexRgb(c);
  if (!a) return (dcache[c] = c);
  var lum = (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) / 255;
  if (lum > 0.82) r = PLUM2; else if (lum > 0.4) r = rgbHex(a[0] * 0.55 * 0.6 + 107 * 0.4, a[1] * 0.55 * 0.6 + 74 * 0.4, a[2] * 0.55 * 0.6 + 94 * 0.4); else r = c;
  if (a[0] > 200 && a[1] > 150 && a[2] < 120) r = '#d98300';  // gold coin text
  return (dcache[c] = r);
}
var lcache = {};
function lite(c) { var r = lcache[c]; if (r) return r; var a = hexRgb(c); if (!a) return (lcache[c] = c); var mx = Math.max(a[0], a[1], a[2]), mn = Math.min(a[0], a[1], a[2]); return (lcache[c] = (mx - mn < 90 && mx < 235) ? mixHex(c, 0.65, '#ffffff') : c); }
UI.inPanel = false;
function txt(g, s, x, y, size, color, align, bold, sticker) {
  g.font = (bold ? 'bold ' : '') + size + 'px ' + FONT; g.textAlign = align || 'center'; g.textBaseline = 'middle'; color = color || '#fff';
  if (UI.inPanel && !sticker) { g.fillStyle = darkText(color); g.fillText(s, x, y); return; }
  g.lineJoin = 'round'; g.lineWidth = Math.max(2.4, size * (sticker ? 0.2 : 0.17)); g.strokeStyle = sticker ? 'rgba(107,74,94,.85)' : 'rgba(107,74,94,.8)'; g.strokeText(s, x, y);
  g.fillStyle = sticker ? color : lite(color); g.fillText(s, x, y);
}
UI.txt = txt;
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
/* cute cream panel: soft offset shadow, pastel pink border, glossy inner rim, little corner sparkles */
function panel(g, x, y, w, h) {
  UI.inPanel = true;
  rr(g, x + 2, y + 6, w, h, 20); g.fillStyle = 'rgba(120,70,40,.22)'; g.fill();
  rr(g, x, y, w, h, 20); g.fillStyle = '#fbf3e4'; g.fill();
  if (ZS.Drawn && ZS.Drawn.has('paper')) { g.save(); rr(g, x, y, w, h, 20); g.clip(); g.globalAlpha = 0.5; ZS.Drawn.paper(g, x, y, w, h); g.restore(); }
  rr(g, x, y, w, h, 20); g.lineWidth = 3.2; g.strokeStyle = '#c4a070'; g.stroke();
  rr(g, x + 5, y + 5, w - 10, h - 10, 16); g.lineWidth = 1.4; g.strokeStyle = 'rgba(200,140,90,.55)'; g.setLineDash([2, 5]); g.stroke(); g.setLineDash([]);
  rr(g, x + 8, y + 7, w - 16, 12, 6); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
  UI.sparkle(g, x + 12, y + 10, 5, '#ffd36b'); UI.sparkle(g, x + w - 12, y + h - 10, 4, '#b9a3ff');
}
function art(g, id, x, y, w, h, o) { if (ZS.Drawn && ZS.Drawn.has(id)) ZS.Drawn.contain(g, id, x, y, w, h, o || { align: 'center' }); }
UI.art = art;
UI.sparkle = function (g, x, y, r, c) {                     // 4-point twinkle star
  var k = 0.5 + 0.5 * Math.sin(UI.t * 3 + x * 0.1 + y * 0.07), s = r * (0.75 + 0.35 * k);
  g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fillStyle = c; g.fill();
};
var pcache = {};
function pastel(c) {                                          // dark/saturated button colours -> soft pastel
  var r = pcache[c]; if (r) return r;
  if (c[0] !== '#') r = '#b9a8f2'; else if (c === '#3a4a60' || c === '#2e3a4c' || c === '#34404a') r = '#b6a8f2'; else if (c === '#5a6470') r = '#cfc6e0'; else r = mixHex(c, 0.4, '#ffffff');
  return (pcache[c] = r);
}
/* register + draw a button. o: id, fill, color, size, enabled(false=grey), cb. Pill-shaped sticker with soft shadow and gloss */
function btn(g, x, y, w, h, label, o) {
  o = o || {}; var en = o.enabled !== false, pressed = UI.press === o.id && UI.pressT > 0;
  UI.btns.push({ x: x, y: y, w: w, h: h, cb: o.cb, en: en, id: o.id });
  var fill = en ? pastel(o.fill || '#2f8f4e') : '#ddd6e2', edge = en ? mixHex(fill, 0.42, '#7b4b6b') : '#b9aebd', r = Math.min(h / 2, 16);
  g.save(); if (pressed) { g.translate(x + w / 2, y + h / 2); g.scale(0.95, 0.95); g.translate(-x - w / 2, -y - h / 2); }
  rr(g, x, y + (pressed ? 1 : 3), w, h, r); g.fillStyle = 'rgba(120,60,110,.3)'; g.fill();
  rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = 2.4; g.strokeStyle = edge; g.stroke();
  rr(g, x + 3, y + 2.5, w - 6, h * 0.42, Math.min(r - 2, h * 0.21)); g.fillStyle = 'rgba(255,255,255,.42)'; g.fill();
  txt(g, label, x + w / 2, y + h / 2 + 1, o.size || 15, en ? (o.color || '#fff') : '#a79bb0', 'center', true, true);
  g.restore();
}
UI.tap = function (x, y) {
  var a = UI.btns;
  for (var i = a.length - 1; i >= 0; i--) {
    var b = a[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      UI.press = b.id; UI.pressT = 0.12;
      if (b.en && b.cb) { if (!b.silent) ZS.Audio.play('click'); b.cb(); } else if (!b.silent) ZS.Audio.play('deny');
      return true;
    }
  }
  return UI.modal !== null;                    // modal swallows stray taps
};
UI.open = function (m) { UI.modal = m; ZS.Input.reset(); };
UI.close = function () { UI.modal = null; };
UI.showConfirm = function (text, onYes) { UI.confirm = { text: text, yes: onYes, prev: UI.modal }; UI.open('confirm'); };
UI.showNote = function (title, body, onOk) { UI.note = { title: title, body: body, ok: onOk, prev: UI.modal }; UI.open('note'); };
UI.openMerge = function (choice, onPick) { UI.merge = { choice: choice, pick: onPick }; UI.open('merge'); };
UI.selChap = 1; UI.pickLevel = 1;
UI.update = function (dt) {
  UI.t += dt; if (UI.pressT > 0) UI.pressT -= dt;
};

/* ---- cute title logo: balloon-style chars (white + plum double outline, pastel gradients), pre-rendered once; wave-bounced + sparkles per frame ---- */
var LOGO = { chars: '梦幻萌宠大作战'.split(''), cols: [['#ffd1e6', '#ff7aa8'], ['#fff1a8', '#ffb347'], ['#d4ffe0', '#5fd28a'], ['#d9eeff', '#5aaeff'], ['#ead9ff', '#a77bff'], ['#ffe0d1', '#ff8a6a'], ['#ffd1e6', '#ff6f9c']], cv: null, key: '' };
function buildLogo() {
  var P = ZS.Platform, s = P.scale, fs = Math.min(44, (P.W - 40) / 7 / 0.98), cw = Math.ceil(fs + 22), ch = Math.ceil(fs + 26), i;
  LOGO.cv = []; LOGO.fs = fs; LOGO.cw = cw; LOGO.ch = ch; LOGO.key = P.W + ':' + s;
  for (i = 0; i < 7; i++) {
    var c = P.createCanvas(Math.ceil(cw * s), Math.ceil(ch * s)), g = c.getContext('2d'), cx = cw / 2, cy = ch / 2 + 1;
    g.scale(s, s); g.font = 'bold ' + fs + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(120,60,110,.28)'; g.lineWidth = 13; g.strokeText(LOGO.chars[i], cx + 1.5, cy + 4);
    g.strokeStyle = PLUM; g.lineWidth = 12; g.strokeText(LOGO.chars[i], cx, cy);
    g.strokeStyle = '#fff'; g.lineWidth = 7.5; g.strokeText(LOGO.chars[i], cx, cy);
    var gr = g.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2); gr.addColorStop(0, LOGO.cols[i][0]); gr.addColorStop(0.55, LOGO.cols[i][1]); gr.addColorStop(1, mixHex(LOGO.cols[i][1], 0.25, '#7b3a6b'));
    g.fillStyle = gr; g.fillText(LOGO.chars[i], cx, cy);
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(cx - fs * 0.12, cy - fs * 0.26, fs * 0.36, fs * 0.12, -0.2, 0, 6.2832); g.fill(); g.restore();
    LOGO.cv.push(c);
  }
}
function drawLogo(g, cx, cy, t) {
  var P = ZS.Platform; if (!LOGO.cv || LOGO.key !== P.W + ':' + P.scale) buildLogo();
  var n = 7, step = LOGO.fs * 0.98, x0 = cx - step * n / 2, i;
  for (i = 0; i < n; i++) {
    var bob = Math.sin(t * 3 + i * 0.7) * 3.2, rot = Math.sin(t * 2.1 + i * 1.3) * 0.07 + (i % 2 ? 0.05 : -0.05), sq = 1 + Math.sin(t * 3 + i * 0.7 + 1.5) * 0.03;
    g.save(); g.translate(x0 + step * (i + 0.5), cy + bob); g.rotate(rot); g.scale(1 / sq, sq); g.drawImage(LOGO.cv[i], -LOGO.cw / 2, -LOGO.ch / 2, LOGO.cw, LOGO.ch); g.restore();
  }
  UI.sparkle(g, x0 - 6, cy - 22, 9, '#fff'); UI.sparkle(g, x0 + step * n + 4, cy - 14, 10, '#ffe27a'); UI.sparkle(g, cx - 40, cy - 34, 7, '#ffb3d1'); UI.sparkle(g, cx + 52, cy + 30, 8, '#fff'); UI.sparkle(g, x0 + 10, cy + 28, 6, '#b9a3ff'); UI.sparkle(g, cx + 108, cy - 32, 6, '#a6f0ff');
}
/* ============ screens ============ */
function drawMenu(g) {
  var W = ZS.Platform.W, H = ZS.Platform.H, S = ZS.Storage.data, t = UI.t, cx = W / 2, oy = 14 + Math.max(0, (H - 540) * 0.3);
  var started = ZS.Account.started, acc = ZS.Account.status(), sel = ZS.Main.G.selLevel, LV = ZS.Levels, y, by, bonus, compact = H < 600;
  ZS.Scenes.menu(g, sel); ZS.Scenes.menuFx(g, sel);
  var hid = ZS.Chibi.selected ? ZS.Chibi.selected() : 'panda', SP = ZS.Sprites, hb = SP.img['hero_' + hid + '_big'] || SP.img.hero_big, hw = ZS.Chibi.HERO.w * 2.6 * 0.5, hh = ZS.Chibi.HERO.h * 2.6 * 0.5, bob = Math.sin(t * 2.2) * 2.5;
  function spr(name, x, y, k, flip) { var d = SP.dims[name]; g.drawImage(SP.img[name], x - d[2] * k, y - d[3] * k, d[0] * k, d[1] * k); }
  spr('normal_big', W * 0.15, 66 + oy + Math.sin(t * 1.7) * 3, 0.62); spr('fast_big', W * 0.85, 70 + oy + Math.sin(t * 2.3 + 1) * 3, 0.62);
  art(g, 'easel', 6, 86 + oy, 78, 110, { align: 'bottom' });
  art(g, 'palm', W - 86, 70 + oy, 82, 120, { align: 'bottom' });
  art(g, 'frame', 8, 8 + oy, 52, 68, { align: 'center' });
  g.drawImage(hb, cx - hw / 2, -2 + bob + oy - 14, hw, hh);
  if (started && ZS.Board && ZS.Board.petName()) UI.petTag(g, cx, -2 + bob + oy - 8, ZS.Board.petName(), 1.05);
  drawLogo(g, cx, 100 + oy, t);
  txt(g, '软萌俯视角 · 手绘彩铅 · 萌宠生存射击', cx, 142 + oy, 13, '#fff7fb', 'center', true);
  art(g, 'wallet', cx - 92, 152 + oy, 28, 22, { align: 'center' });
  txt(g, '总金币 ' + S.coins, cx + 6, 166 + oy, 22, '#ffd23a', 'center', true);
  y = 186 + oy;
  /* account + current level chip */
  rr(g, 24, y, W - 48, 36, 18); g.fillStyle = 'rgba(255,247,241,.88)'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#ffb3d1'; g.stroke(); UI.inPanel = true;
  txt(g, (acc.mode === 'email' ? '📧 ' + acc.label : '🐼 游客') + '  ·  当前第 ' + (S.level || 1) + ' 关 · ' + LV.name(S.level || 1), cx, y + 18, 12, '#6b4a5e', 'center', true);
  UI.inPanel = false;
  y += 46;
  if (!started) {
    btn(g, cx - 110, y, 220, 52, '▶  开始游戏', { id: 'guest', size: 20, fill: '#2f9a50', cb: function () { ZS.Account.loginGuest(); ZS.Main.G.selLevel = ZS.Storage.data.level; } });
    btn(g, cx - 110, y + 62, 220, 42, '✉ 绑定邮箱', { id: 'email', size: 15, fill: '#c45a8c', cb: function () { ZS.Account.startEmailLogin(); } });
    txt(g, '点一下就开始,进度会自动保存', cx, y + 118, 12, '#fff7fb');
    txt(g, '绑定邮箱后,换手机也能接着玩', cx, y + 136, 12, '#fff7fb');
    return;
  }
  bonus = ZS.Account.failCount(sel);
  btn(g, cx - 110, y, 220, 50, '▶  继续闯关', { id: 'start', size: 20, fill: '#2f9a50', cb: function () { ZS.Main.G.selLevel = ZS.Storage.data.level; ZS.Main.startRun(); } });
  btn(g, cx - 110, y + 58, 220, 38, acc.mode === 'email' ? '📤 解除邮箱绑定' : '✉ 绑定邮箱', {
    id: 'email', size: 14, fill: acc.mode === 'email' ? '#3a4a60' : '#c45a8c',
    cb: function () { if (acc.mode === 'email') UI.showConfirm('解除后这台手机还能继续玩,换设备就要重新绑定。确定吗?', function () { ZS.Account.logout(); }); else ZS.Account.startEmailLogin(); }
  });
  btn(g, cx - 110, y + 104, 106, 36, '🗺 选关', { id: 'levels', fill: '#5a7ec8', size: 13, cb: ZS.Main.openLevels });
  btn(g, cx + 4, y + 104, 106, 36, '🏆 排行榜', { id: 'board', fill: '#c45a8c', size: 13, cb: function () { ZS.Board.open(); } });
  btn(g, cx - 110, y + 146, 106, 36, '🛒 商店', { id: 'menushop', fill: '#c2872a', size: 13, cb: function () { ZS.Main.openShop(); } });
  btn(g, cx + 4, y + 146, 106, 36, '🧸 角色', { id: 'hero', fill: '#c45a8c', size: 13, cb: function () { ZS.Heroes.open(false); } });
  btn(g, cx - 110, y + 188, 106, 36, '🖼 画册', { id: 'gallery', fill: '#b07a3a', size: 13, cb: function () { UI.galPage = 0; UI.open('gallery'); } });
  btn(g, cx + 4, y + 188, 106, 36, '⚙️ 设置', { id: 'settings', fill: '#3a4a60', size: 13, cb: function () { UI.open('settings'); } });
  by = y + 236;
  rr(g, 14, by - 16, W - 28, compact ? 68 : Math.max(80, H - (by - 16) - 12), 18); g.fillStyle = 'rgba(255,247,241,.78)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#ffb3d1'; g.stroke(); UI.inPanel = true;
  txt(g, '🏆 最高纪录: 累计 ' + S.bestWaves + ' 波 · ' + S.bestKills + ' 击杀 · 通关到第 ' + S.cleared + ' 关', cx, by, 12, '#ffd23a', 'center', true);
  if (bonus > 0) txt(g, '💪 本关已失败 ' + bonus + ' 次 · 再打金币掉落 +' + (bonus * 10) + '%', cx, by + 18, 12, '#ff8a6a', 'center', true);
  if (!compact) {
    y = by + 42;
    txt(g, '玩法', cx, y, 12, '#7d9a80', 'center', true);
    txt(g, '失败了就从这一关继续打,捡到的金币和升级都会留下来', cx, y + 19, 12, '#cfe0cc');
    txt(g, '已通关的关卡可以进「选关」再打,专门用来刷金币', cx, y + 37, 12, '#cfe0cc');
    txt(g, '👈 左摇杆移动  👉 右半屏拖动开火  ❤️ ' + ZS.Economy.maxHp() + ' 颗心', cx, y + 55, 12, '#8aa08c');
    txt(g, acc.mode === 'email' ? '📧 已绑定邮箱,换手机也能接着玩' : '进度会自动保存 · 绑定邮箱后换手机也能玩', cx, y + 73, 12, '#8aa08c');
  }
}

/* small arc in the bottom-right corner, within easy reach of the right thumb */
UI.skillPos = function () {
  var W = ZS.Platform.W, H = ZS.Platform.H, px = W - 34, py = H - 50, r = 80, a = [Math.PI, Math.PI * 1.235, Math.PI * 1.47], o = {}, ids = ['dash', 'jump', 'blast'];
  for (var i = 0; i < 3; i++) o[ids[i]] = [px + Math.cos(a[i]) * r, py + Math.sin(a[i]) * r];
  return o;
};
/* above the skill arc, right-aligned — clear of the left joystick and skill hitboxes */
UI.weaponBtnPos = function () {
  var W = ZS.Platform.W, H = ZS.Platform.H, sb = ZS.Platform.safeBottom || 0;
  return { x: W - 56, y: H - 232 - sb, w: 48, h: 52 };
};
function drawWeaponSwitch(g) {
  var p = UI.weaponBtnPos(), id = ZS.Economy.weapon, w = C.weapons[id] || C.weapons.pistol, S = ZS.Sprites, gs, img, iw, ih, s;
  UI.btns.push({ x: p.x, y: p.y, w: p.w, h: p.h, en: true, id: 'wswap', cb: function () { ZS.Economy.cycle(); } });
  rr(g, p.x + 1, p.y + 3, p.w, p.h, 14); g.fillStyle = 'rgba(120,60,110,.28)'; g.fill();
  rr(g, p.x, p.y, p.w, p.h, 14); g.fillStyle = '#fff6fb'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#c4a070'; g.stroke();
  rr(g, p.x + 4, p.y + 3, p.w - 8, 12, 8); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
  img = S && S.img && S.img['gun_' + id]; gs = ZS.Chibi && ZS.Chibi.GUN && ZS.Chibi.GUN[id];
  if (img && gs) {
    s = Math.min((p.w - 10) / gs.w, 28 / gs.h); iw = gs.w * s; ih = gs.h * s;
    g.drawImage(img, p.x + (p.w - iw) / 2, p.y + 4, iw, ih);
  } else {
    txt(g, w.icon, p.x + p.w / 2, p.y + 18, 16, '#6b4a5e', 'center', true, true);
  }
  txt(g, w.name, p.x + p.w / 2, p.y + p.h - 9, 9, '#6b4a5e', 'center', true, true);
}
function skillBtn(g, id, x, y) {
  var K = ZS.Skills, d = C.skills[id], cd = K.cd[id], mx = K.cdMax(id), r = 23, ready = cd <= 0, f = Math.max(0, Math.min(1, cd / mx));
  UI.btns.push({ x: x - 27, y: y - 27, w: 54, h: 54, en: true, id: 'sk_' + id, silent: true, cb: function () { K.use(id); } });
  g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = 'rgba(120,60,110,.28)'; g.fill(); g.beginPath(); g.arc(x, y - 1, r, 0, 6.2832); g.fillStyle = ready ? '#fff6fb' : '#e6dcec'; g.fill(); g.beginPath(); g.ellipse(x - 5, y - 11, 9, 5, -0.4, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill();
  var sid = ZS.Drawn && ZS.Drawn.SKILL && ZS.Drawn.SKILL[id];
  if (sid && ZS.Drawn.has(sid)) { g.globalAlpha = ready ? 1 : 0.45; art(g, sid, x - 14, y - 15, 28, 30, { align: 'center' }); g.globalAlpha = 1; }
  else { g.font = '22px ' + ZS.Sprites.EMOJI; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.globalAlpha = ready ? 1 : 0.45; g.fillText(d.icon, x, y + 1); g.globalAlpha = 1; }
  if (!ready) {                                     // cooldown pie + ring
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * f); g.closePath(); g.fillStyle = 'rgba(150,110,170,.55)'; g.fill();
    txt(g, cd.toFixed(cd < 10 ? 1 : 0), x, y, 13, '#fff', 'center', true);
  }
  g.lineWidth = 3; g.strokeStyle = ready ? '#ff9ec4' : 'rgba(150,110,170,.35)'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke();
  if (!ready) { g.strokeStyle = '#8fd0ff'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * (1 - f)); g.stroke(); }
  else if (UI.press === 'sk_' + id && UI.pressT > 0) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 3, 0, 6.2832); g.stroke(); }
  txt(g, d.name, x, y + r + 9, 10, ready ? '#fff' : '#e6dcec', 'center', true);
}
UI.hudBar = function (g, W, h) {
  rr(g, -10, -14, W + 20, h + 14, 16); g.fillStyle = 'rgba(251,243,228,.94)'; g.fill();
  if (ZS.Drawn && ZS.Drawn.has('paper')) { g.save(); rr(g, -10, -14, W + 20, h + 14, 16); g.clip(); g.globalAlpha = 0.4; ZS.Drawn.paper(g, -10, -14, W + 20, h + 14); g.restore(); }
  rr(g, -10, -14, W + 20, h + 14, 16); g.lineWidth = 3; g.strokeStyle = '#c4a070'; g.stroke();
  rr(g, 6, 3, W - 12, 9, 4.5); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
};
/* cute nameplate pill centred at (x, y = top of the head) */
UI.petTag = function (g, x, y, name, scale) {
  if (!name) return;
  scale = scale || 1;
  var fs = Math.max(9, 11 * scale), prev = UI.inPanel, tw, w, h, px, py;
  g.font = 'bold ' + fs + 'px ' + FONT; tw = g.measureText(name).width;
  w = tw + 16 * scale; h = fs + 9 * scale; px = x - w / 2; py = y - h - 2 * scale;
  rr(g, px, py + 2 * scale, w, h, h / 2); g.fillStyle = 'rgba(120,60,110,.22)'; g.fill();
  rr(g, px, py, w, h, h / 2); g.fillStyle = '#fff7f1'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#ffb3d1'; g.stroke();
  g.beginPath(); g.moveTo(x - 4 * scale, py + h - 0.5); g.lineTo(x, py + h + 5 * scale); g.lineTo(x + 4 * scale, py + h - 0.5); g.closePath(); g.fillStyle = '#fff7f1'; g.fill(); g.strokeStyle = '#ffb3d1'; g.stroke();
  g.beginPath(); g.moveTo(x - 3.2 * scale, py + h - 1); g.lineTo(x + 3.2 * scale, py + h - 1); g.strokeStyle = '#fff7f1'; g.lineWidth = 2; g.stroke();
  UI.inPanel = true; txt(g, name, x, py + h / 2, fs, '#6b4a5e', 'center', true); UI.inPanel = prev;
};
/* vector heart centred at (x,y), width s */
UI.heart = function (g, x, y, s, fill, stroke) {
  var k = s / 16;
  g.beginPath(); g.moveTo(x, y + 7 * k); g.bezierCurveTo(x - 10 * k, y, x - 8 * k, y - 9 * k, x - 3.6 * k, y - 7.4 * k); g.bezierCurveTo(x - 1.4 * k, y - 6.8 * k, x, y - 5 * k, x, y - 4 * k);
  g.bezierCurveTo(x, y - 5 * k, x + 1.4 * k, y - 6.8 * k, x + 3.6 * k, y - 7.4 * k); g.bezierCurveTo(x + 8 * k, y - 9 * k, x + 10 * k, y, x, y + 7 * k); g.closePath();
  g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 1.4; g.strokeStyle = stroke; g.stroke(); }
};
function drawHearts(g, x0, y, maxW) {
  var P = ZS.Player, n = P.maxHp, step = Math.min(21, maxW / n), s = Math.min(19, step * 1.08), i, pulse = P.hp === 1 && !P.dead ? 1 + 0.12 * Math.sin(UI.t * 9) : 1, hit = P.flash > 0 || (P.inv > 0.7 && P.inv < 1.01);
  for (i = 0; i < n; i++) {
    var full = i < P.hp, x = x0 + step * i + step / 2;
    if (full) UI.heart(g, x, y, s * (i === P.hp - 1 ? pulse : 1), hit ? '#ffc2cf' : '#ff6f8f', '#b23a66'); else UI.heart(g, x, y, s, 'rgba(160,120,150,.28)', 'rgba(255,140,170,.8)');
  }
}
function drawHud(g) {
  var W = ZS.Platform.W, H = ZS.Platform.H, P = ZS.Player, G = ZS.Main.G, E = ZS.Economy, top = ZS.Platform.safeTop || 0, y0 = 8 + top;
  UI.hudBar(g, W, C.hudH + top); UI.inPanel = true;
  drawHearts(g, 8, y0 + 10, 160);
  art(g, 'wallet', 168, y0 + 2, 22, 18, { align: 'center' });
  txt(g, '' + E.coins, 192, y0 + 11, 16, '#ffd23a', 'left', true);
  if (E.autoActive()) art(g, 'glasses_round', W / 2 - 16, y0 - 2, 32, 22, { align: 'center' });
  var w = ZS.Wave, rem = w.remaining();
  txt(g, ZS.Levels.title(G.level), 12, y0 + 38, 13, '#e8f5d8', 'left', true);
  var wd = C.weapons[E.weapon];
  txt(g, wd.icon + ' 波 ' + Math.max(1, w.n) + '/' + C.level.waves + (G.phase === 'wave' ? ' · 剩 ' + rem : ' ✔'), W - 10, y0 + 38, 12, '#cfe0cc', 'right', true);
  if (!UI.modal) {
    btn(g, W - 82, y0 - 2, 36, 32, '', { id: 'pause', fill: '#b9a8f0', size: 16, cb: ZS.Main.togglePause });
    art(g, 'tablet', W - 79, y0, 30, 28, { align: 'center' });
    btn(g, W - 42, y0 - 2, 36, 32, '🔄', { id: 'restart', fill: '#ffb0c8', size: 16, cb: function () { UI.showConfirm('确定重新开始本关吗?', ZS.Main.startRun); } });
  } else { art(g, 'tablet', W - 79, y0, 30, 28, { align: 'center', alpha: 0.5 }); txt(g, '🔄', W - 24, y0 + 14, 16, '#bbb'); }
  UI.inPanel = false;
  var b = ZS.Enemies.bossAlive;
  if (b && b.alive) {
    var bw = W - 60, by = C.hudH + top + 6; rr(g, 30, by, bw, 14, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6b4a5e'; g.stroke();
    rr(g, 32, by + 2, Math.max(10, (bw - 4) * Math.max(0, b.hp / b.maxHp)), 10, 5); g.fillStyle = '#ff7a9a'; g.fill();
    txt(g, b.mid ? '👺 中BOSS' : '👹 BOSS', W / 2, by + 7.5, 10, '#fff', 'center', true);
  }
  if (w.banner > 0 && G.phase === 'wave') {
    var el = w.bannerMax - w.banner, fi = Math.min(1, el / 0.25), fo = Math.min(1, w.banner / 0.6), by2 = H * 0.27;
    if (w.n === 1) {                                              // BIG level banner: number + name + chapter
      g.globalAlpha = fo; g.fillStyle = 'rgba(150,100,200,' + (0.5 * fi).toFixed(2) + ')'; g.fillRect(0, by2 - 62, W, 150);
      g.fillStyle = w.isBoss || w.isMid ? 'rgba(255,120,140,.9)' : 'rgba(255,255,255,.9)'; g.fillRect(0, by2 - 62, W, 3); g.fillRect(0, by2 + 86, W, 3);
      var kk = 1 + (1 - fi) * 0.6; g.save(); g.translate(W / 2, by2 + 4); g.scale(kk, kk);
      txt(g, '第 ' + ZS.Levels.chapterIdx(G.level) + ' 章 · ' + ZS.Levels.chapterName(G.level), 0, -36, 13, '#cfe0cc', 'center', true);
      txt(g, '第 ' + G.level + ' 关', 0, 0, 44, '#fff', 'center', true);
      txt(g, ZS.Levels.name(G.level), 0, 44, 26, '#ffd23a', 'center', true);
      g.restore();
      txt(g, '第 1 波' + (w.isBoss ? '   ⚠️ BOSS 关' : w.isMid ? '   ⚠️ 本关有中BOSS' : ''), W / 2, by2 + 76, 13, w.isBoss || w.isMid ? '#ff8a6a' : '#cfe0cc', 'center', true);
      g.globalAlpha = 1;
    } else {
      var a = Math.min(1, w.banner / 0.6), k = 1 + (1 - Math.min(1, (2.4 - w.banner) / 0.25)) * 0.5;
      g.globalAlpha = a; g.save(); g.translate(W / 2, H * 0.28); g.scale(k, k); txt(g, '第 ' + w.n + ' 波' + (w.isBoss ? '  ⚠️ BOSS' : w.isMid ? '  ⚠️ 中BOSS' : ''), 0, 0, w.isBoss || w.isMid ? 26 : 28, w.isBoss || w.isMid ? '#ff6a4a' : '#fff', 'center', true); txt(g, ZS.Levels.title(G.level), 0, 28, 13, '#ffd23a', 'center', true); g.restore(); g.globalAlpha = 1;
    }
  }
  if (G.level === 1 && G.runTime < 10 && w.n === 1) {
    g.globalAlpha = Math.min(1, (10 - G.runTime) / 1.5) * 0.92;
    txt(g, '👈 左手摇杆:自由移动,可以跑开躲避', W / 2, H * 0.6, 14, '#fff', 'center', true);
    txt(g, '👉 右手按住拖动:朝拖动方向开火', W / 2, H * 0.6 + 22, 14, '#fff', 'center', true);
    txt(g, ZS.Economy.autoActive() ? '右手松开:自动瞄准最近的怪物' : '右手松开就不开火(自动瞄准:商店购买)', W / 2, H * 0.6 + 44, 12, '#cfe0cc');
    txt(g, '🪙 金币要走过去捡,约' + C.coin.life + '秒消失 · 右下角:技能 ↘', W / 2, H * 0.6 + 66, 12, '#cfe0cc');
    txt(g, '❤️ 只有 ' + ZS.Economy.maxHp() + ' 颗心:被碰到掉心,受伤后1秒无敌', W / 2, H * 0.6 + 88, 12, '#ffb0bc', 'center', true); g.globalAlpha = 1;
  }
  if (!UI.modal && G.phase !== 'clear') {                                          // skill buttons: bottom-right arc, out of the thumbs' way
    var pos = UI.skillPos(); skillBtn(g, 'dash', pos.dash[0], pos.dash[1]); skillBtn(g, 'jump', pos.jump[0], pos.jump[1]); skillBtn(g, 'blast', pos.blast[0], pos.blast[1]);
    drawWeaponSwitch(g);
  }
  if (G.phase === 'rest' && !UI.modal) {
    /* under the HUD, not in the bottom-left joystick zone */
    var py = C.hudH + top + 8, rw, rx, bw = 100, gap = 10, bx;
    if (b && b.alive) py = C.hudH + top + 28;
    rw = Math.min(248, W - 24); rx = (W - rw) / 2;
    rr(g, rx, py, rw, 22, 11); g.fillStyle = 'rgba(255,255,255,.82)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6b4a5e'; g.stroke();
    rr(g, rx + 2, py + 2, Math.max(10, (rw - 4) * G.restT / C.restTime), 18, 9); g.fillStyle = '#8fd0ff'; g.fill();
    txt(g, '☕ 休整 ' + G.restT.toFixed(1) + 's · 下一波更多', rx + rw / 2, py + 12, 11, '#fff', 'center', true);
    bx = (W - (bw * 2 + gap)) / 2;
    btn(g, bx, py + 28, bw, 34, '🛒 商店', { id: 'shopbtn', fill: '#c2872a', size: 14, cb: function () { ZS.Main.openShop(); } });
    btn(g, bx + bw + gap, py + 28, bw, 34, '⏭ 下一波', { id: 'skip', fill: '#2f8f4e', size: 14, cb: function () { ZS.Main.nextWave(); } });
  }
  if (G.phase === 'clear' && !UI.modal) {
    txt(g, '🎉 第 ' + G.level + ' 关通关!', W / 2, H * 0.3, 28, '#ffd23a', 'center', true);
    txt(g, '🪙 快捡地上的金币! ' + Math.max(0, G.shopDelay).toFixed(1) + 's', W / 2, H * 0.3 + 32, 15, '#fff', 'center', true);
    btn(g, W / 2 - 55, H * 0.3 + 52, 110, 34, '结算 ✔', { id: 'finish', fill: '#2f8f4e', size: 14, cb: function () { G.shopDelay = 0; } });
  }
}
/* generic shop row: title/desc left, button right */
function shopRow(g, px, pw, y, title, desc, label, enabled, fill, id, cb, hi, icon) {
  rr(g, px + 8, y, pw - 16, 46, 14); g.fillStyle = hi ? 'rgba(255,200,90,.3)' : 'rgba(255,170,205,.2)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(196,160,112,.7)'; g.stroke();
  var inset = icon && ZS.Drawn && ZS.Drawn.has(icon) ? 36 : 0;
  if (inset) art(g, icon, px + 12, y + 4, 34, 38, { align: 'center' });
  txt(g, title, px + 16 + inset, y + 15, 14, '#fff', 'left', true); txt(g, desc, px + 16 + inset, y + 34, 10.5, '#8aa08c', 'left');
  btn(g, px + pw - 108, y + 8, 94, 30, label, { id: id, enabled: enabled, fill: fill, size: 13, cb: cb });
}
function f1(x) { return (Math.round(x * 10) / 10).toString(); }
function specVal(id, l) {
  var d = C.weapons[id];
  if (id === 'pistol') return '暴击率 ' + 4 * l + '%';
  if (id === 'shotgun') return (d.pellets + ((l / 2) | 0)) + ' 弹丸';
  if (id === 'smg') return '散布 ' + Math.round(100 * (1 - 0.07 * l)) + '%';
  if (id === 'sniper') return '穿透 ' + (d.pierce + ((l / 2) | 0)) + ' 个';
  if (id === 'cannon') return '爆炸半径 ' + Math.round((d.explodeR || 46) + 2 * l);
  if (id === 'boomerang') return '同时 ' + ((d.maxFlight || 2) + ((l / 3) | 0)) + ' 个';
  if (id === 'mine') return '同时 ' + ((d.maxMines || 4) + ((l / 2) | 0)) + ' 枚';
  return '穿透 ' + (d.pierce + ((l / 2) | 0)) + ' 个';
}
function wVal(id, key, l) {
  var d = C.weapons[id], u = d.up;
  return key === 'dmg' ? f1(d.dmg * (1 + u.dmg.mul * l)) + ' 伤害' : key === 'rate' ? f1(d.rate * (1 + u.rate.mul * l)) + ' 发/秒' : specVal(id, l);
}
function drawShop(g) {
  var W = ZS.Platform.W, H = ZS.Platform.H, E = ZS.Economy, K = ZS.Skills, i, tab = UI.shopTab || 'upg';
  var ph = 430, px = 14, pw = W - 28, py = Math.max(6, (H - ph) / 2 - 6), y;
  panel(g, px, py, pw, ph);
  art(g, 'dress_purple', px + 8, py + 4, 28, 36, { align: 'center' });
  txt(g, '商店', px + 40, py + 24, 20, '#e8f5d8', 'left', true);
  art(g, 'wallet', px + pw - 96, py + 10, 26, 22, { align: 'center' });
  txt(g, '' + E.coins, px + pw - 14, py + 24, 20, '#ffd23a', 'right', true);
  var tabs = [['upg', '强化'], ['skill', '技能'], ['weapon', '武器']];
  if (ZS.IAP_ENABLED) tabs.push(['pack', '金币']);
  if (tab === 'pack' && !ZS.IAP_ENABLED) { tab = 'upg'; UI.shopTab = 'upg'; }
  var tw = (pw - 24 - (tabs.length - 1) * 6) / tabs.length;
  for (i = 0; i < tabs.length; i++) (function (t) { btn(g, px + 12 + i * (tw + 6), py + 40, tw, 30, t[1], { id: 'tab_' + t[0], fill: tab === t[0] ? '#2f8f4e' : '#34404a', size: 14, cb: function () { UI.shopTab = t[0]; } }); })(tabs[i]);
  y = py + 78;
  if (tab === 'upg') {
    for (i = 0; i < C.upgrades.length; i++) (function (u) {
      var lv = E.lv[u.id], maxed = lv >= u.max, price = E.upgradePrice(u.id), desc = u.id === 'mag' ? (lv ? '吸取范围 ' + E.magnetR() + ' → ' + (maxed ? E.magnetR() : C.coin.magBase + C.coin.magStep * lv) + ' 像素' : '无磁铁:金币要走过去捡 · 买后短距吸附') : u.id === 'hp' ? '心数 ' + E.maxHp() + ' → ' + (maxed ? E.maxHp() : E.maxHp() + 1) + ' 颗(Boss碰到 -10,中Boss -3)' : u.desc;
      shopRow(g, px, pw, y, u.icon + ' ' + u.name + '  Lv' + lv + '/' + u.max, desc, maxed ? '已满级' : '🪙 ' + price, !maxed && E.coins >= price, '#2f8f4e', 'up_' + u.id, function () { if (E.buyUpgrade(u.id)) ZS.Audio.play('buy'); }, false, u.id === 'hp' ? 'dress_pink' : 'basket');
      y += 50;
    })(C.upgrades[i]);
    txt(g, '武器的伤害/射速等升级,在「武器」页分别购买', px + pw / 2, y + 6, 11, '#7d9a80');
    txt(g, '全部永久生效 · 金币掉落约' + C.coin.life + '秒消失', px + pw / 2, y + 24, 11, '#7d9a80');
  } else if (tab === 'skill') {
    for (i = 0; i < C.skillOrder.length; i++) (function (id) {
      var d = C.skills[id], lv = K.lv(id), maxed = lv >= C.skillMax, price = K.price(id);
      shopRow(g, px, pw, y, d.icon + ' ' + d.name + '  Lv' + lv, maxed ? '已满级' : K.desc(id), maxed ? '已满级' : '🪙 ' + price, !maxed && E.coins >= price, '#2f8f4e', 'sk_up_' + id, function () { if (E.buySkill(id)) ZS.Audio.play('buy'); }, false, (ZS.Drawn && ZS.Drawn.SKILL && ZS.Drawn.SKILL[id]) || null);
      y += 50;
    })(C.skillOrder[i]);
    var A = C.autoAim, has = E.hasAuto(), on = E.autoActive();
    y += 4; rr(g, px + 8, y, pw - 16, 76, 10); g.fillStyle = 'rgba(255,214,110,.28)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,190,60,.8)'; g.stroke();
    art(g, 'glasses_round', px + 12, y + 8, 40, 28, { align: 'center' });
    txt(g, A.icon + ' ' + A.name + '  · 永久大招', px + 54, y + 17, 15, '#ffd23a', 'left', true);
    txt(g, A.desc, px + 18, y + 38, 10.5, '#d8c78a', 'left'); txt(g, has ? '已解锁 · 可随时开关' : '未购买时只能按住右半屏拖动射击', px + 18, y + 56, 10.5, '#8aa08c', 'left');
    btn(g, px + pw - 112, y + 22, 98, 32, has ? (on ? '✔ 已开启' : '已关闭') : '🪙 ' + A.price, { id: 'auto', enabled: has || E.coins >= A.price, fill: has ? (on ? '#2f8f4e' : '#5a6470') : '#c2872a', size: 13, cb: function () { if (has) E.toggleAuto(); else if (E.buyAuto()) ZS.Audio.play('buy'); } });
    txt(g, '技能按钮在游戏画面右下角 · 升级永久生效', px + pw / 2, y + 94, 11, '#7d9a80');
  } else if (tab === 'weapon') {
    var sel = UI.shopWp || E.weapon; if (!C.weapons[sel]) sel = E.weapon; UI.shopWp = sel;
    var cols = 3, cw = (pw - 24 - 12) / cols, rowH = 36, nW = C.weaponOrder.length;
    for (i = 0; i < nW; i++) (function (id) {
      var w = C.weapons[id], x = px + 12 + (i % cols) * (cw + 6), cy = y + ((i / cols) | 0) * rowH, own = !!E.owned[id], eq = E.weapon === id;
      rr(g, x, cy, cw, 32, 10); g.fillStyle = sel === id ? 'rgba(140,225,170,.4)' : 'rgba(255,170,205,.18)'; g.fill(); g.lineWidth = sel === id ? 2.2 : 1.4; g.strokeStyle = sel === id ? '#5fcf8a' : 'rgba(255,170,205,.7)'; g.stroke();
      UI.btns.push({ x: x, y: cy, w: cw, h: 32, en: true, id: 'wc_' + id, cb: function () { UI.shopWp = id; } });
      txt(g, w.icon + w.name + (eq ? '✔' : ''), x + 5, cy + 11, 10.5, '#fff', 'left', true);
      var wl = E.wl(id); txt(g, own ? '伤' + wl.dmg + ' 速' + wl.rate : '🔒🪙' + w.price, x + 5, cy + 23, 9, own ? '#9be08a' : '#c9a35a', 'left');
    })(C.weaponOrder[i]);
    y += Math.ceil(nW / cols) * rowH + 4;
    var w = C.weapons[sel], own = !!E.owned[sel], eq = E.weapon === sel, buy = !own;
    txt(g, w.icon + ' ' + w.name + ' · ' + w.desc, px + 16, y + 10, 11, '#e8f5d8', 'left', true);
    btn(g, px + pw - 108, y - 4, 94, 26, buy ? '🪙 ' + w.price + ' 解锁' : eq ? '✔ 使用中' : '装备', { id: 'wp_' + sel, enabled: buy ? E.coins >= w.price : !eq, fill: buy ? '#c2872a' : '#3a6ea8', size: 12, cb: function () { if (!buy) E.equip(sel); else if (E.buyWeapon(sel)) ZS.Audio.play('buy'); } });
    y += 26;
    var keys = ['dmg', 'rate', 'spec'];
    for (i = 0; i < 3; i++) (function (key) {
      var u = w.up[key], l = E.wl(sel)[key], maxed = l >= u.max, nm = key === 'dmg' ? '💪 伤害' : key === 'rate' ? '⏱️ 射速' : u.icon + ' ' + u.name, price = E.wPrice(sel, key);
      shopRow(g, px, pw, y, nm + '  Lv' + l + '/' + u.max, wVal(sel, key, l) + (maxed ? '  (已满级)' : '  →  ' + wVal(sel, key, l + 1)), maxed ? '已满级' : !own ? '先解锁' : '🪙 ' + price, own && !maxed && E.coins >= price, '#2f8f4e', 'wu_' + key, function () { if (E.buyW(sel, key)) ZS.Audio.play('buy'); });
      y += 44;
    })(keys[i]);
    txt(g, '每把武器单独升级 · 右下角按钮可切换 · 炮/回旋镖/地雷在本页解锁', px + pw / 2, y + 8, 10, '#7d9a80');
  } else if (tab === 'pack' && ZS.IAP_ENABLED) {
    var packs = ZS.IAP.packs(), pi;
    txt(g, '金币礼包  ·  付费购买(尚未接入)', px + pw / 2, y + 10, 12, '#8aa08c');
    y += 24;
    for (pi = 0; pi < packs.length; pi++) (function (pk) {
      shopRow(g, px, pw, y, pk.name, '+' + pk.coins + ' 金币', pk.priceLabel || '—', false, '#c2872a', 'iap_' + pk.id, function () { ZS.IAP.buy(pk.id); }, false, 'chocolate');
      y += 52;
    })(packs[pi]);
    txt(g, '支付功能尚未开放,敬请期待', px + pw / 2, y + 8, 11, '#7d9a80');
  }
  btn(g, px + 12, py + ph - 50, pw - 24, 40, '完成 ✔', { id: 'shopcont', size: 16, fill: '#2f9a50', cb: ZS.Main.closeShop });
}
function drawSettingsRows(g, y) {
  var W = ZS.Platform.W, S = ZS.Storage.data;
  txt(g, '📳 屏幕震动', 40, y + 18, 15, '#fff', 'left', true);
  btn(g, W - 150, y, 110, 36, ZS.Fx.SHAKE_NAMES[S.shake], { id: 'shake', fill: '#3a4a60', cb: function () { S.shake = (S.shake + 1) % 4; ZS.Storage.save(); ZS.Fx.shake(6); } });
  txt(g, '🔊 音效', 40, y + 66, 15, '#fff', 'left', true);
  btn(g, W - 150, y + 48, 110, 36, S.mute ? '🔇 已静音' : '🔊 开启', { id: 'mute', fill: S.mute ? '#6a3a3a' : '#2f8f4e', cb: function () { S.mute = !S.mute; ZS.Storage.save(); if (!S.mute) ZS.Audio.play('click'); } });
}
function dim(g) { var W = ZS.Platform.W, H = ZS.Platform.H; g.fillStyle = 'rgba(110,60,130,.5)'; g.fillRect(0, 0, W, H); }
function drawModals(g) {
  var W = ZS.Platform.W, H = ZS.Platform.H, m = UI.modal, G = ZS.Main.G, S = ZS.Storage.data, cx = W / 2, E = ZS.Economy;
  if (!m) return;
  dim(g);
  if (m === 'shop') { drawShop(g); return; }
  if (m === 'pause') {
    var py = H / 2 - 150; panel(g, 20, py, W - 40, 300);
    txt(g, '⏸ 暂停', cx, py + 32, 24, '#fff', 'center', true); drawSettingsRows(g, py + 60);
    btn(g, 40, py + 160, W - 80, 40, '继续游戏', { id: 'resume', fill: '#2f9a50', cb: ZS.Main.togglePause });
    btn(g, 40, py + 208, (W - 90) / 2, 40, '🔄 重新开始', { id: 'prestart', fill: '#a8642a', size: 14, cb: function () { UI.showConfirm('确定重新开始本关吗?', ZS.Main.startRun); } });
    btn(g, 50 + (W - 90) / 2, py + 208, (W - 90) / 2, 40, '🏠 主菜单', { id: 'pmenu', fill: '#3a4a60', size: 14, cb: function () { UI.showConfirm('退出本关回到主菜单?(金币已保存)', ZS.Main.toMenu); } });
  } else if (m === 'settings') {
    var sy = H / 2 - 175; panel(g, 20, sy, W - 40, 350);
    art(g, 'phone_ai', cx - 86, sy + 10, 32, 40, { align: 'center' });
    txt(g, '⚙️ 设置', cx, sy + 32, 22, '#fff', 'center', true); drawSettingsRows(g, sy + 56);
    txt(g, '💕 宠物名字', 40, sy + 168, 15, '#fff', 'left', true);
    txt(g, (ZS.Board.petName() || '还没起名'), 40, sy + 190, 13, '#c45a8c', 'left', true);
    btn(g, W - 150, sy + 166, 110, 36, '✏️ 改名字', { id: 'rename', fill: '#c45a8c', size: 13, cb: function () { ZS.Board.openName(true); } });
    txt(g, '🧸 小英雄', 40, sy + 226, 15, '#fff', 'left', true);
    txt(g, ZS.Chibi.heroOf(ZS.Chibi.selected()).name, 40, sy + 248, 13, '#c45a8c', 'left', true);
    btn(g, W - 150, sy + 224, 110, 36, '更换角色', { id: 'sethero', fill: '#c45a8c', size: 13, cb: function () { ZS.Heroes.open(false); } });
    btn(g, 40, sy + 296, W - 80, 38, '返回', { id: 'back', fill: '#3a4a60', cb: function () { UI.close(); } });
  } else if (m === 'confirm') {
    var c = UI.confirm, cy = H / 2 - 70; panel(g, 30, cy, W - 60, 140);
    txt(g, c.text, cx, cy + 46, 16, '#fff', 'center', true);
    btn(g, 50, cy + 82, (W - 120) / 2, 40, '确定', { id: 'yes', fill: '#c0452f', cb: function () { UI.confirm = null; UI.modal = null; c.yes(); } });
    btn(g, 70 + (W - 120) / 2, cy + 82, (W - 120) / 2, 40, '取消', { id: 'no', fill: '#3a4a60', cb: function () { UI.confirm = null; UI.modal = c.prev; } });
  } else if (m === 'result') {
    var r = UI.res, y = H / 2 - 196; panel(g, 24, y, W - 48, 392);
    txt(g, '挑战失败', cx, y + 30, 26, '#fff', 'center', true);
    txt(g, ZS.Levels.title(r.level) + '  ·  ' + r.wavesCleared + '/' + C.level.waves + ' 波', cx, y + 54, 13, '#8aa08c');
    txt(g, r.newRecord ? '🎉 新纪录! 金币和装备都还在' : '失败了也不怕,金币和装备都还在', cx, y + 76, 14, r.newRecord ? '#ffd23a' : '#8aa08c', 'center', true);
    var rows = [['🐾 击杀数', r.kills], ['🪙 本局捡到', '+' + r.coins + '(已存入)'], ['🔓 已通关', '第 ' + S.cleared + ' 关']], i;
    for (i = 0; i < rows.length; i++) { txt(g, rows[i][0], 50, y + 104 + i * 28, 14, '#cfe0cc', 'left'); txt(g, String(rows[i][1]), W - 50, y + 104 + i * 28, 15, '#fff', 'right', true); }
    if (r.fails > 0) {
      rr(g, 40, y + 208, W - 80, 36, 12); g.fillStyle = 'rgba(255,180,120,.28)'; g.fill();
      txt(g, '💪 再接再厉 · 本关金币掉落 +' + Math.round((r.coinMul - 1) * 100) + '%', cx, y + 226, 14, '#ff8a6a', 'center', true);
    }
    btn(g, 44, y + 254, W - 88, 48, '▶ 继续挑战本关', { id: 'again', size: 18, fill: '#2f9a50', cb: ZS.Main.startRun });
    btn(g, 44, y + 310, (W - 98) / 2, 34, '🛒 商店', { id: 'rshop', size: 14, fill: '#c2872a', cb: function () { ZS.Main.openShop(); } });
    btn(g, 54 + (W - 98) / 2, y + 310, (W - 98) / 2, 34, '🏠 主菜单', { id: 'rmenu', size: 14, fill: '#3a4a60', cb: ZS.Main.toMenu });
  } else if (m === 'victory') {
    var v = UI.res, vy = H / 2 - 188; panel(g, 24, vy, W - 48, 368);
    txt(g, '🎉 第 ' + v.level + ' 关通关!', cx, vy + 34, 26, '#ffd23a', 'center', true); txt(g, ZS.Levels.name(v.level), cx, vy + 56, 14, '#fff', 'center', true);
    txt(g, '3 波全部挡住了', cx, vy + 76, 12, '#8aa08c');
    var vr = [['🎁 通关奖励', '+' + v.reward + (v.first ? '' : '(重复通关 ×0.5)')], ['🪙 本关捡到', '+' + v.levelCoins], ['🐾 击杀数', v.kills], ['🪙 总金币', E.coins]];
    for (i = 0; i < vr.length; i++) { txt(g, vr[i][0], 50, vy + 100 + i * 30, 15, '#cfe0cc', 'left'); txt(g, String(vr[i][1]), W - 50, vy + 100 + i * 30, 16, '#fff', 'right', true); }
    rr(g, 40, vy + 202, W - 80, 48, 10); g.fillStyle = 'rgba(255,214,110,.28)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,190,60,.8)'; g.stroke();
    if (v.mile100) { txt(g, '🎉 闯过第 100 关,新的冒险开始了', cx, vy + 217, 13, '#ffd23a', 'center', true); txt(g, '下一关 · 第 ' + v.next + ' 关  ' + ZS.Levels.name(v.next), cx, vy + 236, 14, '#9be08a', 'center', true); }
    else { txt(g, '🔓 下一关 · 第 ' + v.next + ' 关' + (C.levelTag(v.next) ? '  ' + C.levelTag(v.next) : ''), cx, vy + 217, 13, '#9be08a', 'center', true); txt(g, ZS.Levels.name(v.next) + '  ·  第' + ZS.Levels.chapterIdx(v.next) + '章 ' + ZS.Levels.chapterName(v.next), cx, vy + 236, 14, '#ffd23a', 'center', true); }
    btn(g, 44, vy + 262, (W - 98) / 2, 44, '🛒 商店', { id: 'vshop', size: 15, fill: '#c2872a', cb: function () { ZS.Main.openShop(); } });
    btn(g, 54 + (W - 98) / 2, vy + 262, (W - 98) / 2, 44, '▶ 下一关', { id: 'nextlevel', size: 15, fill: '#2f9a50', cb: ZS.Main.startRun });
    btn(g, cx - 55, vy + 316, 110, 32, '🏠 主菜单', { id: 'vmenu', size: 13, fill: '#3a4a60', cb: ZS.Main.toMenu });
  } else if (m === 'levels') {
    var ch = UI.selChap || 1, LY = ZS.Levels, top = Math.max(16, H / 2 - 250), ph = Math.min(500, H - 32), base, gap = 8, cols = 5, cw, chh, n, lock, cleared, chosen, r0, c0, px, py, lab, maxCh = LY.maxOpenChapter(S.level);
    ch = Math.max(1, Math.min(maxCh, ch)); UI.selChap = ch;
    panel(g, 16, top, W - 32, ph);
    txt(g, '🗺 选关 · 刷金币', cx, top + 28, 20, '#fff', 'center', true);
    btn(g, 28, top + 48, 40, 32, '◀', { id: 'chap_prev', enabled: ch > 1, fill: '#3a4a60', size: 14, cb: function () { UI.selChap--; } });
    btn(g, W - 68, top + 48, 40, 32, '▶', { id: 'chap_next', enabled: ch < maxCh, fill: '#3a4a60', size: 14, cb: function () { UI.selChap++; } });
    txt(g, '第' + ch + '章  ' + LY.chapterName(ch * 10), cx, top + 64, 15, '#6b4a5e', 'center', true);
    base = (ch - 1) * 10; gap = 8; cw = (W - 32 - 40 - gap * 4) / 5; chh = 64;
    for (n = 1; n <= 10; n++) {
      r0 = n <= 5 ? 0 : 1; c0 = (n - 1) % 5; px = 36 + c0 * (cw + gap); py = top + 96 + r0 * (chh + 8);
      lock = base + n > S.level; cleared = base + n <= S.cleared; chosen = UI.pickLevel === base + n;
      rr(g, px, py, cw, chh, 12);
      g.fillStyle = lock ? '#efe6ee' : chosen ? '#ffe0a8' : cleared ? '#e5f8e4' : '#fff0f6'; g.fill();
      g.lineWidth = chosen ? 3 : 2; g.strokeStyle = lock ? '#d5c8d2' : chosen ? '#e8a020' : cleared ? '#7bc47a' : '#ffb3d1'; g.stroke();
      lab = 'lv_' + (base + n);
      UI.btns.push({ x: px, y: py, w: cw, h: chh, en: !lock, id: lab, cb: (function (lv, locked) { return function () { if (locked) return; UI.pickLevel = lv; }; })(base + n, lock) });
      txt(g, String(base + n), px + cw / 2, py + 18, 15, lock ? '#b9aebd' : '#6b4a5e', 'center', true, true);
      txt(g, LY.name(base + n), px + cw / 2, py + 36, 8.5, lock ? '#c4b7c0' : '#6b4a5e', 'center', true, true);
      txt(g, lock ? '🔒' : (cleared ? '✅' : '▶'), px + cw / 2, py + 52, 11, '#6b4a5e', 'center', true, true);
    }
    n = UI.pickLevel || S.level; lock = n > S.level;
    txt(g, lock ? '这一关还没解锁哦' : ((n <= S.cleared ? '🪙 已通关,再打可以刷金币' : '这是你正在挑战的关卡') + '  ·  ' + LY.title(n)), cx, top + ph - 86, 12, '#6b4a5e');
    btn(g, 28, top + ph - 68, (W - 68) / 2, 42, '返回', { id: 'lvback', fill: '#3a4a60', size: 15, cb: function () { UI.close(); } });
    btn(g, 40 + (W - 68) / 2, top + ph - 68, (W - 68) / 2, 42, lock ? '🔒 未解锁' : (n <= S.cleared ? '🪙 刷金币' : '▶ 开始挑战'), { id: 'playlevel', size: 15, fill: '#2f9a50', enabled: !lock, cb: function () { if (UI.pickLevel > S.level) return; ZS.Main.G.selLevel = UI.pickLevel; ZS.Main.startRun(); } });
  } else if (m === 'note') {
    var nt = UI.note || { title: '', body: '' }, ny = H / 2 - 90; panel(g, 24, ny, W - 48, 180);
    txt(g, nt.title, cx, ny + 36, 20, '#fff', 'center', true);
    var lines = String(nt.body || '').split('\n'), li;
    for (li = 0; li < lines.length; li++) txt(g, lines[li], cx, ny + 68 + li * 18, 13, '#6b4a5e');
    btn(g, 50, ny + 120, W - 100, 40, '好的', { id: 'noteok', fill: '#2f9a50', cb: function () { var fn = nt.ok; UI.note = null; UI.modal = nt.prev || null; if (fn) fn(); } });
  } else if (m === 'merge') {
    var mg = UI.merge, mc = (mg && mg.choice) || { local: {}, cloud: {} }, my = H / 2 - 150; panel(g, 20, my, W - 40, 300);
    txt(g, '发现两份进度~', cx, my + 32, 22, '#fff', 'center', true);
    txt(g, '通关关卡一样,选一份继续吧', cx, my + 58, 13, '#8aa08c');
    txt(g, '🐼 本地游客: 通关第 ' + (mc.local.cleared || 0) + ' 关 · ' + (mc.local.coins || 0) + ' 金币', cx, my + 96, 14, '#6b4a5e');
    txt(g, '📧 云端邮箱: 通关第 ' + (mc.cloud.cleared || 0) + ' 关 · ' + (mc.cloud.coins || 0) + ' 金币', cx, my + 122, 14, '#6b4a5e');
    txt(g, '另一份不会再保留,请看准再选', cx, my + 150, 12, '#c45a8c');
    btn(g, 32, my + 178, (W - 80) / 2, 44, '用本地的', { id: 'merge_local', fill: '#5a7ec8', size: 15, cb: function () { var fn = mg.pick; UI.merge = null; UI.modal = null; fn && fn('local'); } });
    btn(g, 48 + (W - 80) / 2, my + 178, (W - 80) / 2, 44, '用云端的', { id: 'merge_cloud', fill: '#c45a8c', size: 15, cb: function () { var fn = mg.pick; UI.merge = null; UI.modal = null; fn && fn('cloud'); } });
  } else if (m === 'namepet') {
    var nd = H / 2 - 170; panel(g, 20, nd, W - 40, 340);
    txt(g, '💕 给你的萌宠起个名字吧', cx, nd + 36, 18, '#fff', 'center', true);
    txt(g, '这个名字会戴在头顶上,也会出现在排行榜里', cx, nd + 62, 12, '#8aa08c');
    rr(g, 44, nd + 88, W - 88, 52, 16); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = ZS.Board.err ? '#e06a6a' : '#ffb3d1'; g.stroke();
    txt(g, ZS.Board.draft || '萌宠????', cx, nd + 114, 22, '#6b4a5e', 'center', true);
    UI.btns.push({ x: 44, y: nd + 88, w: W - 88, h: 52, en: true, id: 'name_edit', cb: function () { ZS.Board.editDraft(); } });
    txt(g, ZS.Board.err || '点名字可以自己改  ·  1 到 12 个字', cx, nd + 158, 12, ZS.Board.err ? '#e06a6a' : '#8aa08c');
    btn(g, 40, nd + 184, W - 80, 44, '🎲  换一个可爱的', { id: 'name_rand', size: 16, fill: '#5a7ec8', cb: function () { ZS.Board.reroll(); } });
    btn(g, 40, nd + 238, W - 80, 50, '💕  就叫这个', { id: 'name_ok', size: 18, fill: '#2f9a50', cb: function () { ZS.Board.confirmName(); } });
    if (ZS.Board.fromSettings) btn(g, cx - 50, nd + 296, 100, 30, '取消', { id: 'name_cancel', size: 13, fill: '#3a4a60', cb: function () { UI.modal = 'settings'; } });
  } else if (m === 'board') {
    var bd = ZS.Board, topb = Math.max(12, H / 2 - 250), phb = Math.min(520, H - 24), rows, ri, ry, rec, mine, page, pages, per = 7, start, boardLive = !!(bd.list && bd.list.length) || bd.preview, boardMsg = bd.status || '';
    panel(g, 16, topb, W - 32, phb);
    art(g, 'tablet2', cx - 96, topb + 8, 30, 38, { align: 'center' });
    txt(g, '🏆 排行榜', cx, topb + 28, 22, '#fff', 'center', true);
    btn(g, 28, topb + 48, (W - 72) / 2, 32, '总榜', { id: 'tab_all', size: 14, fill: bd.tab === 'all' ? '#c45a8c' : '#3a4a60', cb: function () { bd.tab = 'all'; } });
    btn(g, 44 + (W - 72) / 2, topb + 48, (W - 72) / 2, 32, '我的', { id: 'tab_me', size: 14, fill: bd.tab === 'me' ? '#c45a8c' : '#3a4a60', cb: function () { bd.tab = 'me'; } });
    if (bd.preview) { rr(g, 36, topb + 88, W - 72, 22, 8); g.fillStyle = 'rgba(255,210,80,.4)'; g.fill(); txt(g, '⚠️ 测试预览 · 不是真实排名', cx, topb + 99, 11, '#b07000', 'center', true); }
    mine = bd.mine || bd.myRecord();
    if (bd.tab === 'all' && !boardLive) {
      txt(g, boardMsg === '加载中…' ? '加载中…' : (boardMsg || '暂时还没有人上榜'), cx, topb + 150, 22, '#c45a8c', 'center', true);
      txt(g, boardMsg === '暂时连不上排行榜' ? '先记下你的小成绩,连上后再和大家比' : '通关以后就会出现在这里啦', cx, topb + 180, 13, '#8aa08c');
      rr(g, 40, topb + 210, W - 80, 90, 16); g.fillStyle = 'rgba(255,200,220,.35)'; g.fill();
      txt(g, '🐼 ' + (mine.name || '萌宠'), cx, topb + 236, 18, '#6b4a5e', 'center', true);
      txt(g, '最高通关  第 ' + (mine.maxLevel || 0) + ' 关', cx, topb + 266, 16, '#c45a8c', 'center', true);
    } else if (bd.tab === 'me') {
      txt(g, '🐼 ' + (mine.name || '萌宠'), cx, topb + 130, 22, '#6b4a5e', 'center', true);
      txt(g, '最高通关  第 ' + (mine.maxLevel || 0) + ' 关', cx, topb + 164, 16, '#c45a8c', 'center', true);
      txt(g, mine.rank ? ('当前名次  第 ' + mine.rank + ' 名') : '暂时还没进入总榜前 100', cx, topb + 196, 14, '#8aa08c');
    } else {
      UI.boardPage = UI.boardPage || 0;
      rows = bd.list || []; pages = Math.max(1, Math.ceil(rows.length / per)); if (UI.boardPage >= pages) UI.boardPage = pages - 1;
      start = UI.boardPage * per;
      txt(g, '按最高通关关卡排名 · 同关看谁先打过', cx, topb + (bd.preview ? 118 : 92), 11, '#8aa08c');
      for (ri = 0; ri < per; ri++) {
        rec = rows[start + ri]; ry = topb + (bd.preview ? 132 : 108) + ri * 36;
        if (!rec) continue;
        rr(g, 28, ry, W - 56, 32, 10); g.fillStyle = rec.me ? 'rgba(255,210,120,.55)' : (ri % 2 ? 'rgba(255,240,246,.8)' : 'rgba(255,255,255,.7)'); g.fill();
        txt(g, (start + ri + 1) + '.', 44, ry + 16, 13, '#6b4a5e', 'left', true);
        txt(g, rec.name, 72, ry + 16, 14, rec.me ? '#c45a8c' : '#6b4a5e', 'left', true);
        txt(g, '第' + rec.maxLevel + '关', W - 44, ry + 16, 13, '#6b4a5e', 'right', true);
      }
      if (pages > 1) {
        btn(g, 40, topb + phb - 86, 70, 28, '◀', { id: 'board_prev', enabled: UI.boardPage > 0, fill: '#3a4a60', size: 13, cb: function () { UI.boardPage--; } });
        txt(g, (UI.boardPage + 1) + '/' + pages, cx, topb + phb - 72, 12, '#8aa08c');
        btn(g, W - 110, topb + phb - 86, 70, 28, '▶', { id: 'board_next', enabled: UI.boardPage < pages - 1, fill: '#3a4a60', size: 13, cb: function () { UI.boardPage++; } });
      }
    }
    mine = mine || bd.myRecord();
    txt(g, '我 · ' + (mine.name || '萌宠') + '  ·  通关第 ' + (mine.maxLevel || 0) + ' 关' + (mine.rank ? '  ·  第' + mine.rank + '名' : ''), cx, topb + phb - 48, 12, '#6b4a5e');
    btn(g, 40, topb + phb - 36, W - 80, 28, '返回', { id: 'board_back', size: 14, fill: '#3a4a60', cb: function () { bd.preview = false; UI.close(); } });
  } else if (m === 'heroes') {
    var rs = ZS.Chibi.ROSTER, pick = UI.heroPick || ZS.Chibi.selected(), def = ZS.Chibi.heroOf(pick), many = rs.length > 8;
    var hy = Math.max(6, H / 2 - (many ? 280 : 250)), ph = Math.min(many ? 560 : 520, H - 12), i, tw, rows, big, bw, bh, bob, sc;
    panel(g, 16, hy, W - 32, ph);
    art(g, 'frame', 22, hy + 8, 48, 62, { align: 'center' });
    txt(g, UI.heroFirst ? '🧸 选一个小英雄吧' : '🧸 更换小英雄', cx, hy + 24, 18, '#fff', 'center', true);
    txt(g, '全都可免费使用,外观不同,能力完全一样', cx, hy + 44, 11, '#8aa08c');
    sc = many ? 1.55 : 2.15;
    big = ZS.Sprites.img['hero_' + def.id + '_big']; bw = ZS.Chibi.HERO.w * sc; bh = ZS.Chibi.HERO.h * sc; bob = Math.sin(UI.t * 3.2) * 3;
    if (big) g.drawImage(big, cx - bw / 2, hy + 48 + bob, bw, bh);
    if (ZS.Board && ZS.Board.petName()) UI.petTag(g, cx, hy + 56 + bob + 20, ZS.Board.petName(), 0.95);
    btn(g, 22, hy + 100, 36, 40, '◀', { id: 'hero_prev', fill: '#3a4a60', size: 16, cb: function () { var k = 0; for (i = 0; i < rs.length; i++) if (rs[i].id === pick) k = i; UI.heroPick = rs[(k + rs.length - 1) % rs.length].id; } });
    btn(g, W - 58, hy + 100, 36, 40, '▶', { id: 'hero_next', fill: '#3a4a60', size: 16, cb: function () { var k = 0; for (i = 0; i < rs.length; i++) if (rs[i].id === pick) k = i; UI.heroPick = rs[(k + 1) % rs.length].id; } });
    txt(g, def.name, cx, hy + 50 + bh + 6, 16, '#6b4a5e', 'center', true);
    txt(g, def.blurb, cx, hy + 50 + bh + 22, 11, '#8aa08c');
    tw = (W - 60) / 4; rows = hy + 50 + bh + 34;
    for (i = 0; i < rs.length; i++) (function (h, col, row) {
      var x = 22 + col * (tw + 4), y = rows + row * 50, on = pick === h.id, sp = ZS.Sprites.img['hero_' + h.id + '_big'];
      rr(g, x, y, tw, 46, 10); g.fillStyle = on ? 'rgba(255,214,110,.55)' : 'rgba(255,170,205,.2)'; g.fill();
      g.lineWidth = on ? 2.6 : 1.5; g.strokeStyle = on ? '#e8a020' : 'rgba(196,160,112,.7)'; g.stroke();
      if (sp) g.drawImage(sp, x + tw / 2 - 16, y + 1, 32, 38);
      UI.btns.push({ x: x, y: y, w: tw, h: 46, en: true, id: 'hc_' + h.id, cb: function () { ZS.Heroes.preview(h.id); } });
    })(rs[i], i % 4, (i / 4) | 0);
    btn(g, 40, hy + ph - 78, W - 80, 40, '💕  选择', { id: 'hero_ok', size: 17, fill: '#2f9a50', cb: function () { ZS.Heroes.confirm(); } });
    if (!UI.heroFirst) btn(g, cx - 50, hy + ph - 34, 100, 24, '返回', { id: 'hero_back', size: 13, fill: '#3a4a60', cb: function () { ZS.Heroes.close(); } });
  } else if (m === 'lineup') {
    var Lr = ZS.Chibi.ROSTER, Li, Lx, Ly, Lw = (W - 36) / 4, Lh, Lsp, Lsc, Lrows = Math.ceil(Lr.length / 4);
    Lh = Math.min(190, (H - 86) / Lrows); Lsc = Math.min(1.5, (Lh - 28) / ZS.Chibi.HERO.h);
    g.fillStyle = '#f6edd8'; g.fillRect(0, 0, W, H);
    if (ZS.Drawn && ZS.Drawn.has('paper')) { g.globalAlpha = 0.7; ZS.Drawn.paper(g, 0, 0, W, H); g.globalAlpha = 1; }
    txt(g, '梦幻萌宠大作战 · 小英雄图鉴', cx, 26, 16, '#6b4a5e', 'center', true);
    for (Li = 0; Li < Lr.length; Li++) {
      Lx = 10 + (Li % 4) * Lw; Ly = 42 + ((Li / 4) | 0) * Lh; Lsp = ZS.Sprites.img['hero_' + Lr[Li].id + '_big'];
      if (Lsp) g.drawImage(Lsp, Lx + Lw / 2 - ZS.Chibi.HERO.w * Lsc / 2, Ly, ZS.Chibi.HERO.w * Lsc, ZS.Chibi.HERO.h * Lsc);
      txt(g, Lr[Li].name, Lx + Lw / 2, Ly + ZS.Chibi.HERO.h * Lsc + 14, 11, '#6b4a5e', 'center', true);
    }
    btn(g, cx - 50, H - 38, 100, 28, '返回', { id: 'lineup_back', size: 13, fill: '#3a4a60', cb: function () { UI.close(); } });
  } else if (m === 'gallery') {
    var cat = (ZS.Drawn && ZS.Drawn.catalog()) || [], per = 12, pages, start, gi, gx, gy, gw, gh, rec, gpg;
    pages = Math.max(1, Math.ceil(cat.length / per));
    if (UI.galPage == null) UI.galPage = 0;
    if (UI.galPage > pages - 1) UI.galPage = pages - 1;
    gpg = UI.galPage;
    start = gpg * per;
    panel(g, 10, 8, W - 20, H - 16);
    txt(g, '🖼 画册', cx, 32, 20, '#fff', 'center', true);
    txt(g, '原创绘画 · David', cx, 52, 13, '#c45a8c', 'center', true);
    gw = (W - 48) / 4; gh = Math.min(168, Math.max(100, (H - 150) / 3));
    for (gi = 0; gi < per; gi++) {
      rec = cat[start + gi]; if (!rec) continue;
      gx = 18 + (gi % 4) * (gw + 4); gy = 68 + ((gi / 4) | 0) * (gh + 8);
      rr(g, gx, gy, gw, gh, 10); g.fillStyle = 'rgba(255,250,235,.85)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#c4a070'; g.stroke();
      art(g, rec.id, gx + 4, gy + 2, gw - 8, gh - 22, { align: 'center' });
      txt(g, rec.name, gx + gw / 2, gy + gh - 10, 9, '#6b4a5e', 'center', true);
    }
    btn(g, 18, H - 50, 70, 28, '◀', { id: 'gal_prev', enabled: gpg > 0, fill: '#3a4a60', size: 13, cb: function () { if (UI.galPage > 0) UI.galPage--; } });
    txt(g, (gpg + 1) + '/' + pages, cx, H - 36, 12, '#8aa08c');
    btn(g, W - 88, H - 50, 70, 28, '▶', { id: 'gal_next', enabled: gpg < pages - 1, fill: '#3a4a60', size: 13, cb: function () { if (UI.galPage < pages - 1) UI.galPage++; } });
    btn(g, cx - 50, H - 50, 100, 28, '返回', { id: 'gal_back', size: 13, fill: '#3a4a60', cb: function () { UI.close(); } });
  }
}
UI.draw = function (g) {
  UI.btns.length = 0; UI.inPanel = false;
  var G = ZS.Main.G;
  if (G.phase === 'menu') drawMenu(g); else drawHud(g);
  drawModals(g);
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
