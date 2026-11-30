/* world.js — arena (2x screen) + smooth follow camera. All gameplay is in world coords; UI/joystick in screen coords. */
(function (root) {
var ZS = root.ZS, U = ZS.U;
var Wd = ZS.World = {
  w: 720, h: 1120, cx: 0, cy: 0,
  resize: function () {
    var P = ZS.Platform; Wd.w = P.W * ZS.CFG.worldScale; Wd.h = P.H * ZS.CFG.worldScale;
  },
  target: function () {
    var P = ZS.Platform, p = ZS.Player;
    return [U.clamp(p.x - P.W / 2, 0, Wd.w - P.W), U.clamp(p.y - P.H / 2, 0, Wd.h - P.H)];
  },
  snap: function () { var t = Wd.target(); Wd.cx = t[0]; Wd.cy = t[1]; },
  update: function (dt) {
    var t = Wd.target(), k = 1 - Math.exp(-12 * dt);
    Wd.cx += (t[0] - Wd.cx) * k; Wd.cy += (t[1] - Wd.cy) * k;
  },
  onScreen: function (x, y, m) { var P = ZS.Platform; m = m || 0; return x > Wd.cx - m && x < Wd.cx + P.W + m && y > Wd.cy - m && y < Wd.cy + P.H + m; }
};
ZS.Platform.onResize(function () { if (ZS.Player) Wd.resize(); });
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
