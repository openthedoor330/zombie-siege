#!/usr/bin/env node
/* 梦幻萌宠大作战 — local API (SQLite). Bind to 127.0.0.1 only; nginx proxies /game/api/. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const smtp = require('./smtp');

function loadDatabase() {
  try {
    const Database = require('better-sqlite3');
    const probe = new Database(':memory:');
    probe.close();
    return Database;
  } catch (e) {
    const { DatabaseSync } = require('node:sqlite');
    return function Database(file) { return new DatabaseSync(file); };
  }
}
const Database = loadDatabase();

const HOST = process.env.HOST || '127.0.0.1';
const PORT = parseInt(process.env.PORT || '8091', 10);
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'game.db');
const BCRYPT_ROUNDS = 10;
const SESSION_DAYS = 60;
const COINS_CAP = 100000000;
const LEVEL_CAP = 1000000;
const MAX_LEVEL_STEP = 5;
const SAVE_MAX_BYTES = 64 * 1024;
const NAME_MAX = 12;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 100;
const RESET_TTL_MS = 15 * 60 * 1000;
const RESET_GAP_MS = 60 * 1000;
const RESET_HOUR_MS = 60 * 60 * 1000;
const RESET_MAX_PER_HOUR = 5;
const RESET_MAX_TRIES = 5;
const RESET_TEST_MODE = process.env.RESET_TEST_MODE === '1';

const BAD = /操|草泥|傻逼|傻b|傻比|他妈|妈的|去死|白痴|废物|混蛋|婊|fuck|shit|bitch|asshole|dick|pussy|nigger|retard|rape|slut|cunt/i;

const WEAPON_IDS = ['pistol', 'shotgun', 'smg', 'sniper', 'cannon', 'boomerang', 'mine'];
const SAVE_KEYS = ['bestWaves','bestKills','mute','shake','daily','trialWeapon','runs','coins','owned','weapon','lv','wl','autoAim','autoOn','sk','level','cleared','bestLevel','fails','petName','named','reachedAt','hero','heroPicked'];

function now() { return Date.now(); }
function uid() { return crypto.randomBytes(16).toString('hex'); }
function tokenRaw() { return crypto.randomBytes(24).toString('base64url'); }
function sha256(s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); }
function charLen(s) { return Array.from(String(s || '')).length; }
function cleanName(s) { return String(s || '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim(); }

function validateName(s) {
  const n = cleanName(s), len = charLen(n);
  if (!n || len < 1) return { ok: false, err: '先给小熊猫起个名字呀', name: n };
  if (len > NAME_MAX) return { ok: false, err: '名字最多 12 个字哦', name: n };
  if (BAD.test(n)) return { ok: false, err: '换个更可爱的名字吧', name: n };
  return { ok: true, name: n, err: '' };
}
function validEmail(s) {
  const e = String(s || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 120) return null;
  return e;
}
function validPassword(p) {
  const s = String(p || '');
  if (s.length < PASSWORD_MIN) return '密码至少 6 位';
  if (s.length > PASSWORD_MAX) return '密码太长了';
  return null;
}

function maxLevelOf(s) {
  if (!s || typeof s !== 'object') return 0;
  return Math.max(s.cleared | 0, s.bestLevel | 0);
}
function sanitizeSave(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, err: '存档格式不对' };
  const raw = JSON.stringify(input);
  if (raw.length > SAVE_MAX_BYTES) return { ok: false, err: '存档太大了' };
  const out = {};
  for (const k of SAVE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(input, k)) out[k] = input[k];
  }
  out.coins = Math.max(0, Math.min(COINS_CAP, Number(out.coins) || 0)) | 0;
  out.level = Math.max(1, Math.min(LEVEL_CAP, Number(out.level) || 1)) | 0;
  out.cleared = Math.max(0, Math.min(LEVEL_CAP, Number(out.cleared) || 0)) | 0;
  out.bestLevel = Math.max(0, Math.min(LEVEL_CAP, Number(out.bestLevel) || 0)) | 0;
  out.bestWaves = Math.max(0, Math.min(LEVEL_CAP * 3, Number(out.bestWaves) || 0)) | 0;
  out.bestKills = Math.max(0, Math.min(1e9, Number(out.bestKills) || 0)) | 0;
  out.runs = Math.max(0, Math.min(1e9, Number(out.runs) || 0)) | 0;
  out.reachedAt = Math.max(0, Number(out.reachedAt) || 0) | 0;
  out.named = !!out.named;
  out.heroPicked = !!out.heroPicked;
  out.autoAim = !!out.autoAim;
  out.autoOn = out.autoOn !== false;
  if (out.petName != null) {
    const vn = validateName(out.petName);
    if (vn.ok) out.petName = vn.name;
    else { out.petName = ''; out.named = false; }
  }
  if (out.lv && typeof out.lv === 'object') {
    out.lv = { hp: clampInt(out.lv.hp, 0, 20), mag: clampInt(out.lv.mag, 0, 20) };
  }
  if (out.sk && typeof out.sk === 'object') {
    out.sk = { dash: clampInt(out.sk.dash, 0, 20), jump: clampInt(out.sk.jump, 0, 20), blast: clampInt(out.sk.blast, 0, 20) };
  }
  if (out.owned && typeof out.owned === 'object') {
    const o = { pistol: true };
    for (const w of WEAPON_IDS) if (out.owned[w]) o[w] = true;
    out.owned = o;
  }
  if (out.wl && typeof out.wl === 'object') {
    const wl = {};
    for (const w of WEAPON_IDS) {
      const x = out.wl[w] || {};
      wl[w] = { dmg: clampInt(x.dmg, 0, 40), rate: clampInt(x.rate, 0, 40), spec: clampInt(x.spec, 0, 40) };
    }
    out.wl = wl;
  }
  if (out.fails && typeof out.fails === 'object') {
    const f = {};
    for (const k of Object.keys(out.fails).slice(0, 400)) f[k] = clampInt(out.fails[k], 0, 5);
    out.fails = f;
  }
  if (typeof out.hero !== 'string') out.hero = 'mic';
  if (out.hero.length > 32) out.hero = 'mic';
  if (out.weapon && typeof out.weapon === 'string' && out.weapon.length > 24) out.weapon = 'pistol';
  return { ok: true, save: out };
}
function clampInt(v, lo, hi) {
  v = Number(v) || 0;
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v | 0;
}

function openDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      password_hash TEXT,
      device_hash TEXT,
      name TEXT NOT NULL DEFAULT '',
      max_level INTEGER NOT NULL DEFAULT 0,
      reached_at INTEGER NOT NULL DEFAULT 0,
      coins INTEGER NOT NULL DEFAULT 0,
      save_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_accounts_board
      ON accounts (max_level DESC, reached_at ASC);
    CREATE INDEX IF NOT EXISTS idx_accounts_device ON accounts (device_hash);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_acct ON sessions (account_id);
    CREATE TABLE IF NOT EXISTS reset_codes (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      ip TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used_at INTEGER,
      sent INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_reset_email_created ON reset_codes (email, created_at);
    CREATE INDEX IF NOT EXISTS idx_reset_ip_created ON reset_codes (ip, created_at);
    CREATE TABLE IF NOT EXISTS reset_debug (
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  return db;
}

let db = openDb(DB_PATH);
const stmt = {
  insertAcct: db.prepare(`INSERT INTO accounts (id,email,password_hash,device_hash,name,max_level,reached_at,coins,save_json,created_at,updated_at)
    VALUES (@id,@email,@password_hash,@device_hash,@name,@max_level,@reached_at,@coins,@save_json,@created_at,@updated_at)`),
  byId: db.prepare('SELECT * FROM accounts WHERE id=?'),
  byEmail: db.prepare('SELECT * FROM accounts WHERE email=?'),
  byDevice: db.prepare('SELECT * FROM accounts WHERE device_hash=?'),
  updateSave: db.prepare(`UPDATE accounts SET name=@name, max_level=@max_level, reached_at=@reached_at, coins=@coins, save_json=@save_json, updated_at=@updated_at WHERE id=@id`),
  upgrade: db.prepare(`UPDATE accounts SET email=@email, password_hash=@password_hash, updated_at=@updated_at WHERE id=@id`),
  setDevice: db.prepare('UPDATE accounts SET device_hash=@device_hash, updated_at=@updated_at WHERE id=@id'),
  setName: db.prepare('UPDATE accounts SET name=@name, save_json=@save_json, updated_at=@updated_at WHERE id=@id'),
  insSess: db.prepare('INSERT INTO sessions (token_hash,account_id,created_at,expires_at) VALUES (?,?,?,?)'),
  sess: db.prepare('SELECT * FROM sessions WHERE token_hash=?'),
  delSess: db.prepare('DELETE FROM sessions WHERE token_hash=?'),
  delSessAcct: db.prepare('DELETE FROM sessions WHERE account_id=?'),
  board: db.prepare('SELECT id, name, max_level, reached_at FROM accounts WHERE max_level>0 ORDER BY max_level DESC, reached_at ASC, id ASC LIMIT ?'),
  rank: db.prepare(`SELECT 1 + (
      SELECT COUNT(*) FROM accounts b
      WHERE b.max_level>0 AND (
        b.max_level > a.max_level
        OR (b.max_level = a.max_level AND b.reached_at < a.reached_at)
        OR (b.max_level = a.max_level AND b.reached_at = a.reached_at AND b.id < a.id)
      )
    ) AS rank FROM accounts a WHERE a.id=?`),
  purgeSess: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),
  setPassword: db.prepare('UPDATE accounts SET password_hash=@password_hash, updated_at=@updated_at WHERE id=@id'),
  insReset: db.prepare(`INSERT INTO reset_codes (id,email,code_hash,ip,created_at,expires_at,attempts,used_at,sent)
    VALUES (@id,@email,@code_hash,@ip,@created_at,@expires_at,0,NULL,@sent)`),
  recentResetEmail: db.prepare('SELECT COUNT(*) AS n FROM reset_codes WHERE email=? AND created_at>=?'),
  recentResetIp: db.prepare('SELECT COUNT(*) AS n FROM reset_codes WHERE ip=? AND created_at>=?'),
  activeReset: db.prepare('SELECT * FROM reset_codes WHERE email=? AND used_at IS NULL AND expires_at>? ORDER BY created_at DESC LIMIT 1'),
  bumpReset: db.prepare('UPDATE reset_codes SET attempts=attempts+1 WHERE id=?'),
  expireReset: db.prepare('UPDATE reset_codes SET used_at=@used_at, expires_at=@used_at WHERE id=@id'),
  useReset: db.prepare('UPDATE reset_codes SET used_at=@used_at WHERE id=@id'),
  expireOpenResets: db.prepare('UPDATE reset_codes SET used_at=@t, expires_at=@t WHERE email=@email AND used_at IS NULL'),
  insDebug: db.prepare('INSERT INTO reset_debug (email,code,created_at) VALUES (?,?,?)'),
  purgeReset: db.prepare('DELETE FROM reset_codes WHERE expires_at < ? AND (used_at IS NOT NULL OR expires_at < ?)')
};

function createSession(accountId) {
  const raw = tokenRaw();
  const t = now();
  stmt.insSess.run(sha256(raw), accountId, t, t + SESSION_DAYS * 86400000);
  return raw;
}
function getSession(req) {
  const h = req.headers.authorization || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) return null;
  const row = stmt.sess.get(sha256(m[1]));
  if (!row || row.expires_at < now()) return null;
  const acct = stmt.byId.get(row.account_id);
  if (!acct) return null;
  return { tokenHash: row.token_hash, account: acct };
}
function publicAccount(a) {
  return {
    id: a.id,
    mode: a.email ? 'email' : 'guest',
    email: a.email || null,
    name: a.name || '',
    maxLevel: a.max_level | 0,
    reachedAt: a.reached_at | 0,
    coins: a.coins | 0
  };
}
function parseSave(a) {
  try { return JSON.parse(a.save_json || '{}'); } catch (e) { return {}; }
}
function applyProgress(acct, save, t) {
  const ml = maxLevelOf(save);
  const prev = acct.max_level | 0;
  if (ml > prev + MAX_LEVEL_STEP) {
    return { ok: false, err: '进度跳得太快了,过一会儿再试', code: 'level_jump' };
  }
  let reached = acct.reached_at | 0;
  if (ml > prev) reached = t;
  // keep earliest reachedAt when level does not increase
  const name = (save.named && save.petName) ? save.petName : (acct.name || '');
  stmt.updateSave.run({
    id: acct.id,
    name,
    max_level: Math.max(prev, ml),
    reached_at: reached,
    coins: save.coins | 0,
    save_json: JSON.stringify(save),
    updated_at: t
  });
  return { ok: true, account: stmt.byId.get(acct.id) };
}

function sendErr(res, status, err, code) {
  return res.status(status).json({ ok: false, error: err, code: code || 'error' });
}
function authRequired(req, res, next) {
  const s = getSession(req);
  if (!s) return sendErr(res, 401, '请先登录', 'auth');
  req.session = s;
  req.account = s.account;
  next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '80kb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: '试得太勤了,休息一下再来', code: 'rate_limit' }
});
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: '试得太勤了,过几分钟再来', code: 'rate_limit' }
});
app.use(limiter);

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'mengchong-game-api', time: now(), smtp: smtp.smtpConfigured() });
});

/* ---- guest: create or resume by device token ---- */
app.post('/guest', authLimiter, (req, res) => {
  const device = String((req.body && req.body.deviceToken) || '');
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(device)) return sendErr(res, 400, '设备标记无效', 'bad_device');
  const dh = sha256(device);
  let acct = stmt.byDevice.get(dh);
  const t = now();
  if (!acct) {
    acct = {
      id: uid(), email: null, password_hash: null, device_hash: dh,
      name: '', max_level: 0, reached_at: 0, coins: 0, save_json: '{}',
      created_at: t, updated_at: t
    };
    stmt.insertAcct.run(acct);
  }
  const token = createSession(acct.id);
  res.json({ ok: true, token, account: publicAccount(acct), save: parseSave(acct) });
});

