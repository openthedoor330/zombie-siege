/* platform.js — the ONLY file that touches DOM / wx.*  (canvas, touch, keys, storage, audio, time)
   To port to WeChat mini-game: the `isWx` branches below are already sketched; everything else is platform-free. */
(function (root) {
'use strict';
var ZS = root.ZS = root.ZS || {};
var isWx = (typeof wx !== 'undefined') && (typeof document === 'undefined' || !document.createElement);
var P = ZS.Platform = { isWx: isWx, LW: 360, W: 360, H: 640, scale: 1, dpr: 1, cssW: 360, cssH: 640, safeTop: 0 };
var canvas, ctx, sysInfo, resizeCbs = [], touchH = null, keyCb = null, hideCb = null, rect = null;

/* ---------- canvas ---------- */
P.init = function () {
  if (isWx) {
    canvas = wx.createCanvas(); sysInfo = wx.getSystemInfoSync();
    P.dpr = Math.min(sysInfo.pixelRatio || 2, 2);
    P.safeTop = (sysInfo.safeArea && sysInfo.safeArea.top) || 0;
  } else {
    canvas = document.createElement('canvas'); document.body.appendChild(canvas);
    P.dpr = Math.min(root.devicePixelRatio || 1, 2);
    root.addEventListener('resize', function () { layout(); });
    root.addEventListener('orientationchange', function () { setTimeout(layout, 120); });
    bindDomInput();
  }
  ctx = canvas.getContext('2d'); P.ctx = ctx;
  layout();
  if (isWx) bindWxInput();
  return ctx;
};
function measureSafeInsets() {
  if (typeof document === 'undefined' || !document.body) return { top: 0, bottom: 0 };
  var d = document.createElement('div');
  d.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(d);
  var cs = getComputedStyle(d), top = parseFloat(cs.paddingTop) || 0, bottom = parseFloat(cs.paddingBottom) || 0;
  d.parentNode.removeChild(d);
  return { top: top, bottom: bottom };
}
function layout() {
  var aw = isWx ? sysInfo.windowWidth : root.innerWidth, ah = isWx ? sysInfo.windowHeight : root.innerHeight;
  var cw = aw, ch = ah;
  if (aw / ah > 0.7) cw = Math.round(ah * 0.5625);              // desktop / landscape: centred portrait column
  var H = Math.max(520, Math.min(820, P.LW * ch / cw));          // logical height adapts to phone aspect
  if (cw * H / P.LW > ch) cw = Math.round(ch * P.LW / H); else ch = Math.round(cw * H / P.LW);
  P.cssW = cw; P.cssH = ch; P.W = P.LW; P.H = H;
  canvas.width = Math.round(cw * P.dpr); canvas.height = Math.round(ch * P.dpr);
  P.scale = canvas.width / P.LW;
  if (!isWx) {
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.style.left = Math.round((aw - cw) / 2) + 'px'; canvas.style.top = Math.round((ah - ch) / 2) + 'px';
    var inset = measureSafeInsets(), k = P.LW / Math.max(1, P.cssW);
    P.safeTop = Math.max(0, Math.min(80, inset.top * k));
    P.safeBottom = Math.max(0, Math.min(80, inset.bottom * k));
  }
  rect = null;
  for (var i = 0; i < resizeCbs.length; i++) resizeCbs[i]();
}
P.onResize = function (cb) { resizeCbs.push(cb); };
P.beginFrame = function () { ctx.setTransform(P.scale, 0, 0, P.scale, 0, 0); };
P.createCanvas = function (w, h) {            // offscreen canvas (device pixels)
  if (isWx) { var c = wx.createCanvas(); c.width = w; c.height = h; return c; }
  var c2 = document.createElement('canvas'); c2.width = w; c2.height = h; return c2;
};

/* ---------- input: touches in LOGICAL coords ---------- */
P.onTouch = function (h) { touchH = h; };
P.onKey = function (cb) { keyCb = cb; };
function toLogical(cx, cy) {
  if (!rect) rect = canvas.getBoundingClientRect();
  return [(cx - rect.left) * P.LW / rect.width, (cy - rect.top) * P.H / rect.height];
}
function bindDomInput() {
  var opt = { passive: false };
  function wrap(type) {
    return function (e) {
      e.preventDefault(); P.audio.unlock();
      if (!touchH) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], p = toLogical(t.clientX, t.clientY);
        touchH[type](t.identifier, p[0], p[1]);
      }
    };
  }
  canvas.addEventListener('touchstart', wrap('start'), opt);
  canvas.addEventListener('touchmove', wrap('move'), opt);
  canvas.addEventListener('touchend', wrap('end'), opt);
  canvas.addEventListener('touchcancel', wrap('end'), opt);
  var down = false;                                       // mouse fallback for desktop (touch id = -1)
  canvas.addEventListener('mousedown', function (e) { P.audio.unlock(); down = true; var p = toLogical(e.clientX, e.clientY); touchH && touchH.start(-1, p[0], p[1]); });
  root.addEventListener('mousemove', function (e) { if (!down) return; var p = toLogical(e.clientX, e.clientY); touchH && touchH.move(-1, p[0], p[1]); });
  root.addEventListener('mouseup', function (e) { if (!down) return; down = false; var p = toLogical(e.clientX, e.clientY); touchH && touchH.end(-1, p[0], p[1]); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  root.addEventListener('keydown', function (e) { if (keyCb) { keyCb(e.code, true); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); } });
  root.addEventListener('keyup', function (e) { keyCb && keyCb(e.code, false); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && hideCb) hideCb(); });
  root.addEventListener('blur', function () { hideCb && hideCb(); });
}
function bindWxInput() {
  function wrap(type) {
    return function (res) {
      if (!touchH) return;
      for (var i = 0; i < res.changedTouches.length; i++) {
        var t = res.changedTouches[i];
        touchH[type](t.identifier, t.clientX * P.LW / sysInfo.windowWidth * (P.cssW ? 1 : 1), t.clientY * P.H / sysInfo.windowHeight);
      }
    };
  }
  wx.onTouchStart(wrap('start')); wx.onTouchMove(wrap('move')); wx.onTouchEnd(wrap('end')); wx.onTouchCancel(wrap('end'));
  wx.onHide && wx.onHide(function () { hideCb && hideCb(); });
}
P.onHide = function (cb) { hideCb = cb; };

