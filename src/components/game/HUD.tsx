import { GameStats } from '@/types/game';
import { Target, Clock, Crosshair, Zap, Pause, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HUDProps {
  score: number;
  timeLeft: number;
  accuracy: number;
  streak: number;
  onPause?: () => void;
  onBackToLobby?: () => void;
}

export const HUD = ({ score, timeLeft, accuracy, streak, onPause, onBackToLobby }: HUDProps) => {
  const isLowTime = timeLeft <= 10;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      <div className="bg-card/90 backdrop-blur-sm border-b-2 border-primary/30 py-3 px-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center gap-4">
          {/* Score */}
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <div className="text-left">
              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Score</p>
              <p className="font-mono text-2xl font-bold text-foreground tracking-wider">
                {score.toString().padStart(5, '0')}
              </p>
            </div>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-2">
            <Clock className={`w-5 h-5 ${isLowTime ? 'text-destructive animate-pulse' : 'text-primary'}`} />
            <div className="text-left">
              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Time</p>
              <p className={`font-mono text-2xl font-bold tracking-wider ${isLowTime ? 'text-destructive text-glow-destructive' : 'text-foreground'
                }`}>
                {timeLeft.toString().padStart(2, '0')}s
              </p>
            </div>
          </div>

          {/* Accuracy */}
          <div className="flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-primary" />
            <div className="text-left">
              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Accuracy</p>
              <p className="font-mono text-2xl font-bold text-foreground tracking-wider">
                {accuracy}%
              </p>
            </div>
          </div>

          {/* Streak */}
          <div className="flex items-center gap-2">
            <Zap className={`w-5 h-5 ${streak >= 5 ? 'text-success' : 'text-primary'}`} />
            <div className="text-left">
              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">Streak</p>
              <p className={`font-mono text-2xl font-bold tracking-wider ${streak >= 10 ? 'text-success text-glow-primary' :
                  streak >= 5 ? 'text-success' : 'text-foreground'
                }`}>
                x{streak}
              </p>
            </div>
          </div>
        </div>

        {/* Control Buttons */}
        {(onPause || onBackToLobby) && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex gap-2 pointer-events-auto">
            {onPause && (
              <Button
                onClick={onPause}
                size="sm"
                variant="outline"
                className="font-mono text-xs"
                title="Pause (ESC)"
              >
                <Pause className="w-4 h-4 mr-1" />
                PAUSE
              </Button>
            )}
            {onBackToLobby && (
              <Button
                onClick={onBackToLobby}
                size="sm"
                variant="outline"
                className="font-mono text-xs"
                title="Back to Lobby"
              >
                <Home className="w-4 h-4 mr-1" />
                LOBBY
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
