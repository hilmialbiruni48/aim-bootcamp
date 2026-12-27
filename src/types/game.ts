export type GameState = 'idle' | 'countdown' | 'playing' | 'paused' | 'finished';

export type GameMode =
  | 'gridshot'
  | 'microshot'
  | 'sixshot'
  | 'spidershot'
  | 'strafetrack'
  | 'reactshot';

export type ModeCategory = 'FLICKING' | 'PRECISION' | 'SPEED' | 'TRACKING' | 'REACTION';

export interface Target {
  id: string;
  /** Normalized virtual wall X coordinate in [0..1] */
  nx: number;
  /** Normalized virtual wall Y coordinate in [0..1] */
  ny: number;
  /** Normalized radius relative to min(wallW, wallH) */
  radiusRatio: number;
  spawnTime: number;
  /** Optional cell index for gridshot to prevent overlap */
  cellIndex?: number;
  /** Velocity in normalized units per second (strafetrack) */
  vx?: number;
  vy?: number;
  /** Spidershot anchor indicator */
  isCenter?: boolean;
  /** Reactshot max lifetime in ms */
  lifeMs?: number;
  /** StrafeTrack currently hovered/held */
  isTracked?: boolean;
  /** Seconds remaining before strafe direction jitter */
  turnTimer?: number;
}

export interface ShotPoint {
  nx: number;
  ny: number;
  hit: boolean;
  reactionMs?: number;
}

export interface GameStats {
  score: number;
  hits: number;
  misses: number;
  accuracy: number;
  streak: number;
  maxStreak: number;
  reactionTimes: number[];
  avgReactionTime: number;
  bestReactionTime: number;
  shots: ShotPoint[];
  /** For strafetrack: seconds spent on target vs total elapsed */
  trackTimeOn: number;
  trackTimeTotal: number;
  elapsedSeconds: number;
  /** Misses caused by target expiring (reactshot) */
  expired: number;
}

export interface GameModeConfig {
  id: GameMode;
  name: string;
  category: ModeCategory;
  description: string;
  /** Normalized target radius relative to min(wallW, wallH) */
  radiusRatio: number;
  targetCount: number;
  defaultDuration: number;
  /** Reference score per 60s for Master tier */
  masterScore60: number;
  /** Short tactical tip */
  tip: string;
}

export const DURATION_OPTIONS = [30, 60, 90] as const;
export type DurationOption = (typeof DURATION_OPTIONS)[number];

export const GAME_MODES: Record<GameMode, GameModeConfig> = {
  gridshot: {
    id: 'gridshot',
    name: 'GRIDSHOT',
    category: 'FLICKING',
    description: '3 orbs on a crisp 5×5 wall. Pure rhythm & speed.',
    radiusRatio: 0.088,
    targetCount: 3,
    defaultDuration: 60,
    masterScore60: 75000,
    tip: 'Keep your eyes ahead of your crosshair and build a steady beat.',
  },
  microshot: {
    id: 'microshot',
    name: 'MICROSHOT',
    category: 'PRECISION',
    description: 'Tiny clustered targets for fingertip micro-corrections.',
    radiusRatio: 0.044,
    targetCount: 3,
    defaultDuration: 60,
    masterScore60: 48000,
    tip: 'Slow down slightly to lock center before clicking.',
  },
  sixshot: {
    id: 'sixshot',
    name: 'SIXSHOT',
    category: 'SPEED',
    description: '6 small targets spread wide. High-tempo target switching.',
    radiusRatio: 0.056,
    targetCount: 6,
    defaultDuration: 60,
    masterScore60: 62000,
    tip: 'Plan a short path between neighboring orbs instead of zigzagging.',
  },
  spidershot: {
    id: 'spidershot',
    name: 'SPIDERSHOT',
    category: 'FLICKING',
    description: 'Alternates center anchor and wide outer flicks.',
    radiusRatio: 0.072,
    targetCount: 1,
    defaultDuration: 60,
    masterScore60: 54000,
    tip: 'Snap back to the center anchor cleanly after every outer flick.',
  },
  strafetrack: {
    id: 'strafetrack',
    name: 'STRAFETRACK',
    category: 'TRACKING',
    description: 'Hold pointer or finger on the strafing sphere.',
    radiusRatio: 0.086,
    targetCount: 1,
    defaultDuration: 45,
    masterScore60: 42000,
    tip: 'Match target speed smoothly instead of chasing in sharp jerks.',
  },
  reactshot: {
    id: 'reactshot',
    name: 'REACTSHOT',
    category: 'REACTION',
    description: 'One orb at a time with a shrinking timeout ring.',
    radiusRatio: 0.078,
    targetCount: 1,
    defaultDuration: 30,
    masterScore60: 36000,
    tip: 'Stay relaxed near center so peripheral vision catches each spawn.',
  },
};

export const MODE_ORDER: GameMode[] = [
  'gridshot',
  'microshot',
  'sixshot',
  'spidershot',
  'strafetrack',
  'reactshot',
];

export type RankTier =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'DIAMOND'
  | 'MASTER'
  | 'GRANDMASTER';

export interface RankInfo {
  tier: RankTier;
  /** 0..100 overall performance rating */
  rating: number;
  /** Progress percentage toward next tier (0..100) */
  nextProgress: number;
  color: string;
  bg: string;
  border: string;
}

export interface LeaderboardEntry {
  id: string;
  mode: GameMode;
  duration: number;
  score: number;
  accuracy: number;
  avgReactionTime: number;
  bestReactionTime: number;
  maxStreak: number;
  hits: number;
  misses: number;
  rankTier: RankTier;
  date: string;
}

export type CrosshairStyle = 'dot' | 'cross' | 'circle';

export interface AimSettings {
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairSize: number;
  sensitivity: number;
  invertY: boolean;
  showWeapon: boolean;
  soundEnabled: boolean;
  showShadows: boolean;
  showMuzzleFlash: boolean;
}

export const DEFAULT_SETTINGS: AimSettings = {
  crosshairStyle: 'dot',
  crosshairColor: '#22e6f0',
  crosshairSize: 5,
  sensitivity: 1.0,
  invertY: false,
  showWeapon: true,
  soundEnabled: true,
  showShadows: true,
  showMuzzleFlash: true,
};

export const CROSSHAIR_COLORS = [
  { name: 'Cyan', value: '#22e6f0' },
  { name: 'Green', value: '#22f08e' },
  { name: 'White', value: '#f8fafc' },
  { name: 'Yellow', value: '#f5c82e' },
  { name: 'Magenta', value: '#e879f9' },
];
