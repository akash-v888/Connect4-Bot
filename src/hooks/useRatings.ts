import { useState, useEffect, useRef, useCallback } from 'react';

export interface PlayerRating {
  name: string;
  rating: number;
  gamesPlayed: number;
}

interface Ratings {
  p1: PlayerRating;
  p2: PlayerRating;
}

export interface RatingDelta {
  p1: number;
  p2: number;
}

const DEFAULTS: Ratings = {
  p1: { name: 'Red', rating: 1000, gamesPlayed: 0 },
  p2: { name: 'Yellow', rating: 1000, gamesPlayed: 0 },
};

const K = 32;

function eloChange(rA: number, rB: number, scoreA: number): [number, number] {
  const expected = 1 / (1 + Math.pow(10, (rB - rA) / 400));
  const delta = Math.round(K * (scoreA - expected));
  return [delta, -delta];
}

export function useRatings() {
  const [ratings, setRatings] = useState<Ratings>(() => {
    try {
      const raw = localStorage.getItem('c4_ratings');
      if (!raw) return DEFAULTS;
      const parsed = JSON.parse(raw);
      return {
        p1: { ...DEFAULTS.p1, ...parsed.p1 },
        p2: { ...DEFAULTS.p2, ...parsed.p2 },
      };
    } catch {
      return DEFAULTS;
    }
  });

  const [delta, setDelta] = useState<RatingDelta | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ratingsRef = useRef(ratings);
  useEffect(() => { ratingsRef.current = ratings; });

  useEffect(() => {
    localStorage.setItem('c4_ratings', JSON.stringify(ratings));
  }, [ratings]);

  function setName(player: 1 | 2, name: string) {
    const key = `p${player}` as 'p1' | 'p2';
    setRatings(r => ({ ...r, [key]: { ...r[key], name: name.trim() || r[key].name } }));
  }

  const applyResult = useCallback((winner: 1 | 2 | 'draw') => {
    const r = ratingsRef.current;
    const score = winner === 1 ? 1 : winner === 'draw' ? 0.5 : 0;
    const [d1, d2] = eloChange(r.p1.rating, r.p2.rating, score);
    setRatings({
      p1: { ...r.p1, rating: r.p1.rating + d1, gamesPlayed: r.p1.gamesPlayed + 1 },
      p2: { ...r.p2, rating: r.p2.rating + d2, gamesPlayed: r.p2.gamesPlayed + 1 },
    });
    if (timerRef.current) clearTimeout(timerRef.current);
    setDelta({ p1: d1, p2: d2 });
    timerRef.current = setTimeout(() => setDelta(null), 6000);
  }, []);

  return { ratings, setName, applyResult, delta };
}
