// components/PathDrawing.tsx
import React from 'react';
import { PathPoint } from './types/gametypes';

interface PathDrawingProps {
  path: PathPoint[];
  isDrawing: boolean;
  currentMousePos: { x: number, y: number } | null;
  gameAreaSize: number;
}

export const PathDrawing: React.FC<PathDrawingProps> = ({ 
  path, 
  isDrawing, 
  currentMousePos, 
  gameAreaSize 
}) => {
  if (path.length === 0) return null;

  let pathString = '';
  
  if (path.length > 0) {
    pathString = `M ${path[0].x} ${path[0].y}`;
    
    for (let i = 1; i < path.length; i++) {
      pathString += ` L ${path[i].x} ${path[i].y}`;
    }
    
    if (isDrawing && currentMousePos && path.length > 0) {
      pathString += ` L ${currentMousePos.x} ${currentMousePos.y}`;
    }
  }

  const strokeWidth = Math.max(4, gameAreaSize / 50);
  const dotRadius = Math.max(3, gameAreaSize / 70);

  return (
    <svg 
      className="absolute top-0 left-0 pointer-events-none" 
      style={{ 
        width: `${gameAreaSize}px`, 
        height: `${gameAreaSize}px`, 
        zIndex: 50 
      }}
      viewBox={`0 0 ${gameAreaSize} ${gameAreaSize}`}
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {pathString && (
        <path
          d={pathString}
          stroke="url(#pathGradient)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow)"
          style={{ 
            mixBlendMode: 'normal',
            opacity: 0.6
          }}
        />
      )}
      {path.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r={dotRadius}
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="2"
          filter="url(#glow)"
          style={{ 
            mixBlendMode: 'normal',
            opacity: 0.1
          }}
        />
      ))}
    </svg>
  );
};