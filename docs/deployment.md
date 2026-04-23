# Deployment

All processing stays in the browser. You only need a host that serves the built app with **COOP/COEP** headers so ffmpeg.wasm can use `SharedArrayBuffer`.

| Host | Mechanism |
|------|-----------|
| Vercel | [`middleware.ts`](../middleware.ts) + [`vercel.json`](../vercel.json) |
| Cloudflare Pages | [`public/_headers`](../public/_headers) on static output (`npm run build:static`; middleware is not run for static export) |
| Self-hosted (Docker, nginx, Caddy) | [`middleware.ts`](../middleware.ts) with `next start`, or set the same headers on the reverse proxy ([`deploy/`](../deploy/)) |

## Smoke test (any host)

1. Open DevTools → Network → select the **document** for `/`.
2. Confirm response headers include `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`.
3. In the app, use **Import video** and confirm frames extract (ffmpeg path).

## Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. In [Vercel](https://vercel.com), **Add New Project** → import the repo. If the repo is a monorepo, set **Root Directory** to `gifmaker` (or this project folder).
3. Build defaults: **Build Command** `npm run build`, **Output** (Next.js default—no change).
4. Deploy. COOP/COEP come from `middleware.ts` and `vercel.json`.

No environment variables are required for core functionality.

## Cloudflare Pages (static export)

Use the static export build so Pages serves files from `out/` with [`public/_headers`](../public/_headers) copied into the output.

- **Build command:** `npm run build:static`
- **Build output directory:** `out`

Connect the repo in Cloudflare Pages and set those values. After deploy, run the smoke test above.

**Note:** Full Next.js on Cloudflare Workers (SSR) via OpenNext is an alternative; if you use it, ensure the same COOP/COEP headers are applied (wrangler/dashboard or adapter config).

## DigitalOcean / VPS (Docker + reverse proxy)

### Option 1: Docker

From the project root:

```bash
docker build -t gifmaker .
docker run -p 3000:3000 gifmaker
```

Then put nginx or Caddy in front for TLS and optionally merge headers (see `deploy/` examples).

### Option 2: Node on the host

```bash
npm ci
npm run build
NODE_ENV=production npm start
```

Bind to `127.0.0.1:3000` and reverse-proxy with TLS. `next start` applies COOP/COEP via [`middleware.ts`](../middleware.ts); you can still add the same headers on nginx/Caddy for defense in depth.

### Multiple apps on one droplet

Use one subdomain per app (e.g. `gifmaker.example.com` → `127.0.0.1:3000`, another app → `:3001`). See [`deploy/nginx.conf.example`](../deploy/nginx.conf.example) and [`deploy/Caddyfile.example`](../deploy/Caddyfile.example).
