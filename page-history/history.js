// page-history/history.js — read a page's past out of git and turn each
// version into readable text, then diff consecutive versions.
//
// Everything here is plain string work over `git log` and `git show`: no
// packages, no network. The text form is deliberately simple — headings, list
// items and paragraphs, one per line — because that is what a reader compares
// when they ask "what changed in this CV?", not the markup around it.

import { execFileSync } from 'node:child_process';

/**
 * Every commit that touched `file`, newest first, following renames.
 * @returns {{commits: Array<{hash, short, date, subject, path}>, shallow: boolean, error?: string}}
 */
export function readHistory(root, file) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  let shallow = false;
  try {
    shallow = git('rev-parse', '--is-shallow-repository').trim() === 'true';
  } catch {
    return { commits: [], shallow, error: 'not a git repository, or git is not installed' };
  }
  // %x1e starts a record, %x1f separates fields; --name-only then prints the
  // file's path *at that commit*, which is what `git show` needs after a rename.
  const out = git('log', '--follow', '--format=%x1e%H%x1f%h%x1f%ad%x1f%s', '--date=short', '--name-only', '--', file);
  const commits = out.split('\x1e').filter(Boolean).map((record) => {
    const [head, ...rest] = record.split('\n');
    const [hash, short, date, subject] = head.split('\x1f');
    const where = rest.map((l) => l.trim()).filter(Boolean).pop() || file;
    return { hash, short, date, subject, path: where };
  });
  for (const c of commits) {
    try { c.source = git('show', `${c.hash}:${c.path}`); } catch { c.source = ''; }
  }
  return { commits, shallow };
}

/**
 * A content file as lines of text: `{k: 'h1'|'h2'|'h3'|'li'|'p', s}`.
 * Frontmatter, comments, scripts, template tags and any element carrying one
 * of `skipClasses` are dropped; HTML and Markdown both flatten to the same shape.
 */
