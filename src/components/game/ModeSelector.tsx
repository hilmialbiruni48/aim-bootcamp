import { GAME_MODES, GameMode, LeaderboardEntry, MODE_ORDER, ModeCategory } from '@/types/game';
import { getRankBadgeMeta } from '@/lib/aimUtils';
import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModeSelectorProps {
  selectedMode: GameMode;
  activeCategory: ModeCategory | 'ALL';
  onSelectMode: (mode: GameMode) => void;
  getBestForMode: (mode: GameMode) => LeaderboardEntry | null;
}

const ModePreview = ({ mode }: { mode: GameMode }) => {
  return (
    <svg
      viewBox="0 0 120 64"
      className="h-full w-full rounded bg-[#4f545c]"
      aria-hidden="true"
    >
      {/* Perspective room hint */}
      <rect x="0" y="48" width="120" height="16" fill="#dcdad3" opacity="0.85" />
      <polygon points="0,0 18,12 18,48 0,64" fill="#3f434a" />
      <polygon points="120,0 102,12 102,48 120,64" fill="#3f434a" />
      <rect x="18" y="12" width="84" height="36" fill="#5b6068" />
      <line x1="18" y1="38" x2="102" y2="38" stroke="#474b52" strokeWidth="1" />

      {mode === 'gridshot' && (
        <>
          <circle cx="42" cy="24" r="6.5" fill="#3ee7f2" />
          <circle cx="62" cy="31" r="6.5" fill="#3ee7f2" />
          <circle cx="77" cy="21" r="6.5" fill="#5af2fa" />
          <ellipse cx="42" cy="52" rx="5" ry="1.6" fill="#232a33" opacity="0.3" />
          <ellipse cx="62" cy="53" rx="5" ry="1.6" fill="#232a33" opacity="0.35" />
          <ellipse cx="77" cy="52" rx="5" ry="1.6" fill="#232a33" opacity="0.28" />
        </>
      )}
      {mode === 'microshot' && (
        <>
          <circle cx="52" cy="27" r="3.2" fill="#3ee7f2" />
          <circle cx="63" cy="23" r="3.2" fill="#5af2fa" />
          <circle cx="66" cy="34" r="3.2" fill="#3ee7f2" />
        </>
      )}
      {mode === 'sixshot' && (
        <>
          <circle cx="29" cy="20" r="4" fill="#3ee7f2" />
          <circle cx="48" cy="35" r="4" fill="#3ee7f2" />
          <circle cx="60" cy="19" r="4" fill="#5af2fa" />
          <circle cx="76" cy="33" r="4" fill="#3ee7f2" />
          <circle cx="91" cy="22" r="4" fill="#3ee7f2" />
          <circle cx="34" cy="39" r="4" fill="#3ee7f2" />
        </>
      )}
      {mode === 'spidershot' && (
        <>
          <line x1="60" y1="30" x2="88" y2="20" stroke="#ffffff" strokeWidth="1" strokeDasharray="3 2" opacity="0.6" />
          <circle cx="60" cy="30" r="5.5" fill="#f7c948" />
          <circle cx="88" cy="20" r="5.5" fill="#3ee7f2" />
        </>
      )}
      {mode === 'strafetrack' && (
        <>
          <path d="M 30 30 Q 60 22 90 30" stroke="#28f0a8" strokeWidth="2" strokeDasharray="3 3" fill="none" opacity="0.7" />
          <circle cx="62" cy="27" r="7" fill="#28f0a8" />
          <circle cx="62" cy="27" r="10" stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0.8" />
        </>
      )}
      {mode === 'reactshot' && (
        <>
          <circle cx="68" cy="27" r="6.5" fill="#3ee7f2" />
          <circle cx="68" cy="27" r="10.5" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="46 20" fill="none" />
        </>
      )}
    </svg>
  );
};

export const ModeSelector = ({
  selectedMode,
  activeCategory,
  onSelectMode,
  getBestForMode,
}: ModeSelectorProps) => {
  const visibleModes = MODE_ORDER.filter(
    (m) => activeCategory === 'ALL' || GAME_MODES[m].category === activeCategory
  );

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visibleModes.map((mode) => {
        const cfg = GAME_MODES[mode];
        const isSelected = selectedMode === mode;
        const best = getBestForMode(mode);
        const rankMeta = best ? getRankBadgeMeta(best.rankTier) : null;

        return (
          <button
            key={mode}
            type="button"
            onClick={() => onSelectMode(mode)}
            className={cn(
              'group flex flex-col overflow-hidden rounded-lg border text-left transition-all duration-150',
              isSelected
                ? 'border-primary bg-primary/10 shadow-[0_0_24px_rgba(34,230,240,0.16)]'
                : 'border-border/80 bg-card/80 hover:border-primary/50 hover:bg-card'
            )}
          >
            {/* Preview strip */}
            <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-border/60">
              <ModePreview mode={mode} />
              <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white/90 backdrop-blur-sm">
                {cfg.category}
              </span>
              {best && rankMeta && (
                <span
                  className="absolute right-2 top-2 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    color: rankMeta.color,
                    borderColor: rankMeta.border,
                    backgroundColor: 'rgba(11,15,23,0.82)',
                  }}
                >
                  {best.rankTier}
                </span>
              )}
            </div>

            {/* Meta body */}
            <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className={cn(
                    'font-display text-base font-bold tracking-wider',
                    isSelected ? 'text-primary' : 'text-foreground'
                  )}>
                    {cfg.name}
                  </h3>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {cfg.targetCount} ORB · {cfg.defaultDuration}S
                  </span>
                </div>
                <p className="mt-1 text-sm leading-snug text-muted-foreground">
                  {cfg.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border/50 pt-2 font-mono text-[11px]">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Trophy className="h-3.5 w-3.5 text-warning" />
                  PB
                </span>
                <span className={best ? 'font-bold tabular-nums text-foreground' : 'text-muted-foreground/60'}>
                  {best ? `${best.score.toLocaleString()} PTS` : '—'}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
