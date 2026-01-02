import { useState, useCallback, useRef, useEffect } from 'react';
import { Target, GameStats, GameState, GameMode, GAME_MODES } from '@/types/game';

const HIT_SCORE = 100;
const MISS_PENALTY = 50;

const generateId = () => Math.random().toString(36).substr(2, 9);

export const useGameEngine = (playAreaRef: React.RefObject<HTMLElement>) => {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [timeLeft, setTimeLeft] = useState(GAME_MODES.classic.duration);
  const [targets, setTargets] = useState<Target[]>([]);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    hits: 0,
    misses: 0,
    accuracy: 100,
    streak: 0,
    maxStreak: 0,
    reactionTimes: [],
    avgReactionTime: 0,
    hitPositions: [],
  });
  const [pausedTimeLeft, setPausedTimeLeft] = useState<number | null>(null);

  const timerRef = useRef<number | null>(null);

  const modeConfig = GAME_MODES[gameMode];
  const targetRadius = modeConfig.targetRadius;

  const generateTarget = useCallback((mode: GameMode = gameMode): Target => {
    const padding = targetRadius + 20;
    const areaWidth = playAreaRef.current?.clientWidth || 800;
    const areaHeight = playAreaRef.current?.clientHeight || 600;

    const isTracking = mode === 'tracking';
    const speed = 2 + Math.random() * 2; // Random speed between 2-4
    const angle = Math.random() * Math.PI * 2; // Random direction

    return {
      id: generateId(),
      x: padding + Math.random() * (areaWidth - 2 * padding),
      y: padding + Math.random() * (areaHeight - 2 * padding),
      spawnTime: performance.now(),
      vx: isTracking ? Math.cos(angle) * speed : undefined,
      vy: isTracking ? Math.sin(angle) * speed : undefined,
    };
  }, [playAreaRef, targetRadius, gameMode]);

  const initializeTargets = useCallback((targetCount: number) => {
    const newTargets: Target[] = [];
    for (let i = 0; i < targetCount; i++) {
      newTargets.push(generateTarget());
    }
    setTargets(newTargets);
  }, [generateTarget]);

  const startGame = useCallback((mode: GameMode = 'classic') => {
    setGameMode(mode);
    const config = GAME_MODES[mode];
    setGameState('playing');
    setTimeLeft(config.duration);
    setStats({
      score: 0,
      hits: 0,
      misses: 0,
      accuracy: 100,
      streak: 0,
      maxStreak: 0,
      reactionTimes: [],
      avgReactionTime: 0,
      hitPositions: [],
    });
    initializeTargets(config.targetCount);
  }, [initializeTargets]);

  const endGame = useCallback(() => {
    setGameState('finished');
    setTargets([]);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleHit = useCallback((targetId: string) => {
    const now = performance.now();
    const target = targets.find(t => t.id === targetId);

    if (!target || gameState !== 'playing') return;

    const reactionTime = now - target.spawnTime;

    setStats(prev => {
      const newReactionTimes = [...prev.reactionTimes, reactionTime];
      const newHits = prev.hits + 1;
      const totalClicks = newHits + prev.misses;
      const newStreak = prev.streak + 1;
      const newMaxStreak = Math.max(prev.maxStreak, newStreak);

      return {
        ...prev,
        score: prev.score + HIT_SCORE,
        hits: newHits,
        accuracy: Math.round((newHits / totalClicks) * 100),
        streak: newStreak,
        maxStreak: newMaxStreak,
        reactionTimes: newReactionTimes,
        avgReactionTime: Math.round(
          newReactionTimes.reduce((a, b) => a + b, 0) / newReactionTimes.length
        ),
        hitPositions: [...prev.hitPositions, { x: target.x, y: target.y }],
      };
    });

    // Replace the hit target with a new one
    setTargets(prev =>
      prev.map(t => t.id === targetId ? generateTarget() : t)
    );
  }, [targets, gameState, generateTarget]);

  const handleMiss = useCallback(() => {
    if (gameState !== 'playing') return;

    setStats(prev => {
      const newMisses = prev.misses + 1;
      const totalClicks = prev.hits + newMisses;

      return {
        ...prev,
        score: Math.max(0, prev.score - MISS_PENALTY),
        misses: newMisses,
        accuracy: prev.hits > 0 ? Math.round((prev.hits / totalClicks) * 100) : 0,
        streak: 0,
      };
    });
  }, [gameState]);

  const resetGame = useCallback(() => {
    setGameState('idle');
    setTimeLeft(GAME_MODES[gameMode].duration);
    setTargets([]);
    setStats({
      score: 0,
      hits: 0,
      misses: 0,
      accuracy: 100,
      streak: 0,
      maxStreak: 0,
      reactionTimes: [],
      avgReactionTime: 0,
      hitPositions: [],
    });
  }, [gameMode]);

  const pauseGame = useCallback(() => {
    if (gameState !== 'playing') return;
    setGameState('paused');
    setPausedTimeLeft(timeLeft);
  }, [gameState, timeLeft]);

  const resumeGame = useCallback(() => {
    if (gameState !== 'paused') return;
    setGameState('playing');
    if (pausedTimeLeft !== null) {
      setTimeLeft(pausedTimeLeft);
      setPausedTimeLeft(null);
    }
  }, [gameState, pausedTimeLeft]);

  const backToLobby = useCallback(() => {
    resetGame();
  }, [resetGame]);

  // Timer effect
  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameState, endGame]);

  // Target movement effect for tracking mode
  useEffect(() => {
    if (gameState !== 'playing' || gameMode !== 'tracking') return;

    const moveTargets = () => {
      const areaWidth = playAreaRef.current?.clientWidth || 800;
      const areaHeight = playAreaRef.current?.clientHeight || 600;
      const padding = targetRadius + 20;

      setTargets(prev => prev.map(target => {
        if (target.vx === undefined || target.vy === undefined) return target;

        let newX = target.x + target.vx;
        let newY = target.y + target.vy;
        let newVx = target.vx;
        let newVy = target.vy;

        // Bounce off walls
        if (newX < padding || newX > areaWidth - padding) {
          newVx = -newVx;
          newX = Math.max(padding, Math.min(areaWidth - padding, newX));
        }
        if (newY < padding || newY > areaHeight - padding) {
          newVy = -newVy;
          newY = Math.max(padding, Math.min(areaHeight - padding, newY));
        }

        return { ...target, x: newX, y: newY, vx: newVx, vy: newVy };
      }));
    };

    const intervalId = setInterval(moveTargets, 16); // ~60fps
    return () => clearInterval(intervalId);
  }, [gameState, gameMode, targetRadius, playAreaRef]);

  return {
    gameState,
    gameMode,
    timeLeft,
    targets,
    stats,
    targetRadius,
    startGame,
    handleHit,
    handleMiss,
    resetGame,
    pauseGame,
    resumeGame,
    backToLobby,
  };
};
