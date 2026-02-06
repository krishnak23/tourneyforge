import { type Match } from "@shared/schema";
import { useState } from "react";
import { MatchDialog } from "./match-dialog";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface BracketViewProps {
  matches: Match[];
  canEdit: boolean;
}

export function BracketView({ matches, canEdit }: BracketViewProps) {
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  // Group matches by round
  const rounds = matches.reduce((acc, match) => {
    const round = match.round;
    if (!acc[round]) acc[round] = [];
    acc[round].push(match);
    return acc;
  }, {} as Record<number, Match[]>);

  // Sort rounds and matches within rounds
  const sortedRoundKeys = Object.keys(rounds).map(Number).sort((a, b) => a - b);
  
  // Sort matches by matchNumber
  sortedRoundKeys.forEach(key => {
    rounds[key].sort((a, b) => a.matchNumber - b.matchNumber);
  });

  if (matches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border-2 border-dashed border-border/50 rounded-xl bg-card/30">
        <p className="text-lg font-medium">No matches scheduled</p>
        <p className="text-sm">Generate a bracket to get started</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-8">
      <div className="min-w-max flex gap-12 p-8">
        {sortedRoundKeys.map((round, rIndex) => (
          <div key={round} className="flex flex-col justify-around gap-8 relative">
            <h3 className="text-center font-display font-bold text-muted-foreground uppercase text-sm mb-4 tracking-wider">
              {rIndex === sortedRoundKeys.length - 1 ? 'Finals' : `Round ${round}`}
            </h3>
            
            <div className="flex flex-col justify-around h-full gap-8">
              {rounds[round].map((match) => (
                <MatchCard 
                  key={match.id} 
                  match={match} 
                  onClick={() => setSelectedMatch(match)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <MatchDialog 
        match={selectedMatch} 
        isOpen={!!selectedMatch} 
        onClose={() => setSelectedMatch(null)} 
        canEdit={canEdit}
      />
    </div>
  );
}

function MatchCard({ match, onClick }: { match: Match; onClick: () => void }) {
  const isP1Winner = match.winnerId === match.player1Id && match.winnerId !== null;
  const isP2Winner = match.winnerId === match.player2Id && match.winnerId !== null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={cn(
        "w-64 bg-card border rounded-lg shadow-sm hover:shadow-md hover:border-primary/50 transition-all cursor-pointer overflow-hidden",
        match.status === 'in_progress' ? "border-primary ring-1 ring-primary/20" : "border-border",
        match.status === 'completed' ? "bg-muted/30" : ""
      )}
    >
      {/* Header */}
      <div className="flex justify-between items-center px-3 py-1.5 bg-muted/50 border-b border-border/50 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
        <span>Match {match.matchNumber}</span>
        <span className={cn(
          match.status === 'in_progress' && "text-primary animate-pulse",
          match.status === 'completed' && "text-green-500"
        )}>
          {match.status?.replace('_', ' ')}
        </span>
      </div>

      {/* Players */}
      <div className="flex flex-col">
        {/* Player 1 */}
        <div className={cn(
          "flex justify-between items-center px-4 py-2 border-b border-border/10",
          isP1Winner && "bg-primary/10 font-bold"
        )}>
          <span className={cn(
            "truncate",
            !match.player1 && "text-muted-foreground italic"
          )}>
            {match.player1?.name || "TBD"}
          </span>
          <span className="font-mono text-sm">{match.scoreP1}</span>
        </div>

        {/* Player 2 */}
        <div className={cn(
          "flex justify-between items-center px-4 py-2",
          isP2Winner && "bg-primary/10 font-bold"
        )}>
          <span className={cn(
            "truncate",
            !match.player2 && "text-muted-foreground italic"
          )}>
            {match.player2?.name || "TBD"}
          </span>
          <span className="font-mono text-sm">{match.scoreP2}</span>
        </div>
      </div>
    </motion.div>
  );
}
