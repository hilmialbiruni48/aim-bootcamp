import { useRef, useEffect, useCallback, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { AimSettings, GameMode, GameState, Target } from '@/types/game';
import {
  Camera3D,
  ROOM_3D,
  Vec3,
  cameraRayToWallNorm,
  clampCamera,
  getCameraFocal,
  projectWorldPoint,
  rayHitsWorldSphere,
  sensitivityToRadPerPx,
  wallNormToWorld3D,
  worldToCamera,
} from '@/lib/aimUtils';

interface Shard3D {
  pos: Vec3;
  vel: Vec3;
  rot: number;
  vrot: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  isShard: boolean;
}

interface FloatingText {
  pos: Vec3;
  text: string;
  sub?: string;
  color: string;
  startTime: number;
}

interface HitMarker {
  startTime: number;
  hit: boolean;
}

interface GameCanvasProps {
  targets: Target[];
  gameMode: GameMode;
  gameState: GameState;
  settings: AimSettings;
  onHit: (id: string, nx: number, ny: number) => { points: number; reactionMs: number; streak: number } | null;
  onMiss: (nx: number, ny: number) => void;
  onTrackingChange: (active: boolean) => void;
}

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

// Draws a perspective-correct 3D checkered quad subdivided into tiles
function draw3DCheckerSurface(
  ctx: CanvasRenderingContext2D,
  tl: Vec3,
  tr: Vec3,
  br: Vec3,
  bl: Vec3,
  cols: number,
  rows: number,
  colorA: string,
  colorB: string,
  cam: Camera3D,
  viewW: number,
  viewH: number,
  focal: number,
  shadeColor?: string
) {
  const fillTile = (
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    fill: string
  ) => {
    const s0 = projectWorldPoint(p0, cam, viewW, viewH, focal);
    const s1 = projectWorldPoint(p1, cam, viewW, viewH, focal);
    const s2 = projectWorldPoint(p2, cam, viewW, viewH, focal);
    const s3 = projectWorldPoint(p3, cam, viewW, viewH, focal);
    if (!s0 || !s1 || !s2 || !s3) return;
    ctx.beginPath();
    ctx.moveTo(s0.x, s0.y);
    ctx.lineTo(s1.x, s1.y);
    ctx.lineTo(s2.x, s2.y);
    ctx.lineTo(s3.x, s3.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    const l0 = lerp3(tl, bl, v0);
    const r0 = lerp3(tr, br, v0);
    const l1 = lerp3(tl, bl, v1);
    const r1 = lerp3(tr, br, v1);

    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      const p0 = lerp3(l0, r0, u0);
      const p1 = lerp3(l0, r0, u1);
      const p2 = lerp3(l1, r1, u1);
      const p3 = lerp3(l1, r1, u0);
      fillTile(p0, p1, p2, p3, (r + c) % 2 === 0 ? colorA : colorB);
    }
  }

  if (shadeColor) {
    const s0 = projectWorldPoint(tl, cam, viewW, viewH, focal);
    const s1 = projectWorldPoint(tr, cam, viewW, viewH, focal);
    const s2 = projectWorldPoint(br, cam, viewW, viewH, focal);
    const s3 = projectWorldPoint(bl, cam, viewW, viewH, focal);
    if (s0 && s1 && s2 && s3) {
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.lineTo(s3.x, s3.y);
      ctx.closePath();
      ctx.fillStyle = shadeColor;
      ctx.fill();
    }
  }
}

function draw3DRoom(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  viewW: number,
  viewH: number,
  focal: number
) {
  const { halfW, floorY, ceilY, frontZ, backZ } = ROOM_3D;
  const ledgeY = floorY + 2.15;
  const ledgeZ = backZ - 1.35;

  // Base fallback fill
  ctx.fillStyle = '#4e5259';
  ctx.fillRect(0, 0, viewW, viewH);

  // Back wall (upper part)
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: ceilY, z: backZ },
    { x: halfW, y: ceilY, z: backZ },
    { x: halfW, y: ledgeY, z: backZ },
    { x: -halfW, y: ledgeY, z: backZ },
    16,
    6,
    '#52565d',
    '#61666e',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(10,14,20,0.08)'
  );

  // Recessed back ledge top + front face
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: ledgeY, z: backZ },
    { x: halfW, y: ledgeY, z: backZ },
    { x: halfW, y: ledgeY, z: ledgeZ },
    { x: -halfW, y: ledgeY, z: ledgeZ },
    16,
    2,
    '#6d727b',
    '#7c818a',
    cam,
    viewW,
    viewH,
    focal
  );
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: ledgeY, z: ledgeZ },
    { x: halfW, y: ledgeY, z: ledgeZ },
    { x: halfW, y: floorY, z: ledgeZ },
    { x: -halfW, y: floorY, z: ledgeZ },
    16,
    3,
    '#585d64',
    '#686d75',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(0,0,0,0.14)'
  );

  // Ceiling (medium gray checkered)
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: ceilY, z: frontZ },
    { x: halfW, y: ceilY, z: frontZ },
    { x: halfW, y: ceilY, z: backZ },
    { x: -halfW, y: ceilY, z: backZ },
    14,
    10,
    '#5b6067',
    '#6b7078',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(15,18,24,0.16)'
  );

  // Floor (bright sunlit warm checkered like screenshot)
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: floorY, z: ledgeZ },
    { x: halfW, y: floorY, z: ledgeZ },
    { x: halfW, y: floorY, z: frontZ },
    { x: -halfW, y: floorY, z: frontZ },
    16,
    10,
    '#dcdad2',
    '#efeee7',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(255,250,240,0.08)'
  );

  // Left wall
  draw3DCheckerSurface(
    ctx,
    { x: -halfW, y: ceilY, z: frontZ },
    { x: -halfW, y: ceilY, z: backZ },
    { x: -halfW, y: floorY, z: backZ },
    { x: -halfW, y: floorY, z: frontZ },
    10,
    8,
    '#4c5057',
    '#5c6169',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(12,15,22,0.14)'
  );

  // Right wall
  draw3DCheckerSurface(
    ctx,
    { x: halfW, y: ceilY, z: backZ },
    { x: halfW, y: ceilY, z: frontZ },
    { x: halfW, y: floorY, z: frontZ },
    { x: halfW, y: floorY, z: backZ },
    10,
    8,
    '#4c5057',
    '#5c6169',
    cam,
    viewW,
    viewH,
    focal,
    'rgba(12,15,22,0.14)'
  );

  // Corner crate props on the right side of the back ledge (matching screenshot depth)
  const crate = (x0: number, x1: number, h: number, z0: number, z1: number) => {
    const y0 = ledgeY;
    const y1 = ledgeY + h;
    // Front face
    draw3DCheckerSurface(
      ctx,
      { x: x0, y: y1, z: z0 },
      { x: x1, y: y1, z: z0 },
      { x: x1, y: y0, z: z0 },
      { x: x0, y: y0, z: z0 },
      2,
      2,
      '#585c63',
      '#686d75',
      cam,
      viewW,
      viewH,
      focal
    );
    // Left face
    draw3DCheckerSurface(
      ctx,
      { x: x0, y: y1, z: z1 },
      { x: x0, y: y1, z: z0 },
      { x: x0, y: y0, z: z0 },
      { x: x0, y: y0, z: z1 },
      2,
      2,
      '#474b52',
      '#555961',
      cam,
      viewW,
      viewH,
      focal
    );
    // Top face
    draw3DCheckerSurface(
      ctx,
      { x: x0, y: y1, z: z1 },
      { x: x1, y: y1, z: z1 },
      { x: x1, y: y1, z: z0 },
      { x: x0, y: y1, z: z0 },
      2,
      2,
      '#737882',
      '#828791',
      cam,
      viewW,
      viewH,
      focal
    );
  };
  crate(halfW - 2.9, halfW - 1.3, 1.55, backZ - 1.15, backZ - 0.1);
  crate(halfW - 1.3, halfW - 0.15, 1.25, backZ - 1.05, backZ - 0.1);
}

