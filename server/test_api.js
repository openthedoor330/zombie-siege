'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mc-api-'));
const dbPath = path.join(dir, 'game.db');
const PORT = 18091;
const BASE = 'http://127.0.0.1:' + PORT;
let child;

function device() { return require('crypto').randomBytes(18).toString('base64url'); }

async function req(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json();
  return { status: res.status, json };
}

before(async () => {
  const env = { ...process.env, HOST: '127.0.0.1', PORT: String(PORT), DB_PATH: dbPath, RESET_TEST_MODE: '1' };
  delete env.GMAIL_USER;
  delete env.GMAIL_APP_PASSWORD;
  delete env.GAME_GMAIL_APP_PASSWORD;
  child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env, stdio: ['ignore', 'pipe', 'pipe']
  });
  let ready = false;
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server start timeout')), 8000);
    child.stdout.on('data', (b) => {
      if (String(b).includes('listening') && !ready) { ready = true; clearTimeout(t); resolve(); }
    });
    child.stderr.on('data', (b) => process.stderr.write(b));
    child.on('exit', (c) => { if (!ready) { clearTimeout(t); reject(new Error('exited ' + c)); } });
  });
});
after(() => {
  if (child) child.kill('SIGTERM');
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
});

test('health', async () => {
  const r = await req('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
});

test('guest create + resume same device', async () => {
  const d = device();
  const a = await req('POST', '/guest', { deviceToken: d });
  assert.equal(a.status, 200);
  assert.ok(a.json.token);
  assert.equal(a.json.account.mode, 'guest');
  const b = await req('POST', '/guest', { deviceToken: d });
  assert.equal(b.json.account.id, a.json.account.id);
});

test('register login save leaderboard and upgrade', async () => {
  const d = device();
  const g = await req('POST', '/guest', { deviceToken: d });
  const email = 'qa_' + Date.now() + '@example.com';
  const save = { coins: 120, level: 4, cleared: 3, bestLevel: 3, petName: '竹叶团子', named: true, hero: 'mic', heroPicked: true, reachedAt: 1 };
  const reg = await req('POST', '/register', { email, password: 'secret12', save, deviceToken: d }, g.json.token);
  assert.equal(reg.status, 200, JSON.stringify(reg.json));
  assert.equal(reg.json.upgraded, true);
  assert.equal(reg.json.account.mode, 'email');
  assert.equal(reg.json.account.email, email);
  assert.equal(reg.json.account.maxLevel, 3);
  assert.equal(reg.json.account.name, '竹叶团子');

  const taken = await req('POST', '/register', { email, password: 'secret12' });
  assert.equal(taken.status, 409);

  const bad = await req('POST', '/login', { email, password: 'wrongwww' });
  assert.equal(bad.status, 401);

  const login = await req('POST', '/login', { email, password: 'secret12' });
  assert.equal(login.status, 200);
  const token = login.json.token;
  assert.equal(login.json.save.petName, '竹叶团子');
  assert.equal(login.json.save.coins, 120);

  // +5 ok
  const step = await req('PUT', '/save', { save: { ...save, cleared: 8, bestLevel: 8, coins: 200, level: 9 } }, token);
  assert.equal(step.status, 200, JSON.stringify(step.json));
  assert.equal(step.json.account.maxLevel, 8);

  // +6 rejected
  const jump = await req('PUT', '/save', { save: { ...save, cleared: 20, bestLevel: 20 } }, token);
  assert.equal(jump.status, 400);
  assert.equal(jump.json.code, 'level_jump');

  const coins = await req('PUT', '/save', { save: { ...save, cleared: 8, bestLevel: 8, coins: 200000000 } }, token);
  assert.equal(coins.status, 200);
  assert.equal(coins.json.account.coins, 100000000);

  const nm = await req('PUT', '/name', { name: 'fuck' }, token);
  assert.equal(nm.status, 400);
  const okName = await req('PUT', '/name', { name: '圆滚滚' }, token);
  assert.equal(okName.status, 200);
  assert.equal(okName.json.account.name, '圆滚滚');

  const board = await req('GET', '/leaderboard', null, token);
  assert.equal(board.status, 200);
  assert.ok(board.json.rows.length >= 1);
  assert.equal(board.json.me.name, '圆滚滚');
  assert.equal(board.json.me.rank, 1);
  assert.ok(board.json.rows.some((r) => r.me));
});

test('name length and email validation', async () => {
  const r = await req('POST', '/register', { email: 'not-an-email', password: 'secret12' });
  assert.equal(r.status, 400);
  const short = await req('POST', '/register', { email: 'ok@example.com', password: '123' });
  assert.equal(short.status, 400);
  const d = device();
  const g = await req('POST', '/guest', { deviceToken: d });
  const long = await req('PUT', '/name', { name: '一二三四五六七八九十一二三' }, g.json.token);
  assert.equal(long.status, 400);
});

test('unauthorized save rejected', async () => {
  const r = await req('PUT', '/save', { save: { coins: 1 } });
  assert.equal(r.status, 401);
});

test('save keeps cannon boomerang mine unlocks', async () => {
  const g = await req('POST', '/guest', { deviceToken: device() });
  assert.equal(g.status, 200);
  const token = g.json.token;
  const payload = {
    coins: 40, cleared: 1, bestLevel: 1, level: 2,
    owned: { pistol: true, cannon: true, boomerang: true, mine: true, hacked: true },
    weapon: 'cannon',
    wl: { cannon: { dmg: 2, rate: 1, spec: 0 }, boomerang: { dmg: 0, rate: 1, spec: 0 }, mine: { dmg: 1, rate: 0, spec: 0 } }
  };
  const put = await req('PUT', '/save', { save: payload }, token);
  assert.equal(put.status, 200, JSON.stringify(put.json));
  const got = put.json.save;
  assert.equal(got.owned.cannon, true);
  assert.equal(got.owned.boomerang, true);
  assert.equal(got.owned.mine, true);
  assert.ok(!got.owned.hacked);
  assert.equal(got.weapon, 'cannon');
  assert.equal(got.wl.cannon.dmg, 2);
  const again = await req('GET', '/save', null, token);
  assert.equal(again.status, 200);
  assert.equal(again.json.save.owned.cannon, true);
  assert.equal(again.json.save.weapon, 'cannon');
});

test('forgot password same response and reset logs in', async () => {
  const Database = (() => {
    try {
      const D = require('better-sqlite3');
      const p = new D(':memory:'); p.close();
      return D;
    } catch (e) { return require('node:sqlite').DatabaseSync; }
  })();
  const email = 'qa_reset_' + Date.now() + '@example.com';
  const unknown = await req('POST', '/forgot', { email: 'nobody_' + Date.now() + '@example.com' });
  assert.equal(unknown.status, 200);
  assert.equal(unknown.json.ok, true);
  assert.match(unknown.json.message, /验证码/);

  const badmail = await req('POST', '/forgot', { email: 'not-an-email' });
  assert.equal(badmail.status, 400);

  const d = device();
  const g = await req('POST', '/guest', { deviceToken: d });
  const reg = await req('POST', '/register', { email, password: 'oldpass1', deviceToken: d, save: { petName: '重置团子', named: true, coins: 7 } }, g.json.token);
  assert.equal(reg.status, 200, JSON.stringify(reg.json));
  const oldToken = reg.json.token;

  const sent = await req('POST', '/forgot', { email });
  assert.equal(sent.status, 200, JSON.stringify(sent.json));
  assert.equal(sent.json.message, unknown.json.message);

  const db = new Database(dbPath);
  const dbg = db.prepare('SELECT code FROM reset_debug WHERE email=? ORDER BY created_at DESC LIMIT 1').get(email);
  assert.ok(dbg && /^\d{6}$/.test(dbg.code), 'test mode should store code');
  const code = dbg.code;

  const wrong = await req('POST', '/reset', { email, code: '000000', password: 'newpass1' });
  assert.equal(wrong.status, 400);
  assert.equal(wrong.json.code, 'bad_code');

  const reset = await req('POST', '/reset', { email, code, password: 'newpass1' });
  assert.equal(reset.status, 200, JSON.stringify(reset.json));
  assert.equal(reset.json.account.email, email);
  assert.ok(reset.json.token);
  assert.equal(reset.json.account.name, '重置团子');

  // old session invalidated
  const meOld = await req('GET', '/me', null, oldToken);
  assert.equal(meOld.status, 401);

  const oldLogin = await req('POST', '/login', { email, password: 'oldpass1' });
  assert.equal(oldLogin.status, 401);
  const newLogin = await req('POST', '/login', { email, password: 'newpass1' });
  assert.equal(newLogin.status, 200);
  assert.equal(newLogin.json.save.petName, '重置团子');

  // used code cannot be reused
  const reuse = await req('POST', '/reset', { email, code, password: 'another9' });
  assert.equal(reuse.status, 400);
  db.close();
});

test('forgot rate limit per email', async () => {
  const email = 'qa_rl_' + Date.now() + '@example.com';
  const a = await req('POST', '/forgot', { email });
  assert.equal(a.status, 200);
  const b = await req('POST', '/forgot', { email });
  assert.equal(b.status, 429);
  assert.equal(b.json.code, 'rate_limit');
});
