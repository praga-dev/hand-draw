# Canvas — Virtual Whiteboard

A sleek, dark-themed virtual whiteboard for freehand drawing in the browser. No accounts, no backend, no setup — just draw.

> Screenshot: deploy to Vercel and take one from the live URL, then embed here.

## Features

- **Freehand pen drawing** — smooth quadratic-curve strokes, configurable color and width
- **Stroke-level eraser** — removes whole strokes (not pixels), preserving clean undo
- **Color picker** — 8 preset swatches + a native `<input type="color">` for custom colors
- **Brush size slider** — 1 px to 40 px
- **Undo / Redo** — keyboard shortcuts + toolbar buttons, history capped at 50 entries
- **Clear canvas** — confirmation modal so you can't lose work by accident
- **Export as PNG** — saves `canvas-YYYY-MM-DD-HHmm.png` (background-colored, no UI chrome)
- **Dot grid toggle** — optional 28 px grid overlay
- **Fully responsive** — works on desktop, tablet, and mobile (touch + stylus)
- **HiDPI / Retina** — crisp rendering at any pixel density; re-initializes on DPR change

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 |
| Fonts | Fraunces + JetBrains Mono via `next/font/google` |
| Icons | lucide-react |
| State | React `useReducer` for canvas history; `useState` for UI |
| Tests | Vitest + @testing-library/react + happy-dom |

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Testing

```bash
npm test
```

22 unit tests across the reducer, canvas utils, and export module.

## Deployment

Push to GitHub, import on [Vercel](https://vercel.com), done. Zero configuration required.

## Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| Undo | `Ctrl+Z` / `Cmd+Z` |
| Redo | `Ctrl+Shift+Z` / `Cmd+Shift+Z` / `Ctrl+Y` |
| Close modal | `Escape` |

## License

MIT
