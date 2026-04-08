'use client';

import { useRef, useEffect } from 'react';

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

export const PRESET_SIZES = [2, 6, 12, 24, 40];

const OUTER_RING = 85; 
const INNER_RING = 45;
const SWATCH_R = 18;
const MIN_ACTIVATION_DIST = 15;

interface Props {
  originX: number;
  originY: number;
  cursorX: number;
  cursorY: number;
  onHoverChange: (type: 'color' | 'size' | null, value: string | number) => void;
}

export function getConfigHover(
  cursorX: number, cursorY: number,
  originX: number, originY: number
): { type: 'color' | 'size' | null; value: string | number; dist: number } {
  let bestDist = Infinity;
  let bestType: 'color' | 'size' | null = null;
  let bestValue: string | number = '';

  const cx = cursorX - originX;
  const cy = cursorY - originY;
  const pointerDist = Math.hypot(cx, cy);

  if (pointerDist < MIN_ACTIVATION_DIST) return { type: null, value: '', dist: Infinity };

  // Check sizes (inner ring)
  const nSizes = PRESET_SIZES.length;
  for (let i = 0; i < nSizes; i++) {
    const angle = (i / nSizes) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle) * INNER_RING;
    const py = Math.sin(angle) * INNER_RING;
    const d = Math.hypot(cx - px, cy - py);
    if (d < bestDist) { bestDist = d; bestType = 'size'; bestValue = PRESET_SIZES[i]; }
  }

  // Check colors (outer ring)
  const nColors = PRESET_COLORS.length;
  for (let i = 0; i < nColors; i++) {
    const angle = (i / nColors) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle) * OUTER_RING;
    const py = Math.sin(angle) * OUTER_RING;
    const d = Math.hypot(cx - px, cy - py);
    if (d < bestDist) { bestDist = d; bestType = 'color'; bestValue = PRESET_COLORS[i]; }
  }

  return { type: bestType, value: bestValue, dist: bestDist };
}

export default function ConfigRingMenu({ originX, originY, cursorX, cursorY, onHoverChange }: Props) {
  const hoverResult = getConfigHover(cursorX, cursorY, originX, originY);
  
  // To avoid rapid re-renders we track the last emitted hover via ref, only firing changes (this is better done in the parent, but we do it here too).
  const lastHoverText = useRef(`${hoverResult.type}:${hoverResult.value}`);
  
  useEffect(() => {
    const text = `${hoverResult.type}:${hoverResult.value}`;
    if (lastHoverText.current !== text && hoverResult.type) {
      lastHoverText.current = text;
      onHoverChange(hoverResult.type, hoverResult.value);
    }
  }, [hoverResult.type, hoverResult.value, onHoverChange]);

  const nColors = PRESET_COLORS.length;
  const nSizes = PRESET_SIZES.length;

  return (
    <div
      className="fixed z-50 pointer-events-none select-none drop-shadow-2xl"
      style={{ left: originX, top: originY, transform: 'translate(-50%,-50%)' }}
    >
      {/* Centre anchor dot */}
      <div className="absolute w-2 h-2 bg-ink-dim rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-lg" />

      {/* Connection line to cursor */}
      <svg className="absolute overflow-visible left-0 top-0 pointer-events-none" style={{ zIndex: -1 }}>
        <line x1={0} y1={0} x2={cursorX - originX} y2={cursorY - originY} stroke="rgba(255,255,255,0.2)" strokeWidth={2} strokeDasharray="4 4" />
      </svg>

      {/* Colors Outer Ring */}
      {PRESET_COLORS.map((color, i) => {
        const angle = (i / nColors) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * OUTER_RING;
        const y = Math.sin(angle) * OUTER_RING;
        const isHovered = hoverResult.type === 'color' && hoverResult.value === color;
        
        return (
          <div
            key={color}
            style={{
              position: 'absolute',
              left: x, top: y,
              width: isHovered ? SWATCH_R * 2 + 8 : SWATCH_R * 2,
              height: isHovered ? SWATCH_R * 2 + 8 : SWATCH_R * 2,
              borderRadius: '50%',
              background: color,
              transform: 'translate(-50%,-50%)',
              border: isHovered ? '2.5px solid #d4ff3f' : '2px solid rgba(255,255,255,0.18)',
              boxShadow: isHovered ? `0 0 14px ${color}, 0 0 4px #d4ff3f88` : `0 2px 6px rgba(0,0,0,0.5)`,
              transition: 'all 100ms ease',
            }}
          >
            {isHovered && (
               <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono uppercase tracking-widest text-[9px] text-white whitespace-nowrap drop-shadow-md">
                 {COLOR_NAMES[color]}
               </div>
            )}
          </div>
        );
      })}

      {/* Sizes Inner Ring */}
      {PRESET_SIZES.map((s, i) => {
        const angle = (i / nSizes) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * INNER_RING;
        const y = Math.sin(angle) * INNER_RING;
        const isHovered = hoverResult.type === 'size' && hoverResult.value === s;

        return (
          <div
            key={`size-${s}`}
            style={{
              position: 'absolute',
              left: x, top: y,
              width: isHovered ? SWATCH_R * 2 + 4 : SWATCH_R * 2,
              height: isHovered ? SWATCH_R * 2 + 4 : SWATCH_R * 2,
              borderRadius: '50%',
              background: '#2c2c30', // bg-bg-elev like
              transform: 'translate(-50%,-50%)',
              border: isHovered ? '2px solid #74c0fc' : '1px solid rgba(255,255,255,0.1)',
              boxShadow: isHovered ? `0 0 12px #74c0fc88` : `0 2px 4px rgba(0,0,0,0.5)`,
              transition: 'all 100ms ease',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
             {/* Visual representation of size */}
             <div style={{ width: s > 20 ? 16 : s, height: s > 20 ? 16 : s, borderRadius: '50%', background: '#fff' }} />
             {isHovered && (
               <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-white whitespace-nowrap drop-shadow-md">
                 {s}px
               </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
