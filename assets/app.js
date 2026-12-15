/* Protoc' by Interalgo — shell, routage, recherche, sommaire */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), results = $('#results'), q = $('#q');
const sheet = $('#sheet'), sheetNav = $('#sheet-nav');
const tocBtn = $('#toc-btn'), printBtn = $('#print-btn'), progress = $('#progress');
const cache = new Map();
let DOCS = [], FLAT = [], spy = null, onScroll = null;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const ICON = {
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  pill: '<path d="m10.5 20.5-7-7a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7Z"/><path d="m8.5 8.5 7 7"/>',
  atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(120 12 12)"/>',
  spine: '<rect x="8" y="2.5" width="8" height="4.5" rx="1.2"/><rect x="8" y="9.75" width="8" height="4.5" rx="1.2"/><rect x="8" y="17" width="8" height="4.5" rx="1.2"/><path d="M4.5 4.75H8M16 4.75h3.5M4.5 12H8M16 12h3.5M4.5 19.25H8M16 19.25h3.5"/>',
  shoulder: '<path d="M3 5.5h10.5"/><circle cx="10.5" cy="11" r="4.5"/><path d="M9 15.3 8.5 22M13 14.8l.5 7.2"/><path d="M15 7.5l4.5-3"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5v-16Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8.5 7h7M8.5 10.5h5"/>',
  stethoscope: '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7.5 13.5h3M13.5 13.5h3M7.5 17h3"/>',
  brain: '<path d="M9.5 3A2.5 2.5 0 0 1 12 5.5v13a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.1-3.1 2.5 2.5 0 0 1-.5-4.4A2.5 2.5 0 0 1 5.2 7a2.5 2.5 0 0 1 2-3.4A2.5 2.5 0 0 1 9.5 3Z"/><path d="M14.5 3A2.5 2.5 0 0 0 12 5.5v13a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.1-3.1 2.5 2.5 0 0 0 .5-4.4A2.5 2.5 0 0 0 18.8 7a2.5 2.5 0 0 0-2-3.4A2.5 2.5 0 0 0 14.5 3Z"/>'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ICON.zap}</svg>`;
const dateFr = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------------------------------------------------------- logo */
if (window.IA_LOGO) {
  const marks = `<path class="lword" d="${IA_LOGO.word}"/><path class="ldot" d="${IA_LOGO.dot}"/>`;
  $('#logo').innerHTML = marks;
  $('#logo-sym').innerHTML = marks;
}

/* ---------------------------------------------------------- accueil */
const coverArt = () => {
  let dots = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 17; c++)
    dots += `<circle class="c" cx="${192 + c * 16}" cy="${192 + r * 16}" r="1.6"/>`;
  return `<svg viewBox="0 0 480 288" aria-hidden="true">
    <rect class="b" x="0" y="32" width="160" height="232" rx="4"/>
    <rect class="i" x="176" y="0" width="128" height="160" rx="4"/>
    <rect class="p" x="320" y="32" width="160" height="128" rx="4"/>
    <rect class="t" x="176" y="176" width="304" height="88" rx="4"/>
    <circle class="pt" cx="240" cy="96" r="16"/>${dots}</svg>`;
};

const isOrga = d => d.kind === 'orga';
const NB = ['Aucun', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix', 'Onze', 'Douze'];
const card = d => `
      <a class="card${isOrga(d) ? ' wide' : ''}" href="#${d.slug}">
        ${icon(d.icon)}
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.sub)}</p>
        <div class="foot">${d.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}
          <span class="label">${isOrga(d) ? 'Mise à jour ' + dateFr(d.updated) : d.toc.length + ' chapitres'}</span></div>
      </a>`;

function renderHome() {
  const docs = DOCS.filter(d => !isOrga(d)), orga = DOCS.filter(isOrga);
  const secs = docs.reduce((n, d) => n + d.toc.length, 0);
  view.innerHTML = `
  <header class="hero"><div class="wrap">
    <div>
      <div class="eyebrow">Centre d&rsquo;algologie interventionnelle</div>
      <h1>Les protocoles de l&rsquo;équipe, dans votre poche.</h1>
      <p class="lead">Protoc&rsquo; rassemble les cours et protocoles d&rsquo;Interalgo : consultables hors ligne,
         lisibles sur téléphone comme au bloc, imprimables en A4.</p>
      <div class="hero-meta">
        <span class="label">${docs.length} documents</span>
        <span class="label">${secs} chapitres</span>
        <span class="label">Mise à jour ${dateFr(DOCS.map(d => d.updated).sort().at(-1))}</span>
      </div>
    </div>
    <div class="art">${coverArt()}</div>
  </div></header>

  ${orga.length ? `<section class="section alt tight"><div class="wrap">
    <div class="sec-head"><div>
      <div class="eyebrow">Organisation</div>
      <h2>Le centre au quotidien</h2>
    </div></div>
    <div class="cards">${orga.map(card).join('')}</div>
  </div></section>` : ''}

  <section class="section"><div class="wrap">
    <div class="sec-head"><div>
      <div class="eyebrow">Bibliothèque</div>
      <h2>${NB[docs.length] || docs.length} documents de référence</h2>
    </div></div>
    <div class="cards">${docs.map(card).join('')}
    </div>
  </div></section>

  <section class="section alt tight"><div class="wrap">
    <div class="sec-head"><div>
      <div class="eyebrow">Comment s&rsquo;en servir</div>
      <h2>Pensé pour la consultation et le bloc</h2>
    </div></div>
    <div class="kpis">
      <div class="kpi"><span class="n">Hors ligne</span><span class="l">Une fois ouverte, l&rsquo;application reste consultable sans réseau.</span></div>
      <div class="kpi"><span class="n">Recherche</span><span class="l">Un mot suffit : molécule, mécanisme, score. Raccourci « / ».</span></div>
      <div class="kpi"><span class="n">A4</span><span class="l">Chaque document s&rsquo;imprime proprement, un chapitre par page.</span></div>
      <div class="kpi"><span class="n">Sur l&rsquo;écran d&rsquo;accueil</span><span class="l">Installable sur iPhone et sur Mac comme une application.</span></div>
    </div>
  </div></section>`;
}

/* ---------------------------------------------------------- document */
async function html(slug) {
  if (!cache.has(slug)) {
    const r = await fetch(`content/${slug}.html`, { cache: 'no-cache' });
    cache.set(slug, await r.text());
  }
  return cache.get(slug);
}

async function renderDoc(slug, anchor) {
  const d = DOCS.find(x => x.slug === slug);
  if (!d) return location.hash = '';
  const peers = DOCS.filter(x => isOrga(x) === isOrga(d));
  const i = peers.indexOf(d);
  const prev = peers[(i - 1 + peers.length) % peers.length], next = peers[(i + 1) % peers.length];
  const nav = peers.length < 2 ? '' : `
      <nav class="docnav">
        <a href="#${prev.slug}"><span class="label">Document précédent</span><span class="t">${esc(prev.title)}</span></a>
        <a href="#${next.slug}"><span class="label">Document suivant</span><span class="t">${esc(next.title)}</span></a>
      </nav>`;
  const body = await html(slug);
  view.innerHTML = `
  <header class="doc-head"><div class="wrap">
    <div class="eyebrow">${esc(d.tags[0])}</div>
    <h1>${esc(d.title)}</h1>
    <p class="lead">${esc(d.sub)}</p>
    <div class="hero-meta">
      ${isOrga(d) ? '' : `<span class="label">${d.toc.length} chapitres</span>`}
      <span class="label">Mise à jour ${dateFr(d.updated)}</span>
      <span class="label">Interalgo</span>
    </div>
  </div></header>
  <div class="doc">
    <div class="docbody">${body}${nav}
    </div>
    <nav class="rail" aria-label="Sommaire">
      <span class="label">Sommaire</span>
      ${d.toc.map(s => `<a href="#${slug}-${s.id}" data-s="${s.id}">${esc(s.t)}</a>`).join('')}
    </nav>
  </div>`;
  sheetNav.innerHTML = `<span class="label" style="display:block;padding:0 10px 8px">${esc(d.title)}</span>` +
    d.toc.map(s => `<a href="#${slug}-${s.id}" data-s="${s.id}">${esc(s.t)}</a>`).join('');
  if (slug === 'tens') enhanceTens();
  wireDoc(slug);
  if (anchor) {
    const el = document.getElementById(anchor);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY -
                (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--head-h')) + 18);
      window.scrollTo(0, Math.max(0, y));
      return;
    }
  }
  window.scrollTo(0, 0);
}

function wireDoc(slug) {
  const links = [...document.querySelectorAll('.rail a[data-s], #sheet-nav a[data-s]')];
  const secs = [...document.querySelectorAll('.docbody section[id]')];
  const mark = id => links.forEach(a => a.classList.toggle('on', a.dataset.s === id));
  if (spy) spy.disconnect();
  spy = new IntersectionObserver(es => {
    const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (vis[0]) mark(vis[0].target.id);
  }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 });
  secs.forEach(s => spy.observe(s));
  if (secs[0]) mark(secs[0].id);
  links.forEach(a => a.addEventListener('click', () => closeSheet()));

  progress.hidden = false;
  onScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? Math.min(1, window.scrollY / h) * 100 : 0) + '%';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------------------------------------------------------- TENS : éléments interactifs */
function enhanceTens() {
  const grid = document.getElementById('modes-grid');
  if (grid && !grid.childElementCount) {
    const W = 300, y0 = 46;
    const pulse = (x, a, w) => `M${x} ${y0}V${y0 - a}H${x + w}V${y0 + a * .6}H${x + w * 2}V${y0}`;
    const wave = t => {
      const seg = [];
      if (t === 'hf') for (let x = 6; x < W - 6; x += 12) seg.push(pulse(x, 18, 2));
      if (t === 'lf') for (let x = 20; x < W - 10; x += 70) seg.push(pulse(x, 34, 4));
      if (t === 'burst') for (let b = 16; b < W - 40; b += 78) for (let k = 0; k < 6; k++) seg.push(pulse(b + k * 7, 30, 2));
      if (t === 'mix') { for (let x = 6; x < 140; x += 10) seg.push(pulse(x, 20, 2)); for (let x = 160; x < W - 10; x += 45) seg.push(pulse(x, 30, 3)); }
      if (t === 'bi') for (let x = 6; x < W - 6; x += 10) seg.push(pulse(x, 36, 3));
      return `<line class="base" x1="0" y1="${y0}" x2="${W}" y2="${y0}"/><path class="wave" d="${seg.join(' ')}"/>`;
    };
    const modes = [
      { n: 'Conventionnel', f: '80–150 Hz', d: '50–100 µs', s: 'Paresthésies fortes, sans contraction', m: 'Gate control, δ-opioïdes', u: 'Mode par défaut, usage prolongé', w: 'hf' },
      { n: 'Acupuncture-like', f: '1–10 Hz (souvent 2)', d: '100–250 µs', s: 'Secousses musculaires tolérables', m: 'Contrôles descendants, µ-opioïdes', u: 'Douleur musculaire profonde, 20–45 min', w: 'lf' },
      { n: 'Burst', f: 'Salves à 1–4 Hz, porteuse 80–100 Hz', d: '100–200 µs', s: 'Contractions rythmiques, mieux tolérées', m: 'Mixte', u: 'Alternative confortable à la basse fréquence', w: 'burst' },
      { n: 'Modulé ou mixte', f: 'Alternance 2/100 Hz', d: 'Variable', s: 'Sensation changeante', m: 'Synergie δ et µ', u: 'Usage prolongé, prévention de la tolérance', w: 'mix' },
      { n: 'Bref et intense', f: '100–150 Hz', d: '150–250 µs', s: 'Maximal toléré', m: 'Bloc de conduction, contre-irritation', u: 'Gestes douloureux brefs, 5–15 min', w: 'bi' }
    ];
    grid.innerHTML = modes.map(m => `<div class="card mode"><h4>${m.n}</h4>
      <svg viewBox="0 0 ${W} 84" preserveAspectRatio="none" aria-hidden="true">${wave(m.w)}</svg>
      <dl><dt>Fréquence</dt><dd>${m.f}</dd><dt>Impulsion</dt><dd>${m.d}</dd><dt>Sensation</dt><dd>${m.s}</dd>
      <dt>Mécanisme</dt><dd>${m.m}</dd><dt>Usage</dt><dd>${m.u}</dd></dl></div>`).join('');
  }
  const check = document.getElementById('check');
  if (check && !check.childElementCount) {
    const items = ['Diagnostic établi, douleur localisée, objectif fonctionnel défini',
      'Contre-indications écartées (dispositif cardiaque, épilepsie et zone cervicocéphalique, grossesse et zone abdominopelvienne, peau lésée)',
      'Sensibilité cutanée testée dans la zone de pose',
      'EN de référence au repos et au mouvement',
      'Séance test de 30 min, mode conventionnel, intensité réajustée toutes les 5 min',
      'EN pendant la stimulation ; réponse si baisse d’au moins 10 à 30 %',
      'Éducation : pose, réglage, durée, entretien des électrodes, surveillance de la peau',
      'Avis pluridisciplinaire tracé',
      'Ordonnance de location et consommables, carnet de suivi remis',
      'Rendez-vous à 1 mois'];
    check.innerHTML = items.map(t => `<li><span class="box" aria-hidden="true"></span><span>${t}</span></li>`).join('');
  }
  const btn = document.getElementById('copy'), rx = document.getElementById('rx');
  if (btn && rx) btn.addEventListener('click', () => {
    navigator.clipboard.writeText(rx.textContent)
      .then(() => btn.textContent = 'Modèle copié')
      .catch(() => btn.textContent = 'Copie impossible : sélectionnez le texte');
    setTimeout(() => btn.textContent = 'Copier le modèle', 2500);
  });
}

/* ---------------------------------------------------------- recherche */
function buildFlat() {
  FLAT = [];
  DOCS.forEach(d => d.sections.forEach(s => FLAT.push({
    slug: d.slug, doc: d.title, id: s.id, t: s.t, p: s.p || '',
    x: s.x, n: norm(d.title + ' ' + (s.p || '') + ' ' + s.t + ' ' + s.x)
  })));
}

function snippet(text, toks) {
  const n = norm(text);
  let at = -1;
  for (const t of toks) { const p = n.indexOf(t); if (p >= 0 && (at < 0 || p < at)) at = p; }
  if (at < 0) at = 0;
  const from = Math.max(0, at - 70);
  let cut = text.slice(from, from + 190).trim();
  if (from > 0) cut = '… ' + cut;
  const FOLD = { a: '[aàâä]', e: '[eéèêë]', i: '[iîï]', o: '[oôö]', u: '[uùûü]', c: '[cç]', y: '[yÿ]' };
  const pat = toks.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[aeioucy]/g, ch => FOLD[ch] || ch)).join('|');
  return esc(cut).replace(new RegExp(`(${pat})`, 'gi'), m => `<mark>${m}</mark>`);
}

function search(term) {
  const toks = norm(term).split(/\s+/).filter(t => t.length > 1);
  if (!toks.length) return [];
  return FLAT.map(e => {
    if (!toks.every(t => e.n.includes(t))) return null;
    const nt = norm(e.t), nd = norm(e.doc);
    let score = 0;
    toks.forEach(t => {
      if (nd.includes(t)) score += 6;
      if (nt.includes(t)) score += 10;
      if (nt.startsWith(t)) score += 6;
      score += Math.min(4, (e.n.split(t).length - 1));
    });
    return { e, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 10).map(r => r.e);
}

let sel = -1;
function showResults(term) {
  const hits = search(term);
  q.setAttribute('aria-expanded', term ? 'true' : 'false');
  if (!term) { results.innerHTML = ''; sel = -1; return; }
  if (!hits.length) { results.innerHTML = `<div class="rempty">Aucun résultat pour « ${esc(term)} ».</div>`; sel = -1; return; }
  const toks = norm(term).split(/\s+/).filter(t => t.length > 1);
  results.innerHTML = hits.map((h, i) => `
    <a class="rhit" role="option" href="#${h.slug}-${h.id}" data-i="${i}">
      <span class="rt">${esc(h.t)}</span>
      <span class="rc">${esc(h.doc)}${h.p ? ' › ' + esc(h.p) : ''} — ${snippet(h.x, toks)}</span>
    </a>`).join('');
  sel = -1;
}
function move(d) {
  const items = [...results.querySelectorAll('.rhit')];
  if (!items.length) return;
  sel = (sel + d + items.length) % items.length;
  items.forEach((a, i) => a.setAttribute('aria-selected', i === sel));
  items[sel].scrollIntoView({ block: 'nearest' });
}
q.addEventListener('input', () => showResults(q.value.trim()));
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
  else if (e.key === 'Enter') {
    const items = [...results.querySelectorAll('.rhit')];
    const a = items[sel] || items[0];
    if (a) { e.preventDefault(); location.hash = a.getAttribute('href').slice(1); q.blur(); }
  } else if (e.key === 'Escape') { q.value = ''; showResults(''); q.blur(); }
});
results.addEventListener('mousedown', e => { const a = e.target.closest('.rhit'); if (a) setTimeout(() => { q.value = ''; showResults(''); }, 0); });
document.addEventListener('click', e => { if (!e.target.closest('.searchbox')) { results.innerHTML = ''; q.setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', e => {
  if (e.target === q) return;
  if (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); q.focus(); q.select(); }
});

/* ---------------------------------------------------------- sommaire mobile */
const openSheet = () => { sheet.setAttribute('open', ''); };
const closeSheet = () => sheet.removeAttribute('open');
tocBtn.addEventListener('click', openSheet);
sheet.addEventListener('click', e => { if (e.target.hasAttribute('data-close')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
printBtn.addEventListener('click', () => { try { window.print(); } catch (_) {} });

/* ---------------------------------------------------------- routage */
async function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  closeSheet();
  if (onScroll) { window.removeEventListener('scroll', onScroll); onScroll = null; }
  progress.hidden = true; progress.style.width = '0';
  const m = h.match(/^([a-z]+)(?:-(s\d+(?:-h\d+)?))?$/);
  const doc = m && DOCS.some(d => d.slug === m[1]) ? m[1] : null;
  tocBtn.hidden = printBtn.hidden = !doc;
  document.title = doc ? `${DOCS.find(d => d.slug === doc).title} — Protoc'` : "Protoc' by Interalgo";
  if (doc) await renderDoc(doc, m[2]);
  else { renderHome(); window.scrollTo(0, 0); }
  view.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);

