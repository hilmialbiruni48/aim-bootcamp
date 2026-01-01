import { LeaderboardEntry } from '@/types/game';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Medal, Award } from 'lucide-react';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  highlightId?: string;
}

export const Leaderboard = ({ entries, highlightId }: LeaderboardProps) => {
  const getRankIcon = (rank: number) => {
    if (rank === 0) return <Trophy className="w-4 h-4 text-yellow-400" />;
    if (rank === 1) return <Medal className="w-4 h-4 text-gray-300" />;
    if (rank === 2) return <Award className="w-4 h-4 text-amber-600" />;
    return <span className="font-mono text-xs text-muted-foreground w-4 text-center">{rank + 1}</span>;
  };

  if (entries.length === 0) {
    return (
      <Card className="bg-card/80 backdrop-blur border border-border">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground tracking-wider">
            <Trophy className="w-5 h-5 text-primary" />
            LEADERBOARD
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-sm text-muted-foreground text-center py-4">
            // NO RECORDS YET
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/80 backdrop-blur border border-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground tracking-wider">
          <Trophy className="w-5 h-5 text-primary" />
          LEADERBOARD
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {entries.map((entry, index) => (
            <div
              key={entry.id}
              className={`flex items-center gap-3 px-4 py-2 transition-colors ${
                entry.id === highlightId ? 'bg-primary/20' : ''
              }`}
            >
              <div className="flex items-center justify-center w-6">
                {getRankIcon(index)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-foreground">
                    {entry.score.toLocaleString()}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {entry.accuracy}% • {entry.avgReactionTime}ms
                  </span>
                </div>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {entry.date}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
