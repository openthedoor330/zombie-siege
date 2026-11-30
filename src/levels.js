/* levels.js — 10 themed chapters of 10 unique names (levels 1–100), then endless
   procedural levels: cute adjective+place names, deterministic per level number.
   Chapters continue forever, cycling the 10 theme names with a loop epithet. */
(function (root) {
var ZS = root.ZS;
var CH = [
  ['童话草地', ['蒲公英坡', '雏菊小径', '三叶草田', '蘑菇圈', '蝴蝶花园', '小溪石桥', '向日葵地', '兔子洞口', '晨露草坪', '风车山丘']],
  ['糖果小镇', ['棉花糖广场', '棒棒糖街', '蛋糕市集', '巧克力河岸', '饼干工坊', '软糖游乐场', '甜甜圈环岛', '蜜糖码头', '奶油喷泉', '彩虹糖桥']],
  ['冰雪原野', ['雪人村口', '冰晶松林', '暖炉小屋', '企鹅滑道', '冰湖钓场', '雪球训练场', '极光营地', '冰雕花园', '暴风雪垭口', '雪山之巅']],
  ['阳光海滩', ['贝壳海湾', '椰子林', '沙堡工地', '海星浅滩', '冲浪小站', '海盐礁石', '灯塔岬角', '日落栈桥', '潮汐池', '珊瑚港']],
  ['枫叶森林', ['落叶小径', '橡果树下', '南瓜田', '蘑菇树桩', '红枫溪谷', '松鼠树屋', '篝火营地', '迷雾枫林', '金色林道', '古树之心']],
  ['夜游乐园', ['彩灯大门', '旋转木马', '摩天轮下', '爆米花街', '镜子迷宫', '过山车站', '气球广场', '烟花看台', '鬼屋前院', '午夜舞台']],
  ['黄金沙漠', ['仙人掌谷', '绿洲小镇', '骆驼商道', '流沙坑', '风蚀岩林', '古老遗迹', '沙丘海', '蜃景集市', '炽热峡谷', '日落驿站']],
  ['屋顶都市', ['天台花园', '空调阵列', '水塔广场', '霓虹天桥', '停机坪', '晾衣天台', '电波塔下', '玻璃穹顶', '夜景露台', '云端泳池']],
  ['水晶洞窟', ['荧光入口', '紫晶回廊', '蘑菇灯室', '星光暗湖', '钟乳石林', '粉晶花园', '回声大厅', '熔光矿道', '冰蓝晶洞', '水晶心脏']],
  ['终焉城堡', ['吊桥城门', '灯火庭院', '幽灵长廊', '旗帜大厅', '烛光地窖', '蝙蝠钟楼', '王座前厅', '星空露台', '魔王寝宫', '最后的黎明']]
];
var LOOP = ['星愿', '花海', '梦境', '幻彩', '晨曦', '蜜语', '月见', '虹光', '雪念', '云栖', '绒星', '茶会', '流光', '南风', '萤火'];
var ADJ = ['星光', '粉彩', '梦幻', '蜜糖', '月光', '彩虹', '软萌', '花瓣', '水晶', '绒毛', '珍珠', '云朵', '樱花', '柠檬', '薄荷', '奶茶', '暖阳', '萤火', '露珠', '棉花', '布丁', '气泡', '铃兰', '草莓', '蓝莓', '葡萄', '香草', '焦糖', '雪纺', '玻璃'];
var PLACE = ['花园', '小径', '广场', '山谷', '湖畔', '小屋', '城堡', '码头', '回廊', '草甸', '喷泉', '山丘', '市集', '林间', '驿站', '庭院', '走廊', '泉边', '河边', '桥畔', '村口', '坡上', '树屋', '灯塔', '港湾', '舞台', '营地', '秘境', '洞口', '花田'];
var TAKEN = {};
(function () { for (var c = 0; c < CH.length; c++) for (var i = 0; i < CH[c][1].length; i++) TAKEN[CH[c][1][i]] = 1; })();

function seed(n) {
  var x = (Math.imul(n, 1664525) + 1013904223) >>> 0;
  return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
}
function procName(n) {
  var r = seed(n * 9973 + 17), a, p, name, g = 0, seen = {};
  do {
    a = ADJ[(r() * ADJ.length) | 0]; p = PLACE[(r() * PLACE.length) | 0]; name = a + p; g++;
  } while (g < 12 && (TAKEN[name] || seen[name]) && (seen[name] = 1));
  return name;
}

var L = ZS.Levels = {
  named: 100, chapters: CH,           // first 100 have hand-written names; no upper cap
  chapterIdx: function (n) { return Math.max(1, Math.ceil(Math.max(1, n | 0) / 10)); },
  themeIdx: function (n) { return (L.chapterIdx(n) - 1) % CH.length; },          // 0–9, cycles
  cycle: function (n) { return Math.floor((L.chapterIdx(n) - 1) / CH.length); },
  chapterName: function (n) {
    var base = CH[L.themeIdx(n)][0], cyc = L.cycle(n);
    return cyc <= 0 ? base : base + '·' + LOOP[(cyc - 1) % LOOP.length];
  },
  name: function (n) {
    n = Math.max(1, n | 0);
    if (n <= 100) return CH[Math.ceil(n / 10) - 1][1][(n - 1) % 10];
    return procName(n);
  },
  title: function (n) { return '第' + Math.max(1, n | 0) + '关 · ' + L.name(n); },
  /* highest chapter the player may browse: cleared chapters + the next one (the unlocked level's chapter) */
  maxOpenChapter: function (unlocked) { return L.chapterIdx(Math.max(1, unlocked | 0)); }
};
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
