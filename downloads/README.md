# downloads

How often your app was downloaded, on a **Downloads** screen in the admin: today, yesterday and the last
seven days, a bar per day, then countries, versions, platforms and files. For a site that offers an app:
disk images, installers, Linux packages.

The plugin has two parts:

- `admin.js`, the screen. Nothing is added to your public pages.
- `worker/`, the counter: a small [Cloudflare Worker](https://developers.cloudflare.com/workers/) with a
  [D1](https://developers.cloudflare.com/d1/) database, both in **your** Cloudflare account. It stands in front of
  the host your files are on, passes each file through unchanged and adds one to a total.

You need the download host's domain on Cloudflare. What is behind it does not matter: an R2 bucket, Pages, your
own server.

## What it keeps

One row per UTC day, file, country and kind of visitor (a browser, the app's own updater, a crawler), with two
numbers: started and completed. **No IP address, no user agent, no time of day, no cookie.** So it cannot say how
many *people* downloaded: someone who downloads twice counts twice. If your site has a privacy page, say there
that downloads are counted.

- A download counts when the whole file has gone out. One that breaks off, or is paused and resumed, is only
  "started".
- An app update is a request whose user agent names Sparkle, Squirrel or Electron.
- Crawlers and scripts that name themselves (and requests without a user agent) are counted apart.
- `HEAD` requests, errors and files that are no installer are not counted.

A download never waits for the counter: the count is written after the file, a failing database costs only the
count, and if the Worker throws, Cloudflare serves the file without it.

## Set it up

1. Install the plugin (the admin's **Plugins** screen, or copy this folder to `plugins/downloads/` and add
   `"downloads"` to `plugins`).
2. Copy `plugins/downloads/worker/wrangler.example.toml` to `workers/downloads/wrangler.toml` and fill it in. Keep
   it out of `plugins/downloads/`: an update of the plugin replaces everything there.
3. Make the database and put its id in that file, then make the table and deploy:

   ```sh
   cd workers/downloads
   npx wrangler d1 create example-downloads
   npx wrangler d1 execute example-downloads --remote --file ../../plugins/downloads/worker/schema.sql
   npx wrangler deploy
   ```

4. Name the Worker's address in `site.config.json` and publish:

   ```json
   "services": { "downloads": "https://example-downloads.you.workers.dev" }
   ```

5. Download your app once in a browser, then open **Downloads** in the admin.

To stop counting, delete the Worker (`npx wrangler delete`). The files stay where they are.

## Who can read it

The admin sends the GitHub sign-in you already have to your Worker, which asks `api.github.com` whether it can
push to `ADMIN_REPO`. It keeps a yes in memory for a minute, under a hash, and never stores the token. That is the
plugin's only call to a third party.

## Limits

Cloudflare's free plan runs 100,000 Worker requests a day. Past that, requests to the route fail until the next
UTC day unless the route is set to **fail open**: in the dashboard, the Worker's Settings, Domains & Routes.

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `service` | `"downloads"` | The name under `services` in `site.config.json` whose address the report is read from. |

## Tests

`node --test downloads/worker/`
