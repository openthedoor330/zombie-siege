/* input.js — left half: floating virtual joystick (move); right half: drag to aim (twin-stick, relative drag).
   Keyboard WASD/arrows + mouse also work on desktop. UI taps are routed to ZS.UI first. */
(function (root) {
var ZS = root.ZS, R = 46;                       // joystick radius
var I = ZS.Input = {
  enabled: false, moveX: 0, moveY: 0, aimActive: false, aimAngle: -Math.PI / 2,
  mv: null, aim: null, keys: {}, roles: {},
  reset: function () { I.mv = null; I.aim = null; I.roles = {}; I.moveX = I.moveY = 0; I.aimActive = false; },
  getMove: function () {
    var x = I.moveX, y = I.moveY, k = I.keys;
    var kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), ky = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    if (kx || ky) { var l = Math.sqrt(kx * kx + ky * ky); x = kx / l; y = ky / l; }
    return { x: x, y: y };
  },
  start: function (id, x, y) {
    if (ZS.UI.tap(x, y)) { I.roles[id] = 'ui'; return; }
    if (!I.enabled) return;
    if (x < ZS.Platform.W / 2) { if (!I.mv) { I.mv = { id: id, ox: x, oy: y, x: x, y: y }; I.roles[id] = 'mv'; } }
    else if (!I.aim) { I.aim = { id: id, ox: x, oy: y, x: x, y: y }; I.roles[id] = 'aim'; I.aimActive = true; var P = ZS.Player; I.aimAngle = P.aim; I.upd(); }
  },
  move: function (id, x, y) {
    var r = I.roles[id];
    if (r === 'mv') { I.mv.x = x; I.mv.y = y; I.upd(); }
    else if (r === 'aim') { I.aim.x = x; I.aim.y = y; I.upd(); }
  },
  end: function (id) {
    var r = I.roles[id]; delete I.roles[id];
    if (r === 'mv') { I.mv = null; I.moveX = I.moveY = 0; }
    else if (r === 'aim') { I.aim = null; I.aimActive = false; }
  },
  upd: function () {
    var m = I.mv;
    if (m) { var dx = m.x - m.ox, dy = m.y - m.oy, d = Math.sqrt(dx * dx + dy * dy); if (d > R) { m.ox = m.x - dx / d * R; m.oy = m.y - dy / d * R; dx = m.x - m.ox; dy = m.y - m.oy; d = R; } var k = d < 6 ? 0 : Math.min(1, d / R); I.moveX = d ? dx / d * k : 0; I.moveY = d ? dy / d * k : 0; }
    var a = I.aim;
    if (a) { var ax = a.x - a.ox, ay = a.y - a.oy, ad = Math.sqrt(ax * ax + ay * ay); if (ad > 56) { a.ox = a.x - ax / ad * 56; a.oy = a.y - ay / ad * 56; ax = a.x - a.ox; ay = a.y - a.oy; ad = 56; } if (ad > 8) I.aimAngle = Math.atan2(ay, ax); }
  },
  draw: function (g) {
    var m = I.mv, a = I.aim, i;
    if (m) {
      g.globalAlpha = 0.5; g.beginPath(); g.arc(m.ox, m.oy, R, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      g.beginPath(); g.arc(m.x, m.y, 18, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.globalAlpha = 1;
    }
    if (a) {
      g.globalAlpha = 0.55; g.beginPath(); g.arc(a.ox, a.oy, 40, 0, 6.2832); g.fillStyle = 'rgba(255,90,70,.14)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ff7a5c'; g.stroke();
      g.beginPath(); g.arc(a.x, a.y, 16, 0, 6.2832); g.fillStyle = 'rgba(255,120,90,.6)'; g.fill(); g.globalAlpha = 1;
    }
  }
};
ZS.Platform.onKey(function (code, down) {
  I.keys[code] = down;
  if (!down) return;
  if (code === 'Escape') ZS.Main.togglePause();
  else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') ZS.Skills.use('dash');
  else if (code === 'Space' || code === 'KeyK') ZS.Skills.use('jump');
  else if (code === 'KeyE' || code === 'KeyL') ZS.Skills.use('blast');
  else if (code === 'KeyQ') ZS.Economy.cycle();
});
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