// First-person Glock-style pistol & two-handed grip matching the screenshot
function drawFirstPersonPistol(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  recoil: number,
  swayX: number,
  swayY: number,
  flashAlpha: number,
  showFlash: boolean
) {
  const scale = Math.max(0.58, Math.min(1.22, Math.min(viewW * 0.00108, viewH * 0.00155)));
  // Anchored cleanly to bottom-center-right (shifts slightly down-right on portrait)
  const isPortrait = viewH > viewW * 1.1;
  const anchorX = viewW * (isPortrait ? 0.64 : 0.605) + swayX;
  const anchorY = viewH * (isPortrait ? 0.99 : 1.02) + swayY + recoil * 28 * scale;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.scale(scale, scale);
  ctx.rotate(-0.08 - recoil * 0.12);

  // Subtle rainbow/warm muzzle flash bloom behind the front sight (matching screenshot!)
  if (showFlash && flashAlpha > 0.01) {
    ctx.save();
    ctx.translate(-34, -278);
    const rOuter = 135 * (0.75 + flashAlpha * 0.45);
    const flare = ctx.createRadialGradient(0, 0, 4, 0, 0, rOuter);
    flare.addColorStop(0, `rgba(255, 252, 220, ${flashAlpha * 0.95})`);
    flare.addColorStop(0.22, `rgba(255, 196, 102, ${flashAlpha * 0.72})`);
    flare.addColorStop(0.45, `rgba(255, 128, 80, ${flashAlpha * 0.34})`);
    flare.addColorStop(0.7, `rgba(110, 225, 255, ${flashAlpha * 0.18})`);
    flare.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Left support hand & forearm cupping from below-left
  ctx.save();
  const lSkin = ctx.createLinearGradient(-110, -140, -10, 20);
  lSkin.addColorStop(0, '#c88770');
  lSkin.addColorStop(0.5, '#a86b58');
  lSkin.addColorStop(1, '#7a493c');
  ctx.fillStyle = lSkin;
  ctx.beginPath();
  ctx.moveTo(-65, 20);
  ctx.bezierCurveTo(-92, -32, -88, -74, -56, -108);
  ctx.bezierCurveTo(-40, -124, -18, -118, -16, -96);
  ctx.lineTo(-22, 20);
  ctx.closePath();
  ctx.fill();

  // Left thumb curled forward along side
  ctx.fillStyle = '#cf9178';
  ctx.beginPath();
  ctx.ellipse(-48, -96, 10, 20, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 232, 220, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-51, -108, 4.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pistol Grip & Frame
  const frameGrad = ctx.createLinearGradient(-45, -180, 50, -30);
  frameGrad.addColorStop(0, '#30343a');
  frameGrad.addColorStop(0.5, '#1d2025');
  frameGrad.addColorStop(1, '#111317');
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.moveTo(-36, -168);
  ctx.lineTo(14, -172);
  ctx.lineTo(44, 15);
  ctx.lineTo(-8, 18);
  ctx.closePath();
  ctx.fill();

  // Slide (animated blowback shift on recoil!)
  const slideShift = recoil * 14;
  ctx.save();
  ctx.translate(slideShift * 0.4, slideShift);

  // Main slide top bevel
  const slideTop = ctx.createLinearGradient(-64, -278, 18, -170);
  slideTop.addColorStop(0, '#4d535c');
  slideTop.addColorStop(0.32, '#2d3138');
  slideTop.addColorStop(1, '#171a1f');
  ctx.fillStyle = slideTop;
  ctx.beginPath();
  ctx.moveTo(-58, -264);
  ctx.lineTo(-26, -272);
  ctx.lineTo(24, -176);
  ctx.lineTo(-22, -162);
  ctx.closePath();
  ctx.fill();

  // Slide left side face (perspective)
  const slideSide = ctx.createLinearGradient(-66, -265, -22, -160);
  slideSide.addColorStop(0, '#2a2e35');
  slideSide.addColorStop(0.55, '#1b1e23');
  slideSide.addColorStop(1, '#111317');
  ctx.fillStyle = slideSide;
  ctx.beginPath();
  ctx.moveTo(-64, -252);
  ctx.lineTo(-58, -264);
  ctx.lineTo(-22, -162);
  ctx.lineTo(-34, -148);
  ctx.closePath();
  ctx.fill();

  // Crisp Glock rear slide serrations
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x0 = -50 + t * 18;
    const y0 = -205 + t * 34;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + 9, y0 - 11);
    ctx.stroke();
  }

  // Slide rear plate & warm reflection highlight
  ctx.fillStyle = '#181b20';
  ctx.beginPath();
  ctx.moveTo(-22, -162);
  ctx.lineTo(24, -176);
  ctx.lineTo(28, -140);
  ctx.lineTo(-18, -126);
  ctx.closePath();
  ctx.fill();

  // Warm rim light on slide left edge when firing
  if (showFlash && flashAlpha > 0.05) {
    ctx.strokeStyle = `rgba(255, 200, 120, ${flashAlpha * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-58, -264);
    ctx.lineTo(-22, -162);
    ctx.stroke();
  }

  // Front iron sight dot (yellow/gold)
  ctx.fillStyle = '#f5d04c';
  ctx.fillRect(-44, -273, 5.5, 6);

  // Rear iron sight U-notch (yellow/gold outline like Aim Lab Glock!)
  ctx.strokeStyle = '#f5d04c';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-14, -177, 26, 9);
  ctx.fillStyle = '#111317';
  ctx.fillRect(-4, -179, 6, 10);

  // Subtle top bevel sheen
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-56, -263);
  ctx.lineTo(-25, -271);
  ctx.lineTo(22, -176);
  ctx.stroke();

  ctx.restore(); // end slide

  // Right shooting hand wrapping pistol grip with warm sunlight + flash lighting
  const rSkin = ctx.createLinearGradient(0, -135, 118, 25);
  rSkin.addColorStop(0, '#dfa288');
  rSkin.addColorStop(0.42, '#c07e67');
  rSkin.addColorStop(0.78, '#965949');
  rSkin.addColorStop(1, '#6f3f34');
  ctx.fillStyle = rSkin;

  // Main palm & wrist extending down-right
  ctx.beginPath();
  ctx.moveTo(-14, -132);
  ctx.bezierCurveTo(22, -142, 66, -136, 76, -104);
  ctx.bezierCurveTo(88, -68, 108, -24, 152, 24);
  ctx.lineTo(26, 26);
  ctx.bezierCurveTo(18, -32, 6, -78, -14, -132);
  ctx.closePath();
  ctx.fill();

  // Knuckle ridge & warm light highlight
  const thumbGrad = ctx.createLinearGradient(4, -138, 72, -88);
  thumbGrad.addColorStop(0, '#eab097');
  thumbGrad.addColorStop(1, '#b6735d');
  ctx.fillStyle = thumbGrad;
  ctx.beginPath();
  ctx.ellipse(38, -110, 32, 21, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Forearm tendons / subtle shadow fold for depth
  ctx.strokeStyle = 'rgba(72, 34, 28, 0.38)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, -64);
  ctx.quadraticCurveTo(68, -20, 88, 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 224, 200, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, -124);
  ctx.quadraticCurveTo(48, -122, 64, -102);
  ctx.stroke();

  // Warm rim highlight from muzzle flash
  if (showFlash && flashAlpha > 0.05) {
    ctx.strokeStyle = `rgba(255, 190, 110, ${flashAlpha * 0.55})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -128);
    ctx.quadraticCurveTo(22, -136, 54, -128);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCenterCrosshair(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  settings: AimSettings
) {
  const { crosshairStyle, crosshairColor, crosshairSize } = settings;
  ctx.save();
  ctx.translate(viewW * 0.5, viewH * 0.5);
  ctx.lineCap = 'round';

  if (crosshairStyle === 'dot') {
    const r = Math.max(2, crosshairSize * 0.52);
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = crosshairColor;
    ctx.fill();
  } else if (crosshairStyle === 'cross') {
    const gap = Math.max(3, crosshairSize * 0.65);
    const len = Math.max(5, crosshairSize * 1.2);
    const drawLines = (stroke: string, width: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-gap - len, 0);
      ctx.lineTo(-gap, 0);
      ctx.moveTo(gap, 0);
      ctx.lineTo(gap + len, 0);
      ctx.moveTo(0, -gap - len);
      ctx.lineTo(0, -gap);
      ctx.moveTo(0, gap);
      ctx.lineTo(0, gap + len);
      ctx.stroke();
    };
    drawLines('rgba(0,0,0,0.75)', 4);
    drawLines(crosshairColor, 2);
    ctx.beginPath();
    ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = crosshairColor;
    ctx.fill();
  } else {
    const r = Math.max(6, crosshairSize * 1.4);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = crosshairColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = crosshairColor;
    ctx.fill();
  }
  ctx.restore();
}

