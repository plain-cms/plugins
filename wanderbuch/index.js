// wanderbuch plugin — your work history as a journeyman's booklet.
//
// Travelling craftsmen in German-speaking Europe carried a Wanderbuch: every
// town and master they worked for added a page, a date and an ink stamp. Write
// [[wanderbuch]] in any page and this plugin draws yours from
// data/wanderbuch.json — one page per job, each with its stamp.
//
// The booklet is plain HTML and CSS: without JavaScript the pages scroll
// sideways and snap; client.js only adds the page-turn buttons.

import { labelsFor, countStamps } from './labels.js';

const MARKER = /<p>\s*\[\[wanderbuch\]\]\s*<\/p>|\[\[wanderbuch\]\]/g;
const INKS = ['blue', 'red', 'violet', 'green', 'black'];
const SHAPES = ['round', 'rect'];
const TILTS = 6; // client.css defines .wb-tilt-0 … .wb-tilt-5

export default {
  renderPage(page, html, site, options) {
    if (!html.includes('[[wanderbuch]]')) return html;
    const name = options.data || 'wanderbuch';
    const lang = page?.language || site.config.site.language || 'en';
    const book = translated(site.data[name], site.data[`${name}.${String(lang).split('-')[0]}`]);
    const words = labelsFor(lang, options.labels);
    return html.replace(MARKER, () => booklet(book, lang, words, options, site));
  },
};

/**
 * data/wanderbuch.<lang>.json translates data/wanderbuch.json: any top-level
 * key replaces the original's, and its "entries" are matched by position, each
 * replacing only the fields it gives (place, trade, note…) — dates and stamps
 * stay in one place.
 */
function translated(book, local) {
  if (!local || Array.isArray(book) || !book) return book;
  const entries = (book.entries || []).map((e, i) => ({ ...e, ...(local.entries?.[i] || {}), stamp: { ...(e.stamp || {}), ...(local.entries?.[i]?.stamp || {}) } }));
  return { ...book, ...local, entries, next: book.next || local.next ? { ...(book.next || {}), ...(local.next || {}) } : undefined };
}

function booklet(book, lang, w, options, site) {
  const entries = Array.isArray(book) ? book : book?.entries;
  if (!Array.isArray(entries) || !entries.length) {
    return `<p><em>The Wanderbuch has no pages yet: add data/${esc(options.data || 'wanderbuch')}.json — see plugins/wanderbuch/README.md.</em></p>`;
  }
  const owner = book.owner || site.config.site.title;
  const title = book.title || 'Wanderbuch';
  const first = year(entries[0].from);
  const last = entries[entries.length - 1];
  const span = first ? `${first}–${last.to ? year(last.to) : w.today}` : '';
  const pages = entries.map((e, i) => page(e, i, owner, lang, w)).join('\n');
  const next = book.next ? nextPage(book.next, entries.length + 2, w) : '';
  const heading = book.heading ? 'h1' : 'p'; // the cover's title can be the page's own heading
  const total = entries.length + 1 + (next ? 1 : 0);
  return `<section class="wb" data-wb aria-label="${esc(title)} ${esc(w.bookOf)} ${esc(owner)}">
<div class="wb-pages" tabindex="0" aria-label="${esc(w.strip)}">
<article class="wb-page wb-cover">
<${heading} class="wb-cover-kicker">${esc(title)}</${heading}>
<p class="wb-cover-owner">${esc(owner)}</p>
<p class="wb-cover-meta">${esc(countStamps(entries.length, lang, w))}${span ? ` · ${esc(span)}` : ''}</p>
${book.intro ? `<p class="wb-cover-intro">${esc(book.intro)}</p>` : ''}
</article>
${pages}
${next}
</div>
<div class="wb-nav" hidden>
<button type="button" class="wb-turn" data-wb-prev aria-label="${esc(w.prev)}">←</button>
<span class="wb-count" aria-live="polite">${esc(w.page)} <span data-wb-at>1</span> ${esc(w.of)} ${total}</span>
<button type="button" class="wb-turn" data-wb-next aria-label="${esc(w.next)}">→</button>
</div>
</section>`;
}

function page(e, i, owner, lang, w) {
  const ink = INKS.includes(e.ink) ? e.ink : INKS[i % INKS.length];
  const shape = ['round', 'rect', 'oval'].includes(e.shape) ? e.shape : SHAPES[i % SHAPES.length];
  const city = String(e.place || '').split(',')[0].trim();
  const stamp = {
    top: e.stamp?.top ?? e.master ?? '',
    main: e.stamp?.main ?? city,
    bottom: e.stamp?.bottom ?? (e.to ? `${year(e.from)}–${year(e.to)}` : `${w.since} ${year(e.from)}`),
  };
  const size = stamp.main.length > 11 ? ' wb-longer' : stamp.main.length > 8 ? ' wb-long' : '';
  const field = (label, value) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>` : '');
  const master = e.url ? `<a href="${esc(e.url)}">${esc(e.master)}</a>` : esc(e.master || '');
  return `<article class="wb-page" id="wb-${i + 1}">
<header class="wb-head"><span>${esc(owner)}</span><span>${i + 2}</span></header>
<dl class="wb-fields">
${e.master ? `<div><dt>${esc(w.master)}</dt><dd>${master}</dd></div>` : ''}
${field(esc(w.place), e.place)}
${field(esc(w.dates), dates(e.from, e.to, lang))}
${field(esc(w.trade), e.trade)}
</dl>
<div class="wb-stamp-row"><div class="wb-stamp wb-${shape} wb-ink-${ink} wb-tilt-${i % TILTS}${size}" role="img" aria-label="${esc(w.stamp)}: ${esc([stamp.top, stamp.main, stamp.bottom].filter(Boolean).join(', '))}">
<span class="wb-stamp-top">${esc(stamp.top)}</span><span class="wb-stamp-main">${esc(stamp.main)}</span><span class="wb-stamp-bottom">${esc(stamp.bottom)}</span>
</div></div>
${e.note ? `<p class="wb-note">${esc(e.note)}</p>` : ''}
${e.signed ? `<p class="wb-signed">— ${esc(e.signed)}</p>` : ''}
</article>`;
}

function nextPage(next, n, w) {
  return `<article class="wb-page wb-next">
<header class="wb-head"><span></span><span>${n}</span></header>
<div class="wb-next-body">
<div class="wb-stamp wb-round wb-empty" aria-hidden="true"><span class="wb-stamp-main">${esc(next.stamp || w.yourStamp)}</span></div>
${next.text ? `<p>${esc(next.text)}</p>` : ''}
${next.url ? `<a class="wb-next-link" href="${esc(next.url)}">${esc(next.label || w.contact)}</a>` : ''}
</div>
</article>`;
}

/** "2019-08" → "Aug 2019"; "2019" stays "2019". Deterministic: no "today". */
function month(value, lang) {
  const m = String(value || '').match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return '';
  if (!m[2]) return m[1];
  return new Intl.DateTimeFormat(lang, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
}

function dates(from, to, lang) {
  if (!from) return '';
  return to ? `${month(from, lang)} – ${month(to, lang)}` : `${month(from, lang)} –`;
}

const year = (v) => String(v || '').slice(0, 4);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
