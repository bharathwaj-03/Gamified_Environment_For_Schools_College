'use client';

import React from 'react';
import { GameState, Subject } from './types/game';
// import { subjects, difficultySettings } from '@/data/gameData';

interface GameHeaderProps {
  gameState: GameState;
  formatTime: (seconds: number) => string;
  onSubjectSelect: (subject: Subject) => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  gameState,
  formatTime,
  onSubjectSelect,
}) => {
  // const settings = difficultySettings[gameState.currentLevel] || difficultySettings[10];

  return (
    <div className="header">
      <h1 className="title">🗺️ Mind Maze Explorer</h1>
      
      {/* Add your header content here */}
      
    </div>
  );
};