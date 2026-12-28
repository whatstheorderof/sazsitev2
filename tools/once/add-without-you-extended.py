"""Give With/Out You Extended (SoundCloud only, 10 tracks) its own place: a section on the With/Out You page,
its own entry on the Albums page, the Releases grid and the homepage shelf, and its own listening booth in
The SAZ Museum. It used to be a 'SoundCloud: extended' tab inside the With/Out You player. Safe to run again."""
import json, os, re, sys
from html import escape, unescape
os.chdir(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)

T, ID, COL = 'With/Out You (Extended)', 'extended', '#5d7f9c'
SET = 'https://soundcloud.com/sazmusic/sets/with-out-you-1'
EMB = lambda auto: f'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/sazmusic/sets/with-out-you-1&color=%23f2b880&auto_play={auto}&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false'
IMG, THUMB = 'assets/img/new/without-you-extended.jpg', 'assets/img/thumbs/new/without-you-extended.jpg'
LINE = 'The extended edition of With/Out You: ten tracks, only on SoundCloud, released 12 November 2025.'
TRACKS = ['Linger (prod. jang0)', 'Lessons (prod. jang0)', 'Feels Like Fiction (prod. Dercept x Ayoley)', 'Feel The Vibe (ft. Airborn Gav)',
          'I Lost My Faith In Eivissa', 'Just Stare', 'Be Alright', 'Backwards', "hasn't felt the same", 'Just Pretend']
SRCS = [{'k': 'sc', 'src': EMB('false'), 'h': 450}]
attr = lambda o: escape(json.dumps(o), quote=True)
HREF = f'without-you.html#{ID}'

def drop_scx(attr_value):
    s = json.loads(unescape(attr_value)); s = [x for x in s if x['k'] != 'scx']
    return escape(json.dumps(s), quote=True)

# 1. the With/Out You page: the extended edition gets its own section, out of the main player
h = rd('without-you.html')
h = re.sub(r'(class="src-player" data-title="With/Out You" data-sources=")([^"]+)', lambda m: m.group(1) + drop_scx(m.group(2)), h, count=1)
if f'id="{ID}"' not in h:
    sec = f'''<section class="block latest wyx" id="{ID}" style="--c:{COL}">
  <div class="latest-art"><img src="{IMG}" alt="{escape(T)} cover" loading=lazy decoding="async" width="1000" height="1000"></div>
  <div class="latest-copy">
    <p class="album-year">Extended edition</p>
    <h2 class="h-xl">With/Out You <span class="by">extended</span></h2>
    <p class="lede">{LINE}</p>
    <div class="src-player" data-title="{escape(T)}" data-sources="{attr(SRCS)}"></div>
    <ol class="tracklist">{''.join(f'<li>{escape(t)}</li>' for t in TRACKS)}</ol>
    <p class="album-actions"><a class="btn" href="{SET}" target="_blank" rel="noopener">Extended on SoundCloud</a></p>
  </div>
</section>
'''
    i = h.index('<section class="block listen">'); j = h.index('</section>', i) + len('</section>\n')
    h = h[:j] + sec + h[j:]
    h = h.replace('rel="noopener">SoundCloud</a><a class="btn btn-ghost" href="albums.html">All albums</a>',
                  f'rel="noopener">SoundCloud</a><a class="btn btn-ghost" href="#{ID}">Extended edition</a><a class="btn btn-ghost" href="albums.html">All albums</a>', 1)
wr('without-you.html', h)

# 2. Albums page: its own entry, after With/Out You
h = rd('albums.html')
h = re.sub(r'(data-sources=")([^"]+)(" data-title="With/Out You")', lambda m: m.group(1) + drop_scx(m.group(2)) + m.group(3), h, count=1)
if 'id="without-you-extended"' not in h:
    art = f'''<article class="album" id="without-you-extended" style="--c:{COL}">
  <div class="album-art"><img src="{IMG}" alt="{escape(T)} cover" loading=lazy decoding="async"></div>
  <div class="album-copy">
    <p class="album-year">2025</p>
    <h2 class="h-xl">With/Out You <span class="by">extended</span></h2>
    <p class="album-note">Ten tracks, only on SoundCloud.</p>
    <p class="album-actions"><a class="btn" href="{HREF}">Listen</a><a class="btn btn-ghost" href="{SET}" target="_blank" rel="noopener">SoundCloud</a><button type="button" class="btn btn-ghost play-here" data-sources="{attr(SRCS)}" data-title="{escape(T)}">Play here</button></p>
    <div class="embed-slot"></div>
  </div>
</article>'''
    i = h.index('<article class="album" id="without-you"'); j = h.index('</article>', i) + len('</article>')
    h = h[:j] + art + h[j:]
    h = re.sub(r'(\d+) records, from the Take Time EP', lambda m: f'{int(m.group(1)) + 1} records, from the Take Time EP', h, count=1)
    wr('albums.html', h)

