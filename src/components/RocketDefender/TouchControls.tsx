'use client';

import React, { useRef } from 'react';

interface TouchControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onStopMoving: () => void;
  onShoot: () => void;
  gameWidth?: number;
  gameHeight?: number;
  isMobile?: boolean;
  isTablet?: boolean;
  scale?: number;
}

const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveLeft,
  onMoveRight,
  onStopMoving,
  onShoot,
  gameWidth = 1000,
  gameHeight = 700,
  isMobile = false,
  isTablet = false,
  scale = 1,
}) => {
  const playerY = gameHeight - 50 * scale;
  const lastShotTime = useRef<number>(0);
  const shotCooldown = 200;

  // Calculate responsive button sizes and positions
  const getButtonSize = () => {
    if (isMobile) {
      return Math.max(30, Math.min(70, gameWidth * 0.08));
    } else if (isTablet) {
      return Math.max(40, Math.min(80, gameWidth * 0.07));
    } else {
      return Math.max(45, Math.min(80, gameWidth * 0.06));
    }
  };

  const buttonSize = getButtonSize();
  const sideOffset = isMobile ? 30 : isTablet ? 40 : 50;
  const fontSize = isMobile ? '20px' : isTablet ? '24px' : '28px';

  const handleTouchStart = (direction: 'left' | 'right') => {
    if (direction === 'left') {
      onMoveLeft();
    } else {
      onMoveRight();
    }
  };

  const handleTouchEnd = () => {
    onStopMoving();
  };

  const handleShoot = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
   
    const now = Date.now();
    if (now - lastShotTime.current < shotCooldown) {
      return;
    }
   
    lastShotTime.current = now;
    onShoot();
  };

  const handleCanvasTouch = (e: React.TouchEvent) => {
    // Check if the touch is on a control button
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
   
    // If touch is on a button, don't shoot
    if (target && target.closest('button')) {
      return;
    }
   
    handleShoot(e);
  };

  const handleButtonTouch = (e: React.TouchEvent, direction: 'left' | 'right') => {
    e.preventDefault();
    e.stopPropagation();
    handleTouchStart(direction);
  };

  const handleButtonTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleTouchEnd();
  };

  const handleButtonMouseDown = (e: React.MouseEvent, direction: 'left' | 'right') => {
    e.preventDefault();
    e.stopPropagation();
    handleTouchStart(direction);
  };

  const handleButtonMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleTouchEnd();
  };

  return (
    <>
      {/* Invisible overlay for shooting - only touch events, no click */}
      <div
        className="absolute inset-0 z-[40]"
        onTouchStart={handleCanvasTouch}
        style={{ 
          touchAction: 'none',
          width: `${gameWidth}px`,
          height: `${gameHeight}px`
        }}
      />
     
      {/* Left movement */}
      <button
        className="absolute bg-blue-500/70 hover:bg-blue-600/80 text-white rounded-full flex items-center justify-center font-bold select-none z-[150] active:bg-blue-700/90 transition-colors touch-manipulation"
        style={{
          left: `${sideOffset}px`,
          top: `${playerY}px`,
          transform: 'translateY(-50%)',
          touchAction: 'none',
          width: `${buttonSize}px`,
          height: `${buttonSize}px`,
          fontSize: fontSize
        }}
        onTouchStart={(e) => handleButtonTouch(e, 'left')}
        onTouchEnd={handleButtonTouchEnd}
        onMouseDown={(e) => handleButtonMouseDown(e, 'left')}
        onMouseUp={handleButtonMouseUp}
        onMouseLeave={handleButtonMouseUp}
      >
        ←
      </button>

      {/* Right movement */}
      <button
        className="absolute bg-blue-500/70 hover:bg-blue-600/80 text-white rounded-full flex items-center justify-center font-bold select-none z-[150] active:bg-blue-700/90 transition-colors touch-manipulation"
        style={{
          right: `${sideOffset}px`,
          top: `${playerY}px`,
          transform: 'translateY(-50%)',
          touchAction: 'none',
          width: `${buttonSize}px`,
          height: `${buttonSize}px`,
          fontSize: fontSize
        }}
        onTouchStart={(e) => handleButtonTouch(e, 'right')}
        onTouchEnd={handleButtonTouchEnd}
        onMouseDown={(e) => handleButtonMouseDown(e, 'right')}
        onMouseUp={handleButtonMouseUp}
        onMouseLeave={handleButtonMouseUp}
      >
        →
      </button>

      {/* Keyboard Instructions - Desktop Only */}
      {/* {!isMobile && !isTablet && (
        // <div className="absolute top-4 right-4 bg-black/70 text-white text-sm p-3 rounded-lg pointer-events-none z-[150]">
        //   <div className="text-center font-semibold mb-2">Controls</div>
        //   <div>← → Move</div>
        //   <div>SPACE Shoot</div>
        //   <div className="text-xs mt-1 text-gray-300">Touch anywhere to shoot</div>
        // </div>
      )} */}
    </>
  );
};

export default TouchControls;