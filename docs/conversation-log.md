# Conversation Log

**Date:** 2026-03-18
**Project:** GIF Maker — browser-based animated GIF creation tool
**Participants:** Andrew Miller + Claude Code (Opus 4.6)

---

## Key Context

- **What this is:** A client-side GIF maker web app intended to live on Andrew's personal website as a public tool people can use. All processing happens in the browser — no server, no uploads, no backend.
- **Workspace:** Part of a multi-project workspace at `/Users/andrewmiller/Projects/`. The parent `CLAUDE.md` defines conventions — this project uses npm (not pnpm), and is independent from the flagship `mainspring` project.
- **Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, gifenc (GIF encoding), @ffmpeg/ffmpeg (video frame extraction), @dnd-kit (drag-and-drop).
- **Starting state:** Empty directory. Everything was built from scratch in this conversation.
- **Final state:** 3,659 lines of TypeScript/TSX across 31 source files. Clean `npm run build` with zero errors.

---

## Goals / Desired Outcomes

- Build a browser-based GIF maker that converts images, video, screen recordings, and webcam captures into animated GIFs
- All processing client-side (WebAssembly + Web Workers) — no server needed
- Clean, modern dark-themed creative tool aesthetic
- Make it website-ready for Andrew's personal site (SEO, PWA, branding)
- Provide intuitive timing controls (the original per-frame ms input was identified as a pain point)

---

## Decisions Made

### Architecture
- **gifenc over gif.js:** gifenc is pure JS (no WASM), works natively in Web Workers, ~1-3s for 24 frames at 480px. Simpler dependency.
- **ffmpeg.wasm lazy-loaded from CDN:** The ~30MB WASM core is NOT bundled. It loads from unpkg on first video upload via dynamic `import()` + singleton pattern. This keeps the initial bundle tiny.
- **COOP/COEP headers enabled globally:** Required for `SharedArrayBuffer` which ffmpeg.wasm needs. Safe because the app is self-contained (no external iframes/resources that would break).
- **Web Worker for GIF encoding:** Encoding runs off the main thread via `new Worker(new URL('./gif-encoder.worker.ts', import.meta.url))`. Frame pixel buffers are transferred (zero-copy) via `postMessage` transferable objects.
- **Lifted `usePreview` hook:** Originally lived inside `PreviewCanvas`. Lifted to `GifMaker` so `PreviewCanvas`, `TimelineEditor`, and `SpeedControls` can all share animation state (`currentIndex`, `elapsedFraction`, `playing`). Prop-drilling chosen over Context for explicit data flow at this app size.

### Timing/Delay UX (the big refactor)
- **Non-destructive preview speed:** The preview speed multiplier (0.25x–4x) only affects the animation loop — it never modifies `Frame.delay` values. Users can experiment freely.
- **Destructive "Apply" actions are explicit:** The Scale/FPS/Duration tabs in SpeedControls require clicking "Apply" to actually mutate frame delays. This separation was a deliberate UX decision.
- **Text overlays are composited at export time only:** Stored as declarative `TextOverlay[]` objects, baked onto `ImageData` right before GIF encoding. Fully non-destructive editing.
- **`DelayPopover` over inline input:** Replaced the tiny `<input type="number">` with a clickable pill that opens a rich popover (slider, steppers, presets, FPS readout). Keeps filmstrip compact while providing a full editing surface.

### Website Readiness
- **PWA manifest without service worker:** Manifest alone enables "Add to Home Screen". Service worker for offline caching deferred since WASM loads from CDN.
- **Server components for Header/Footer:** No `"use client"` needed — they're static, so they render on the server for better performance.

---

## Options Explored

### Option A: Delay Input Improvements (Plan 1 — Implemented)
- **Summary:** Replace raw ms inputs with DelayPopover (slider + presets + FPS readout), add multi-select in filmstrip, keyboard shortcuts, bulk editing
- **Pros:** Direct fix for the "I can't set delays easily" problem. Multi-select is powerful for batch operations.
- **Cons:** Popover positioning at filmstrip edges can overflow (mitigated by centering)

