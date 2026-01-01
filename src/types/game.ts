export interface Target {
  id: string;
  x: number;
  y: number;
  spawnTime: number;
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

export type GameState = 'idle' | 'playing' | 'finished';

export interface LeaderboardEntry {
  id: string;
  score: number;
  accuracy: number;
  avgReactionTime: number;
  maxStreak: number;
  date: string;
}