/* ---- register (new email, or upgrade current guest) ---- */
app.post('/register', authLimiter, (req, res) => {
  const body = req.body || {};
  const email = validEmail(body.email);
  if (!email) return sendErr(res, 400, '请填写正确的邮箱', 'bad_email');
  const pwErr = validPassword(body.password);
  if (pwErr) return sendErr(res, 400, pwErr, 'bad_password');
  if (stmt.byEmail.get(email)) return sendErr(res, 409, '这个邮箱已经注册过了,直接登录吧', 'email_taken');

  const hash = bcrypt.hashSync(String(body.password), BCRYPT_ROUNDS);
  const t = now();
  const sess = getSession(req);
  let acct;
  if (sess && !sess.account.email) {
    // upgrade guest in place, keep progress
    stmt.upgrade.run({ email, password_hash: hash, updated_at: t, id: sess.account.id });
    acct = stmt.byId.get(sess.account.id);
    if (body.save) {
      const san = sanitizeSave(body.save);
      if (san.ok) applyProgress(acct, san.save, t);
      acct = stmt.byId.get(acct.id);
    }
    const token = createSession(acct.id);
    return res.json({ ok: true, token, account: publicAccount(acct), save: parseSave(acct), upgraded: true });
  }

  let device_hash = null;
  if (body.deviceToken && /^[A-Za-z0-9_-]{16,80}$/.test(body.deviceToken)) {
    device_hash = sha256(body.deviceToken);
    const existing = stmt.byDevice.get(device_hash);
    if (existing && existing.email) device_hash = null; // don't steal an email-bound device
    else if (existing && !existing.email) {
      stmt.upgrade.run({ email, password_hash: hash, updated_at: t, id: existing.id });
      acct = stmt.byId.get(existing.id);
      if (body.save) {
        const san = sanitizeSave(body.save);
        if (san.ok) applyProgress(acct, san.save, t);
        acct = stmt.byId.get(acct.id);
      }
      const token = createSession(acct.id);
      return res.json({ ok: true, token, account: publicAccount(acct), save: parseSave(acct), upgraded: true });
    }
  }
  const id = uid();
  let save = {};
  if (body.save) {
    const san = sanitizeSave(body.save);
    if (!san.ok) return sendErr(res, 400, san.err, 'bad_save');
    save = san.save;
  }
  const ml = Math.min(MAX_LEVEL_STEP, maxLevelOf(save)); // new account: at most +5 from 0
  if (maxLevelOf(save) > MAX_LEVEL_STEP) {
    save.cleared = Math.min(save.cleared | 0, MAX_LEVEL_STEP);
    save.bestLevel = Math.min(save.bestLevel | 0, MAX_LEVEL_STEP);
  }
  const name = (save.named && save.petName) ? save.petName : '';
  acct = {
    id, email, password_hash: hash, device_hash,
    name, max_level: ml, reached_at: ml ? t : 0, coins: save.coins | 0,
    save_json: JSON.stringify(save), created_at: t, updated_at: t
  };
  stmt.insertAcct.run(acct);
  const token = createSession(id);
  res.json({ ok: true, token, account: publicAccount(acct), save, upgraded: false });
});

