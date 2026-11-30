/* economy.js — PERSISTENT account economy (coins / per-weapon upgrades / weapons / skills / auto-aim live in Storage.data), shop rules,
   coin drops. Coins only count when the player physically walks over them (optional short-range magnet upgrade). They vanish after C.coin.life s. */
(function (root) {
var ZS = root.ZS, U = ZS.U, C = ZS.CFG;
var E = ZS.Economy = {
  coins: 0, levelCoins: 0, runCoins: 0, lv: {}, owned: {}, weapon: 'pistol',
  pool: new ZS.Pool(function () { return { x: 0, y: 0, vx: 0, vy: 0, v: 1, age: 0 }; }),
  hpool: new ZS.Pool(function () { return { x: 0, y: 0, vx: 0, vy: 0, age: 0 }; }),     // heart pickups
  /* bind to the saved account */
  sync: function () { var d = ZS.Storage.data; E.coins = d.coins; E.lv = d.lv; E.owned = d.owned; E.weapon = d.owned[d.weapon] ? d.weapon : 'pistol'; },
  /* new run (level attempt): account stays, per-run counters reset */
  reset: function () { E.sync(); E.levelCoins = 0; E.runCoins = 0; E.pool.clear(); E.hpool.clear(); },
  save: function () { ZS.Storage.data.coins = E.coins; ZS.Storage.touch(); },
  add: function (n) { E.coins += n; E.runCoins += n; ZS.Storage.data.coins = E.coins; ZS.Storage.touch(); },
  spend: function (n) { E.coins -= n; ZS.Storage.data.coins = E.coins; ZS.Storage.save(); },
  /* ---- global upgrades (max hp, coin magnet) ---- */
  def: function (id) { for (var i = 0; i < C.upgrades.length; i++) if (C.upgrades[i].id === id) return C.upgrades[i]; },
  upgradePrice: function (id) { var d = E.def(id); if (d.flat) return d.base; return C.priceG(d.base, d.grow || C.priceGrow, E.lv[id]); },
  canBuy: function (id) { return E.lv[id] < E.def(id).max && E.coins >= E.upgradePrice(id); },
  maxHp: function () { return C.hearts.start + E.def('hp').add * E.lv.hp; },
  magnetR: function () { var l = E.lv.mag | 0; return l > 0 ? C.coin.magBase + C.coin.magStep * (l - 1) : 0; },
  buyUpgrade: function (id) {
    if (!E.canBuy(id)) return false;
    E.spend(E.upgradePrice(id)); E.lv[id]++; ZS.Storage.save();
    if (id === 'hp' && ZS.Main.G.phase !== 'menu') { ZS.Player.maxHp = E.maxHp(); ZS.Player.hp = Math.min(ZS.Player.maxHp, ZS.Player.hp + E.def('hp').add); }
    return true;
  },
  /* ---- per-weapon permanent upgrades: wl[weapon] = { dmg, rate, spec } ---- */
  wl: function (id) { return ZS.Storage.data.wl[id || E.weapon]; },
  wdef: function (id, key) { return C.weapons[id].up[key]; },
  wPrice: function (id, key) { var u = E.wdef(id, key); return C.priceG(u.base, u.grow, E.wl(id)[key]); },
  wMaxed: function (id, key) { return E.wl(id)[key] >= E.wdef(id, key).max; },
  canBuyW: function (id, key) { return !!E.owned[id] && !E.wMaxed(id, key) && E.coins >= E.wPrice(id, key); },
  buyW: function (id, key) {
    if (!E.canBuyW(id, key)) return false;
    E.spend(E.wPrice(id, key)); E.wl(id)[key]++; ZS.Storage.save(); return true;
  },
  wTotal: function (id) { var w = E.wl(id); return w.dmg + w.rate + w.spec; },
  /* ---- skills ---- */
  canBuySkill: function (id) { return ZS.Skills.lv(id) < C.skillMax && E.coins >= ZS.Skills.price(id); },
  buySkill: function (id) {
    if (!E.canBuySkill(id)) return false;
    E.spend(ZS.Skills.price(id)); ZS.Storage.data.sk[id]++; ZS.Storage.save(); return true;
  },
  /* ---- premium: auto-aim (permanent, optional toggle) ---- */
  hasAuto: function () { return !!ZS.Storage.data.autoAim; },
  autoActive: function () { return !!ZS.Storage.data.autoAim && ZS.Storage.data.autoOn !== false; },
  buyAuto: function () {
    if (E.hasAuto() || E.coins < C.autoAim.price) return false;
    E.spend(C.autoAim.price); ZS.Storage.data.autoAim = true; ZS.Storage.data.autoOn = true; ZS.Storage.save(); return true;
  },
  toggleAuto: function () { if (!E.hasAuto()) return; ZS.Storage.data.autoOn = !E.autoActive(); ZS.Storage.save(); },
  /* ---- weapons ---- */
  hasWeapon: function (id) { return !!E.owned[id]; },
  buyWeapon: function (id) {
    var w = C.weapons[id];
    if (E.owned[id] || E.coins < w.price) return false;
    E.spend(w.price); E.owned[id] = true; E.equip(id); ZS.Storage.save(); return true;
  },
  equip: function (id) {
    if (!E.hasWeapon(id)) return false;
    E.weapon = id; if (E.owned[id]) { ZS.Storage.data.weapon = id; ZS.Storage.save(); } return true;
  },
  /* effective stats of weapon `id` (default: equipped) with its own upgrade levels */
  stats: function (id) {
    id = id || E.weapon; var d = C.weapons[id], w = E.wl(id), u = d.up, s = w.spec;
    var st = { id: id, def: d, dmg: d.dmg * (1 + u.dmg.mul * w.dmg), rate: d.rate * (1 + u.rate.mul * w.rate), speed: d.speed, pellets: d.pellets, fan: d.fan, spread: d.spread, pierce: d.pierce, crit: 0 };
    if (id === 'pistol') st.crit = Math.min(0.8, 0.04 * s);
    else if (id === 'shotgun') { st.pellets += (s / 2) | 0; st.fan += 0.05 * ((s / 2) | 0); }
    else if (id === 'smg') st.spread *= Math.max(0.2, 1 - 0.07 * s);
    else if (id === 'sniper') st.pierce += (s / 2) | 0;
    else if (id === 'cannon') st.explodeR = (d.explodeR || 46) + 2 * s;
    else if (id === 'boomerang') { st.maxFlight = (d.maxFlight || 2) + ((s / 3) | 0); st.range = (d.range || 190) + 8 * s; }
    else if (id === 'mine') { st.maxMines = (d.maxMines || 4) + ((s / 2) | 0); st.explodeR = (d.explodeR || 50) + 1.5 * s; }
    st.dps = st.dmg * st.rate * st.pellets * (1 + st.crit);
    return st;
  },
  /* cycle through owned weapons (in-run switch button / KeyQ) */
  ownedList: function () {
    var order = C.weaponOrder, ids = [], i;
    for (i = 0; i < order.length; i++) if (E.owned[order[i]]) ids.push(order[i]);
    return ids;
  },
  cycle: function () {
    var ids = E.ownedList(), k, id, w, P;
    if (!ids.length) return false;
    k = ids.indexOf(E.weapon); k = k < 0 ? 0 : (k + 1) % ids.length;
    id = ids[k];
    if (id === E.weapon && ids.length === 1) {
      P = ZS.Player; if (P && ZS.Fx) ZS.Fx.text(P.x, P.y - 36, '商店可解锁更多武器', '#ffe27a', 12);
      return false;
    }
    E.equip(id); w = C.weapons[id]; P = ZS.Player;
    if (P && ZS.Fx && w) ZS.Fx.text(P.x, P.y - 38, w.icon + ' ' + w.name, '#fff6d8', 14);
    return true;
  },
  /* catch-up multiplier from consecutive fails on the current (or given) level */
  coinMul: function (L) { return ZS.Account ? ZS.Account.coinMul(L) : 1; },
  applyMul: function (v, L) {
    var m = E.coinMul(L), extra;
    if (m <= 1 || v <= 0) return v;
    extra = v * (m - 1);
    return v + (extra | 0) + (Math.random() < (extra - (extra | 0)) ? 1 : 0);
  },
  /* ---- coins ---- */
  drop: function (x, y, v) {
    var c, a = Math.random() * 6.2832, s = U.rnd(40, 110);
    v = E.applyMul(v);
    if (E.pool.items.length >= C.maxCoins) {                      // pool full: merge the oldest coin's value into the new one (nothing is auto-banked)
      var o = E.pool.items[0]; v += o.v; o.alive = false; E.pool.compact();
    }
    c = E.pool.get(); c.x = x; c.y = y; c.vx = Math.cos(a) * s; c.vy = Math.sin(a) * s; c.v = v; c.age = 0;
    c.kind = v >= 20 ? 'chocolate' : v >= 5 ? 'basket' : 'pouch';
  },
  /* ---- heart pickups (scarce): walk over to heal 1 heart; vanish after C.hearts.life s ---- */
  dropHeart: function (x, y) {
    var h = E.hpool.get(), a = Math.random() * 6.2832; h.x = x; h.y = y; h.vx = Math.cos(a) * 50; h.vy = Math.sin(a) * 50; h.age = 0;
    h.kind = Math.random() < 0.35 ? 'cheese' : 'baby';
  },
  updateHearts: function (dt) {
    var a = E.hpool.items, P = ZS.Player, K = C.hearts, i, h, dx, dy, dec = Math.exp(-6 * dt);
    for (i = 0; i < a.length; i++) {
      h = a[i]; h.age += dt; if (h.age >= K.life) { h.alive = false; continue; }
      dx = P.x - h.x; dy = P.y - h.y;
      if (!P.dead && P.hp < P.maxHp && h.age > 0.25 && dx * dx + dy * dy < K.pickR * K.pickR && ZS.Skills.lift() < 6) {
        P.hp = Math.min(P.maxHp, P.hp + 1); h.alive = false; ZS.Fx.text(P.x, P.y - 34, '+1 ❤', '#ff6b81', 16); ZS.Audio.play('heal'); ZS.Fx.burst(h.x, h.y, 8, '#ff6b81', 90); continue;
      }
      h.vx *= dec; h.vy *= dec; h.x += h.vx * dt; h.y += h.vy * dt;
    }
    E.hpool.compact();
  },
  drawHearts: function (g) {
    var a = E.hpool.items, K = C.hearts, Wd = ZS.World;
    for (var i = 0; i < a.length; i++) {
      var h = a[i], left = K.life - h.age; if (!Wd.onScreen(h.x, h.y, 20)) continue;
      if (left < K.blink && Math.floor(h.age * (left < 1.5 ? 14 : 7)) % 2) continue;
      var bob = h.y - 3 + Math.sin(h.age * 5) * 2, sz = 22 + Math.sin(h.age * 8) * 1.4, kid = h.kind || 'baby';
      if (ZS.Drawn && ZS.Drawn.has(kid)) ZS.Drawn.contain(g, kid, h.x - sz / 2, bob - sz / 2, sz, sz, { align: 'center' });
      else ZS.UI.heart(g, h.x, bob, 15 + Math.sin(h.age * 8) * 1.2, '#ff3b5c', '#fff');
    }
  },
  update: function (dt) {
    E.updateHearts(dt);
    var a = E.pool.items, P = ZS.Player, K = C.coin, mr = E.magnetR(), pr = K.pickR + (P.dead ? -99 : 0), i, c, dx, dy, d2, d, dec = Math.exp(-6 * dt);
    for (i = 0; i < a.length; i++) {
      c = a[i]; c.age += dt;
      if (c.age >= K.life) { c.alive = false; continue; }
      dx = P.x - c.x; dy = P.y - c.y; d2 = dx * dx + dy * dy;
      if (!P.dead && d2 < pr * pr && c.age > 0.12 && ZS.Skills.lift() < 6) { E.levelCoins += c.v; E.add(c.v); ZS.Fx.text(c.x, c.y - 8, '+' + c.v, '#ffd23a', 12); c.alive = false; ZS.Audio.play('coin'); continue; }
      if (mr > 0 && !P.dead && d2 < mr * mr && c.age > 0.25) { d = Math.sqrt(d2) || 1; c.vx = dx / d * 270; c.vy = dy / d * 270; }
      else { c.vx *= dec; c.vy *= dec; }
      c.x += c.vx * dt; c.y += c.vy * dt;
    }
    E.pool.compact();
  },
  draw: function (g) {
    var a = E.pool.items, img = ZS.Sprites.img.coin, K = C.coin, Wd = ZS.World;
    for (var i = 0; i < a.length; i++) {
      var c = a[i], s = c.v >= 50 ? 24 : c.v >= 5 ? 19 : c.v >= 2 ? 15 : 12, left = K.life - c.age;
      if (!Wd.onScreen(c.x, c.y, 20)) continue;
      if (left < K.blink && Math.floor(c.age * (left < 1.5 ? 14 : 7)) % 2) continue;       // blink (faster) before vanishing
      var kid = c.kind || 'pouch', bob = c.y - s / 2 - 1 + Math.sin(c.age * 5 + i) * 1.2;
      if (ZS.Drawn && ZS.Drawn.has(kid)) ZS.Drawn.contain(g, kid, c.x - s / 2, bob, s, s, { align: 'center' });
      else g.drawImage(img, c.x - s / 2, bob, s, s);
    }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
