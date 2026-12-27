import { useState, useCallback } from 'react';
import {
  AimSettings,
  DEFAULT_SETTINGS,
  GAME_MODES,
  GameMode,
  GameStats,
  LeaderboardEntry,
  RankTier,
} from '@/types/game';
import { computeRank } from '@/lib/aimUtils';

const LEADERBOARD_KEY = 'aim-bootcamp-leaderboard-v2';
const SETTINGS_KEY = 'aim-bootcamp-settings-v1';
const MAX_ENTRIES_PER_MODE = 10;

const LEGACY_MODE_MAP: Record<string, GameMode> = {
  classic: 'gridshot',
  precision: 'microshot',
  speed: 'sixshot',
  tracking: 'strafetrack',
  reaction: 'reactshot',
};

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    // Migrate legacy v1 scores gracefully if present
    const legacyRaw = localStorage.getItem('aim-bootcamp-leaderboard');
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (Array.isArray(legacy)) {
        return legacy.map((e) => {
          const mode: GameMode =
            (e.mode && LEGACY_MODE_MAP[e.mode]) ||
            (e.mode && e.mode in GAME_MODES ? e.mode : 'gridshot');
          const duration = GAME_MODES[mode].defaultDuration;
          const score = Number(e.score) || 0;
          const accuracy = Number(e.accuracy) || 0;
          return {
            id: String(e.id || Date.now() + Math.random()),
            mode,
            duration,
            score,
            accuracy,
            avgReactionTime: Number(e.avgReactionTime) || 0,
            bestReactionTime: Number(e.avgReactionTime) || 0,
            maxStreak: Number(e.maxStreak) || 0,
            hits: 0,
            misses: 0,
            rankTier: computeRank(mode, score, accuracy, duration).tier,
            date: String(e.date || new Date().toLocaleDateString()),
          };
        });
      }
    }
  } catch {
    return [];
  }
  return [];
}

function loadSettings(): AimSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const useLeaderboard = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>(loadLeaderboard);

  const addEntry = useCallback(
    (
      mode: GameMode,
      duration: number,
      stats: GameStats
    ): { entry: LeaderboardEntry; rank: number; isPB: boolean; prevBest: number } => {
      const rankInfo = computeRank(mode, stats.score, stats.accuracy, duration);
      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode,
        duration,
        score: stats.score,
        accuracy: stats.accuracy,
        avgReactionTime: stats.avgReactionTime,
        bestReactionTime: stats.bestReactionTime,
        maxStreak: stats.maxStreak,
        hits: stats.hits,
        misses: stats.misses,
        rankTier: rankInfo.tier as RankTier,
        date: new Date().toLocaleDateString(),
      };

      const modeExisting = entries.filter((e) => e.mode === mode);
      const prevBest = modeExisting.length
        ? Math.max(...modeExisting.map((e) => e.score))
        : 0;
      const isPB = stats.score > prevBest;

      const updatedMode = [...modeExisting, entry]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_ENTRIES_PER_MODE);
      const others = entries.filter((e) => e.mode !== mode);
      const merged = [...others, ...updatedMode];

      setEntries(merged);
      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(merged));
      } catch {
        // Storage quota full — keep in memory
      }

      const idx = updatedMode.findIndex((e) => e.id === entry.id);
      return {
        entry,
        rank: idx === -1 ? 0 : idx + 1,
        isPB,
        prevBest,
      };
    },
    [entries]
  );

  const getEntriesForMode = useCallback(
    (mode: GameMode) =>
      entries
        .filter((e) => e.mode === mode)
        .sort((a, b) => b.score - a.score),
    [entries]
  );

  const getBestForMode = useCallback(
    (mode: GameMode): LeaderboardEntry | null => {
      const list = entries.filter((e) => e.mode === mode);
      if (!list.length) return null;
      return list.reduce((best, cur) => (cur.score > best.score ? cur : best));
    },
    [entries]
  );

  const clearMode = useCallback(
    (mode: GameMode) => {
      const filtered = entries.filter((e) => e.mode !== mode);
      setEntries(filtered);
      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(filtered));
      } catch {
        // ignore
      }
    },
    [entries]
  );

  return { entries, addEntry, getEntriesForMode, getBestForMode, clearMode };
};

export const useAimSettings = () => {
  const [settings, setSettings] = useState<AimSettings>(loadSettings);

  const updateSettings = useCallback((patch: Partial<AimSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return { settings, updateSettings };
};
