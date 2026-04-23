'use client';

import React from 'react';
import { PlayerStats } from './hooks/usePlayerStats';

interface PlayerStatsModalProps {
  isVisible: boolean;
  playerStats: PlayerStats | null;   // allow null while loading
  onClose: () => void;
  onResetStats: () => void;
}

export const PlayerStatsModal: React.FC<PlayerStatsModalProps> = ({
  isVisible,
  playerStats,
  onClose,
  onResetStats,
}) => {
  if (!isVisible) return null;

  /* ------------------------------------------------------------------
     Fallbacks keep the modal stable even if playerStats is still null
     or if any numeric field hasn’t been hydrated yet.
  ------------------------------------------------------------------ */
  const totalScore = playerStats?.totalScore ?? 0;
  const totalGems  = playerStats?.totalGems  ?? 0;

  return (
    <div className="modal show">
      <div className="modal-content player-stats-modal">
        <h2 className="modal-title">📊 Player Statistics</h2>

        <div className="player-info">
          <h3>
            👤 Player:&nbsp;
            <span className="player-name">
              {playerStats?.name ?? 'Loading…'}
            </span>
          </h3>
        </div>

        {/* Totals only */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">🏆</div>
            <div className="stat-details">
              <div className="stat-number">{totalScore.toLocaleString()}</div>
              <div className="stat-label">Total Score</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💎</div>
            <div className="stat-details">
              <div className="stat-number">{totalGems}</div>
              <div className="stat-label">Total Gems</div>
            </div>
          </div>
        </div>

        <div className="modal-buttons">
          <button className="btn"       onClick={onClose}>✅ Close</button>
          <button className="btn danger" onClick={onResetStats}>🗑️ Reset Stats</button>
        </div>
      </div>
    </div>
  );
};