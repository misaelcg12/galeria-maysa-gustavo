(() => {
'use strict';
const P = window.PHOTOS;               // [driveId, minutosDoDia]
const COVER = 1079;                        // índice da foto de capa (ajustado abaixo)
const $ = s => document.querySelector(s);
const grid = $('#grid'), loader = $('#loader'), sentinel = $('#sentinel');
const FKEY = 'galeria-maysa-gustavo-favs';
const url = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const alt = (id, w) => `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;

/* ---------- momentos do casamento ---------- */
const RANGES = {            // limites por índice da foto (0 = primeira)
  making: [0, 191], cerimonia: [192, 808], sociais: [809, 1044],
  recepcao: [1045, 1484], festa: [1485, 99999],
};
// fotos de decoração (sem pessoas): salões, mesas, doces, buffet, flores
const DECOR = new Set([814, 830, 831, 832, 833, 838, 841, 844, 847, 857, 858, 877, 878, 887, 894, 896, 897, 899,
  915, 924, 925, 932, 936, 946, 947, 949, 962, 970, 1181, 1182, 1183]);
const addR = (a, b, skip = []) => { for (let i = a; i <= b; i++) if (!skip.includes(i)) DECOR.add(i); };
addR(976, 1036, [1004, 1006, 1008, 1010, 1013]); addR(1550, 1557); addR(1561, 1564);
const inR = (k, i) => i >= RANGES[k][0] && i <= RANGES[k][1] && !DECOR.has(i);
const FILTERS = [
  { k: 'all', label: 'Todas', test: () => true },
  { k: 'making', label: 'Making of', test: i => inR('making', i) },
  { k: 'cerimonia', label: 'Cerimônia', test: i => inR('cerimonia', i) },
  { k: 'sociais', label: 'Fotos sociais', test: i => inR('sociais', i) },
  { k: 'recepcao', label: 'Recepção', test: i => inR('recepcao', i) },
  { k: 'decor', label: 'Decoração', test: i => DECOR.has(i) },
  { k: 'festa', label: 'Festa', test: i => inR('festa', i) },
  { k: 'fav', label: '♥ Favoritas', test: i => favs.has(i) },
];
let favs = new Set();
try { favs = new Set(JSON.parse(localStorage.getItem(FKEY) || '[]')); } catch (e) {}
const saveFavs = () => { try { localStorage.setItem(FKEY, JSON.stringify([...favs])); } catch (e) {} };

let filter = 'all', list = [], pos = 0, token = 0, busy = false;

/* ---------- chips ---------- */
const chips = $('#chips');
FILTERS.forEach(f => {
  const b = document.createElement('button');
  b.className = 'chip' + (f.k === 'all' ? ' on' : '');
  b.textContent = f.label; b.dataset.k = f.k;
  b.onclick = () => setFilter(f.k);
  chips.appendChild(b);
});
function setFilter(k) {
  filter = k;
  chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.k === k));
  build();
  const top = $('#galeria').offsetTop - 70;
  if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
}

/* ---------- grid ---------- */
function sizeRows() {
  const cols = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cols'));
  const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gap'));
  const w = grid.clientWidth;
  const col = (w - gap * (cols - 1)) / cols;
  grid.style.setProperty('--row', (col / 2) + 'px');
}
addEventListener('resize', sizeRows);

function build() {
  token++; busy = false; pos = 0;
  grid.innerHTML = '';
  const f = FILTERS.find(x => x.k === filter);
  list = [];
  for (let i = 0; i < P.length; i++) if (f.test(i)) list.push(i);
  $('#count').textContent = list.length.toLocaleString('pt-BR');
  $('.count').lastChild.textContent = list.length === 1 ? ' fotografia' : ' fotografias';
  $('#empty').hidden = !(filter === 'fav' && !list.length);
  sizeRows();
  next();
}

function preload(i) {
  return new Promise(res => {
    const im = new Image();
    let done = false;
    const fin = ok => { if (done) return; done = true; res(ok ? im : null); };
    im.decoding = 'async';
    im.onload = () => fin(true);
    im.onerror = () => {
      if (im.dataset.fb) return fin(false);
      im.dataset.fb = 1; im.src = alt(P[i][0], 640);
    };
    setTimeout(() => fin(false), 12000);
    im.src = url(P[i][0], 640);
  });
}

async function next() {
  if (busy || pos >= list.length) { loader.classList.remove('on'); return; }
  busy = true; loader.classList.add('on');
  const my = token, batch = list.slice(pos, pos + 30);
  pos += batch.length;
  const imgs = await Promise.all(batch.map(preload));
  if (my !== token) return;
  const frag = document.createDocumentFragment();
  batch.forEach((i, n) => {
    const im = imgs[n]; if (!im) return;
    const t = document.createElement('figure');
    t.className = 'tile ' + (im.naturalWidth > im.naturalHeight ? 'l' : 'p');
    t.style.animationDelay = (n % 10) * 45 + 'ms';
    t.dataset.i = i;
    im.alt = `Foto ${i + 1}`; im.draggable = false;
    t.appendChild(im);
    const h = document.createElement('button');
    h.className = 'heart' + (favs.has(i) ? ' on' : '');
    h.setAttribute('aria-label', 'Favoritar');
    h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2.1 0 3.8 1.2 5.6 3.3 1.8-2.1 3.5-3.3 5.6-3.3 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"/></svg>';
    t.appendChild(h);
    frag.appendChild(t);
  });
  grid.appendChild(frag);
  busy = false;
  if (pos >= list.length) loader.classList.remove('on');
  else if (sentinel.getBoundingClientRect().top < innerHeight + 1400) next();
}
new IntersectionObserver(e => { if (e[0].isIntersecting) next(); }, { rootMargin: '1400px' }).observe(sentinel);

grid.addEventListener('click', e => {
  const t = e.target.closest('.tile'); if (!t) return;
  const i = +t.dataset.i;
  if (e.target.closest('.heart')) { toggleFav(i); return; }
  openLb(list.indexOf(i));
});
function toggleFav(i) {
  favs.has(i) ? favs.delete(i) : favs.add(i);
  saveFavs();
  document.querySelectorAll(`.tile[data-i="${i}"] .heart`).forEach(h => h.classList.toggle('on', favs.has(i)));
  lbFav.classList.toggle('on', favs.has(i));
  if (filter === 'fav' && lb.hidden) build();
}

/* ---------- lightbox ---------- */
const lb = $('#lb'), lbImg = $('#lbImg'), lbSpin = $('#lbSpin'), lbFav = $('#lbFav');
let cur = 0, playing = null, idleT, lbTok = 0;
const W = () => Math.min(2400, Math.ceil(Math.max(innerWidth, innerHeight) * (devicePixelRatio > 1.5 ? 1.5 : 1) / 200) * 200);

function show(n, dir = 0) {
  if (!list.length) return;
  cur = (n + list.length) % list.length;
  const i = list[cur], my = ++lbTok;
  $('#lbCount').textContent = `${cur + 1} / ${list.length}`;
  lbFav.classList.toggle('on', favs.has(i));
  history.replaceState(null, '', '#foto-' + (i + 1));
  lbSpin.classList.add('on');
  lbImg.classList.add('out');
  const im = new Image();
  const go = () => {
    if (my !== lbTok) return;
    lbImg.src = im.src; lbImg.alt = `Foto ${i + 1}`;
    lbSpin.classList.remove('on');
    requestAnimationFrame(() => lbImg.classList.remove('out'));
    [1, -1, 2].forEach(d => { const j = list[(cur + d + list.length) % list.length]; new Image().src = url(P[j][0], W()); });
  };
  im.onload = go;
  im.onerror = () => { if (!im.dataset.f) { im.dataset.f = 1; im.src = alt(P[i][0], W()); } else go(); };
  im.src = url(P[i][0], W());
}
function openLb(n) {
  lb.hidden = false; document.body.classList.add('lock'); wake();
  show(n);
}
function closeLb() {
  stop(); lb.hidden = true; document.body.classList.remove('lock');
  if (document.fullscreenElement) document.exitFullscreen();
  history.replaceState(null, '', location.pathname + location.search);
  lbImg.removeAttribute('src');
  if (filter === 'fav') build();
}
const nextP = () => show(cur + 1), prevP = () => show(cur - 1);
function play() {
  playing = setInterval(nextP, 4200);
  $('#playIco').innerHTML = '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>';
}
function stop() { clearInterval(playing); playing = null; $('#playIco').innerHTML = '<path d="M8 5v14l11-7z"/>'; }
const togglePlay = () => playing ? stop() : play();
function wake() { lb.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => lb.classList.add('idle'), 3200); }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); }

$('#lbClose').onclick = closeLb; $('#lbNext').onclick = nextP; $('#lbPrev').onclick = prevP;
$('#lbPlay').onclick = togglePlay;
lbFav.onclick = () => toggleFav(list[cur]);
$('#lbFs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : lb.requestFullscreen && lb.requestFullscreen();
$('#lbShare').onclick = async () => {
  const link = location.href.split('#')[0] + '#foto-' + (list[cur] + 1);
  try { if (navigator.share) { await navigator.share({ title: 'Maysa & Gustavo', url: link }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(link); toast('Link copiado'); } catch (e) { toast(link); }
};
$('#btnSlide').onclick = () => { if (filter === 'fav' && !list.length) setFilter('all'); openLb(0); play(); };
$('#lbStage').addEventListener('click', e => { if (e.target === $('#lbStage')) closeLb(); });
lb.addEventListener('mousemove', wake); lb.addEventListener('touchstart', wake, { passive: true });
addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLb();
  else if (e.key === 'ArrowRight') nextP();
  else if (e.key === 'ArrowLeft') prevP();
  else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
  else if (e.key.toLowerCase() === 'f') toggleFav(list[cur]);
  wake();
});
let sx = 0, sy = 0;
$('#lbStage').addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
$('#lbStage').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? nextP() : prevP();
  else if (dy > 90) closeLb();
}, { passive: true });
let lastTap = 0;
lbImg.addEventListener('dblclick', () => toggleFav(list[cur]));

/* ---------- hero / barra ---------- */
const hero = $('#heroImg'), bar = $('#bar');
const ci = window.COVER_INDEX != null ? window.COVER_INDEX : COVER;
const hp = new Image();
hp.onload = () => { hero.style.backgroundImage = `url(${hp.src})`; requestAnimationFrame(() => hero.classList.add('in')); };
hp.onerror = () => { hp.src = alt(P[ci][0], 2000); };
hp.src = url(P[ci][0], Math.min(2400, Math.max(1600, innerWidth * 1.5)));
function onScroll() {
  const y = scrollY;
  bar.classList.toggle('show', y > innerHeight * .55);
  if (y < innerHeight) hero.style.transform = `translate3d(0,${y * .25}px,0)`;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- frase ---------- */
const qs = document.getElementById('frase');
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { qs.classList.add('in'); o.disconnect(); } }, { threshold: .25 }).observe(qs);

/* ---------- init ---------- */
build();
const m = location.hash.match(/#foto-(\d+)/);
if (m) { const idx = +m[1] - 1; if (P[idx]) { const t = setInterval(() => { if (list.includes(idx)) { clearInterval(t); openLb(list.indexOf(idx)); } }, 200); setTimeout(() => clearInterval(t), 4000); } }
})();
