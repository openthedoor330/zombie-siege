/* storage.js — persistent ACCOUNT save (via Platform.storage): coins, owned weapons, upgrade levels, skill levels, unlocked level, records, settings */
(function (root) {
var ZS = root.ZS, KEY = 'zs_save_v1';
function defaults() {
  var d = { bestWaves: 0, bestKills: 0, mute: false, shake: 2, daily: '', trialWeapon: null, runs: 0,
    coins: 0, owned: { pistol: true }, weapon: 'pistol', lv: { hp: 0, mag: 0 }, wl: {}, autoAim: false, autoOn: true, sk: { dash: 0, jump: 0, blast: 0 },
    level: 1, cleared: 0, bestLevel: 0, fails: {}, petName: '', named: false, reachedAt: 0, hero: 'mic', heroPicked: false, account: { mode: 'guest', email: null, uid: null, started: false } };
  for (var i = 0; i < ZS.CFG.weaponOrder.length; i++) d.wl[ZS.CFG.weaponOrder[i]] = { dmg: 0, rate: 0, spec: 0 };
  return d;
}
var S = ZS.Storage = {
  data: defaults(), dirty: false,
  adopt: function (o) {
    var d = S.data = defaults();
    if (!o) { S.normalize(); return d; }
    try {
      for (var k in o) { if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && d[k] && typeof d[k] === 'object') { for (var j in o[k]) d[k][j] = o[k][j]; } else d[k] = o[k]; }
      if (o.named && o.heroPicked === undefined) d.heroPicked = true;
      // migrate v2 global dmg/rate/bspd upgrades -> refund their coin cost (upgrades are per-weapon now)
      if (!o.wl && o.lv) { var old = { dmg: 15, rate: 20, bspd: 10 }, ref = 0; for (var q in old) for (var n = 0; n < (o.lv[q] || 0); n++) ref += Math.round(old[q] * Math.pow(1.4, n)); d.coins += ref; }
    } catch (e) {}
    S.normalize(); return d;
  },
  normalize: function () {
    var d = S.data;
    delete d.lv.dmg; delete d.lv.rate; delete d.lv.bspd; d.lv.hp = Math.min(ZS.CFG.upgrades[0].id === 'hp' ? ZS.CFG.upgrades[0].max : 10, Math.max(0, d.lv.hp | 0));   // keep bought hearts, clamp to the cap
    d.lv.mag = d.lv.mag | 0;
    for (var wi = 0; wi < ZS.CFG.weaponOrder.length; wi++) { var wid = ZS.CFG.weaponOrder[wi], w = d.wl[wid] = d.wl[wid] || {}; w.dmg = w.dmg | 0; w.rate = w.rate | 0; w.spec = w.spec | 0; }
    d.owned.pistol = true; if (!d.owned[d.weapon]) d.weapon = 'pistol'; if (d.level < 1) d.level = 1;
    if (!d.fails || typeof d.fails !== 'object') d.fails = {};
    if (!d.account || typeof d.account !== 'object') d.account = { mode: 'guest', email: null, uid: null, started: false };
    d.petName = typeof d.petName === 'string' ? d.petName : '';
    d.named = !!d.named && !!d.petName;
    d.reachedAt = d.reachedAt | 0;
    d.hero = (ZS.Chibi && ZS.Chibi.heroOf) ? ZS.Chibi.heroOf(d.hero).id : (d.hero || 'mic');
    d.heroPicked = !!d.heroPicked;
    S.dirty = true;
  },
  load: function () {
    var raw = ZS.Platform.storage.get(KEY);
    if (raw) {
      try { S.adopt(JSON.parse(raw)); } catch (e) { S.data = defaults(); S.normalize(); }
    } else { S.normalize(); }
  },
  touch: function () { S.dirty = true; },
  save: function () { S.dirty = false; ZS.Platform.storage.set(KEY, JSON.stringify(S.data)); if (ZS.Account) ZS.Account.scheduleCloud(); },
  flush: function () { if (S.dirty) S.save(); },
  /* score = total waves survived across levels. returns true when it is a new record */
  submit: function (waves, kills, levelReached) {
    var d = S.data, nr = waves > d.bestWaves || (waves === d.bestWaves && kills > d.bestKills);
    if (nr) { d.bestWaves = waves; d.bestKills = kills; }
    d.runs++; S.save(); return nr;
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
