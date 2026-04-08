'use client';

import { useReducer, useEffect, useState, useCallback, useRef } from 'react';
import { reducer, initialState } from '@/lib/whiteboard-reducer';
import Canvas from './Canvas';
import Toolbar from './Toolbar';
import TopBar from './TopBar';
import BottomBar from './BottomBar';
import ConfirmModal from './ConfirmModal';
import GestureOverlay from './GestureOverlay';
import GestureCursor from './GestureCursor';
import ConfigRingMenu, { getConfigHover } from './ConfigRingMenu';
import { exportToPng } from '@/lib/export';
import { useHandGesture } from '@/hooks/useHandGesture';
import { eraserHitsStroke } from '@/lib/canvas-utils';

const ERASE_PALM_RADIUS = 48; // must match GestureCursor

export default function Whiteboard() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const canUndo = state.historyIndex >= 0;
  const canRedo = state.historyIndex < state.history.length - 1;

  // ── Gesture hook ─────────────────────────────────────────────────────────────
  const {
    isGestureMode,
    rightGesture, rightFingertip, rightPalmCenter, rightPinchMidpoint,
    isLeftHandOpen, leftPalmCenter,
    videoRef, overlayCanvasRef,
    toggleGestureMode,
    error: gestureError,
    isLoading: gestureLoading,
  } = useHandGesture();

  // Container size (safe: only written inside useEffect)
  const containerSizeRef = useRef({ w: 0, h: 0 });
  useEffect(() => {
    const update = () => {
      containerSizeRef.current = { w: window.innerWidth, h: window.innerHeight };
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Viewport-space pixels for the active cursor point
  const toPx = useCallback((nx: number, ny: number) => ({
    x: nx * containerSizeRef.current.w,
    y: ny * containerSizeRef.current.h,
  }), []);

  // ── Prev-gesture tracking ────────────────────────────────────────────────────
  const prevRightGestureRef = useRef(rightGesture);
  const erasingRef          = useRef(false); // did we erase anything this drag?

  // State for the config ring menu
  const prevIsLeftHandOpen     = useRef(isLeftHandOpen);
  const leftMenuAnchorRef      = useRef<{ x: number; y: number } | null>(null);
  const hoveredConfigRef       = useRef<{ type: 'color' | 'size' | null; value: string | number }>({ type: null, value: '' });

  // ── Gesture → drawing / erasing / config ──────────────────────────────────────
  useEffect(() => {
    if (!isGestureMode) return;

    const prevR = prevRightGestureRef.current;
    const currR = rightGesture;
    prevRightGestureRef.current = currR;

    const prevL = prevIsLeftHandOpen.current;
    const currL = isLeftHandOpen;
    prevIsLeftHandOpen.current = currL;

    // ── LEFT HAND CONFIG MENU ────────────────────────────────────────────────
    if (currL && !prevL) {
      // Menu just opened, anchor it to current left hand position (if available) or centre screen
      if (leftPalmCenter) {
        leftMenuAnchorRef.current = toPx(leftPalmCenter.x, leftPalmCenter.y);
      } else {
        leftMenuAnchorRef.current = { x: containerSizeRef.current.w / 2, y: containerSizeRef.current.h / 2 };
      }
      hoveredConfigRef.current = { type: null, value: '' }; 
    } else if (!currL && prevL) {
      // Menu just closed
      leftMenuAnchorRef.current = null;
    }

    if (currL) {
      // While config menu is open, right hand handles pointing and pinching to select. Do not draw or erase.
      if (currR === 'pinch') {
        let px = null;
        if (rightPinchMidpoint) px = toPx(rightPinchMidpoint.x, rightPinchMidpoint.y);
        else if (rightFingertip) px = toPx(rightFingertip.x, rightFingertip.y);

        if (px && leftMenuAnchorRef.current) {
          const hover = getConfigHover(px.x, px.y, leftMenuAnchorRef.current.x, leftMenuAnchorRef.current.y);
          if (hover.type === 'color' && typeof hover.value === 'string') {
            if (state.color !== hover.value) dispatch({ type: 'SET_COLOR', color: hover.value });
          } else if (hover.type === 'size' && typeof hover.value === 'number') {
            if (state.size !== hover.value) dispatch({ type: 'SET_SIZE', size: hover.value });
          }
        }
      }
      return; 
    }

    // ── DRAWING (right pinch) ──────────────────────────────────────────────────
    if (currR === 'pinch' && rightPinchMidpoint) {
      const point = toPx(rightPinchMidpoint.x, rightPinchMidpoint.y);
      if (prevR !== 'pinch') {
        dispatch({ type: 'START_STROKE', point });
      } else {
        dispatch({ type: 'EXTEND_STROKE', point });
      }
    } else if (prevR === 'pinch' && currR !== 'pinch') {
      dispatch({ type: 'END_STROKE' });
    }

    // ── ERASING (right open palm) ────────────────────────────────────────────────
    if (currR === 'open_palm' && rightPalmCenter) {
      const px = toPx(rightPalmCenter.x, rightPalmCenter.y);
      const radiusNorm = ERASE_PALM_RADIUS / containerSizeRef.current.w
        * containerSizeRef.current.w; // = ERASE_PALM_RADIUS px
      const hits = state.strokes
        .filter(s => eraserHitsStroke(px, radiusNorm, s))
        .map(s => s.id);
      if (hits.length > 0) {
        dispatch({ type: 'ERASE_STROKES', ids: hits });
        erasingRef.current = true;
      }
    } else if (prevR === 'open_palm' && currR !== 'open_palm') {
      if (erasingRef.current) {
        dispatch({ type: 'COMMIT_ERASE' });
        erasingRef.current = false;
      }
    }

  }, [rightGesture, rightPinchMidpoint, rightPalmCenter, isLeftHandOpen, leftPalmCenter, isGestureMode, toPx, state.strokes]);

  // Commit open stroke if gesture mode is toggled off
  useEffect(() => {
    if (!isGestureMode && state.isDrawing) dispatch({ type: 'END_STROKE' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGestureMode]);

  // ── Compute viewport cursor position for Visuals ────────────────────────────
  let cursorX = 0, cursorY = 0;
  let visualGestureState: string = rightGesture; // pass mapped state to GestureCursor

  if (isLeftHandOpen) {
    visualGestureState = 'color_pick'; // use purple dot for config mode
    if (rightFingertip) {
      const p = toPx(rightFingertip.x, rightFingertip.y);
      cursorX = p.x; cursorY = p.y;
    } else if (rightPinchMidpoint) {
      const p = toPx(rightPinchMidpoint.x, rightPinchMidpoint.y);
      cursorX = p.x; cursorY = p.y;
    }
  } else {
    if (rightGesture === 'pinch' && rightPinchMidpoint) {
      visualGestureState = 'drawing';
      const p = toPx(rightPinchMidpoint.x, rightPinchMidpoint.y);
      cursorX = p.x; cursorY = p.y;
    } else if (rightGesture === 'open_palm' && rightPalmCenter) {
      visualGestureState = 'erasing';
      const p = toPx(rightPalmCenter.x, rightPalmCenter.y);
      cursorX = p.x; cursorY = p.y;
    } else if (rightGesture === 'pointing' && rightFingertip) {
      visualGestureState = 'cursor';
      const p = toPx(rightFingertip.x, rightFingertip.y);
      cursorX = p.x; cursorY = p.y;
    }
  }

  // ── Config Menu specific callbacks ──────────────────────────────────────────
  const handleConfigHoverChange = useCallback((type: 'color' | 'size' | null, value: string | number) => {
    hoveredConfigRef.current = { type, value };
  }, []);

  // ── Standard handlers ────────────────────────────────────────────────────────
  const handleClearRequest  = useCallback(() => setShowConfirmModal(true), []);
  const handleClearConfirm  = useCallback(() => { dispatch({ type: 'CLEAR' }); setShowConfirmModal(false); }, []);
  const handleClearCancel   = useCallback(() => setShowConfirmModal(false), []);
  const handleExport        = useCallback(() => {
    exportToPng(state.strokes, window.innerWidth, window.innerHeight, state.showGrid);
  }, [state.strokes, state.showGrid]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (showConfirmModal) setShowConfirmModal(false); return; }
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'z' && mod && !e.shiftKey) { e.preventDefault(); dispatch({ type: 'UNDO' }); }
      else if ((e.key === 'z' && mod && e.shiftKey) || (e.key === 'y' && e.ctrlKey)) {
        e.preventDefault(); dispatch({ type: 'REDO' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showConfirmModal]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas state={state} dispatch={dispatch} />

      <TopBar showGrid={state.showGrid} dispatch={dispatch} onClear={handleClearRequest} onExport={handleExport} />
      <Toolbar tool={state.tool} canUndo={canUndo} canRedo={canRedo} dispatch={dispatch} />
      <BottomBar color={state.color} size={state.size} dispatch={dispatch} />

      <GestureOverlay
        isGestureMode={isGestureMode} rightGesture={rightGesture} isLeftHandOpen={isLeftHandOpen}
        isLoading={gestureLoading} error={gestureError}
        videoRef={videoRef} overlayCanvasRef={overlayCanvasRef}
        onToggle={toggleGestureMode}
      />

      {/* Gesture cursor overlay */}
      {isGestureMode && (
        <GestureCursor gesture={visualGestureState as any} x={cursorX} y={cursorY} brushSize={state.size} />
      )}

      {/* Config Ring Menu — shown while left hand is open */}
      {isGestureMode && isLeftHandOpen && leftMenuAnchorRef.current && (
        <ConfigRingMenu
          originX={leftMenuAnchorRef.current.x}
          originY={leftMenuAnchorRef.current.y}
          cursorX={cursorX}
          cursorY={cursorY}
          onHoverChange={handleConfigHoverChange}
        />
      )}

      {/* Status corner */}
      <div className="fixed bottom-5 right-5 z-30 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-dim select-none pointer-events-none">
        <span className="text-accent">●</span>
        <span>
          {isGestureMode ? (isLeftHandOpen ? 'config menu' : rightGesture) : state.isDrawing ? 'drawing' : 'ready'}
          {' · '}{state.tool}{' · '}{state.size}px
        </span>
      </div>

      {showConfirmModal && (
        <ConfirmModal onConfirm={handleClearConfirm} onCancel={handleClearCancel} />
      )}
    </div>
  );
}
