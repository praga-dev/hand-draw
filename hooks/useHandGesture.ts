'use client';

import { useRef, useState, useCallback, useEffect } from 'react';

export type GestureState =
  | 'pinch'
  | 'open_palm'
  | 'pointing'
  | 'fist'
  | 'idle'
  | 'no_hand';

export interface NormalizedPoint {
  /** Mirrored on X so it matches the user's perspective (0 = left, 1 = right) */
  x: number;
  y: number;
}

export interface HandGestureResult {
  isGestureMode: boolean;
  rightGesture: GestureState;
  rightFingertip: NormalizedPoint | null;
  rightPalmCenter: NormalizedPoint | null;
  rightPinchMidpoint: NormalizedPoint | null;
  
  isLeftHandOpen: boolean;
  leftPalmCenter: NormalizedPoint | null;

  videoRef: React.RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  toggleGestureMode: () => void;
  error: string | null;
  isLoading: boolean;
}

// ── Landmark indices ───────────────────────────────────────────────────────────
const THUMB_TIP = 4;
const IDX_TIP   = 8;
const IDX_PIP   = 6;
const MID_TIP   = 12;
const MID_PIP   = 10;
const RING_TIP  = 16;
const RING_PIP  = 14;
const PINKY_TIP = 20;
const PINKY_PIP = 18;
// Palm anchors for center computation
const PALM_ANCHORS = [0, 5, 9, 13, 17];

type Landmark = { x: number; y: number; z: number };

function isExtended(lm: Landmark[], tip: number, pip: number) {
  return lm[tip].y < lm[pip].y;
}

function dist2(a: Landmark, b: Landmark) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function palmCenterOf(lm: Landmark[]): NormalizedPoint {
  let sx = 0, sy = 0;
  for (const i of PALM_ANCHORS) { sx += lm[i].x; sy += lm[i].y; }
  return { x: 1 - sx / PALM_ANCHORS.length, y: sy / PALM_ANCHORS.length };
}

function detectGesture(lm: Landmark[]): GestureState {
  // Pinch: thumb tip very close to index tip (in normalised space).
  if (dist2(lm[THUMB_TIP], lm[IDX_TIP]) < 0.07) return 'pinch';

  const idxUp   = isExtended(lm, IDX_TIP,   IDX_PIP);
  const midUp   = isExtended(lm, MID_TIP,   MID_PIP);
  const ringUp  = isExtended(lm, RING_TIP,  RING_PIP);
  const pinkyUp = isExtended(lm, PINKY_TIP, PINKY_PIP);
  const count   = [idxUp, midUp, ringUp, pinkyUp].filter(Boolean).length;

  if (count === 0) return 'fist';        // fist
  if (count >= 3)  return 'open_palm';   // open palm (3-4 fingers)
  if (idxUp && !midUp && !ringUp && !pinkyUp) return 'pointing'; // index only

  return 'idle';
}

// ── Skeleton rendering ─────────────────────────────────────────────────────────
const CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
  [0,17],
] as const;

