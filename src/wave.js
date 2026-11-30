/* wave.js — a LEVEL has 3 waves; each wave is bigger than the last and enemies trickle in (spawn interval + soft alive cap).
   Boss spawns at the end of wave 3 on every 3rd level. */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U;
var W = ZS.Wave = {
  level: 1, n: 0, queue: 0, bossLate: false, late: null, isMid: false, timer: 0, total: 0, active: false, banner: 0, bannerMax: 2.4, bannerText: '', isBoss: false, tmp: { x: 0, y: 0 }, portals: [], exit: null,
  reset: function () { W.n = 0; W.queue = 0; W.bossLate = false; W.late = null; W.active = false; W.banner = 0; W.portals = []; W.exit = null; },
  openPortal: function (x, y, kind, life) { W.portals.push({ x: x, y: y, kind: kind || 'spawn', t: 0, life: life || 0.8 }); },
  start: function (L, n) {
    W.level = L; W.n = n; W.queue = C.waveCount(L, n); W.total = W.queue; W.isBoss = n === C.level.waves && C.isBossLevel(L); W.isMid = !W.isBoss && C.midWave(L) === n; W.late = W.isBoss ? 'boss' : W.isMid ? 'mid' : null; W.bossLate = !!W.late; W.timer = 1.2; W.active = true;
    W.bannerMax = W.banner = n === 1 ? 3.4 : 2.4; W.bannerText = '第 ' + L + ' 关 · 第 ' + n + ' 波' + (W.isBoss ? '  ⚠️ BOSS' : W.isMid ? '  ⚠️ 中BOSS' : '');
    W.exit = null;
    ZS.Audio.play(W.isBoss || W.isMid ? 'boss' : 'wave');
  },
  remaining: function () { return W.queue + (W.bossLate ? 1 : 0) + ZS.Enemies.count(); },
  pickType: function () {
    var L = W.level, n = W.n;
    var wf = (L >= 2 || n === 3) ? (L >= 2 ? 20 + Math.min(20, L * 3) : 12) : 0, wt = L >= 3 ? 8 + Math.min(22, L * 3) : (L === 2 && n === 3 ? 8 : 0), wr = C.runnerWeight(L) * (n === 1 ? 0.6 : 1), r = Math.random() * (100 + wf + wt + wr);
    return r < 100 ? 'normal' : r < 100 + wf ? 'fast' : r < 100 + wf + wt ? 'tank' : 'runner';
  },
  /* spawn just outside the camera view (so zombies "pour in" from the screen edges) */
  spawnPos: function (out) {
    var P = ZS.Platform, Wd = ZS.World, pl = ZS.Player, x, y, k, side, m = 28;
    for (k = 0; k < 8; k++) {
      side = (Math.random() * 4) | 0;
      if (side === 0) { x = Wd.cx + U.rnd(0, P.W); y = Wd.cy - m; } else if (side === 1) { x = Wd.cx + P.W + m; y = Wd.cy + U.rnd(0, P.H); }
      else if (side === 2) { x = Wd.cx + U.rnd(0, P.W); y = Wd.cy + P.H + m; } else { x = Wd.cx - m; y = Wd.cy + U.rnd(0, P.H); }
      if ((x - pl.x) * (x - pl.x) + (y - pl.y) * (y - pl.y) > 150 * 150) break;
    }
    out.x = x; out.y = y;
  },
  update: function (dt) {
    if (!W.active) return;
    W.banner -= dt;
    var E = ZS.Enemies, L = W.level, n = W.n, cap = C.aliveCap(L, n), interval = C.spawnInterval(L, n), group = L >= 6 ? 2 : 1;
    W.timer -= dt;
    if (W.timer <= 0 && W.queue > 0 && E.count() < cap) {
      for (var g = 0; g < group && W.queue > 0 && E.count() < cap + 1; g++) { W.spawnPos(W.tmp); W.openPortal(W.tmp.x, W.tmp.y, 'spawn', 0.7); E.spawn(W.pickType(), L, n, W.tmp.x, W.tmp.y); W.queue--; }
      W.timer = interval * U.rnd(0.8, 1.2);
    }
    if (W.queue === 0 && W.bossLate && W.timer <= 0) { W.spawnPos(W.tmp); W.openPortal(W.tmp.x, W.tmp.y, W.late === 'mid' ? 'mid' : 'boss', 1.5); E.spawn(W.late === 'mid' ? 'mid' : 'boss', L, n, W.tmp.x, W.tmp.y); W.bossLate = false; ZS.Audio.play('boss'); ZS.Fx.shake(6); }
    if (W.timer < -1) W.timer = 0;
    var i, po;
    for (i = W.portals.length - 1; i >= 0; i--) { po = W.portals[i]; po.t += dt; if (po.t >= po.life) W.portals.splice(i, 1); }
    if (W.queue === 0 && !W.bossLate && E.count() === 0) { W.active = false; ZS.Main.onWaveClear(); }
  },
  drawPortals: function (g) {
    var D = ZS.Drawn, i, p, k, s, a, G = ZS.Main && ZS.Main.G;
    if (!D || !D.has('portal')) return;
    for (i = 0; i < W.portals.length; i++) {
      p = W.portals[i]; k = p.t / p.life; a = k < 0.2 ? k / 0.2 : (k > 0.7 ? (1 - k) / 0.3 : 1); s = (p.kind === 'boss' ? 78 : p.kind === 'mid' ? 64 : 48) * (0.85 + 0.2 * Math.sin((p.t + i) * 8));
      D.contain(g, 'portal', p.x - s / 2, p.y - s / 2, s, s, { align: 'center', alpha: 0.35 + 0.65 * a, rot: p.t * 1.8 });
    }
    if (G && G.phase === 'clear') {
      if (!W.exit) W.exit = { x: ZS.World.w / 2, y: ZS.World.h / 2 - 20 };
      s = 70 + Math.sin((ZS.Platform.now() / 1000) * 4) * 6;
      D.contain(g, 'portal', W.exit.x - s / 2, W.exit.y - s / 2, s, s, { align: 'center', rot: ZS.Platform.now() / 400 });
    }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
