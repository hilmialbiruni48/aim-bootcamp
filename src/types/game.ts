export interface Target {
  id: string;
  x: number;
  y: number;
  spawnTime: number;
  vx?: number; // velocity x for tracking mode
  vy?: number; // velocity y for tracking mode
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
  hitPositions: { x: number; y: number }[];
}

export type GameState = 'idle' | 'playing' | 'paused' | 'finished';

export type GameMode = 'classic' | 'precision' | 'speed' | 'tracking' | 'reaction';

export interface GameModeConfig {
  name: string;
  description: string;
  targetRadius: number;
  targetCount: number;
  duration: number;
}

export const GAME_MODES: Record<GameMode, GameModeConfig> = {
  classic: {
    name: 'CLASSIC',
    description: 'Standard training mode',
    targetRadius: 30,
    targetCount: 3,
    duration: 60,
  },
  precision: {
    name: 'PRECISION',
    description: 'Smaller targets for accuracy',
    targetRadius: 18,
    targetCount: 3,
    duration: 60,
  },
  speed: {
    name: 'SPEED',
    description: 'More targets, faster pace',
    targetRadius: 28,
    targetCount: 5,
    duration: 45,
  },
  tracking: {
    name: 'TRACKING',
    description: 'Moving targets',
    targetRadius: 32,
    targetCount: 2,
    duration: 45,
  },
  reaction: {
    name: 'REACTION',
    description: 'Single target, fastest click',
    targetRadius: 35,
    targetCount: 1,
    duration: 30,
  },
};

export interface LeaderboardEntry {
  id: string;
  score: number;
  accuracy: number;
  avgReactionTime: number;
  maxStreak: number;
  date: string;
  mode?: GameMode;
}
