import { useState, useEffect, useCallback } from 'react';
import { LeaderboardEntry, GameStats } from '@/types/game';

const STORAGE_KEY = 'reflex-protocol-leaderboard';
const MAX_ENTRIES = 10;

export const useLeaderboard = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setEntries(JSON.parse(stored));
      } catch {
        setEntries([]);
      }
    }
  }, []);

  const addEntry = useCallback((stats: GameStats): number => {
    const newEntry: LeaderboardEntry = {
      id: Date.now().toString(),
      score: stats.score,
      accuracy: stats.accuracy,
      avgReactionTime: stats.avgReactionTime,
      maxStreak: stats.maxStreak,
      date: new Date().toLocaleDateString(),
    };

    const updatedEntries = [...entries, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);

    setEntries(updatedEntries);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));

    // Return the rank (1-indexed, or 0 if not in top 10)
    const rank = updatedEntries.findIndex(e => e.id === newEntry.id);
    return rank === -1 ? 0 : rank + 1;
  }, [entries]);

  const clearLeaderboard = useCallback(() => {
    setEntries([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { entries, addEntry, clearLeaderboard };
};
