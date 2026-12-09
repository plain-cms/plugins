# wanderbuch

Travelling craftsmen in German-speaking Europe carried a **Wanderbuch**: a small
booklet in which every town and master they worked for wrote the dates and the
trade, and pressed an ink stamp. This plugin draws yours: one page per job,
each with its stamp, behind a cover with your name on it.

Write `[[wanderbuch]]` on a line of its own in any page, and list your jobs in
`data/wanderbuch.json`.

## The data

```json
{
  "owner": "Ada Lovelace",
  "intro": "Travelling craftsmen carried a booklet that every master stamped. This is mine.",
  "entries": [
    { "master": "Analytical Engine Co.", "place": "London, United Kingdom", "from": "1842-09", "to": "1843-07", "trade": "Programmer", "note": "Wrote the first published algorithm.", "stamp": { "top": "AEC" } },
    { "master": "Independent", "place": "Zurich, Switzerland", "from": "2024", "trade": "Consultant", "url": "/about/" }
  ],
  "next": { "text": "The next page is still blank.", "label": "Get in touch", "url": "mailto:you@example.com" }
}
```

Entries go oldest first, the order a booklet fills up.

| Entry field | Meaning |
| ----------- | ------- |
| `master` | Who you worked for. With `url`, it links there. |
| `place` | `"City, Country"`. The city goes on the stamp. |
| `from`, `to` | `YYYY-MM` or `YYYY`. Leave `to` out for the job you are in now. |
| `trade` | Your role. |
| `note` | Optional: one line on what you did there, in the handwriting. |
| `signed` | Optional: who vouches for it — only someone who actually said so. |
| `stamp` | Optional `{ "top", "main", "bottom" }`. Defaults: the master, the city, the years. Shorten a long master here. |
| `ink` | `blue`, `red`, `violet`, `green` or `black`. Default: they take turns. |
| `shape` | `round`, `rect` or `oval`. Default: round and rect take turns. |

| Top-level key | Meaning |
| ------------- | ------- |
| `owner` | The name on the cover and every page. Default: the site title. |
| `title` | The cover's title. Default: `Wanderbuch`. |
| `intro` | Optional line on the cover. |
| `next` | Optional last, empty page: `{ "text", "label", "url", "stamp" }` — a call to action. |
| `heading` | `true` makes the cover's title the page's `<h1>` — for a page that drops its own title and lets the booklet speak. |

## Other languages

The booklet's printed words (Master, Place, Dates, Trade, "12 stamps", the
page count, the button labels) follow the page's language: English, German,
French, Italian, Spanish, Portuguese, Dutch, Romanian and Russian are built in,
and dates are formatted for the language too.

Your own words are translated in `data/wanderbuch.<lang>.json`, used on pages
in that language (`resume.de.md` → `/de/resume/`). Give only what changes:
top-level keys replace the original's, and `entries` are matched **by
position**, each replacing just the fields it lists — dates, stamps and inks
stay in the main file.

```json
{
  "intro": "Wandernde Gesellen trugen ein Büchlein, das jeder Meister stempelte.",
  "entries": [
    { "place": "London, Vereinigtes Königreich", "trade": "Programmiererin" },
    { "master": "Selbstständig", "place": "Zürich, Schweiz", "trade": "Beraterin" }
  ],
  "next": { "text": "Die nächste Seite ist noch leer.", "label": "Kontakt aufnehmen" }
}
```

The stamp's city comes from `place`, so it is translated with it.

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `data` | `wanderbuch` | Which `data/<name>.json` to read — two booklets on one site need two files. |
| `labels` | `{}` | Override printed words per language: `{"de": {"trade": "Beruf"}}`. Keys are in `labels.js`. |

## How it behaves

- **Pages turn like paper.** With JavaScript the booklet shows one spread at
  a time — two pages on a wide screen, one on a phone. Drag a page with the
  mouse or a finger and it bends under the pointer: it folds, its back curls
  over with shading at the fold, and the page beneath shows through. Let go
  past a third of the way, or flick, and it turns; otherwise it settles back.
  ← / → and the arrow keys (with the booklet focused) play the same curl.
  Vertical swipes still scroll the page. With `prefers-reduced-motion`,
  dragging still works but nothing animates by itself.
- **No JavaScript needed.** Without it the pages sit side by side and scroll
  sideways, snapping to each page; the strip takes keyboard focus so arrow
  keys scroll it.
- **Its own paper.** The booklet keeps its paper and ink in light and dark
  schemes. Restyle with the `--wb-*` custom properties at the top of
  `client.css`; handwriting uses system fonts only (`--wb-hand-font`).
- **No inline styles,** so it works under a strict Content-Security-Policy:
  tilts and inks are classes.
- **Prints** as a column of pages, without the buttons.
- No network calls, no packages.