# 3. Releases page: its cover, after With/Out You
h = rd('releases.html')
m = re.search(r'(<script type="application/json" class="items" id="rel-items">)(.*?)(</script>)', h, re.S)
items = json.loads(m.group(2))
if not any(it.get('title') == T for it in items):
    at = next(k for k, it in enumerate(items) if it.get('title') == 'With/Out You') + 1
    items.insert(at, {'k': 'img', 'src': IMG, 'remote': IMG, 'title': T, 'credits': f'{LINE}<br><a href="{HREF}">Open the release page</a>', 'color': COL,
                      'embeds': [{'type': 'sc', 'src': EMB('false'), 'h': 450}]})
    h = h[:m.start(2)] + json.dumps(items, ensure_ascii=False).replace('</', '<\\/') + h[m.end(2):]
    h = re.sub(r'data-i="(\d+)"', lambda mm: f'data-i="{int(mm.group(1)) + 1 if int(mm.group(1)) >= at else int(mm.group(1))}"', h)
    tile = f'<button type="button" class="tile" data-i="{at}" data-kind="art" style="--c:{COL}" aria-label="Open {escape(T)}"><img src="{THUMB}" alt="{escape(T)}" loading="lazy" decoding="async"><span class="tile-title">{escape(T)}</span></button>'
    prev = re.search(rf'<button type="button" class="tile" data-i="{at - 1}" [^>]*>.*?</button>', h, re.S)
    h = h[:prev.end()] + tile + h[prev.end():]
    h = re.sub(r'<span class="more">(\d+) releases</span>', lambda mm: f'<span class="more">{int(mm.group(1)) + 1} releases</span>', h, count=1)
    h = re.sub(r'(href="#releases">Releases <span>)(\d+)', lambda mm: mm.group(1) + str(int(mm.group(2)) + 1), h, count=1)
    wr('releases.html', h)

# 4. homepage shelf: after With/Out You
h = rd('index.html')
if f'href="{HREF}"' not in h:
    a = re.search(r'<a class="shelf-item" href="without-you.html">.*?</a>', h, re.S)
    item = f'<a class="shelf-item" href="{HREF}"><img src="{THUMB}" alt="{escape(T)} cover" loading=lazy decoding="async"><span class="shelf-title">With/Out You (Extended)</span><span class="shelf-year">2025</span></a>'
    h = h[:a.end()] + item + h[a.end():]
    wr('index.html', h)

# 5. The SAZ Museum: its own listening booth on the Discography walls, next to With/Out You
h = rd('museum.html')
m = re.search(r'(<script type="application/json" id="museum-data">)(.*?)(</script>)', h, re.S)
d = json.loads(m.group(2))
room = next(r for r in d['rooms'] if r['name'] == 'Discography')
k = next(i for i, it in enumerate(room['items']) if it.get('title') == 'With/Out You')
room['items'][k]['sources'] = [s for s in room['items'][k].get('sources', []) if s['k'] != 'scx']
if not any(it.get('title') == T for it in room['items']):
    room['items'].insert(k + 1, {'type': 'img', 'src': THUMB, 'full': IMG, 'title': T, 'sub': 'Extended edition 2025', 'href': HREF, 'big': True,
                                 'cta': 'Open the release', 'w': 1000, 'h': 1000, 'sources': [{'k': 'sc', 'src': EMB('true'), 'h': 166}]})
wr('museum.html', h[:m.start(2)] + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + h[m.end(2):])
print(f'{T}: release page section, albums, releases, homepage shelf, museum booth')