export function toLines(source, skipClasses = []) {
  let s = String(source || '').replace(/\r\n?/g, '\n');
  if (s.startsWith('---\n')) {
    const end = s.indexOf('\n---', 4);
    if (end !== -1) s = s.slice(s.indexOf('\n', end + 1) + 1);
  }
  s = s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '');
  for (const cls of skipClasses) s = removeByClass(s, cls);
  s = s
    .replace(/<h1\b[^>]*>/gi, '\n# ').replace(/<h2\b[^>]*>/gi, '\n## ').replace(/<h[3-6]\b[^>]*>/gi, '\n### ')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<\/(span|a|strong|b|em|i|small|code)>(?=\s*<)/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|section|header|footer|article|aside|ul|ol|li|h[1-6]|tr|table|blockquote|figure|figcaption|dl|dt|dd|nav|main)\b[^>]*>/gi, '\n')
    .replace(/<\/t[dh]>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  s = decode(s)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '');

  const lines = [];
  for (let raw of s.split('\n')) {
    raw = raw.replace(/\s+/g, ' ').trim();
    let k = 'p';
    const h = raw.match(/^(#{1,6})\s+(.*)$/);
    if (h) { k = h[1].length === 1 ? 'h1' : h[1].length === 2 ? 'h2' : 'h3'; raw = h[2]; }
    else if (/^[-*+]\s+/.test(raw)) { k = 'li'; raw = raw.replace(/^[-*+]\s+/, ''); }
    raw = raw.replace(/^[\s·|•—-]+$/, '').trim();
    if (!raw || /^\*+$/.test(raw)) continue;
    const prev = lines[lines.length - 1];
    if (prev && prev.s === raw && prev.k === k) continue;
    lines.push({ k, s: raw });
  }
  return lines;
}

/** Remove every element whose class list contains `cls`, counting nesting of the same tag. */
function removeByClass(html, cls) {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\bclass\\s*=\\s*["'][^"']*\\b${cls.replace(/[^\w-]/g, '')}\\b[^"']*["'][^>]*>`, 'i');
  for (let guard = 0; guard < 500; guard++) {
    const m = open.exec(html);
    if (!m) break;
    const tag = m[1].toLowerCase();
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    re.lastIndex = m.index + m[0].length;
    let depth = 1;
    let end = html.length;
    for (let t; (t = re.exec(html)) !== null; ) {
      if (t[0].endsWith('/>')) continue;
      depth += t[1] ? -1 : 1;
      if (depth === 0) { end = t.index + t[0].length; break; }
    }
    html = html.slice(0, m.index) + html.slice(end);
  }
  return html;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', middot: '·', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©', bull: '•', rarr: '→' };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : all;
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

/**
 * What changed between two versions, as a list a person can read:
 * `{t: '+'|'-', s}` for whole lines, `{t: '~', before, removed, added, after}`
 * where a line was edited in place (only the changed words, with a little context).
 */
export function diffLines(older, newer) {
  const a = older.map((l) => l.s);
  const b = newer.map((l) => l.s);
  const n = a.length;
  const m = b.length;
  const width = m + 1;
  const dp = new Uint16Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * width + j] = a[i] === b[j] ? dp[(i + 1) * width + j + 1] + 1 : Math.max(dp[(i + 1) * width + j], dp[i * width + j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push(['=']); i++; j++; }
    else if (i < n && (j >= m || dp[(i + 1) * width + j] >= dp[i * width + j + 1])) { ops.push(['-', a[i++]]); }
    else { ops.push(['+', b[j++]]); }
  }

  // Pair each run of removals with the additions next to it, so an edited
  // sentence reads as one change instead of a deletion and an insertion.
  const changes = [];
  for (let k = 0; k < ops.length; ) {
    if (ops[k][0] === '=') { k++; continue; }
    const removed = [];
    const added = [];
    while (k < ops.length && ops[k][0] !== '=') (ops[k][0] === '-' ? removed : added).push(ops[k++][1]);
    const used = new Set();
    for (const r of removed) {
      let best = -1;
      let score = 0.4;
      added.forEach((x, idx) => { if (!used.has(idx)) { const sc = similarity(r, x); if (sc > score) { score = sc; best = idx; } } });
      if (best === -1) changes.push({ t: '-', s: r });
      else { used.add(best); changes.push(inline(r, added[best])); }
    }
    added.forEach((x, idx) => { if (!used.has(idx)) changes.push({ t: '+', s: x }); });
  }
  return changes;
}

const words = (s) => s.split(/\s+/).filter(Boolean);

function similarity(x, y) {
  const a = new Set(words(x.toLowerCase()));
  const b = words(y.toLowerCase());
  if (!a.size || !b.length) return 0;
  const shared = b.filter((w) => a.has(w)).length;
  return shared / Math.max(a.size, b.length);
}

/**
 * One edited line, word by word: unchanged runs keep `context` words on each
 * side of a change and fold the rest into "…".
 * @returns {{t: '~', parts: Array<{t: '='|'-'|'+', s: string}>}}
 */
function inline(before, after, context = 6) {
  const a = words(before);
  const b = words(after);
  const n = a.length;
  const m = b.length;
  const width = m + 1;
  const dp = new Uint16Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * width + j] = a[i] === b[j] ? dp[(i + 1) * width + j + 1] + 1 : Math.max(dp[(i + 1) * width + j], dp[i * width + j + 1]);
    }
  }
  const raw = [];
  const push = (t, w) => { const last = raw[raw.length - 1]; if (last && last.t === t) last.w.push(w); else raw.push({ t, w: [w] }); };
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { push('=', a[i]); i++; j++; }
    else if (i < n && (j >= m || dp[(i + 1) * width + j] >= dp[i * width + j + 1])) push('-', a[i++]);
    else push('+', b[j++]);
  }
  const parts = raw.map((run, k) => {
    if (run.t !== '=') return { t: run.t, s: run.w.join(' ') };
    const first = k === 0;
    const last = k === raw.length - 1;
    const w = run.w;
    if (first && w.length > context) return { t: '=', s: `… ${w.slice(-context).join(' ')}` };
    if (last && w.length > context) return { t: '=', s: `${w.slice(0, context).join(' ')} …` };
    if (!first && !last && w.length > context * 2 + 2) return { t: '=', s: `${w.slice(0, context).join(' ')} … ${w.slice(-context).join(' ')}` };
    return { t: '=', s: w.join(' ') };
  });
  return { t: '~', parts };
}
