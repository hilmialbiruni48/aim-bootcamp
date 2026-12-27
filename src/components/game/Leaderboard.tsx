import { LeaderboardEntry } from '@/types/game';
import { getRankBadgeMeta } from '@/lib/aimUtils';
import { Trophy, Medal, Award, Trash2 } from 'lucide-react';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  highlightId?: string;
  title?: string;
  onClear?: () => void;
}

export const Leaderboard = ({
  entries,
  highlightId,
  title = 'LEADERBOARD',
  onClear,
}: LeaderboardProps) => {
  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-4 w-4 text-warning" />;
    if (index === 1) return <Medal className="h-4 w-4 text-slate-300" />;
    if (index === 2) return <Award className="h-4 w-4 text-amber-600" />;
    return (
      <span className="w-4 text-center font-mono text-xs text-muted-foreground tabular-nums">
        {index + 1}
      </span>
    );
  };

  return (
    <div className="aimlab-panel overflow-hidden rounded-lg">
      <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" />
          <h3 className="font-display text-sm font-bold tracking-wider text-foreground">
            {title}
          </h3>
        </div>
        {onClear && entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
          >
            <Trash2 className="h-3 w-3" />
            CLEAR
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="px-4 py-8 text-center font-mono text-xs text-muted-foreground">
          // NO RECORDS FOR THIS TASK YET
        </p>
      ) : (
        <div className="divide-y divide-border/60 overflow-x-auto">
          {entries.map((entry, idx) => {
            const rankMeta = getRankBadgeMeta(entry.rankTier);
            const isHighlighted = entry.id === highlightId;
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  isHighlighted ? 'bg-primary/15' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex w-5 shrink-0 items-center justify-center">
                  {getRankIcon(idx)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-display text-base font-bold tabular-nums text-foreground">
                      {entry.score.toLocaleString()}
                    </span>
                    <span
                      className="rounded border px-1.5 py-px font-mono text-[9px] font-bold"
                      style={{
                        color: rankMeta.color,
                        borderColor: rankMeta.border,
                        backgroundColor: rankMeta.bg,
                      }}
                    >
                      {entry.rankTier}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                    <span>{entry.accuracy}% ACC</span>
                    {entry.avgReactionTime > 0 && <span>{entry.avgReactionTime}ms</span>}
                    <span>{entry.duration}s</span>
                  </div>
                </div>

                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {entry.date}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
