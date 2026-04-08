import type { WhiteboardState, Action, Stroke } from './types';

export const initialState: WhiteboardState = {
  strokes: [],
  history: [],
  historyIndex: -1,
  tool: 'pen',
  color: '#f5f3ee',
  size: 6,
  isDrawing: false,
  showGrid: false,
};

const HISTORY_CAP = 50;

export function reducer(state: WhiteboardState, action: Action): WhiteboardState {
  switch (action.type) {
    case 'START_STROKE': {
      const newStroke: Stroke = {
        id: crypto.randomUUID(),
        points: [action.point],
        color: state.color,
        size: state.size,
        tool: 'pen',
      };
      // Truncate redo tail
      const truncatedHistory = state.history.slice(0, state.historyIndex + 1);
      return {
        ...state,
        isDrawing: true,
        strokes: [...state.strokes, newStroke],
        history: truncatedHistory,
        historyIndex: truncatedHistory.length - 1,
      };
    }

    case 'EXTEND_STROKE': {
      if (!state.isDrawing) return state;
      const currentStroke = state.strokes[state.strokes.length - 1];
      if (!currentStroke) return state;
      const lastPoint = currentStroke.points[currentStroke.points.length - 1];
      if (lastPoint && lastPoint.x === action.point.x && lastPoint.y === action.point.y) {
        return state;
      }
      const updatedStroke: Stroke = {
        ...currentStroke,
        points: [...currentStroke.points, action.point],
      };
      return {
        ...state,
        strokes: [...state.strokes.slice(0, -1), updatedStroke],
      };
    }

    case 'END_STROKE': {
      if (!state.isDrawing) return state;
      const newHistory = [
        ...state.history.slice(0, state.historyIndex + 1),
        [...state.strokes],
      ].slice(-HISTORY_CAP);
      return {
        ...state,
        isDrawing: false,
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'ERASE_STROKES': {
      const idSet = new Set(action.ids);
      return {
        ...state,
        strokes: state.strokes.filter((s) => !idSet.has(s.id)),
      };
    }

    case 'UNDO': {
      if (state.historyIndex < 0) return state;
      if (state.historyIndex === 0) {
        return {
          ...state,
          strokes: [],
          historyIndex: -1,
        };
      }
      const newIndex = state.historyIndex - 1;
      return {
        ...state,
        strokes: [...state.history[newIndex]],
        historyIndex: newIndex,
      };
    }

    case 'REDO': {
      if (state.historyIndex >= state.history.length - 1) return state;
      const newIndex = state.historyIndex + 1;
      return {
        ...state,
        strokes: [...state.history[newIndex]],
        historyIndex: newIndex,
      };
    }

    case 'CLEAR': {
      const newHistory = [
        ...state.history.slice(0, state.historyIndex + 1),
        [],
      ].slice(-HISTORY_CAP) as Stroke[][];
      return {
        ...state,
        strokes: [],
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'SET_TOOL': {
      return { ...state, tool: action.tool };
    }

    case 'SET_COLOR': {
      return { ...state, color: action.color };
    }

    case 'SET_SIZE': {
      return { ...state, size: action.size };
    }

    case 'TOGGLE_GRID': {
      return { ...state, showGrid: !state.showGrid };
    }

    case 'COMMIT_ERASE': {
      const newHistory = [
        ...state.history.slice(0, state.historyIndex + 1),
        [...state.strokes],
      ].slice(-HISTORY_CAP) as Stroke[][];
      return {
        ...state,
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