/* ignore the leftover click/tap that opened this overlay (common on iOS) */
function bindOverlayDismiss(wrap, finish) {
  var openedAt = Date.now();
  function maybe(ev) {
    if (ev.target !== wrap) return;
    if (Date.now() - openedAt < 600) return;
    ev.preventDefault && ev.preventDefault();
    finish(null);
  }
  wrap.addEventListener('click', maybe);
  wrap.addEventListener('touchend', maybe, { passive: false });
}
function bindKeyboardLift(wrap) {
  if (!root.visualViewport) return function () {};
  function place() {
    var vv = visualViewport, small = vv.height < 520;
    wrap.style.alignItems = small ? 'flex-start' : 'center';
    wrap.style.paddingTop = small ? Math.max(8, (vv.offsetTop || 0) + 10) + 'px' : '0';
    wrap.style.paddingBottom = '12px';
    wrap.style.overflowY = 'auto';
  }
  visualViewport.addEventListener('resize', place);
  visualViewport.addEventListener('scroll', place);
  place();
  return function () {
    try { visualViewport.removeEventListener('resize', place); visualViewport.removeEventListener('scroll', place); } catch (e) {}
  };
}

/* cute text prompt (web: DOM overlay; wx: showModal). cb(value|null). */
P.promptText = function (opts, cb) {
  opts = opts || {};
  P.closePrompt();
  if (isWx) {
    try {
      wx.showModal({
        title: opts.title || '', content: opts.hint || '', editable: true,
        placeholderText: opts.placeholder || '', confirmText: opts.ok || '确定', cancelText: opts.cancel || '取消',
        success: function (res) { cb(res.confirm ? (res.content || '') : null); }
      });
    } catch (e) { cb(null); }
    return;
  }
  var wrap = document.createElement('div'); wrap.id = 'zs-prompt';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(90,40,80,.45);font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;';
  var box = document.createElement('form');
  box.style.cssText = 'background:#fff7f1;border:4px solid #ffb3d1;border-radius:22px;padding:22px 20px 16px;width:min(320px,90vw);box-shadow:0 8px 0 rgba(120,60,110,.25);color:#6b4a5e;';
  box.innerHTML = '<div style="font-size:20px;font-weight:700;text-align:center;margin-bottom:8px"></div>'
    + '<div style="font-size:13px;text-align:center;line-height:1.45;margin-bottom:12px;color:#8a657c;white-space:pre-wrap"></div>'
    + '<input type="' + (opts.type || 'email') + '" required autocomplete="email" inputmode="email" style="width:100%;box-sizing:border-box;border:2px solid #ffb3d1;border-radius:14px;padding:10px 12px;font-size:16px;margin-bottom:12px;background:#fff;color:#5b3f55;outline:none">'
    + '<div style="display:flex;gap:10px"><button type="button" data-act="cancel" style="flex:1;border:0;border-radius:16px;padding:12px 0;font-size:15px;font-weight:700;background:#e8d7f2;color:#5b3f55"></button>'
    + '<button type="submit" style="flex:1;border:0;border-radius:16px;padding:12px 0;font-size:15px;font-weight:700;background:#ffa8c8;color:#fff"></button></div>';
  box.querySelector('div').textContent = opts.title || '';
  box.querySelectorAll('div')[1].textContent = opts.hint || '';
  box.querySelector('input').placeholder = opts.placeholder || ''; if (opts.value) box.querySelector('input').value = opts.value;
  box.querySelector('[data-act=cancel]').textContent = opts.cancel || '取消';
  box.querySelector('[type=submit]').textContent = opts.ok || '确定';
  var lift = null;
  function finish(v) { if (lift) lift(); P.closePrompt(); cb(v); }
  box.querySelector('[data-act=cancel]').addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); finish(null); });
  box.addEventListener('submit', function (ev) { ev.preventDefault(); finish(box.querySelector('input').value); });
  box.addEventListener('click', function (ev) { ev.stopPropagation(); });
  bindOverlayDismiss(wrap, finish);
  wrap.appendChild(box); document.body.appendChild(wrap);
  lift = bindKeyboardLift(wrap);
  setTimeout(function () { try { box.querySelector('input').focus(); } catch (e2) {} }, 50);
};
P.closePrompt = function () { var n = typeof document !== 'undefined' && document.getElementById('zs-prompt'); if (n && n.parentNode) n.parentNode.removeChild(n); };

