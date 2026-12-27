import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  GAME_MODES,
  GameMode,
  GameStats,
  LeaderboardEntry,
} from '@/types/game';
import { analyzePerformance, computeRank } from '@/lib/aimUtils';
import { Leaderboard } from './Leaderboard';
import { Button } from '@/components/ui/button';
import {
  RotateCcw,
  Home,
  Trophy,
  Crosshair,
  Clock,
  Zap,
  Target,
  TrendingUp,
  AlertTriangle,
  Info,
} from 'lucide-react';

interface ResultScreenProps {
  stats: GameStats;
  gameMode: GameMode;
  duration: number;
  leaderboardEntries: LeaderboardEntry[];
  highlightId?: string;
  rankPosition?: number;
  isPB: boolean;
  prevBest: number;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export const ResultScreen = ({
  stats,
  gameMode,
  duration,
  leaderboardEntries,
  highlightId,
  rankPosition,
  isPB,
  prevBest,
  onPlayAgain,
  onBackToLobby,
}: ResultScreenProps) => {
  const modeCfg = GAME_MODES[gameMode];
  const rank = useMemo(
    () => computeRank(gameMode, stats.score, stats.accuracy, duration),
    [gameMode, stats.score, stats.accuracy, duration]
  );
  const analysis = useMemo(() => analyzePerformance(gameMode, stats), [gameMode, stats]);

  const rtChartData = useMemo(
    () =>
      stats.reactionTimes.map((ms, i) => ({
        shot: i + 1,
        ms,
      })),
    [stats.reactionTimes]
  );

  const kps = duration > 0 ? (stats.hits / duration).toFixed(2) : '0.00';
  const scoreDelta = stats.score - prevBest;
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - rank.rating / 100);

