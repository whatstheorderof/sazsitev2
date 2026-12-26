/* SAZ v2 — menu, lite video embeds, release viewer, filters */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header on home: go solid after the hero
  const top = $('.top');
  if (document.body.classList.contains('home') && top) {
    const onScroll = () => top.classList.toggle('solid', scrollY > innerHeight * 0.6);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // menu
  const btn = $('.menu-btn'), menu = $('#menu');
  const setMenu = open => {
    menu.hidden = !open; btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    if (open) $('a', menu)?.focus();
  };
  btn?.addEventListener('click', () => setMenu(menu.hidden));
  menu?.addEventListener('click', e => { if (e.target.closest('a[href]')) setMenu(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !menu || menu.hidden) return;
    const f = [btn, ...$$('a[href], button', menu)].filter(x => x && x.offsetParent !== null);
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === f.length - 1 || i === -1)) { e.preventDefault(); f[0].focus(); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); btn.focus(); } });

  // lite youtube
  const ytFrame = id => `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  document.addEventListener('click', e => {
    const lite = e.target.closest('.lite');
    if (lite && !lite.querySelector('iframe')) { lite.insertAdjacentHTML('beforeend', ytFrame(lite.dataset.yt)); }
  });

  // album "play here"
  $$('.play-here').forEach(b => b.addEventListener('click', () => {
    const slot = b.closest('.album-copy').querySelector('.embed-slot');
    if (slot.innerHTML) { slot.innerHTML = ''; b.textContent = 'Play here'; return; }
    if (b.dataset.sources) { slot.innerHTML = '<div class="src-player"></div>'; const el = slot.firstChild; el.dataset.sources = b.dataset.sources; el.dataset.title = b.dataset.title || ''; sourcePlayer(el, true); b.textContent = 'Hide player'; return; }
    const e = JSON.parse(b.dataset.embed);
    slot.innerHTML = playerHTML(e, b.dataset.title);
    b.textContent = 'Hide player';
  }));

  function playerHTML(e, title = '') {
    if (e.type === 'yt') return `<div class="video">${ytFrame(e.id).replace('autoplay=1&', '')}</div>`;
    if (e.type === 'vimeo') return `<div class="video"><iframe src="https://player.vimeo.com/video/${e.id}?title=0&byline=0&portrait=0&color=f2b880" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Vimeo video"></iframe></div>`;
    const t = String(title).replace(/"/g, '&quot;');
    return `<iframe class="player player-${e.type}" src="${e.src}" height="${e.h}" title="${t || 'Player'}" allow="autoplay; encrypted-media; clipboard-write" sandbox="allow-same-origin allow-scripts allow-presentation allow-popups allow-popups-to-escape-sandbox"></iframe>`;
  }

  // filters
  $$('.filters').forEach(f => {
    const grid = f.closest('main').querySelector('.grid');
    $$('.chip', f).forEach(c => c.addEventListener('click', () => {
      $$('.chip', f).forEach(x => x.setAttribute('aria-pressed', x === c));
      const k = c.dataset.filter;
      const run = () => $$('.tile', grid).forEach(t => t.hidden = !(k === 'all' || t.dataset.kind === k));
      (document.startViewTransition && !reduce) ? document.startViewTransition(run) : run();
    }));
    if (location.hash === '#videos') $('[data-filter=video]', f)?.click();
  });

  // viewer
  const dlg = $('.viewer');
  if (!dlg) return;
  const art = $('.viewer-art', dlg), info = $('.viewer-info', dlg), count = $('.v-count', dlg);
  let items = [], idx = 0, grid = null;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function visible() { return $$('.tile', grid).filter(t => !t.hidden).map(t => +t.dataset.i); }

  function render(i) {
    idx = i; const it = items[i];
    dlg.classList.toggle('is-video', it.k !== 'img');
    dlg.classList.toggle('is-bare', it.k === 'img' && !(it.title || it.credits || (it.embeds || []).length));
    if (it.k === 'img') {
      dlg.style.setProperty('--c', it.color || '#000');
      art.style.setProperty('--c', it.color || '#000');
      art.innerHTML = `<img src="${esc(it.src)}" data-remote="${esc(it.remote)}" alt="${esc(it.title || 'Release artwork')}" onerror="this.onerror=null;this.src=this.dataset.remote">`;
      info.innerHTML = (it.title ? `<h2 class="h-xl">${esc(it.title)}</h2>` : '')
        + (it.credits ? `<div class="credits">${it.credits}</div>` : '')
        + (it.embeds || []).map(e => playerHTML(e, it.title)).join('');
    } else {
      art.style.setProperty('--c', '#000');
      art.innerHTML = it.k === 'yt' ? `<div class="video">${ytFrame(it.id)}</div>` : playerHTML({ type: 'vimeo', id: it.id });
      info.innerHTML = '';
    }
    const vis = visible(); count.textContent = `${vis.indexOf(i) + 1} of ${vis.length}`;
    [1, -1].forEach(d => { const n = items[vis[(vis.indexOf(i) + d + vis.length) % vis.length]]; if (n && n.k === 'img') new Image().src = n.src; });   // next and previous load ahead
  }
  function step(d) { const vis = visible(); const p = vis.indexOf(idx); render(vis[(p + d + vis.length) % vis.length]); }

  document.addEventListener('click', e => {
    const tile = e.target.closest('.tile[data-i]');
    if (!tile) return;
    grid = tile.closest('.grid');
    items = JSON.parse(document.getElementById(grid.dataset.items).textContent);
    const open = () => { render(+tile.dataset.i); dlg.showModal(); };
    const im = tile.querySelector('img');
    if (document.startViewTransition && !reduce && im && tile.dataset.kind === 'art') {
      im.style.viewTransitionName = 'cover';
      const vt = document.startViewTransition(() => { im.style.viewTransitionName = ''; open(); const a = art.querySelector('img'); if (a) a.style.viewTransitionName = 'cover'; });
      vt.finished.finally(() => { const a = art.querySelector('img'); if (a) a.style.viewTransitionName = ''; });
    } else open();
  });
  $('.v-prev', dlg).addEventListener('click', () => step(-1));
  $('.v-next', dlg).addEventListener('click', () => step(1));
  $('.v-close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { art.innerHTML = ''; info.innerHTML = ''; });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  // phones: swipe the picture left or right to move through the set
  let sx = null, sy = 0;
  art.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  art.addEventListener('touchend', e => {
    if (sx === null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  // contact form: open the visitor's mail app with the message filled in
  const form = $('#contact-form');
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const body = `${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`;
    location.href = `mailto:deathbyleisure@gmail.com?subject=${encodeURIComponent('Message from ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
    $('.form-note', form).textContent = 'Your email app should open with the message ready to send.';
  });
})();

// store: search + in-page BeatStars player
(() => {
  const q = document.getElementById('beat-q');
  if (!q) return;
  const rows = [...document.querySelectorAll('.beat')], empty = document.querySelector('.beats-empty'), count = document.getElementById('beat-count');
  q.addEventListener('input', () => {
    const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    rows.forEach(r => { const ok = terms.every(t => r.dataset.search.includes(t)); r.hidden = !ok; shown += ok; });
    empty.hidden = shown > 0; count.textContent = shown;
  });
  const bar = document.getElementById('beat-player'), frame = bar.querySelector('iframe');
  document.addEventListener('click', e => {
    const b = e.target.closest('.beat-play');
    if (b) {
      document.querySelectorAll('.beat.is-playing').forEach(r => r.classList.remove('is-playing'));
      b.closest('.beat').classList.add('is-playing');
      frame.src = `https://www.beatstars.com/embed/track?id=${b.dataset.id}`;
      frame.title = `${b.dataset.title} on BeatStars`;
      bar.hidden = false; document.body.classList.add('has-player');
    }
    if (e.target.closest('.beat-player-close')) {
      frame.src = 'about:blank'; bar.hidden = true; document.body.classList.remove('has-player');
      document.querySelectorAll('.beat.is-playing').forEach(r => r.classList.remove('is-playing'));
    }
  });
})();