export const GameCanvas = ({
  targets,
  gameMode,
  gameState,
  settings,
  onHit,
  onMiss,
  onTrackingChange,
}: GameCanvasProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const targetsRef = useRef<Target[]>(targets);
  const settingsRef = useRef<AimSettings>(settings);
  const gameStateRef = useRef<GameState>(gameState);
  const gameModeRef = useRef<GameMode>(gameMode);

  // Live 3D FPS camera orientation & weapon state refs (zero React re-renders per frame!)
  const camRef = useRef<Camera3D>({ yaw: 0, pitch: 0 });
  const swayRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const recoilRef = useRef<number>(0);
  const flashTimeRef = useRef<number>(0);

  const shardsRef = useRef<Shard3D[]>([]);
  const floatersRef = useRef<FloatingText[]>([]);
  const markerRef = useRef<HitMarker | null>(null);
  const viewRef = useRef<{ w: number; h: number }>({ w: 800, h: 600 });

  // Touch drag state
  const touchDragRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);
  const mouseDragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const [isLocked, setIsLocked] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice(
      typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0)
    );
  }, []);

  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    gameStateRef.current = gameState;
    if (gameState !== 'playing' && document.pointerLockElement === canvasRef.current) {
      document.exitPointerLock?.();
    }
    if (gameState === 'countdown') {
      camRef.current = { yaw: 0, pitch: 0 };
      swayRef.current = { x: 0, y: 0 };
      recoilRef.current = 0;
    }
  }, [gameState]);
  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  // Pointer Lock listeners
  useEffect(() => {
    const onLockChange = () => {
      setIsLocked(document.pointerLockElement === canvasRef.current);
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const rotateCameraByDelta = useCallback((dx: number, dy: number, isTouch = false) => {
    const cfg = settingsRef.current;
    const radPerPx = sensitivityToRadPerPx(cfg.sensitivity) * (isTouch ? 1.55 : 1.0);
    const ySign = cfg.invertY ? -1 : 1;
    const next = clampCamera(
      camRef.current.yaw + dx * radPerPx,
      camRef.current.pitch - dy * radPerPx * ySign
    );
    camRef.current = next;

    // Subtle weapon lag sway matching flick direction
    swayRef.current.x = Math.max(-28, Math.min(28, swayRef.current.x - dx * 0.14));
    swayRef.current.y = Math.max(-18, Math.min(18, swayRef.current.y - dy * 0.1));
  }, []);

  const spawnBurst3D = useCallback((pos: Vec3, radius: number, isHit: boolean) => {
    if (isHit) {
      for (let i = 0; i < 12; i++) {
        const theta = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 4.2;
        shardsRef.current.push({
          pos: { x: pos.x, y: pos.y, z: pos.z },
          vel: {
            x: Math.cos(theta) * speed,
            y: Math.sin(theta) * speed + 2.2,
            z: (Math.random() - 0.5) * 2.4,
          },
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.35,
          size: Math.max(0.18, radius * (0.3 + Math.random() * 0.28)),
          life: 36 + Math.random() * 14,
          maxLife: 50,
          color: i % 2 === 0 ? '#5af2fa' : '#26c9da',
          isShard: true,
        });
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const theta = Math.random() * Math.PI * 2;
        shardsRef.current.push({
          pos: { x: pos.x, y: pos.y, z: pos.z },
          vel: {
            x: Math.cos(theta) * 2.2,
            y: Math.sin(theta) * 2.2,
            z: -0.5,
          },
          rot: 0,
          vrot: 0,
          size: 0.14,
          life: 16,
          maxLife: 16,
          color: '#f43f5e',
          isShard: false,
        });
      }
    }
  }, []);

  // Fires a shot straight down the center FPS crosshair ray
  const fireShot = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;

    recoilRef.current = 1.0;
    flashTimeRef.current = performance.now();

    if (gameModeRef.current === 'strafetrack') return;

    const cam = camRef.current;
    const hitSlop = isTouchDevice ? 1.18 : 1.04;
    const aimNorm = cameraRayToWallNorm(cam);

    // Closest hit along camera forward ray
    let bestTarget: { t: Target; pos: Vec3; radius: number; dist: number } | null = null;
    for (const t of targetsRef.current) {
      const w = wallNormToWorld3D(t.nx, t.ny, t.radiusRatio);
      const res = rayHitsWorldSphere(w.pos, w.radius, cam, hitSlop);
      if (res.hit && (!bestTarget || res.dist < bestTarget.dist)) {
        bestTarget = { t, pos: w.pos, radius: w.radius, dist: res.dist };
      }
    }

    if (bestTarget) {
      spawnBurst3D(bestTarget.pos, bestTarget.radius, true);
      markerRef.current = { startTime: performance.now(), hit: true };
      const res = onHit(bestTarget.t.id, aimNorm.nx, aimNorm.ny);
      if (res) {
        floatersRef.current.push({
          pos: { x: bestTarget.pos.x, y: bestTarget.pos.y + bestTarget.radius * 0.5, z: bestTarget.pos.z },
          text: `+${res.points}`,
          sub: gameModeRef.current === 'reactshot' ? `${res.reactionMs}ms` : res.streak >= 5 ? `x${res.streak}` : undefined,
          color: '#5af2fa',
          startTime: performance.now(),
        });
      }
      return;
    }

    // Missed shot: spawn rose spark where crosshair ray hits target wall
    const missPos = wallNormToWorld3D(aimNorm.nx, aimNorm.ny, 0.04).pos;
    spawnBurst3D(missPos, 0.3, false);
    markerRef.current = { startTime: performance.now(), hit: false };
    onMiss(aimNorm.nx, aimNorm.ny);
  }, [isTouchDevice, onHit, onMiss, spawnBurst3D]);

  // Global mouse move listener when pointer locked
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (gameStateRef.current !== 'playing') return;
      rotateCameraByDelta(e.movementX, e.movementY, false);
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [rotateCameraByDelta]);

  const requestLock = useCallback(() => {
    if (isTouchDevice) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.requestPointerLock && document.pointerLockElement !== canvas) {
      try {
        const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in sandboxed iframes — drag fallback still works!
          });
        }
      } catch {
        // ignore
      }
    }
  }, [isTouchDevice]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (gameStateRef.current !== 'playing') return;

      if (e.pointerType === 'touch') {
        if (touchDragRef.current === null) {
          touchDragRef.current = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
        }
        return;
      }

      // Desktop mouse: if already locked, left click shoots immediately!
      if (document.pointerLockElement === canvasRef.current) {
        if (e.button === 0) fireShot();
        return;
      }

      // Not locked yet: request lock AND allow seamless click-shoot / drag fallback
      requestLock();
      mouseDragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    },
    [fireShot, requestLock]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (gameStateRef.current !== 'playing') return;

      if (e.pointerType === 'touch') {
        if (touchDragRef.current && touchDragRef.current.id === e.pointerId) {
          const dx = e.clientX - touchDragRef.current.lastX;
          const dy = e.clientY - touchDragRef.current.lastY;
          touchDragRef.current.lastX = e.clientX;
          touchDragRef.current.lastY = e.clientY;
          rotateCameraByDelta(dx, dy, true);
        }
        return;
      }

      // Unlocked desktop drag-to-aim fallback (e.g. preview iframe where pointer lock is restricted)
      if (mouseDragRef.current.active && document.pointerLockElement !== canvasRef.current) {
        const dx = e.clientX - mouseDragRef.current.lastX;
        const dy = e.clientY - mouseDragRef.current.lastY;
        mouseDragRef.current.lastX = e.clientX;
        mouseDragRef.current.lastY = e.clientY;
        if (Math.hypot(dx, dy) > 2) mouseDragRef.current.moved = true;
        rotateCameraByDelta(dx, dy, false);
      }
    },
    [rotateCameraByDelta]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'touch') {
        if (touchDragRef.current?.id === e.pointerId) {
          touchDragRef.current = null;
        }
        return;
      }

      if (mouseDragRef.current.active && document.pointerLockElement !== canvasRef.current) {
        if (!mouseDragRef.current.moved && e.button === 0) {
          fireShot();
        }
        mouseDragRef.current.active = false;
      }
    },
    [fireShot]
  );

  // ResizeObserver for crisp DPR rendering across every screen ratio
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewRef.current = { w: rect.width, h: rect.height };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('orientationchange', resize);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', resize);
    };
  }, []);

  // Main 3D render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const now = performance.now();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { w: viewW, h: viewH } = viewRef.current;
      const focal = getCameraFocal(viewW, viewH);
      const cam = camRef.current;
      const cfg = settingsRef.current;

      // Decay weapon recoil & sway smoothly
      recoilRef.current *= 0.78;
      if (recoilRef.current < 0.005) recoilRef.current = 0;
      swayRef.current.x *= 0.84;
      swayRef.current.y *= 0.84;

      const flashAge = now - flashTimeRef.current;
      const flashAlpha = flashTimeRef.current > 0 && flashAge < 115 ? Math.max(0, 1 - flashAge / 115) : 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      // 1. 3D Checkered Aim Lab Room
      draw3DRoom(ctx, cam, viewW, viewH, focal);

      const isPlaying = gameStateRef.current === 'playing' || gameStateRef.current === 'countdown';
      const activeTargets = targetsRef.current;

      // Live StrafeTrack raycast test directly from center crosshair
      if (gameStateRef.current === 'playing' && gameModeRef.current === 'strafetrack' && activeTargets[0]) {
        const w = wallNormToWorld3D(activeTargets[0].nx, activeTargets[0].ny, activeTargets[0].radiusRatio);
        const res = rayHitsWorldSphere(w.pos, w.radius, cam, isTouchDevice ? 1.24 : 1.06);
        onTrackingChange(res.hit);
      }

      // 2. Grounded 3D oval floor shadows
      if (isPlaying && cfg.showShadows) {
        activeTargets.forEach((t) => {
          const w = wallNormToWorld3D(t.nx, t.ny, t.radiusRatio);
          const shadowWorld: Vec3 = { x: w.pos.x, y: ROOM_3D.floorY + 0.02, z: w.pos.z };
          const sp = projectWorldPoint(shadowWorld, cam, viewW, viewH, focal);
          if (!sp) return;
          const heightDist = Math.max(0.5, w.pos.y - ROOM_3D.floorY);
          const factor = Math.max(0.32, Math.min(1, 1 - heightDist / 8));
          const sr = (w.radius / sp.z) * focal;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, sr * (0.72 + factor * 0.45), sr * 0.22 * (0.65 + factor * 0.4), 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(30, 38, 48, ${0.18 + factor * 0.22})`;
          ctx.fill();
          ctx.restore();
        });
      }

      // 3. 3D Shaded Cyan Sphere Targets (sorted back-to-front)
      if (isPlaying) {
        const projected = activeTargets
          .map((t) => {
            const w = wallNormToWorld3D(t.nx, t.ny, t.radiusRatio);
            const cp = worldToCamera(w.pos, cam);
            const sp = projectWorldPoint(w.pos, cam, viewW, viewH, focal);
            return sp ? { t, w, cp, sp } : null;
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
          .sort((a, b) => b.cp.z - a.cp.z);

        for (const { t, w, cp, sp } of projected) {
          const age = now - t.spawnTime;
          const popScale = Math.min(1, 0.22 + (age / 110) * 0.78);
          const sr = (w.radius / Math.max(0.2, cp.z)) * focal * popScale;
          const isTrackingHit = Boolean(t.isTracked);
          const isCenterAnchor = Boolean(t.isCenter);

          // Soft ambient glow
          const aura = ctx.createRadialGradient(sp.x, sp.y, sr * 0.55, sp.x, sp.y, sr * 1.85);
          if (isTrackingHit) {
            aura.addColorStop(0, 'rgba(16, 235, 160, 0.35)');
            aura.addColorStop(1, 'rgba(16, 235, 160, 0)');
          } else if (isCenterAnchor) {
            aura.addColorStop(0, 'rgba(245, 198, 60, 0.3)');
            aura.addColorStop(1, 'rgba(245, 198, 60, 0)');
          } else {
            aura.addColorStop(0, 'rgba(56, 240, 250, 0.3)');
            aura.addColorStop(1, 'rgba(56, 240, 250, 0)');
          }
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sr * 1.85, 0, Math.PI * 2);
          ctx.fillStyle = aura;
          ctx.fill();

          // 3D sphere radial gradient
          const grad = ctx.createRadialGradient(
            sp.x - sr * 0.32,
            sp.y - sr * 0.34,
            sr * 0.08,
            sp.x,
            sp.y,
            sr
          );
          if (isTrackingHit) {
            grad.addColorStop(0, '#dcfff4');
            grad.addColorStop(0.38, '#28f0a8');
            grad.addColorStop(0.85, '#0ea576');
            grad.addColorStop(1, '#086c4d');
          } else if (isCenterAnchor) {
            grad.addColorStop(0, '#fff7d6');
            grad.addColorStop(0.4, '#f7c948');
            grad.addColorStop(0.86, '#d98a16');
            grad.addColorStop(1, '#9a5b0c');
          } else {
            grad.addColorStop(0, '#dcffff');
            grad.addColorStop(0.32, '#5af2fa');
            grad.addColorStop(0.76, '#1fd0df');
            grad.addColorStop(1, '#10899c');
          }
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sr, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          // Bottom rim bounce
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sr * 0.94, Math.PI * 0.15, Math.PI * 0.85);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = Math.max(1.2, sr * 0.06);
          ctx.stroke();

          if (isCenterAnchor) {
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sr * 0.32, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.88)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          if (t.lifeMs && gameStateRef.current === 'playing') {
            const frac = Math.max(0, 1 - (now - t.spawnTime) / t.lifeMs);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sr + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
            ctx.strokeStyle = frac < 0.3 ? '#f43f5e' : 'rgba(255,255,255,0.88)';
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          if (gameModeRef.current === 'strafetrack') {
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sr + 4, 0, Math.PI * 2);
            ctx.strokeStyle = isTrackingHit ? '#34f5b5' : 'rgba(90, 242, 250, 0.45)';
            ctx.lineWidth = isTrackingHit ? 3 : 1.5;
            ctx.stroke();
          }
        }
      }

      // 4. 3D Shattering cyan shard particles
      shardsRef.current = shardsRef.current.filter((p) => p.life > 0);
      for (const p of shardsRef.current) {
        p.pos.x += p.vel.x * 0.016;
        p.pos.y += p.vel.y * 0.016;
        p.pos.z += p.vel.z * 0.016;
        if (p.isShard) {
          p.vel.y -= 9.5 * 0.016;
          p.rot += p.vrot;
          if (p.pos.y < ROOM_3D.floorY + 0.05) {
            p.pos.y = ROOM_3D.floorY + 0.05;
            p.vel.y *= -0.35;
            p.vel.x *= 0.7;
          }
        }
        p.life -= 1;

        const sp = projectWorldPoint(p.pos, cam, viewW, viewH, focal);
        if (!sp) continue;
        const sizePx = Math.max(2, (p.size / sp.z) * focal);
        const alpha = Math.max(0, p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = p.color;
        if (p.isShard) {
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(0, -sizePx * 0.75);
          ctx.lineTo(sizePx * 0.58, sizePx * 0.45);
          ctx.lineTo(-sizePx * 0.52, sizePx * 0.25);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, sizePx * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Floating world-space score / ms popups
      floatersRef.current = floatersRef.current.filter((f) => now - f.startTime < 460);
      for (const f of floatersRef.current) {
        const p = (now - f.startTime) / 460;
        const sp = projectWorldPoint(f.pos, cam, viewW, viewH, focal);
        if (!sp) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * p);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, sp.x, sp.y - p * 26);
        if (f.sub) {
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#fde68a';
          ctx.fillText(f.sub, sp.x, sp.y - p * 26 + 13);
        }
        ctx.restore();
      }

      // 6. Center Hitmarker X
      if (markerRef.current) {
        const age = now - markerRef.current.startTime;
        if (age < 170) {
          const progress = age / 170;
          const size = 6 + progress * 12;
          ctx.save();
          ctx.translate(viewW * 0.5, viewH * 0.5);
          ctx.globalAlpha = 1 - progress;
          ctx.strokeStyle = markerRef.current.hit ? '#ffffff' : '#f43f5e';
          ctx.lineWidth = markerRef.current.hit ? 2.4 : 2;
          ctx.beginPath();
          ctx.moveTo(-size, -size);
          ctx.lineTo(-size * 0.35, -size * 0.35);
          ctx.moveTo(size, -size);
          ctx.lineTo(size * 0.35, -size * 0.35);
          ctx.moveTo(-size, size);
          ctx.lineTo(-size * 0.35, size * 0.35);
          ctx.moveTo(size, size);
          ctx.lineTo(size * 0.35, size * 0.35);
          ctx.stroke();
          ctx.restore();
        } else {
          markerRef.current = null;
        }
      }

      // 7. First-person Glock + two-handed grip viewmodel
      if (cfg.showWeapon) {
        drawFirstPersonPistol(
          ctx,
          viewW,
          viewH,
          recoilRef.current,
          swayRef.current.x,
          swayRef.current.y,
          flashAlpha,
          cfg.showMuzzleFlash
        );
      }

      // 8. Fixed dead-center FPS crosshair
      if (gameStateRef.current === 'playing' || gameStateRef.current === 'countdown') {
        drawCenterCrosshair(ctx, viewW, viewH, cfg);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isTouchDevice, onTrackingChange]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 select-none overflow-hidden bg-[#3c4149]"
      style={{ touchAction: 'none' }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block h-full w-full"
        style={{ touchAction: 'none', cursor: isLocked ? 'none' : 'crosshair' }}
      />

      {/* Desktop Pointer Lock prompt (subtle, non-blocking pill below center crosshair) */}
      {gameState === 'playing' && !isTouchDevice && !isLocked && (
        <button
          type="button"
          onClick={requestLock}
          className="fixed left-1/2 top-[60%] z-30 -translate-x-1/2 rounded-full border border-primary/60 bg-black/70 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-primary backdrop-blur-sm transition hover:bg-primary hover:text-primary-foreground"
        >
          CLICK TO LOCK FPS AIM · DRAG OR CLICK
        </button>
      )}

      {/* Touch / Mobile ergonomic FIRE button */}
      {gameState === 'playing' && isTouchDevice && gameMode !== 'strafetrack' && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            fireShot();
          }}
          aria-label="Fire"
          className="fixed bottom-6 right-6 z-30 flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary/80 bg-primary/25 text-white shadow-[0_0_24px_rgba(34,230,240,0.4)] backdrop-blur-sm active:scale-95 active:bg-primary/50"
          style={{ touchAction: 'none' }}
        >
          <Crosshair className="h-8 w-8" />
        </button>
      )}

      {gameState === 'playing' && isTouchDevice && (
        <div className="pointer-events-none fixed bottom-6 left-5 z-30 rounded bg-black/45 px-2.5 py-1 font-mono text-[10px] text-white/80 backdrop-blur-sm">
          DRAG TO AIM
        </div>
      )}
    </div>
  );
};
