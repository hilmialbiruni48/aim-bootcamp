import { GameMode, GAME_MODES } from '@/types/game';
import { Target, Zap, Crosshair, Move, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModeSelectorProps {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
}

const modeIcons: Record<GameMode, React.ReactNode> = {
  classic: <Target className="w-5 h-5" />,
  precision: <Crosshair className="w-5 h-5" />,
  speed: <Zap className="w-5 h-5" />,
  tracking: <Move className="w-5 h-5" />,
  reaction: <Timer className="w-5 h-5" />,
};

export const ModeSelector = ({ selectedMode, onSelectMode }: ModeSelectorProps) => {
  return (
    <div className="flex gap-3 justify-center">
      {(Object.keys(GAME_MODES) as GameMode[]).map((mode) => {
        const config = GAME_MODES[mode];
        const isSelected = selectedMode === mode;
        
        return (
          <button
            key={mode}
            onClick={() => onSelectMode(mode)}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all duration-200",
              "min-w-[100px] hover:scale-105",
              isSelected
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/50 bg-card/30 text-muted-foreground hover:border-primary/50"
            )}
          >
            <div className={cn(
              "p-2 rounded-full",
              isSelected ? "bg-primary/20" : "bg-muted/20"
            )}>
              {modeIcons[mode]}
            </div>
            <span className="font-display text-sm font-bold tracking-wide">
              {config.name}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground/70 text-center">
              {config.description}
            </span>
          </button>
        );
      })}
    </div>
  );
};