// homepage films selector
(() => {
  const film = document.querySelector('[data-film]');
  if (!film) return;
  const stage = film.querySelector('.film-stage');
  film.addEventListener('click', e => {
    const b = e.target.closest('.film-pick');
    if (!b) return;
    film.querySelectorAll('.film-pick').forEach(x => x.setAttribute('aria-pressed', x === b));
    stage.innerHTML = `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0" title="${b.querySelector('strong').textContent.replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    if (matchMedia('(max-width: 860px)').matches) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();


// light / dark theme
(() => {
  const btn = document.querySelector('.theme-btn'), meta = document.querySelector('meta[name="theme-color"]');
  if (!btn) return;
  const sync = () => {
    const light = document.documentElement.dataset.theme === 'light';
    btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    if (meta) meta.content = light ? '#eef1f5' : '#0f1626';
  };
  sync();
  btn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => { document.documentElement.dataset.theme = next; sync(); };
    (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) ? document.startViewTransition(apply) : apply();
    try { localStorage.setItem('saz-theme', next); } catch (e) {}
  });
})();


// photo reveals on scroll
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const sel = '.tile, .shelf-item, .album, .album-hero-art, .latest-art, .video-grid figure, .story-figure, .film-stage, .film-pick, .people figure, .duo figure, .art-strip img, .players .player, .licence';
  const els = [...document.querySelectorAll(sel)].filter(el => !el.closest('.hero, .viewer, .menu'));
  els.forEach(el => { el.classList.add('rv'); if (el.matches('.story-figure, .album-hero-art, .latest-art')) el.classList.add('rv-img'); });
  const io = new IntersectionObserver(entries => {
    let n = 0;
    entries.filter(e => e.isIntersecting).forEach(e => {
      e.target.style.setProperty('--rv-d', `${Math.min(n++, 8) * 70}ms`);
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(el => io.observe(el));
  // filtered/hidden tiles must stay visible when shown again
  document.addEventListener('click', e => { if (e.target.closest('.chip, .film-pick')) els.forEach(el => el.classList.add('in')); });
})();


// links page: share button, and the release list refreshes itself from the Discography menu
function initLinks(root) {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const share = root.querySelector('.lk-share');
  share?.addEventListener('click', async () => {
    const data = { title: 'Zane SAZ', text: 'New music, videos and links from Zane SAZ', url: new URL('links.html', location.href).href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      const t = document.createElement('div'); t.className = 'lk-toast'; t.textContent = 'Link copied'; document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
    } catch (e) {}
  });

  const box = root.querySelector('#lk-releases');
  const menu = [...document.querySelectorAll('#menu .menu-group')].find(g => /discography/i.test(g.querySelector('h2')?.textContent || ''));
  if (!box || !menu) return;
  const items = [...menu.querySelectorAll('a')].slice(0, 7).map(a => ({ href: a.getAttribute('href'), title: a.textContent.trim() }));
  const spotifyIco = root.querySelector('.lk-latest .btn-ghost svg')?.outerHTML || '';
  Promise.all(items.map(it => fetch(it.href).then(r => r.ok ? r.text() : '').catch(() => '').then(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const img = (doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '').replace(/^https?:\/\/[^/]+\//, '');
    return { ...it, img, thumb: img.replace('assets/img/', 'assets/img/thumbs/'), year: doc.querySelector('.album-year')?.textContent.trim() || '', spotify: doc.querySelector('a[href^="https://open.spotify.com/album/"]')?.href || '' };
  }))).then(list => {
    list = list.filter(r => r.img);
    if (!list.length || list.length < Math.min(items.length, box.querySelectorAll('img').length)) return;   // keep the built-in list if a page failed to load
    const [first, ...rest] = list;
    const acts = `<a class="btn" href="${esc(first.href)}">Listen now</a>` + (first.spotify ? `<a class="btn btn-ghost" href="${esc(first.spotify)}" target="_blank" rel="noopener">${spotifyIco} Spotify</a>` : '');
    box.innerHTML = `<article class="lk-latest"><a class="lk-latest-art" href="${esc(first.href)}"><img src="${esc(first.thumb)}" onerror="this.onerror=null;this.src='${esc(first.img)}'" alt="${esc(first.title)} cover" width="640" height="640" decoding="async"></a>`
      + `<div><p class="lk-kicker">Latest release</p><h2 class="h-l">${esc(first.title)}</h2><p class="lk-meta">${esc(first.year)}</p><p class="lk-acts">${acts}</p></div></article>`
      + '<ul class="lk-list lk-releases">' + rest.map(r => `<li><a class="lk-rel" href="${esc(r.href)}"><img src="${esc(r.thumb)}" onerror="this.onerror=null;this.src='${esc(r.img)}'" alt="" width="64" height="64" loading="lazy" decoding="async"><span><strong>${esc(r.title)}</strong><small>${esc(r.year)}</small></span><i aria-hidden="true">→</i></a></li>`).join('') + '</ul>';
  });
}
if (document.body.classList.contains('links-page')) initLinks(document);


// phones: the Links page opens over the homepage; close it to see the full site (once per visit)
(() => {
  const home = /(^\/$|\/index(\.html)?$)/.test(location.pathname);
  if (!home || location.hash || !matchMedia('(max-width: 760px)').matches) return;
  try { if (sessionStorage.getItem('saz-links-closed')) return; } catch (e) {}
  const pop = document.createElement('div');
  pop.className = 'lk-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-label', 'Zane SAZ links');
  pop.innerHTML = '<div class="lk-pop-bar"><button type="button" class="lk-pop-close">See the full site <span aria-hidden="true">×</span></button></div><div class="lk lk-pop-body"><p class="lk-pop-wait">Loading…</p></div>';
  document.body.appendChild(pop); document.body.classList.add('lk-pop-open');
  const close = () => {
    try { sessionStorage.setItem('saz-links-closed', '1'); } catch (e) {}
    pop.classList.add('is-closing'); document.body.classList.remove('lk-pop-open');
    setTimeout(() => pop.remove(), 320); removeEventListener('keydown', onKey);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  pop.querySelector('.lk-pop-close').addEventListener('click', close);
  // following a link on the homepage itself (a museum room, an album section) closes it
  pop.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a) return; if (/^(index\.html)?#/.test(a.getAttribute('href'))) close(); else try { sessionStorage.setItem('saz-links-closed', '1'); } catch (err) {} });
  fetch('links.html').then(r => r.ok ? r.text() : Promise.reject()).then(html => {
    const main = new DOMParser().parseFromString(html, 'text/html').querySelector('main.lk');
    if (!main) return close();
    pop.querySelector('.lk-pop-body').innerHTML = main.innerHTML;
    if (typeof initLinks === 'function') initLinks(pop);
    pop.querySelector('.lk-pop-close').focus({ preventScroll: true });
  }).catch(close);
})();


// one player, a tab for each service (Spotify, Apple Music, SoundCloud, Bandcamp); remembers the one you picked
function sourcePlayer(el, auto) {
  const names = { sp: 'Spotify', ap: 'Apple Music', sc: 'SoundCloud', scx: 'SoundCloud: extended', bc: 'Bandcamp' };
  let srcs = []; try { srcs = JSON.parse(el.dataset.sources); } catch (e) {}
  if (!srcs.length) return;
  const title = el.dataset.title || '';
  el.innerHTML = (srcs.length > 1 ? `<div class="src-tabs" role="tablist" aria-label="Listen on">${srcs.map(s => `<button type="button" role="tab" data-k="${s.k}">${names[s.k] || s.k}</button>`).join('')}</div>` : '') + '<div class="src-frame"></div>';
  const show = (k, play) => {
    const s = srcs.find(x => x.k === k) || srcs[0];
    el.querySelectorAll('.src-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === s.k));
    const src = play && s.k.startsWith('sc') ? s.src.replace('auto_play=false', 'auto_play=true') : s.src;
    el.querySelector('.src-frame').innerHTML = `<iframe class="player player-${s.k}" src="${src}" height="${s.h}" title="${title.replace(/"/g, '&quot;')} on ${names[s.k] || s.k}" loading="lazy" allow="autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture"></iframe>`;
  };
  el.addEventListener('keydown', e => {
    const b = e.target.closest('.src-tabs button'); if (!b || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const all = [...el.querySelectorAll('.src-tabs button')], n = all[(all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    n.focus(); n.click();
  });
  el.addEventListener('click', e => { const b = e.target.closest('.src-tabs button'); if (!b) return; show(b.dataset.k, true); try { localStorage.setItem('saz-source', b.dataset.k === 'scx' ? 'sc' : b.dataset.k); } catch (err) {} });
  let pref = null; try { pref = localStorage.getItem('saz-source'); } catch (e) {}
  show((srcs.find(s => s.k === pref) || srcs[0]).k, auto);
}
document.querySelectorAll('.src-player[data-sources]').forEach(el => sourcePlayer(el, false));
