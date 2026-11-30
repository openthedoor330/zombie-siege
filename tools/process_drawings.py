#!/usr/bin/env python3
"""Chroma-key David's original pencil drawings, trim, downscale, emit WebP + drawn-assets.js.
Originals are never modified. Outputs go to assets/drawn/.
"""
from __future__ import annotations
import base64, json, os, sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'drawn'
SRC_DIRS = [
    Path('/tmp/drawn-src'),
    Path('/home/box/agent-data/agents/83f26d97-562e-422b-bddd-2af3ce1a6207/attachments'),
]

# id, n, prefix, name, usage, max_side, kind
CATALOG = [
    ('pouch',            1, '2d1b1c28', '粉红钱袋',     '金币掉落 / 商店金币图标',           160, 'icon'),
    ('basket',           2, 'e41e0fbc', '紫藤提篮',     '高额战利品掉落',                   180, 'icon'),
    ('wand',             3, 'fa087cb0', '叶子画笔',     '英雄手持武器',                     200, 'weapon'),
    ('glasses_scribble', 4, '34ab6f49', '涂鸦眼镜',     '冲刺技能图标',                     160, 'icon'),
    ('slime',            5, '7ecc7329', '微笑史莱姆',   '普通怪物',                         240, 'monster'),
    ('hero_mic',         6, '6e92a0af', '话筒少年',     '可选用英雄',                       256, 'hero'),
    ('device',           7, '7f4c7041', '双环法器',     '跳跃技能图标',                     160, 'icon'),
    ('dress_pink',       8, 'b927a4b7', '爱心粉裙',     '商店生命升级 / 爱心装扮',           180, 'icon'),
    ('glasses_round',    9, 'd0137584', '圆框眼镜',     '自动瞄准图标',                     160, 'icon'),
    ('wallet',          10, '1ec2351e', '青绿钱包',     '界面金币钱包',                     160, 'icon'),
    ('baby',            11, '277019fe', '叶裹宝宝',     '爱心救援掉落',                     200, 'icon'),
    ('boss_sun',        12, '8aa36426', '怒气小太阳',   '关底首领',                         280, 'monster'),
    ('panels',          13, 'c21fe8a0', '双色画板',     '技能按钮底板',                     200, 'icon'),
    ('cheese',          14, '4345af12', '黄奶酪',       '食物掉落（+1 心）',                160, 'icon'),
    ('mushroom',        15, '9dc4aeaf', '眼镜蘑菇',     '快速怪物',                         240, 'monster'),
    ('broccoli',        16, 'ac02484e', '眼镜西兰花',   '坦克怪物',                         256, 'monster'),
    ('easel',           17, '8b0f5e9d', '兔子画架',     '标题 / 选关装饰',                   300, 'decor'),
    ('phone_ai',        18, '7d39aa43', 'AI 手机',      '设置图标',                         160, 'icon'),
    ('pencil',          19, 'db684153', '铅笔精灵',     '冲锋跑怪',                         256, 'monster'),
    ('tablet',          20, '471ef3a7', '涂鸦平板',     '暂停 / 菜单图标',                   160, 'icon'),
    ('candy',           21, '852fc833', '糖果包装',     '普通怪物变体',                     220, 'monster'),
    ('tablet2',         22, '214ea03c', '涂鸦平板·二', '排行榜图标',                       160, 'icon'),
    ('chocolate',       23, 'e0a2a3ea', '巧克力棒',     '大额金币 / 金币包图标',             160, 'icon'),
    ('portal',          24, 'ed868c83', '旋涡传送门',   '出怪门户 / 过关出口',               260, 'decor'),
    ('frame',           25, '75d17133', '金框宝宝',     '角色选择头像框装饰',                 256, 'decor'),
    ('dress_purple',    26, 'cc0ee7c1', '爱心紫裙',     '商店装扮图标',                     180, 'icon'),
    ('hero_bunny',      27, '15ff1291', '紫兔兔',       '可选用英雄',                       256, 'hero'),
    ('hero_sideboy',    28, 'd5526dd6', '黄衫少年',     '可选用英雄',                       256, 'hero'),
    ('hero_girl',       29, 'c8972fe3', '紫裙马尾',     '可选用英雄',                       256, 'hero'),
    ('mask',            30, 'c7a91628', '绿面膜幽灵',   '幽灵怪物（快速变体）',               240, 'monster'),
    ('waffle',          31, '4bce23f5', '格子门神',     '精英中ボス',                       280, 'monster'),
    ('palm',            32, '3172cb13', '椰子树',       '场景装饰',                         320, 'decor'),
]

