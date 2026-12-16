# Ten a Day

Source for `tenaday.mingxinwang.com` — a small practice site for K–Grade 3
math facts. Hugo site with its own layouts (no theme). Fonts are self-hosted;
the pages make no third-party requests.

## Build locally

```sh
hugo --minify --gc --cleanDestinationDir
python3 -m http.server 8787 --directory public
```

## Cloudflare Pages

Connected to this repository through Cloudflare Pages' Git integration
(same repository as the blog and Small Arcade).

| Setting | Value |
|---|---|
| Project name | `ten-a-day` (checked free on 2026-12-16) |
| Production branch | `main` |
| Root directory | `tenaday-site` |
| Build command | `hugo --minify` (runs inside `tenaday-site/`) |
| Build output directory | `public` (relative to the root directory) |
| Environment variable | `HUGO_VERSION` = `0.147.4` — templates use the Hugo 0.146+ `layouts/_partials/` layout. Cloudflare's v3 build image defaults to Hugo 0.147.7 (fine as is); pinning keeps the build on the locally-tested version |
| Build watch paths | Include `tenaday-site/*`, leave Exclude empty |
| Custom domain | `tenaday.mingxinwang.com` |

Also add `tenaday-site/*` to the Exclude paths of the root blog project (its
Include is `*`), so blog builds do not run on every change here.

In-repo Cloudflare config: `static/_headers` (Hugo copies it to
`public/_headers`) sets security headers, a `'self'`-only Content Security
Policy, and a one-year immutable cache on `/fonts/*`.

Ads are off in v1 (`adsense_pubID` is empty in `hugo.toml`), so there is no
`ads.txt` yet.
