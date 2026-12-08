// page-history/bar.js — the version bar: the live page itself, versioned.
//
// The published page (e.g. /resume/) gains a slim bar at the top listing its
// versions. Every version is also a real page at url/<hash>/ — the live page
// with its content swapped for that version's — so the bar works with
// JavaScript off. bar.client.js then swaps versions in place and highlights,
// inside the real design, what each commit added and removed.

import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown } from '../../lib/markdown.js';

const HERE = path.dirname(new URL(import.meta.url).pathname);

/**
 * @param versions every version, newest first: {short, date, subject, source, changes}
 */
export function publishBar(distPath, site, opt, item, versions, url) {
  const live = normalizeUrl(opt.liveUrl || item.url);
  const liveFile = path.join(distPath, live.slice(1), 'index.html');
  if (!fs.existsSync(liveFile)) return `${live} was not built, so it has no version bar.`;
  const liveHtml = fs.readFileSync(liveFile, 'utf8');
  const cls = opt.contentClass || 'prose';
  if (!findContent(liveHtml, cls)) return `${live} has no element with class "${cls}" to hold the versions — set "contentClass".`;

  // Versions old enough to use different markup would look broken in today's
  // design; "since" is where the bar starts. "keepFirst" adds the very first
  // version back as a plain starting point.
  const since = String(opt.since || '');
  const hidden = new Set(opt.hideCommits || []);
  const inRange = versions.filter((v) => !since || v.date >= since);
  const shown = inRange.filter((v, i) => !hidden.has(v.short) && (v.changes.length || i === 0));
  const first = versions[versions.length - 1];
  const withFirst = opt.keepFirst && !inRange.includes(first);
  const listed = withFirst ? [...shown, { ...first, first: true }] : shown;
  const skipped = withFirst ? versions.length - inRange.length - 1 : 0;

  const base = `${url}`;
  const out = path.join(distPath, url.slice(1));
  fs.mkdirSync(out, { recursive: true });

  // One JSON per version in range (hidden ones too: they are the parents the
  // highlighting diffs against), plus the first one.
  const parentOf = new Map();
  inRange.forEach((v, i) => parentOf.set(v.short, inRange[i + 1]?.short || null));
  for (const v of withFirst ? [...inRange, first] : inRange) {
    fs.writeFileSync(path.join(out, `${v.short}.json`), JSON.stringify({ html: render(v.source), parent: parentOf.get(v.short) || null }) + '\n');
  }

  const head = shown[0];
  const entries = listed.map((v) => ({ short: v.short, date: v.date, subject: v.first ? (opt.firstLabel || 'Where it started') : v.subject, n: v.changes.length, first: !!v.first }));
  const assets = (html) => html
    .replace('</head>', `<link rel="stylesheet" href="${esc(base)}bar.css">\n</head>`)
    .replace('</body>', `<script type="module" src="${esc(base)}bar.js"></script>\n</body>`);
  const barFor = (current) => bar({ opt, live, base, cls, entries, current, skipped });

  fs.writeFileSync(liveFile, assets(withBar(liveHtml, barFor(null))));
  for (const v of listed) {
    const content = render(v.source);
    let html = replaceContent(liveHtml, cls, content);
    html = html.replace(/<body\b([^>]*)>/i, `<body$1 data-phb-old>`)
      .replace('</head>', '<meta name="robots" content="noindex, follow">\n</head>');
    html = assets(withBar(html, barFor(v.short)));
    fs.mkdirSync(path.join(out, v.short), { recursive: true });
    fs.writeFileSync(path.join(out, v.short, 'index.html'), html);
  }
  {
    // Nothing lives at url itself: send it to the live page.
    fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${esc(site.config.site.url + live)}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${esc(live)}"><a href="${esc(live)}">${esc(live)}</a>\n`);
  }
  fs.copyFileSync(path.join(HERE, 'bar.client.js'), path.join(out, 'bar.js'));
  fs.copyFileSync(path.join(HERE, 'bar.client.css'), path.join(out, 'bar.css'));
  return null;
}

