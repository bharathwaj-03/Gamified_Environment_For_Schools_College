'use client';

import { useState, useEffect, useCallback } from 'react';

export interface PlayerStats {
  name: string;
  totalScore: number;
  totalGems: number;
}

export interface GameSession {
  subject: string;
  level: number;
  score: number;
  gems: number;
  completed: boolean;
  timestamp: string;
}

const PLAYER_NAME = "Harish";
const STORAGE_KEY = `mind_maze_stats_${PLAYER_NAME.replace(/\s+/g, '_').toLowerCase()}`;

export const usePlayerStats = () => {
  const [playerStats, setPlayerStats] = useState<PlayerStats>(() => ({
    name: PLAYER_NAME,
    totalScore: 0,
    totalGems: 0,
  }));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsedStats = JSON.parse(saved);
          setPlayerStats(parsedStats);
        } catch (error) {
          console.error('Error loading player stats:', error);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(playerStats));
    }
  }, [playerStats]);

  const recordGameSession = useCallback((session: GameSession) => {

    
    setPlayerStats(prev => ({
      ...prev,
      totalScore: prev.totalScore + session.score,
      totalGems: prev.totalGems + session.gems,
    }));
  }, []);

  const resetStats = useCallback(() => {
    const resetStats: PlayerStats = {
      name: PLAYER_NAME,
      totalScore: 0,
      totalGems: 0,
    };
    setPlayerStats(resetStats);
  }, []);

  return {
    playerStats,
    recordGameSession,
    resetStats,
  };
};