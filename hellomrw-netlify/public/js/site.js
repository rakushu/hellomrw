const ZONE_NOTES = {
  'Condesa': ['Parks, cafés and tree-lined avenues', 'Parques, cafés y camellones arbolados'],
  'Roma': ['Architecture, galleries and restaurants', 'Arquitectura, galerías y restaurantes'],
  'Roma Norte': ['Architecture, galleries and restaurants', 'Arquitectura, galerías y restaurantes'],
  'Roma Sur': ['Quiet and well connected', 'Tranquila y bien conectada'],
  'Cuauhtémoc': ['Steps from Reforma and the Angel', 'A un paso de Reforma y del Ángel'],
  'Juárez': ['Neighborhood life beside Reforma', 'Vida de barrio junto a Reforma'],
  'Polanco': ['Museums, shopping and Chapultepec', 'Museos, tiendas y Chapultepec'],
  'Escandón': ['Residential, between Condesa and Tacubaya', 'Residencial, entre Condesa y Tacubaya'],
  'San Ángel': ['Old mansions and Pedregal to the south', 'Casonas y Pedregal al sur'],
  'Puerto Escondido': ['Beachfront casitas in Oaxaca', 'Casitas frente al mar, Oaxaca']
};
const BOOK_URL = 'https://www.reservas-mrw.com';

/* HERO: choose what the header shows.
   mode: 'carousel' → the photo carousel.
   mode: 'video'    → a looping, muted background video with no visible controls.
   video: the video's address (an MP4 uploaded to this page, e.g. '/_blob/…').
   If the video can't play (or none is set), the carousel shows instead. */
const HERO = { mode: 'carousel', video: '/media/hero.mp4' };   // set mode: 'video' after adding media/hero.mp4
const WA = 'https://wa.me/525658104377?text=';

