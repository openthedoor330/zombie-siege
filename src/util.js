/* util.js — math helpers, object pool */
(function (root) {
var ZS = root.ZS;
ZS.U = {
  clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
  rnd: function (a, b) { return a + Math.random() * (b - a); },
  rndi: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
  pick: function (a) { return a[Math.floor(Math.random() * a.length)]; }
};
/* Pool: active objects in `items` (iterate with plain for-loop, set o.alive=false to free, call compact() once per frame).
   Freed objects are recycled -> zero allocation in steady state. */
function Pool(make) { this.items = []; this.cache = []; this.make = make; }
Pool.prototype.get = function () {
  var o = this.cache.length ? this.cache.pop() : this.make();
  o.alive = true; this.items.push(o); return o;
};
Pool.prototype.compact = function () {
  var a = this.items, j = 0, i;
  for (i = 0; i < a.length; i++) { if (a[i].alive) a[j++] = a[i]; else this.cache.push(a[i]); }
  a.length = j;
};
Pool.prototype.clear = function () { for (var i = 0; i < this.items.length; i++) this.items[i].alive = false; this.compact(); };
ZS.Pool = Pool;
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
