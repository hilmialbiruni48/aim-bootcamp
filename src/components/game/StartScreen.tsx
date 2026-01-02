import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Crosshair, Target, Zap, Timer } from 'lucide-react';
import { LeaderboardEntry, GameMode, GAME_MODES } from '@/types/game';
import { Leaderboard } from './Leaderboard';
import { ModeSelector } from './ModeSelector';

interface StartScreenProps {
  onStart: (mode: GameMode) => void;
  leaderboardEntries: LeaderboardEntry[];
}

export const StartScreen = ({ onStart, leaderboardEntries }: StartScreenProps) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic');
  const modeConfig = GAME_MODES[selectedMode];
  
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-background overflow-hidden">
      {/* Animated background grid */}
      <div className="absolute inset-0 opacity-10">
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>
      
      {/* Scan line effect */}
      <div className="absolute inset-0 scanline opacity-50" />
      
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary rounded-full opacity-40"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 2}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 text-center px-4">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <Crosshair className="w-20 h-20 text-primary animate-pulse-glow" />
            <div className="absolute inset-0 blur-xl bg-primary/30 animate-pulse" />
          </div>
        </div>

        {/* Title */}
        <h1 className="font-display text-5xl md:text-7xl font-black text-foreground mb-2 tracking-wider text-glow-primary">
          REFLEX
        </h1>
        <h2 className="font-display text-3xl md:text-5xl font-bold text-primary mb-8 tracking-widest">
          PROTOCOL
        </h2>

        {/* Subtitle */}
        <p className="font-mono text-muted-foreground text-sm md:text-base mb-12 max-w-md mx-auto">
          // GRIDSHOT TRAINING v2.0
          <br />
          // TEST YOUR REACTION TIME & ACCURACY
        </p>

        {/* Mode selector */}
        <div className="mb-8">
          <p className="font-mono text-xs text-muted-foreground mb-4">// SELECT MODE</p>
          <ModeSelector selectedMode={selectedMode} onSelectMode={setSelectedMode} />
        </div>

        {/* Stats preview */}
        <div className="flex justify-center gap-8 mb-8">
          <div className="flex flex-col items-center">
            <Target className="w-6 h-6 text-primary mb-2" />
            <span className="font-mono text-xs text-muted-foreground">{modeConfig.targetCount} TARGETS</span>
          </div>
          <div className="flex flex-col items-center">
            <Timer className="w-6 h-6 text-primary mb-2" />
            <span className="font-mono text-xs text-muted-foreground">{modeConfig.duration} SECONDS</span>
          </div>
          <div className="flex flex-col items-center">
            <Zap className="w-6 h-6 text-primary mb-2" />
            <span className="font-mono text-xs text-muted-foreground">+100 PER HIT</span>
          </div>
        </div>

        {/* Start button */}
        <Button
          onClick={() => onStart(selectedMode)}
          size="xl"
          variant="cyber"
          className="animate-pulse-glow"
        >
          START {modeConfig.name}
        </Button>

        {/* Instructions */}
        <div className="mt-8 font-mono text-xs text-muted-foreground/60 space-y-1">
          <p>[ CLICK TARGETS TO DESTROY ]</p>
          <p>[ MISS = -50 POINTS ]</p>
          <p>[ BUILD STREAKS FOR GLORY ]</p>
        </div>

        {/* Leaderboard */}
        {leaderboardEntries.length > 0 && (
          <div className="mt-8 w-full max-w-sm mx-auto">
            <Leaderboard entries={leaderboardEntries.slice(0, 5)} />
          </div>
        )}
      </div>
    </div>
  );
};
