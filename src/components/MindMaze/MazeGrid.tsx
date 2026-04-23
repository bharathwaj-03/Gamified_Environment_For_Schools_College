
'use client';

import React from 'react';
import { GameState } from './types/game';

interface MazeGridProps {
  gameState: GameState;
  onGemClick: (gemIndex: number) => void;
}

export const MazeGrid: React.FC<MazeGridProps> = ({ gameState, onGemClick }) => {
  const { maze, mazeSize, explorerPos, gems, visitedCells } = gameState;

  if (!maze.length) return null;

  // Check if current device is mobile (matches useGameState logic)
  const isMobile = () => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 768;
  };

  // ENHANCED: Device-specific cell size calculation
  const getCellSizeToFit = () => {
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const screenHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
    
    // Calculate available space
    let availableWidth, availableHeight;
    
    if (screenWidth <= 480) {
      availableWidth = screenWidth - 40;
      availableHeight = screenHeight - 180;
    } else if (screenWidth <= 768) {
      availableWidth = screenWidth - 80;
      availableHeight = screenHeight - 220;
    } else {
      availableWidth = screenWidth - 200;
      availableHeight = screenHeight - 300;
    }
    
    // Calculate max cell size that fits the entire grid
    const maxCellWidth = Math.floor((availableWidth - 8) / mazeSize);
    const maxCellHeight = Math.floor((availableHeight - 8) / mazeSize);
    
    let cellSize = Math.min(maxCellWidth, maxCellHeight);
    
    // Device-specific sizing adjustments
    if (screenWidth <= 480) {
      cellSize = Math.max(8, Math.min(cellSize, 16)); // Mobile: 8-16px range
    } else if (screenWidth <= 768) {
      cellSize = Math.max(10, Math.min(cellSize, 20)); // Tablet: 10-20px range
    } else {
      cellSize = Math.max(15, Math.min(cellSize, 30)); // Desktop: 15-30px range
    }
    
    return cellSize;
  };

  const cellSize = getCellSizeToFit();
  const gap = Math.max(1, Math.floor(cellSize / 12));

  // Exit door position
  const exitX = mazeSize;
  const exitY = mazeSize - 2;

  return (
    <div className="maze-container" style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      width: '100%', 
      height: '100%',
      overflow: 'visible', // Changed to visible for better mobile experience
      padding: isMobile() ? '8px' : '20px' // Reduced padding on mobile
    }}>
      <div 
        className="maze-grid-wrapper"
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: '100%',
          maxHeight: '100%',
        }}
      >
        {/* Main maze grid */}
        <div 
          className="maze-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${mazeSize}, ${cellSize}px)`,
            gridTemplateRows: `repeat(${mazeSize}, ${cellSize}px)`,
            gap: `${gap}px`,
            position: 'relative',
            border: '2px solid rgba(100, 255, 218, 0.3)',
            borderRadius: '8px',
            padding: '4px',
            background: 'rgba(0, 0, 0, 0.2)',
          }}
        >
          {maze.map((row, y) =>
            row.map((cell, x) => (
              <div
                key={`${x}-${y}`}
                className={`maze-cell ${cell === 1 ? 'wall' : 'path'}`}

                style={{
                  width: `${cellSize}px`,
                  height: `${cellSize}px`,
                 background: cell === 1 
  ? 'linear-gradient(135deg, #37474f, #455a64)' 
  : 'rgba(255, 255, 255, 0.05)',

                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: '2px',
                  transition: 'all 0.3s ease',
                  cursor: cell === 0 ? 'pointer' : 'default',
                }}
              />
            ))
          )}
        </div>

        {/* Exit Door */}
        <div
          className="exit-door"
          style={{
            position: 'absolute',
            width: `${cellSize}px`,
            height: `${cellSize}px`,
            left: `${exitX * (cellSize + gap) + 6}px`,
            top: `${exitY * (cellSize + gap) + 6}px`,
            background: 'linear-gradient(135deg, #00ff88, #00cc66)',
            border: '3px solid #00ff88',
            borderRadius: `${Math.max(4, cellSize * 0.2)}px`,
            boxShadow: '0 0 25px rgba(0, 255, 136, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: `${Math.max(8, cellSize * 0.6)}px`,
            color: '#fff',
            textShadow: '0 0 15px rgba(0, 0, 0, 0.8)',
            animation: 'doorPulse 1.5s ease-in-out infinite',
            zIndex: 100,
            cursor: 'pointer',
          }}
        >
          🚪
        </div>

        {/* Connection arrow */}
        <div
          style={{
            position: 'absolute',
            left: `${(mazeSize - 1) * (cellSize + gap) + cellSize/2 + 6}px`,
            top: `${(mazeSize - 2) * (cellSize + gap) + cellSize/2 + 6}px`,
            fontSize: `${Math.max(8, cellSize * 0.7)}px`,
            color: '#00ff88',
            textShadow: '0 0 10px rgba(0, 255, 136, 0.8)',
            animation: 'arrowBlink 1s ease-in-out infinite',
            zIndex: 90,
            transform: 'translate(-50%, -50%)',
          }}
        >
          →
        </div>
        
        {/* Explorer */}
        <div
          className="explorer"
          style={{
            width: `${Math.max(cellSize - 4, 6)}px`,
            height: `${Math.max(cellSize - 4, 6)}px`,
            fontSize: `${Math.max(6, cellSize * 0.5)}px`,
            left: `${explorerPos.x * (cellSize + gap) + 6 + 2}px`,
            top: `${explorerPos.y * (cellSize + gap) + 6 + 2}px`,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #ffaa00, #ff6600)',
            borderRadius: '50%',
            border: '2px solid #fff',
            boxShadow: '0 0 15px rgba(255, 170, 0, 0.8)',
            zIndex: 50,
            transition: 'all 0.2s ease-out',
          }}
        >
          🧭
        </div>
        
        {/* Gems */}
        {gems.map((gem, index) => (
          <div
            key={`gem-${index}`}
            className="knowledge-gem"
            style={{
              position: 'absolute',
              width: `${Math.max(cellSize - 6, 4)}px`,
              height: `${Math.max(cellSize - 6, 4)}px`,
              fontSize: `${Math.max(4, cellSize * 0.4)}px`,
              left: `${gem.x * (cellSize + gap) + 6 + 3}px`,
              top: `${gem.y * (cellSize + gap) + 6 + 3}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #64ffda, #00bfa5)',
              borderRadius: '50%',
              border: '2px solid #fff',
              boxShadow: '0 0 15px rgba(100, 255, 218, 0.8)',
              animation: 'gemPulse 2s ease-in-out infinite',
              cursor: 'pointer',
              zIndex: 40,
            }}
            onClick={() => {
              if (gem.x === explorerPos.x && gem.y === explorerPos.y) {
                onGemClick(index);
              }
            }}
          >
            💎
          </div>
        ))}
      </div>
    </div>
  );
};