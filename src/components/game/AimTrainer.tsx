import { useRef } from 'react';
import { useGameEngine } from '@/hooks/useGameEngine';
import { StartScreen } from './StartScreen';
import { HUD } from './HUD';
import { GameCanvas } from './GameCanvas';
import { ResultScreen } from './ResultScreen';

export const AimTrainer = () => {
  const playAreaRef = useRef<HTMLDivElement>(null);
  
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
            onHit={handleHit}
            onMiss={handleMiss}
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
