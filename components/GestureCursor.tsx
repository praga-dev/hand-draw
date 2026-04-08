'use client';

type VisualGestureState = 'drawing' | 'erasing' | 'cursor' | 'color_pick' | 'idle' | 'no_hand' | 'pinch' | 'open_palm' | 'pointing' | 'fist' | string;

interface Props {
  gesture: VisualGestureState;
  /** Viewport CSS pixels */
  x: number;
  y: number;
  brushSize: number;
}

// Eraser palm radius in CSS pixels
const ERASE_RADIUS = 48;

export default function GestureCursor({ gesture, x, y, brushSize }: Props) {
  if (gesture === 'no_hand' || gesture === 'idle') return null;

  const base: React.CSSProperties = {
    position: 'fixed',
    pointerEvents: 'none',
    zIndex: 55,
    transform: 'translate(-50%, -50%)',
    left: x,
    top:  y,
  };

  if (gesture === 'drawing') {
    // Small filled lime dot — matches brush size
    const r = Math.max(brushSize, 4);
    return (
      <div style={{
        ...base,
        width: r, height: r,
        borderRadius: '50%',
        background: 'rgba(212,255,63,0.85)',
        boxShadow: '0 0 6px rgba(212,255,63,0.6)',
      }} />
    );
  }

  if (gesture === 'erasing') {
    // Large translucent red circle showing palm erase zone
    const d = ERASE_RADIUS * 2;
    return (
      <div style={{
        ...base,
        width: d, height: d,
        borderRadius: '50%',
        border: '2px solid rgba(255,92,92,0.8)',
        background: 'rgba(255,92,92,0.12)',
      }} />
    );
  }

  if (gesture === 'cursor') {
    // Crosshair
    return (
      <div style={{ ...base, width: 20, height: 20 }}>
        <div style={{
          position: 'absolute', left: '50%', top: 0,
          width: 1.5, height: '100%',
          background: 'rgba(116,192,252,0.8)',
          transform: 'translateX(-50%)',
        }} />
        <div style={{
          position: 'absolute', top: '50%', left: 0,
          height: 1.5, width: '100%',
          background: 'rgba(116,192,252,0.8)',
          transform: 'translateY(-50%)',
        }} />
        <div style={{
          position: 'absolute', left: '50%', top: '50%',
          width: 5, height: 5, borderRadius: '50%',
          background: '#74c0fc',
          transform: 'translate(-50%,-50%)',
        }} />
      </div>
    );
  }

  if (gesture === 'color_pick') {
    // Purple pinch indicator dot
    return (
      <div style={{
        ...base,
        width: 10, height: 10,
        borderRadius: '50%',
        background: '#cc5de8',
        boxShadow: '0 0 8px rgba(204,93,232,0.7)',
      }} />
    );
  }

  return null;
}

export { ERASE_RADIUS };
