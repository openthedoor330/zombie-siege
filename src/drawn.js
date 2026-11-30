/* drawn.js — runtime for David's original pencil drawings (data-URI WebP, chroma-keyed). */
(function (root) {
var ZS = root.ZS;
var imgs = {}, cbs = [], pending = 0, started = false;
var D = ZS.Drawn = {
  ready: false, imgs: imgs,
  has: function (id) { var im = imgs[id]; return !!(im && im.complete && im.naturalWidth); },
  whenReady: function (cb) { if (D.ready) cb(); else cbs.push(cb); },
  load: function () {
    if (started) return;
    started = true;
    var src = ZS.DRAWN_ASSETS || {}, k, im;
    function tick() {
      pending--;
      if (pending <= 0 && !D.ready) {
        D.ready = true;
        for (var i = 0; i < cbs.length; i++) try { cbs[i](); } catch (e) {}
        cbs = [];
      }
    }
    pending = 0;
    for (k in src) if (Object.prototype.hasOwnProperty.call(src, k)) {
      im = new Image();
      pending++;
      im.onload = tick; im.onerror = tick;
      im.src = src[k];
      imgs[k] = im;
      if (im.complete && im.naturalWidth) { im.onload = im.onerror = null; tick(); }
    }
    if (!pending) { D.ready = true; for (k = 0; k < cbs.length; k++) try { cbs[k](); } catch (e) {} }
  },
  /* draw into dest rect (x,y,w,h). o: flip, rot, alpha, shade, squashX, squashY (applied around centre) */
  paint: function (g, id, x, y, w, h, o) {
    var im = imgs[id]; if (!im || !im.naturalWidth || w <= 0 || h <= 0) return;
    o = o || {};
    g.save();
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    g.translate(x + w / 2, y + h / 2);
    if (o.rot) g.rotate(o.rot);
    g.scale((o.flip ? -1 : 1) * (o.squashX || 1), o.squashY || 1);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    if (o.shade) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(50,30,20,' + o.shade + ')';
      g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.restore();
  },
  /* contain in box; align 'bottom' (default, feet) or 'center' */
  contain: function (g, id, x, y, w, h, o) {
    var im = imgs[id], k, dw, dh, dx, dy, al;
    if (!im || !im.naturalWidth || w <= 0 || h <= 0) return;
    k = Math.min(w / im.naturalWidth, h / im.naturalHeight);
    dw = im.naturalWidth * k; dh = im.naturalHeight * k;
    dx = x + (w - dw) / 2;
    al = (o && o.align) || 'bottom';
    dy = al === 'center' ? y + (h - dh) / 2 : y + (h - dh);
    D.paint(g, id, dx, dy, dw, dh, o);
  },
  /* tile the scanned paper texture */
  paper: function (g, x, y, w, h) {
    var im = imgs.paper, pw, ph, xx, yy, pat;
    if (!im || !im.naturalWidth) { g.fillStyle = '#f6edd8'; g.fillRect(x, y, w, h); return; }
    pw = im.naturalWidth; ph = im.naturalHeight;
    try { pat = g.createPattern(im, 'repeat'); } catch (e) { pat = null; }
    if (pat) {
      g.save(); g.fillStyle = pat; g.translate(x, y); g.fillRect(0, 0, w, h); g.restore();
      return;
    }
    for (yy = y; yy < y + h; yy += ph) for (xx = x; xx < x + w; xx += pw) g.drawImage(im, xx, yy, Math.min(pw, x + w - xx), Math.min(ph, y + h - yy));
  },
  catalog: function () { return ZS.DRAWN_CATALOG || []; }
};
/* monster type -> default art id; candy / mask are variants assigned at spawn */
D.MONSTER = { normal: 'slime', fast: 'mushroom', runner: 'pencil', tank: 'broccoli', mid: 'waffle', boss: 'boss_sun' };
D.SKILL = { dash: 'glasses_scribble', jump: 'device', blast: 'panels' };
D.load();
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));