/* bind / login / forgot-password. cb({action,email,password,code?}|null). */
P.promptAuth = function (opts, cb) {
  opts = opts || {};
  P.closePrompt();
  if (typeof document === 'undefined' || (typeof wx !== 'undefined' && typeof wx.showModal === 'function' && !document.body)) {
    try {
      wx.showModal({
        title: opts.title || '绑定邮箱', content: opts.hint || '请输入邮箱', editable: true,
        placeholderText: 'you@example.com', confirmText: '下一步', cancelText: '取消',
        success: function (r1) {
          if (!r1.confirm) { cb(null); return; }
          var email = (r1.content || '').trim();
          wx.showModal({
            title: '密码', content: '至少 6 位。若要重置密码，请在网页上使用「忘记密码」。', editable: true, placeholderText: '密码',
            confirmText: '下一步', cancelText: '取消',
            success: function (r2) {
              if (!r2.confirm) { cb(null); return; }
              wx.showModal({
                title: '绑定还是登录?', content: email, confirmText: '绑定', cancelText: '登录',
                success: function (r3) {
                  cb({ action: r3.confirm ? 'register' : 'login', email: email, password: r2.content || '' });
                }
              });
            }
          });
        }
      });
    } catch (e) { cb(null); }
    return;
  }
  var wrap = document.createElement('div'); wrap.id = 'zs-prompt';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(90,40,80,.45);font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;';
  var box = document.createElement('form');
  box.setAttribute('action', 'javascript:');
  box.setAttribute('novalidate', 'novalidate');
  box.style.cssText = 'background:#fff7f1;border:4px solid #ffb3d1;border-radius:22px;padding:22px 20px 16px;width:min(320px,90vw);box-shadow:0 8px 0 rgba(120,60,110,.25);color:#6b4a5e;';
  var lift = null, step = 'auth', holdEmail = opts.email || '';
  function finish(v) { if (lift) lift(); P.closePrompt(); cb(v); }
  function setErr(msg) { var n = box.querySelector('[data-role=err]'); if (n) n.textContent = msg || ''; }
  function inp(name, type, extra) {
    extra = extra || '';
    return '<input name="' + name + '" type="' + type + '" ' + extra + ' style="width:100%;box-sizing:border-box;border:2px solid #ffb3d1;border-radius:14px;padding:12px;font-size:16px;margin-bottom:8px;background:#fff;color:#5b3f55;outline:none;-webkit-user-select:text">';
  }
  function btn(act, label, kind, submit) {
    var bg = kind === 'pink' ? '#ffa8c8' : kind === 'blue' ? '#5a7ec8' : '#e8d7f2';
    var fg = kind === 'ghost' ? '#5b3f55' : '#fff';
    var typ = submit ? 'submit' : 'button';
    return '<button type="' + typ + '" data-act="' + act + '" style="width:100%;border:0;border-radius:16px;padding:13px 0;font-size:16px;font-weight:700;background:' + bg + ';color:' + fg + ';margin-bottom:8px">' + label + '</button>';
  }
  function renderAuth() {
    step = 'auth';
    box.innerHTML = '<div data-role="title" style="font-size:20px;font-weight:700;text-align:center;margin-bottom:8px"></div>'
      + '<div data-role="hint" style="font-size:13px;text-align:center;line-height:1.45;margin-bottom:12px;color:#8a657c;white-space:pre-wrap"></div>'
      + inp('email', 'email', 'autocomplete="username" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="邮箱"')
      + inp('password', 'password', 'autocomplete="current-password" placeholder="密码(至少 6 位)"')
      + '<div data-role="err" style="font-size:13px;text-align:center;color:#e06a6a;min-height:18px;margin-bottom:8px"></div>'
      + btn('register', '绑定邮箱', 'pink', true)
      + btn('login', '已有账号，登录', 'blue', false)
      + '<button type="button" data-act="forgot" style="width:100%;border:0;background:transparent;color:#c45a8c;font-size:15px;font-weight:700;padding:8px 0 10px;margin-bottom:4px;text-decoration:underline">忘记密码？</button>'
      + btn('cancel', '取消', 'ghost', false);
    box.querySelector('[data-role=title]').textContent = opts.title || '绑定邮箱';
    box.querySelector('[data-role=hint]').textContent = opts.hint || '绑定后换手机也能接着玩。这台手机上的进度会一起带走。';
    if (holdEmail) box.querySelector('[name=email]').value = holdEmail;
    setTimeout(function () { try { box.querySelector('[name=email]').focus(); } catch (e2) {} }, 50);
  }
  function renderForgot() {
    step = 'forgot';
    box.innerHTML = '<div data-role="title" style="font-size:20px;font-weight:700;text-align:center;margin-bottom:8px">忘记密码</div>'
      + '<div data-role="hint" style="font-size:13px;text-align:center;line-height:1.45;margin-bottom:12px;color:#8a657c;white-space:pre-wrap">输入绑定的邮箱，我们会寄送 6 位验证码。请在 15 分钟内使用。</div>'
      + inp('email', 'email', 'autocomplete="username" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="邮箱"')
      + '<div data-role="err" style="font-size:13px;text-align:center;color:#e06a6a;min-height:18px;margin-bottom:8px"></div>'
      + btn('send', '发送验证码', 'pink', true)
      + btn('back', '返回登录', 'blue', false)
      + btn('cancel', '取消', 'ghost', false);
    if (holdEmail) box.querySelector('[name=email]').value = holdEmail;
    setTimeout(function () { try { box.querySelector('[name=email]').focus(); } catch (e2) {} }, 50);
  }
  function renderCode() {
    step = 'code';
    box.innerHTML = '<div data-role="title" style="font-size:20px;font-weight:700;text-align:center;margin-bottom:8px">设置新密码</div>'
      + '<div data-role="hint" style="font-size:13px;text-align:center;line-height:1.45;margin-bottom:12px;color:#8a657c;white-space:pre-wrap"></div>'
      + inp('code', 'text', 'autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="6 位验证码"')
      + inp('password', 'password', 'autocomplete="new-password" placeholder="新密码(至少 6 位)"')
      + '<div data-role="err" style="font-size:13px;text-align:center;color:#e06a6a;min-height:18px;margin-bottom:8px"></div>'
      + btn('reset', '确认并登录', 'pink', true)
      + btn('resend', '重新发送验证码', 'blue', false)
      + btn('cancel', '取消', 'ghost', false);
    box.querySelector('[data-role=hint]').textContent = '验证码已发往 ' + holdEmail + '（如果该邮箱已注册）。15 分钟内有效，只能用一次。';
    setTimeout(function () { try { box.querySelector('[name=code]').focus(); } catch (e2) {} }, 50);
  }
  function readEmail() {
    var n = box.querySelector('[name=email]');
    return n ? (n.value || '').trim() : holdEmail;
  }
  function validMail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
  function sendCode() {
    var email = readEmail();
    if (!validMail(email)) { setErr('请填写正确的邮箱'); return Promise.resolve(false); }
    holdEmail = email;
    setErr('正在发送…');
    var api = ZS.Account && ZS.Account.api;
    if (!api) { setErr('暂时连不上服务器'); return Promise.resolve(false); }
    return api('POST', 'forgot', { email: email }).then(function (j) {
      setErr('');
      renderCode();
      return true;
    }).catch(function (e) {
      var msg = (e && e.message) || '暂时发不出去,请稍后再试';
      if (e && e.code === 'rate_limit') msg = (e && e.message) || '发送太勤了,请过一分钟再试';
      if (e && e.code === 'offline') msg = '暂时连不上服务器,请稍后再试';
      setErr(msg);
      return false;
    });
  }
  function creds(action) {
    var email = readEmail();
    var password = (box.querySelector('[name=password]') && box.querySelector('[name=password]').value) || '';
    if (!validMail(email)) { setErr('请填写正确的邮箱'); return; }
    if (password.length < 6) { setErr('密码至少 6 位'); return; }
    holdEmail = email;
    finish({ action: action, email: email, password: password });
  }
  function doReset() {
    var code = ((box.querySelector('[name=code]') && box.querySelector('[name=code]').value) || '').replace(/\s+/g, '');
    var password = (box.querySelector('[name=password]') && box.querySelector('[name=password]').value) || '';
    if (!/^\d{6}$/.test(code)) { setErr('请填写 6 位验证码'); return; }
    if (password.length < 6) { setErr('新密码至少 6 位'); return; }
    finish({ action: 'reset', email: holdEmail, code: code, password: password });
  }
  box.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (step === 'auth') creds('register');
    else if (step === 'forgot') sendCode();
    else if (step === 'code') doReset();
  });
  box.addEventListener('click', function (ev) {
    ev.stopPropagation();
    var act = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-act');
    if (!act) return;
    ev.preventDefault();
    if (act === 'cancel') finish(null);
    else if (act === 'login') creds('login');
    else if (act === 'register') creds('register');
    else if (act === 'forgot') { holdEmail = readEmail(); renderForgot(); }
    else if (act === 'back') renderAuth();
    else if (act === 'send' || act === 'resend') sendCode();
    else if (act === 'reset') doReset();
  });
  bindOverlayDismiss(wrap, finish);
  wrap.appendChild(box); document.body.appendChild(wrap);
  lift = bindKeyboardLift(wrap);
  renderAuth();
};

