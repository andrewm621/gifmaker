# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A browser-based GIF creation tool. **All processing is client-side** — no server logic, no uploads. Uses WebAssembly (ffmpeg), Web Workers (gifenc), and Canvas APIs. The server only serves static assets with required security headers.

## Commands

```bash
npm run dev          # Dev server (Turbopack)
npm run build        # Production build (Next.js SSR)
npm run build:static # Static export to out/ (for Cloudflare Pages, etc.)
npm start            # Serve production build
npm run lint         # ESLint (next/core-web-vitals + next/typescript)
```

No test framework is configured.

## Architecture

### Data Flow

All input sources (images, video/ffmpeg, webcam, screen capture, clipboard paste) produce `Frame` objects (`lib/types.ts`). All output paths (preview canvas, GIF export) consume them. `Frame` is the single shared contract:

```
Input Sources → loadImageAsFrame() → Frame[] (useFrames state)
                                        ├→ Preview (canvas + rAF loop)
                                        └→ Export (normalize → overlays → Worker → gifenc → Blob)
```

### Three Core Hooks (all in `lib/`)

- **useFrames** — Frame[] CRUD, reorder, bulk delay, reverse/duplicate/boomerang
- **usePreview** — requestAnimationFrame loop, speed multiplier, seek, onion skinning. Uses refs (not state) per tick to avoid re-renders
- **useGifExport** — Spawns Web Worker, transfers pixel buffers via transferables, returns result blob

### GIF Encoding Pipeline

Frames → `normalizeFrames()` (pad to same dimensions) → `applyOverlaysToImageData()` (bake text) → `scaleImageData()` → Web Worker → gifenc (`quantize` → `applyPalette` → `writeFrame`) → ArrayBuffer back to main thread → Blob

### Key Technical Constraints

- **COOP/COEP headers are required** for `SharedArrayBuffer` (ffmpeg.wasm). Set via `middleware.ts` (dev/SSR), `vercel.json` (Vercel edge backup), and `public/_headers` (static export/Cloudflare Pages). If these break, video import fails silently.
- **ffmpeg.wasm** is lazy-loaded (~30MB) from `unpkg.com/@ffmpeg/core@0.12.6/dist/umd/`. Singleton pattern — loaded once, reused.
- **TextOverlays** are non-destructive — stored separately from frames, composited only at export time.

### Component Structure

`GifMaker.tsx` is the client-side orchestrator — it owns mode state, lifts preview state, and composes all editors. `Header` and `Footer` are server components. Everything else is `"use client"`.

## Styling

Tailwind CSS v4 with `@theme` tokens in `globals.css`. Dark theme only. Key tokens: `surface-0` through `surface-3` (backgrounds), `accent`/`accent-hover` (purple), `text-primary`/`text-secondary`/`text-muted`, `danger`, `success`.

## Deployment

The app needs a host that serves files with COOP/COEP headers. No env vars required.

- **Vercel**: Push and deploy. Headers from `middleware.ts` + `vercel.json`.
- **Cloudflare Pages**: `npm run build:static`, output dir `out/`. Headers from `public/_headers`.
- **Docker**: `docker build -t gifmaker . && docker run -p 3000:3000 gifmaker`
- **Reverse proxy configs**: See `deploy/nginx.conf.example` and `deploy/Caddyfile.example`.

## Path Aliases

`@/*` maps to the project root (e.g., `@/lib/types`, `@/components/GifMaker`).
