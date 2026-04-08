'use client';

import { Grid3x3, Trash2, Download } from 'lucide-react';
import type { Action } from '@/lib/types';

interface TopBarProps {
  showGrid: boolean;
  dispatch: React.Dispatch<Action>;
  onClear: () => void;
  onExport: () => void;
}

export default function TopBar({ showGrid, dispatch, onClear, onExport }: TopBarProps) {
  const iconButtonClass = (active?: boolean) =>
    [
      'flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs uppercase tracking-wider transition-colors duration-[180ms] cursor-pointer',
      active
        ? 'text-accent hover:bg-bg-elev2'
        : 'text-ink-dim hover:text-ink-base hover:bg-bg-elev2',
    ].join(' ');

  return (
    <header className="fixed top-0 left-0 right-0 h-14 z-30 flex items-center justify-between px-4 bg-bg-elev border-b border-border-line backdrop-blur-sm">
      {/* Left: Brand mark */}
      <div className="flex items-center gap-2">
        <span className="flex items-center">
          <span className="inline-block w-2 h-2 rounded-full bg-accent mr-2" />
          <span className="font-display italic text-lg text-ink-base">Canvas</span>
        </span>
        <span className="text-border-line select-none">·</span>
        <span className="font-mono text-xs uppercase tracking-widest text-ink-dim">
          virtual whiteboard / v1.0
        </span>
      </div>

      {/* Right: Action buttons */}
      <div className="flex items-center gap-1">
        {/* Grid toggle */}
        <button
          className={iconButtonClass(showGrid)}
          aria-label="Toggle grid"
          aria-pressed={showGrid}
          onClick={() => dispatch({ type: 'TOGGLE_GRID' })}
        >
          <Grid3x3 size={16} />
          Grid
        </button>

        {/* Clear */}
        <button
          className={iconButtonClass()}
          aria-label="Clear canvas"
          onClick={onClear}
        >
          <Trash2 size={16} />
          Clear
        </button>

        {/* Export PNG — primary */}
        <button
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-bg-base font-mono text-xs uppercase tracking-wider hover:opacity-90 transition-opacity duration-[180ms] cursor-pointer"
          aria-label="Export as PNG"
          onClick={onExport}
        >
          <Download size={16} />
          Export PNG
        </button>
      </div>
    </header>
  );
}