/* ---------------------------------------------------------- libellés adaptatifs */
const setPlaceholder = () => {
  q.placeholder = window.innerWidth < 960
    ? 'Rechercher une molécule, un protocole…' : 'Rechercher un protocole, une molécule, un mécanisme…';
};
setPlaceholder();
window.addEventListener('resize', setPlaceholder);

/* ---------------------------------------------------------- mises à jour
   Au retour dans l'application (téléphone sorti de veille, onglet réactivé),
   on relit l'index : si un document a changé, on recharge l'affichage. */
let STAMP = '';
async function refresh() {
  try {
    const txt = await (await fetch('assets/index.json', { cache: 'no-cache' })).text();
    if (!STAMP || txt === STAMP) return;
    STAMP = txt; DOCS = JSON.parse(txt); cache.clear(); buildFlat();
    const y = window.scrollY; await route(); window.scrollTo(0, y);
  } catch (_) { /* hors ligne : on garde la version en cache */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });

/* ---------------------------------------------------------- démarrage */
fetch('assets/index.json', { cache: 'no-cache' }).then(r => r.text()).then(t => {
  STAMP = t; DOCS = JSON.parse(t); buildFlat(); route();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
}).catch(() => {
  view.innerHTML = '<section class="section"><div class="wrap"><h2>Chargement impossible</h2>' +
    '<p>Les documents n’ont pas pu être chargés. Vérifiez la connexion, puis rechargez la page.</p></div></section>';
});
})();
