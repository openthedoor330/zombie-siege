/* audio.js — placeholder SFX built from oscillators/noise. Mute stored in save. */
(function (root) {
var ZS = root.ZS, last = {};
var A = ZS.Audio = {
  play: function (name) {
    if (ZS.Storage.data.mute) return;
    var now = ZS.Platform.now(), gap = A.gaps[name] || 0;
    if (now - (last[name] || -1e9) < gap) return; last[name] = now;
    var f = A.defs[name]; if (f) f(ZS.Platform.audio);
  },
  gaps: { shoot: 45, hit: 40, kill: 50, coin: 60, hurt: 150, warn: 300, charge: 120 },
  defs: {
    shoot: function (a) { a.noise(0.06, 0.07, 3000); a.tone(300, 0.07, 'square', 0.04, 90); },
    shotgun: function (a) { a.noise(0.18, 0.16, 1800); a.tone(120, 0.15, 'sawtooth', 0.06, 50); },
    sniper: function (a) { a.noise(0.22, 0.14, 4000); a.tone(500, 0.25, 'sawtooth', 0.07, 60); },
    hit: function (a) { a.tone(180, 0.05, 'triangle', 0.05, 120); },
    kill: function (a) { a.tone(220, 0.12, 'sawtooth', 0.06, 70); },
    coin: function (a) { a.tone(880, 0.06, 'square', 0.04); a.tone(1320, 0.08, 'square', 0.035); },
    hurt: function (a) { a.tone(140, 0.22, 'sawtooth', 0.12, 50); a.noise(0.15, 0.1, 800); },
    buy: function (a) { a.tone(660, 0.08, 'triangle', 0.1); setTimeout(function () { a.tone(990, 0.12, 'triangle', 0.1); }, 70); },
    deny: function (a) { a.tone(130, 0.14, 'square', 0.07); },
    click: function (a) { a.tone(520, 0.04, 'square', 0.05); },
    wave: function (a) { a.tone(330, 0.2, 'triangle', 0.1); setTimeout(function () { a.tone(440, 0.25, 'triangle', 0.1); }, 140); },
    boss: function (a) { a.tone(90, 0.7, 'sawtooth', 0.14, 45); a.noise(0.5, 0.1, 500); },
    clear: function (a) { a.tone(523, 0.12, 'triangle', 0.1); setTimeout(function () { a.tone(659, 0.12, 'triangle', 0.1); }, 110); setTimeout(function () { a.tone(784, 0.2, 'triangle', 0.1); }, 220); },
    dash: function (a) { a.noise(0.15, 0.1, 5000); a.tone(400, 0.14, 'sine', 0.08, 1100); },
    jump: function (a) { a.tone(250, 0.22, 'sine', 0.1, 700); },
    land: function (a) { a.noise(0.2, 0.14, 700); a.tone(130, 0.18, 'sine', 0.12, 50); },
    blast: function (a) { a.noise(0.45, 0.2, 1400); a.tone(110, 0.4, 'sawtooth', 0.12, 35); },
    warn: function (a) { a.tone(700, 0.12, 'square', 0.07, 900); setTimeout(function () { a.tone(700, 0.12, 'square', 0.07, 900); }, 130); },
    charge: function (a) { a.noise(0.25, 0.1, 2500); a.tone(200, 0.3, 'sawtooth', 0.09, 600); },
    heal: function (a) { a.tone(520, 0.1, 'sine', 0.1); setTimeout(function () { a.tone(780, 0.14, 'sine', 0.1); }, 80); },
    die: function (a) { a.tone(300, 0.9, 'sawtooth', 0.14, 40); }
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