/** A version's body as HTML, rendered exactly as the build renders pages. */
function render(source) {
  let body = String(source || '').replace(/\r\n?/g, '\n');
  if (body.startsWith('---\n')) {
    const end = body.indexOf('\n---', 4);
    if (end !== -1) body = body.slice(body.indexOf('\n', end + 1) + 1);
  }
  body = body.replace(/\{%[\s\S]*?%\}/g, ''); // pre-plain (Jekyll) versions
  return renderMarkdown(body);
}

function bar({ opt, live, base, cls, entries, current, skipped }) {
  const idx = current ? entries.findIndex((e) => e.short === current) : -1;
  const at = idx === -1 ? null : entries[idx];
  const older = idx === -1 ? entries[0] : entries[idx + 1];
  const newer = idx > 0 ? entries[idx - 1] : null;
  const link = (e) => `${base}${e.short}/`;
  const step = (e, rel, label, glyph) => (e
    ? `<a class="phb-step" href="${esc(link(e))}" rel="${rel}" data-short="${esc(e.short)}" aria-label="${label}">${glyph}</a>`
    : (rel === 'next' && at ? `<a class="phb-step" href="${esc(live)}" aria-label="Current version">${glyph}</a>` : `<span class="phb-step" aria-hidden="true">${glyph}</span>`));
  const items = entries.map((e, i) => {
    const gap = e.first && skipped > 0 ? `<li class="phb-gap">· ${skipped} earlier ${skipped === 1 ? 'edit' : 'edits'} in an older design ·</li>\n` : '';
    const n = e.first ? '' : e.n ? `<span class="phb-n">${e.n} ${e.n === 1 ? 'change' : 'changes'}</span>` : '';
    return `${gap}<li><a href="${esc(link(e))}" data-short="${esc(e.short)}"${e.short === current ? ' aria-current="page"' : ''}><span class="phb-d">${esc(e.date)}</span><span class="phb-s">${esc(e.subject)}${i === 0 ? ' <span class="phb-tag">latest</span>' : ''}</span>${n}</a></li>`;
  }).join('\n');
  const summary = at
    ? `<span class="phb-d">${esc(at.date)}</span><span class="phb-s">${esc(at.subject)}</span>`
    : `<span class="phb-d">Current</span><span class="phb-s">${entries.length} versions</span>`;
  return `<nav class="phb${at ? ' phb-viewing' : ''}" aria-label="${esc(opt.barLabel || 'Versions of this page')}" data-phb data-phb-base="${esc(base)}" data-phb-live="${esc(live)}" data-phb-content="${esc(cls)}"${at ? ` data-phb-current="${esc(at.short)}"` : ''}>
<div class="phb-inner">
<span class="phb-label">${esc(opt.barLabel || 'Versions of this page')}</span>
${step(older, 'prev', 'Older version', '←')}
<details class="phb-menu"><summary>${summary}</summary>
<ol class="phb-list">
<li><a href="${esc(live)}"${at ? '' : ' aria-current="page"'}><span class="phb-d">Current</span><span class="phb-s">${esc(opt.currentLabel || 'The page as it is today')}</span></a></li>
${items}
</ol>
</details>
${step(newer, 'next', 'Newer version', '→')}
<span class="phb-key" aria-hidden="true"><ins>added</ins> <del>removed</del></span>
<a class="phb-now" href="${esc(live)}">Back to current</a>
</div>
</nav>`;
}

const withBar = (html, barHtml) => html.replace(/<body\b[^>]*>/i, (tag) => `${tag}\n${barHtml}`);

/** [start, end) of the inner HTML of the first element carrying class `cls`. */
function findContent(html, cls) {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\bclass\\s*=\\s*["'](?:[^"']*\\s)?${cls.replace(/[^\w-]/g, '')}(?:\\s[^"']*)?["'][^>]*>`, 'i').exec(html);
  if (!open) return null;
  const tag = open[1].toLowerCase();
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = open.index + open[0].length;
  let depth = 1;
  for (let t; (t = re.exec(html)) !== null; ) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) return [open.index + open[0].length, t.index];
  }
  return null;
}

function replaceContent(html, cls, inner) {
  const [start, end] = findContent(html, cls);
  return `${html.slice(0, start)}\n${inner}\n${html.slice(end)}`;
}

function normalizeUrl(url) {
  const clean = String(url || '').trim().replace(/^\/*/, '/').replace(/\/*$/, '/');
  return clean === '/' ? '/' : clean;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
