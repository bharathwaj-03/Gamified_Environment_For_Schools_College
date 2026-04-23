'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState } from './types/game';

interface MindMazeControlsProps {
  gameState: GameState;
  formatTime: (time: number) => string;
  moveExplorer: (direction: 'up' | 'down' | 'left' | 'right') => any;
  startNewMaze: () => void;
  newAdventure: () => void;
  setShowStatsModal: (show: boolean) => void;
  playSound: (soundType: 'move' | 'gem' | 'correct' | 'wrong' | 'complete' | 'gameOver' | 'keyHover' | 'keySelect' | 'wallHit') => void;
}

export const MindMazeControls: React.FC<MindMazeControlsProps> = ({
  gameState,
  formatTime,
  moveExplorer,
  startNewMaze,
  newAdventure,
  setShowStatsModal,
  playSound,
}) => {
  // Enhanced movement state for tap-to-go
  const [isAutoMoving, setIsAutoMoving] = useState(false);
  const [autoDirection, setAutoDirection] = useState<'up' | 'down' | 'left' | 'right' | null>(null);
  const [keysPressed, setKeysPressed] = useState<Set<string>>(new Set());
  const [isKeyboardControl, setIsKeyboardControl] = useState(false);
  
  const movementIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastPositionRef = useRef<{x: number, y: number} | null>(null);
  
  const gameStateRef = useRef(gameState);
  const isAutoMovingRef = useRef(isAutoMoving);
  const autoDirectionRef = useRef(autoDirection);
  const keysPressedRef = useRef(keysPressed);

  // Update refs whenever state changes
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    isAutoMovingRef.current = isAutoMoving;
  }, [isAutoMoving]);

  useEffect(() => {
    autoDirectionRef.current = autoDirection;
  }, [autoDirection]);

  useEffect(() => {
    keysPressedRef.current = keysPressed;
  }, [keysPressed]);

  // Enhanced movement configuration with dynamic speeds
  const getMovementSpeed = useCallback((controlType: 'keyboard' | 'mouse' | 'touch' = 'touch') => {
    switch (controlType) {
      case 'keyboard': return 200;
      case 'mouse': return 250;
      case 'touch': return 250;
      default: return 300;
    }
  }, []);

  const minSwipeDistance = 40;
  const maxTapDistance = 20;

  // Enhanced movement detection - get all possible moves
  const getAllPossibleMoves = useCallback((): Array<'up' | 'down' | 'left' | 'right'> => {
    const { x, y } = gameState.explorerPos;
    const { maze } = gameState;
    const directions: Array<'up' | 'down' | 'left' | 'right'> = ['up', 'down', 'left', 'right'];
    
    return directions.filter(direction => {
      let newX = x, newY = y;
      switch (direction) {
        case 'up': newY = y - 1; break;
        case 'down': newY = y + 1; break;
        case 'left': newX = x - 1; break;
        case 'right': newX = x + 1; break;
      }
      
      return newX >= 0 && newX < gameState.mazeSize && 
             newY >= 0 && newY < gameState.mazeSize && 
             maze[newY] && maze[newY][newX] === 0;
    });
  }, [gameState.explorerPos, gameState.maze, gameState.mazeSize]);

  // Check if movement is possible in a direction
  const canMove = useCallback((direction: 'up' | 'down' | 'left' | 'right'): boolean => {
    const { x, y } = gameState.explorerPos;
    const { maze } = gameState;
    
    let newX = x;
    let newY = y;
    
    switch (direction) {
      case 'up': newY = y - 1; break;
      case 'down': newY = y + 1; break;
      case 'left': newX = x - 1; break;
      case 'right': newX = x + 1; break;
    }
    
    if (newX < 0 || newX >= gameState.mazeSize || newY < 0 || newY >= gameState.mazeSize) {
      return false;
    }
    
    return maze[newY] && maze[newY][newX] === 0;
  }, [gameState.explorerPos, gameState.maze, gameState.mazeSize]);

  // Check if user can move outside boundaries
  const canMoveOut = useCallback((direction: 'up' | 'down' | 'left' | 'right'): boolean => {
    const { x, y } = gameState.explorerPos;
    
    let newX = x;
    let newY = y;
    
    switch (direction) {
      case 'up': newY = y - 1; break;
      case 'down': newY = y + 1; break;
      case 'left': newX = x - 1; break;
      case 'right': newX = x + 1; break;
    }
    
    return (newX < 0 || newX >= gameState.mazeSize || newY < 0 || newY >= gameState.mazeSize);
  }, [gameState.explorerPos, gameState.mazeSize]);

  // Enhanced stop auto movement
  const stopAutoMovement = useCallback(() => {
   
    
    if (movementIntervalRef.current) {
      clearInterval(movementIntervalRef.current);
      movementIntervalRef.current = null;
    }
    
    setIsAutoMoving(false);
    setAutoDirection(null);
    lastPositionRef.current = null;
  }, []);

  // Enhanced movement with sound feedback
  const moveExplorerWithSound = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    const currentPos = gameState.explorerPos;
    const result = moveExplorer(direction);
    
    const newPos = gameStateRef.current.explorerPos;
    if (newPos.x !== currentPos.x || newPos.y !== currentPos.y) {
      playSound('move');
    } else {
      playSound('wallHit');
    }
    
    return result;
  }, [moveExplorer, playSound, gameState.explorerPos]);

  // Enhanced continuous movement
  const startAutoMovement = useCallback((direction: 'up' | 'down' | 'left' | 'right', controlType: 'keyboard' | 'mouse' | 'touch' = 'touch') => {
    
    
    stopAutoMovement();
    
    if (!canMove(direction) && !canMoveOut(direction)) {
  
      playSound('wallHit');
      return;
    }

    setIsAutoMoving(true);
    setAutoDirection(direction);
    lastPositionRef.current = { ...gameState.explorerPos };
    
    moveExplorerWithSound(direction);
    
    const currentMovementSpeed = getMovementSpeed(controlType);
    
    const moveInterval = setInterval(() => {
      const currentGameState = gameStateRef.current;
      const currentIsAutoMoving = isAutoMovingRef.current;
      
      if (!currentIsAutoMoving) {
        clearInterval(moveInterval);
        return;
      }

      if (!currentGameState.gameRunning) {
   
        clearInterval(moveInterval);
        setIsAutoMoving(false);
        setAutoDirection(null);
        return;
      }

      const { x, y } = currentGameState.explorerPos;
      const { maze, mazeSize } = currentGameState;
      
      let newX = x, newY = y;
      switch (direction) {
        case 'up': newY = y - 1; break;
        case 'down': newY = y + 1; break;
        case 'left': newX = x - 1; break;
        case 'right': newX = x + 1; break;
      }
      
      const canContinueInMaze = newX >= 0 && newX < mazeSize && newY >= 0 && newY < mazeSize && maze[newY] && maze[newY][newX] === 0;
      const canContinueOut = newX < 0 || newX >= mazeSize || newY < 0 || newY >= mazeSize;

      if (!canContinueInMaze && !canContinueOut) {
 
        playSound('wallHit');
        clearInterval(moveInterval);
        setIsAutoMoving(false);
        setAutoDirection(null);
        return;
      }
      
      moveExplorerWithSound(direction);
    }, currentMovementSpeed);
    
    movementIntervalRef.current = moveInterval;
  }, [canMove, canMoveOut, gameState.explorerPos, gameState.gameRunning, moveExplorerWithSound, stopAutoMovement, getMovementSpeed, playSound]);

  // Enhanced single step movement for taps
  const makeSingleMove = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
 
    
    stopAutoMovement();
    
    if (canMove(direction) || canMoveOut(direction)) {
      moveExplorerWithSound(direction);
    } else {
 
      playSound('wallHit');
    }
  }, [canMove, canMoveOut, moveExplorerWithSound, stopAutoMovement, playSound]);

  // Enhanced wall detection
  useEffect(() => {
    if (isAutoMoving && lastPositionRef.current) {
      const currentPos = gameState.explorerPos;
      const lastPos = lastPositionRef.current;
      
      if (currentPos.x === lastPos.x && currentPos.y === lastPos.y) {
     
        if (autoDirection && !canMove(autoDirection) && !canMoveOut(autoDirection)) {
          stopAutoMovement();
        }
      } else {
        lastPositionRef.current = { ...currentPos };
      }
    }
  }, [gameState.explorerPos, isAutoMoving, autoDirection, canMove, canMoveOut, stopAutoMovement]);

  // Enhanced gesture detection
  const calculateGesture = useCallback((startX: number, startY: number, endX: number, endY: number): 
    { type: 'tap' | 'swipe', direction: 'up' | 'down' | 'left' | 'right' | null, action: 'stop' | 'single_step' | 'continuous' } => {
    
    const distanceX = endX - startX;
    const distanceY = endY - startY;
    const totalDistance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);
    
    if (totalDistance < maxTapDistance) {
      return { type: 'tap', direction: null, action: 'stop' };
    }
    
    if (totalDistance < minSwipeDistance * 1.5) {
      const direction = getDirection(distanceX, distanceY);
      return { type: 'tap', direction, action: 'single_step' };
    }
    
    const direction = getDirection(distanceX, distanceY);
    return { type: 'swipe', direction, action: 'continuous' };
  }, []);

  const getDirection = useCallback((distanceX: number, distanceY: number): 'up' | 'down' | 'left' | 'right' => {
    const absX = Math.abs(distanceX);
    const absY = Math.abs(distanceY);
    
    if (absX > absY) {
      return distanceX > 0 ? 'right' : 'left';
    } else {
      return distanceY > 0 ? 'down' : 'up';
    }
  }, []);

  // Touch event handlers
  const [touchStart, setTouchStart] = useState<{x: number, y: number} | null>(null);

  const onTouchStart = (e: TouchEvent) => {
    if (!gameState.gameRunning) return;
    e.preventDefault();
    
    const touch = e.touches[0];
    setTouchStart({
      x: touch.clientX,
      y: touch.clientY,
    });
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (!gameState.gameRunning || !touchStart) return;
    e.preventDefault();

    const touch = e.changedTouches[0];
    const gesture = calculateGesture(
      touchStart.x, 
      touchStart.y, 
      touch.clientX, 
      touch.clientY
    );
    

    
    setIsKeyboardControl(false);
    
    switch (gesture.action) {
      case 'stop':
   
        stopAutoMovement();
        break;
      case 'single_step':
        if (gesture.direction) {
          makeSingleMove(gesture.direction);
        }
        break;
      case 'continuous':
        if (gesture.direction) {
          startAutoMovement(gesture.direction, 'touch');
        }
        break;
      default:
        console.log(`⏹️ Unrecognized gesture - stopping movement`);
        stopAutoMovement();
    }
    
    setTouchStart(null);
  };

  // Mouse event handlers
  const [mouseStart, setMouseStart] = useState<{x: number, y: number} | null>(null);

  const onMouseDown = (e: MouseEvent) => {
    if (!gameState.gameRunning || e.button !== 0) return;
    e.preventDefault();
    
    setMouseStart({
      x: e.clientX,
      y: e.clientY,
    });
  };

  const onMouseUp = (e: MouseEvent) => {
    if (!gameState.gameRunning || !mouseStart) return;
    e.preventDefault();

    const gesture = calculateGesture(
      mouseStart.x, 
      mouseStart.y, 
      e.clientX, 
      e.clientY
    );
    
 
    
    setIsKeyboardControl(false);
    
    switch (gesture.action) {
      case 'stop':

        stopAutoMovement();
        break;
      case 'single_step':
        if (gesture.direction) {
          makeSingleMove(gesture.direction);
        }
        break;
      case 'continuous':
        if (gesture.direction) {
          startAutoMovement(gesture.direction, 'mouse');
        }
        break;
      default:
   
        stopAutoMovement();
    }
    
    setMouseStart(null);
  };

  // Keyboard handlers
  const onKeyDown = useCallback((e: KeyboardEvent) => {
    const currentGameState = gameStateRef.current;
    const currentIsAutoMoving = isAutoMovingRef.current;
    const currentAutoDirection = autoDirectionRef.current;
    
    if (!currentGameState.gameRunning) return;
    
    const key = e.key.toLowerCase();
    let direction: 'up' | 'down' | 'left' | 'right' | null = null;
    
    if (['arrowup', 'w'].includes(key)) {
      e.preventDefault();
      direction = 'up';
    } else if (['arrowdown', 's'].includes(key)) {
      e.preventDefault();
      direction = 'down';
    } else if (['arrowleft', 'a'].includes(key)) {
      e.preventDefault();
      direction = 'left';
    } else if (['arrowright', 'd'].includes(key)) {
      e.preventDefault();
      direction = 'right';
    }

    if (direction) {

      setKeysPressed(prev => new Set(prev).add(key));
      setIsKeyboardControl(true);
      
      if (!currentIsAutoMoving || currentAutoDirection !== direction) {
        startAutoMovement(direction, 'keyboard');
      }
    }
  }, [startAutoMovement]);

  const onKeyUp = useCallback((e: KeyboardEvent) => {
    const currentKeysPressed = keysPressedRef.current;
    const key = e.key.toLowerCase();
    
    setKeysPressed(prev => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
      e.preventDefault();
      
      const directionKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
      const stillPressed = directionKeys.some(k => currentKeysPressed.has(k) && k !== key);
      
      if (!stillPressed) {
 
        stopAutoMovement();
      }
    }
  }, [stopAutoMovement]);

  // Cleanup effects
  useEffect(() => {
    if (!gameState.gameRunning) {
      stopAutoMovement();
      setKeysPressed(new Set());
    }
  }, [gameState.gameRunning, stopAutoMovement]);

  useEffect(() => {
    return () => {
      stopAutoMovement();
    };
  }, [stopAutoMovement]);

  // Event listeners
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, [onKeyDown, onKeyUp]);

  useEffect(() => {
    const gameArea = document.querySelector('.game-area');
    if (!gameArea) return;

    const touchStartHandler = (e: Event) => onTouchStart(e as TouchEvent);
    const touchEndHandler = (e: Event) => onTouchEnd(e as TouchEvent);
    const mouseDownHandler = (e: Event) => onMouseDown(e as MouseEvent);
    const mouseUpHandler = (e: Event) => onMouseUp(e as MouseEvent);

    gameArea.addEventListener('touchstart', touchStartHandler, { passive: false });
    gameArea.addEventListener('touchend', touchEndHandler, { passive: false });
    gameArea.addEventListener('touchcancel', touchEndHandler, { passive: false });
    gameArea.addEventListener('mousedown', mouseDownHandler, { passive: false });
    gameArea.addEventListener('mouseup', mouseUpHandler, { passive: false });
    gameArea.addEventListener('contextmenu', (e) => e.preventDefault());

    return () => {
      gameArea.removeEventListener('touchstart', touchStartHandler);
      gameArea.removeEventListener('touchend', touchEndHandler);
      gameArea.removeEventListener('touchcancel', touchEndHandler);
      gameArea.removeEventListener('mousedown', mouseDownHandler);
      gameArea.removeEventListener('mouseup', mouseUpHandler);
      gameArea.removeEventListener('contextmenu', (e) => e.preventDefault());
    };
  }, [gameState.gameRunning, touchStart, mouseStart]);

  return (
    <div className="controls">
      <div className="desktop-only control-stats">
        <div className="control-stat">
          <span className="control-stat-label">⏱️</span>
          <span className="control-stat-value">
            {formatTime(gameState.timeLeft)}
          </span>
        </div>
        <div className="control-stat">
          <span className="control-stat-label">🗺️</span>
          <span className="control-stat-value">
            {gameState.currentLevel}
          </span>
        </div>
        <div className="control-stat">
          <span className="control-stat-label">💎</span>
          <span className="control-stat-value">
            {gameState.inventory.gems}/{gameState.gemsRequired}
          </span>
        </div>
        <div className="control-stat">
          <span className="control-stat-label">🏆</span>
          <span className="control-stat-value">
            {gameState.totalScore}
          </span>
        </div>
      </div>
      
     
      {/* <button
        className="btn stats-btn desktop-only"
        onClick={() => setShowStatsModal(true)}
      >
        📊 Stats
      </button> */}
    </div>
  );
};