/* ---- email login ---- */
app.post('/login', authLimiter, (req, res) => {
  const body = req.body || {};
  const email = validEmail(body.email);
  if (!email) return sendErr(res, 400, '请填写正确的邮箱', 'bad_email');
  const acct = stmt.byEmail.get(email);
  if (!acct || !acct.password_hash || !bcrypt.compareSync(String(body.password || ''), acct.password_hash)) {
    return sendErr(res, 401, '邮箱或密码不对', 'invalid_credentials');
  }
  if (body.deviceToken && /^[A-Za-z0-9_-]{16,80}$/.test(body.deviceToken)) {
    const dh = sha256(body.deviceToken);
    const other = stmt.byDevice.get(dh);
    if (!other || other.id === acct.id) {
      stmt.setDevice.run({ device_hash: dh, updated_at: now(), id: acct.id });
    }
  }
  const token = createSession(acct.id);
  const fresh = stmt.byId.get(acct.id);
  res.json({ ok: true, token, account: publicAccount(fresh), save: parseSave(fresh) });
});

function clientIp(req) {
  const raw = (req.ip || req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || '').toString();
  return raw.split(',')[0].trim().slice(0, 80) || 'unknown';
}
function hashResetCode(email, code) {
  return sha256(String(email) + '|' + String(code));
}
const RESET_IP_PER_MIN = 5;
const RESET_IP_PER_HOUR = 15;
function resetLimit(email, ip) {
  const t = now();
  const byEmailMin = stmt.recentResetEmail.get(email, t - RESET_GAP_MS).n | 0;
  if (byEmailMin >= 1) return '请过一分钟再试';
  const byEmailHour = stmt.recentResetEmail.get(email, t - RESET_HOUR_MS).n | 0;
  if (byEmailHour >= RESET_MAX_PER_HOUR) return '这个邮箱试得太勤了,过一会儿再来';
  const byIpMin = stmt.recentResetIp.get(ip, t - RESET_GAP_MS).n | 0;
  if (byIpMin >= RESET_IP_PER_MIN) return '请过一分钟再试';
  const byIpHour = stmt.recentResetIp.get(ip, t - RESET_HOUR_MS).n | 0;
  if (byIpHour >= RESET_IP_PER_HOUR) return '今天试得太勤了,过一会儿再来';
  return null;
}
const FORGOT_OK_MSG = '如果这个邮箱已经注册,验证码就在路上了。请在 15 分钟内使用。';

