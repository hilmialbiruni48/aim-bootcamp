import {
  GAME_MODES,
  GameMode,
  GameStats,
  RankInfo,
  RankTier,
  ShotPoint,
} from '@/types/game';

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
  floorY: number;
}

/**
 * Computes the projected back-wall rectangle for ANY viewport width/height.
 * Keeps generous breathing room for the top chevron HUD and grounded floor shadows.
 */
export function computeWallRect(viewW: number, viewH: number, parallaxX = 0, parallaxY = 0): WallRect {
  const safeTop = Math.max(58, Math.min(82, viewH * 0.11));
  const isPortrait = viewH > viewW * 1.1;

  // On portrait phones, widen wall horizontally so orbs stay large and tappable
  const sideInset = isPortrait ? viewW * 0.055 : Math.max(viewW * 0.1, Math.min(viewW * 0.18, (viewW - viewH * 1.45) * 0.45 + viewW * 0.12));
  const topInset = safeTop + (isPortrait ? viewH * 0.09 : viewH * 0.06);
  const bottomInset = isPortrait ? viewH * 0.2 : viewH * 0.23;

  const w = Math.max(200, viewW - sideInset * 2);
  const h = Math.max(180, viewH - topInset - bottomInset);
  const x = (viewW - w) / 2 + parallaxX;
  const y = topInset + parallaxY;

  return {
    x,
    y,
    w,
    h,
    floorY: y + h,
  };
}

/**
 * Converts normalized wall coordinates [0..1] to canvas pixel coordinates.
 * Applies a minimum touch-friendly pixel radius on small viewports.
 */
export function wallToScreen(
  nx: number,
  ny: number,
  radiusRatio: number,
  wall: WallRect,
  minRadiusPx = 14
): { x: number; y: number; r: number } {
  const base = Math.min(wall.w, wall.h);
  const r = Math.max(minRadiusPx, base * radiusRatio);
  const innerW = Math.max(1, wall.w - r * 2);
  const innerH = Math.max(1, wall.h - r * 2);

  return {
    x: wall.x + r + nx * innerW,
    y: wall.y + r + ny * innerH,
    r,
  };
}

/**
 * Inverse mapping from canvas pixel coordinates back to normalized wall coordinates [0..1].
 */
export function screenToWall(
  px: number,
  py: number,
  radiusRatio: number,
  wall: WallRect,
  minRadiusPx = 14
): { nx: number; ny: number } {
  const base = Math.min(wall.w, wall.h);
  const r = Math.max(minRadiusPx, base * radiusRatio);
  const innerW = Math.max(1, wall.w - r * 2);
  const innerH = Math.max(1, wall.h - r * 2);

  return {
    nx: Math.max(0, Math.min(1, (px - wall.x - r) / innerW)),
    ny: Math.max(0, Math.min(1, (py - wall.y - r) / innerH)),
  };
}

// ---------- True 3D FPS Camera Projection ----------

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Camera3D {
  yaw: number;   // radians, + = look right
  pitch: number; // radians, + = look up
}

export const ROOM_3D = {
  halfW: 8.4,
  floorY: -3.4,
  ceilY: 4.8,
  frontZ: -2.0,
  backZ: 14.0,
  targetZ: 12.1,
  wallSpanX: 8.8,
  wallMinY: -2.1,
  wallMaxY: 2.1,
  maxYaw: 0.78,
  maxPitch: 0.48,
} as const;

export function clampCamera(yaw: number, pitch: number): Camera3D {
  return {
    yaw: Math.max(-ROOM_3D.maxYaw, Math.min(ROOM_3D.maxYaw, yaw)),
    pitch: Math.max(-ROOM_3D.maxPitch, Math.min(ROOM_3D.maxPitch, pitch)),
  };
}