(function () {
  const A = window.anime || null;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Language: English by default, Spanish on request ---------- */
  let lang = 'en';
  try { const s = localStorage.getItem('mrw-lang'); if (s === 'es' || s === 'en') lang = s; } catch (e) {}
  const T = (en, es) => lang === 'es' ? es : en;
  const ATTRS = ['alt', 'aria-label', 'placeholder', 'aria-roledescription'];
  const onLang = [];
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-es]').forEach(el => { if (el.dataset.enHtml === undefined) el.dataset.enHtml = el.innerHTML; el.innerHTML = lang === 'es' ? el.dataset.es : el.dataset.enHtml; });
    ATTRS.forEach(a => $$(`[data-es-${a}]`).forEach(el => { const k = 'orig-' + a; if (!el.hasAttribute('data-' + k)) el.setAttribute('data-' + k, el.getAttribute(a) || ''); el.setAttribute(a, lang === 'es' ? el.getAttribute('data-es-' + a) : el.getAttribute('data-' + k)); }));
    $$('.lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    $('#waExtra').href = WA + encodeURIComponent(T('Hi, I’d like to add an extra service to my booking', 'Hola, quiero agregar un servicio extra a mi reservación'));
    onLang.forEach(fn => fn());
  }
  function setLang(l) { if (l === lang) return; lang = l; try { localStorage.setItem('mrw-lang', l); } catch (e) {} applyLang(); }
  document.addEventListener('click', e => { const b = e.target.closest('.lang [data-lang]'); if (b) setLang(b.dataset.lang); });

  /* ---------- Frames ---------- */
  function fitFrames() {
    $$('.frame').forEach(f => {
      const box = f.parentElement; if (!box.offsetWidth) return;
      const cw = box.clientWidth, ch = box.clientHeight;
      const ar = parseFloat(f.dataset.aspect), fx = parseFloat(f.dataset.fx || .5), fy = parseFloat(f.dataset.fy || .5);
      const W = Math.max(cw, ch * ar), H = W / ar;
      const L = Math.min(0, Math.max(cw - W, cw / 2 - fx * W));
      const T = Math.min(0, Math.max(ch - H, ch / 2 - fy * H));
      f.style.cssText = `width:${W}px;height:${H}px;left:${L}px;top:${T}px;--fw:${W}px`;
    });
  }
  fitFrames(); addEventListener('resize', fitFrames);

  /* ---------- Toast + copy ---------- */
  const toast = $('#toast'); let tt;
  function say(msg) { toast.textContent = msg; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1800); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const code = b.dataset.copy;
    (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => say(T('Code ' + code + ' copied', 'Cupón ' + code + ' copiado')), () => say(T('Your code: ', 'Tu cupón: ') + code));
  });

  /* ---------- Hero carousel ---------- */
  const slides = $$('.hero .slide'), dots = $$('.hero .dot'); let cur = 0, timer;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === cur));
    dots.forEach((d, k) => d.setAttribute('aria-current', k === cur ? 'true' : 'false'));
  }
  let videoOn = false;
  function auto() { if (reduce || videoOn) return; clearInterval(timer); timer = setInterval(() => show(cur + 1), 6000); }
  (function setupHeroVideo() {
    const v = $('#heroVideo'), hero = $('.hero');
    if (HERO.mode !== 'video' || !HERO.video) { v.remove(); return; }
    const toCarousel = () => { videoOn = false; hero.classList.remove('is-video'); v.remove(); auto(); };
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
    v.poster = slides[0].querySelector('img').currentSrc || slides[0].querySelector('img').src;
    v.src = HERO.video; v.hidden = false; videoOn = true; hero.classList.add('is-video');
    hero.setAttribute('aria-roledescription', 'video');
    v.addEventListener('contextmenu', e => e.preventDefault());
    v.addEventListener('error', toCarousel);
    v.addEventListener('pause', () => { if (videoOn && !document.hidden) v.play().catch(() => {}); });
    const p = v.play(); if (p) p.catch(toCarousel);   // autoplay blocked (e.g. low-power mode): fall back, never show a play button
  })();
  $('.hero .next').onclick = () => { show(cur + 1); auto(); };
  $('.hero .prev').onclick = () => { show(cur - 1); auto(); };
  dots.forEach((d, k) => d.onclick = () => { show(k); auto(); });
  $('.hero').addEventListener('mouseenter', () => clearInterval(timer));
  $('.hero').addEventListener('mouseleave', auto);

  /* ---------- Locations ---------- */
  // Top three lead; the rest follow in lower rows. Every card opens the listings site.
  const LISTINGS_URL = 'https://book.hellomrw.com/listings';
  const TOP = [
    { name: 'Condesa', c: 'var(--deep)' },
    { name: 'Roma', c: 'var(--sky)' },
    { name: 'Polanco', c: 'var(--periwinkle)' }
  ];
  const REST = ['Cuauhtémoc', 'Juárez', 'Escandón', 'San Ángel', 'Puerto Escondido'].map(name => ({ name }));
  const zoneCard = z => `<a class="zone" href="${LISTINGS_URL}" target="_blank" rel="noopener"${z.c ? ` style="--c:${z.c}"` : ''}><strong>${esc(z.name)}</strong><span>${esc((ZONE_NOTES[z.name] || ['', ''])[lang === 'es' ? 1 : 0])}</span></a>`;
  function drawZones() { $('#zonesTop').innerHTML = TOP.map(zoneCard).join(''); $('#zones').innerHTML = REST.map(zoneCard).join(''); }
  drawZones(); onLang.push(drawZones);

  /* ---------- Journal: latest Instagram posts ----------
     Fill INSTAGRAM_POSTS with the 6 most recent posts ({ image, url, caption }), newest first,
     or have a feed service write them here. Until then the grid shows site photos linking to the profile. */
  const INSTAGRAM_POSTS = [];
  const IG_PROFILE = 'https://www.instagram.com/_misterw_/';
  function drawIG() {
    const posts = INSTAGRAM_POSTS.length ? INSTAGRAM_POSTS.slice(0, 6)
      : $$('#gal img').slice(0, 6).map(im => ({ image: im.currentSrc || im.src, url: IG_PROFILE, caption: im.alt }));
    $('#igGrid').innerHTML = posts.map(p => `<a href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="${esc(p.caption || 'Instagram')}" loading="lazy">${p.caption ? `<span class="cap">${esc(p.caption)}</span>` : ''}</a>`).join('');
  }
  drawIG(); onLang.push(drawIG);
  // Live feed from the Cloudflare Pages Function (functions/api/instagram.js). Falls back silently.
  fetch('/api/instagram').then(r => r.ok ? r.json() : null).then(d => {
    if (d && Array.isArray(d.posts) && d.posts.length) { INSTAGRAM_POSTS.splice(0, INSTAGRAM_POSTS.length, ...d.posts.slice(0, 6)); drawIG(); }
  }).catch(() => {});

  /* Gallery lightbox */
  const lb = $('#lightbox');
  $('#gal').addEventListener('click', e => { const im = e.target.closest('button')?.querySelector('img'); if (!im) return; lb.querySelector('img').src = im.currentSrc || im.src; lb.querySelector('img').alt = im.alt; lb.classList.add('open'); if (A && !reduce) A.animate(lb.querySelector('img'), { scale: [.94, 1], opacity: [0, 1], duration: 380, ease: 'outCubic' }); });
  lb.addEventListener('click', () => lb.classList.remove('open'));

  /* ---------- Sheets (the nav's in-page windows) ---------- */
  const sheet = $('#sheet'), views = $$('.view', sheet), title = $('#sheetTitle');
  const menu = $('#menuList'), menuBtn = $('#menuBtn');
  const NAMES = views.map(v => v.dataset.view).concat(['vacantes']);
  let openName = null, lastFocus = null;

  function setCurrent(name) { $$('.nav a[data-sheet]').forEach(a => a.toggleAttribute('aria-current', a.dataset.sheet === name) || a.removeAttribute('aria-current')); $$('.nav a[data-sheet]').forEach(a => { if (a.dataset.sheet === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

  function openSheet(name, fromHash) {
    let target = name === 'vacantes' ? 'unete' : name;
    const v = views.find(x => x.dataset.view === target); if (!v) return;
    menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false');
    const wasOpen = !!openName;
    if (!wasOpen) lastFocus = document.activeElement;
    views.forEach(x => x.classList.toggle('on', x === v));
    drawTitle(v);
    openName = target; setCurrent(target);
    sheet.classList.add('open'); sheet.scrollTop = 0; document.body.style.overflow = 'hidden';
    if (!fromHash && location.hash !== '#' + name) history.pushState(null, '', '#' + name);
    if (A && !reduce) {
      if (!wasOpen) A.animate(sheet, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], duration: 650, ease: 'inOutQuart' });
      A.animate(v.children, { opacity: [0, 1], translateY: [16, 0], duration: 600, delay: A.stagger(60, { start: wasOpen ? 0 : 250 }), ease: 'outCubic' });
    }
    if (name === 'vacantes') setTimeout(() => $('#vacantes').scrollIntoView({ block: 'center' }), 50);
    setTimeout(() => $('#sheetClose').focus({ preventScroll: true }), 30);
  }
  function closeSheet(fromHash) {
    if (!openName) return;
    const done = () => { sheet.classList.remove('open'); sheet.style.clipPath = ''; document.body.style.overflow = ''; };
    openName = null; setCurrent(null);
    if (!fromHash) history.pushState(null, '', location.pathname + location.search);
    if (A && !reduce) A.animate(sheet, { clipPath: ['inset(0 0 0% 0)', 'inset(0 0 100% 0)'], duration: 450, ease: 'inQuart', onComplete: done }); else done();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function drawTitle(v) {
    const ti = lang === 'es' && v.dataset.titleEs ? v.dataset.titleEs : v.dataset.title;
    const su = lang === 'es' && v.dataset.subEs ? v.dataset.subEs : (v.dataset.sub || '');
    title.innerHTML = esc(ti) + (su ? `<span class="en">${esc(su)}</span>` : '');
  }
  onLang.push(() => { const v = views.find(x => x.dataset.view === openName); if (v) drawTitle(v); });
  window.openSheet = openSheet;

  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-sheet]');
    if (a) { e.preventDefault(); openSheet(a.dataset.sheet); return; }
    if (e.target.closest('[data-home]')) { e.preventDefault(); closeSheet(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
  });
  $('#sheetClose').onclick = () => closeSheet();
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (lb.classList.contains('open')) lb.classList.remove('open'); else closeSheet(); } });
  menuBtn.onclick = () => { const o = menu.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); };
  function fromHash() { const h = location.hash.slice(1); if (NAMES.includes(h)) openSheet(h, true); else closeSheet(true); }
  addEventListener('hashchange', fromHash); addEventListener('popstate', fromHash);

  applyLang();

  /* ---------- Intro ---------- */
  const root = document.documentElement;
  $$('[data-replay]').forEach(b => b.addEventListener('click', () => { try { sessionStorage.removeItem('mrw-intro-seen'); } catch (e) {} location.hash = 'replay'; location.reload(); }));

  function afterIntro() {
    if (location.hash === '#replay') history.replaceState(null, '', location.pathname + location.search);
    auto();
    const h = location.hash.slice(1); if (NAMES.includes(h)) openSheet(h, true);
  }

  if (!root.classList.contains('intro')) { afterIntro(); return; }

  const stage = $('#intro'), logo = $('#introLogo'), heroLogo = $('#heroLogo');
  let finished = false;
  document.body.style.overflow = 'hidden';
  function finish() {
    if (finished) return; finished = true;
    try { sessionStorage.setItem('mrw-intro-seen', '1'); } catch (e) {}
    root.classList.remove('intro'); root.classList.add('no-intro');
    document.body.style.overflow = ''; stage.remove(); afterIntro();
  }
  if (!A) { finish(); return; }

  const pen = A.svg.createDrawable('#penPath');
  const tl = A.createTimeline({ autoplay: false });
  tl.add(pen, { draw: ['0 0', '0 1'], duration: 2600, ease: 'inOutSine' })
    .add('#introLogo .glyph', { opacity: [0, 1], translateY: [14, 0], filter: ['blur(6px)', 'blur(0px)'], duration: 800, delay: A.stagger(90), ease: 'outCubic' }, '-=700')
    .call(() => {
      fitFrames();
      const from = logo.getBoundingClientRect(), to = heroLogo.getBoundingClientRect();
      A.animate('#skip', { opacity: 0, duration: 250 });
      A.animate(logo, { translateX: to.left - from.left, translateY: to.top - from.top, scale: to.width / from.width, duration: 1150, ease: 'inOutExpo',
        onComplete: () => { heroLogo.style.visibility = 'visible'; finish(); } });
      A.animate(stage, { backgroundColor: ['rgba(240,240,240,1)', 'rgba(240,240,240,0)'], duration: 900, delay: 200, ease: 'outQuad' });
    }, '+=450');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => tl.play());
  $('#skip').addEventListener('click', () => { tl.pause(); heroLogo.style.visibility = 'visible'; finish(); });
})();
