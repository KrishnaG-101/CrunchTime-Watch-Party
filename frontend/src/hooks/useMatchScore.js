import { useState, useEffect } from 'react';

export function useMatchScore(matchId) {
  const [scoreData, setScoreData] = useState(() => {
    const saved = localStorage.getItem('ipl_watch_party_score');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const handleScoreUpdated = () => {
       const saved = localStorage.getItem('ipl_watch_party_score');
       if (saved) setScoreData(JSON.parse(saved));
    };

    window.addEventListener('score_updated', handleScoreUpdated);
    return () => window.removeEventListener('score_updated', handleScoreUpdated);
  }, [matchId]);

  return scoreData;
}
