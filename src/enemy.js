/* enemy.js — zombies: pooled, spatial grid (separation + bullet hit), knockback, hit flash, drops */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U, CS = 64;
var PAL = { normal: { c: '#ffb3c6', k: [0, 5] }, fast: { c: '#ffe28a', k: [2, 5] }, runner: { c: '#cdb9f5', k: [3, 2] }, tank: { c: '#e0b684', k: [1, 8] }, mid: { c: '#ffc89a', k: [1, 7, 2] }, boss: { c: '#ff8fa3', k: [6, 7, 0] } };
var E = ZS.Enemies = {
  uid: 0, kills: 0, bossAlive: null,
  pool: new ZS.Pool(function () { return { uid: 0, type: '', x: 0, y: 0, r: 10, hp: 1, maxHp: 1, speed: 1, dmg: 1, coin: 1, mass: 1, kx: 0, ky: 0, flash: 0, atk: 0, ph: 0, size: 30, hitT: 0.7, boss: false, mid: false, cell: 0, dh: 1, cg: null, st: 0, stT: 0, cd: 0, dx: 0, dy: 1 }; }),
  head: null, next: [], cols: 0, rows: 0,
  reset: function () { E.pool.clear(); E.kills = 0; E.bossAlive = null; },
  count: function () { return E.pool.items.length; },
  spawn: function (type, L, w, x, y) {
    var t = C.enemies[type], e = E.pool.get(), hm = C.hpMul(L, w), sm = C.spdMul(L, w);
    e.uid = ++E.uid; e.type = type; e.x = x; e.y = y; e.r = t.r; e.size = t.size; e.boss = type === 'boss'; e.mid = !!t.mid; e.dh = C.hearts.dmg[type] || 1;
    e.maxHp = e.hp = e.boss ? C.bossHp(L) : e.mid ? C.midHp(L) : t.hp * hm; e.speed = t.speed * sm * U.rnd(0.92, 1.08); e.dmg = t.dmg * C.dmgMul(L); e.coin = t.coin; e.mass = t.mass; e.hitT = t.hit;
    e.cg = t.charge ? C.charge(type, L) : null; e.st = 0; e.stT = 0; e.cd = e.cg ? U.rnd(0.6, 1.6) + (e.boss ? 1.5 : 0) : 0;
    e.kx = e.ky = 0; e.flash = 0; e.atk = 0.3; e.ph = Math.random() * 6.28; e.slowT = 0; e.slowMul = 1;
    var artMap = (ZS.Drawn && ZS.Drawn.MONSTER) || {};
    e.art = artMap[type] || type;
    if (type === 'normal' && (e.uid % 5 === 0 || e.uid % 5 === 3)) e.art = 'candy';
    if (type === 'fast' && (e.uid & 1)) e.art = 'mask';
    if (e.boss || e.mid) E.bossAlive = e;
    return e;
  },
  rebuild: function () {
    var W = ZS.World.w, H = ZS.World.h, a = E.pool.items, i, e, cx, cy;
    E.cols = Math.ceil(W / CS) + 3; E.rows = Math.ceil(H / CS) + 3;
    var n = E.cols * E.rows; if (!E.head || E.head.length !== n) E.head = new Int32Array(n);
    E.head.fill(-1); if (E.next.length < a.length) E.next.length = a.length + 64;
    for (i = 0; i < a.length; i++) {
      e = a[i]; cx = U.clamp(((e.x + CS) / CS) | 0, 0, E.cols - 1); cy = U.clamp(((e.y + CS) / CS) | 0, 0, E.rows - 1);
      e.cell = cy * E.cols + cx; E.next[i] = E.head[e.cell]; E.head[e.cell] = i;
    }
  },
  update: function (dt) {
    var a = E.pool.items, P = ZS.Player, i, j, e, o, dx, dy, d, k, cx, cy, ox, oy, nx, ny, idx, nxt = E.next, head = E.head, cols = E.cols, rows = E.rows, r2, ov;
    for (i = 0; i < a.length; i++) {
      e = a[i]; dx = P.x - e.x; dy = P.y - e.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
      var sp = e.speed, cg = e.cg, ch = false;
      if (cg) {                                                   // runner / boss charge state machine: 0 chase -> 1 telegraph -> 2 sprint -> 3 recover
        if (e.st === 0) { e.cd -= dt; if (e.cd <= 0 && !P.dead && d < cg.range && d > cg.min) { e.st = 1; e.stT = cg.tele; e.dx = dx / d; e.dy = dy / d; ZS.Audio.play('warn'); } }
        else if (e.st === 1) { sp = 0; e.stT -= dt; if (e.stT > 0.3) { e.dx = dx / d; e.dy = dy / d; } if (e.stT <= 0) { e.st = 2; e.stT = cg.dur; ZS.Audio.play('charge'); if (e.boss) ZS.Fx.shake(5); } }
        else if (e.st === 2) { ch = true; sp = cg.speed; e.stT -= dt; if (e.stT <= 0) { e.st = 3; e.stT = cg.rec; } }
        else { sp *= 0.15; e.stT -= dt; if (e.stT <= 0) { e.st = 0; e.cd = cg.cd * U.rnd(0.8, 1.25); } }
      }
      if (e.slowT > 0) { e.slowT -= dt; sp *= (e.slowMul || 0.45); if (e.slowT <= 0) e.slowMul = 1; }
      var vx = (ch ? e.dx : dx / d) * sp + e.kx, vy = (ch ? e.dy : dy / d) * sp + e.ky, px = 0, py = 0;
      e.kx *= Math.exp(-9 * dt); e.ky *= Math.exp(-9 * dt);
      // separation with neighbours from the grid
      cx = e.cell % cols; cy = (e.cell / cols) | 0;
      for (oy = cy - 1; oy <= cy + 1; oy++) {
        if (oy < 0 || oy >= rows) continue;
        for (ox = cx - 1; ox <= cx + 1; ox++) {
          if (ox < 0 || ox >= cols) continue;
          for (idx = head[oy * cols + ox]; idx !== -1; idx = nxt[idx]) {
            if (idx === i) continue; o = a[idx]; nx = e.x - o.x; ny = e.y - o.y; r2 = e.r + o.r;
            if (nx * nx + ny * ny < r2 * r2 * 0.81) { k = Math.sqrt(nx * nx + ny * ny) || 0.01; ov = (r2 * 0.9 - k); var w = o.mass / (o.mass + e.mass); px += nx / k * ov * w; py += ny / k * ov * w; }
          }
        }
      }
      e.x += vx * dt + px * Math.min(1, 10 * dt); e.y += vy * dt + py * Math.min(1, 10 * dt);
      if (cg) { e.x = U.clamp(e.x, -30, ZS.World.w + 30); e.y = U.clamp(e.y, -30, ZS.World.h + 30); }
      e.flash -= dt; e.atk -= dt;
      if (d < e.r + P.r - 2 && !ZS.Skills.untouchable()) {       // contact damage (not while dashing / jumping)
        if (e.atk <= 0 && P.inv <= 0) { if (P.hurt(e.dh)) { e.atk = e.hitT; e.kx -= dx / d * 120; e.ky -= dy / d * 120; if (ch) { e.st = 3; e.stT = cg.rec * 0.6; } } }
      }
    }
  },
  compact: function () { E.pool.compact(); },
  /* bullet b vs enemies near it. returns true when it hit something */
  hitTest: function (b) {
    var a = E.pool.items, cx = U.clamp(((b.x + CS) / CS) | 0, 0, E.cols - 1), cy = U.clamp(((b.y + CS) / CS) | 0, 0, E.rows - 1), ox, oy, idx, e, dx, dy, rr, hit = false;
    for (oy = cy - 1; oy <= cy + 1; oy++) {
      if (oy < 0 || oy >= E.rows) continue;
      for (ox = cx - 1; ox <= cx + 1; ox++) {
        if (ox < 0 || ox >= E.cols) continue;
        for (idx = E.head[oy * E.cols + ox]; idx !== -1; idx = E.next[idx]) {
          e = a[idx]; if (!e.alive) continue; dx = e.x - b.x; dy = e.y - b.y; rr = e.r + b.r;
          if (dx * dx + dy * dy < rr * rr && b.hit.indexOf(e.uid) < 0) {
            b.hit.push(e.uid); var l = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
            E.damage(e, b.dmg, b.vx / l, b.vy / l, b.knock, b.crit); hit = true; if (b.pierce <= 0) return true;
          }
        }
      }
    }
    return hit;
  },
  chill: function (e, t, mul) {
    mul = mul || 0.42;
    if (e.boss || e.mid) { mul = Math.max(mul, 0.62); t *= 0.6; }
    if ((e.slowT || 0) < t) e.slowT = t;
    e.slowMul = Math.min(e.slowMul || 1, mul);
  },
  areaDamage: function (x, y, r, dmg, knock, opts) {
    opts = opts || {};
    var a = E.pool.items, i, e, dx, dy, rr, l, dd, n = 0, seen = opts.seen;
    for (i = 0; i < a.length; i++) {
      e = a[i]; if (!e.alive) continue;
      if (seen && seen[e.uid]) continue;
      dx = e.x - x; dy = e.y - y; rr = e.r + r;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (seen) seen[e.uid] = 1;
      l = Math.sqrt(dx * dx + dy * dy) || 1;
      dd = dmg; if (opts.bossMul && (e.boss || e.mid)) dd *= opts.bossMul;
      E.damage(e, dd, dx / l, dy / l, knock || 160, !!opts.crit);
      if (opts.onHit) opts.onHit(e);
      n++;
    }
    return n;
  },
  damage: function (e, d, dx, dy, kb, crit) {
    e.hp -= d; e.flash = 0.09; kb *= e.st === 2 ? 0.25 : 1; e.kx += dx * kb / e.mass; e.ky += dy * kb / e.mass;
    if (crit) ZS.Fx.text(e.x, e.y - e.r - 6, '暴击!', '#ff9a3a', 13);
    ZS.Fx.burst(e.x, e.y, (e.boss || e.mid) ? 3 : 2, PAL[e.type].c, 90, 3);
    ZS.Audio.play('hit');
    if (e.hp <= 0 && e.alive) E.kill(e);
  },
  kill: function (e) {
    e.alive = false; E.kills++; ZS.Main.G.kills++;
    if (e === E.bossAlive) { E.bossAlive = null; ZS.Fx.shake(10); }
    var pl = PAL[e.type]; ZS.Fx.puff(e.x, e.y - 4, e.boss ? 26 : e.mid ? 16 : e.type === 'tank' ? 10 : 6, pl.k, e.boss ? 230 : e.mid ? 190 : 130, e.boss ? 14 : e.mid ? 12 : 10);
    ZS.Fx.burst(e.x, e.y, e.boss ? 14 : e.mid ? 8 : 4, pl.c, 120, 3.5); if (e.boss || e.mid) ZS.Fx.ring(e.x, e.y, e.boss ? 90 : 60, pl.c, 0.45);
    ZS.Economy.drop(e.x, e.y, e.coin);
    var hd = C.hearts.drop[e.type] || 0, nh = Math.floor(hd) + (Math.random() < hd - Math.floor(hd) ? 1 : 0);        // heart pickups are scarce
    for (var q = 0; q < nh; q++) ZS.Economy.dropHeart(e.x + (q - (nh - 1) / 2) * 16, e.y);
    ZS.Fx.shake(e.boss ? 10 : e.mid ? 6 : 1.2); ZS.Audio.play(e.boss || e.mid ? 'boss' : 'kill');
  },
  /* shove & damage everything within radius (revive blast) */
  blast: function (x, y, rad, kb) {
    var a = E.pool.items;
    for (var i = 0; i < a.length; i++) { var e = a[i], dx = e.x - x, dy = e.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < rad) { e.kx += dx / d * kb / e.mass; e.ky += dy / d * kb / e.mass; e.atk = 1; } }
  },
  draw: function (g, t) {
    var a = E.pool.items, S = ZS.Sprites, Wd = ZS.World, i, e, w, h, wob, d, hop;
    for (i = 0; i < a.length; i++) {                              // pass 1: charge telegraph lanes on the ground
      e = a[i]; if (e.st !== 1 || !Wd.onScreen(e.x, e.y, 460)) continue;
      var cg = e.cg, len = cg.speed * cg.dur, k = 1 - Math.max(0, e.stT) / cg.tele, al = 0.16 + 0.34 * k + 0.12 * Math.sin(t * 30);
      g.save(); g.translate(e.x, e.y); g.rotate(Math.atan2(e.dy, e.dx));
      g.fillStyle = 'rgba(255,40,30,' + al.toFixed(2) + ')'; g.fillRect(0, -cg.w, len, cg.w * 2);
      g.strokeStyle = 'rgba(255,120,90,' + (al + 0.25).toFixed(2) + ')'; g.lineWidth = 1.5; g.strokeRect(0, -cg.w, len, cg.w * 2);
      g.restore();
    }
    for (i = 0; i < a.length; i++) {
      e = a[i]; if (!Wd.onScreen(e.x, e.y, 60)) continue;
      d = S.dims[e.type]; wob = Math.sin(t * (e.type === 'fast' ? 16 : e.st === 2 ? 30 : 9) + e.ph); hop = Math.abs(wob) * (e.boss ? 3 : e.mid ? 2.5 : 2); w = d[0] * (1 + wob * 0.06); h = d[1] * (1 - wob * 0.06);
      if (e.st === 1) { var sh = Math.sin(t * 50) * 1.6, pu = 1 + 0.1 * (1 - e.stT / e.cg.tele); w *= pu; h *= 1 / pu; hop = 0; g.fillStyle = '#ff3030'; g.font = 'bold ' + (e.boss ? 30 : e.mid ? 26 : 20) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', e.x + sh, e.y - d[3] - 6); }
      else if (e.st === 2) { w *= 0.86; h *= 1.14; hop = 0; }
      else if (e.st === 3) { hop = 0; h *= 0.94; }
      var spr = e.art && S.img[e.art] ? e.art : e.type, ghost = e.art === 'mask';
      if (ghost) g.globalAlpha = 0.82;
      g.drawImage(e.flash > 0 ? (S.white[spr] || S.white[e.type]) : (S.img[spr] || S.img[e.type]), e.x - d[2] * w / d[0], e.y - d[3] * h / d[1] - hop - 3, w, h);
      if (ghost) g.globalAlpha = 1;
      if (e.slowT > 0) {
        g.globalAlpha = 0.35 + 0.15 * Math.sin((t || 0) * 8);
        g.fillStyle = 'rgba(140,210,255,.55)'; g.beginPath(); g.ellipse(e.x, e.y + 2, e.r * 1.15, e.r * 0.7, 0, 0, 6.2832); g.fill();
        g.globalAlpha = 1;
      }
      if ((e.type === 'tank' || e.boss || e.mid) && e.hp < e.maxHp) {
        var bw = e.r * 2; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(e.x - bw / 2, e.y - e.r - d[3] * 0.55, bw, 4);
        g.fillStyle = '#e04040'; g.fillRect(e.x - bw / 2, e.y - e.r - d[3] * 0.55, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
    }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
