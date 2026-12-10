# thiago.von: personal portfolio

My personal website: an animated neural-network intro, a one-page portfolio, and a private dashboard showing
who opened the links I send with job applications.

**Stack:** plain HTML, CSS and JavaScript (no framework, no build step) · Cloudflare Pages · Pages Functions
(serverless) · Cloudflare D1 (SQLite).

## How it works

```
index.html          intro screen (canvas animation, goes to the portfolio after ~3.5 s)
portfolio.html      the portfolio itself
admin.html          private dashboard (password protected through the API)
privacy.html        what is recorded and why
assets/             CSS, JavaScript, favicon, CV
functions/api/
  track.js          POST /api/track  → stores one visit in D1
  visits.js         GET  /api/visits → lists visits (needs the ADMIN_TOKEN)
schema.sql          D1 table
_headers            security headers, noindex for /admin
```

Each visit stores the time, page, `?ref=` tag, referring site, approximate location and network
(from Cloudflare's `request.cf`), and device/browser/OS. **No IP addresses and no cookies are stored**,
and visits older than 180 days are deleted automatically.

### Tracked links
In `/admin`, type a company name to get a link such as `https://<site>/?ref=ifood-genai`.
Visits from that link show up grouped under that tag.

## Deploy (Cloudflare Pages, free plan)

1. **Workers & Pages → Create → Pages → Connect to Git**, pick this repository.
   Framework preset: *None* · Build command: *(empty)* · Build output directory: `/`.
2. **Storage & Databases → D1 → Create database** named `portfolio-db`.
   Open its **Console** tab, paste `schema.sql` and run it.
3. In the Pages project: **Settings → Bindings → Add → D1 database**. Variable name `DB`, database `portfolio-db`.
4. **Settings → Variables and Secrets → Add**. Type *Secret*, name `ADMIN_TOKEN`, value a long password.
5. **Deployments → Retry deployment** (bindings only apply to new deployments).
6. Open `https://<project>.pages.dev/admin`, log in, and tick *"don't count this browser"*.

## Run locally

```bash
npm i -g wrangler
wrangler d1 execute portfolio-db --local --file=schema.sql   # needs a wrangler.toml with the D1 binding
echo 'ADMIN_TOKEN="dev"' > .dev.vars
wrangler pages dev .
```
