/* main.js — game state machine, levels (3 waves each), main loop, debug hooks. Platform-independent. */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U;
var G = { phase: 'menu', level: 1, selLevel: 1, kills: 0, runTime: 0, restT: 0, shopDelay: 0, revived: false, saveT: 0 };
var perf = { work: [], ivl: [], i: 0 };
var M = ZS.Main = {
  G: G,
  booted: false,
  init: function () {
    var P = ZS.Platform, boot = function () {
      P.init(); ZS.Storage.load(); ZS.Account.init(); ZS.Economy.sync(); ZS.Sprites.build(); ZS.World.resize();
      P.onTouch({ start: ZS.Input.start, move: ZS.Input.move, end: ZS.Input.end });
      P.onHide(function () { ZS.Storage.flush(); ZS.Account.flushCloud(); if ((G.phase === 'wave' || G.phase === 'rest') && !ZS.UI.modal) ZS.UI.open('pause'); });
      G.selLevel = ZS.Storage.data.level;
      M.resetWorld();
      if (ZS.Account.started) { if (ZS.Board && !ZS.Board.named()) ZS.Board.openName(false); else if (!ZS.Storage.data.heroPicked && ZS.Heroes) ZS.Heroes.open(true); }
      M.last = P.now(); M.booted = true; P.raf(M.frame);
    };
    if (ZS.Drawn && !ZS.Drawn.ready) ZS.Drawn.whenReady(boot); else boot();
  },
  resetWorld: function () {
    ZS.Economy.reset(); ZS.Player.reset(); ZS.Weapon.reset(); ZS.Enemies.reset(); ZS.Wave.reset(); ZS.Skills.reset(); ZS.Fx.clear(); ZS.Input.reset();
    G.kills = 0; G.runTime = 0; G.revived = false; G.failCounted = false; G.restT = 0; G.shopDelay = 0;
  },
  openLevels: function () { ZS.UI.selChap = ZS.Levels.chapterIdx(G.selLevel || ZS.Storage.data.level); ZS.UI.pickLevel = G.selLevel; ZS.UI.open('levels'); },
  startRun: function () {
    var S = ZS.Storage.data;
    if (!ZS.Account.started) ZS.Account.loginGuest();
    ZS.UI.modal = null; ZS.UI.confirm = null; G.selLevel = U.clamp(G.selLevel, 1, S.level); G.level = G.selLevel; M.resetWorld();
    G.phase = 'wave'; ZS.Wave.start(G.level, 1);
  },
  toMenu: function () { ZS.UI.modal = null; ZS.UI.confirm = null; ZS.Storage.flush(); M.resetWorld(); G.phase = 'menu'; G.selLevel = U.clamp(G.selLevel, 1, ZS.Storage.data.level); },
  togglePause: function () {
    if (G.phase !== 'wave' && G.phase !== 'rest') return;
    if (ZS.UI.modal === 'pause') ZS.UI.close(); else if (!ZS.UI.modal) ZS.UI.open('pause');
  },
  /* ---- shop (from menu, rest, victory, result) ---- */
  openShop: function (tab) { ZS.UI.shopPrev = ZS.UI.modal; ZS.UI.shopTab = tab || ZS.UI.shopTab || 'upg'; ZS.UI.open('shop'); },
  closeShop: function () { ZS.UI.modal = ZS.UI.shopPrev || null; ZS.UI.shopPrev = null; ZS.Storage.flush(); },
  onWaveClear: function () {
    var E = ZS.Economy, P = ZS.Player;
    ZS.Fx.text(P.x, P.y - 30, '第 ' + ZS.Wave.n + ' 波完成!', '#9be08a', 18); ZS.Audio.play('clear');
    if (ZS.Wave.n < C.level.waves) {
      G.phase = 'rest'; G.restT = C.restTime; P.hp = Math.min(P.maxHp, P.hp + C.hearts.restHeal);
    } else { G.phase = 'clear'; G.shopDelay = C.clearCollect; }
  },
  nextWave: function () { ZS.UI.modal = null; G.phase = 'wave'; ZS.Wave.start(G.level, ZS.Wave.n + 1); },
  /* all 3 waves cleared -> victory, coin reward, unlock + save next level */
  onLevelClear: function () {
    var S = ZS.Storage.data, E = ZS.Economy, L = G.level, first = L > S.cleared, reward = Math.round(C.levelReward(L) * (first ? 1 : C.level.replayMul));
    E.add(reward); E.levelCoins += reward;
    if (L > S.cleared) { S.cleared = L; S.reachedAt = Date.now(); }
    if (L + 1 > S.level) S.level = L + 1;
    S.bestLevel = Math.max(S.bestLevel, L); G.selLevel = S.level;
    ZS.Account.resetFails(L);
    ZS.Storage.submit((L - 1) * C.level.waves + C.level.waves, G.kills, L);       // saves everything
    if (first && ZS.Board) ZS.Board.report();
    ZS.Account.flushCloud();
    ZS.UI.res = { level: L, reward: reward, first: first, levelCoins: E.levelCoins, kills: G.kills, next: L + 1, last: false, mile100: L === 100 && first };
    ZS.Player.hp = ZS.Player.maxHp; ZS.UI.open('victory');
  },
  onDeath: function () {
    ZS.Input.reset(); ZS.Audio.play('die'); ZS.Fx.burst(ZS.Player.x, ZS.Player.y, 30, '#c33', 220); ZS.Fx.shake(12); ZS.Storage.flush();
    M.showResult();
  },
  showResult: function () {
    var S = ZS.Storage, L = G.level, wc = Math.max(0, ZS.Wave.n - 1), nr, bonus;
    G.selLevel = L;                                                 // stay on the failed level
    if (!G.failCounted) { ZS.Account.recordFail(L); G.failCounted = true; }
    nr = S.submit((L - 1) * C.level.waves + wc, G.kills, L);        // coins already in Storage (picked up are kept)
    ZS.Storage.flush(); ZS.Account.flushCloud();
    bonus = ZS.Account.failCount(L);
    ZS.UI.res = { level: L, wavesCleared: wc, kills: G.kills, coins: ZS.Economy.runCoins, newRecord: nr, bestWaves: S.data.bestWaves, bestKills: S.data.bestKills, bestLevel: S.data.bestLevel, fails: bonus, coinMul: ZS.Account.coinMul(L) };
    ZS.UI.open('result');
  },
  update: function (dt) {
    var UIm = ZS.UI; UIm.update(dt);
    G.saveT += dt; if (G.saveT > 2) { G.saveT = 0; ZS.Storage.flush(); }
    var run = (G.phase === 'wave' || G.phase === 'rest' || G.phase === 'clear') && !UIm.modal;
    ZS.Input.enabled = run;
    if (!run) return;
    G.runTime += dt;
    if (G.phase === 'wave') ZS.Wave.update(dt);
    ZS.Player.update(dt); ZS.World.update(dt); ZS.Weapon.update(dt);
    ZS.Enemies.rebuild(); ZS.Enemies.update(dt); ZS.Weapon.updateBullets(dt); ZS.Enemies.compact();
    ZS.Economy.update(dt); ZS.Fx.update(dt);
    if (G.phase === 'rest') { G.restT -= dt; if (G.restT <= 0) M.nextWave(); }
    else if (G.phase === 'clear') { G.shopDelay -= dt; if (G.shopDelay <= 0) M.onLevelClear(); }
  },
  render: function () {
    var P = ZS.Platform, g = P.ctx, W = P.W, H = P.H, F = ZS.Fx, Wd = ZS.World;
    P.beginFrame();
    if (G.phase === 'menu') { ZS.UI.draw(g); return; }
    g.fillStyle = '#e8d5b0'; g.fillRect(0, 0, W, H);
    var shk = !ZS.UI.modal;
    g.save(); g.translate(-Math.round((Wd.cx - (shk ? F.sx : 0)) * P.scale) / P.scale, -Math.round((Wd.cy - (shk ? F.sy : 0)) * P.scale) / P.scale);
    ZS.Scenes.ensure(G.level); ZS.Scenes.draw(g, Wd.cx, Wd.cy, W, H); ZS.Scenes.drawFx(g, Wd.cx, Wd.cy, W, H);
    if (ZS.Wave.drawPortals) ZS.Wave.drawPortals(g);
    ZS.Economy.draw(g); ZS.Economy.drawHearts(g); ZS.Weapon.draw(g);
    var pl = ZS.Player, tg = pl.target;
    if (!pl.dead) {
      if (pl.aiming || tg) { g.setLineDash([4, 6]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(pl.x, pl.y); g.lineTo(pl.x + Math.cos(pl.aim) * 120, pl.y + Math.sin(pl.aim) * 120); g.stroke(); g.setLineDash([]); }
      if (tg && tg.alive && !pl.aiming) { g.strokeStyle = 'rgba(255,80,60,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(tg.x, tg.y, tg.r + 4, 0, 6.2832); g.stroke(); }
    }
    F.drawRings(g); ZS.Enemies.draw(g, G.runTime); pl.draw(g); F.drawParts(g); F.drawTexts(g);
    g.restore();
    g.drawImage(ZS.Scenes.vig, 0, 0, W, H);
    if (F.hurt > 0 && !ZS.UI.modal) { g.strokeStyle = 'rgba(230,20,20,' + (F.hurt * 0.55).toFixed(2) + ')'; g.lineWidth = 22; g.strokeRect(0, 0, W, H); }
    ZS.Input.draw(g);
    ZS.UI.draw(g);
  },
  frame: function () {
    var P = ZS.Platform, t0 = P.now(), raw = (t0 - M.last) / 1000; M.last = t0;
    var dt = Math.min(raw, 1 / 30);
    M.update(dt); M.render();
    var i = perf.i++ % 600; perf.work[i] = P.now() - t0; perf.ivl[i] = raw * 1000;
    P.raf(M.frame);
  },
  perfReset: function () { perf.work = []; perf.ivl = []; perf.i = 0; },
  perfStats: function () {
    function st(a) { var b = a.slice().sort(function (x, y) { return x - y; }), s = 0; for (var i = 0; i < b.length; i++) s += b[i]; return { n: b.length, avg: s / b.length, p95: b[Math.floor(b.length * 0.95)], max: b[b.length - 1] }; }
    return { work: st(perf.work), interval: st(perf.ivl) };
  }
};
/* ---- debug / test hooks ---- */
ZS.debug = {
  god: function (b) { ZS.Player.god = !!b; },
  addCoins: function (n) { ZS.Economy.add(n); },
  startLevel: function (L, w) {
    ZS.Storage.data.level = Math.max(ZS.Storage.data.level, L); G.selLevel = L; M.startRun(); ZS.Enemies.reset(); if (w && w > 1) ZS.Wave.start(L, w);
  },
  spawn: function (n, type, cap) {
    if (cap) C.maxAlive = cap; var t = {}; for (var i = 0; i < n; i++) { ZS.Wave.spawnPos(t); ZS.Enemies.spawn(type || 'normal', Math.max(1, ZS.Wave.level), Math.max(1, ZS.Wave.n), t.x, t.y); }
  },
  skipToBoss: function () { ZS.Wave.queue = 0; ZS.Wave.timer = 0; },
  killAll: function () { var a = ZS.Enemies.pool.items.slice(); for (var i = 0; i < a.length; i++) if (a[i].alive) ZS.Enemies.kill(a[i]); ZS.Enemies.compact(); ZS.Wave.queue = 0; ZS.Wave.bossLate = false; },
  state: function () {
    var P = ZS.Player, E = ZS.Enemies, K = ZS.Skills, Wd = ZS.World;
    return { phase: G.phase, modal: ZS.UI.modal, level: G.level, wave: ZS.Wave.n, hp: P.hp, maxHp: P.maxHp, x: P.x, y: P.y, vx: P.vx, vy: P.vy, aim: P.aim, aiming: P.aiming, coins: ZS.Economy.coins, kills: G.kills, enemies: E.count(), boss: !!E.bossAlive, bullets: ZS.Weapon.bullets.items.length, shells: ZS.Weapon.shells.items.length, boomerangs: ZS.Weapon.booms.items.length, mines: ZS.Weapon.mines.items.length, patches: ZS.Weapon.patches.items.length, weapon: ZS.Economy.weapon, lv: ZS.Economy.lv, owned: ZS.Economy.owned, revived: G.revived, restT: G.restT, W: ZS.Platform.W, H: ZS.Platform.H, remaining: ZS.Wave.remaining(), queue: ZS.Wave.queue, cam: [Wd.cx, Wd.cy], world: [Wd.w, Wd.h], cd: K.cd, sk: ZS.Storage.data.sk, z: K.z, unlocked: ZS.Storage.data.level, cleared: ZS.Storage.data.cleared, levelCoins: ZS.Economy.levelCoins, ground: ZS.Economy.pool.items.length, hearts: ZS.Economy.hpool.items.length, inv: P.inv, wl: ZS.Storage.data.wl, auto: ZS.Economy.autoActive(), hasAuto: ZS.Economy.hasAuto(), runCoins: ZS.Economy.runCoins, fails: ZS.Storage.data.fails, coinMul: ZS.Economy.coinMul(G.level), account: ZS.Account.status(), started: ZS.Account.started, selLevel: G.selLevel, pickLevel: ZS.UI.pickLevel, selChap: ZS.UI.selChap, petName: ZS.Board ? ZS.Board.petName() : '', named: ZS.Board ? ZS.Board.named() : false, hero: ZS.Chibi ? ZS.Chibi.selected() : 'panda', heroPicked: !!(ZS.Storage.data && ZS.Storage.data.heroPicked), heroPick: ZS.UI.heroPick || '', levelName: ZS.Levels.name(G.level), chapter: ZS.Levels.chapterIdx(G.level), themeIdx: ZS.Levels.themeIdx(G.level), boardPreview: ZS.Board ? ZS.Board.preview : false };
  },
  btn: function (id) { var b = ZS.UI.btns.filter(function (b) { return b.id === id; })[0]; return b ? { x: b.x, y: b.y, w: b.w, h: b.h, en: b.en } : null; },
  perf: function () { return M.perfStats(); }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis)).ZS.Main.init();
