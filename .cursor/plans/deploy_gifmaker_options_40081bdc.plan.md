---
name: Deploy gifmaker options
overview: "This app is already deployable as a standard Next.js site: no backend, no database, no secrets. The one non-negotiable is serving **Cross-Origin-Opener-Policy: same-origin** and **Cross-Origin-Embedder-Policy: require-corp** on HTML (already configured in Next). Vercel is the path of least resistance; Cloudflare and a DigitalOcean droplet work with extra header wiring or a reverse proxy."
todos:
  - id: verify-vercel
    content: Connect repo to Vercel, deploy, verify COOP/COEP on document and test video import
    status: completed
  - id: optional-cloudflare
    content: "If using Cloudflare: pick OpenNext vs static export, mirror COOP/COEP, test ffmpeg"
    status: completed
  - id: optional-do
    content: "If using DO: nginx/Caddy + TLS, reverse proxy to next start or Docker, repeat header + ffmpeg smoke test"
    status: completed
isProject: false
---

# Deploying gifmaker (Vercel, Cloudflare, DigitalOcean)

## Why this app is “easy” to host

- **No server logic**: Processing is WASM/workers in the browser ([`lib/ffmpeg-loader.ts`](lib/ffmpeg-loader.ts), [`lib/gif-encoder.worker.ts`](lib/gif-encoder.worker.ts)). There are no `app/api` routes or DB.
- **Headers are already in the repo**: [`next.config.ts`](next.config.ts) applies COOP/COEP on `/(.*)`. Those headers enable `SharedArrayBuffer` for ffmpeg.wasm; **if they are missing on production**, video import can break.

```mermaid
flowchart LR
  subgraph mustHave [Required on every HTML response]
    COOP[Cross-Origin-Opener-Policy same-origin]
    COEP[Cross-Origin-Embedder-Policy require-corp]
  end
  Browser[Browser] --> mustHave
  mustHave --> App[GIF Maker client]
```

---

## Option A: Vercel (recommended for “just runs”)

**Effort**: Connect GitHub/GitLab → import project → deploy. Usually zero code changes.

- `next build` / Node version: align with Next 16 (Vercel defaults are fine; pin `engines` in `package.json` only if you want strictness).
- **Headers**: Next applies [`headers()`](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers) from [`next.config.ts`](next.config.ts) on Vercel automatically—no `vercel.json` required unless you add redirects/domains.
- **Cost**: Hobby tier is enough for a static-feel app; traffic is mostly CDN + edge.

**What you do**: Push repo, select root `gifmaker` if this lives in a monorepo, run build. Verify in browser DevTools → Network → document response headers include COOP/COEP, then smoke-test “Import video” (ffmpeg path).

---

## Option B: Cloudflare

**Effort**: Medium—depends how you run Next on Cloudflare.

1. **Full Next.js on Workers (SSR)**  
   Use the current **OpenNext for Cloudflare** (or Cloudflare’s documented adapter for your Next major). You must confirm the adapter supports **Next 16** and that **custom headers** from `next.config` are preserved (or duplicate them in `wrangler.toml` / Cloudflare dashboard).

2. **Static export (simplest for Cloudflare Pages)**  
   If you add `output: 'export'` and the app has no features that forbid it (no SSR-only APIs you rely on—this project looks compatible), you can deploy the `out/` folder to **Pages** and supply COOP/COEP via a **[`_headers` file](https://developers.cloudflare.com/pages/configuration/headers/)** (static export does not run `next.config` headers the same way as `next start`—you’d verify and duplicate headers for the static host).

**Caution**: Do not assume Pages “drop-in” works without validating Next 16 + chosen adapter; test ffmpeg after deploy.

---

## Option C: DigitalOcean droplet (many apps on one VM)

**Effort**: Higher ops, maximum control.

- **Single app**: Install Node LTS, clone repo, `npm ci`, `npm run build`, run `next start` (or **Docker** with multi-stage build). Put **Caddy** or **nginx** in front for TLS and reverse proxy.
- **Multiple apps**: One approach is **one origin per subdomain** (e.g. `gifmaker.example.com` → `127.0.0.1:3000`, `otherapp.example.com` → `:3001`). Another is path-based routing (`/gif` → upstream); subdomains are usually simpler for Next `basePath`/assets.
- **Headers**: Set COOP/COEP in **nginx/Caddy** for the `location` that serves your Next app (must apply to document + navigations; copying values from [`next.config.ts`](next.config.ts) is enough).
- **Process management**: **systemd** units, **PM2**, or Docker Compose per app.

**When this wins**: You already pay for a droplet and want many small static/Node apps behind one IP without per-project SaaS billing.

---

## Cross-cutting checks (any host)

| Check | Why |
|--------|-----|
| COOP/COEP on the deployed URL | ffmpeg.wasm / SharedArrayBuffer |
| Video import after deploy | Confirms WASM + cross-origin fetch to unpkg (already using `toBlobURL` in [`lib/ffmpeg-loader.ts`](lib/ffmpeg-loader.ts)) |
| HTTPS | Expected everywhere; Lets Encrypt on DO |

**Env vars**: None required for core functionality unless you add analytics later.

---

## Summary recommendation

- **Fastest path**: **Vercel** with the existing repo—headers already match production needs.
- **Cloudflare**: Good if you standardize on their stack; plan for adapter + header verification (or static export + `_headers`).
- **DigitalOcean**: Best as a **personal multi-app** server with nginx/Caddy + TLS + one Node process per app (or Docker).

No mandatory code changes for Vercel; Cloudflare static path may add `output: 'export'` + `_headers`; DO adds infra files (nginx/Caddy, systemd or Compose) rather than app logic.
