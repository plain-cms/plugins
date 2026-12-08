// page-history — the version bar, enhanced. Without this file every version is
// still a real page; with it, picking a version swaps the page's content in
// place and highlights what that commit added (green) and removed (struck).
const bar = document.querySelector('[data-phb]');
const content = bar && document.querySelector(`.${CSS.escape(bar.dataset.phbContent || 'prose')}`);
if (bar && content) init();

function init() {
  const base = bar.dataset.phbBase;
  const live = bar.dataset.phbLive;
  const liveHtml = bar.dataset.phbCurrent ? null : content.innerHTML; // only the live page has today's version
  const cache = new Map();
  const get = (short) => {
    if (!cache.has(short)) cache.set(short, fetch(`${base}${short}.json`).then((r) => { if (!r.ok) throw new Error(`${short}.json: ${r.status}`); return r.json(); }));
    return cache.get(short);
  };
  const links = () => [...bar.querySelectorAll('.phb-list a[data-short]')];

  async function show(short, push) {
    const v = await get(short);
    content.innerHTML = v.html;
    if (v.parent) highlight(content, (await get(v.parent)).html);
    document.body.setAttribute('data-phb-old', '');
    sync(short);
    if (push) {
      history.pushState({ short }, '', `${base}${short}/`);
      const first = content.querySelector('ins, del, .phb-add, .phb-gone');
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (first) first.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  function showCurrent(push) {
    content.innerHTML = liveHtml;
    document.body.removeAttribute('data-phb-old');
    sync(null);
    if (push) history.pushState({ short: null }, '', live);
  }

  /** Point the bar at the version on screen: summary, list marker, arrows. */
  function sync(short) {
    const all = links();
    const idx = short ? all.findIndex((a) => a.dataset.short === short) : -1;
    bar.classList.toggle('phb-viewing', idx !== -1);
    bar.querySelectorAll('.phb-list a').forEach((a) => a.removeAttribute('aria-current'));
    const here = idx === -1 ? bar.querySelector(`.phb-list a[href="${CSS.escape(live)}"]`) : all[idx];
    here?.setAttribute('aria-current', 'page');
    const summary = bar.querySelector('.phb-menu summary');
    if (idx === -1) {
      summary.innerHTML = `<span class="phb-d">Current</span><span class="phb-s">${all.length} versions</span>`;
    } else {
      summary.replaceChildren(all[idx].querySelector('.phb-d').cloneNode(true), all[idx].querySelector('.phb-s').cloneNode(true));
    }
    bar.querySelector('.phb-menu').open = false;
    const [prev, next] = bar.querySelectorAll('.phb-step');
    setStep(prev, idx === -1 ? all[0] : all[idx + 1], 'Older version', '←');
    setStep(next, idx > 0 ? all[idx - 1] : null, 'Newer version', '→', idx === 0 ? live : null);
  }

  function setStep(el, target, label, glyph, fallback) {
    const a = document.createElement(target || fallback ? 'a' : 'span');
    a.className = 'phb-step';
    a.textContent = glyph;
    if (target) { a.href = target.getAttribute('href'); a.dataset.short = target.dataset.short; a.setAttribute('aria-label', label); }
    else if (fallback) { a.href = fallback; a.setAttribute('aria-label', 'Current version'); }
    else a.setAttribute('aria-hidden', 'true');
    el.replaceWith(a);
  }

  bar.addEventListener('click', (event) => {
    const a = event.target.closest('a');
    if (!a || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (a.dataset.short) {
      event.preventDefault();
      show(a.dataset.short, true).catch(() => { location.href = a.href; });
    } else if (a.getAttribute('href') === live && liveHtml !== null) {
      event.preventDefault();
      showCurrent(true);
    }
  });

  addEventListener('popstate', (event) => {
    const short = event.state?.short;
    if (short) show(short, false).catch(() => location.reload());
    else if (liveHtml !== null) showCurrent(false);
    else location.reload();
  });

  // A version page arrives without highlights (they need the previous
  // version's text): add them now.
  const current = bar.dataset.phbCurrent;
  if (current) {
    history.replaceState({ short: current }, '');
    get(current).then(async (v) => { if (v.parent) highlight(content, (await get(v.parent)).html); }).catch(() => {});
  }
}

/* ---- Highlighting: diff the blocks, then the words inside edited blocks ---- */

const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,td,th,dt,dd,figcaption,blockquote,pre,div,section,header,article,aside,ul,ol,table,tr,footer';
const norm = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const leaves = (root) => [...root.querySelectorAll(BLOCK)].filter((el) => !el.querySelector(BLOCK) && norm(el));

function lcs(a, b) {
  const n = a.length;
  const m = b.length;
  const w = m + 1;
  const dp = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    dp[i * w + j] = a[i] === b[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) ops.push(['=', i++, j++]);
    else if (i < n && (j >= m || dp[(i + 1) * w + j] >= dp[i * w + j + 1])) ops.push(['-', i++]);
    else ops.push(['+', j++]);
  }
  return ops;
}

function similarity(x, y) {
  const a = new Set(x.toLowerCase().split(' '));
  const b = y.toLowerCase().split(' ');
  return b.filter((t) => a.has(t)).length / Math.max(a.size, b.length);
}

function highlight(root, oldHtml) {
  const tpl = document.createElement('template');
  tpl.innerHTML = oldHtml;
  const olds = leaves(tpl.content);
  const news = leaves(root);
  const ops = lcs(olds.map(norm), news.map(norm));
  let cursor = null; // the last block of the new version placed so far
  for (let k = 0; k < ops.length; ) {
    if (ops[k][0] === '=') { cursor = news[ops[k][2]]; k++; continue; }
    const removed = [];
    const added = [];
    while (k < ops.length && ops[k][0] !== '=') (ops[k][0] === '-' ? removed : added).push(ops[k][1]), k++;
    const used = new Set();
    const gone = [];
    for (const r of removed) {
      let best = -1;
      let score = 0.4;
      added.forEach((x, idx) => { if (!used.has(idx)) { const s = similarity(norm(olds[r]), norm(news[x])); if (s > score) { score = s; best = idx; } } });
      if (best === -1) gone.push(olds[r]);
      else { used.add(best); markWords(news[added[best]], olds[r]); }
    }
    added.forEach((x, idx) => { if (!used.has(idx)) news[x].classList.add('phb-add'); });
    for (const old of gone) {
      const clone = old.cloneNode(true);
      clone.classList.add('phb-gone');
      const del = document.createElement('del');
      del.append(...clone.childNodes);
      clone.append(del);
      const next = news[added[0]] || root.firstElementChild;
      if (cursor) cursor.after(clone);
      else if (next) next.before(clone);
      else root.prepend(clone);
      cursor = clone;
    }
    if (added.length) cursor = news[added[added.length - 1]];
  }
}

function tokens(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  const words = [];
  for (let node; (node = walker.nextNode()); ) {
    const parts = node.data.split(/(\s+)/);
    parts.forEach((p, pi) => { if (p && !/^\s+$/.test(p)) words.push({ w: p, ni: nodes.length, pi }); });
    nodes.push({ node, parts });
  }
  return { nodes, words };
}

/** Wrap added words in <ins>, put removed ones back as <del>, keeping links and markup. */
function markWords(newEl, oldEl) {
  const { nodes, words } = tokens(newEl);
  const ops = lcs(tokens(oldEl).words.map((x) => x.w), words.map((x) => x.w));
  const oldWords = tokens(oldEl).words;
  const added = new Set();
  const dels = new Map(); // new-word index → removed words just before it
  let at = 0;
  for (const [t, a, b] of ops) {
    if (t === '=') at = b + 1;
    else if (t === '+') { added.add(a); at = a + 1; }
    else dels.set(at, [...(dels.get(at) || []), oldWords[a].w]);
  }
  const index = new Map(words.map((x, w) => [`${x.ni}:${x.pi}`, w]));
  const del = (list) => { const d = document.createElement('del'); d.textContent = list.join(' '); return d; };
  nodes.forEach(({ node, parts }, ni) => {
    const frag = document.createDocumentFragment();
    let ins = null;      // the <ins> still open, so a run of added words is one highlight
    let space = '';      // whitespace waiting to see whether that run continues
    const flush = () => { if (space) frag.append(space); space = ''; ins = null; };
    parts.forEach((p, pi) => {
      if (!p) return;
      const w = index.get(`${ni}:${pi}`);
      if (w === undefined) { if (ins) space += p; else frag.append(p); return; }
      if (dels.has(w)) { flush(); frag.append(del(dels.get(w)), ' '); }
      if (added.has(w)) {
        if (ins) { ins.append(space + p); space = ''; }
        else { flush(); ins = document.createElement('ins'); ins.textContent = p; frag.append(ins); }
      } else { flush(); frag.append(p); }
    });
    flush();
    if (ni === nodes.length - 1 && dels.has(words.length)) frag.append(' ', del(dels.get(words.length)));
    node.replaceWith(frag);
  });
}
