'use client';

import React from 'react';
import type { Action } from '@/lib/types';

const PRESET_COLORS = [
  '#f5f3ee',
  '#ff5c5c',
  '#ff9f43',
  '#ffd43b',
  '#69db7c',
  '#74c0fc',
  '#cc5de8',
  '#f783ac',
];

const COLOR_NAMES: Record<string, string> = {
  '#f5f3ee': 'white',
  '#ff5c5c': 'red',
  '#ff9f43': 'orange',
  '#ffd43b': 'yellow',
  '#69db7c': 'green',
  '#74c0fc': 'blue',
  '#cc5de8': 'purple',
  '#f783ac': 'pink',
};

interface BottomBarProps {
  color: string;
  size: number;
  dispatch: React.Dispatch<Action>;
}

export default function BottomBar({ color, size, dispatch }: BottomBarProps) {
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 bg-bg-elev border border-border-line rounded-2xl px-4 py-3 shadow-lg shadow-black/50">
      {/* Color swatches */}
      {PRESET_COLORS.map((preset) => {
        const isActive = color.toLowerCase() === preset.toLowerCase();
        return (
          <button
            key={preset}
            aria-label={`Color ${COLOR_NAMES[preset] ?? preset}`}
            onClick={() => dispatch({ type: 'SET_COLOR', color: preset })}
            className={[
              'w-6 h-6 rounded-full border-2 transition-transform duration-150 hover:scale-110',
              isActive
                ? 'border-accent scale-110 outline-dashed outline-1 outline-accent/60 outline-offset-2'
                : 'border-transparent',
            ].join(' ')}
            style={{ backgroundColor: preset }}
          />
        );
      })}

      {/* Custom color input */}
      <input
        type="color"
        value={color}
        onChange={(e) => dispatch({ type: 'SET_COLOR', color: e.target.value })}
        aria-label="Custom color"
        className="w-6 h-6 rounded-full cursor-pointer border-0 p-0 bg-transparent"
        style={{ WebkitAppearance: 'none' }}
      />

      {/* Divider */}
      <div className="w-px h-6 bg-border-line mx-1" aria-hidden="true" />

      {/* Brush size slider */}
      <input
        type="range"
        min={1}
        max={40}
        step={1}
        value={size}
        onChange={(e) => dispatch({ type: 'SET_SIZE', size: Number(e.target.value) })}
        aria-label="Brush size"
        className="w-28 accent-accent"
      />

      {/* Size label */}
      <span className="font-mono text-xs text-ink-dim min-w-8 text-right">
        {size}px
      </span>
    </div>
  );
}