/* ---- forgot password: always the same success response ---- */
app.post('/forgot', async (req, res) => {
  const email = validEmail(req.body && req.body.email);
  if (!email) return sendErr(res, 400, '请填写正确的邮箱', 'bad_email');
  const ip = clientIp(req);
  const limited = resetLimit(email, ip);
  if (limited) return sendErr(res, 429, limited, 'rate_limit');
  const t = now();
  const acct = stmt.byEmail.get(email);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const row = {
    id: uid(), email, code_hash: hashResetCode(email, code), ip,
    created_at: t, expires_at: t + RESET_TTL_MS, sent: 0
  };
  try {
    if (acct && acct.password_hash) {
      stmt.expireOpenResets.run({ t, email });
      if (RESET_TEST_MODE) {
        stmt.insDebug.run(email, code, t);
        row.sent = 1;
      } else if (smtp.smtpConfigured()) {
        try {
          const info = await smtp.sendResetCode(email, code);
          row.sent = info && info.accepted ? 1 : 0;
          if (!row.sent) console.error('smtp did not accept message');
        } catch (e) {
          console.error('smtp send error:', e && (e.code || e.message) || 'error');
        }
      } else {
        console.error('smtp unconfigured; reset code not emailed');
      }
    } else {
      row.code_hash = sha256(uid()); // dummy, cannot be guessed
    }
    stmt.insReset.run(row);
  } catch (e) {
    console.error('forgot persist error');
    return sendErr(res, 500, '暂时发不出去,请稍后再试', 'error');
  }
  res.json({ ok: true, message: FORGOT_OK_MSG });
});

