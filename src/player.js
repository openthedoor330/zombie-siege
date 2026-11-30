/* player.js — free movement with the left stick (smoothed, responsive), aim/fire with right drag, auto-aim only when right thumb is up */
(function (root) {
var ZS = root.ZS, C = ZS.CFG, U = ZS.U;
var P = ZS.Player = {
  x: 360, y: 560, vx: 0, vy: 0, fx: 0, fy: 1, r: 12, hp: 3, maxHp: 3, aim: -Math.PI / 2, aiming: false, target: null, recoil: 0, flash: 0, inv: 0, god: false, dead: false,
  reset: function () {
    var Wd = ZS.World; Wd.resize();
    P.x = Wd.w / 2; P.y = Wd.h / 2; P.vx = P.vy = 0; P.fx = 0; P.fy = 1; P.r = C.player.r; P.maxHp = ZS.Economy.maxHp(); P.hp = P.maxHp;
    P.aim = -Math.PI / 2; P.aiming = false; P.target = null; P.recoil = 0; P.flash = 0; P.inv = 0; P.dead = false; Wd.snap();
  },
  findTarget: function (any) {
    var a = ZS.Enemies.pool.items, best = null, bd = 1e9, Wd = ZS.World;
    for (var i = 0; i < a.length; i++) {
      var e = a[i]; if (!e.alive || (!any && !Wd.onScreen(e.x, e.y, 4))) continue;       // auto-aim: only zombies visible on screen
      var dx = e.x - P.x, dy = e.y - P.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = e; }
    }
    return best;
  },
  update: function (dt) {
    var Wd = ZS.World, K = ZS.Skills;
    K.update(dt);
    var m0 = 0;
    if (!K.moving()) {
      var m = ZS.Input.getMove(), sp = C.player.speed, k = Math.min(1, dt * C.player.accel);
      P.vx += (m.x * sp - P.vx) * k; P.vy += (m.y * sp - P.vy) * k;
      P.x = U.clamp(P.x + P.vx * dt, P.r, Wd.w - P.r); P.y = U.clamp(P.y + P.vy * dt, P.r + 4, Wd.h - P.r);
      var l = m.x * m.x + m.y * m.y; m0 = l; if (l > 0.04) { l = Math.sqrt(l); P.fx = m.x / l; P.fy = m.y / l; }
    } else { P.vx = P.vy = 0; }
    // RIGHT thumb down -> fire exactly where dragged. Thumb up -> auto-aim nearest visible zombie.
    // Auto-aim is a premium purchase: WITHOUT it the hero only shoots while the right thumb drags (no target, no auto-fire).
    P.target = ZS.Economy.autoActive() ? P.findTarget() : null;
    if (ZS.Input.aimActive) { P.aim = ZS.Input.aimAngle; P.aiming = true; }
    else {
      P.aiming = false;
      if (P.target) P.aim = Math.atan2(P.target.y - P.y, P.target.x - P.x);
      else if (m0 > 0.2) P.aim = Math.atan2(P.fy, P.fx);          // not shooting: face the way you run
    }
    var spd = Math.sqrt(P.vx * P.vx + P.vy * P.vy); P.moveFrac = Math.min(1, spd / (C.player.speed * 0.5)); P.walk += (spd > 6 ? spd : 0) * dt * 0.085;
    P.recoil *= Math.exp(-14 * dt); P.inv -= dt; P.flash -= dt;
  },
  /* d = hearts lost. returns true when the hit landed (not blocked by i-frames / dash / jump / god) */
  hurt: function (d) {
    if (P.inv > 0 || P.dead || P.god || ZS.Skills.untouchable()) return false;
    P.hp -= d; P.inv = C.hearts.inv; P.flash = 0.18; ZS.Fx.shake(d >= 3 ? 10 : 5); ZS.Fx.hurt = 1; ZS.Audio.play('hurt'); ZS.Platform.vibrate(d >= 3 ? 60 : 20);
    ZS.Fx.burst(P.x, P.y, 6, '#c33', 120); ZS.Fx.text(P.x, P.y - 34, '-' + d + ' ❤', '#ff4560', 17);
    ZS.Enemies.blast(P.x, P.y, 62, 300);                       // shove adjacent zombies off you so the 1s i-frames can be used
    if (P.hp <= 0) { P.hp = 0; P.dead = true; ZS.Main.onDeath(); }
    return true;
  },
  walk: 0, moveFrac: 0,
  HS: 0.9,
  /* view: front / back / side by aim angle. Pose: walk bob + leg swing, recoil kick, dash lean, jump tuck. */
  draw: function (g) {
    var S = ZS.Sprites, K = ZS.Skills, CH = ZS.Chibi, def = C.weapons[ZS.Economy.weapon], wid = ZS.Economy.weapon, gs = CH.GUN[wid];
    var ca = Math.cos(P.aim), sa = Math.sin(P.aim), view = sa > 0.55 ? 'front' : sa < -0.55 ? 'back' : ca >= 0 ? 'side_r' : 'side_l';
    var side = view === 'side_r' || view === 'side_l', bob = -Math.abs(Math.sin(P.walk)) * 2.2 * P.moveFrac, back = -P.recoil;
    var lift = K.lift(), sc = K.scale() * P.HS, rot = 0, sx = 1, sy = 1, idle = (1 - Math.min(1, P.moveFrac * 2)) * (K.dashT > 0 || K.jumpT > 0 ? 0 : 1), it = ZS.Platform.now() / 1000;
    if (idle > 0) { var ib = Math.sin(it * 4.2); bob -= Math.max(0, ib) * 1.6 * idle; sy *= 1 - 0.035 * (ib < 0 ? -ib * 0.8 : 0) * idle + 0.02 * Math.max(0, ib) * idle; sx *= 1 + 0.03 * (ib < 0 ? -ib * 0.8 : 0) * idle - 0.012 * Math.max(0, ib) * idle; }   // cute idle bounce + squish
    g.fillStyle = 'rgba(0,0,0,' + (0.3 - K.z * 0.15).toFixed(2) + ')'; g.beginPath(); g.ellipse(P.x, P.y + 12, 13 * (1 - K.z * 0.3), 5.5 * (1 - K.z * 0.3), 0, 0, 6.2832); g.fill();
    if (K.dashT > 0) { rot = (K.dvx > 0 ? 1 : -1) * 0.38 * (Math.abs(K.dvx) > Math.abs(K.dvy) * 0.5 ? 1 : 0.4); sx = 1.18; sy = 0.86; g.globalAlpha = 0.85; }
    else if (P.inv > 0 && P.flash <= 0 && ((P.inv * 12) | 0) % 2) g.globalAlpha = 0.35;
    if (K.jumpT > 0) { var f = 1 - Math.max(0, K.jumpT) / K.jumpDur; rot = Math.sin(f * 6.2832) * 0.25 * (K.jvx >= 0 ? 1 : -1); var sq = f < 0.12 || f > 0.9 ? 0.88 : 1; sy = sq; sx = 2 - sq; }
    var kx = -ca * P.recoil * 0.35, ky = -sa * P.recoil * 0.35;
    g.save(); g.translate(P.x + kx, P.y + 4 + ky - lift + bob); g.rotate(rot); g.scale(sc * sx, sc * sy);
    var hid = CH.selected(), sprite = (P.flash > 0 ? S.white : S.img)['hero_' + hid + '_' + view], H = CH.HERO;
    var drawn = CH.isDrawn && CH.isDrawn(hid);
    var pvx = view === 'front' ? (ca >= 0 ? 1 : -1) * (14 - 3 * Math.abs(ca)) : 0, pvy = view === 'front' ? 10 : 8,   // front view: hold the gun out to the side so the grip never covers the belly/face
         dx = ca, dy = sa, hx1 = pvx + dx * (6 + back), hy1 = pvy + dy * (6 + back) * 0.9, hx2 = pvx + dx * (15 + back), hy2 = pvy + dy * (15 + back) * 0.9;
    var shx = side ? 3.5 : 9.8;
    function weapon() {
      var nearL = view === 'front' && ca < 0, useWand = ZS.Drawn && ZS.Drawn.has('wand');
      if (!drawn) { CH.arm(g, -shx, 12, nearL ? hx1 : (view === 'front' ? -shx - 1 : hx1), nearL ? hy1 : (view === 'front' ? 15 : hy1), hid); CH.arm(g, shx, 12, view === 'front' && !nearL ? hx1 : (view === 'front' ? shx + 1 : hx2), view === 'front' && !nearL ? hy1 : (view === 'front' ? 15 : hy2), hid); }
      g.save(); g.translate(pvx + dx * (3 + back) * 0 , pvy); g.rotate(P.aim); if (ca < 0) g.scale(1, -1);
      if (useWand) {
        ZS.Drawn.contain(g, 'wand', 2 + back, -16, 30, 34, { rot: -Math.PI / 2, align: 'center' });
        if (ZS.Fx.muzzle > 0) {
          var mx = 22 + back, k = ZS.Fx.muzzle / 0.06, fz = (7 + def.kick) * (0.6 + 0.4 * k);
          g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(mx, 0); g.lineTo(mx + fz * 0.5, -fz * 0.5); g.lineTo(mx + fz * 1.5, 0); g.lineTo(mx + fz * 0.5, fz * 0.5); g.closePath(); g.fill();
          g.fillStyle = '#ff9a2a'; g.beginPath(); g.arc(mx + 1, 0, fz * 0.34, 0, 6.2832); g.fill();
        }
      } else {
        g.drawImage(S.img['gun_' + wid], 3 + back - gs.ox, -gs.oy, gs.w, gs.h);
        if (ZS.Fx.muzzle > 0) {                                                        // muzzle flash at the barrel tip
          var mx = 3 + back + gs.tip - gs.ox, k = ZS.Fx.muzzle / 0.06, fz = (7 + def.kick) * (0.6 + 0.4 * k);
          g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(mx, 0); g.lineTo(mx + fz * 0.5, -fz * 0.5); g.lineTo(mx + fz * 1.5, 0); g.lineTo(mx + fz * 0.5, fz * 0.5); g.closePath(); g.fill();
          g.fillStyle = '#ff9a2a'; g.beginPath(); g.arc(mx + 1, 0, fz * 0.34, 0, 6.2832); g.fill();
        }
      }
      g.restore();
      if (!drawn) { CH.glove(g, hx1, hy1, hid); CH.glove(g, hx2, hy2, hid); }
    }
    if (!drawn) CH.legs(g, view, P.walk, P.moveFrac, K.jumpT > 0, hid);
    if (view === 'back') { weapon(); g.drawImage(sprite, -H.ox, -H.oy, H.w, H.h); }
    else { g.drawImage(sprite, -H.ox, -H.oy, H.w, H.h); weapon(); }
    g.restore(); g.globalAlpha = 1;
    if (ZS.UI && ZS.UI.petTag && ZS.Board) { var nm = ZS.Board.petName(); if (nm) ZS.UI.petTag(g, P.x, P.y - 24 - lift, nm, 1); }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
