// Locus diagram: a dot walks one ride request along the arrows listed in data-flow ("id" forward, "id:r" back),
// lighting each box it reaches. Runs only while the diagram is on screen; shows the whole path at once for reduced motion.
window.locusFlow = svg => {
  if (svg.dataset.flowing) return; svg.dataset.flowing = '1';
  const steps = svg.dataset.flow.split(' ').map(t => { const [id, r] = t.split(':'); const p = svg.getElementById(id); return { p, from: r ? p.dataset.b : p.dataset.a, to: r ? p.dataset.a : p.dataset.b, id }; });
  const dot = svg.querySelector('.ld-dot'), halo = svg.querySelector('.ld-halo'), speed = +svg.dataset.speed || 300;
  const box = id => svg.querySelector(`[data-box="${id}"]`);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    svg.classList.add('static');
    
    return;
  }
  let i = 0, dist = 0, wait = 0, last = 0, raf = 0, len = 0;
  const reset = () => { svg.querySelectorAll('.on, .cur, .lit, .shown').forEach(e => e.classList.remove('on', 'cur', 'lit', 'shown')); };
  const place = pt => { for (const c of [dot, halo]) { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); } };
  const cur = id => { svg.querySelectorAll('.cur').forEach(e => e.classList.remove('cur')); const b = box(id); b.classList.add('on', 'cur'); };
  function start(){
    const s = steps[i]; len = s.p.getTotalLength(); dist = 0;
    if (i === 0) reset();
    cur(s.from); svg.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); s.p.classList.add('lit');
    svg.querySelectorAll(`[data-step="${s.id}"]`).forEach(e => e.classList.add('shown'));
  }
  function tick(now){
    if (!svg.isConnected) { io.disconnect(); return; }
    const dt = Math.min(now - (last || now), 50) / 1000; last = now;
    if (wait > 0) { wait -= dt; if (wait <= 0) { i = (i + 1) % steps.length; start(); } }
    else {
      const s = steps[i]; dist = Math.min(len, dist + speed * dt);
      const r = s.from !== s.p.dataset.a;   // walking the arrow backwards
      place(s.p.getPointAtLength(r ? len - dist : dist));
      if (dist >= len) { cur(s.to); wait = i === steps.length - 1 ? 1.4 : 0.28; }
    }
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf); last = 0;
    if (!svg.isConnected) io.disconnect(); else if (e.isIntersecting) raf = requestAnimationFrame(tick);
  });
  start(); io.observe(svg);
};
document.querySelectorAll('svg.ld').forEach(window.locusFlow);
(() => {
  const root = document.getElementById('carousel'); if (!root) return;
  const slides = [...root.querySelectorAll('.slide')], dots = document.getElementById('dots');
  const n = slides.length; let cur = 0;
  slides.forEach((_, i) => { const b = document.createElement('button'); b.id = 'dot-' + i; b.setAttribute('aria-label', 'Show project ' + (i+1)); b.onclick = () => go(i); dots.appendChild(b); });
  function go(i){
    cur = (i + n) % n;
    slides.forEach((s, j) => {
      let d = j - cur; if (d > n/2) d -= n; if (d < -n/2) d += n;   // wrap around
      s.dataset.pos = Math.abs(d) <= 1 ? String(d) : 'far';
      s.setAttribute('aria-hidden', d !== 0);
      s.querySelectorAll('a').forEach(a => a.tabIndex = d === 0 ? 0 : -1);
    });
    [...dots.children].forEach((b, j) => b.setAttribute('aria-current', j === cur));
  }
  document.getElementById('prev').onclick = () => go(cur - 1);
  document.getElementById('next').onclick = () => go(cur + 1);
  let swiped = false;
  const open = s => { location.href = s.dataset.href; };
  slides.forEach(s => s.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (swiped) { swiped = false; e.preventDefault(); return; }
    if (s.dataset.pos !== '0') { e.preventDefault(); go(cur + (s.dataset.pos === '-1' ? -1 : 1)); return; }
    if (!link && !e.metaKey && !e.ctrlKey) open(s);   // the whole active card is clickable; the "View case study" link keeps cmd/ctrl-click for a new tab
  }));
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === root) { const a = slides.find(s => s.dataset.pos === '0'); if (a) open(a); } });
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });
  let x0 = null;
  root.addEventListener('pointerdown', e => { x0 = e.clientX; });
  root.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { swiped = true; setTimeout(() => swiped = false, 50); go(cur + (dx < 0 ? 1 : -1)); } });
  go(0);
})();
(() => {
  const btns = [...document.querySelectorAll('.filters button')], items = [...document.querySelectorAll('#log li')];
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', x === b));
    items.forEach(li => { li.hidden = b.dataset.k !== 'all' && li.dataset.k !== b.dataset.k; });
  }));
})();
(() => {   // Journal sort: one button flips between newest first and oldest first, by each entry's <time datetime>
  const btn = document.getElementById('log-sort'), log = document.getElementById('log');
  if (!btn || !log) return;
  const date = li => { const t = li.querySelector('time[datetime]'); return t ? t.getAttribute('datetime') : ''; };
  function sort(asc){
    const items = [...log.querySelectorAll(':scope > li')];
    items.sort((a, b) => asc ? date(a).localeCompare(date(b)) : date(b).localeCompare(date(a)));
    log.append(...items);
    btn.dataset.order = asc ? 'asc' : 'desc';
    btn.querySelector('span').textContent = asc ? 'Oldest first' : 'Newest first';
    btn.setAttribute('aria-label', asc ? 'Sort order: oldest first. Switch to newest first.' : 'Sort order: newest first. Switch to oldest first.');
  }
  btn.addEventListener('click', () => sort(btn.dataset.order !== 'asc'));
  sort(false);
})();
(() => {   // Journal: an entry with a <template class="detail"> opens in a dialog; its id doubles as a shareable #link
  const dlg = document.getElementById('je'), $ = id => document.getElementById(id);
  if (!dlg) return;
  const entries = [...document.querySelectorAll('#log li')].filter(li => li.querySelector('template.detail'));
  entries.forEach(li => {   // read time at ~200 words a minute
    const words = li.querySelector('template.detail').content.textContent.trim().split(/\s+/).length;
    const r = li.querySelector('.read'); if (r) r.textContent = Math.max(1, Math.round(words / 200)) + ' min read';
  });
  function open(li){
    $('je-kind').textContent = li.querySelector('.kind').textContent;
    $('je-date').textContent = li.querySelector('.meta').textContent;
    $('je-title').textContent = li.querySelector('a').textContent;
    $('je-one').textContent = li.querySelector('.one').textContent;
    $('je-body').replaceChildren(li.querySelector('template.detail').content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
    if (li.id) history.replaceState(null, '', '#' + li.id);
  }
  entries.forEach(li => li.addEventListener('click', e => { e.preventDefault(); open(li); }));
  $('je-close').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
  const linked = entries.find(li => li.id && '#' + li.id === location.hash);
  if (linked) open(linked);
})();
(() => {
  const btn = document.getElementById('lede-toggle'), more = document.getElementById('lede-more');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const open = more.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    document.getElementById('lede-label').textContent = open ? 'Show less' : 'Show more';
  });
})();
 (() => {
  document.querySelectorAll('.xp > li').forEach(li => {
    const btn = li.querySelector('.xp-toggle');
    li.addEventListener('click', e => {
      if (e.target.closest('a, .clip')) return;
      const open = li.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      if (!open) li.querySelectorAll('.clip video').forEach(v => v.load());   // stop any preview and show its poster again
    });
  });
})();
(() => {
  const btn = document.getElementById('theme-toggle'), html = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => html.dataset.theme ? html.dataset.theme === 'dark' : mq.matches;
  const label = () => btn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    html.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    label();
  });
  mq.addEventListener('change', label);
  label();
})();
(() => {   // Video previews: a short muted clip that plays on hover (mouse) or on tap, tap again to stop (touch)
  const canHover = matchMedia('(hover: hover)');
  document.querySelectorAll('.clip').forEach(clip => {
    const video = clip.querySelector('video'), link = clip.querySelector('a');
    const play = () => { video.play().catch(() => {}); };
    const stop = () => { video.load(); };   // load() rewinds and brings the poster back
    clip.addEventListener('mouseenter', () => { if (canHover.matches) play(); });
    clip.addEventListener('mouseleave', () => { if (canHover.matches) stop(); });
    clip.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      if (canHover.matches) link.click();   // with a mouse the preview is already playing, so a click opens the full video
      else if (video.paused) play(); else stop();
    });
  });
})();
