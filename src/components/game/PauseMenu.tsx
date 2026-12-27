import { Button } from '@/components/ui/button';
import { Play, RotateCcw, Home, Settings } from 'lucide-react';
import { GameMode, GAME_MODES, GameStats } from '@/types/game';
import { formatClock } from '@/lib/aimUtils';

interface PauseMenuProps {
  stats: GameStats;
  timeLeft: number;
  gameMode: GameMode;
  onResume: () => void;
  onRestart: () => void;
  onBackToLobby: () => void;
  onOpenSettings: () => void;
}

export const PauseMenu = ({
  stats,
  timeLeft,
  gameMode,
  onResume,
  onRestart,
  onBackToLobby,
  onOpenSettings,
}: PauseMenuProps) => {
  const modeConfig = GAME_MODES[gameMode];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-md" />

      <div className="aimlab-panel relative z-10 w-full max-w-sm rounded-lg p-6 shadow-2xl">
        <p className="text-center font-mono text-[11px] uppercase tracking-widest text-primary">
          // {modeConfig.name}
        </p>
        <h2 className="mt-1 text-center font-display text-3xl font-black tracking-widest text-foreground">
          PAUSED
        </h2>

        <div className="my-5 grid grid-cols-2 gap-2.5">
          <div className="rounded border border-border/70 bg-background/60 p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-muted-foreground">Score</p>
            <p className="font-display text-xl font-bold tabular-nums text-foreground">
              {stats.score.toLocaleString()}
            </p>
          </div>
          <div className="rounded border border-border/70 bg-background/60 p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-muted-foreground">Time Left</p>
            <p className="font-display text-xl font-bold tabular-nums text-foreground">
              {formatClock(timeLeft)}
            </p>
          </div>
          <div className="rounded border border-border/70 bg-background/60 p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-muted-foreground">Accuracy</p>
            <p className="font-display text-xl font-bold tabular-nums text-primary">
              {stats.accuracy}%
            </p>
          </div>
          <div className="rounded border border-border/70 bg-background/60 p-3 text-center">
            <p className="font-mono text-[10px] uppercase text-muted-foreground">Streak</p>
            <p className="font-display text-xl font-bold tabular-nums text-foreground">
              x{stats.streak}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Button onClick={onResume} size="lg" className="w-full font-display font-bold">
            <Play className="h-4 w-4 fill-current" />
            RESUME
            <span className="ml-auto font-mono text-[10px] opacity-70">ESC</span>
          </Button>
          <Button onClick={onRestart} size="lg" variant="outline" className="w-full font-display">
            <RotateCcw className="h-4 w-4" />
            RESTART
            <span className="ml-auto font-mono text-[10px] opacity-70">R</span>
          </Button>
          <Button onClick={onOpenSettings} size="lg" variant="secondary" className="w-full font-display">
            <Settings className="h-4 w-4" />
            SETTINGS
          </Button>
          <Button onClick={onBackToLobby} size="lg" variant="ghost" className="w-full font-display text-muted-foreground hover:text-foreground">
            <Home className="h-4 w-4" />
            CHANGE TASK
            <span className="ml-auto font-mono text-[10px] opacity-70">Q</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
