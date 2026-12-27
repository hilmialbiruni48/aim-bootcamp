import { Pause, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { GAME_MODES, GameMode } from '@/types/game';
import { formatClock } from '@/lib/aimUtils';

interface HUDProps {
  gameMode: GameMode;
  score: number;
  timeLeft: number;
  accuracy: number;
  streak: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onPause: () => void;
  onRestart: () => void;
  onBackToLobby: () => void;
}

export const HUD = ({
  gameMode,
  score,
  timeLeft,
  accuracy,
  streak,
  soundEnabled,
  onToggleSound,
  onPause,
  onRestart,
  onBackToLobby,
}: HUDProps) => {
  const isLowTime = timeLeft <= 10;
  const modeName = GAME_MODES[gameMode].name;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 safe-top px-2 sm:px-4">
      <div className="mx-auto flex w-full max-w-6xl items-start justify-between gap-2">
        {/* Left badge: mode indicator (hidden on ultra-narrow portrait phones) */}
        <div className="hidden sm:flex items-center gap-2 pt-2">
          <span className="rounded bg-black/40 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-white/85 backdrop-blur-sm">
            {modeName}
          </span>
          {streak >= 3 && (
            <span className="rounded bg-primary/20 border border-primary/50 px-2 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
              x{streak}
            </span>
          )}
        </div>

        {/* Center Aim Lab angled chevron bar matching the screenshot */}
        <div className="mx-auto flex flex-col items-center">
          <div className="flex items-center drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
            {/* Left wing: Score */}
            <div className="hud-wing-left flex h-9 min-w-[96px] items-center justify-end gap-1.5 pr-4 pl-5 sm:h-11 sm:min-w-[165px] sm:gap-2.5 sm:pr-7 sm:pl-8">
              <span className="font-mono text-[9px] font-semibold tracking-wider text-white/65 sm:text-[10px]">
                PTS
              </span>
              <span className="font-display text-base font-bold tracking-wider text-white tabular-nums sm:text-2xl">
                {score.toLocaleString()}
              </span>
            </div>

            {/* Center timer angled brackets */}
            <div className="relative z-10 -mx-1 flex h-10 items-center justify-center gap-1 px-2 sm:h-12 sm:px-3">
              <span className="font-display text-lg font-light text-white/75 sm:text-2xl">&lt;</span>
              <span
                className={`min-w-[44px] text-center font-display text-base font-bold tabular-nums sm:min-w-[60px] sm:text-xl ${
                  isLowTime ? 'animate-pulse text-rose-400 text-glow-destructive' : 'text-white'
                }`}
              >
                {formatClock(timeLeft)}
              </span>
              <span className="font-display text-lg font-light text-white/75 sm:text-2xl">&gt;</span>
            </div>

            {/* Right wing: Accuracy */}
            <div className="hud-wing-right flex h-9 min-w-[82px] items-center justify-start gap-1 pl-4 pr-5 sm:h-11 sm:min-w-[165px] sm:gap-1.5 sm:pl-7 sm:pr-8">
              <span className="font-display text-base font-bold text-white tabular-nums sm:text-2xl">
                {accuracy}
              </span>
              <span className="font-mono text-[10px] font-semibold text-white/70 sm:text-xs">%</span>
            </div>
          </div>

          {/* Mobile compact hint / streak badge */}
          <div className="mt-1 flex items-center gap-2 sm:hidden">
            {streak >= 3 ? (
              <span className="rounded-full bg-primary/25 border border-primary/50 px-2 py-0.5 font-mono text-[10px] font-bold text-primary tabular-nums">
                STREAK x{streak}
              </span>
            ) : gameMode === 'strafetrack' ? (
              <span className="rounded-full bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-white/90">
                HOLD ON ORB
              </span>
            ) : null}
          </div>
        </div>

        {/* Right controls: compact clickable buttons with proper cursor */}
        <div
          className="pointer-events-auto flex items-center gap-1 pt-1 sm:gap-1.5 sm:pt-1.5"
          style={{ cursor: 'pointer' }}
        >
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded bg-black/45 text-white/80 transition hover:bg-black/70 hover:text-primary backdrop-blur-sm"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart task"
            title="Restart (R)"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded bg-black/45 text-white/80 transition hover:bg-black/70 hover:text-primary backdrop-blur-sm"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            title="Pause (ESC)"
            className="flex h-8 w-8 items-center justify-center rounded bg-black/55 text-white transition hover:bg-black/80 hover:text-primary backdrop-blur-sm"
          >
            <Pause className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            aria-label="Back to lobby"
            title="Lobby"
            className="hidden md:flex h-8 w-8 items-center justify-center rounded bg-black/45 text-white/80 transition hover:bg-black/70 hover:text-primary backdrop-blur-sm"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
