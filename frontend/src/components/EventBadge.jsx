import React from 'react';

export function EventBadge({ type }) {
  if (type === 'WICKET_EVENT') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/30">
        <span className="text-sm">🏏</span> Wicket
      </span>
    );
  }
  
  if (type === 'BIG_HIT_EVENT') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
        <span className="text-sm">💥</span> Boundary
      </span>
    );
  }

  return null;
}
