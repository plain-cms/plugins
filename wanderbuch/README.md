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

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `data` | `wanderbuch` | Which `data/<name>.json` to read — two booklets on one site need two files. |

## How it behaves

- **No JavaScript needed.** The pages sit side by side and scroll sideways,
  snapping to each page (two at a time on a wide screen, one on a phone); the
  strip takes keyboard focus so arrow keys scroll it. `client.js` only adds
  ← / → buttons and a page count.
- **Its own paper.** The booklet keeps its paper and ink in light and dark
  schemes. Restyle with the `--wb-*` custom properties at the top of
  `client.css`; handwriting uses system fonts only (`--wb-hand-font`).
- **No inline styles,** so it works under a strict Content-Security-Policy:
  tilts and inks are classes.
- **Prints** as a column of pages, without the buttons.
- No network calls, no packages.
