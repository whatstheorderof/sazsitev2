"""Add the SoundCloud set for the Wasted Potential EP wherever the EP plays. Safe to run again."""
import json, os, re, sys
from html import escape, unescape
os.chdir(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SET = 'https://soundcloud.com/sazmusic/sets/wastedpotential'
EMB = lambda auto: f'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/sazmusic/sets/wastedpotential&color=%23f2b880&auto_play={auto}&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false'
SC = {'k': 'sc', 'src': EMB('false'), 'h': 400}
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)

def add_sc(attr):   # a data-sources attribute value, with SoundCloud added
    srcs = json.loads(unescape(attr))
    if not any(s['k'] == 'sc' for s in srcs): srcs.append(SC)
    return escape(json.dumps(srcs), quote=True)

# the release page, the homepage and the albums page: every player for the EP
for p, pat in (('wasted-potential.html', r'(class="src-player" data-title="Wasted Potential" data-sources=")([^"]+)'),
               ('index.html', r'(class="src-player latest-player" data-title="Wasted Potential" data-sources=")([^"]+)'),
               ('albums.html', r'(data-sources=")([^"]+)(" data-title="Wasted Potential")')):
    h = rd(p)
    h = re.sub(pat, lambda m: m.group(1) + add_sc(m.group(2)) + (m.group(3) if m.lastindex == 3 else ''), h, count=1)
    wr(p, h)

# SoundCloud buttons, as on the other EPs
h = rd('wasted-potential.html')
AP = 'href="https://music.apple.com/gb/album/wasted-potential-ep/6844632315" target="_blank" rel="noopener">Apple Music</a>'
if f'href="{SET}"' not in h:
    h = h.replace(AP, AP + f'<a class="btn" href="{SET}" target="_blank" rel="noopener">SoundCloud</a>', 1)
    wr('wasted-potential.html', h)
h = rd('albums.html'); i = h.index('<article class="album" id="wasted-potential"'); j = h.index('</article>', i)
art = h[i:j]
if SET not in art.replace(EMB('false'), ''):
    art = art.replace('<a class="btn" href="wasted-potential.html">Listen</a>', f'<a class="btn" href="wasted-potential.html">Listen</a><a class="btn btn-ghost" href="{SET}" target="_blank" rel="noopener">SoundCloud</a>', 1)
    wr('albums.html', h[:i] + art + h[j:])

# The SAZ Museum: a SoundCloud tab in the listening booth
h = rd('museum.html')
m = re.search(r'(<script type="application/json" id="museum-data">)(.*?)(</script>)', h, re.S)
d = json.loads(m.group(2))
for r in d['rooms']:
    for it in r['items']:
        if it.get('title') == 'Wasted Potential' and not any(s['k'] == 'sc' for s in it.get('sources', [])):
            it['sources'].append({'k': 'sc', 'src': EMB('true'), 'h': 166})
wr('museum.html', h[:m.start(2)] + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + h[m.end(2):])
print('SoundCloud added for Wasted Potential')
