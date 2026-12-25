# translation-kit

plain translates pages, menus and labels by itself. This plugin adds what a larger site in several
languages runs into next:

- a translated page **takes the fields it leaves out from the original**, and some fields always
  come from there, so a price or a link is written in one place,
- **data files** can be translated, by writing only the words that differ,
- templates get **links to pages in the right language**,
- and a **language menu** that needs no JavaScript.

Runs entirely in the build. No network calls, nothing in the browser.

## Usage

Set `site.languages` as described in plain's own documentation and add `"translation-kit"` to
`plugins`, before plugins that read the fields it fills in:

```json
{
  "site": { "language": "en", "languages": ["en", "fr", "de"] },
  "plugins": ["translation-kit"],
  "pluginOptions": {
    "translation-kit": { "always": { "posts": ["date", "cover"] } }
  }
}
```

### Fields

`about.fr.md` may leave out any field of `about.md`; it takes the original's. The fields named in
`always` come from the original even when the translation has its own. Fields that plain requires
(`title`, and `date` for posts) still have to be in every file, because plain checks them first.

### Data files

`data/team.fr.json` holds only the words that differ from `data/team.json`. Lists go by position;
`{}` stands for an entry without words:

```json
{ "heading": "L’équipe", "people": [{ "role": "Fondatrice" }, {}] }
```

In templates, `strings.data.team` is the file in the page's language (`data.team` stays the
original). A name that is not in the original, or a list of another length, stops the build and
says where.

### Links between pages

`{{ strings.links.about }}` is the address of `content/pages/about.md` in the page's language,
`/fr/about/` on a French page. Where that page has no translation, it is the original's address.

### Language menu

Put this comment in a template, for example in the header of `base.html`:

```html
<!-- languages -->
```

It becomes a list of the versions this page really has, each named in its own language, the current
one marked:

```html
<ul class="languages">
  <li><a href="/about/" hreflang="en" lang="en">English</a></li>
  <li><a href="/fr/about/" hreflang="fr" lang="fr" aria-current="true">Français</a></li>
</ul>
```

On a page with one version it leaves nothing. The menu reads the `hreflang` links that the theme
writes in `<head>`, as every theme that ships with plain does, and adds the `x-default` link that
search engines ask for. Style `.languages` in your theme.

The bundled `language-switcher` plugin makes a menu too. Use one of them.

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `always` | `{}` | Per collection, the fields that always come from the original: `{ "posts": ["date"] }`. |
| `names` | `{}` | Names for the menu, where the usual one doesn't suit you: `{ "pt": "Português (Brasil)" }`. |
