import { useState, useCallback, useRef, useEffect } from 'react';
import {
  GAME_MODES,
  GameMode,
  GameState,
  GameStats,
  Target,
} from '@/types/game';
import { calculateScoreForHit } from '@/lib/aimUtils';

const MISS_PENALTY = 50;
const REACTSHOT_LIFE_MS = 1850;
const GRID_COLS = 5;
const GRID_ROWS = 4;

const genId = () => Math.random().toString(36).slice(2, 10);

function emptyStats(): GameStats {
  return {
    score: 0,
    hits: 0,
    misses: 0,
    accuracy: 100,
    streak: 0,
    maxStreak: 0,
    reactionTimes: [],
    avgReactionTime: 0,
    bestReactionTime: 0,
    shots: [],
    trackTimeOn: 0,
    trackTimeTotal: 0,
    elapsedSeconds: 0,
    expired: 0,
  };
}

function makeGridTarget(existing: Target[], radiusRatio: number): Target {
  const occupied = new Set(existing.map((t) => t.cellIndex));
  const totalCells = GRID_COLS * GRID_ROWS;
  const free: number[] = [];
  for (let i = 0; i < totalCells; i++) {
    if (!occupied.has(i)) free.push(i);
  }
  const cellIndex = free.length
    ? free[Math.floor(Math.random() * free.length)]
    : Math.floor(Math.random() * totalCells);
  const col = cellIndex % GRID_COLS;
  const row = Math.floor(cellIndex / GRID_COLS);

  // Classic Aim Lab centered cluster feel
  const nx = 0.08 + (col / (GRID_COLS - 1)) * 0.84;
  const ny = 0.08 + (row / (GRID_ROWS - 1)) * 0.84;

  return {
    id: genId(),
    nx,
    ny,
    radiusRatio,
    cellIndex,
    spawnTime: performance.now(),
  };
}

function makeFreeTarget(
  mode: GameMode,
  existing: Target[],
  radiusRatio: number,
  spiderNextCenter: boolean
): Target {
  const now = performance.now();

  if (mode === 'gridshot') {
    return makeGridTarget(existing, radiusRatio);
  }

  if (mode === 'spidershot') {
    if (spiderNextCenter) {
      return {
        id: genId(),
        nx: 0.5,
        ny: 0.5,
        radiusRatio: radiusRatio * 0.96,
        spawnTime: now,
        isCenter: true,
      };
    }
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.28 + Math.random() * 0.2;
    return {
      id: genId(),
      nx: Math.max(0.04, Math.min(0.96, 0.5 + Math.cos(angle) * dist)),
      ny: Math.max(0.05, Math.min(0.95, 0.5 + Math.sin(angle) * dist * 0.95)),
      radiusRatio,
      spawnTime: now,
      isCenter: false,
    };
  }

  if (mode === 'strafetrack') {
    const dir = Math.random() < 0.5 ? -1 : 1;
    return {
      id: genId(),
      nx: 0.5,
      ny: 0.45 + (Math.random() - 0.5) * 0.18,
      radiusRatio,
      spawnTime: now,
      vx: dir * (0.28 + Math.random() * 0.14),
      vy: (Math.random() - 0.5) * 0.14,
      isTracked: false,
      turnTimer: 0.9 + Math.random() * 1.1,
    };
  }

  // microshot / sixshot / reactshot with simple minimum distance check
  const spread = mode === 'microshot' ? 0.3 : mode === 'reactshot' ? 0.82 : 0.92;
  const minDist = mode === 'microshot' ? 0.14 : 0.18;

  for (let attempt = 0; attempt < 25; attempt++) {
    const nx = 0.5 + (Math.random() - 0.5) * spread;
    const ny = 0.5 + (Math.random() - 0.5) * spread;
    const ok = existing.every((t) => Math.hypot(t.nx - nx, t.ny - ny) >= minDist);
    if (ok || attempt === 24) {
      return {
        id: genId(),
        nx: Math.max(0.02, Math.min(0.98, nx)),
        ny: Math.max(0.02, Math.min(0.98, ny)),
        radiusRatio,
        spawnTime: now,
        lifeMs: mode === 'reactshot' ? REACTSHOT_LIFE_MS : undefined,
      };
    }
  }

  return {
    id: genId(),
    nx: 0.5,
    ny: 0.5,
    radiusRatio,
    spawnTime: now,
  };
}

