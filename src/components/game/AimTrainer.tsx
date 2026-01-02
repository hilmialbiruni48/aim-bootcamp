import { useRef, useCallback, useEffect, useState } from 'react';
import { useGameEngine } from '@/hooks/useGameEngine';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { StartScreen } from './StartScreen';
import { HUD } from './HUD';
import { GameCanvas } from './GameCanvas';
import { ResultScreen } from './ResultScreen';
import { PauseMenu } from './PauseMenu';
import { GameMode } from '@/types/game';

export const AimTrainer = () => {
  const playAreaRef = useRef<HTMLDivElement>(null);
  const { playHitSound, playMissSound, playStartSound, playEndSound } = useSoundEffects();
  const { entries, addEntry } = useLeaderboard();
  const prevGameState = useRef<string>('idle');
  const [newEntryId, setNewEntryId] = useState<string | undefined>();
  const [newRank, setNewRank] = useState<number | undefined>();

  const {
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
  } = useGameEngine(playAreaRef as React.RefObject<HTMLElement>);

  const handleStartGame = useCallback((mode: GameMode) => {
    startGame(mode);
  }, [startGame]);

  // Play sound effects on game state changes and save to leaderboard
  useEffect(() => {
    if (prevGameState.current !== gameState) {
      if (gameState === 'playing') {
        playStartSound();
        setNewEntryId(undefined);
        setNewRank(undefined);
      } else if (gameState === 'finished') {
        playEndSound();
        // Add score to leaderboard
        const rank = addEntry(stats);
        if (rank > 0) {
          setNewRank(rank);
          // Get the newest entry ID
          const latestEntries = JSON.parse(localStorage.getItem('aim-bootcamp-leaderboard') || '[]');
          const newEntry = latestEntries.find((e: { score: number }) => e.score === stats.score);
          if (newEntry) setNewEntryId(newEntry.id);
        }
      }
      prevGameState.current = gameState;
    }
  }, [gameState, playStartSound, playEndSound, addEntry, stats]);

  // Wrap handlers with sound effects
  const handleHitWithSound = useCallback((id: string) => {
    playHitSound();
    handleHit(id);
  }, [handleHit, playHitSound]);

  const handleMissWithSound = useCallback(() => {
    playMissSound();
    handleMiss();
  }, [handleMiss, playMissSound]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'playing' && e.key === 'Escape') {
        e.preventDefault();
        pauseGame();
      } else if (gameState === 'paused') {
        if (e.key === 'Escape') {
          e.preventDefault();
          resumeGame();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          resetGame();
          startGame(gameMode);
        } else if (e.key === 'q' || e.key === 'Q') {
          e.preventDefault();
          backToLobby();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, pauseGame, resumeGame, resetGame, startGame, gameMode, backToLobby]);

  const handleRestartFromPause = useCallback(() => {
    resetGame();
    startGame(gameMode);
  }, [resetGame, startGame, gameMode]);

  return (
    <div ref={playAreaRef} className="fixed inset-0 overflow-hidden">
      {gameState === 'idle' && (
        <StartScreen onStart={handleStartGame} leaderboardEntries={entries} />
      )}

      {gameState === 'playing' && (
        <>
          <HUD
            score={stats.score}
            timeLeft={timeLeft}
            accuracy={stats.accuracy}
            streak={stats.streak}
            onPause={pauseGame}
            onBackToLobby={backToLobby}
          />
          <GameCanvas
            targets={targets}
            targetRadius={targetRadius}
            onHit={handleHitWithSound}
            onMiss={handleMissWithSound}
            gameState={gameState}
          />
        </>
      )}

      {gameState === 'paused' && (
        <PauseMenu
          stats={stats}
          timeLeft={timeLeft}
          gameMode={gameMode}
          onResume={resumeGame}
          onRestart={handleRestartFromPause}
          onBackToLobby={backToLobby}
        />
      )}

      {gameState === 'finished' && (
        <ResultScreen
          stats={stats}
          gameMode={gameMode}
          onPlayAgain={resetGame}
          leaderboardEntries={entries}
          newEntryId={newEntryId}
          newRank={newRank}
        />
      )}
    </div>
  );
};
