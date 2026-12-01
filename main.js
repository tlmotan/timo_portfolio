(() => {
  const root = document.getElementById('carousel'), slides = [...root.querySelectorAll('.slide')], dots = document.getElementById('dots');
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
  const dlg = document.getElementById('cs');
  function openCase(s){
    const q = sel => s.querySelector(sel);
    document.getElementById('cs-shot').innerHTML = q('.shot').innerHTML;
    document.getElementById('cs-title').textContent = q('h3').textContent;
    document.getElementById('cs-one').innerHTML = q('.one').innerHTML;
    document.getElementById('cs-stack').innerHTML = q('.stack').innerHTML;
    const body = document.getElementById('cs-body'); body.replaceChildren(q('template.detail').content.cloneNode(true));
    dlg.querySelectorAll('#cs-shot img, .cs-gallery img').forEach(im => { im.tabIndex = 0; im.setAttribute('role', 'button'); im.setAttribute('aria-label', 'Enlarge photo: ' + im.alt); });
    dlg.showModal();
  }
  // Photo zoom: a second dialog stacked on top of the case study
  const zoom = document.getElementById('zoom'), zoomImg = document.getElementById('zoom-img');
  const zoomable = e => e.target.closest('#cs-shot img, .cs-gallery img');
  function openZoom(im){ zoomImg.src = im.currentSrc || im.src; zoomImg.alt = im.alt; zoom.showModal(); }
  dlg.addEventListener('click', e => { const im = zoomable(e); if (im) openZoom(im); });
  dlg.addEventListener('keydown', e => { const im = zoomable(e); if (im && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openZoom(im); } });
  zoom.addEventListener('click', () => zoom.close());   // click anywhere (photo or backdrop) to zoom back out
  document.getElementById('cs-close').onclick = () => dlg.close();
  dlg.addEventListener('close', () => document.getElementById('cs-body').replaceChildren());   // stops any playing video
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  slides.forEach(s => s.addEventListener('click', () => { if (swiped) { swiped = false; return; } if (s.dataset.pos === '-1') go(cur - 1); else if (s.dataset.pos === '1') go(cur + 1); else if (s.dataset.pos === '0') openCase(s); }));
  root.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = slides.find(s => s.dataset.pos === '0'); if (a) openCase(a); } });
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