export const useGameEngine = () => {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [gameMode, setGameMode] = useState<GameMode>('gridshot');
  const [duration, setDuration] = useState<number>(GAME_MODES.gridshot.defaultDuration);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_MODES.gridshot.defaultDuration);
  const [countdown, setCountdown] = useState<number>(3);
  const [targets, setTargets] = useState<Target[]>([]);
  const [stats, setStats] = useState<GameStats>(emptyStats);

  // Refs for low-latency pointer tracking & rAF loop without React churn
  const gameStateRef = useRef<GameState>('idle');
  const modeRef = useRef<GameMode>('gridshot');
  const spiderNextCenterRef = useRef<boolean>(false);
  const pointerOnTargetRef = useRef<boolean>(false);
  const lastFrameRef = useRef<number>(0);
  const remainingRef = useRef<number>(60);
  const trackScoreAccumRef = useRef<number>(0);
  const targetsRef = useRef<Target[]>([]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);

  const spawnInitialTargets = useCallback((mode: GameMode) => {
    const cfg = GAME_MODES[mode];
    const list: Target[] = [];
    spiderNextCenterRef.current = mode === 'spidershot';
    for (let i = 0; i < cfg.targetCount; i++) {
      list.push(makeFreeTarget(mode, list, cfg.radiusRatio, spiderNextCenterRef.current));
    }
    if (mode === 'spidershot') {
      spiderNextCenterRef.current = false;
    }
    targetsRef.current = list;
    setTargets(list);
  }, []);

  const startGame = useCallback(
    (mode: GameMode, customDuration?: number) => {
      const dur = customDuration ?? GAME_MODES[mode].defaultDuration;
      setGameMode(mode);
      modeRef.current = mode;
      setDuration(dur);
      setTimeLeft(dur);
      remainingRef.current = dur;
      trackScoreAccumRef.current = 0;
      pointerOnTargetRef.current = false;
      setStats(emptyStats());
      setCountdown(3);
      setGameState('countdown');
      gameStateRef.current = 'countdown';
      spawnInitialTargets(mode);
    },
    [spawnInitialTargets]
  );

  // Countdown step (3 → 2 → 1 → play)
  useEffect(() => {
    if (gameState !== 'countdown') return;
    const id = window.setTimeout(() => {
      if (countdown <= 1) {
        // Refresh spawn times so reaction time starts when play begins
        const now = performance.now();
        setTargets((prev) => prev.map((t) => ({ ...t, spawnTime: now })));
        lastFrameRef.current = performance.now();
        setGameState('playing');
      } else {
        setCountdown((c) => c - 1);
      }
    }, 680);
    return () => clearTimeout(id);
  }, [gameState, countdown]);

  // Main real-time loop (timer, strafetrack movement/scoring, reactshot expiry)
  useEffect(() => {
    if (gameState !== 'playing') return;

    let rafId = 0;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      remainingRef.current = Math.max(0, remainingRef.current - dt);
      setTimeLeft(remainingRef.current);

      const mode = modeRef.current;
      const cfg = GAME_MODES[mode];

      if (mode === 'strafetrack') {
        const isOn = pointerOnTargetRef.current;

        setTargets((prev) =>
          prev.map((t) => {
            let nx = t.nx + (t.vx ?? 0) * dt;
            let ny = t.ny + (t.vy ?? 0) * dt;
            let vx = t.vx ?? 0.3;
            let vy = t.vy ?? 0;
            let turnTimer = (t.turnTimer ?? 1.2) - dt;

            if (nx < 0.04 || nx > 0.96) {
              vx = -vx;
              nx = Math.max(0.04, Math.min(0.96, nx));
            }
            if (ny < 0.08 || ny > 0.92) {
              vy = -vy;
              ny = Math.max(0.08, Math.min(0.92, ny));
            }
            if (turnTimer <= 0) {
              if (Math.random() < 0.65) vx = -vx;
              const spd = 0.28 + Math.random() * 0.22;
              vx = Math.sign(vx || 1) * spd;
              vy = (Math.random() - 0.5) * 0.2;
              turnTimer = 0.65 + Math.random() * 1.15;
            }
            return { ...t, nx, ny, vx, vy, turnTimer, isTracked: isOn };
          })
        );

        trackScoreAccumRef.current += isOn ? dt * 950 : 0;
        const gained = Math.floor(trackScoreAccumRef.current);
        if (gained > 0) trackScoreAccumRef.current -= gained;

        setStats((prev) => {
          const trackTimeTotal = prev.trackTimeTotal + dt;
          const trackTimeOn = prev.trackTimeOn + (isOn ? dt : 0);
          const acc = trackTimeTotal > 0 ? Math.round((trackTimeOn / trackTimeTotal) * 100) : 100;
          return {
            ...prev,
            score: prev.score + gained,
            accuracy: acc,
            hits: Math.round(trackTimeOn * 10),
            misses: Math.round((trackTimeTotal - trackTimeOn) * 10),
            trackTimeOn,
            trackTimeTotal,
            elapsedSeconds: prev.elapsedSeconds + dt,
          };
        });
      } else if (mode === 'reactshot') {
        const cur = targetsRef.current[0];
        if (cur && cur.lifeMs && now - cur.spawnTime >= cur.lifeMs) {
          const replacement = makeFreeTarget(mode, [], cfg.radiusRatio, false);
          targetsRef.current = [replacement];
          setTargets([replacement]);
          setStats((prev) => {
            const newMisses = prev.misses + 1;
            const total = prev.hits + newMisses;
            return {
              ...prev,
              score: Math.max(0, prev.score - MISS_PENALTY),
              misses: newMisses,
              expired: prev.expired + 1,
              streak: 0,
              accuracy: total > 0 ? Math.round((prev.hits / total) * 100) : 0,
              shots: [...prev.shots, { nx: cur.nx, ny: cur.ny, hit: false }],
              elapsedSeconds: prev.elapsedSeconds + dt,
            };
          });
        } else {
          setStats((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + dt }));
        }
      } else {
        setStats((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + dt }));
      }

      if (remainingRef.current <= 0) {
        setTargets([]);
        setGameState('finished');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState]);

  const setTrackingActive = useCallback((active: boolean) => {
    pointerOnTargetRef.current = active;
  }, []);

  const handleHit = useCallback(
    (targetId: string, shotNx: number, shotNy: number): { points: number; reactionMs: number; streak: number } | null => {
      if (gameStateRef.current !== 'playing') return null;
      const mode = modeRef.current;
      if (mode === 'strafetrack') return null;

      const curTargets = targetsRef.current;
      const target = curTargets.find((t) => t.id === targetId);
      if (!target) return null;

      const reactionMs = Math.max(1, Math.round(performance.now() - target.spawnTime));
      const cfg = GAME_MODES[mode];

      let nextStreak = 1;
      let points = 100;

      setStats((prev) => {
        nextStreak = prev.streak + 1;
        points = calculateScoreForHit(mode, nextStreak, reactionMs);
        const newHits = prev.hits + 1;
        const total = newHits + prev.misses;
        const newRTs = [...prev.reactionTimes, reactionMs];
        const avg = Math.round(newRTs.reduce((a, b) => a + b, 0) / newRTs.length);
        const best = prev.bestReactionTime > 0 ? Math.min(prev.bestReactionTime, reactionMs) : reactionMs;

        return {
          ...prev,
          score: prev.score + points,
          hits: newHits,
          accuracy: Math.round((newHits / total) * 100),
          streak: nextStreak,
          maxStreak: Math.max(prev.maxStreak, nextStreak),
          reactionTimes: newRTs,
          avgReactionTime: avg,
          bestReactionTime: best,
          shots: [...prev.shots, { nx: shotNx, ny: shotNy, hit: true, reactionMs }],
        };
      });

      const others = curTargets.filter((t) => t.id !== targetId);
      const isNextCenter = mode === 'spidershot' ? spiderNextCenterRef.current : false;
      const replacement = makeFreeTarget(mode, others, cfg.radiusRatio, isNextCenter);
      if (mode === 'spidershot') {
        spiderNextCenterRef.current = !spiderNextCenterRef.current;
      }

      const nextTargets = curTargets.map((t) => (t.id === targetId ? replacement : t));
      targetsRef.current = nextTargets;
      setTargets(nextTargets);

      return { points, reactionMs, streak: nextStreak };
    },
    []
  );

  const handleMiss = useCallback((shotNx: number, shotNy: number) => {
    if (gameStateRef.current !== 'playing') return;
    if (modeRef.current === 'strafetrack') return;

    setStats((prev) => {
      const newMisses = prev.misses + 1;
      const total = prev.hits + newMisses;
      return {
        ...prev,
        score: Math.max(0, prev.score - MISS_PENALTY),
        misses: newMisses,
        accuracy: total > 0 ? Math.round((prev.hits / total) * 100) : 0,
        streak: 0,
        shots: [...prev.shots, { nx: shotNx, ny: shotNy, hit: false }],
      };
    });
  }, []);

  const pauseGame = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    pointerOnTargetRef.current = false;
    setGameState('paused');
  }, []);

  const resumeGame = useCallback(() => {
    if (gameStateRef.current !== 'paused') return;
    lastFrameRef.current = performance.now();
    setGameState('playing');
  }, []);

  const restartGame = useCallback(() => {
    startGame(modeRef.current, duration);
  }, [startGame, duration]);

  const backToLobby = useCallback(() => {
    pointerOnTargetRef.current = false;
    setTargets([]);
    setGameState('idle');
    setStats(emptyStats());
    setTimeLeft(GAME_MODES[modeRef.current].defaultDuration);
  }, []);

  return {
    gameState,
    gameMode,
    duration,
    timeLeft,
    countdown,
    targets,
    stats,
    startGame,
    handleHit,
    handleMiss,
    setTrackingActive,
    pauseGame,
    resumeGame,
    restartGame,
    backToLobby,
  };
};