export function getCameraFocal(viewW: number, viewH: number): number {
  const fovY = (64 * Math.PI) / 180;
  const vertFocal = (viewH * 0.5) / Math.tan(fovY * 0.5);
  // Keep horizontal field comfortable on narrow portrait phones
  const minHalfHFov = (34 * Math.PI) / 180;
  const horizFocal = (viewW * 0.5) / Math.tan(minHalfHFov);
  return Math.min(vertFocal, horizFocal);
}

/** Transforms a world point into camera space (+X right, +Y up, +Z forward). */
export function worldToCamera(p: Vec3, cam: Camera3D): Vec3 {
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);

  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;
  const cy = p.y * cosP - z1 * sinP;
  const cz = p.y * sinP + z1 * cosP;

  return { x: x1, y: cy, z: cz };
}

export function projectCameraPoint(
  cp: Vec3,
  viewW: number,
  viewH: number,
  focal: number
): { x: number; y: number; z: number } | null {
  if (cp.z <= 0.15) return null;
  return {
    x: viewW * 0.5 + (cp.x / cp.z) * focal,
    y: viewH * 0.5 - (cp.y / cp.z) * focal,
    z: cp.z,
  };
}

export function projectWorldPoint(
  p: Vec3,
  cam: Camera3D,
  viewW: number,
  viewH: number,
  focal: number
): { x: number; y: number; z: number } | null {
  return projectCameraPoint(worldToCamera(p, cam), viewW, viewH, focal);
}

/** Converts normalized target coords [0..1] into world-space sphere center & radius. */
export function wallNormToWorld3D(
  nx: number,
  ny: number,
  radiusRatio: number
): { pos: Vec3; radius: number } {
  const spanY = ROOM_3D.wallMaxY - ROOM_3D.wallMinY;
  return {
    pos: {
      x: (nx - 0.5) * ROOM_3D.wallSpanX,
      y: ROOM_3D.wallMaxY - ny * spanY,
      z: ROOM_3D.targetZ,
    },
    radius: 0.18 + radiusRatio * 6.8,
  };
}

/** Projects the camera forward ray onto the target plane z=targetZ for heatmap recording. */
export function cameraRayToWallNorm(cam: Camera3D): { nx: number; ny: number } {
  // Camera forward (0,0,1) rotated back by (+pitch, +yaw) into world space
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);

  const dirX = sinY * cosP;
  const dirY = sinP;
  const dirZ = Math.max(0.05, cosY * cosP);

  const t = ROOM_3D.targetZ / dirZ;
  const wx = dirX * t;
  const wy = dirY * t;

  const nx = wx / ROOM_3D.wallSpanX + 0.5;
  const ny = (ROOM_3D.wallMaxY - wy) / (ROOM_3D.wallMaxY - ROOM_3D.wallMinY);
  return {
    nx: Math.max(0, Math.min(1, nx)),
    ny: Math.max(0, Math.min(1, ny)),
  };
}

/** Exact ray-sphere hit test along the center crosshair forward ray. */
export function rayHitsWorldSphere(
  center: Vec3,
  radius: number,
  cam: Camera3D,
  slop = 1.0
): { hit: boolean; dist: number; camPos: Vec3 } {
  const cp = worldToCamera(center, cam);
  const perp = Math.hypot(cp.x, cp.y);
  const hit = cp.z > 0.2 && perp <= radius * slop;
  return { hit, dist: cp.z, camPos: cp };
}

/** Approximate radians per mouse pixel for Aim Lab-like feel (1.0 ≈ 0.0022 rad/px ≈ ~0.126°/px). */
export function sensitivityToRadPerPx(sensitivity: number): number {
  return 0.0022 * Math.max(0.1, sensitivity);
}

