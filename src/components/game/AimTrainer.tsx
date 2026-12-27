import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameEngine } from '@/hooks/useGameEngine';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useAimSettings, useLeaderboard } from '@/hooks/useLeaderboard';
import { StartScreen } from './StartScreen';
import { HUD } from './HUD';
import { GameCanvas } from './GameCanvas';
import { PauseMenu } from './PauseMenu';
import { ResultScreen } from './ResultScreen';
import { SettingsModal } from './SettingsModal';
import { GameMode } from '@/types/game';

interface FinishMeta {
  highlightId?: string;
  rankPosition?: number;
  isPB: boolean;
  prevBest: number;
}

export const AimTrainer = () => {
  const { settings, updateSettings } = useAimSettings();
  const {
    addEntry,
    getEntriesForMode,
    getBestForMode,
    clearMode,
  } = useLeaderboard();
  const {
    unlockAudio,
    playHitSound,
    playMissSound,
    playCountdownTick,
    playEndSound,
  } = useSoundEffects(settings.soundEnabled);

  const {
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
  } = useGameEngine();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [finishMeta, setFinishMeta] = useState<FinishMeta>({ isPB: false, prevBest: 0 });
  const prevStateRef = useRef(gameState);

  const handleStart = useCallback(
    (mode: GameMode, dur: number) => {
      unlockAudio();
      setFinishMeta({ isPB: false, prevBest: 0 });
      startGame(mode, dur);
    },
    [startGame, unlockAudio]
  );

  // Countdown tick sound and finish transition handling
  useEffect(() => {
    if (gameState === 'countdown') {
      playCountdownTick(false);
    } else if (gameState === 'playing' && prevStateRef.current === 'countdown') {
      playCountdownTick(true);
    } else if (prevStateRef.current !== 'finished' && gameState === 'finished') {
      playEndSound();
      const saved = addEntry(gameMode, duration, stats);
      setFinishMeta({
        highlightId: saved.entry.id,
        rankPosition: saved.rank || undefined,
        isPB: saved.isPB,
        prevBest: saved.prevBest,
      });
    }
    prevStateRef.current = gameState;
  }, [gameState, countdown, gameMode, duration, stats, addEntry, playCountdownTick, playEndSound]);

  const handleHitWithSound = useCallback(
    (id: string, nx: number, ny: number) => {
      const result = handleHit(id, nx, ny);
      if (result) {
        playHitSound(result.streak);
      }
      return result;
    },
    [handleHit, playHitSound]
  );

  const handleMissWithSound = useCallback(
    (nx: number, ny: number) => {
      playMissSound();
      handleMiss(nx, ny);
    },
    [handleMiss, playMissSound]
  );

  const toggleSound = useCallback(() => {
    updateSettings({ soundEnabled: !settings.soundEnabled });
  }, [settings.soundEnabled, updateSettings]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }
      if (gameState === 'playing' && e.key === 'Escape') {
        e.preventDefault();
        pauseGame();
      } else if (gameState === 'playing' && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        restartGame();
      } else if (gameState === 'paused') {
        if (e.key === 'Escape') {
          e.preventDefault();
          resumeGame();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          restartGame();
        } else if (e.key === 'q' || e.key === 'Q') {
          e.preventDefault();
          backToLobby();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, gameState, pauseGame, resumeGame, restartGame, backToLobby]);

  const inArena = gameState === 'countdown' || gameState === 'playing' || gameState === 'paused';

  return (
    <div className="min-h-dvh w-full bg-background text-foreground">
      {gameState === 'idle' && (
        <StartScreen
          initialMode={gameMode}
          settings={settings}
          onStart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleSound={toggleSound}
          getBestForMode={getBestForMode}
          getEntriesForMode={getEntriesForMode}
          onClearMode={clearMode}
        />
      )}

      {inArena && (
        <>
          <GameCanvas
            targets={targets}
            gameMode={gameMode}
            gameState={gameState}
            settings={settings}
            onHit={handleHitWithSound}
            onMiss={handleMissWithSound}
            onTrackingChange={setTrackingActive}
          />
          <HUD
            gameMode={gameMode}
            score={stats.score}
            timeLeft={timeLeft}
            accuracy={stats.accuracy}
            streak={stats.streak}
            soundEnabled={settings.soundEnabled}
            onToggleSound={toggleSound}
            onPause={pauseGame}
            onRestart={restartGame}
            onBackToLobby={backToLobby}
          />
          {gameState === 'countdown' && (
            <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/25">
              <span className="font-display text-7xl font-black text-white drop-shadow-[0_0_24px_rgba(34,230,240,0.85)] sm:text-8xl">
                {countdown}
              </span>
              <span className="mt-2 rounded bg-black/55 px-3 py-1 font-mono text-xs tracking-widest text-primary">
                {gameMode === 'strafetrack' ? 'HOLD ON THE ORB' : 'GET READY'}
              </span>
            </div>
          )}
          {gameState === 'paused' && (
            <PauseMenu
              stats={stats}
              timeLeft={timeLeft}
              gameMode={gameMode}
              onResume={resumeGame}
              onRestart={restartGame}
              onBackToLobby={backToLobby}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
        </>
      )}

      {gameState === 'finished' && (
        <ResultScreen
          stats={stats}
          gameMode={gameMode}
          duration={duration}
          leaderboardEntries={getEntriesForMode(gameMode)}
          highlightId={finishMeta.highlightId}
          rankPosition={finishMeta.rankPosition}
          isPB={finishMeta.isPB}
          prevBest={finishMeta.prevBest}
          onPlayAgain={() => handleStart(gameMode, duration)}
          onBackToLobby={backToLobby}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
