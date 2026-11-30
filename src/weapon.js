/* weapon.js — auto-fire, bullets (pooled), special weapons (cannon / boomerang / mines), bullet vs enemy via spatial grid */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U;
var SHELLS = ['normal', 'ice', 'fire', 'split'];
var SHELL_NAME = { normal: '爆破弹', ice: '冰冻弹', fire: '火焰弹', split: '分裂弹' };
var SHELL_COLOR = { normal: '#ff9a3a', ice: '#7ec8ff', fire: '#ff5a2a', split: '#e0a0ff' };
var W = ZS.Weapon = {
  cd: 0, forceShell: null,
  bullets: new ZS.Pool(function () { return { x: 0, y: 0, vx: 0, vy: 0, dmg: 1, life: 0, pierce: 0, r: 3, knock: 100, crit: false, hit: [], px: 0, py: 0 }; }),
  shells: new ZS.Pool(function () { return { x: 0, y: 0, sx: 0, sy: 0, tx: 0, ty: 0, t: 0, dur: 0.5, arc: 70, kind: 'normal', dmg: 1, r: 46, knock: 200, crit: false, color: '#ff9a3a' }; }),
  booms: new ZS.Pool(function () { return { x: 0, y: 0, vx: 0, vy: 0, ang: 0, spin: 0, out: true, dmg: 1, r: 8, knock: 180, hit: [], life: 1.6, range: 190, ox: 0, oy: 0, travelled: 0 }; }),
  mines: new ZS.Pool(function () { return { x: 0, y: 0, age: 0, arm: 0.28, r: 12, dmg: 28, knock: 300, explodeR: 50 }; }),
  patches: new ZS.Pool(function () { return { x: 0, y: 0, r: 32, life: 3, max: 3, dmg: 4, acc: 0 }; }),
  sparks: new ZS.Pool(function () { return { x: 0, y: 0, wait: 0, r: 24, dmg: 1, knock: 160, color: '#e0a0ff', seen: null, kind: '' }; }),
  reset: function () { W.cd = 0; W.forceShell = null; W.bullets.clear(); W.shells.clear(); W.booms.clear(); W.mines.clear(); W.patches.clear(); W.sparks.clear(); },
  shellName: function (k) { return SHELL_NAME[k] || SHELL_NAME.normal; },
  pickShell: function () { return W.forceShell || SHELLS[(Math.random() * 4) | 0]; },
  canFire: function (st) {
    if (st.id === 'boomerang') return W.booms.items.length < (st.maxFlight || 2);
    if (st.id === 'mine') return W.mines.items.length < (st.maxMines || 4);
    return true;
  },
  update: function (dt) {
    var P = ZS.Player; W.cd -= dt;
    if (!(P.aiming || P.target)) { if (W.cd < 0) W.cd = 0; return; }
    if (W.cd <= 0) {
      var st = ZS.Economy.stats();
      if (W.canFire(st)) { W.fire(st); W.cd += 1 / st.rate; if (W.cd < -0.05) W.cd = 0; }
    }
  },
  fire: function (st) {
    if (st.id === 'cannon') return W.fireCannon(st);
    if (st.id === 'boomerang') return W.fireBoomerang(st);
    if (st.id === 'mine') return W.fireMine(st);
    var P = ZS.Player, d = st.def, n = st.pellets, i, b;
    for (i = 0; i < n; i++) {
      var ang = P.aim + (n > 1 ? (i / (n - 1) - 0.5) * st.fan : 0) + U.rnd(-st.spread, st.spread);
      b = W.bullets.get(); var cs = Math.cos(ang), sn = Math.sin(ang), dist = 8;
      b.x = P.x + cs * dist; b.y = P.y + 3 + sn * dist; b.vx = cs * st.speed; b.vy = sn * st.speed; b.crit = st.crit > 0 && Math.random() < st.crit; b.dmg = st.dmg * (b.crit ? 2 : 1); b.life = d.life; b.pierce = st.pierce; b.r = d.br; b.knock = d.knock; b.hit.length = 0;
    }
    P.recoil = d.kick; ZS.Fx.muzzle = 0.06; ZS.Fx.shake(d.shake);
    ZS.Audio.play(st.id === 'shotgun' ? 'shotgun' : st.id === 'sniper' ? 'sniper' : 'shoot');
  },
  fireCannon: function (st) {
    var P = ZS.Player, d = st.def, range = 200, tx, ty, dx, dy, dist, s;
    if (P.target && P.target.alive && !P.aiming) { tx = P.target.x; ty = P.target.y; }
    else { tx = P.x + Math.cos(P.aim) * range; ty = P.y + Math.sin(P.aim) * range; }
    tx = U.clamp(tx, 8, ZS.World.w - 8); ty = U.clamp(ty, 8, ZS.World.h - 8);
    dx = tx - P.x; dy = ty - P.y; dist = Math.sqrt(dx * dx + dy * dy);
    s = W.shells.get();
    s.sx = s.x = P.x + Math.cos(P.aim) * 12; s.sy = s.y = P.y + Math.sin(P.aim) * 12;
    s.tx = tx; s.ty = ty; s.t = 0; s.dur = U.clamp(0.28 + dist / 520, 0.32, 0.62);
    s.arc = 48 + Math.min(80, dist * 0.28); s.kind = W.pickShell(); s.color = SHELL_COLOR[s.kind];
    s.dmg = st.dmg * (st.crit > 0 && Math.random() < st.crit ? 2 : 1); s.crit = s.dmg > st.dmg * 1.5;
    s.r = st.explodeR || d.explodeR || 46; s.knock = d.knock;
    P.recoil = d.kick; ZS.Fx.muzzle = 0.08; ZS.Fx.shake(d.shake); ZS.Audio.play('shotgun');
    ZS.Fx.text(s.sx, s.sy - 22, W.shellName(s.kind), s.color, 11);
  },
  fireBoomerang: function (st) {
    var P = ZS.Player, d = st.def, ang = P.aim, cs = Math.cos(ang), sn = Math.sin(ang), b;
    if (W.booms.items.length >= (st.maxFlight || 2)) return;
    b = W.booms.get();
    b.x = P.x + cs * 10; b.y = P.y + sn * 10; b.ox = P.x; b.oy = P.y;
    b.vx = cs * st.speed; b.vy = sn * st.speed; b.ang = ang; b.spin = 0; b.out = true;
    b.dmg = st.dmg; b.r = 10; b.knock = d.knock; b.hit.length = 0; b.life = 1.8; b.range = st.range || 190; b.travelled = 0;
    P.recoil = d.kick; ZS.Fx.muzzle = 0.05; ZS.Fx.shake(d.shake); ZS.Audio.play('shoot');
  },
  fireMine: function (st) {
    var P = ZS.Player, d = st.def, m;
    if (W.mines.items.length >= (st.maxMines || 4)) return;
    m = W.mines.get(); m.x = P.x; m.y = P.y + 6; m.age = 0; m.arm = d.arm || 0.28;
    m.r = 12; m.dmg = st.dmg; m.knock = d.knock; m.explodeR = st.explodeR || d.explodeR || 50;
    P.recoil = d.kick; ZS.Fx.burst(m.x, m.y, 4, '#c9a35a', 60); ZS.Audio.play('warn');
  },
  explode: function (x, y, r, dmg, knock, color, opts) {
    opts = opts || {};
    ZS.Fx.burst(x, y, opts.big ? 14 : 8, color || '#ff9a3a', opts.big ? 160 : 110);
    ZS.Fx.ring(x, y, r, color || '#ff9a3a', opts.big ? 0.4 : 0.28);
    ZS.Fx.shake(opts.big ? 3.2 : 2);
    ZS.Enemies.areaDamage(x, y, r, dmg, knock, opts);
  },
  landShell: function (s) {
    var k = s.kind, r = s.r, dmg = s.dmg, color = s.color, seen;
    if (k === 'split') {
      seen = {};
      W.explode(s.x, s.y, r * 0.42, dmg * 0.55, s.knock * 0.7, color, { seen: seen });
      for (var i = 0; i < 3; i++) {
        var a = i * 2.0944 + 0.3, sp = W.sparks.get();
        sp.x = s.x + Math.cos(a) * 28; sp.y = s.y + Math.sin(a) * 28;
        sp.wait = 0.05 + i * 0.04; sp.r = r * 0.55; sp.dmg = dmg * 0.55; sp.knock = s.knock * 0.7;
        sp.color = color; sp.seen = seen; sp.kind = 'split';
      }
    } else {
      W.explode(s.x, s.y, r, dmg, s.knock, color, {
        big: true,
        onHit: k === 'ice' ? function (e) { ZS.Enemies.chill(e, 2.4, 0.42); } : null
      });
      if (k === 'fire') {
        var p = W.patches.get();
        p.x = s.x; p.y = s.y; p.r = Math.max(28, r * 0.72); p.life = p.max = 3.2; p.dmg = dmg * 0.22; p.acc = 0.15;
      }
    }
    ZS.Audio.play('shotgun');
  },
  updateBullets: function (dt) {
    var a = W.bullets.items, E = ZS.Enemies, Wd = ZS.World.w, Ht = ZS.World.h, i, b, steps, s, h;
    for (i = 0; i < a.length; i++) {
      b = a[i]; b.life -= dt; if (b.life <= 0) { b.alive = false; continue; }
      steps = Math.ceil(Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt / 14); h = dt / steps; b.px = b.x; b.py = b.y;
      for (s = 0; s < steps && b.alive; s++) {
        b.x += b.vx * h; b.y += b.vy * h;
        if (E.hitTest(b)) { if (b.pierce-- <= 0) b.alive = false; }
      }
      if (b.x < -40 || b.x > Wd + 40 || b.y < -40 || b.y > Ht + 40) b.alive = false;
    }
    W.bullets.compact();
    W.updateShells(dt); W.updateBooms(dt); W.updateMines(dt); W.updatePatches(dt); W.updateSparks(dt);
  },
  updateShells: function (dt) {
    var a = W.shells.items, i, s, k;
    for (i = 0; i < a.length; i++) {
      s = a[i]; s.t += dt; k = Math.min(1, s.t / s.dur);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k - Math.sin(k * Math.PI) * s.arc;
      if (k >= 1) { s.x = s.tx; s.y = s.ty; W.landShell(s); s.alive = false; }
    }
    W.shells.compact();
  },
  updateBooms: function (dt) {
    var a = W.booms.items, P = ZS.Player, E = ZS.Enemies, i, b, spd, dx, dy, d, steps, h, s, ret;
    for (i = 0; i < a.length; i++) {
      b = a[i]; b.life -= dt; b.spin += dt * 14;
      if (b.out) {
        steps = Math.ceil(Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt / 12); h = dt / steps;
        for (s = 0; s < steps && b.alive; s++) {
          b.x += b.vx * h; b.y += b.vy * h; b.travelled += Math.sqrt(b.vx * b.vx + b.vy * b.vy) * h;
          E.hitTest(b);
        }
        if (b.travelled >= b.range || b.life < 0.7) { b.out = false; b.hit.length = 0; }
      } else {
        dx = P.x - b.x; dy = P.y - b.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
        ret = 440; b.vx = dx / d * ret; b.vy = dy / d * ret;
        steps = Math.ceil(ret * dt / 12); h = dt / steps;
        for (s = 0; s < steps && b.alive; s++) {
          b.x += b.vx * h; b.y += b.vy * h; E.hitTest(b);
        }
        dx = P.x - b.x; dy = P.y - b.y;
        if (dx * dx + dy * dy < 18 * 18 || b.life <= 0) b.alive = false;
      }
    }
    W.booms.compact();
  },
  updateMines: function (dt) {
    var a = W.mines.items, E = ZS.Enemies, ea = E.pool.items, i, j, m, e, dx, dy, rr;
    for (i = 0; i < a.length; i++) {
      m = a[i]; m.age += dt;
      if (m.age < m.arm) continue;
      for (j = 0; j < ea.length; j++) {
        e = ea[j]; if (!e.alive) continue;
        dx = e.x - m.x; dy = e.y - m.y; rr = e.r + 14;
        if (dx * dx + dy * dy < rr * rr) {
          W.explode(m.x, m.y, m.explodeR, m.dmg, m.knock, '#ff9a3a', { big: true });
          ZS.Audio.play('shotgun'); m.alive = false; break;
        }
      }
    }
    W.mines.compact();
  },
  updatePatches: function (dt) {
    var a = W.patches.items, i, p;
    for (i = 0; i < a.length; i++) {
      p = a[i]; p.life -= dt; if (p.life <= 0) { p.alive = false; continue; }
      p.acc += dt;
      if (p.acc >= 0.38) {
        p.acc = 0;
        ZS.Enemies.areaDamage(p.x, p.y, p.r, p.dmg, 30, { bossMul: 0.5 });
      }
    }
    W.patches.compact();
  },
  updateSparks: function (dt) {
    var a = W.sparks.items, i, s;
    for (i = 0; i < a.length; i++) {
      s = a[i]; s.wait -= dt;
      if (s.wait <= 0) { W.explode(s.x, s.y, s.r, s.dmg, s.knock, s.color, { seen: s.seen }); s.alive = false; }
    }
    W.sparks.compact();
  },
  draw: function (g) {
    W.drawPatches(g); W.drawMines(g); W.drawShells(g); W.drawBooms(g);
    var a = W.bullets.items, b;
    g.lineCap = 'round';
    for (var i = 0; i < a.length; i++) {
      b = a[i]; var l = 0.022, sn = ZS.Economy.weapon === 'sniper';
      g.strokeStyle = b.crit ? '#ff9a3a' : sn ? '#9fe6ff' : '#ffe27a'; g.lineWidth = b.r * (b.crit ? 2.3 : 1.6);
      g.beginPath(); g.moveTo(b.x - b.vx * l, b.y - b.vy * l); g.lineTo(b.x, b.y); g.stroke();
    }
  },
  drawShells: function (g) {
    var a = W.shells.items, i, s, k, bob;
    for (i = 0; i < a.length; i++) {
      s = a[i]; k = Math.min(1, s.t / s.dur); bob = 7 + Math.sin(k * Math.PI) * 3;
      g.save(); g.translate(s.x, s.y);
      g.fillStyle = 'rgba(80,40,30,' + (0.22 + 0.2 * (1 - k)).toFixed(2) + ')';
      g.beginPath(); g.ellipse(0, 10 + Math.sin(k * Math.PI) * s.arc * 0.04, 6, 3, 0, 0, 6.2832); g.fill();
      g.beginPath(); g.arc(0, 0, bob * 0.55, 0, 6.2832); g.fillStyle = s.color; g.fill();
      g.lineWidth = 1.8; g.strokeStyle = '#6b4a5e'; g.stroke();
      g.beginPath(); g.arc(-2, -2, bob * 0.22, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
      g.restore();
      g.font = 'bold 10px "PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.lineWidth = 3; g.strokeStyle = 'rgba(107,74,94,.8)'; g.strokeText(W.shellName(s.kind), s.x, s.y - 12);
      g.fillStyle = s.color; g.fillText(W.shellName(s.kind), s.x, s.y - 12);
    }
  },
  drawBooms: function (g) {
    var a = W.booms.items, i, b;
    for (i = 0; i < a.length; i++) {
      b = a[i];
      g.save(); g.translate(b.x, b.y); g.rotate(b.spin);
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = '#6b4a5e'; g.lineWidth = 7.2;
      g.beginPath(); g.arc(0, 0, 11, 0.4, 2.6); g.stroke();
      g.beginPath(); g.arc(0, 0, 11, 3.5, 5.7); g.stroke();
      g.strokeStyle = '#e8a04a'; g.lineWidth = 4.6;
      g.beginPath(); g.arc(0, 0, 11, 0.4, 2.6); g.stroke();
      g.beginPath(); g.arc(0, 0, 11, 3.5, 5.7); g.stroke();
      g.strokeStyle = '#ffe9b8'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(0, 0, 10, 0.55, 2.3); g.stroke();
      g.restore();
    }
  },
  drawMines: function (g) {
    var a = W.mines.items, i, m, blink, armed;
    for (i = 0; i < a.length; i++) {
      m = a[i]; armed = m.age >= m.arm; blink = armed && Math.sin(m.age * 10) > 0.15;
      g.save(); g.translate(m.x, m.y);
      g.fillStyle = 'rgba(80,40,30,.28)'; g.beginPath(); g.ellipse(0, 6, 11, 4, 0, 0, 6.2832); g.fill();
      g.beginPath(); g.arc(0, 0, 9, 0, 6.2832); g.fillStyle = '#5a4a62'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6b4a5e'; g.stroke();
      g.beginPath(); g.arc(0, -1.5, 5, 0, 6.2832); g.fillStyle = '#7a6578'; g.fill();
      g.beginPath(); g.arc(0, -2, 2.4, 0, 6.2832); g.fillStyle = blink ? '#ff4a4a' : '#c9a35a'; g.fill();
      if (armed) { g.strokeStyle = 'rgba(255,80,70,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 13 + Math.sin(m.age * 6), 0, 6.2832); g.stroke(); }
      g.restore();
    }
  },
  drawPatches: function (g) {
    var a = W.patches.items, i, p, k, flick;
    for (i = 0; i < a.length; i++) {
      p = a[i]; k = p.life / p.max; flick = 0.55 + 0.45 * Math.sin(p.life * 14);
      g.globalAlpha = Math.min(1, k * 1.4) * 0.85;
      g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 6.2832);
      g.fillStyle = 'rgba(255,90,30,' + (0.28 * flick).toFixed(2) + ')'; g.fill();
      g.beginPath(); g.ellipse(p.x, p.y, p.r * 0.55, p.r * 0.34, 0, 0, 6.2832);
      g.fillStyle = 'rgba(255,210,80,' + (0.5 * flick).toFixed(2) + ')'; g.fill();
      g.globalAlpha = 1;
    }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
