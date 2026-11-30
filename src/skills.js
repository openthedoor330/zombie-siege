/* skills.js — Dash (快速位移+无敌), Jump (跳过僵尸+落地冲击波), Blast (范围爆破). Levels are persistent (Storage.sk). */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U;
var K = ZS.Skills = {
  cd: { dash: 0, jump: 0, blast: 0 },
  dashT: 0, dvx: 0, dvy: 0, jumpT: 0, jvx: 0, jvy: 0, z: 0, flash: 0,
  reset: function () { K.cd.dash = K.cd.jump = K.cd.blast = 0; K.dashT = 0; K.jumpT = 0; K.z = 0; },
  lv: function (id) { return ZS.Storage.data.sk[id] || 0; },
  cdMax: function (id) { var d = C.skills[id]; return Math.max(d.cdMin, d.cd - d.cdStep * K.lv(id)); },
  dist: function (id) { var d = C.skills[id]; return d.dist * (1 + (d.distStep || 0) * K.lv(id)); },
  radius: function (id) { var d = C.skills[id]; return d.radius + d.radStep * K.lv(id); },
  dmg: function (id) { var d = C.skills[id]; return d.dmg * (1 + d.dmgStep * K.lv(id)); },
  price: function (id) { return C.price(C.skills[id].base, K.lv(id)); },
  desc: function (id) {
    var d = C.skills[id], l = K.lv(id), now = K.cdMax(id).toFixed(1) + 's';
    var save = ZS.Storage.data.sk[id]; ZS.Storage.data.sk[id] = l + 1; var nx = K.cdMax(id).toFixed(1) + 's', nr = id === 'dash' ? Math.round(K.dist(id)) : Math.round(K.radius(id)); ZS.Storage.data.sk[id] = save;
    var cur = id === 'dash' ? Math.round(K.dist(id)) : Math.round(K.radius(id));
    return '冷却 ' + now + '→' + nx + ' · ' + (id === 'dash' ? '距离' : '范围') + ' ' + cur + '→' + nr;
  },
  airborne: function () { return K.jumpT > 0; },
  untouchable: function () { return K.jumpT > 0 || K.dashT > 0; },
  moving: function () { return K.jumpT > 0 || K.dashT > 0; },
  ready: function (id) { return K.cd[id] <= 0; },
  use: function (id) {
    var G = ZS.Main.G, P = ZS.Player;
    if (!(G.phase === 'wave' || G.phase === 'rest' || G.phase === 'clear') || ZS.UI.modal || P.dead) return false;
    if (K.cd[id] > 0 || K.dashT > 0 || K.jumpT > 0) return false;
    var dir = K.dirVec();
    if (id === 'dash') {
      var T = C.skills.dash; K.dashT = T.time; var sp = K.dist('dash') / T.time; K.dvx = dir[0] * sp; K.dvy = dir[1] * sp;
      P.inv = Math.max(P.inv, T.inv); K.flash = 0; ZS.Audio.play('dash');
    } else if (id === 'jump') {
      var J = C.skills.jump; K.jumpT = K.jumpDur = J.time; var jd = K.dist('jump') / J.time, mv = ZS.Input.getMove(), has = mv.x * mv.x + mv.y * mv.y > 0.04;
      K.jvx = has ? dir[0] * jd : dir[0] * jd * 0.5; K.jvy = has ? dir[1] * jd : dir[1] * jd * 0.5; ZS.Audio.play('jump');
    } else if (id === 'blast') {
      K.blast(P.x, P.y);
    }
    K.cd[id] = K.cdMax(id); return true;
  },
  /* movement direction: stick/keys if held, else away from nearest zombie, else last facing */
  dirVec: function () {
    var m = ZS.Input.getMove(), l = Math.sqrt(m.x * m.x + m.y * m.y), P = ZS.Player;
    if (l > 0.2) { return [m.x / l, m.y / l]; }
    var t = P.findTarget(true);
    if (t) { var dx = P.x - t.x, dy = P.y - t.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 220) return [dx / d, dy / d]; }
    return [P.fx, P.fy];
  },
  blast: function (x, y) {
    var R = K.radius('blast'), D = K.dmg('blast'), a = ZS.Enemies.pool.items, kb = C.skills.blast.kb;
    for (var i = 0; i < a.length; i++) {
      var e = a[i]; if (!e.alive) continue; var dx = e.x - x, dy = e.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < R + e.r) ZS.Enemies.damage(e, D * (1 - 0.35 * d / R), dx / d, dy / d, kb);
    }
    ZS.Fx.ring(x, y, R, '#ff9a3a', 0.45); ZS.Fx.ring(x, y, R * 0.6, '#ffe27a', 0.3); ZS.Fx.burst(x, y, 26, '#ffb04a', 260, 3); ZS.Fx.shake(8); ZS.Audio.play('blast');
  },
  land: function () {
    var P = ZS.Player, J = C.skills.jump, R = K.radius('jump'), a = ZS.Enemies.pool.items, D = J.dmg * (1 + J.dmgStep * K.lv('jump'));
    for (var i = 0; i < a.length; i++) {
      var e = a[i]; if (!e.alive) continue; var dx = e.x - P.x, dy = e.y - P.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < R + e.r) { ZS.Enemies.damage(e, D, dx / d, dy / d, J.kb); e.atk = Math.max(e.atk, 0.5); }
    }
    ZS.Fx.ring(P.x, P.y, R, '#9fd0ff', 0.4); ZS.Fx.burst(P.x, P.y, 14, '#cfe6ff', 180, 2.5); ZS.Fx.shake(5); ZS.Audio.play('land');
  },
  update: function (dt) {
    var c = K.cd, P = ZS.Player, Wd = ZS.World, i;
    if (c.dash > 0) c.dash -= dt; if (c.jump > 0) c.jump -= dt; if (c.blast > 0) c.blast -= dt;
    if (K.dashT > 0) {
      var s = Math.min(dt, K.dashT); K.dashT -= dt;
      P.x = U.clamp(P.x + K.dvx * s, P.r, Wd.w - P.r); P.y = U.clamp(P.y + K.dvy * s, P.r + 4, Wd.h - P.r);
      ZS.Fx.trail(P.x, P.y, '#7fd0ff');
    }
    if (K.jumpT > 0) {
      var s2 = Math.min(dt, K.jumpT), mv = ZS.Input.getMove(); K.jumpT -= dt;
      P.x = U.clamp(P.x + (K.jvx + mv.x * 60) * s2, P.r, Wd.w - P.r); P.y = U.clamp(P.y + (K.jvy + mv.y * 60) * s2, P.r + 4, Wd.h - P.r);
      var f = 1 - Math.max(0, K.jumpT) / K.jumpDur; K.z = Math.sin(Math.PI * f);
      if (K.jumpT <= 0) { K.z = 0; K.land(); }
    }
  },
  /* player draw helper values */
  lift: function () { return K.z * 26; },
  scale: function () { return 1 + K.z * 0.45; }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
