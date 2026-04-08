import { describe, it, expect } from 'vitest';
import { reducer, initialState } from '../whiteboard-reducer';

describe('whiteboard reducer', () => {
  it('starts a stroke with current color and size', () => {
    const s = reducer(initialState, { type: 'START_STROKE', point: { x: 10, y: 20 } });
    expect(s.isDrawing).toBe(true);
    expect(s.strokes.at(-1)?.points).toEqual([{ x: 10, y: 20 }]);
    expect(s.strokes.at(-1)?.color).toBe(initialState.color);
  });

  it('extends a stroke only while drawing', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'EXTEND_STROKE', point: { x: 1, y: 1 } });
    expect(s.strokes.at(-1)?.points).toHaveLength(2);
  });

  it('ignores EXTEND_STROKE when not drawing', () => {
    const s = reducer(initialState, { type: 'EXTEND_STROKE', point: { x: 1, y: 1 } });
    expect(s).toEqual(initialState);
  });

  it('END_STROKE pushes a history snapshot', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    expect(s.isDrawing).toBe(false);
    expect(s.history).toHaveLength(1);
    expect(s.historyIndex).toBe(0);
  });

  it('undo with empty history is a no-op', () => {
    const s = reducer(initialState, { type: 'UNDO' });
    expect(s).toEqual(initialState);
  });

  it('undo restores previous strokes', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'START_STROKE', point: { x: 5, y: 5 } });
    s = reducer(s, { type: 'END_STROKE' });
    expect(s.strokes).toHaveLength(2);
    s = reducer(s, { type: 'UNDO' });
    expect(s.strokes).toHaveLength(1);
  });

  it('redo restores undone strokes', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'UNDO' });
    s = reducer(s, { type: 'REDO' });
    expect(s.strokes).toHaveLength(1);
  });

  it('new action after undo truncates redo tail', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'START_STROKE', point: { x: 5, y: 5 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'UNDO' });
    s = reducer(s, { type: 'START_STROKE', point: { x: 9, y: 9 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'REDO' });
    // redo should do nothing because the tail was truncated
    expect(s.strokes.at(-1)?.points[0]).toEqual({ x: 9, y: 9 });
  });

  it('clear creates a recoverable history entry', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    s = reducer(s, { type: 'CLEAR' });
    expect(s.strokes).toEqual([]);
    s = reducer(s, { type: 'UNDO' });
    expect(s.strokes).toHaveLength(1);
  });

  it('history is capped at 50 entries', () => {
    let s = initialState;
    for (let i = 0; i < 60; i++) {
      s = reducer(s, { type: 'START_STROKE', point: { x: i, y: i } });
      s = reducer(s, { type: 'END_STROKE' });
    }
    expect(s.history.length).toBeLessThanOrEqual(50);
  });

  it('SET_COLOR does not affect existing strokes', () => {
    let s = reducer(initialState, { type: 'START_STROKE', point: { x: 0, y: 0 } });
    s = reducer(s, { type: 'END_STROKE' });
    const originalColor = s.strokes[0].color;
    s = reducer(s, { type: 'SET_COLOR', color: '#ff0000' });
    expect(s.strokes[0].color).toBe(originalColor);
    expect(s.color).toBe('#ff0000');
  });
});