  return (
    <div className="aimlab-room-bg min-h-dvh overflow-y-auto bg-background text-foreground pb-28 sm:pb-24">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">
        {/* Hero Result Banner */}
        <div className="aimlab-panel mb-5 flex flex-col items-center gap-5 rounded-xl p-5 sm:flex-row sm:justify-between sm:p-6">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            {/* Circular Rank Gauge */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke="hsl(217 28% 22%)"
                  strokeWidth="7"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke={rank.color}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  fill="none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="font-display text-2xl font-black tabular-nums"
                  style={{ color: rank.color }}
                >
                  {rank.rating}
                </span>
                <span className="font-mono text-[9px] text-muted-foreground">RATING</span>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded bg-secondary px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-primary">
                  {modeCfg.name} · {duration}s
                </span>
                {isPB && stats.score > 0 && (
                  <span className="flex items-center gap-1 rounded border border-warning/60 bg-warning/15 px-2 py-0.5 font-mono text-[10px] font-bold text-warning">
                    <Trophy className="h-3 w-3" />
                    NEW PB
                  </span>
                )}
                {rankPosition && rankPosition <= 3 && (
                  <span className="rounded border border-primary/50 bg-primary/15 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                    TOP #{rankPosition}
                  </span>
                )}
              </div>

              <h1
                className="mt-1.5 font-display text-3xl font-black tracking-wider sm:text-4xl"
                style={{ color: rank.color }}
              >
                {rank.tier}
              </h1>

              {/* Next tier progress */}
              <div className="mt-2 w-48 max-w-full sm:w-56">
                <div className="mb-1 flex justify-between font-mono text-[10px] text-muted-foreground">
                  <span>{rank.tier === 'GRANDMASTER' ? 'MAX TIER' : 'NEXT TIER'}</span>
                  <span className="tabular-nums">{rank.nextProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${rank.nextProgress}%`, backgroundColor: rank.color }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="text-center sm:text-right">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Final Score
            </p>
            <p className="font-display text-4xl font-black tabular-nums text-foreground text-glow-primary sm:text-5xl">
              {stats.score.toLocaleString()}
            </p>
            {prevBest > 0 && (
              <p
                className={`mt-1 font-mono text-xs tabular-nums ${
                  scoreDelta >= 0 ? 'text-success' : 'text-muted-foreground'
                }`}
              >
                {scoreDelta >= 0 ? `+${scoreDelta.toLocaleString()}` : scoreDelta.toLocaleString()} vs PB ({prevBest.toLocaleString()})
              </p>
            )}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="aimlab-panel rounded-lg p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-muted-foreground">
              <Crosshair className="h-3.5 w-3.5 text-primary" />
              {gameMode === 'strafetrack' ? 'Time On Target' : 'Accuracy'}
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
              {stats.accuracy}%
            </p>
            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {gameMode === 'strafetrack'
                ? `${stats.trackTimeOn.toFixed(1)}s / ${stats.trackTimeTotal.toFixed(1)}s`
                : `${stats.hits} hit · ${stats.misses} miss`}
            </p>
          </div>

          <div className="aimlab-panel rounded-lg p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Avg Kill Time
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
              {gameMode === 'strafetrack' ? '—' : stats.avgReactionTime > 0 ? `${stats.avgReactionTime}ms` : '—'}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {stats.bestReactionTime > 0 ? `Best ${stats.bestReactionTime}ms` : 'Continuous mode'}
            </p>
          </div>

          <div className="aimlab-panel rounded-lg p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-muted-foreground">
              <Target className="h-3.5 w-3.5 text-primary" />
              {gameMode === 'strafetrack' ? 'Track Score' : 'Kills / Sec'}
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
              {gameMode === 'strafetrack' ? stats.score.toLocaleString() : kps}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {gameMode === 'strafetrack'
                ? `${duration}s run`
                : `${stats.hits} targets cleared`}
            </p>
          </div>

          <div className="aimlab-panel rounded-lg p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-muted-foreground">
              <Zap className="h-3.5 w-3.5 text-warning" />
              {gameMode === 'reactshot' ? 'Expired' : 'Max Streak'}
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
              {gameMode === 'reactshot' ? stats.expired : `x${stats.maxStreak}`}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {gameMode === 'reactshot' ? `Max streak x${stats.maxStreak}` : 'Consecutive hits'}
            </p>
          </div>
        </div>

        {/* Analytics Grid: Reaction Chart + Shot Heatmap */}
        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Reaction Pace Chart */}
          <div className="aimlab-panel rounded-lg p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold tracking-wider text-foreground">
                {gameMode === 'strafetrack' ? 'TRACKING BREAKDOWN' : 'KILL TIME TREND'}
              </h2>
              <span className="font-mono text-[10px] text-muted-foreground">
                {gameMode === 'strafetrack' ? '% ON TARGET' : 'MS / SHOT'}
              </span>
            </div>

            {gameMode === 'strafetrack' ? (
              <div className="flex h-48 flex-col justify-center gap-4">
                <div>
                  <div className="mb-1 flex justify-between font-mono text-xs">
                    <span className="text-success">On Target</span>
                    <span className="tabular-nums text-foreground">{stats.accuracy}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-success transition-all"
                      style={{ width: `${stats.accuracy}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between font-mono text-xs">
                    <span className="text-destructive">Off Target</span>
                    <span className="tabular-nums text-foreground">{Math.max(0, 100 - stats.accuracy)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-destructive transition-all"
                      style={{ width: `${Math.max(0, 100 - stats.accuracy)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : rtChartData.length < 2 ? (
              <div className="flex h-48 items-center justify-center font-mono text-xs text-muted-foreground">
                // Land at least 2 hits to plot kill-time trend
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={rtChartData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rtFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22e6f0" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#22e6f0" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis
                      dataKey="shot"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      stroke="rgba(148,163,184,0.2)"
                      unit="ms"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111723',
                        border: '1px solid #2b3a50',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontFamily: 'JetBrains Mono, monospace',
                      }}
                      formatter={(val: number) => [`${val}ms`, 'Kill Time']}
                    />
                    <Area
                      type="monotone"
                      dataKey="ms"
                      stroke="#22e6f0"
                      strokeWidth={2}
                      fill="url(#rtFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Shot Distribution / Bias Heatmap */}
          <div className="aimlab-panel rounded-lg p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold tracking-wider text-foreground">
                HIT & MISS HEATMAP
              </h2>
              <span className="truncate font-mono text-[10px] text-primary">
                {analysis.biasLabel}
              </span>
            </div>

            <div className="relative h-48 w-full overflow-hidden rounded-md border border-border/80 bg-[#2a2f38]">
              {/* Crosshair center reference */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/15" />
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)',
                  backgroundSize: '20% 25%',
                }}
              />

              {stats.shots.length === 0 ? (
                <div className="flex h-full items-center justify-center font-mono text-xs text-white/50">
                  {gameMode === 'strafetrack' ? 'No discrete shots in tracking mode' : 'No shots recorded'}
                </div>
              ) : (
                stats.shots.slice(-160).map((s, i) => (
                  <span
                    key={i}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      s.hit ? 'h-2 w-2 bg-[#3ef0fa]/85 shadow-[0_0_6px_#22e6f0]' : 'h-2 w-2 bg-rose-500/90'
                    }`}
                    style={{
                      left: `${6 + s.nx * 88}%`,
                      top: `${8 + s.ny * 84}%`,
                    }}
                  />
                ))
              )}

              {/* Legend */}
              <div className="absolute bottom-2 right-2 flex items-center gap-3 rounded bg-black/55 px-2 py-0.5 font-mono text-[10px] text-white/80">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#3ef0fa]" /> Hit
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Miss
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Aim Lab Insights */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {analysis.insights.map((item, i) => {
            const Icon =
              item.kind === 'strength'
                ? TrendingUp
                : item.kind === 'weakness'
                ? AlertTriangle
                : Info;
            const tone =
              item.kind === 'strength'
                ? 'border-success/40 bg-success/10 text-success'
                : item.kind === 'weakness'
                ? 'border-destructive/40 bg-destructive/10 text-destructive'
                : 'border-primary/40 bg-primary/10 text-primary';

            return (
              <div key={i} className={`rounded-lg border p-3.5 ${tone}`}>
                <div className="flex items-center gap-2 font-display text-xs font-bold tracking-wider">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.title}
                </div>
                <p className="mt-1 text-sm text-foreground/90">{item.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Mode Leaderboard */}
        <Leaderboard
          entries={leaderboardEntries}
          highlightId={highlightId}
          title={`${modeCfg.name} TOP SCORES`}
        />
      </div>

      {/* Sticky Bottom Actions */}
      <footer className="fixed inset-x-0 bottom-0 z-30 safe-bottom border-t border-border/80 bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-center gap-3 px-4 py-3 sm:justify-end">
          <Button
            onClick={onBackToLobby}
            variant="outline"
            size="lg"
            className="flex-1 font-display sm:flex-none"
          >
            <Home className="h-4 w-4" />
            CHANGE TASK
          </Button>
          <Button
            onClick={onPlayAgain}
            size="lg"
            className="flex-1 font-display font-bold glow-primary sm:flex-none sm:min-w-[180px]"
          >
            <RotateCcw className="h-4 w-4" />
            PLAY AGAIN
          </Button>
        </div>
      </footer>
    </div>
  );
};
