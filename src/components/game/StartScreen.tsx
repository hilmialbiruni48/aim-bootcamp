import { useState } from 'react';
import { Crosshair, Play, Settings, Trophy, Volume2, VolumeX } from 'lucide-react';
import {
  AimSettings,
  DURATION_OPTIONS,
  DurationOption,
  GAME_MODES,
  GameMode,
  LeaderboardEntry,
  ModeCategory,
} from '@/types/game';
import { ModeSelector } from './ModeSelector';
import { Leaderboard } from './Leaderboard';
import { Button } from '@/components/ui/button';

interface StartScreenProps {
  initialMode: GameMode;
  settings: AimSettings;
  onStart: (mode: GameMode, duration: number) => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  getBestForMode: (mode: GameMode) => LeaderboardEntry | null;
  getEntriesForMode: (mode: GameMode) => LeaderboardEntry[];
  onClearMode: (mode: GameMode) => void;
}

const CATEGORIES: Array<ModeCategory | 'ALL'> = [
  'ALL',
  'FLICKING',
  'PRECISION',
  'SPEED',
  'TRACKING',
  'REACTION',
];

export const StartScreen = ({
  initialMode,
  settings,
  onStart,
  onOpenSettings,
  onToggleSound,
  getBestForMode,
  getEntriesForMode,
  onClearMode,
}: StartScreenProps) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>(initialMode);
  const [selectedDuration, setSelectedDuration] = useState<number>(
    GAME_MODES[initialMode].defaultDuration
  );
  const [activeCategory, setActiveCategory] = useState<ModeCategory | 'ALL'>('ALL');
  const [tab, setTab] = useState<'tasks' | 'leaderboard'>('tasks');

  const modeConfig = GAME_MODES[selectedMode];
  const modeEntries = getEntriesForMode(selectedMode);

  const handleSelectMode = (mode: GameMode) => {
    setSelectedMode(mode);
    setSelectedDuration(GAME_MODES[mode].defaultDuration);
  };

  return (
    <div className="aimlab-room-bg flex min-h-dvh flex-col bg-background text-foreground">
      {/* Top Hub Navigation Bar */}
      <header className="sticky top-0 z-30 safe-top border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-primary/50 bg-primary/15">
              <Crosshair className="h-4.5 w-4.5 text-primary" />
            </div>
            <div className="leading-tight">
              <span className="font-display text-base font-black tracking-wider text-foreground sm:text-lg">
                AIM <span className="text-primary">LAB</span>
              </span>
              <span className="hidden sm:block font-mono text-[10px] tracking-widest text-muted-foreground">
                BOOTCAMP TRAINER
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex rounded-md border border-border bg-card/70 p-0.5">
              <button
                type="button"
                onClick={() => setTab('tasks')}
                className={`rounded px-2.5 py-1 font-mono text-[11px] font-semibold transition sm:px-3 ${
                  tab === 'tasks'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                TASKS
              </button>
              <button
                type="button"
                onClick={() => setTab('leaderboard')}
                className={`flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[11px] font-semibold transition sm:px-3 ${
                  tab === 'leaderboard'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Trophy className="h-3 w-3" />
                <span className="hidden sm:inline">RECORDS</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card/70 text-muted-foreground transition hover:border-primary/60 hover:text-primary"
            >
              {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open sensitivity & settings"
              className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-card/70 px-2.5 font-mono text-[11px] font-semibold text-muted-foreground transition hover:border-primary/60 hover:text-primary"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline tabular-nums">SENS {settings.sensitivity.toFixed(2)}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:pb-24 sm:pt-7">
        {tab === 'tasks' ? (
          <>
            {/* Compact Hero */}
            <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
                  // TRAINING SUITE
                </p>
                <h1 className="font-display text-2xl font-black tracking-wide text-foreground sm:text-4xl">
                  SELECT TASK
                </h1>
              </div>

              {/* Category filter strip (scrolls horizontally on phones) */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      activeCategory === cat
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border/70 bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <ModeSelector
              selectedMode={selectedMode}
              activeCategory={activeCategory}
              onSelectMode={handleSelectMode}
              getBestForMode={getBestForMode}
            />
          </>
        ) : (
          <div className="mx-auto max-w-3xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
                  // LOCAL HALL OF FAME
                </p>
                <h1 className="font-display text-2xl font-black tracking-wide text-foreground sm:text-3xl">
                  {modeConfig.name} RECORDS
                </h1>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(Object.keys(GAME_MODES) as GameMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMode(m)}
                    className={`shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      selectedMode === m
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-card/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {GAME_MODES[m].name}
                  </button>
                ))}
              </div>
            </div>
            <Leaderboard
              entries={modeEntries}
              title={`${modeConfig.name} LEADERBOARD`}
              onClear={() => onClearMode(selectedMode)}
            />
          </div>
        )}
      </main>

      {/* Sticky Bottom Launch Bar — always accessible on every device & aspect ratio */}
      <footer className="fixed inset-x-0 bottom-0 z-30 safe-bottom border-t border-border/80 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold tracking-wider text-foreground sm:text-base truncate">
                {modeConfig.name}
              </p>
              <p className="hidden md:block truncate font-mono text-[11px] text-muted-foreground">
                {modeConfig.tip}
              </p>
            </div>

            {/* Duration pills */}
            <div className="ml-auto flex shrink-0 items-center rounded-md border border-border bg-background/70 p-0.5 sm:ml-2">
              {DURATION_OPTIONS.map((d: DurationOption) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDuration(d)}
                  className={`rounded px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition sm:px-2.5 ${
                    selectedDuration === d
                      ? 'bg-secondary text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={() => onStart(selectedMode, selectedDuration)}
            size="lg"
            className="w-full font-display font-bold tracking-wider glow-primary sm:w-auto sm:min-w-[190px]"
          >
            <Play className="h-4 w-4 fill-current" />
            PLAY {modeConfig.name}
          </Button>
        </div>
      </footer>
    </div>
  );
};
