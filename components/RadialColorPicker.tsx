'use client';

import { useEffect, useRef } from 'react';

export const PRESET_COLORS = [
  '#f5f3ee', '#ff5c5c', '#ff9f43', '#ffd43b',
  '#69db7c', '#74c0fc', '#cc5de8', '#f783ac',
];

const COLOR_NAMES: Record<string, string> = {
  '#f5f3ee': 'cream',   '#ff5c5c': 'red',
  '#ff9f43': 'orange',  '#ffd43b': 'yellow',
  '#69db7c': 'green',   '#74c0fc': 'blue',
  '#cc5de8': 'purple',  '#f783ac': 'pink',
};

const RING_RADIUS = 76; // px from origin to swatch center
const SWATCH_R    = 18; // swatch circle radius

interface Props {
  /** Viewport-space CSS pixel origin where the picker is anchored */
  originX: number;
  originY: number;
  /** Current pinch point in viewport pixels — used to determine hover */
  pinchX: number;
  pinchY: number;
  onSelect: (color: string) => void;
}

function swatchPos(i: number, total: number) {
  const angle = (i / total) * Math.PI * 2 - Math.PI / 2; // start at top
  return {
    x: Math.cos(angle) * RING_RADIUS,
    y: Math.sin(angle) * RING_RADIUS,
  };
}

export function closestColor(
  pinchX: number, pinchY: number,
  originX: number, originY: number,
): string {
  let best = PRESET_COLORS[0];
  let bestDist = Infinity;
  const n = PRESET_COLORS.length;
  for (let i = 0; i < n; i++) {
    const pos = swatchPos(i, n);
    const cx = originX + pos.x;
    const cy = originY + pos.y;
    const d = Math.hypot(pinchX - cx, pinchY - cy);
    if (d < bestDist) { bestDist = d; best = PRESET_COLORS[i]; }
  }
  return best;
}

export default function RadialColorPicker({ originX, originY, pinchX, pinchY, onSelect }: Props) {
  // Fire onSelect whenever the hovered color changes — parent calls it once
  // when the pinch is released, but we surface `hoveredColor` via this ref.
  const hoveredRef = useRef<string>(PRESET_COLORS[0]);
  const hovered    = closestColor(pinchX, pinchY, originX, originY);
  hoveredRef.current = hovered;

  const n = PRESET_COLORS.length;

  return (
    <div
      className="fixed z-50 pointer-events-none select-none"
      style={{ left: originX, top: originY, transform: 'translate(-50%,-50%)' }}
    >
      {/* Centre dot */}
      <div
        className="absolute rounded-full"
        style={{
          width: 8, height: 8,
          background: hovered,
          transform: 'translate(-50%,-50%)',
          boxShadow: `0 0 8px ${hovered}`,
        }}
      />

      {/* Swatches */}
      {PRESET_COLORS.map((color, i) => {
        const { x, y } = swatchPos(i, n);
        const isHovered = color === hovered;
        return (
          <div
            key={color}
            aria-label={COLOR_NAMES[color]}
            style={{
              position: 'absolute',
              left: x,
              top:  y,
              width:  isHovered ? SWATCH_R * 2 + 8 : SWATCH_R * 2,
              height: isHovered ? SWATCH_R * 2 + 8 : SWATCH_R * 2,
              borderRadius: '50%',
              background: color,
              transform: 'translate(-50%,-50%)',
              border: isHovered
                ? '2.5px solid #d4ff3f'
                : '2px solid rgba(255,255,255,0.18)',
              boxShadow: isHovered
                ? `0 0 14px ${color}, 0 0 4px #d4ff3f88`
                : `0 2px 6px rgba(0,0,0,0.5)`,
              transition: 'all 100ms ease',
            }}
          />
        );
      })}

      {/* Label for hovered color */}
      <div
        className="absolute font-mono uppercase tracking-widest"
        style={{
          top: RING_RADIUS + SWATCH_R + 8,
          left: 0,
          transform: 'translateX(-50%)',
          fontSize: 9,
          color: hovered,
          whiteSpace: 'nowrap',
          textShadow: '0 1px 4px rgba(0,0,0,0.8)',
        }}
      >
        {COLOR_NAMES[hovered]}
      </div>
    </div>
  );
}
