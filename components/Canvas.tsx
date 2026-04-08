'use client';

import { useRef, useEffect, useCallback } from 'react';
import type { WhiteboardState, Action, Point } from '@/lib/types';
import {
  setupHiDPI,
  drawStroke,
  drawGrid,
  eraserHitsStroke,
} from '@/lib/canvas-utils';

interface CanvasProps {
  state: WhiteboardState;
  dispatch: React.Dispatch<Action>;
}

export default function Canvas({ state, dispatch }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const cssWidthRef = useRef(0);
  const cssHeightRef = useRef(0);
  const activePointerIdRef = useRef<number | null>(null);
  const didEraseRef = useRef(false);
  const eraserCursorRef = useRef<HTMLDivElement>(null);
  const eraserPositionedRef = useRef(false);

  // Keep a live ref to state so event handlers never have stale closures.
  // We never store React state inside the drawing loop — only read via ref.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const redraw = useCallback(() => {
    const ctx = ctxRef.current;
    const w = cssWidthRef.current;
    const h = cssHeightRef.current;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    if (stateRef.current.showGrid) drawGrid(ctx, w, h);
    for (const stroke of stateRef.current.strokes) {
      drawStroke(ctx, stroke);
    }
  }, []);

  // Re-render whenever strokes or grid visibility changes.
  useEffect(() => {
    redraw();
  }, [state.strokes, state.showGrid, redraw]);

  // Set up canvas sizing, ResizeObserver (handles resize + rotation),
  // and a matchMedia listener for DPR changes (Retina ↔ non-Retina).
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const setupCanvas = () => {
      const rect = container.getBoundingClientRect();
      cssWidthRef.current = rect.width;
      cssHeightRef.current = rect.height;
      ctxRef.current = setupHiDPI(canvas, rect.width, rect.height);
      redraw();
    };

    setupCanvas();

    // Observe container for size changes (resize, mobile rotation)
    const resizeObserver = new ResizeObserver(setupCanvas);
    resizeObserver.observe(container);

    // Observe DPR changes (dragging between Retina and non-Retina displays).
    // We re-register the media query each time DPR changes so it keeps firing.
    let dprMedia = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    );
    const onDprChange = () => {
      setupCanvas();
      dprMedia.removeEventListener('change', onDprChange);
      dprMedia = window.matchMedia(
        `(resolution: ${window.devicePixelRatio}dppx)`,
      );
      dprMedia.addEventListener('change', onDprChange);
    };
    dprMedia.addEventListener('change', onDprChange);

    return () => {
      resizeObserver.disconnect();
      dprMedia.removeEventListener('change', onDprChange);
    };
  }, [redraw]);

  const getPoint = useCallback((e: PointerEvent): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  // Show/move the eraser cursor overlay; hides when pointer leaves container.
  const updateEraserCursor = useCallback((clientX: number, clientY: number) => {
    if (!eraserCursorRef.current) return;
    eraserCursorRef.current.style.left = clientX + 'px';
    eraserCursorRef.current.style.top = clientY + 'px';
    if (!eraserPositionedRef.current) {
      eraserCursorRef.current.style.visibility = 'visible';
      eraserPositionedRef.current = true;
    }
  }, []);

  const handlePointerDown = useCallback(
    (e: PointerEvent) => {
      if (e.button !== 0) return; // ignore right-click / middle-click
      if (activePointerIdRef.current !== null) return; // only first pointer draws

      activePointerIdRef.current = e.pointerId;
      (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);

      const point = getPoint(e);
      const { tool, strokes, size } = stateRef.current;

      if (tool === 'pen') {
        dispatch({ type: 'START_STROKE', point });
      } else {
        // eraser — check for immediate hit on the down event too
        didEraseRef.current = false;
        const ids = strokes
          .filter((s) => eraserHitsStroke(point, size / 2, s))
          .map((s) => s.id);
        if (ids.length > 0) {
          dispatch({ type: 'ERASE_STROKES', ids });
          didEraseRef.current = true;
        }
      }
    },
    [dispatch, getPoint],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      // Always update eraser cursor position for any pointer movement.
      if (stateRef.current.tool === 'eraser') {
        updateEraserCursor(e.clientX, e.clientY);
      }

      if (activePointerIdRef.current !== e.pointerId) return;

      const point = getPoint(e);
      const { tool, isDrawing, strokes, size } = stateRef.current;

      if (tool === 'pen' && isDrawing) {
        dispatch({ type: 'EXTEND_STROKE', point });
      } else if (tool === 'eraser') {
        const ids = strokes
          .filter((s) => eraserHitsStroke(point, size / 2, s))
          .map((s) => s.id);
        if (ids.length > 0) {
          dispatch({ type: 'ERASE_STROKES', ids });
          didEraseRef.current = true;
        }
      }
    },
    [dispatch, getPoint, updateEraserCursor],
  );

  const commitStroke = useCallback(
    (e: PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      activePointerIdRef.current = null;

      const { tool } = stateRef.current;
      if (tool === 'pen') {
        dispatch({ type: 'END_STROKE' });
      } else if (didEraseRef.current) {
        dispatch({ type: 'COMMIT_ERASE' });
        didEraseRef.current = false;
      }
    },
    [dispatch],
  );

  // Attach all pointer event listeners.
  // NOTE: pointerleave is intentionally NOT used to commit strokes because
  // setPointerCapture keeps delivering events (including pointerup) to this
  // element even when the pointer leaves, so we always get a clean commit.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', commitStroke);
    canvas.addEventListener('pointercancel', commitStroke);

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', commitStroke);
      canvas.removeEventListener('pointercancel', commitStroke);
    };
  }, [handlePointerDown, handlePointerMove, commitStroke]);

  // Hide eraser cursor when pointer leaves the canvas container.
  const handleContainerPointerLeave = useCallback(() => {
    if (eraserCursorRef.current) {
      eraserCursorRef.current.style.visibility = 'hidden';
      eraserPositionedRef.current = false;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      onPointerLeave={handleContainerPointerLeave}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 20%, #1a1a1e 0%, #0e0e10 70%)',
          cursor: state.tool === 'eraser' ? 'none' : 'crosshair',
          touchAction: 'none',
        }}
      />
      {/* Eraser cursor: circle outline that tracks the pointer.
          Starts hidden; made visible on first pointermove over canvas. */}
      {state.tool === 'eraser' && (
        <div
          ref={eraserCursorRef}
          className="fixed pointer-events-none rounded-full border border-ink-dim"
          style={{
            width: state.size,
            height: state.size,
            transform: 'translate(-50%, -50%)',
            visibility: 'hidden',
            zIndex: 50,
          }}
        />
      )}
    </div>
  );
}
