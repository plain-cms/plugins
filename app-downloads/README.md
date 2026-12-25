# app-downloads

For a page about an app, a font, a game or anything else people download or buy. Two plain lists
in the page's frontmatter become:

- a list of **download links**, with the visitor's own system first,
- a list of **prices** with their checkout links (Stripe Payment Links, Paddle, Gumroad, …),
- `SoftwareApplication` data with the prices, for search engines.

Runs in the build and in the browser. The lists are plain HTML from the build, so the page is
complete without JavaScript; the script only changes their order and one button. It makes **no
network calls** and keeps nothing about the visitor.

## Usage

Add `"app-downloads"` to `plugins`, and write the lists in the frontmatter, the parts of a line
separated by `|`:

```markdown
---
title: Lamp
description: A desk lamp for your desktop.
version: 1.2
downloads:
  - Mac | https://files.example/lamp.dmg | macOS 14 or later
  - Windows | https://files.example/lamp.exe | Windows 10 or later
  - Windows on ARM | https://files.example/lamp-arm64.exe
  - Linux | /media/lamp.AppImage
editions:
  - For one person | €39 | All your own computers | https://buy.example/one
  - For a team | €139 | Up to five people | https://buy.example/team
---

A lamp that lights up your desktop.

<!-- downloads -->

<!-- editions -->
```

| List | Parts of a line |
| ---- | --------------- |
| `downloads` | name of the system, address (`https://…`, or a path on this site), note (optional) |
| `editions` | name, price, note (may be empty), checkout address (`https://…`) |

The two comments can also stand in a template. The system is read from the first part of a line:
Mac, Windows, Linux, Android or iPhone/iPad, and Windows or Linux "on ARM". Browsers do not tell an
Intel Mac from an Apple silicon one, so with two Mac files both come first. A line that names none of them is
listed as it is. Prices are whole or have two decimals, with a sign (`€ $ £ ¥`) or a three-letter
currency before them.

A mistake in a line stops the build with the name of the file and what is missing.

On a phone, when there is no file for it, a button offers to send the page to a computer through
the phone's own share sheet.

### Your own markup

A template can also write the lists itself:

```html
{{#each page.appDownloads.files as f}}<a href="{{ f.url }}">{{ f.label }}</a>{{/each}}
{{#each page.appDownloads.editions as e}}<a href="{{ e.url }}">{{ e.label }}, {{ e.price }}</a>{{/each}}
```

`files` have `label`, `url`, `note`, `system`, `event`; `editions` have `label`, `price`, `note`,
`url`, `event`.

### Translated pages

Addresses and prices always come from the original page, so a translation can leave those parts
empty. It needs the same number of lines in the same order, or no list at all:

```markdown
downloads:
  - Mac | | macOS 14 oder neuer
editions:
  - Für eine Person | | Alle deine Computer
```

Prices are written the way each language does it (`39 €` in German). The buttons speak English,
German, Spanish, French, Portuguese and Romanian; add others with `words`.

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `countClicks` | `false` | `true` gives every link a `data-goatcounter-click` name, such as `download-lamp-mac`, for the bundled `goatcounter` plugin. All languages count under the same name. |
| `structuredData` | `true` | `false` leaves out the `SoftwareApplication` data. |
| `words` | `{}` | Your own wording per language: `{ "it": { "buy": "Acquista", "download": "Scarica per {system}", "send": "Invia questa pagina al mio computer" } }`. |

The look is meant to be changed in your theme: `.app-downloads`, `.app-downloads .yours`,
`.app-editions`, `.price`, `.note`, `.app-send`.
