'use client';

import { useEffect, useRef } from 'react';

interface ConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE_SELECTORS =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function ConfirmModal({ onConfirm, onCancel }: ConfirmModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Focus the Cancel button on mount.
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  // Escape key and Tab focus trap.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS),
        ).filter((el) => !el.hasAttribute('disabled'));

        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        className="bg-bg-elev2 rounded-2xl border border-border-line p-8 max-w-sm w-full mx-4 shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-modal-title"
          className="font-display text-xl text-ink-base"
        >
          Clear everything?
        </h2>
        <p className="font-mono text-sm text-ink-dim mt-2 mb-6">
          This can&apos;t be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="rounded-lg px-4 py-2 font-mono text-xs uppercase tracking-wider text-ink-dim hover:text-ink-base hover:bg-bg-elev transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="rounded-lg px-4 py-2 font-mono text-xs uppercase tracking-wider bg-red-500/90 text-white hover:bg-red-500 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
