'use client';

import { Pencil, Eraser, Undo2, Redo2 } from 'lucide-react';
import type { Action } from '@/lib/types';

interface ToolbarProps {
  tool: 'pen' | 'eraser';
  canUndo: boolean;
  canRedo: boolean;
  dispatch: React.Dispatch<Action>;
}

export default function Toolbar({ tool, canUndo, canRedo, dispatch }: ToolbarProps) {
  const activeTool = (t: 'pen' | 'eraser') => tool === t;

  const toolButtonClass = (active: boolean) =>
    [
      'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-[180ms] cursor-pointer',
      active
        ? 'text-accent border'
        : 'bg-transparent text-ink-dim hover:bg-bg-elev2 hover:text-ink-base',
    ].join(' ');

  const actionButtonClass = (disabled: boolean) =>
    [
      'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-[180ms]',
      disabled
        ? 'opacity-30 pointer-events-none text-ink-dim'
        : 'bg-transparent text-ink-dim hover:bg-bg-elev2 hover:text-ink-base cursor-pointer',
    ].join(' ');

  return (
    <div
      className="fixed left-4 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center gap-1 px-1.5 py-1.5 bg-bg-elev border border-border-line rounded-[18px] shadow-lg animate-toolbar-enter"
      style={{ width: '52px' }}
    >
      {/* Pen tool */}
      <button
        className={toolButtonClass(activeTool('pen'))}
        style={
          activeTool('pen')
            ? {
                backgroundColor: 'rgba(212,255,63,0.12)',
                borderColor: 'rgba(212,255,63,0.30)',
              }
            : undefined
        }
        aria-label="Pen tool"
        aria-pressed={activeTool('pen')}
        onClick={() => dispatch({ type: 'SET_TOOL', tool: 'pen' })}
      >
        <Pencil size={18} />
      </button>

      {/* Eraser tool */}
      <button
        className={toolButtonClass(activeTool('eraser'))}
        style={
          activeTool('eraser')
            ? {
                backgroundColor: 'rgba(212,255,63,0.12)',
                borderColor: 'rgba(212,255,63,0.30)',
              }
            : undefined
        }
        aria-label="Eraser tool"
        aria-pressed={activeTool('eraser')}
        onClick={() => dispatch({ type: 'SET_TOOL', tool: 'eraser' })}
      >
        <Eraser size={18} />
      </button>

      {/* Divider */}
      <div className="w-full h-px bg-border-line my-0.5" />

      {/* Undo */}
      <button
        className={actionButtonClass(!canUndo)}
        aria-label="Undo"
        aria-disabled={!canUndo}
        onClick={() => canUndo && dispatch({ type: 'UNDO' })}
      >
        <Undo2 size={18} />
      </button>

      {/* Redo */}
      <button
        className={actionButtonClass(!canRedo)}
        aria-label="Redo"
        aria-disabled={!canRedo}
        onClick={() => canRedo && dispatch({ type: 'REDO' })}
      >
        <Redo2 size={18} />
      </button>

      <style>{`
        @keyframes toolbar-enter {
          from {
            opacity: 0;
            transform: translateY(-50%) translateX(-12px);
          }
          to {
            opacity: 1;
            transform: translateY(-50%) translateX(0);
          }
        }
        .animate-toolbar-enter {
          animation: toolbar-enter 220ms ease-out both;
        }
      `}</style>
    </div>
  );
}
