"""Singles: one list (assets/data/singles.json) feeds the Albums page, The SAZ Museum's Singles room and the menu.

Run from the site folder:  python3 tools/build-singles.py .
To add a single, add an entry to assets/data/singles.json (title, spotify album id, date, with, cover) and run it again.
Covers are downloaded to assets/img/singles/ when the computer is online; until then the Spotify cover link is used.
"""
import html, json, os, re, sys, urllib.request

os.chdir(sys.argv[1] if len(sys.argv) > 1 else '.')
data = json.load(open('assets/data/singles.json', encoding='utf-8'))
singles = sorted(data['singles'], key=lambda s: s['date'], reverse=True)
esc = lambda s: html.escape(str(s), quote=True)
MONTHS = 'January February March April May June July August September October November December'.split()

# ---------- covers: keep a local copy when we can download one
os.makedirs('assets/img/singles', exist_ok=True)
online = True
for s in singles:
    local = f"assets/img/singles/{s['slug']}.jpg"
    if not os.path.exists(local) and online and s.get('cover', '').startswith('http'):
        try:
            with urllib.request.urlopen(s['cover'], timeout=8) as r: body = r.read()
            if body[:2] == b'\xff\xd8': open(local, 'wb').write(body)
        except Exception:
            online = False  # no network here: use the Spotify links for now
    s['img'] = local if os.path.exists(local) else s['cover']
saved = sum(1 for s in singles if not s['img'].startswith('http'))

def when(s):
    y, m, d = s['date'].split('-'); return f"{int(d)} {MONTHS[int(m) - 1]} {y}"
def withs(s):
    w = s.get('with') or []
    return '' if not w else 'with ' + (w[0] if len(w) == 1 else ', '.join(w[:-1]) + ' and ' + w[-1])
sp_url = lambda s: f"https://open.spotify.com/album/{s['spotify']}"
sp_embed = lambda s: f"https://open.spotify.com/embed/album/{s['spotify']}?utm_source=generator&theme=0"
years = sorted({s['date'][:4] for s in singles})
sc_embed = lambda set_: f"https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/sazmusic/sets/{set_}&color=%23f2b880&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false"
sc_link = lambda s: f'<a class="btn btn-ghost" href="https://soundcloud.com/sazmusic/sets/{s["soundcloud"]}" target="_blank" rel="noopener">SoundCloud</a>' if s.get('soundcloud') else ''

# ---------- Albums page: a Singles section after the albums
cards = []
for s in singles:
    emb = esc(json.dumps({'type': 'sp', 'src': sp_embed(s), 'h': 152}))
    srcs = [{'k': 'sp', 'src': sp_embed(s), 'h': 152}] + ([{'k': 'sc', 'src': sc_embed(s['soundcloud']), 'h': 166}] if s.get('soundcloud') else [])
    w = withs(s)
    cards.append(f'''<article class="single" id="single-{s['slug']}">
  <div class="single-art"><img src="{esc(s['img'])}" alt="{esc(s['title'])} cover" loading=lazy decoding="async" width="640" height="640"></div>
  <div class="album-copy">
    <p class="album-year"><time datetime="{s['date']}">{when(s)}</time></p>
    <h3 class="h-m">{esc(s['title'])}</h3>
    {f'<p class="single-with">{esc(w)}</p>' if w else ''}
    <p class="album-actions"><button type="button" class="btn btn-ghost play-here" data-embed="{emb}" data-sources="{esc(json.dumps(srcs))}" data-title="{esc(s['title'])}">Play here</button><a class="btn btn-ghost" href="{sp_url(s)}" target="_blank" rel="noopener">Spotify</a>{sc_link(s)}</p>
    <div class="embed-slot"></div>
  </div>
</article>''')
section = f'''<!-- singles: built by tools/build-singles.py from assets/data/singles.json -->
<section class="page-head singles-head" id="singles">
  <h2 class="h-xxl">Singles</h2>
  <p class="lede">{len(singles)} singles and features from {years[0]} to {years[-1]}, from both SAZ profiles on Spotify, together in one place.</p>
  <a class="mcta" href="museum.html#singles"><img src="assets/img/museum/preview-day-sm.jpg" alt="" loading="lazy" decoding="async" width="800" height="501"><span><strong>Hear them in The SAZ Museum</strong><small>The singles have their own room. Click a cover on the wall to play it.</small></span><span class="mcta-go" aria-hidden="true">Enter</span></a>
</section>
<section class="singles">{''.join(cards)}</section>
<!-- /singles -->'''
p = 'albums.html'; h = open(p, encoding='utf-8').read()
if '<!-- singles' in h:
    h = re.sub(r'<!-- singles.*?<!-- /singles -->', lambda m: section, h, flags=re.S)
else:
    h = h.replace('</section>\n\n</main>', '</section>\n' + section + '\n\n</main>', 1)
h = re.sub(r'( <a class="lede-jump"[^>]*>.*?</a>)?</p>\n</section>\n<section class="albums">',
           f' <a class="lede-jump" href="#singles">Plus {len(singles)} singles.</a></p>\n</section>\n<section class="albums">', h, count=1)
open(p, 'w', encoding='utf-8').write(h)

# ---------- museum: a Singles room, the covers on the walls; click one to listen
p = 'museum.html'; h = open(p, encoding='utf-8').read()
m = re.search(r'(<script type="application/json" id="museum-data">)(.*?)(</script>)', h, re.S)
d = json.loads(m.group(2))
room = {'name': 'Singles', 'years': f'{years[0]} to {years[-1]}', 'singles': True, 'color': '#7a2f4f', 'trim': '#f2b880',
        'floor': ['#2c1120', '#38162a'],
        'items': [{'type': 'text', 'title': 'Singles', 'sub': f'{len(singles)} singles and features. Click a cover to listen.'}] +
                 [{'type': 'img', 'src': s['img'], 'full': s['img'], 'w': 640, 'h': 640, 'title': s['title'],
                   'sub': ' · '.join(x for x in ['Single ' + s['date'][:4], withs(s)] if x), 'href': f"albums.html#single-{s['slug']}",
                   'play': [{'k': 'sp', 'src': sp_embed(s), 'h': 152}] + ([{'k': 'sc', 'src': sc_embed(s['soundcloud']), 'h': 166}] if s.get('soundcloud') else [])} for s in singles]}
d['rooms'] = [r for r in d['rooms'] if not r.get('singles')]
at = next((i + 1 for i, r in enumerate(d['rooms']) if r['name'] == 'Discography'), len(d['rooms']))
d['rooms'].insert(at, room)
h = h[:m.start(2)] + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + h[m.end(2):]
open(p, 'w', encoding='utf-8').write(h)

# ---------- menu: a Singles link under Albums on every page
n = 0
for f in sorted(os.listdir('.')):
    if not f.endswith('.html'): continue
    t = open(f, encoding='utf-8').read()
    if 'href="albums.html#singles"' in t: continue
    t2 = t.replace('<li><a href="albums.html">Albums</a></li>', '<li><a href="albums.html">Albums</a></li><li><a href="albums.html#singles">Singles</a></li>', 1)
    t2 = t2.replace('<li><a href="albums.html" aria-current=page>Albums</a></li>', '<li><a href="albums.html" aria-current=page>Albums</a></li><li><a href="albums.html#singles">Singles</a></li>', 1)
    if t2 != t: open(f, 'w', encoding='utf-8').write(t2); n += 1

print(f'{len(singles)} singles on the Albums page and in the museum; {saved} covers saved locally, {len(singles) - saved} linked from Spotify; menu link added on {n} pages')
