/* Hero interaction
   - Opens on the SIDE view (first pose). Nothing moves until the pointer does.
   - Pointer moving LEFT  -> she turns to the front and smiles.
   - Pointer moving RIGHT -> the animation plays backwards to the side view.
   - Touch screens (no hover): she turns once automatically; tap the hero to turn back / forward.
   Tweak the feel in CONFIG. */
(() => {
  const CONFIG = {
    startX: 0.88,   // pointer x (fraction of screen width) where she is still in side view …
    endX:   0.22,   // … and where the turn is complete. Move these closer together for a snappier turn.
    smooth: 0.14,   // how quickly the pose catches up with the pointer (0–1, lower = lazier)
    autoDelay: 700, // touch only: ms before the automatic turn
    // gentle floating of the whole figure
    followX: 14, followY: 10, tilt: 0.6, idle: 6, stiffness: 0.035, damping: 0.86
  };

  const hero = document.getElementById('top');
  const float = document.getElementById('heroFloat');
  const canvas = document.getElementById('heroCanvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

  (async () => {
    const meta = window.HERO_FRAMES;
    if (!meta) { console.warn('hero: assets/hero/frames.js missing'); return; }
    const dir = 'assets/hero/', N = meta.timeline.length;
    canvas.width = meta.w; canvas.height = meta.h;

    const first = await load(dir + meta.files[0]);
    const imgs = [first]; let shown = -1;
    const draw = (idx) => {
      const f = meta.timeline[idx]; if (f === shown || !imgs[f]) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(imgs[f], 0, 0); shown = f;
    };
    if (!first) return;                      // keep the plain <img> fallback if the first pose failed to load
    draw(0);
    canvas.style.visibility = 'visible'; document.getElementById('heroFallback').style.visibility = 'hidden';
    Promise.all(meta.files.slice(1).map(f => load(dir + f))).then(rest => imgs.push(...rest));

    let target = 0, p = 0, last = performance.now();
    let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, active = false, running = false, visible = true;

    if (!touch) {
      addEventListener('pointermove', e => {
        active = true;
        target = Math.min(1, Math.max(0, (CONFIG.startX - e.clientX / innerWidth) / (CONFIG.startX - CONFIG.endX)));
        tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2;
        start();
      }, { passive: true });
      document.documentElement.addEventListener('pointerleave', () => { active = false; });
    } else {
      hero.addEventListener('click', () => { target = target > 0.5 ? 0 : 1; start(); });
      if (!reduce) setTimeout(() => { target = 1; start(); }, CONFIG.autoDelay);
    }

    function tick(t) {
      if (!running) return;
      const dt = Math.min(50, t - last); last = t;
      // pose: pointer = eased follow, touch = real-time playback (24fps)
      if (touch) { const step = dt / 1000 * meta.fps / (N - 1); p += Math.max(-step, Math.min(step, target - p)); }
      else p += (target - p) * (1 - Math.pow(1 - CONFIG.smooth, dt / 16.7));
      draw(Math.round(p * (N - 1)));
      // float
      if (!reduce) {
        const gx = active ? tx * CONFIG.followX : 0, gy = active ? ty * CONFIG.followY : 0;
        vx = (vx + (gx - x) * CONFIG.stiffness) * CONFIG.damping; vy = (vy + (gy - y) * CONFIG.stiffness) * CONFIG.damping;
        x += vx; y += vy;
        const ix = Math.sin(t / 1700) * CONFIG.idle, iy = Math.cos(t / 1300) * CONFIG.idle * 0.8;
        float.style.transform = `translate3d(${(x + ix).toFixed(2)}px,${(y + iy).toFixed(2)}px,0) rotate(${(x / CONFIG.followX * CONFIG.tilt).toFixed(3)}deg)`;
      } else if (Math.abs(target - p) < 0.001) { running = false; return; }
      requestAnimationFrame(tick);
    }
    function start() { if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : (running = false); }).observe(hero);
    document.addEventListener('visibilitychange', () => document.hidden ? (running = false) : start());
    if (!reduce) start();   // float runs from the start; the pose only changes when the pointer moves
  })();
})();
