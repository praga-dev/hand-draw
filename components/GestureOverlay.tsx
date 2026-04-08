'use client';

import { Hand } from 'lucide-react';
import type { GestureState } from '@/hooks/useHandGesture';

interface GestureOverlayProps {
  isGestureMode: boolean;
  rightGesture: GestureState;
  isLeftHandOpen: boolean;
  isLoading: boolean;
  error: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onToggle: () => void;
}

const GESTURE_LABELS: Record<GestureState, string> = {
  pinch:      '✦ drawing',
  open_palm:  '✕ erasing',
  pointing:   '◎ pointing',
  fist:       '● fist',
  idle:       '● idle',
  no_hand:    '○ no hand',
};

const GESTURE_COLORS: Record<GestureState, string> = {
  pinch:      '#d4ff3f',
  open_palm:  '#ff5c5c',
  pointing:   '#74c0fc',
  fist:       '#8a8a92',
  idle:       '#8a8a92',
  no_hand:    '#8a8a92',
};

export default function GestureOverlay({
  isGestureMode, rightGesture, isLeftHandOpen, isLoading, error,
  videoRef, overlayCanvasRef, onToggle,
}: GestureOverlayProps) {
  return (
    <>
      {/* Toggle button */}
      <button
        onClick={onToggle}
        aria-label={isGestureMode ? 'Disable gesture mode' : 'Enable gesture mode'}
        aria-pressed={isGestureMode}
        className="fixed bottom-5 left-20 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs uppercase tracking-wider transition-colors duration-180 cursor-pointer"
        style={isGestureMode ? {
          backgroundColor: 'rgba(212,255,63,0.12)',
          color: '#d4ff3f',
          border: '1px solid rgba(212,255,63,0.30)',
        } : {
          color: '#8a8a92',
          border: '1px solid #26262b',
        }}
      >
        <Hand size={14} />
        {isLoading ? 'Loading…' : isGestureMode ? 'Gesture On' : 'Gesture'}
      </button>

      {/* Webcam PiP */}
      {isGestureMode && (
        <div
          className="fixed bottom-20 left-4 z-40 rounded-xl overflow-hidden border border-border-line shadow-lg shadow-black/60"
          style={{ width: 200, height: 150 }}
        >
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
            muted
            playsInline
          />
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0"
            width={200}
            height={150}
            style={{ pointerEvents: 'none' }}
          />

          {/* Gesture badge */}
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
             {isLeftHandOpen && (
              <span
                className="font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full"
                style={{
                  background: 'rgba(14,14,16,0.85)',
                  color: '#cc5de8',
                }}
              >
                🖐 Config Menu
              </span>
             )}
            <span
              className="font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full"
              style={{
                background: 'rgba(14,14,16,0.85)',
                color: GESTURE_COLORS[rightGesture],
              }}
            >
              {GESTURE_LABELS[rightGesture]}
            </span>
          </div>

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-2">
              <p className="font-mono text-[9px] text-red-400 text-center leading-tight">{error}</p>
            </div>
          )}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg-base/80">
              <span className="font-mono text-[9px] text-ink-dim uppercase tracking-widest animate-pulse">loading…</span>
            </div>
          )}
        </div>
      )}

      {/* Gesture hint card */}
      {isGestureMode && !isLoading && !error && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none w-max">
          <div
            className="font-mono text-[10px] text-ink-dim px-4 py-2 rounded-xl flex gap-3 items-center"
            style={{ background: 'rgba(22,22,24,0.92)', border: '1px solid #26262b' }}
          >
            <span style={{ color: '#d4ff3f' }}>Right Pinch = Draw</span>
            <span className="text-border-line">·</span>
            <span style={{ color: '#ff5c5c' }}>Right Open = Erase</span>
            <span className="text-border-line">·</span>
            <span style={{ color: '#cc5de8' }}>Left Open = Menu, Right Pinch = Select</span>
          </div>
        </div>
      )}
    </>
  );
}
