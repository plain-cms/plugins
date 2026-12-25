// translation-kit — what a translated page needs besides its words (build only).
//
//   Fields      about.fr.md may leave out any field; it takes the original's. Fields named in
//               options.always (per collection) come from the original even when the translation
//               has its own, so that a price or a link has one place where it is written.
//   Data files  data/team.fr.json holds only the words that differ from data/team.json. Every
//               template reads the page's version of it as strings.data.team.
//   Links       strings.links.<slug> is the address of content/pages/<slug>.md in the page's
//               language, or the original's where that page has no translation.
//   Menu        <!-- languages --> in a template becomes a list of links to the other versions
//               of the page. <head> gets an x-default link beside the theme's hreflang links.
//
// `strings` is the one part of a template's context that the engine builds per language, so
// that is where data and links go. A site with one language is left as it is, apart from
// strings.data and strings.links, which then hold the originals.

/** The original with the words of a translation laid over it; lists are matched by position. */
export function overlay(original, words, where = 'the translation') {
  if (words === undefined || words === null) return original;
  if (Array.isArray(original)) {
    if (!Array.isArray(words) || words.length !== original.length) throw new Error(`${where} needs a list of ${original.length}, as in the original (use {} for an entry without words)`);
    return original.map((entry, i) => overlay(entry, words[i], `${where}[${i}]`));
  }
  if (original && typeof original === 'object') {
    if (typeof words !== 'object' || Array.isArray(words)) throw new Error(`${where} needs an object, as in the original`);
    const unknown = Object.keys(words).find((key) => !(key in original));
    if (unknown) throw new Error(`${where}.${unknown} is not in the original`);
    return Object.fromEntries(Object.entries(original).map(([key, value]) => [key, overlay(value, words[key], `${where}.${key}`)]));
  }
  return words;
}

/** Add to a translated item what it leaves out, and what always comes from the original. */
export function inherit(item, original, always = []) {
  const own = new Set(['slug', 'url', 'file', 'collection', 'body', 'language', 'translations', 'draft']); // the engine's
  for (const [field, value] of Object.entries(original)) {
    if (!own.has(field) && (!(field in item) || always.includes(field))) item[field] = value;
  }
  return item;
}

/** "fr" → "Français", in the language itself. */
export function nameOf(code, names = {}) {
  if (names[code]) return names[code];
  try {
    const name = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    return name.charAt(0).toLocaleUpperCase(code) + name.slice(1);
  } catch { return code; }
}

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export default {
  init(site) {
    const { data, config: { site: { language, languages = [] } } } = site;
    const codes = languages.length ? languages : [language];
    const names = Object.keys(data).filter((name) => !/^(strings|navigation|redirects)(\.|$)/.test(name) && !codes.some((code) => name.endsWith(`.${code}`)));
    for (const code of codes) {
      const strings = data[`strings.${code}`] ||= {};
      strings.data = Object.fromEntries(names.map((name) => [name, code === language ? data[name] : overlay(data[name], data[`${name}.${code}`], `data/${name}.${code}.json`)]));
      strings.links = {}; // filled in as the pages come by, before any page is rendered
    }
  },

  transformContent(item, site, options) {
    const { language, languages = [] } = site.config.site, code = item.language || language;
    if (item.collection === 'pages') {
      if (code !== language) site.data[`strings.${code}`].links[item.slug] = item.url;
      else for (const each of languages.length ? languages : [language]) site.data[`strings.${each}`].links[item.slug] ??= item.url;
    }
    if (code === language) return;
    const original = site.collections[item.collection].find((other) => other.slug === item.slug);
    if (original) inherit(item, original, options.always?.[item.collection]);
  },

  renderPage(page, html, site, options) {
    const head = html.slice(0, html.indexOf('</head>'));
    const versions = [...head.matchAll(/<link\b[^>]*\brel="alternate"[^>]*>/g)].map(([tag]) => ({
      tag, code: /\bhreflang="([^"]+)"/.exec(tag)?.[1], url: /\bhref="([^"]+)"/.exec(tag)?.[1],
    })).filter((version) => version.code && version.url);
    const order = site.config.site.languages || [], place = ({ code }) => (order.indexOf(code) + 1) || 99;
    const list = versions.filter((version) => version.code !== 'x-default').sort((a, b) => place(a) - place(b));
    const here = /<html\b[^>]*\blang="([^"]+)"/.exec(head)?.[1];
    const original = list.find((version) => version.code === site.config.site.language);
    if (original && list.length === versions.length) html = html.replace(original.tag, `${original.tag}\n${original.tag.replace(/hreflang="[^"]+"/, 'hreflang="x-default"')}`);
    if (!html.includes('<!-- languages -->')) return html;
    const base = site.config.site.url.replace(/\/$/, '');
    const menu = list.length < 2 ? '' : `<ul class="languages">${list.map(({ code, url }) => {
      const address = url.startsWith(`${base}/`) ? (site.config.site.basePath || '') + url.slice(base.length) : url;
      return `<li><a href="${address}" hreflang="${code}" lang="${code}"${code === here ? ' aria-current="true"' : ''}>${escape(nameOf(code, options.names))}</a></li>`;
    }).join('')}</ul>`;
    return html.replaceAll('<!-- languages -->', () => menu);
  },
};
