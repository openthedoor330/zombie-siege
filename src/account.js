/* account.js — guest + email/password accounts via the local game API.
   前端一律请求相对路径 ZS.API_BASE（默认 'api/'），所以在 /game/ 下会打到 /game/api/。
   服务器暂时不可达时进度只写本机,连上后再同步。 */
(function (root) {
var ZS = root.ZS;
ZS.API_BASE = 'api/';

var SESSION_KEY = 'zs_session_token';
var DEVICE_KEY = 'zs_device_token';
var CLOUD_DEBOUNCE = 2000;
var OFFLINE_RETRY = 15000;
var SAVE_KEYS = ['bestWaves','bestKills','mute','shake','daily','trialWeapon','runs','coins','owned','weapon','lv','wl','autoAim','autoOn','sk','level','cleared','bestLevel','fails','account','petName','named','reachedAt','hero','heroPicked'];

function cloneSave(d) {
  try { return JSON.parse(JSON.stringify(d)); } catch (e) { return null; }
}
function maxLevel(s) { if (!s) return 0; return Math.max(s.cleared | 0, s.bestLevel | 0); }
function isFresh(s) {
  if (!s) return true;
  var lv = s.lv || {}, sk = s.sk || {}, owned = s.owned || {}, wl = s.wl || {}, k, up = (lv.hp | 0) + (lv.mag | 0), skn = (sk.dash | 0) + (sk.jump | 0) + (sk.blast | 0), wpn = 0, wlu = 0, w;
  for (k in owned) if (k !== 'pistol' && owned[k]) wpn++;
  for (k in wl) { w = wl[k] || {}; wlu += (w.dmg | 0) + (w.rate | 0) + (w.spec | 0); }
  return (s.cleared | 0) === 0 && (s.bestLevel | 0) === 0 && (s.coins | 0) === 0 && (s.runs | 0) === 0 && up === 0 && skn === 0 && wpn === 0 && wlu === 0 && !s.autoAim;
}
function fingerprint(s) {
  return [s.cleared | 0, s.level | 0, s.coins | 0, s.bestWaves | 0, s.autoAim ? 1 : 0, JSON.stringify(s.lv || {}), JSON.stringify(s.wl || {}), JSON.stringify(s.sk || {})].join('|');
}
function summary(s) {
  return { cleared: s.cleared | 0, level: Math.max(1, s.level | 0), coins: s.coins | 0, bestLevel: s.bestLevel | 0, maxLevel: maxLevel(s) };
}
function newToken() {
  var b = new Uint8Array(24), i, s;
  if (root.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
  else for (i = 0; i < 24; i++) b[i] = (Math.random() * 256) | 0;
  s = btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return s;
}
function deviceToken(rotate) {
  var P = ZS.Platform, t;
  if (!rotate) {
    t = P.storage.get(DEVICE_KEY);
    if (t && /^[A-Za-z0-9_-]{16,80}$/.test(t)) return t;
  }
  t = newToken();
  P.storage.set(DEVICE_KEY, t);
  return t;
}

var A = ZS.Account = {
  mode: 'guest',            // 'guest' | 'email'
  email: null,
  uid: null,
  token: null,
  started: false,
  ready: true,
  statusMsg: '',
  offline: false,
  _timer: null,
  _pending: false,
  _writing: false,
  _offlineUntil: 0,

  /* ---- save helpers (pure; also used by tests) ---- */
  maxLevel: maxLevel,
  isFresh: isFresh,
  summary: summary,
  chooseSave: function (local, cloud) {
    if (!cloud || isFresh(cloud)) return { pick: 'local', reason: 'cloud-empty', local: summary(local || {}), cloud: summary(cloud || {}) };
    if (!local || isFresh(local)) return { pick: 'cloud', reason: 'local-empty', local: summary(local || {}), cloud: summary(cloud || {}) };
    var lm = maxLevel(local), cm = maxLevel(cloud);
    if (lm > cm) return { pick: 'local', reason: 'local-ahead', local: summary(local), cloud: summary(cloud) };
    if (cm > lm) return { pick: 'cloud', reason: 'cloud-ahead', local: summary(local), cloud: summary(cloud) };
    if (fingerprint(local) === fingerprint(cloud)) return { pick: 'local', reason: 'same', local: summary(local), cloud: summary(cloud) };
    return { pick: 'ask', reason: 'ambiguous', local: summary(local), cloud: summary(cloud) };
  },

  /* GitHub Pages is HTTPS; the live API is plain HTTP, so mixed content would be blocked.
     This copy plays as guest + localStorage. The Singapore /game/ site still uses api/. */
  pagesHost: function (host) {
    host = host || '';
    try { if (!host && root.location) host = location.hostname || ''; } catch (e) {}
    return /\.github\.io$/i.test(host);
  },
  /* API is a feature on the live HTTP site; Pages / file:// stay local-only */
  emailEnabled: function () { return !A.pagesHost(); },

  status: function () {
    return {
      mode: A.mode, email: A.email, uid: A.uid, started: A.started, ready: A.ready,
      emailEnabled: A.emailEnabled(), label: A.mode === 'email' && A.email ? A.email : '游客',
      level: ZS.Storage.data.level, cleared: ZS.Storage.data.cleared, coins: ZS.Storage.data.coins,
      msg: A.statusMsg, offline: A.offline
    };
  },

  failCount: function (L) { var f = ZS.Storage.data.fails || {}; return Math.min(5, f[L] | 0); },
  coinMul: function (L) { return 1 + 0.1 * A.failCount(L == null ? ZS.Main.G.level : L); },
  recordFail: function (L) {
    var d = ZS.Storage.data; d.fails = d.fails || {}; d.fails[L] = Math.min(5, (d.fails[L] | 0) + 1); ZS.Storage.save();
  },
  resetFails: function (L) {
    var d = ZS.Storage.data; if (!d.fails) return; d.fails[L] = 0; ZS.Storage.touch();
  },

  /* ---- HTTP ---- */
  reachable: function () {
    try {
      if (!root.location) return false;
      if (location.protocol === 'file:') return false;
      if (A.pagesHost(location.hostname)) return false;
    } catch (e) { return false; }
    return typeof fetch === 'function';
  },
  api: function (method, path, body) {
    if (!A.reachable()) {
      A.markOffline();
      var offline = new Error('offline');
      offline.code = 'offline';
      return Promise.reject(offline);
    }
    var url = (ZS.API_BASE || 'api/') + String(path || '').replace(/^\//, '');
    var opts = { method: method, headers: { 'Accept': 'application/json' } };
    if (body != null) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    if (A.token) opts.headers.Authorization = 'Bearer ' + A.token;
    return fetch(url, opts).then(function (res) {
      return res.json().then(function (j) {
        if (!res.ok || j.ok === false) {
          var err = new Error(j.error || ('HTTP ' + res.status));
          err.status = res.status; err.code = j.code || 'error'; err.body = j;
          throw err;
        }
        A.offline = false;
        return j;
      }, function () {
        var err = new Error('HTTP ' + res.status);
        err.status = res.status; err.code = 'bad_response';
        throw err;
      });
    }).catch(function (e) {
      if (!e.status || e.status >= 500 || e.code === 'bad_response') A.markOffline();
      throw e;
    });
  },
  markOffline: function () {
    A.offline = true;
    A._offlineUntil = Date.now() + OFFLINE_RETRY;
  },

  applySession: function (j, asStart) {
    if (!j || !j.account) return;
    if (j.token) {
      A.token = j.token;
      ZS.Platform.storage.set(SESSION_KEY, j.token);
    }
    A.uid = j.account.id || A.uid;
    A.email = j.account.email || null;
    A.mode = j.account.mode === 'email' ? 'email' : 'guest';
    if (asStart) A.started = true;
    A.persistAccount();
  },

  /* ---- lifecycle ---- */
  init: function () {
    var d = ZS.Storage.data, acc, raw = ZS.Platform.storage.get('zs_save_v1');
    if (!d.fails || typeof d.fails !== 'object') d.fails = {};
    if (!d.account || typeof d.account !== 'object') d.account = { mode: 'guest', email: null, uid: null, started: false };
    acc = d.account;
    if (acc.mode !== 'email') acc.mode = 'guest';
    if (!acc.started && raw) acc.started = true;
    A.mode = acc.mode === 'email' ? 'email' : 'guest';
    A.email = acc.email || null;
    A.uid = acc.uid || null;
    A.started = !!acc.started;
    A.token = ZS.Platform.storage.get(SESSION_KEY) || null;
    A.ready = true;
    /* guest account is created on first open so progress can auto-save; started stays false until they tap 开始游戏 */
    A.resumeSession().catch(function () {});
  },

  persistAccount: function () {
    var d = ZS.Storage.data;
    d.account = { mode: A.mode, email: A.email, uid: A.uid, started: A.started };
    ZS.Storage.save();
  },

  loginGuest: function () {
    A.mode = 'guest'; A.started = true; A.statusMsg = ''; A.persistAccount();
    A.ensureSession().then(function () { return A.pullCloud(); }).then(function (cloud) {
      if (cloud) return A.mergeWithCloud(cloud);
    }).catch(function () {});
    if (ZS.Board && !ZS.Board.named()) ZS.Board.openName(false);
  },

  ensureSession: function () {
    if (A.token && A.uid) return Promise.resolve(A.token);
    return A.api('POST', 'guest', { deviceToken: deviceToken() }).then(function (j) {
      A.applySession(j);
      return A.token;
    }).catch(function (e) { return null; });
  },

  resumeSession: function () {
    if (A.token) {
      return A.api('GET', 'me').then(function (j) {
        A.applySession(j, !!A.started);
        if (A.started) return A.mergeWithCloud(j.save);
      }).catch(function () {
        /* session expired or offline: keep local account, retry later */
        A.token = null;
        try { ZS.Platform.storage.set(SESSION_KEY, ''); } catch (e2) {}
        return A.ensureSession();
      });
    }
    return A.ensureSession().then(function (tok) {
      if (!tok || !A.started) return;
      return A.pullCloud().then(function (cloud) { if (cloud) return A.mergeWithCloud(cloud); });
    });
  },

  promptAuth: function (title) {
    return new Promise(function (resolve) {
      if (!ZS.Platform.promptAuth) { resolve(null); return; }
      ZS.Platform.promptAuth({
        title: title || '绑定邮箱',
        hint: '绑定后换手机也能接着玩。这台手机上的进度会一起带走。',
        email: A.email || ''
      }, function (creds) { resolve(creds || null); });
    });
  },

  startEmailLogin: function () {
    if (!A.reachable()) {
      var msg = '这个页面是离线试玩,登录、排行榜和云存档请到 http://8.222.156.217/game/ 使用。这里点「开始游戏」就能玩,进度存在这台设备。';
      A.statusMsg = msg;
      if (ZS.UI && ZS.UI.showNote) ZS.UI.showNote('当前是离线试玩', msg);
      return Promise.resolve(false);
    }
    return A.promptAuth('绑定邮箱').then(function (creds) {
      if (!creds || !creds.email) return false;
      var local = cloneSave(ZS.Storage.data);
      var isReset = creds.action === 'reset';
      if (isReset && (!creds.code || !creds.password)) return false;
      if (!isReset && !creds.password) return false;
      var path = isReset ? 'reset' : (creds.action === 'register' ? 'register' : 'login');
      var body = isReset
        ? { email: creds.email, code: creds.code, password: creds.password, deviceToken: deviceToken() }
        : { email: creds.email, password: creds.password, deviceToken: deviceToken(), save: local };
      A.statusMsg = isReset ? '正在重置…' : (creds.action === 'register' ? '绑定中…' : '登录中…');
      return A.api('POST', path, body).then(function (j) {
        A.applySession(j, true);
        A.statusMsg = '';
        var title = isReset ? '密码已重置' : (j.upgraded || creds.action === 'register' ? '邮箱已绑定' : '登录成功');
        var bodyNote = isReset ? '已用新密码登录。换一台手机时,用这个邮箱和新密码就能继续玩。' : '进度会自动保存。换一台手机时,用这个邮箱登录就能继续玩。';
        var after = function () {
          if (ZS.Board && !ZS.Board.named()) ZS.Board.openName(false);
        };
        if (ZS.UI && ZS.UI.showNote) ZS.UI.showNote(title, bodyNote, after);
        else after();
        return A.mergeWithCloud(j.save, local).then(function () { return true; });
      }).catch(function (e) {
        var msg = (e && e.message) || '暂时连不上服务器';
        if (e && e.status === 409) msg = '这个邮箱已经注册过了,点「已有账号，登录」就可以';
        if (e && e.code === 'invalid_credentials') msg = '邮箱或密码不对,再试一次';
        if (e && e.code === 'bad_code') msg = (e && e.message) || '验证码不对或已过期,请重新获取';
        if (e && e.code === 'too_many_attempts') msg = '试错次数太多,请重新获取验证码';
        if (e && e.code === 'rate_limit') msg = (e && e.message) || '试得太勤了,过几分钟再来';
        if (e && e.code === 'offline') msg = '暂时连不上服务器,稍后再试。先点「开始游戏」也能玩,进度先存在这台手机。';
        A.statusMsg = msg;
        if (ZS.UI && ZS.UI.showNote) ZS.UI.showNote(isReset ? '没重置成功' : '没绑定上', msg);
        return false;
      });
    });
  },

  pullCloud: function () {
    if (!A.token) return Promise.resolve(null);
    return A.api('GET', 'save').then(function (j) { return j.save || null; }).catch(function () { return null; });
  },

  mergeWithCloud: function (cloud, local) {
    local = local || cloneSave(ZS.Storage.data);
    var c = A.chooseSave(local, cloud);
    if (c.pick === 'cloud') { A.applySave(cloud); return A.pushCloud(true); }
    if (c.pick === 'local' || c.pick === 'same') { return A.pushCloud(true); }
    return new Promise(function (resolve) {
      if (!ZS.UI || !ZS.UI.openMerge) { A.pushCloud(true).then(function () { resolve(); }); return; }
      ZS.UI.openMerge(c, function (pick) {
        if (pick === 'cloud') A.applySave(cloud);
        A.pushCloud(true).then(function () { resolve(); });
      });
    });
  },

  applySave: function (o) {
    if (!o) return;
    ZS.Storage.adopt(o);
    var d = ZS.Storage.data;
    d.account = { mode: A.mode, email: A.email, uid: A.uid, started: true };
    ZS.Storage.save();
    if (ZS.Economy) ZS.Economy.sync();
    if (ZS.Main && ZS.Main.G) ZS.Main.G.selLevel = Math.max(1, d.level | 0);
  },

  scheduleCloud: function () {
    A._pending = true;
    if (A._timer) return;
    var wait = CLOUD_DEBOUNCE;
    if (A.offline && Date.now() < A._offlineUntil) wait = Math.max(wait, A._offlineUntil - Date.now());
    A._timer = setTimeout(function () { A._timer = null; A.flushCloud(); }, wait);
  },

  flushCloud: function () {
    if (A._timer) { clearTimeout(A._timer); A._timer = null; }
    if (!A._pending) return Promise.resolve();
    A._pending = false;
    return A.pushCloud(false);
  },

  pushCloud: function (force) {
    if (A._writing && !force) { A._pending = true; return Promise.resolve(); }
    var go = function () {
      if (!A.token) return Promise.resolve();
      A._writing = true;
      var body = { save: cloneSave(ZS.Storage.data) };
      return A.api('PUT', 'save', body).then(function () {
        A._writing = false;
        if (A._pending) A.flushCloud();
      }).catch(function (e) {
        A._writing = false;
        if (e && e.code === 'level_jump') A.statusMsg = e.message;
        else A._pending = true;
      });
    };
    if (!A.token) {
      if (!A.started) return Promise.resolve();
      return A.ensureSession().then(function (t) { return t ? go() : Promise.resolve(); });
    }
    return go();
  },

  logout: function () {
    var tok = A.token;
    var done = function () {
      A.token = null;
      try { ZS.Platform.storage.set(SESSION_KEY, ''); } catch (e2) {}
      deviceToken(true);
      A.mode = 'guest'; A.email = null; A.uid = null; A.started = true;
      A.statusMsg = '已退出邮箱,进度还留在这台手机';
      A.persistAccount();
    };
    if (!tok) { done(); return Promise.resolve(); }
    return A.api('POST', 'logout', {}).then(done, done);
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
