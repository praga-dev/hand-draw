import type { Stroke } from './types';
import { drawStroke, drawGrid } from './canvas-utils';

/**
 * Exports the current canvas as a PNG file download.
 * Uses an offscreen canvas so the toolbar/overlays are never included.
 * Filename: canvas-YYYY-MM-DD-HHmm.png (no spaces or colons — Windows-safe).
 */
export function exportToPng(
  strokes: Stroke[],
  width: number,
  height: number,
  showGrid: boolean,
): void {
  const offscreen = document.createElement('canvas');
  const dpr = window.devicePixelRatio || 1;
  offscreen.width = width * dpr;
  offscreen.height = height * dpr;

  const ctx = offscreen.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  // Fill with the canvas background colour so empty exports aren't transparent
  ctx.fillStyle = '#0e0e10';
  ctx.fillRect(0, 0, width, height);

  if (showGrid) {
    drawGrid(ctx, width, height);
  }

  for (const stroke of strokes) {
    drawStroke(ctx, stroke);
  }

  offscreen.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const filename = [
      'canvas',
      `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      `${pad(now.getHours())}${pad(now.getMinutes())}`,
    ].join('-') + '.png';

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();

    // Revoke the object URL after a short delay to allow the download to start
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }, 'image/png');
}
