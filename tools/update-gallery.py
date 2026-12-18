#!/usr/bin/env python3
"""Keep the Gallery page and the museum in step with the photos folder.

Add or remove photos in assets/img/archive, then commit as usual: this runs by
itself on every commit. You can also run it by hand from the site folder:

    python3 tools/update-gallery.py

What it does:
  * iPhone HEIC photos are turned into JPEGs (the original goes to originals/archive)
  * very large photos are scaled down to 2000px (the original goes to originals/archive)
  * makes the small preview image for each photo in assets/img/thumbs/archive
  * rewrites the photo grid on gallery.html, newest additions first
  * writes assets/data/gallery.json, which the museum reads to hang the photos
"""
import json, os, re, shutil, struct, subprocess, sys, urllib.parse
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

SRC, THUMBS, ORIG = 'assets/img/archive', 'assets/img/thumbs/archive', 'originals/archive'
DATA, PAGE = 'assets/data/gallery.json', 'gallery.html'
WEB = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
CONVERT = {'.heic', '.heif', '.tif', '.tiff'}
MAX_FULL, MAX_THUMB = 2000, 640
SIPS = shutil.which('sips')  # built into every Mac


def url(path):
    return urllib.parse.quote(path)


def size(path):
    """(width, height) as the photo is shown, reading only the file header."""
    with open(path, 'rb') as f:
        head = f.read(32)
        if head[:8] == b'\x89PNG\r\n\x1a\n':
            return struct.unpack('>II', head[16:24])
        if head[:6] in (b'GIF87a', b'GIF89a'):
            return struct.unpack('<HH', head[6:10])
        if head[:4] == b'RIFF' and head[8:12] == b'WEBP':
            kind = head[12:16]
            f.seek(0); d = f.read(40)
            if kind == b'VP8X':
                return (int.from_bytes(d[24:27], 'little') + 1, int.from_bytes(d[27:30], 'little') + 1)
            if kind == b'VP8L':
                b = int.from_bytes(d[21:25], 'little')
                return ((b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1)
            return (struct.unpack('<H', d[26:28])[0] & 0x3FFF, struct.unpack('<H', d[28:30])[0] & 0x3FFF)
        if head[:2] == b'\xff\xd8':
            f.seek(2); w = h = None; turn = False
            while True:
                m = f.read(2)
                if len(m) < 2 or m[0] != 0xFF:
                    break
                while m[1] == 0xFF:
                    m = m[:1] + f.read(1)
                n = struct.unpack('>H', f.read(2))[0]
                seg = f.read(n - 2)
                if m[1] == 0xE1 and seg[:6] == b'Exif\x00\x00':
                    turn = exif_turned(seg[6:]) or turn
                elif m[1] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack('>HH', seg[1:5])
                    break
            if w:
                return (h, w) if turn else (w, h)
    return None


def exif_turned(t):
    """True when the photo's EXIF orientation turns it on its side."""
    try:
        e = '<' if t[:2] == b'II' else '>'
        off = struct.unpack(e + 'I', t[4:8])[0]
        for i in range(struct.unpack(e + 'H', t[off:off + 2])[0]):
            p = off + 2 + i * 12
            if struct.unpack(e + 'H', t[p:p + 2])[0] == 0x0112:
                return struct.unpack(e + 'H', t[p + 8:p + 10])[0] in (5, 6, 7, 8)
    except Exception:
        pass
    return False


def keep_original(path):
    os.makedirs(ORIG, exist_ok=True)
    dest = os.path.join(ORIG, os.path.basename(path))
    if not os.path.exists(dest):
        shutil.copy2(path, dest)


def sips(*args):
    subprocess.run([SIPS, *args], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    os.makedirs(SRC, exist_ok=True); os.makedirs(THUMBS, exist_ok=True); os.makedirs(os.path.dirname(DATA), exist_ok=True)
    notes = []

    # 1. formats browsers can't show (iPhone HEIC) become JPEGs
    for name in sorted(os.listdir(SRC)):
        base, ext = os.path.splitext(name)
        if ext.lower() in CONVERT:
            path = os.path.join(SRC, name)
            if not SIPS:
                notes.append(f'skipped {name}: save it as a JPEG first'); continue
            target = os.path.join(SRC, base + '.jpg')
            sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '85', path, '--out', target)
            keep_original(path); os.remove(path)
            notes.append(f'converted {name} to {base}.jpg')

    # 2. every photo: scale down if huge, make its preview
    photos = []
    for name in sorted(os.listdir(SRC)):
        if name.startswith('.') or os.path.splitext(name)[1].lower() not in WEB:
            continue
        path, thumb = os.path.join(SRC, name), os.path.join(THUMBS, name)
        dims = size(path)
        if not dims:
            notes.append(f'skipped {name}: could not read it'); continue
        if SIPS and max(dims) > MAX_FULL and os.path.splitext(name)[1].lower() in ('.jpg', '.jpeg', '.png'):
            keep_original(path); sips('-Z', str(MAX_FULL), path); dims = size(path)
            notes.append(f'scaled down {name}')
        if not os.path.exists(thumb) or os.path.getmtime(thumb) < os.path.getmtime(path):
            if SIPS:
                sips('-Z', str(MAX_THUMB), path, '--out', thumb)
            else:
                try:
                    from PIL import Image
                    im = Image.open(path); im.thumbnail((MAX_THUMB, MAX_THUMB)); im.save(thumb, quality=85)
                except Exception:
                    shutil.copy2(path, thumb)
            notes.append(f'made a preview for {name}')
        photos.append({'file': path, 'thumb': thumb, 'w': dims[0], 'h': dims[1], 'mtime': os.path.getmtime(path)})
    names = {os.path.basename(p['file']) for p in photos}
    for name in os.listdir(THUMBS):
        if name not in names and not name.startswith('.'):
            os.remove(os.path.join(THUMBS, name)); notes.append(f'removed the preview for {name}')

    # 3. order: what was there keeps its place, new photos go first (newest first)
    page = open(PAGE, encoding='utf-8').read()
    m = re.search(r'(<script type="application/json" class="items" id="archive-items">)(.*?)(</script>)', page, re.S)
    old_items = json.loads(m.group(2)) if m else []
    old = {}
    for it in old_items:
        old[urllib.parse.unquote(it['src'])] = it
    order = []
    if os.path.exists(DATA):
        try:
            order = [urllib.parse.unquote(p['file']) for p in json.load(open(DATA))['photos']]
        except Exception:
            order = []
    if not order:
        order = [urllib.parse.unquote(it['src']) for it in old_items]
    pos = {f: i for i, f in enumerate(order)}
    known = sorted((p for p in photos if p['file'] in pos), key=lambda p: pos[p['file']])
    new = sorted((p for p in photos if p['file'] not in pos), key=lambda p: -p['mtime'])
    photos = new + known

    # 4. gallery page
    tiles, items = [], []
    for i, p in enumerate(photos):
        prev = old.get(p['file'], {})
        title = prev.get('title')
        tiles.append(f'<button type="button" class="tile tile-free" data-i="{i}" data-kind="art" style="--ar:{p["w"]}/{p["h"]}" aria-label="Open photo {i + 1}">'
                     f'<img src="{escape(url(p["thumb"]))}" alt="{escape(title or "SAZ gallery photo")}" loading="lazy" decoding="async" width="{p["w"]}" height="{p["h"]}"></button>')
        items.append({'k': 'img', 'src': url(p['file']), 'remote': url(p['file']), 'title': title, 'credits': prev.get('credits', ''), 'embeds': [], 'color': prev.get('color', '#16203a')})
    g = re.search(r'(<div class="grid masonry" data-items="archive-items">)(.*?)(</div></section>)', page, re.S)
    if not g or not m:
        sys.exit('gallery.html: could not find the photo grid, nothing changed')
    page = page[:g.start(2)] + ''.join(tiles) + page[g.end(2):]
    m = re.search(r'(<script type="application/json" class="items" id="archive-items">)(.*?)(</script>)', page, re.S)
    page = page[:m.start(2)] + json.dumps(items, ensure_ascii=False).replace('</', '<\\/') + page[m.end(2):]
    open(PAGE, 'w', encoding='utf-8').write(page)

    # 5. museum
    json.dump({'about': 'Made by tools/update-gallery.py from assets/img/archive. The museum hangs these photos.',
               'photos': [{'file': url(p['file']), 'thumb': url(p['thumb']), 'w': p['w'], 'h': p['h']} for p in photos]},
              open(DATA, 'w'), indent=1)

    for n in notes:
        print('  ' + n)
    print(f'Gallery: {len(photos)} photos on the Gallery page and in the museum.')


if __name__ == '__main__':
    main()