def find_src(prefix: str) -> Path:
    for d in SRC_DIRS:
        if not d.exists():
            continue
        hits = list(d.glob(f'{prefix}*')) + list(d.glob(f'*_{prefix}*'))
        # attachments are named with the prefix at the start
        if not hits:
            hits = [p for p in d.iterdir() if p.is_file() and p.name.startswith(prefix)]
        if hits:
            return sorted(hits, key=lambda p: p.stat().st_size)[-1]
    raise FileNotFoundError(f'no source for prefix {prefix}')

def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(np.float32) / 255.0
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]], dtype=np.float32)
    xyz = a @ M.T
    xyz = xyz / np.array([0.95047, 1.0, 1.08883], dtype=np.float32)
    eps = 0.008856
    k = 903.3
    def f(t):
        return np.where(t > eps, np.cbrt(t), (k * t + 16.0) / 116.0)
    fxyz = f(xyz)
    L = 116.0 * fxyz[..., 1] - 16.0
    A = 500.0 * (fxyz[..., 0] - fxyz[..., 1])
    B = 200.0 * (fxyz[..., 1] - fxyz[..., 2])
    return np.stack([L, A, B], axis=-1)

def paper_mask(rgb: np.ndarray) -> np.ndarray:
    """Return soft paper-likeness 0..1 (1 = definitely paper) plus Lab of paper."""
    h, w = rgb.shape[:2]
    bw = max(8, min(h, w) // 40)
    border = np.concatenate([
        rgb[:bw, :].reshape(-1, 3),
        rgb[-bw:, :].reshape(-1, 3),
        rgb[:, :bw].reshape(-1, 3),
        rgb[:, -bw:].reshape(-1, 3),
    ], axis=0)
    # robust paper color: median of the palest (highest L) half of the border
    blab = rgb_to_lab(border)
    cut = np.percentile(blab[:, 0], 40)
    pale = border[blab[:, 0] >= cut]
    paper = np.median(pale, axis=0).astype(np.float32)
    plab = rgb_to_lab(paper.reshape(1, 1, 3))[0, 0]

    lab = rgb_to_lab(rgb)
    dL = lab[..., 0] - plab[0]
    dA = lab[..., 1] - plab[1]
    dB = lab[..., 2] - plab[2]
    # Downweight L: pale pigment can share lightness with paper; chroma tells them apart.
    # Graphite/outlines are much darker (dL negative and large).
    chroma = np.sqrt(dA * dA + dB * dB)
    dist = np.sqrt((dL * 0.45) ** 2 + dA * dA + dB * dB)

    # Soft paper score. Thresholds tuned on cream paper vs pastel pencil.
    # chroma < 3.2 and |dL|<5 => paper; chroma>8 or dist>10 => ink.
    t0, t1 = 3.2, 9.5
    paperish = 1.0 - np.clip((dist - t0) / (t1 - t0), 0, 1)
    # extra: very dark pixels are never paper
    paperish = np.where(dL < -10.0, np.minimum(paperish, np.clip((dL + 16.0) / 6.0, 0, 1)), paperish)
    return paperish.astype(np.float32), paper, plab, dist, chroma

def flood_from_border(paperish: np.ndarray, loose: float = 0.42) -> np.ndarray:
    """Connected paper starting at the image border only (keeps enclosed mats / holes)."""
    h, w = paperish.shape
    walk = paperish >= loose
    reached = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if walk[0, x]:
            reached[0, x] = True; q.append((0, x))
        if walk[h - 1, x]:
            reached[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if walk[y, 0] and not reached[y, 0]:
            reached[y, 0] = True; q.append((y, 0))
        if walk[y, w - 1] and not reached[y, w - 1]:
            reached[y, w - 1] = True; q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and walk[ny, nx] and not reached[ny, nx]:
                reached[ny, nx] = True
                q.append((ny, nx))
    return reached

def punch_small_holes(reached: np.ndarray, paperish: np.ndarray, min_frac: float = 0.035, max_px: int = 18000) -> np.ndarray:
    """Key small enclosed paper regions (mask eyes, cheese holes, unfilled outlines).
    Leave large enclosed mats (the gold frame's inner cream) alone."""
    h, w = paperish.shape
    hole_cand = (paperish >= 0.55) & (~reached)
    seen = np.zeros((h, w), dtype=bool)
    # foreground bbox roughly
    fg = ~((paperish >= 0.55) | reached)
    ys, xs = np.where(fg)
    if len(xs) == 0:
        return reached
    bw = max(1, xs.max() - xs.min() + 1)
    bh = max(1, ys.max() - ys.min() + 1)
    area_cap = min(max_px, int(bw * bh * min_frac))
    for y in range(h):
        for x in range(w):
            if not hole_cand[y, x] or seen[y, x]:
                continue
            # flood this component
            comp = []
            q = deque([(y, x)])
            seen[y, x] = True
            touch_border = False
            while q:
                cy, cx = q.popleft()
                comp.append((cy, cx))
                if cy == 0 or cx == 0 or cy == h - 1 or cx == w - 1:
                    touch_border = True
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and hole_cand[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            if (not touch_border) and len(comp) <= area_cap:
                for cy, cx in comp:
                    reached[cy, cx] = True
    return reached

def key_image(path: Path) -> Image.Image:
    im = Image.open(path).convert('RGB')
    rgb = np.array(im)
    paperish, paper, plab, dist, chroma = paper_mask(rgb)
    reached = flood_from_border(paperish, loose=0.40)
    reached = punch_small_holes(reached, paperish)
    # alpha: 0 on reached paper, soft by paperish; 255 elsewhere
    alpha = np.where(reached, (1.0 - paperish) * 255.0, 255.0).astype(np.float32)
    # Keep a whisper of grain on near-edge paper so the cut isn't plastic-hard
    # Feather
    aimg = Image.fromarray(alpha.clip(0, 255).astype(np.uint8), 'L')
    aimg = aimg.filter(ImageFilter.GaussianBlur(radius=1.15))
    alpha = np.array(aimg).astype(np.float32)
    # After blur, re-zero deep interior paper so no cream halo remains far from the drawing
    deep = reached & (paperish > 0.82)
    alpha[deep] = 0
    # slight un-premultiply look: don't tint remaining fringe toward paper (leave rgb)
    rgba = np.dstack([rgb, alpha.clip(0, 255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA')
    # trim to content + padding
    bbox = out.getbbox()  # uses alpha
    if not bbox:
        return out
    pad = 8
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(out.width, x1 + pad); y1 = min(out.height, y1 + pad)
    return out.crop((x0, y0, x1, y1))

def downscale(im: Image.Image, max_side: int) -> Image.Image:
    w, h = im.size
    m = max(w, h)
    if m <= max_side:
        return im
    k = max_side / m
    nw, nh = max(1, int(round(w * k))), max(1, int(round(h * k)))
    return im.resize((nw, nh), Image.Resampling.LANCZOS)

def extract_paper_tile(src: Path, size: int = 256) -> Image.Image:
    im = Image.open(src).convert('RGB')
    w, h = im.size
    # take a clean top-left patch, slightly inset
    s = min(w, h) // 4
    patch = im.crop((8, 8, 8 + s, 8 + s)).resize((size, size), Image.Resampling.LANCZOS)
    return patch

def write_webp(im: Image.Image, dest: Path, quality: int = 76) -> int:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, 'WEBP', quality=quality, method=6, exact=True)
    return dest.stat().st_size

def contact_sheet(items, dest: Path, cols=8, cell=160):
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * cell, rows * (cell + 28)), (250, 236, 210, 255))
    draw = ImageDraw.Draw(sheet)
    for i, (im, label) in enumerate(items):
        r, c = divmod(i, cols)
        x, y = c * cell, r * (cell + 28)
        # checker to show alpha
        for yy in range(y, y + cell, 8):
            for xx in range(x, x + cell, 8):
                col = (235, 220, 190, 255) if ((xx // 8 + yy // 8) % 2) else (250, 240, 220, 255)
                draw.rectangle([xx, yy, xx + 8, yy + 8], fill=col)
        thumb = im.copy()
        thumb.thumbnail((cell - 8, cell - 8), Image.Resampling.LANCZOS)
        px = x + (cell - thumb.size[0]) // 2
        py = y + (cell - thumb.size[1]) // 2
        sheet.alpha_composite(thumb, (px, py))
        draw.text((x + 4, y + cell + 4), label, fill=(80, 50, 40, 255))
    sheet.convert('RGB').save(dest, 'PNG', optimize=True)

def js_escape(s: str) -> str:
    return s.replace('\\', '\\\\').replace("'", "\\'")

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    previews = []
    catalog_out = []
    total = 0
    quality = 76
    for rec in CATALOG:
        id_, n, prefix, name, usage, max_side, kind = rec
        src = find_src(prefix)
        print(f'[{n:02d}] {id_}  <- {src.name} ({src.stat().st_size//1024}KB)', flush=True)
        keyed = key_image(src)
        scaled = downscale(keyed, max_side)
        dest = OUT / f'{id_}.webp'
        sz = write_webp(scaled, dest, quality=quality)
        total += sz
        catalog_out.append({
            'id': id_, 'n': n, 'prefix': prefix, 'name': name, 'usage': usage,
            'kind': kind, 'w': scaled.size[0], 'h': scaled.size[1],
            'bytes': sz, 'src': src.name,
        })
        previews.append((scaled, f'{n:02d} {id_}'))
        print(f'     {scaled.size[0]}x{scaled.size[1]}  {sz/1024:.1f}KB  alpha', flush=True)

    # paper texture from a clean drawing (07 has very even paper)
    paper_src = find_src('7f4c7041')
    paper = extract_paper_tile(paper_src, 256)
    psz = write_webp(paper.convert('RGBA'), OUT / 'paper.webp', quality=80)
    total += psz
    print(f'[paper] 256x256 {psz/1024:.1f}KB', flush=True)

    contact_sheet(previews, Path('/tmp/drawn-preview/sheet.png'))
    # also a few large individual previews of tricky ones
    for tid in ('wand', 'cheese', 'mask', 'frame', 'slime', 'hero_bunny', 'hero_girl', 'palm', 'portal', 'boss_sun'):
        p = OUT / f'{tid}.webp'
        if p.exists():
            Image.open(p).save(f'/tmp/drawn-preview/{tid}.png')

    (OUT / 'manifest.json').write_text(json.dumps(catalog_out, ensure_ascii=False, indent=2), encoding='utf-8')

    # emit src/drawn-assets.js
    parts = ["/* drawn-assets.js — auto-generated; do not edit. David's original drawings, chroma-keyed. */\n",
             '(function (root) {\n',
             'var ZS = root.ZS = root.ZS || {};\n',
             'ZS.DRAWN_ASSETS = {\n']
    # include paper too
    all_ids = [(c['id'], OUT / f"{c['id']}.webp") for c in catalog_out]
    all_ids.append(('paper', OUT / 'paper.webp'))
    for i, (id_, path) in enumerate(all_ids):
        b64 = base64.b64encode(path.read_bytes()).decode('ascii')
        comma = ',' if i < len(all_ids) - 1 else ''
        parts.append(f"  {id_}: 'data:image/webp;base64,{b64}'{comma}\n")
    parts.append('};\nZS.DRAWN_CATALOG = ')
    slim = [{k: c[k] for k in ('id', 'n', 'prefix', 'name', 'usage', 'kind', 'w', 'h')} for c in catalog_out]
    parts.append(json.dumps(slim, ensure_ascii=False))
    parts.append(';\n')
    parts.append("})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof window !== 'undefined' ? window : globalThis));\n")
    js_path = ROOT / 'src' / 'drawn-assets.js'
    js_path.write_text(''.join(parts), encoding='utf-8')
    print(f'\nTOTAL webp {total/1024:.1f} KB   js {js_path.stat().st_size/1024:.1f} KB   ({js_path.stat().st_size*4/3/1024:.0f} KB as data-URI estimate already included)')
    print('preview /tmp/drawn-preview/sheet.png')
    if total > 2200 * 1024:
        print('WARNING: assets large; consider lowering quality', file=sys.stderr)

if __name__ == '__main__':
    main()
