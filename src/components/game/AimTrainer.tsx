import { useRef, useCallback, useEffect } from 'react';
import { useGameEngine } from '@/hooks/useGameEngine';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { StartScreen } from './StartScreen';
import { HUD } from './HUD';
import { GameCanvas } from './GameCanvas';
import { ResultScreen } from './ResultScreen';

export const AimTrainer = () => {
  const playAreaRef = useRef<HTMLDivElement>(null);
  const { playHitSound, playMissSound, playStartSound, playEndSound } = useSoundEffects();
  const prevGameState = useRef<string>('idle');
  
  const {
    gameState,
    timeLeft,
    targets,
    stats,
    targetRadius,
    startGame,
    handleHit,
    handleMiss,
    resetGame,
  } = useGameEngine(playAreaRef as React.RefObject<HTMLElement>);

  // Play sound effects on game state changes
  useEffect(() => {
    if (prevGameState.current !== gameState) {
      if (gameState === 'playing') {
        playStartSound();
      } else if (gameState === 'finished') {
        playEndSound();
      }
      prevGameState.current = gameState;
    }
  }, [gameState, playStartSound, playEndSound]);

  // Wrap handlers with sound effects
  const handleHitWithSound = useCallback((id: string) => {
    playHitSound();
    handleHit(id);
  }, [handleHit, playHitSound]);

  const handleMissWithSound = useCallback(() => {
    playMissSound();
    handleMiss();
  }, [handleMiss, playMissSound]);

  return (
    <div ref={playAreaRef} className="fixed inset-0 overflow-hidden">
      {gameState === 'idle' && (
        <StartScreen onStart={startGame} />
      )}

      {gameState === 'playing' && (
        <>
          <HUD
            score={stats.score}
            timeLeft={timeLeft}
            accuracy={stats.accuracy}
            streak={stats.streak}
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

      {gameState === 'finished' && (
        <ResultScreen
          stats={stats}
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
};
