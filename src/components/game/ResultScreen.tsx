import { GameStats, LeaderboardEntry, GameMode, GAME_MODES } from '@/types/game';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, Clock, Crosshair, Zap, RotateCcw, Trophy, TrendingUp, TrendingDown } from 'lucide-react';
import { Leaderboard } from './Leaderboard';

interface ResultScreenProps {
  stats: GameStats;
  gameMode: GameMode;
  onPlayAgain: () => void;
  leaderboardEntries: LeaderboardEntry[];
  newEntryId?: string;
  newRank?: number;
}

export const ResultScreen = ({ stats, gameMode, onPlayAgain, leaderboardEntries, newEntryId, newRank }: ResultScreenProps) => {
  const modeConfig = GAME_MODES[gameMode];
  const getPerformanceLevel = () => {
    if (stats.accuracy >= 90 && stats.avgReactionTime < 300) return { label: 'ELITE', color: 'text-success', glow: 'text-glow-primary' };
    if (stats.accuracy >= 80 && stats.avgReactionTime < 400) return { label: 'ADVANCED', color: 'text-primary', glow: 'text-glow-primary' };
    if (stats.accuracy >= 60) return { label: 'INTERMEDIATE', color: 'text-foreground', glow: '' };
    return { label: 'NOVICE', color: 'text-muted-foreground', glow: '' };
  };

  const performance = getPerformanceLevel();

  return (
    <div className="fixed inset-0 bg-background overflow-auto">
      {/* Background effects */}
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
      <div className="absolute inset-0 scanline opacity-30" />

      <div className="relative z-10 container mx-auto px-4 py-8 min-h-screen flex flex-col items-center justify-center">
        {/* Header */}
        <div className="text-center mb-8">
          <Trophy className={`w-16 h-16 mx-auto mb-4 ${performance.color}`} />
          <p className="font-mono text-xs text-primary mb-2">{modeConfig.name} MODE</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-2 tracking-wider">
            MISSION COMPLETE
          </h1>
          <p className={`font-display text-2xl md:text-3xl font-bold ${performance.color} ${performance.glow}`}>
            {performance.label} RANK
          </p>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 w-full max-w-4xl">
          {/* Score */}
          <Card className="bg-card/80 backdrop-blur cyber-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                <Target className="w-4 h-4 text-primary" />
                FINAL SCORE
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-3xl md:text-4xl font-bold text-foreground text-glow-primary">
                {stats.score.toLocaleString()}
              </p>
            </CardContent>
          </Card>

          {/* Accuracy */}
          <Card className="bg-card/80 backdrop-blur cyber-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                <Crosshair className="w-4 h-4 text-primary" />
                ACCURACY
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`font-mono text-3xl md:text-4xl font-bold ${
                stats.accuracy >= 80 ? 'text-success' : 
                stats.accuracy >= 60 ? 'text-foreground' : 'text-destructive'
              }`}>
                {stats.accuracy}%
              </p>
            </CardContent>
          </Card>

          {/* Reaction Time */}
          <Card className="bg-card/80 backdrop-blur cyber-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                <Clock className="w-4 h-4 text-primary" />
                AVG REACTION
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`font-mono text-3xl md:text-4xl font-bold ${
                stats.avgReactionTime < 300 ? 'text-success' : 
                stats.avgReactionTime < 450 ? 'text-foreground' : 'text-destructive'
              }`}>
                {stats.avgReactionTime}ms
              </p>
            </CardContent>
          </Card>

          {/* Max Streak */}
          <Card className="bg-card/80 backdrop-blur cyber-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
                <Zap className="w-4 h-4 text-primary" />
                MAX STREAK
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-3xl md:text-4xl font-bold text-foreground">
                x{stats.maxStreak}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 w-full max-w-4xl">
          {/* Hit/Miss Breakdown */}
          <Card className="bg-card/80 backdrop-blur border border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg text-foreground tracking-wider">
                HIT ANALYSIS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-success" />
                  <span className="font-mono text-muted-foreground">Hits</span>
                </div>
                <span className="font-mono text-xl text-success">{stats.hits}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-destructive" />
                  <span className="font-mono text-muted-foreground">Misses</span>
                </div>
                <span className="font-mono text-xl text-destructive">{stats.misses}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-success transition-all duration-500"
                  style={{ width: `${stats.accuracy}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Heatmap */}
          <Card className="bg-card/80 backdrop-blur border border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg text-foreground tracking-wider">
                HIT DISTRIBUTION
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative h-32 bg-muted/30 rounded border border-border overflow-hidden">
                {/* Grid lines */}
                <div 
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `
                      linear-gradient(hsl(var(--primary) / 0.5) 1px, transparent 1px),
                      linear-gradient(90deg, hsl(var(--primary) / 0.5) 1px, transparent 1px)
                    `,
                    backgroundSize: '20px 20px',
                  }}
                />
                {/* Hit points */}
                {stats.hitPositions.slice(-50).map((pos, i) => {
                  // Normalize positions to fit in the container
                  const normalizedX = (pos.x / (window.innerWidth || 1)) * 100;
                  const normalizedY = (pos.y / (window.innerHeight || 1)) * 100;
                  
                  return (
                    <div
                      key={i}
                      className="absolute w-2 h-2 bg-primary rounded-full"
                      style={{
                        left: `${Math.min(95, Math.max(5, normalizedX))}%`,
                        top: `${Math.min(95, Math.max(5, normalizedY))}%`,
                        opacity: 0.6 + (i / stats.hitPositions.length) * 0.4,
                        boxShadow: '0 0 8px hsl(var(--primary))',
                      }}
                    />
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard */}
        <div className="w-full max-w-4xl mb-8">
          {newRank && newRank <= 10 && (
            <p className="font-mono text-sm text-primary text-center mb-4 text-glow-primary">
              🎉 NEW HIGH SCORE! RANK #{newRank}
            </p>
          )}
          <Leaderboard entries={leaderboardEntries} highlightId={newEntryId} />
        </div>

        {/* Play Again Button */}
        <Button
          onClick={onPlayAgain}
          size="xl"
          variant="cyber"
          className="animate-pulse-glow"
        >
          <RotateCcw className="w-5 h-5 mr-2" />
          PLAY AGAIN
        </Button>

        {/* Tips based on performance */}
        <div className="mt-8 text-center max-w-md">
          <p className="font-mono text-xs text-muted-foreground">
            {stats.accuracy < 60 && "// TIP: Focus on accuracy over speed. Take your time to aim."}
            {stats.accuracy >= 60 && stats.avgReactionTime > 450 && "// TIP: Good accuracy! Try to speed up your target acquisition."}
            {stats.accuracy >= 80 && stats.avgReactionTime < 400 && "// TIP: Excellent performance! Keep training to maintain consistency."}
          </p>
        </div>
      </div>
    </div>
  );
};
