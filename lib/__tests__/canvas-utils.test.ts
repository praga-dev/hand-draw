import { describe, it, expect } from 'vitest';
import { distToSegment, eraserHitsStroke } from '../canvas-utils';

describe('distToSegment', () => {
  it('returns 0 when point is on the segment', () => {
    expect(distToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(0);
  });
  it('returns perpendicular distance for points beside the segment', () => {
    expect(distToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3);
  });
  it('returns distance to endpoint when projection falls outside', () => {
    expect(distToSegment({ x: 15, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5);
  });
  it('handles zero-length segments (single point)', () => {
    expect(distToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 })).toBe(5);
  });
});

describe('eraserHitsStroke', () => {
  const stroke = {
    id: 'a', tool: 'pen' as const, color: '#fff', size: 4,
    points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }],
  };
  it('detects a hit when eraser overlaps a segment', () => {
    expect(eraserHitsStroke({ x: 5, y: 1 }, 5, stroke)).toBe(true);
  });
  it('returns false when eraser is far away', () => {
    expect(eraserHitsStroke({ x: 100, y: 100 }, 5, stroke)).toBe(false);
  });
  it('handles single-point strokes', () => {
    const dot = { ...stroke, points: [{ x: 5, y: 5 }] };
    expect(eraserHitsStroke({ x: 5, y: 5 }, 3, dot)).toBe(true);
  });
});