/* ---------- time ---------- */
P.now = function () { return (root.performance && performance.now) ? performance.now() : Date.now(); };
P.raf = function (cb) { return root.requestAnimationFrame(cb); };

/* ---------- storage (localStorage / wx storage) ---------- */
P.storage = {
  get: function (k) { try { return isWx ? (wx.getStorageSync(k) || null) : root.localStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { if (isWx) wx.setStorageSync(k, v); else root.localStorage.setItem(k, v); } catch (e) {} }
};
P.today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
P.vibrate = function (ms) { try { if (isWx) wx.vibrateShort({ type: 'light' }); else if (root.navigator && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

/* ---------- audio (WebAudio placeholder synth; wx.createWebAudioContext has the same API) ---------- */
var ac = null, noiseBuf = null;
P.audio = {
  unlock: function () {
    try {
      if (!ac) {
        if (isWx) ac = wx.createWebAudioContext(); else { var AC = root.AudioContext || root.webkitAudioContext; if (AC) ac = new AC(); }
      }
      if (ac && ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  },
  tone: function (freq, dur, type, vol, slideTo) {
    if (!ac || ac.state !== 'running') return;
    var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise: function (dur, vol, cutoff) {
    if (!ac || ac.state !== 'running') return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur);
  }
};

})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
