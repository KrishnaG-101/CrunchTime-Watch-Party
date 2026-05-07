import React from 'react';
import { useMatchScore } from '../hooks/useMatchScore';

export function LiveScoreHeader({ matchId }) {
  const scoreData = useMatchScore(matchId);

  if (!scoreData) {
    return (
      <div className="bg-secondary px-6 py-4 rounded-xl shadow-lg border border-accent-blue/20 animate-pulse">
        <div className="h-8 bg-primary/50 w-48 rounded mb-2"></div>
        <div className="h-4 bg-primary/50 w-24 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-secondary px-6 py-4 rounded-xl shadow-lg border border-accent-blue/30 flex justify-between items-center bg-gradient-to-r from-secondary to-primary/80 relative overflow-hidden">
      {/* Decorative gradient blur */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent-blue/10 rounded-full blur-3xl translate-x-12 -translate-y-12"></div>
      
      <div className="z-10 relative">
        <div className="text-accent-orange text-sm font-bold tracking-wider uppercase mb-1 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span> Live Match
        </div>
        <div className="flex items-end gap-6">
          <div className="text-4xl font-display font-bold text-white tracking-tight">
            {scoreData.score1}
            <span className="text-base font-sans text-gray-400 ml-2 font-normal">({scoreData.currentOver})</span>
          </div>
          <div className="pb-1 text-gray-300 font-medium">
            vs {scoreData.team2} <span className="opacity-75">({scoreData.score2})</span>
          </div>
        </div>
        <div className="mt-2 text-sm text-gray-400">
          Status: <span className="text-white font-medium">{scoreData.status}</span>
        </div>
      </div>
    </div>
  );
}