const GESTURE_COLORS: Record<GestureState, string> = {
  pinch:      '#d4ff3f', // same as old drawing
  open_palm:  '#ff5c5c', // same as old erasing
  pointing:   '#74c0fc', // same as old cursor
  fist:       '#8a8a92',
  idle:       '#8a8a92',
  no_hand:    '#8a8a92',
};

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  lm: Landmark[],
  gesture: GestureState,
  w: number,
  h: number,
  isLeft: boolean
) {
  // Mirror X to match the CSS scaleX(-1) applied to the video.
  const pt = (l: Landmark) => ({ x: (1 - l.x) * w, y: l.y * h });
  
  // Left hand handles config, use purple/pink indicator. Right uses action colours.
  const colour = isLeft 
    ? (gesture === 'open_palm' ? '#cc5de8' : '#8a8a92')
    : GESTURE_COLORS[gesture];

  ctx.strokeStyle = colour + 'bb';
  ctx.lineWidth = 2;
  for (const [a, b] of CONNECTIONS) {
    const p1 = pt(lm[a]), p2 = pt(lm[b]);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }
  for (const l of lm) {
    const p = pt(l);
    ctx.fillStyle = colour + 'dd';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Highlight index tip (only on right usually, but we can do for both)
  const tip = pt(lm[IDX_TIP]);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(tip.x, tip.y, 5, 0, Math.PI * 2); ctx.fill();
}

// ── Hook ───────────────────────────────────────────────────────────────────────
export function useHandGesture(): HandGestureResult {
  const [isGestureMode, setIsGestureMode]   = useState(false);
  
  const [rightGesture, setRightGesture]             = useState<GestureState>('no_hand');
  const [rightFingertip, setRightFingertip]         = useState<NormalizedPoint | null>(null);
  const [rightPalmCenter, setRightPalmCenter]       = useState<NormalizedPoint | null>(null);
  const [rightPinchMidpoint, setRightPinchMidpoint] = useState<NormalizedPoint | null>(null);

  const [isLeftHandOpen, setIsLeftHandOpen]         = useState(false);
  const [leftPalmCenter, setLeftPalmCenter]         = useState<NormalizedPoint | null>(null);

  const [error, setError]                   = useState<string | null>(null);
  const [isLoading, setIsLoading]           = useState(false);

  const videoRef        = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef    = useRef<number | null>(null);
  const handLandmarkerRef = useRef<unknown>(null);
  const streamRef       = useRef<MediaStream | null>(null);
  const activeRef       = useRef(false);

  const stopGestureMode = useCallback(() => {
    activeRef.current = false;
    if (animFrameRef.current !== null) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    
    setRightGesture('no_hand');
    setRightFingertip(null);
    setRightPalmCenter(null);
    setRightPinchMidpoint(null);
    
    setIsLeftHandOpen(false);
    setLeftPalmCenter(null);
    
    setIsLoading(false);
    setError(null);
  }, []);

  const startGestureMode = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { HandLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
      );
      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2, // Changed to 2
      });
      handLandmarkerRef.current = handLandmarker;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      activeRef.current = true;
      setIsLoading(false);
      let lastTs = -1;

      const loop = () => {
        if (!activeRef.current) return;
        animFrameRef.current = requestAnimationFrame(loop);

        const video = videoRef.current;
        if (!video || video.readyState < 2) return;
        const ts = video.currentTime * 1000;
        if (ts === lastTs) return;
        lastTs = ts;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (handLandmarkerRef.current as any).detectForVideo(video, ts);

        const oc = overlayCanvasRef.current;
        const ctx = oc?.getContext('2d');
        if (ctx && oc) ctx.clearRect(0, 0, oc.width, oc.height);

        let rightFound = false;
        let leftFound = false;

        const mirrorX = (x: number) => 1 - x;

        if (result.landmarks?.length) {
          for (let i = 0; i < result.landmarks.length; i++) {
            const lm = result.landmarks[i] as Landmark[];
            // categoryName is "Left" or "Right"
            const handedness = result.handednesses[i][0].categoryName;
            const g = detectGesture(lm);

            if (handedness === 'Right') {
              rightFound = true;
              setRightGesture(g);
              setRightFingertip({ x: mirrorX(lm[IDX_TIP].x), y: lm[IDX_TIP].y });
              setRightPalmCenter(palmCenterOf(lm));
              setRightPinchMidpoint({
                x: mirrorX((lm[THUMB_TIP].x + lm[IDX_TIP].x) / 2),
                y: (lm[THUMB_TIP].y + lm[IDX_TIP].y) / 2,
              });
              
              if (ctx && oc) drawSkeleton(ctx, lm, g, oc.width, oc.height, false);
            } else if (handedness === 'Left') {
              leftFound = true;
              setIsLeftHandOpen(g === 'open_palm');
              setLeftPalmCenter(palmCenterOf(lm));
              
              if (ctx && oc) drawSkeleton(ctx, lm, g, oc.width, oc.height, true);
            }
          }
        }

        if (!rightFound) {
          setRightGesture('no_hand');
          setRightFingertip(null);
          setRightPalmCenter(null);
          setRightPinchMidpoint(null);
        }
        if (!leftFound) {
          setIsLeftHandOpen(false);
          setLeftPalmCenter(null);
        }
      };

      animFrameRef.current = requestAnimationFrame(loop);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to start gesture mode';
      setError(msg);
      setIsLoading(false);
      stopGestureMode();
    }
  }, [stopGestureMode]);

  const toggleGestureMode = useCallback(() => {
    if (isGestureMode) {
      stopGestureMode();
      setIsGestureMode(false);
    } else {
      setIsGestureMode(true);
      startGestureMode();
    }
  }, [isGestureMode, startGestureMode, stopGestureMode]);

  useEffect(() => () => {
    activeRef.current = false;
    if (animFrameRef.current !== null) cancelAnimationFrame(animFrameRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  return {
    isGestureMode,
    rightGesture, rightFingertip, rightPalmCenter, rightPinchMidpoint,
    isLeftHandOpen, leftPalmCenter,
    videoRef, overlayCanvasRef,
    toggleGestureMode, error, isLoading,
  };
}