/** Rough cm/360° reference at 800 DPI for display in settings. */
export function sensitivityToCm360(sensitivity: number, dpi = 800): number {
  const degPerPx = (sensitivityToRadPerPx(sensitivity) * 180) / Math.PI;
  const countsFor360 = 360 / Math.max(0.001, degPerPx);
  return Number(((countsFor360 / dpi) * 2.54).toFixed(1));
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function calculateScoreForHit(
  mode: GameMode,
  streak: number,
  reactionMs: number
): number {
  const base = mode === 'microshot' ? 120 : mode === 'sixshot' ? 110 : 100;
  const streakBonus = Math.min(50, streak * 5);
  const speedBonus =
    reactionMs < 250 ? 60 : reactionMs < 350 ? 40 : reactionMs < 500 ? 20 : 0;
  return base + streakBonus + speedBonus;
}

const RANK_BANDS: Array<{
  min: number;
  tier: RankTier;
  color: string;
  bg: string;
  border: string;
}> = [
  { min: 92, tier: 'GRANDMASTER', color: '#ff6b9d', bg: 'rgba(255, 107, 157, 0.14)', border: 'rgba(255, 107, 157, 0.5)' },
  { min: 80, tier: 'MASTER', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.14)', border: 'rgba(192, 132, 252, 0.5)' },
  { min: 66, tier: 'DIAMOND', color: '#22e6f0', bg: 'rgba(34, 230, 240, 0.14)', border: 'rgba(34, 230, 240, 0.5)' },
  { min: 52, tier: 'PLATINUM', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.5)' },
  { min: 38, tier: 'GOLD', color: '#f5b82e', bg: 'rgba(245, 184, 46, 0.14)', border: 'rgba(245, 184, 46, 0.5)' },
  { min: 24, tier: 'SILVER', color: '#cbd5e1', bg: 'rgba(203, 213, 225, 0.12)', border: 'rgba(203, 213, 225, 0.4)' },
  { min: 0, tier: 'BRONZE', color: '#d9915b', bg: 'rgba(217, 145, 91, 0.14)', border: 'rgba(217, 145, 91, 0.45)' },
];

export function computeRank(
  mode: GameMode,
  score: number,
  accuracy: number,
  duration: number
): RankInfo {
  const cfg = GAME_MODES[mode];
  const scaledMaster = cfg.masterScore60 * (duration / 60);
  const scoreRatio = Math.min(1.25, Math.max(0, score / Math.max(1, scaledMaster)));
  const accRatio = Math.min(1, Math.max(0, accuracy / 100));

  // Weighted blend: 70% normalized pace score, 30% accuracy
  const rating = Math.round(Math.min(100, (scoreRatio * 70) + (accRatio * 30)));

  const bandIndex = RANK_BANDS.findIndex((b) => rating >= b.min);
  const current = RANK_BANDS[bandIndex === -1 ? RANK_BANDS.length - 1 : bandIndex];
  const upper = bandIndex > 0 ? RANK_BANDS[bandIndex - 1].min : 100;
  const span = Math.max(1, upper - current.min);
  const nextProgress = bandIndex === 0
    ? 100
    : Math.min(100, Math.max(0, Math.round(((rating - current.min) / span) * 100)));

  return {
    tier: current.tier,
    rating,
    nextProgress,
    color: current.color,
    bg: current.bg,
    border: current.border,
  };
}

export function getRankBadgeMeta(tier: RankTier) {
  return RANK_BANDS.find((b) => b.tier === tier) ?? RANK_BANDS[RANK_BANDS.length - 1];
}

export interface AimInsight {
  kind: 'strength' | 'weakness' | 'neutral';
  title: string;
  detail: string;
}

/**
 * Produces Aim Lab-style directional bias & strength/weakness takeaways from real session shots.
 */
export function analyzePerformance(mode: GameMode, stats: GameStats): {
  biasLabel: string;
  biasX: number;
  biasY: number;
  insights: AimInsight[];
} {
  const misses: ShotPoint[] = stats.shots.filter((s) => !s.hit);
  const avgMissX = misses.length
    ? misses.reduce((sum, p) => sum + (p.nx - 0.5), 0) / misses.length
    : 0;
  const avgMissY = misses.length
    ? misses.reduce((sum, p) => sum + (p.ny - 0.5), 0) / misses.length
    : 0;

  const hLabel = avgMissX < -0.07 ? 'Left' : avgMissX > 0.07 ? 'Right' : '';
  const vLabel = avgMissY < -0.07 ? 'High' : avgMissY > 0.07 ? 'Low' : '';
  const biasLabel =
    misses.length < 3
      ? 'Minimal misses'
      : hLabel || vLabel
      ? `Misses tend ${[hLabel, vLabel].filter(Boolean).join('-')}`
      : 'Well centered';

  const insights: AimInsight[] = [];

  if (mode === 'strafetrack') {
    if (stats.accuracy >= 70) {
      insights.push({
        kind: 'strength',
        title: 'Smooth Tracking',
        detail: `Stayed on target ${stats.accuracy}% of the round.`,
      });
    } else if (stats.accuracy >= 45) {
      insights.push({
        kind: 'neutral',
        title: 'Steady Acquisition',
        detail: 'Focus on matching velocity smoothly when the orb reverses.',
      });
    } else {
      insights.push({
        kind: 'weakness',
        title: 'Target Drift',
        detail: 'Reduce reactive jerks — keep your aim slightly inside the orb path.',
      });
    }
    return { biasLabel: 'Continuous tracking', biasX: 0, biasY: 0, insights };
  }

  if (stats.accuracy >= 88) {
    insights.push({
      kind: 'strength',
      title: 'Precision Lock',
      detail: `${stats.accuracy}% accuracy — try pushing tempo faster next run.`,
    });
  } else if (stats.accuracy < 65 && stats.misses > 3) {
    insights.push({
      kind: 'weakness',
      title: 'Over-pacing',
      detail: `${stats.accuracy}% accuracy — pause 50ms longer to confirm center before shooting.`,
    });
  }

  if (stats.avgReactionTime > 0 && stats.avgReactionTime <= 340) {
    insights.push({
      kind: 'strength',
      title: 'Fast Acquisition',
      detail: `${stats.avgReactionTime}ms avg kill time (best ${stats.bestReactionTime}ms).`,
    });
  } else if (stats.avgReactionTime >= 550) {
    insights.push({
      kind: 'weakness',
      title: 'Slow Flick Tempo',
      detail: 'Start moving your eyes to the next orb immediately on impact.',
    });
  }

  if (stats.maxStreak >= 12) {
    insights.push({
      kind: 'strength',
      title: 'Hot Streak',
      detail: `Chained ${stats.maxStreak} consecutive hits for bonus points.`,
    });
  }

  if (stats.reactionTimes.length >= 8) {
    const half = Math.floor(stats.reactionTimes.length / 2);
    const firstHalf =
      stats.reactionTimes.slice(0, half).reduce((a, b) => a + b, 0) / half;
    const secondHalf =
      stats.reactionTimes.slice(half).reduce((a, b) => a + b, 0) /
      (stats.reactionTimes.length - half);

    if (secondHalf < firstHalf * 0.9) {
      insights.push({
        kind: 'strength',
        title: 'Strong Finish',
        detail: `Sped up by ${Math.round(firstHalf - secondHalf)}ms in the second half.`,
      });
    } else if (secondHalf > firstHalf * 1.15) {
      insights.push({
        kind: 'weakness',
        title: 'Late Fatigue',
        detail: `Slowed by ${Math.round(secondHalf - firstHalf)}ms late — relax grip tension.`,
      });
    }
  }

  if (hLabel || vLabel) {
    if (misses.length >= 4) {
      insights.push({
        kind: 'neutral',
        title: 'Directional Bias',
        detail: `${biasLabel}. Check posture, sensitivity, or thumb reach.`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      kind: 'neutral',
      title: 'Balanced Run',
      detail: 'Consistent accuracy and pacing — push score to climb to the next rank.',
    });
  }

  return { biasLabel, biasX: avgMissX, biasY: avgMissY, insights: insights.slice(0, 4) };
}
