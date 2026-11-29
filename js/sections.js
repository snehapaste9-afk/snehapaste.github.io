/* Everything below the hero. js/hero.js (the approved landing-page interaction) is untouched.
   Content comes from js/content.js (text) and assets/work/media.js (file info). */
(() => {
  'use strict';
  const S = window.SITE, M = window.MEDIA || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ar = id => (M[id].w / M[id].h).toFixed(4);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const tagOf = it => it.tag || (M[it.id].type === 'video' ? 'Animation' : 'Image');

  const V = S.brands.filter(b => !b.hidden);   // brands that get a tab (hidden ones only feed the showcase)
  // a missing file should never break the page
  S.brands.forEach(b => { b.items = b.items.filter(i => M[i.id] || console.warn('content.js: no media for', i.id)); });

  /* ---------- shared: video previews play only while on screen ---------- */
  const vio = !reduce && 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; const p = v.play(); p && p.then(() => v.classList.add('on')).catch(() => {}); }
    else v.pause();
  }), { rootMargin: '120px' }) : null;
  const watch = root => vio && $$('video[data-src]', root).forEach(v => vio.observe(v));
  const media = id => { const m = M[id];
    return m.type === 'video'
      ? `<img src="${m.poster}" alt="" loading="lazy" decoding="async"><video data-src="${m.preview}" muted loop playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>`
      : `<img src="${m.src}" alt="" loading="lazy" decoding="async">`; };

  /* ---------- scroll reveals ---------- */
  const rvio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rvio.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' }) : null;
  const reveal = () => $$('.rv:not(.in)').forEach(el => rvio ? rvio.observe(el) : el.classList.add('in'));

  /* ---------- lightbox ---------- */
  const lb = { el: $('#lb'), stage: $('#lbStage'), b: 0, i: 0, from: null };
  const lbShow = () => {
    const br = S.brands[lb.b], it = br.items[lb.i], m = M[it.id];
    lb.stage.innerHTML = '';
    let node;
    if (m.type === 'video') {
      node = document.createElement('video');
      Object.assign(node, { src: m.src, poster: m.poster, controls: true, autoplay: true, playsInline: true });
      node.setAttribute('playsinline', ''); node.play().catch(() => {});
    } else { node = new Image(); node.src = m.src; node.alt = it.title; }
    node.style.aspectRatio = m.w + ' / ' + m.h;
    lb.stage.append(node);
    $('#lbT').textContent = it.title;
    $('#lbB').textContent = [br.name, tagOf(it), m.dur ? mmss(m.dur) : ''].filter(Boolean).join(' · ');
    $('#lbD').textContent = it.desc || '';
    $('#lbPrev').disabled = lb.i === 0; $('#lbNext').disabled = lb.i === br.items.length - 1;
  };
  const lbOpen = (b, i, from) => {
    lb.b = b; lb.i = i; lb.from = from || document.activeElement; lbShow();
    lb.el.classList.add('open'); lb.el.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    $('#lbClose').focus({ preventScroll: true });
  };
  const lbClose = () => {
    lb.stage.innerHTML = ''; lb.el.classList.remove('open'); lb.el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lock'); lb.from && lb.from.focus && lb.from.focus({ preventScroll: true });
  };
  const lbStep = d => { const n = lb.i + d; if (n >= 0 && n < S.brands[lb.b].items.length) { lb.i = n; lbShow(); } };
  $('#lbClose').addEventListener('click', lbClose);
  $('#lbPrev').addEventListener('click', () => lbStep(-1));
  $('#lbNext').addEventListener('click', () => lbStep(1));
  lb.el.addEventListener('click', e => { if (e.target === lb.el || e.target === lb.stage) lbClose(); });
  document.addEventListener('keydown', e => {
    if (!lb.el.classList.contains('open')) return;
    if (e.key === 'Escape') lbClose();
    else if (e.key === 'ArrowLeft') lbStep(-1);
    else if (e.key === 'ArrowRight') lbStep(1);
    else if (e.key === 'Tab') {   // keep focus inside the dialog
      const f = $$('button:not(:disabled),video[controls]', lb.el), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let sx = 0;
  lb.stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lb.stage.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 70) lbStep(d < 0 ? 1 : -1); }, { passive: true });

  /* ---------- 1. showcase: 3 rows, right → left; each row = two identical halves so the loop never jumps ---------- */
  (() => {
    const at = {}; S.brands.forEach((b, bi) => b.items.forEach((it, ii) => { at[it.id] = { it, bi, ii }; }));
    const dur = [90, 74, 98];
    $('#mqRows').innerHTML = S.marquee.map((ids, ri) => {
      const tiles = copy => ids.filter(id => at[id]).map(id => { const x = at[id], b = S.brands[x.bi], t = x.it;
        return `<button class="tile" type="button" style="--ar:${ar(t.id)}" data-b="${x.bi}" data-i="${x.ii}" ${copy ? 'tabindex="-1" aria-hidden="true"' : `aria-label="Open ${esc(t.title)}, ${esc(b.name)}"`}>${media(t.id)}<span class="tile__cap"><b>${esc(t.title)}</b>${esc(b.short)}</span></button>`; }).join('');
      return `<div class="mq__row" style="--dur:${dur[ri % 3]}s;--off:-${ri * 27}s">${tiles(false)}${tiles(true)}</div>`;
    }).join('');
    watch($('#mqRows'));
    $('#mqRows').addEventListener('click', e => { const t = e.target.closest('.tile'); t && lbOpen(+t.dataset.b, +t.dataset.i, t); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => $('#showcase').classList.toggle('idle', !en.isIntersecting)).observe($('#showcase'));
  })();

  /* ---------- 2. about: words light up as you scroll (keeps the italic highlights) ---------- */
  (() => {
    if (reduce) return;
    const ps = $$('.ab__lede, .ab__body');
    const wrap = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) f.append(t); else { const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = t; f.append(sp); } });
        c.replaceWith(f); }
      else if (c.nodeType === 1) wrap(c); });
    ps.forEach(p => { wrap(p); p._w = $$('.w', p); });
    let tick = false;
    const run = () => { tick = false; const vh = innerHeight;
      ps.forEach(p => { const r = p.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh) return;
        const prog = Math.min(1, Math.max(0, (vh * .88 - r.top) / (vh * .42 + r.height * .6))), n = p._w.length;
        p._w.forEach((w, i) => { w.style.opacity = (.16 + .84 * Math.min(1, Math.max(0, prog * (n + 4) - i))).toFixed(2); }); }); };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run();
  })();

  /* ---------- 3. experience ---------- */
  (() => {
    $('#xpList').innerHTML = S.experience.map((x, i) => `
      <a class="xp__row rv" href="#work" data-brand="${x.brand}" data-peek="${x.peek || ''}" style="--d:${i * .07}s" aria-label="${esc(x.company)}: view work">
        <span class="xp__n">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="xp__co xp__c">${esc(x.company)}<span class="xp__role">${esc(x.role)}</span></h3>
        <span class="xp__when">${esc(x.when)}</span>
        <p class="xp__d">${esc(x.desc)}</p>
        <span class="xp__go" aria-hidden="true">↗</span>
      </a>`).join('');
    if (!fine) return;
    const peek = $('#xpPeek'), img = $('img', peek); let tx = 0, ty = 0, px = 0, py = 0, raf = 0;
    const loop = () => { px += (tx - px) * .16; py += (ty - py) * .16; peek.style.transform = `translate3d(${px + 28}px,${py - 70}px,0) rotate(${(tx - px) * .04}deg)`;
      raf = peek.classList.contains('on') || Math.abs(tx - px) > .5 ? requestAnimationFrame(loop) : 0; };
    $$('.xp__row').forEach(r => {
      r.addEventListener('pointerenter', e => { const m = M[r.dataset.peek]; if (!m) return; img.src = m.poster || m.src; px = tx = e.clientX; py = ty = e.clientY; peek.classList.add('on'); raf || (raf = requestAnimationFrame(loop)); });
      r.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
      r.addEventListener('pointerleave', () => peek.classList.remove('on'));
    });
  })();

  /* ---------- 4. work: one tab per brand ---------- */
  const tabs = $('#wkTabs'), panel = $('#wkPanel'); let cur = -1, swap = 0;
  const panelHTML = b => `
    <div class="wk__head"><h3 class="wk__name">${esc(b.name)}</h3>
      <div class="wk__info"><p class="wk__meta">${esc(b.role)}${b.period ? ' · ' + esc(b.period) : ''}</p>${b.desc ? `<p>${esc(b.desc)}</p>` : ''}
      ${b.docs ? `<div class="wk__links">${b.docs.map(d => `<a href="${esc(d[1])}" target="_blank" rel="noopener">${esc(d[0])} ↗</a>`).join('')}</div>` : ''}</div></div>
    <div class="wk__grid">${b.items.map((t, n) => `
      <figure class="card${t.feature ? ' card--feat' : ''}" style="--ar:${ar(t.id)};--i:${n}" data-i="${n}">
        <button class="card__m" type="button" aria-label="Open ${esc(t.title)}">${media(t.id)}${M[t.id].dur ? `<span class="card__badge">▶ ${mmss(M[t.id].dur)}</span>` : ''}</button>
        <figcaption><b>${esc(t.title)}</b><span>${esc(tagOf(t))}</span></figcaption>
      </figure>`).join('')}</div>`;
  function select(i, animate = true) {
    if (i === cur) return; cur = i;
    $$('.wk__tab', tabs).forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    const draw = () => { panel.innerHTML = panelHTML(S.brands[i]); panel.setAttribute('aria-labelledby', 'tab-' + S.brands[i].id); watch(panel); panel.classList.remove('out'); };
    clearTimeout(swap);
    if (animate && !reduce) { panel.classList.add('out'); swap = setTimeout(draw, 240); } else draw();
  }
  tabs.innerHTML = V.map((b, i) => `<button class="wk__tab" role="tab" id="tab-${b.id}" aria-controls="wkPanel" data-i="${i}">${esc(b.short)}<i>${String(b.items.length).padStart(2, '0')}</i></button>`).join('');
  tabs.addEventListener('click', e => { const t = e.target.closest('.wk__tab'); t && select(+t.dataset.i); });
  tabs.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
    const n = (cur + k + V.length) % V.length; select(n); $$('.wk__tab', tabs)[n].focus(); e.preventDefault();
  });
  panel.addEventListener('click', e => { const c = e.target.closest('.card'); c && lbOpen(cur, +c.dataset.i, $('.card__m', c)); });
  select(0, false);                                                   // first brand is the default
  document.addEventListener('click', e => {                           // experience rows + about pins jump to a brand's tab
    const a = e.target.closest('a[data-brand]'); if (!a) return;
    const i = S.brands.findIndex(b => b.id === a.dataset.brand); if (i < 0) return;
    e.preventDefault(); select(i); $('#work').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- 5. feedback: a chat thread; each message "types" before it appears ---------- */
  (() => {
    const root = $('#fbRoot'), list = S.feedback;
    if (!list.length) { root.innerHTML = ''; return; }
    root.innerHTML = list.map((f, i) => `
      <div class="msg ${i % 2 ? 'msg--r' : ''} c${i % 3}">
        <span class="msg__av" aria-hidden="true">${esc(f.initials || f.name[0])}</span>
        <div class="msg__col"><span class="msg__who">${esc(f.name)}</span>
          <div class="msg__b"><span class="msg__dots" aria-hidden="true"><i></i><i></i><i></i></span><blockquote>${esc(f.quote)}</blockquote></div>
          ${f.open ? `<button class="fb__link" type="button" data-i="${i}">See the project ↗</button>` : ''}</div>
      </div>`).join('');
    const msgs = $$('.msg', root);
    const play = () => msgs.forEach((m, i) => { setTimeout(() => m.classList.add('typing'), i * 1900); setTimeout(() => { m.classList.remove('typing'); m.classList.add('shown'); }, i * 1900 + 1200); });
    if (reduce || !('IntersectionObserver' in window)) msgs.forEach(m => m.classList.add('shown'));
    else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { play(); o.disconnect(); } }, { threshold: .2 }).observe(root);
    root.addEventListener('click', e => {
      const o = e.target.closest('.fb__link'); if (!o) return; const f = list[+o.dataset.i];
      const b = S.brands.findIndex(x => x.id === f.open[0]); b > -1 && lbOpen(b, S.brands[b].items.findIndex(t => t.id === f.open[1]), o);
    });
  })();

  /* ---------- 6. contact ---------- */
  $$('[data-mail]').forEach(a => { a.href = 'mailto:' + S.email; if (a.dataset.mail === 'text') a.textContent = S.email; });
  $$('[data-link]').forEach(a => { a.href = S.links[a.dataset.link]; });
  { const half = '<span>Let’s make it happen</span><span>✺</span>'.repeat(8);   // two identical halves → seamless loop
    $('#tick').innerHTML = `<div aria-hidden="true">${half}${half}</div>`; }
  if (fine) $$('[data-magnet]').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* ---------- navigation: appears after the hero, highlights the current section ---------- */
  (() => {
    const nav = $('#nav'), hero = $('#top'), menu = $('#menu'), btn = $('#navBtn');
    const onScroll = () => nav.classList.toggle('show', scrollY > hero.offsetHeight * .6);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const setOn = id => $$('[data-nav]').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setOn(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
      $$('header[id],section[id]').forEach(s => io.observe(s));
    }
    const toggle = open => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; document.body.classList.toggle('lock', open); };
    btn.addEventListener('click', () => toggle(!menu.classList.contains('open')));
    menu.addEventListener('click', e => e.target.closest('a') && toggle(false));
    addEventListener('resize', () => innerWidth > 760 && menu.classList.contains('open') && toggle(false));
    document.addEventListener('keydown', e => e.key === 'Escape' && menu.classList.contains('open') && toggle(false));
  })();

  reveal();
})();
