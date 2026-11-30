/* board.js — pet nickname + leaderboard.
   宠物名字: 1–12 字,首次游客开始时取名,设置里可改,用作排行榜显示名。
   排行榜按最高通关关卡排名,同关以最早达成时间为准。
   经相对路径 api/ 拉取总榜;服务器不可达时只展示自己的成绩(不造假数据)。 */
(function (root) {
var ZS = root.ZS;
var BAD = /操|草泥|傻逼|傻b|傻比|他妈|妈的|去死|白痴|废物|混蛋|婊|fuck|shit|bitch|asshole|dick|pussy|nigger|retard|rape|slut|cunt/i;

function charLen(s) { return Array.from(String(s || '')).length; }
function clean(s) { return String(s || '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim(); }

var B = ZS.Board = {
  tab: 'all',            // 'all' | 'me'
  list: [],              // top 100 (or mock preview)
  mine: null,            // { name, maxLevel, reachedAt, rank }
  preview: false,        // true when showing a test-fixture list
  draft: '',
  err: '',
  fromSettings: false,
  ready: true,
  status: '',

  charLen: charLen,
  defaultName: function () { return '萌宠' + (1000 + ((Math.random() * 9000) | 0)); },
  randomName: function () {
    var cute = ['团子', '竹叶', '奶糖', '圆滚滚', '花花', '果冻', '棉花糖', '贝贝', '豆豆', '软软', '泡芙', '星子', '奶茶', '糖糖', '馒头', '小圆', '果果', '沐沐'];
    return Math.random() < 0.5 ? B.defaultName() : cute[(Math.random() * cute.length) | 0];
  },
  validate: function (s) {
    var n = clean(s), len = charLen(n);
    if (!n || len < 1) return { ok: false, name: n, err: '先给小熊猫起个名字呀' };
    if (len > 12) return { ok: false, name: n, err: '名字最多 12 个字哦' };
    if (BAD.test(n)) return { ok: false, name: n, err: '换个更可爱的名字吧' };
    return { ok: true, name: n, err: '' };
  },
  petName: function () { return (ZS.Storage.data && ZS.Storage.data.petName) || ''; },
  named: function () { return !!(ZS.Storage.data && ZS.Storage.data.named && B.validate(ZS.Storage.data.petName).ok); },

  openName: function (fromSettings) {
    B.fromSettings = !!fromSettings; B.err = '';
    B.draft = B.validate(B.petName()).ok ? ZS.Storage.data.petName : B.defaultName();
    ZS.UI.open('namepet');
  },
  reroll: function () { B.draft = B.randomName(); B.err = ''; },
  editDraft: function () {
    if (!ZS.Platform.promptText) return;
    ZS.Platform.promptText({
      title: '宠物名字', hint: '给你的小熊猫起个可爱的名字吧(1–12 个字)',
      placeholder: '萌宠1234', ok: '用这个', cancel: '取消', type: 'text', value: B.draft
    }, function (v) {
      if (v == null) return;
      var r = B.validate(v); B.draft = r.name || clean(v); B.err = r.ok ? '' : r.err;
    });
  },
  confirmName: function () {
    var r = B.validate(B.draft);
    if (!r.ok) { B.err = r.err; return false; }
    var d = ZS.Storage.data, first = !d.named;
    d.petName = r.name; d.named = true; ZS.Storage.save();
    B.err = '';
    if (B.fromSettings) ZS.UI.modal = 'settings';
    else if (first && !d.heroPicked && ZS.Heroes) ZS.Heroes.open(true);
    else ZS.UI.modal = null;
    B.report();
    return true;
  },

  myRecord: function () {
    var d = ZS.Storage.data || {};
    return { name: B.petName() || '萌宠', maxLevel: Math.max(d.cleared | 0, d.bestLevel | 0), reachedAt: d.reachedAt | 0 };
  },
  open: function () {
    B.tab = 'all'; B.preview = false; B.list = []; B.mine = B.myRecord(); B.mine.rank = 0;
    B.status = '加载中…';
    ZS.UI.open('board');
    B.fetch();
  },
  mockPreview: function (rows) {
    B.preview = true; B.status = ''; B.tab = 'all';
    B.list = (rows || B._fixture()).slice(); B.mine = B.myRecord();
    B._rankMine(); ZS.UI.open('board');
  },
  _fixture: function () {
    var me = B.myRecord(), i, a = [], names = ['团子', '竹叶', '奶糖', '花花', '泡芙', '星子', '豆豆', '软软', '果果', '沐沐', '棉花糖', '圆滚滚'];
    for (i = 0; i < 12; i++) a.push({ name: names[i], maxLevel: 120 - i * 5, reachedAt: 1e12 + i * 1e6, uid: 'demo' + i });
    if (me.maxLevel > 0) a.push({ name: me.name, maxLevel: me.maxLevel, reachedAt: me.reachedAt || Date.now(), uid: 'me', me: true });
    a.sort(function (x, y) { return y.maxLevel - x.maxLevel || (x.reachedAt || 0) - (y.reachedAt || 0); });
    return a;
  },
  _rankMine: function () {
    var me = B.mine || (B.mine = B.myRecord()), i, r = 0;
    for (i = 0; i < B.list.length; i++) {
      if (B.list[i].me || (B.list[i].name === me.name && B.list[i].maxLevel === me.maxLevel)) { r = i + 1; B.list[i].me = true; break; }
    }
    me.rank = r;
  },
  report: function () {
    var rec = B.myRecord();
    var go = function () {
      if (!ZS.Account || !ZS.Account.token) return Promise.resolve();
      var p = rec.name
        ? ZS.Account.api('PUT', 'name', { name: rec.name }).catch(function () {})
        : Promise.resolve();
      return p.then(function () { return ZS.Account.pushCloud(true); });
    };
    if (!ZS.Account) return Promise.resolve();
    return (ZS.Account.ensureSession ? ZS.Account.ensureSession() : Promise.resolve()).then(go).catch(function () {});
  },
  fetch: function () {
    B.status = '加载中…';
    var after = function () {
      if (!ZS.Account || !ZS.Account.api) { B.status = '暂时连不上排行榜'; return Promise.resolve(); }
      return ZS.Account.api('GET', 'leaderboard').then(function (j) {
        var rows = j.rows || [], meUid = ZS.Account && ZS.Account.uid;
        B.list = rows.map(function (r) {
          return { name: r.name || '萌宠', maxLevel: r.maxLevel | 0, reachedAt: r.reachedAt | 0, uid: r.id, me: !!(r.me || (meUid && r.id === meUid)), rank: r.rank };
        });
        B.preview = false;
        B.mine = j.me ? { name: j.me.name || B.petName() || '萌宠', maxLevel: j.me.maxLevel | 0, reachedAt: j.me.reachedAt | 0, rank: j.me.rank | 0, me: true } : B.myRecord();
        if (!j.me) B._rankMine();
        B.status = '';
      }).catch(function () {
        B.list = []; B.preview = false; B.mine = B.myRecord(); B.mine.rank = 0;
        B.status = '暂时连不上排行榜';
      });
    };
    if (ZS.Account && ZS.Account.ensureSession && !ZS.Account.token) {
      return ZS.Account.ensureSession().then(after, after);
    }
    return after();
  }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
