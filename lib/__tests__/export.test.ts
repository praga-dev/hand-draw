import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Stroke } from '../types';

// ── Helpers ─────────────────────────────────────────────────────────────────

function makeCtxMock() {
  return {
    scale: vi.fn(),
    fillStyle: '' as string,
    fillRect: vi.fn(),
    strokeStyle: '' as string,
    lineWidth: 0,
    lineCap: '' as string,
    lineJoin: '' as string,
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    quadraticCurveTo: vi.fn(),
    clearRect: vi.fn(),
  };
}

function makeCanvasMock(blobResult: Blob | null) {
  return {
    width: 0,
    height: 0,
    style: { width: '', height: '' },
    getContext: vi.fn(() => makeCtxMock()),
    toBlob: vi.fn((cb: (b: Blob | null) => void) => cb(blobResult)),
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('exportToPng', () => {
  let clickSpy: ReturnType<typeof vi.fn>;
  let origCreateElement: typeof document.createElement;

  beforeEach(() => {
    // Capture the real createElement so we can call it for non-canvas/non-a tags.
    origCreateElement = document.createElement.bind(document);
    clickSpy = vi.fn();

    const blob = new Blob(['png'], { type: 'image/png' });
    const canvasMock = makeCanvasMock(blob);

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') return canvasMock as unknown as HTMLCanvasElement;
      if (tag === 'a')
        return { href: '', download: '', click: clickSpy } as unknown as HTMLAnchorElement;
      return origCreateElement(tag);
    });

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('does not throw on an empty stroke array', async () => {
    const { exportToPng } = await import('../export');
    expect(() => exportToPng([], 800, 600, false)).not.toThrow();
  });

  it('does not throw with populated strokes', async () => {
    const { exportToPng } = await import('../export');
    const strokes: Stroke[] = [
      {
        id: '1',
        tool: 'pen',
        color: '#ffffff',
        size: 4,
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
        ],
      },
    ];
    expect(() => exportToPng(strokes, 800, 600, false)).not.toThrow();
  });

  it('triggers a download (click) when toBlob succeeds', async () => {
    const { exportToPng } = await import('../export');
    exportToPng([], 800, 600, false);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('does nothing when toBlob returns null', async () => {
    // Override the canvas mock to return null from toBlob
    const nullCanvasMock = makeCanvasMock(null);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') return nullCanvasMock as unknown as HTMLCanvasElement;
      if (tag === 'a')
        return { href: '', download: '', click: clickSpy } as unknown as HTMLAnchorElement;
      return origCreateElement(tag);
    });

    const { exportToPng } = await import('../export');
    exportToPng([], 800, 600, false);
    expect(clickSpy).not.toHaveBeenCalled();
  });
});