### Option B: Visual Timeline / Rhythm Editor (Plan 2 — Implemented)
- **Summary:** Horizontal bar chart where bar height = frame delay. Drag to adjust. Rhythm patterns (Ease In, Ping Pong, etc.) auto-distribute delays.
- **Pros:** Visual/spatial representation makes relative timing intuitive. Rhythm patterns are a creative superpower.
- **Cons:** More complex interaction model (pointer capture drag). Needs scroll sync with filmstrip for large frame counts.

### Option C: Playback Speed & Scrubbing (Plan 3 — Implemented)
- **Summary:** Preview speed multiplier, frame scrubber, step forward/backward, onion skinning, Scale/FPS/Duration tabs.
- **Pros:** Lets users think in "speed" and "fps" rather than milliseconds. Onion skinning helps with stop-motion timing.
- **Cons:** Two levels of speed control (preview vs. export) could confuse users. Mitigated with "Preview only — does not affect export" label.

### All three plans were implemented. They share foundation code (`use-frames` bulk ops, lifted `usePreview`, `delay-utils`).

---

## Key Insights / Takeaways

- **Pointer capture for drag interactions** (`setPointerCapture`) is more reliable than `mousemove` on `document` — it follows the pointer even outside element bounds, essential for bar-chart drag gestures.
- **`putImageData` ignores `globalAlpha`** — for onion skinning, we draw the previous frame to a temp `OffscreenCanvas` then composite with `drawImage` at reduced opacity.
- **Screen recording uses `setInterval` not `requestAnimationFrame`** — `rAF` throttles to ~0 in background tabs and ties to display refresh rate. `setInterval` keeps ticking at the desired capture FPS.
- **Clipboard API GIF support is inconsistent** — the copy-to-clipboard flow tries `image/gif` first, falls back to PNG conversion via canvas for browsers that don't support GIF as a clipboard MIME type.
- **Tailwind v4 `@theme` directive** replaces `tailwind.config` — custom colors declared as CSS custom properties inside `@theme` become first-class utility classes (e.g., `bg-surface-1`).

---

## Risks / Constraints

- **ffmpeg.wasm CDN dependency:** Video-to-GIF requires loading WASM from `unpkg.com`. If unpkg is down, video import breaks. Could be mitigated by self-hosting the WASM files.
- **No undo/redo yet:** Frame operations (delete, reorder, delay changes) are destructive. A history stack was discussed but not implemented.
- **PWA icons missing:** `icon-192.png` and `icon-512.png` need to be added to `/public/` for the PWA manifest to work fully.
- **Header/Footer have placeholder content:** "Your Name" in Header.tsx and placeholder `href="#"` links in Footer.tsx need to be customized.
- **No automated tests:** No test framework is set up. The app was verified via `npm run build` and manual dev server checks.
- **Memory management:** Object URLs are revoked on frame removal/clear, but extended editing sessions with many frames could accumulate memory. No explicit memory pressure handling.
- **Mobile UX:** Basic responsive CSS is in place (filmstrip padding), but the full editing experience (drag-drop, popovers, timeline drag) hasn't been tested on touch devices.

---

## Open Questions

- [ ] What name/link should replace "Your Name" in the Header?
- [ ] What GitHub repo URL should the Footer link to?
- [ ] Should the app self-host ffmpeg WASM files instead of loading from unpkg CDN?
- [ ] Is undo/redo important enough to implement now?
- [ ] What PWA icons to use? Generate from a logo?
- [ ] Should there be an animated GIF import feature (split existing GIF back into frames)?
- [ ] Should output format options (animated WebP, APNG) be added alongside GIF?
- [ ] Any analytics or usage tracking desired for the public-facing version?

---

## Next Actions (Checklist)

