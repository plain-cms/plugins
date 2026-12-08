# page-history

Your repository already remembers every version of every page. This plugin
makes that history readable: for each page you list, the build publishes a
timeline of its commits — newest first, with what changed in plain words — and
one page per version showing the page as it stood that day.

It was built for a CV ("My CV, versioned"), but works for any page: a /now page,
a pricing page, a policy, a changelog people should be able to audit.

## Two ways to show it

- **The version bar** (`"bar": true`) — the page itself, versioned. A slim bar
  at the top lists every version; pick one and the page shows that version in
  its real design, with the words that commit added highlighted and the ones it
  removed struck through. This is the one to use for a CV.
- **The timeline** (the default) — a separate page listing every commit and its
  changes as text, beside a plain-text snapshot of the page.

## The version bar

```json
"page-history": {
  "pages": [
    { "page": "pages/cv", "liveUrl": "/resume/", "bar": true, "since": "2026-08-27", "keepFirst": true }
  ]
}
```

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `liveUrl` | the page's URL | The published page that gets the bar (for the `cv` plugin, its `url`). |
| `url` | `<liveUrl>history/` | Where version pages and their data go: `url/<hash>/`, `url/<hash>.json`. |
| `contentClass` | `prose` | The class of the element holding the page's content in your theme. |
| `since` | `""` | First date shown. Set it to when the page's current markup began: older versions would look broken in today's design. |
| `keepFirst` | `false` | Keep the very first version as a plain starting point, even when it is before `since`. |
| `barLabel`, `currentLabel`, `firstLabel` | | Wording in the bar. |

Every version is a real page (`noindex`), so the bar works with JavaScript off;
with it, versions swap in place and the highlights appear. Commits that changed
no visible text are left out of the list. The bar is hidden in print, and on an
old version the `cv` plugin's download button is hidden — it would hand out
today's PDF.

## The timeline

Quick start:

Add `"page-history"` to `"plugins"` in `site.config.json`, then:

```json
"pluginOptions": {
  "page-history": {
    "pages": [
      { "page": "pages/cv", "url": "/resume/history/", "liveUrl": "/resume/", "title": "My CV, versioned" }
    ]
  }
}
```

**CI needs the whole history.** `actions/checkout` fetches one commit by default,
so add `fetch-depth: 0` to it in your deploy workflow. On a shallow clone the
build still succeeds and says so in its log.

## What it publishes

| Path | What |
| ---- | ---- |
| `url` | The timeline, plus a panel showing the page at the selected commit. Added to `sitemap.xml`. |
| `url/<hash>/` | One page per version: what changed, then the full text. `noindex`. |
| `url/versions.json` | Every version's text, for the in-place panel. |

Without JavaScript every commit links to its version page. With it, picking a
commit swaps the panel in place (wide screens only; phones follow the link).

## Options

Set globally, or per entry in `pages` (an entry's own value wins).

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `page` | — | The page to track: `collection/slug`, e.g. `pages/about`. |
| `url` | `<page url>history/` | Where the timeline is published. |
| `liveUrl` | the page's URL | Where "Read the current version" points. |
| `title`, `lede` | `<title> — history`, none | The timeline page's heading and subheading. |
| `fileLabel` | the source file's name | Label on the snapshot panel. |
| `since` | `""` | Only show commits on or after this date (`YYYY-MM-DD`). |
| `skipClasses` | `[]` | Elements with these classes are left out of the text, e.g. `print-only` duplicates. |
| `maxChanges` | `6` | Changes listed per commit on the timeline; the version page lists all. |
| `hideUnchanged` | `false` | Hide commits that changed no visible text (styling, frontmatter). |
| `hideCommits` | `[]` | Short hashes to leave out entirely. |
| `subjectPattern` | `""` | A regex removed from every commit subject, e.g. `^(?:page|cv): `. |
| `subjects` | `{}` | Rewrite one commit's subject: `{"0403fbb": "German A2 completed"}`. |
| `commitUrl` | `""` | Link each hash, e.g. `https://github.com/you/site/commit/{hash}`. |

## How it reads a version

Each version is `git show <commit>:<path>` (renames followed), reduced to text:
frontmatter, comments, scripts and template tags dropped; headings, list items
and paragraphs kept one per line. Consecutive versions are diffed line by line,
and an edited line is diffed word by word, so a changed number shows as the
number, not as a rewritten paragraph.

**Everything you ever committed to the page becomes public.** Read the timeline
before you deploy, and use `since`, `hideCommits` or `subjects` to trim it.

No packages, no network: `git` on the build machine is the only requirement.