app.post('/reset', (req, res) => {
  const body = req.body || {};
  const email = validEmail(body.email);
  if (!email) return sendErr(res, 400, '请填写正确的邮箱', 'bad_email');
  const code = String(body.code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return sendErr(res, 400, '请填写 6 位验证码', 'bad_code');
  const pwErr = validPassword(body.password);
  if (pwErr) return sendErr(res, 400, pwErr, 'bad_password');
  const t = now();
  const row = stmt.activeReset.get(email, t);
  if (!row) return sendErr(res, 400, '验证码不对或已过期,请重新获取', 'bad_code');
  if ((row.attempts | 0) >= RESET_MAX_TRIES) {
    stmt.expireReset.run({ used_at: t, id: row.id });
    return sendErr(res, 400, '试错次数太多,请重新获取验证码', 'too_many_attempts');
  }
  if (row.code_hash !== hashResetCode(email, code)) {
    stmt.bumpReset.run(row.id);
    const left = RESET_MAX_TRIES - ((row.attempts | 0) + 1);
    if (left <= 0) {
      stmt.expireReset.run({ used_at: t, id: row.id });
      return sendErr(res, 400, '试错次数太多,请重新获取验证码', 'too_many_attempts');
    }
    return sendErr(res, 400, '验证码不对,还可以试 ' + left + ' 次', 'bad_code');
  }
  const acct = stmt.byEmail.get(email);
  if (!acct || !acct.password_hash) {
    stmt.useReset.run({ used_at: t, id: row.id });
    return sendErr(res, 400, '验证码不对或已过期,请重新获取', 'bad_code');
  }
  const hash = bcrypt.hashSync(String(body.password), BCRYPT_ROUNDS);
  stmt.setPassword.run({ password_hash: hash, updated_at: t, id: acct.id });
  stmt.useReset.run({ used_at: t, id: row.id });
  stmt.expireOpenResets.run({ t, email });
  stmt.delSessAcct.run(acct.id);
  if (body.deviceToken && /^[A-Za-z0-9_-]{16,80}$/.test(body.deviceToken)) {
    const dh = sha256(body.deviceToken);
    const other = stmt.byDevice.get(dh);
    if (!other || other.id === acct.id) {
      stmt.setDevice.run({ device_hash: dh, updated_at: t, id: acct.id });
    }
  }
  const token = createSession(acct.id);
  const fresh = stmt.byId.get(acct.id);
  res.json({ ok: true, token, account: publicAccount(fresh), save: parseSave(fresh) });
});

app.post('/logout', authRequired, (req, res) => {
  stmt.delSess.run(req.session.tokenHash);
  res.json({ ok: true });
});

app.get('/me', authRequired, (req, res) => {
  res.json({ ok: true, account: publicAccount(req.account), save: parseSave(req.account) });
});

app.get('/save', authRequired, (req, res) => {
  res.json({ ok: true, save: parseSave(req.account), account: publicAccount(req.account) });
});

app.put('/save', authRequired, (req, res) => {
  const san = sanitizeSave((req.body && req.body.save) || req.body);
  if (!san.ok) return sendErr(res, 400, san.err, 'bad_save');
  const r = applyProgress(req.account, san.save, now());
  if (!r.ok) return sendErr(res, 400, r.err, r.code);
  res.json({ ok: true, account: publicAccount(r.account), save: parseSave(r.account) });
});

app.put('/name', authRequired, (req, res) => {
  const vn = validateName(req.body && req.body.name);
  if (!vn.ok) return sendErr(res, 400, vn.err, 'bad_name');
  const save = parseSave(req.account);
  save.petName = vn.name;
  save.named = true;
  const t = now();
  stmt.setName.run({ name: vn.name, save_json: JSON.stringify(save), updated_at: t, id: req.account.id });
  res.json({ ok: true, account: publicAccount(stmt.byId.get(req.account.id)), save });
});

app.get('/leaderboard', (req, res) => {
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 100));
  const rows = stmt.board.all(limit).map((r, i) => ({
    name: r.name || '萌宠',
    maxLevel: r.max_level | 0,
    reachedAt: r.reached_at | 0,
    id: r.id,
    rank: i + 1
  }));
  let me = null;
  const sess = getSession(req);
  if (sess) {
    const a = sess.account;
    const rec = { name: a.name || '萌宠', maxLevel: a.max_level | 0, reachedAt: a.reached_at | 0, id: a.id, me: true };
    if (rec.maxLevel > 0) {
      const rk = stmt.rank.get(a.id);
      rec.rank = (rk && rk.rank) | 0;
    } else rec.rank = 0;
    me = rec;
    for (const row of rows) if (row.id === a.id) row.me = true;
  }
  res.json({ ok: true, rows, me });
});

// periodic session cleanup
setInterval(() => { try { const t = now(); stmt.purgeSess.run(t); stmt.purgeReset.run(t, t); } catch (e) {} }, 6 * 3600 * 1000).unref();

function start(host, port) {
  const server = app.listen(port, host, () => {
    console.log('mengchong-game-api listening on http://' + host + ':' + port + '  db=' + DB_PATH);
  });
  return server;
}

if (require.main === module) {
  start(HOST, PORT);
}

module.exports = { app, start, openDb, validateName, sanitizeSave, maxLevelOf, sha256 };

