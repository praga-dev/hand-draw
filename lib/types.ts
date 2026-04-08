export type Point = { x: number; y: number };

export type Stroke = {
  id: string;
  points: Point[];
  color: string;
  size: number;
  tool: 'pen';
};

export type WhiteboardState = {
  strokes: Stroke[];
  history: Stroke[][];
  historyIndex: number;
  tool: 'pen' | 'eraser';
  color: string;
  size: number;
  isDrawing: boolean;
  showGrid: boolean;
};

export type Action =
  | { type: 'START_STROKE'; point: Point }
  | { type: 'EXTEND_STROKE'; point: Point }
  | { type: 'END_STROKE' }
  | { type: 'ERASE_STROKES'; ids: string[] }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR' }
  | { type: 'SET_TOOL'; tool: 'pen' | 'eraser' }
  | { type: 'SET_COLOR'; color: string }
  | { type: 'SET_SIZE'; size: number }
  | { type: 'TOGGLE_GRID' }
  | { type: 'COMMIT_ERASE' };
