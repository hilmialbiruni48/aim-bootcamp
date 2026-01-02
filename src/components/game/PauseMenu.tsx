import { Button } from '@/components/ui/button';
import { Play, RotateCcw, Home } from 'lucide-react';
import { GameMode, GAME_MODES, GameStats } from '@/types/game';

interface PauseMenuProps {
    stats: GameStats;
    timeLeft: number;
    gameMode: GameMode;
    onResume: () => void;
    onRestart: () => void;
    onBackToLobby: () => void;
}

export const PauseMenu = ({
    stats,
    timeLeft,
    gameMode,
    onResume,
    onRestart,
    onBackToLobby,
}: PauseMenuProps) => {
    const modeConfig = GAME_MODES[gameMode];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-background/80 backdrop-blur-md" />

            {/* Menu */}
            <div className="relative z-10 w-full max-w-md mx-4">
                <div className="bg-card/90 backdrop-blur-sm border-2 border-primary/50 rounded-lg p-8 shadow-2xl">
                    {/* Title */}
                    <h2 className="font-display text-4xl font-black text-center text-primary mb-2 tracking-widest text-glow-primary">
                        PAUSED
                    </h2>
                    <p className="font-mono text-xs text-center text-muted-foreground mb-8 uppercase tracking-wider">
            // {modeConfig.name} MODE
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-background/50 rounded p-3 border border-border/50">
                            <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">
                                Score
                            </p>
                            <p className="font-mono text-2xl font-bold text-foreground">
                                {stats.score.toString().padStart(5, '0')}
                            </p>
                        </div>
                        <div className="bg-background/50 rounded p-3 border border-border/50">
                            <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">
                                Time Left
                            </p>
                            <p className="font-mono text-2xl font-bold text-foreground">
                                {timeLeft}s
                            </p>
                        </div>
                        <div className="bg-background/50 rounded p-3 border border-border/50">
                            <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">
                                Accuracy
                            </p>
                            <p className="font-mono text-2xl font-bold text-foreground">
                                {stats.accuracy}%
                            </p>
                        </div>
                        <div className="bg-background/50 rounded p-3 border border-border/50">
                            <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">
                                Streak
                            </p>
                            <p className="font-mono text-2xl font-bold text-foreground">
                                x{stats.streak}
                            </p>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="space-y-3">
                        <Button
                            onClick={onResume}
                            size="lg"
                            variant="cyber"
                            className="w-full"
                        >
                            <Play className="w-5 h-5 mr-2" />
                            RESUME
                            <span className="ml-auto font-mono text-xs opacity-60">[ESC]</span>
                        </Button>
                        <Button
                            onClick={onRestart}
                            size="lg"
                            variant="outline"
                            className="w-full"
                        >
                            <RotateCcw className="w-5 h-5 mr-2" />
                            RESTART
                            <span className="ml-auto font-mono text-xs opacity-60">[R]</span>
                        </Button>
                        <Button
                            onClick={onBackToLobby}
                            size="lg"
                            variant="outline"
                            className="w-full"
                        >
                            <Home className="w-5 h-5 mr-2" />
                            BACK TO LOBBY
                            <span className="ml-auto font-mono text-xs opacity-60">[Q]</span>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};