- [ ] Add PWA icons (`icon-192.png`, `icon-512.png`) to `/public/`
- [ ] Customize Header.tsx with real name and link
- [ ] Customize Footer.tsx with real GitHub/contact links
- [ ] Test on mobile devices (touch interactions, responsive layout)
- [ ] Test the full workflow: images → reorder → text overlay → export → preview → download
- [ ] Test video-to-GIF flow (ffmpeg.wasm loading)
- [ ] Test camera capture on various browsers
- [ ] Test screen recording on Chrome, Firefox, Safari
- [ ] Consider adding undo/redo (frame history stack)
- [ ] Consider animated GIF import (split into frames for re-editing)
- [ ] Consider output format options (WebP, APNG)
- [ ] Consider example GIF gallery on the landing page
- [ ] Deploy to personal website
- [ ] Set up proper Open Graph image for social sharing

---

## Important Links / References

- **gifenc:** https://github.com/mattdesl/gifenc — pure JS GIF encoder
- **@ffmpeg/ffmpeg:** https://github.com/ffmpegwasm/ffmpeg.wasm — video processing in browser
- **@dnd-kit:** https://dndkit.com — drag-and-drop toolkit for React
- **Next.js App Router:** https://nextjs.org/docs/app
- **Tailwind CSS v4:** https://tailwindcss.com/docs — uses `@theme` directive instead of config file

---

## Notes / Raw Details Worth Preserving

### Implementation Phases

**Phase 1 — Scaffold + Core (Steps 1-8 from plan)**
Built the entire base app from empty directory: project setup, all components, encoding pipeline, preview loop, drag-drop filmstrip, video-to-GIF via ffmpeg.wasm. Single-session build, clean on first `npm run build`.

**Phase 2 — Timing UX Overhaul (3 parallel plans)**
Three subagent planning workflows explored different angles:
1. Per-frame delay input UX (DelayPopover, multi-select, keyboard shortcuts)
2. Visual timeline / rhythm editor (bar chart, drag-to-adjust, easing patterns)
3. Playback speed & scrubbing (speed multiplier, FPS/duration modes, onion skinning)

Shared foundation was built first (delay-utils, rhythm-patterns, use-frames bulk ops, lifted usePreview), then 3 agents ran in parallel for the independent UI components.

**Phase 3 — Feature Expansion (4 parallel agents)**
Five priority features identified for public-facing tool:
1. GIF preview + copy to clipboard (export refactored to return blob)
2. Reverse/duplicate/boomerang frame manipulation
3. Text overlay system (declarative overlays, baked at export)
4. Camera capture + screen recording (new input sources)
5. Branding + SEO + responsive + PWA

Foundation hooks updated first, then 4 agents ran in parallel for independent feature groups. Final integration wired everything into GifMaker.tsx.

### Key Architecture Pattern: The Frame Pipeline

```
Input Source (images/video/camera/screen)
    ↓
loadImageAsFrame() — scale, extract ImageData, create thumb URL
    ↓
Frame[] state (managed by useFrames hook)
    ↓
usePreview() — rAF loop reads Frame.delay, draws to canvas
    ↓
Export: normalizeFrames() → applyOverlays() → Web Worker → gifenc → Blob
    ↓
Preview/Download/Copy
```

Every input source converges to the same `Frame` object. Every output path reads from the same `Frame[]`. This made it easy to add new input sources (camera, screen) and new output features (preview, clipboard) without changing the core data model.

### File Size Breakdown by Feature Area

| Area | Files | Lines |
|------|-------|-------|
| Core encoding | gif-encoder.ts, worker, gifenc.d.ts, use-gif-export.ts | 261 |
| Frame management | types.ts, canvas-utils.ts, use-frames.ts | 240 |
| Preview/playback | use-preview.ts, PreviewCanvas.tsx | 257 |
| Input sources | ImageUploader, VideoUploader, CameraCapture, ScreenCapture, ffmpeg-loader | 732 |
| Filmstrip/editing | FrameEditor, FrameThumb, DelayPopover | 489 |
| Timing controls | SpeedControls, TimelineEditor, delay-utils, rhythm-patterns | 523 |
| Text overlays | TextOverlayEditor, text-overlay-utils | 408 |
| Export UI | ExportControls, ProgressBar | 282 |
| Layout/branding | GifMaker, SourcePicker, Header, Footer, layout, page | 467 |
| **Total** | **31 files** | **3,659** |
