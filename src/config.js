/* config.js — all tunables / data tables */
(function (root) {
var ZS = root.ZS;
ZS.CFG = {
  maxAlive: 90,                 // on-screen zombie cap (queue waits when full). Lower for weak phones.
  maxParticles: 320, maxTexts: 40, maxCoins: 220,
  hudH: 62, maxLevels: 0,                 // 0 = endless (no cap)
  restTime: 7, clearCollect: 5,        // seconds to grab loose coins after the final wave before the victory screen (can skip)
  coin: { life: 13, blink: 3.5, pickR: 20, magBase: 34, magStep: 16, magMax: 8 },   // dropped coins vanish after `life` s (blink for the last `blink` s); only walking over them counts
  player: { speed: 175, r: 12, accel: 22 },
  /* HEARTS replace the hp bar: contact removes whole hearts. Big-boss hit (10) is lethal early on; invulnerable ~1s (blinking) after any hit. */
  hearts: { start: 3, inv: 1.0, restHeal: 1, life: 14, blink: 4, pickR: 24,
    dmg: { normal: 1, fast: 1, runner: 1, tank: 1, mid: 3, boss: 10 },
    drop: { normal: 0.008, fast: 0.008, runner: 0.02, tank: 0.12, mid: 1, boss: 2 } },
  /* ---- levels: each level = 3 waves; enemies trickle in; level 1 is gentle ---- */
  level: { waves: 3, bossEvery: 3, rewardBase: 8, rewardPer: 4, replayMul: 0.5 },   // small clear bonus: coins mainly come from picking them up
  /* softL: identity up to `pivot`, then gentle log so late endless levels stay beatable. Early levels (tested through ~40) unchanged. */
  softL: function (L, pivot, k) { k = k || 10; return L <= pivot ? L : pivot + k * Math.log(1 + (L - pivot) / k) / Math.LN2; },
  waveCount: function (L, w) { var l = ZS.CFG.softL(L, 30, 8); return Math.round(3 + 3 * l) + 3 * (w - 1); },            // L1: 6 / 9 / 12, L10: 33 / 36 / 39
  spawnInterval: function (L, w) { return Math.max(0.35, 1.8 - 0.1 * Math.min(L, 20) - 0.2 * (w - 1)); },   // seconds between spawns (floor already hit by L15)
  aliveCap: function (L, w) { return Math.min(ZS.CFG.maxAlive, 6 + 3 * ZS.CFG.softL(L, 30, 8) + 3 * w); },        // soft cap per wave
  hpMul: function (L, w) { return 1 + 0.2 * (ZS.CFG.softL(L, 40, 10) - 1) + 0.05 * (w - 1); },
  spdMul: function (L, w) { return Math.min(2.4, 1 + 0.06 * (L - 1) + 0.01 * (w - 1)); },
  dmgMul: function (L) { return 1 + 0.06 * (ZS.CFG.softL(L, 40, 10) - 1); },
  isBossLevel: function (L) { return L % ZS.CFG.level.bossEvery === 0; },      // boss at the end of wave 3 (continues forever)
  levelReward: function (L) { return ZS.CFG.level.rewardBase + ZS.CFG.level.rewardPer * Math.round(ZS.CFG.softL(L, 40, 12)); },
  worldScale: 2,                                          // arena = 2x screen in each direction, camera follows
  skillMax: 10,
  skills: {
    dash:  { name: '闪避', icon: '💨', base: 30, cd: 3,  cdStep: 0.2, cdMin: 1.2, dist: 125, distStep: 0.08, inv: 0.38, time: 0.16 },
    jump:  { name: '跳跃', icon: '🦘', base: 40, cd: 5,  cdStep: 0.4, cdMin: 2,   dist: 105, time: 0.5, radius: 80, radStep: 8, kb: 520, dmg: 8, dmgStep: 0.25 },
    blast: { name: '爆破', icon: '💣', base: 60, cd: 12, cdStep: 0.8, cdMin: 5,   radius: 125, radStep: 10, dmg: 45, dmgStep: 0.25, kb: 650 }
  },
  skillOrder: ['dash', 'jump', 'blast'],
  enemies: {
    normal: { name: '普通', hp: 20, speed: 58, r: 12, dmg: 8, coin: 1, size: 30, mass: 1, hit: 0.7 },
    fast:   { name: '快速', hp: 9,  speed: 118, r: 10, dmg: 6, coin: 2, size: 26, mass: 0.8, hit: 0.7 },
    tank:   { name: '坦克', hp: 90, speed: 34, r: 18, dmg: 16, coin: 5, size: 44, mass: 3, hit: 0.9 },
    runner: { name: '冲锋', hp: 26, speed: 62, r: 11, dmg: 12, coin: 3, size: 28, mass: 1.2, hit: 0.7, charge: true },
    mid:    { name: '中Boss', hp: 200, speed: 66, charge: true, mid: true, r: 22, dmg: 3, coin: 20, size: 60, mass: 6, hit: 1.0 },
    boss:   { name: 'Boss', hp: 300, speed: 78, charge: true, r: 30, dmg: 28, coin: 50, size: 78, mass: 10, hit: 1.0 }
  },
  /* runner = telegraph then sprint in a line (from level 4); boss = periodic charge, dodgeable with dash / jump / sidestep */
  runnerFrom: 4,
  runnerWeight: function (L) { return L < 4 ? 0 : Math.min(45, 7 + 5 * (L - 4)); },     // relative to 100 for normals
  charge: function (type, L) {
    var s = ZS.CFG.softL(L, 30, 10);
    if (type === 'mid') return { cd: Math.max(2.8, 4.6 - 0.1 * s), tele: 0.75, speed: 300 + 3 * s, dur: 0.7, rec: 0.9, dm: 1, range: 400, min: 100, w: 25 };
    if (type === 'boss') return { cd: Math.max(3.2, 5.5 - 0.12 * s), tele: 0.85, speed: 340 + 4 * s, dur: 0.8, rec: 1.0, dm: 1.3, range: 440, min: 120, w: 34 };
    return { cd: Math.max(1.3, 3.4 - 0.2 * (s - 4)), tele: Math.max(0.45, 0.7 - 0.02 * Math.min(s, 20)), speed: Math.min(520, 390 + 6 * s), dur: 0.85, rec: 0.9, dm: 1.6, range: 330, min: 90, w: 13 };
  },
  midHp: function (L) { return 120 + 70 * ZS.CFG.softL(L, 40, 10); },
  midWave: function (L) { return L >= 5 && L % 3 === 2 ? 3 : L >= 10 && L % 3 === 1 ? 2 : 0; },     // mid-boss shows up at the end of this wave (0 = none)
  levelTag: function (L) { return ZS.CFG.isBossLevel(L) ? '👹Boss' : ZS.CFG.midWave(L) ? '👺中Boss' : ''; },
  bossHp: function (L) { return 250 + 150 * ZS.CFG.softL(L, 40, 10); },
  weapons: {
    pistol:  { name: '手枪',   icon: '🔫', dmg: 10,  rate: 3,   speed: 520, pellets: 1, fan: 0,    spread: 0.04, pierce: 0, life: 0.95, price: 0,   kick: 3,  shake: 1.2, len: 15, br: 3,   knock: 150, desc: '均衡的起始武器', up: { dmg: { base: 8, grow: 1.28, mul: 0.16, max: 40 }, rate: { base: 10, grow: 1.28, mul: 0.09, max: 40 }, spec: { name: '暴击', icon: '🎯', base: 14, grow: 1.3, max: 20, desc: '每级 +4% 暴击率(暴击×2,最多 80%)' } } },
    shotgun: { name: '霰弹枪', icon: '💥', dmg: 7,   rate: 1.1, speed: 480, pellets: 5, fan: 0.6,  spread: 0.05, pierce: 0, life: 0.45, price: 60,  kick: 7,  shake: 3,   len: 19, br: 3,   knock: 240, desc: '扇形5连发,近距离强', up: { dmg: { base: 22, grow: 1.27, mul: 0.2, max: 40 }, rate: { base: 24, grow: 1.27, mul: 0.1, max: 40 }, spec: { name: '弹丸', icon: '💥', base: 30, grow: 1.35, max: 20, desc: '每2级 +1 弹丸并加宽扇面' } } },
    smg:     { name: '冲锋枪', icon: '⚡', dmg: 4.5, rate: 10,  speed: 560, pellets: 1, fan: 0,    spread: 0.14, pierce: 0, life: 0.8,  price: 100, kick: 1.5,shake: 0.7, len: 17, br: 2.5, knock: 60,  desc: '超高射速', up: { dmg: { base: 14, grow: 1.32, mul: 0.17, max: 40 }, rate: { base: 16, grow: 1.32, mul: 0.08, max: 40 }, spec: { name: '稳定', icon: '🧲', base: 14, grow: 1.32, max: 20, desc: '每级 -7% 散布(有下限)' } } },
    sniper:  { name: '狙击枪', icon: '🎯', dmg: 38,  rate: 0.9, speed: 950, pellets: 1, fan: 0,    spread: 0,    pierce: 4, life: 1.3,  price: 150, kick: 9,  shake: 4,   len: 27, br: 3.5, knock: 260, desc: '子弹可穿透多个敌人', up: { dmg: { base: 20, grow: 1.33, mul: 0.22, max: 40 }, rate: { base: 22, grow: 1.33, mul: 0.1, max: 40 }, spec: { name: '穿透', icon: '➰', base: 24, grow: 1.35, max: 20, desc: '每2级 +1 穿透' } } },
    cannon:  { name: '炮',     icon: '💣', dmg: 22,  rate: 0.75,speed: 280, pellets: 1, fan: 0,    spread: 0,    pierce: 0, life: 0.55, price: 80,  kick: 8,  shake: 3.5, len: 22, br: 6,   knock: 280, explodeR: 46, desc: '抛射炮弹,落地爆炸;每次随机爆破/冰冻/火焰/分裂弹', up: { dmg: { base: 20, grow: 1.3, mul: 0.18, max: 40 }, rate: { base: 22, grow: 1.3, mul: 0.1, max: 40 }, spec: { name: '弹径', icon: '💥', base: 24, grow: 1.32, max: 20, desc: '每级扩大爆炸范围' } } },
    boomerang:{ name: '回旋镖', icon: '🪃', dmg: 12,  rate: 1.35,speed: 400, pellets: 1, fan: 0,    spread: 0,    pierce: 99,life: 1.8,  price: 90,  kick: 4,  shake: 1.5, len: 18, br: 10,  knock: 180, maxFlight: 2, range: 190, desc: '掷出后飞回,来回都能打中并穿透', up: { dmg: { base: 16, grow: 1.28, mul: 0.16, max: 40 }, rate: { base: 16, grow: 1.28, mul: 0.1, max: 40 }, spec: { name: '连掷', icon: '➰', base: 22, grow: 1.32, max: 20, desc: '每3级 +1 同时在场的回旋镖' } } },
    mine:    { name: '地雷',   icon: '🧨', dmg: 28,  rate: 0.55,speed: 0,   pellets: 1, fan: 0,    spread: 0,    pierce: 0, life: 20,   price: 100, kick: 2,  shake: 2,   len: 12, br: 8,   knock: 320, maxMines: 4, explodeR: 50, arm: 0.28, desc: '在脚下埋雷,敌人踩上爆炸;场上数量有上限', up: { dmg: { base: 20, grow: 1.3, mul: 0.18, max: 40 }, rate: { base: 24, grow: 1.3, mul: 0.1, max: 40 }, spec: { name: '布雷', icon: '➕', base: 26, grow: 1.32, max: 20, desc: '每2级 +1 同时存在的地雷,并略增爆炸范围' } } }
  },
  weaponOrder: ['pistol', 'shotgun', 'smg', 'sniper', 'cannon', 'boomerang', 'mine'],
  upgrades: [
    { id: 'hp',  name: '最大生命', icon: '❤️', base: 2000, flat: true, add: 1, max: 10, desc: '每颗 2000 金币,最多 +10 颗(最多 13 颗)' },
    { id: 'mag', name: '金币磁铁', icon: '🧲', base: 30, max: 8, desc: '' }
  ],
  autoAim: { price: 10000, name: '自动瞄准', icon: '🎯', desc: '右手松开时,自动瞄准并射击最近的怪物' },   // premium permanent purchase; without it you only shoot by dragging
  priceGrow: 1.4                                          // price = base * 1.4^level
};
/* paid coin packs: hidden while IAP_ENABLED is false; buy() never grants coins or fakes a payment */
ZS.IAP_ENABLED = false;
ZS.IAP_PACKS = [
  { id: 'pack_s', name: '一小袋金币', coins: 800,  priceLabel: '即将开放' },
  { id: 'pack_m', name: '一袋金币',   coins: 2500, priceLabel: '即将开放' },
  { id: 'pack_l', name: '一大箱金币', coins: 8000, priceLabel: '即将开放' }
];
ZS.IAP = {
  packs: function () { return ZS.IAP_PACKS || []; },
  enabled: function () { return !!ZS.IAP_ENABLED; },
  buy: function (/* id */) { return false; }
};
ZS.CFG.priceG = function (base, grow, lvl) { return Math.round(base * Math.pow(grow, lvl)); };
ZS.CFG.price = function (base, lvl) { return Math.round(base * Math.pow(ZS.CFG.priceGrow, lvl)); };
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
