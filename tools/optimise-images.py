#!/usr/bin/env python3
"""Make the site's images lighter without changing how they look. Safe to run again.

    python3 tools/optimise-images.py            (from the site folder; needs Pillow: pip3 install pillow)

  * covers and photos larger than 1400px (2000px for the Gallery archive) are scaled down
  * JPEGs are re-saved as progressive JPEGs at quality 84, only when that makes them smaller
  * PNGs with no transparency become JPEGs, and every page, data file and script that
    names them is updated to the new name
  * the museum's own textures and baked shadows are left alone
"""
import glob, io, os, re, sys
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SKIP = ('assets/img/museum/',)
TEXT = [p for p in glob.glob('*.html') + glob.glob('assets/**/*.json', recursive=True) + glob.glob('assets/**/*.js', recursive=True)
        + glob.glob('_archive-data/**/*', recursive=True) + ['images-manifest.tsv'] if os.path.isfile(p)]


def limit(path):
    return 2000 if path.startswith('assets/img/archive/') else 640 if '/thumbs/' in path else 1400


def has_alpha(im):
    if im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info):
        a = im.convert('RGBA').getchannel('A')
        return a.getextrema()[0] < 250
    return False


def save_jpeg(im, icc):
    b = io.BytesIO()
    im.convert('RGB').save(b, 'JPEG', quality=84, progressive=True, optimize=True, **({'icc_profile': icc} if icc else {}))
    return b.getvalue()


renames, before, after = {}, 0, 0
for path in sorted(glob.glob('assets/img/**/*', recursive=True)):
    ext = os.path.splitext(path)[1].lower()
    if path.startswith(SKIP) or ext not in ('.jpg', '.jpeg', '.png') or not os.path.isfile(path):
        continue
    size = os.path.getsize(path)
    if size < 120_000:
        continue
    try:
        im = Image.open(path); im.load()
    except Exception:
        continue
    icc = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    m = limit(path)
    if max(im.size) > m:
        im.thumbnail((m, m), Image.LANCZOS)
    if ext == '.png':
        if has_alpha(im):
            continue
        data = save_jpeg(im, icc)
        if len(data) >= size * 0.8:
            continue
        new = os.path.splitext(path)[0] + '.jpg'
        if os.path.exists(new):
            continue
        open(new, 'wb').write(data); os.remove(path)
        renames[path] = new
    else:
        data = save_jpeg(im, icc)
        if len(data) >= size * 0.92:
            continue
        open(path, 'wb').write(data)
    before += size; after += len(data)

if renames:
    from urllib.parse import quote
    pairs = {}
    for o, n in renames.items():   # whole paths, so a photo and its preview are renamed separately
        pairs[o] = n; pairs[quote(o)] = quote(n); pairs[o.replace('/', '\\/')] = n.replace('/', '\\/')
    pat = re.compile('|'.join(re.escape(k) for k in sorted(pairs, key=len, reverse=True)))
    for t in TEXT:
        s = open(t, encoding='utf-8', errors='surrogateescape').read()
        s2 = pat.sub(lambda mm: pairs[mm.group(0)], s)
        if s2 != s:
            open(t, 'w', encoding='utf-8', errors='surrogateescape').write(s2)

print(f'images: {before / 1e6:.1f} MB down to {after / 1e6:.1f} MB; {len(renames)} PNGs turned into JPEGs')
