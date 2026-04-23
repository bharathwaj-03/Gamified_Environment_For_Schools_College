'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  GameState,
  Position,
  Subject,
  
} from '../types/game';
import { useResponsiveCell } from './useResponsiveCell';

// Define DifficultyLevel interface locally since we can't import from gameData
interface DifficultyLevel {
  level: number;
  name: string;
  timeLimit: number;
  questionsCount: number;
  pointsMultiplier: number;
  mazeSize: number;
}

// Define difficulty settings locally
const difficultySettings: Record<number, DifficultyLevel> = {
  1: { level: 1, name: 'Beginner', timeLimit: 160, questionsCount: 2, pointsMultiplier: 1, mazeSize: 9 },
  2: { level: 2, name: 'Easy', timeLimit: 140, questionsCount: 3, pointsMultiplier: 1.2, mazeSize: 11 },
  3: { level: 3, name: 'Medium', timeLimit: 120, questionsCount: 4, pointsMultiplier: 1.5, mazeSize: 13 },
  4: { level: 4, name: 'Hard', timeLimit: 100, questionsCount: 5, pointsMultiplier: 2, mazeSize: 15 },
  5: { level: 5, name: 'Expert', timeLimit: 80, questionsCount: 6, pointsMultiplier: 3, mazeSize: 17 },
  6: { level: 6, name: 'Beginner', timeLimit: 160, questionsCount: 2, pointsMultiplier: 1, mazeSize: 19 },
  7: { level: 7, name: 'Easy', timeLimit: 140, questionsCount: 3, pointsMultiplier: 1.2, mazeSize: 21 },
  8: { level: 8, name: 'Medium', timeLimit: 120, questionsCount: 4, pointsMultiplier: 1.5, mazeSize: 9 },
  9: { level: 9, name: 'Hard', timeLimit: 100, questionsCount: 5, pointsMultiplier: 2, mazeSize: 9 },
  10: { level: 10, name: 'Expert', timeLimit: 80, questionsCount: 6, pointsMultiplier: 3, mazeSize: 9 }
};

function shuffle<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const useGameState = () => {
  // MOBILE-ONLY FIXED SETTINGS
  const MOBILE_FIXED_SIZE = 20; // Fixed at 20x20 for mobile
  const MOBILE_START_LEVEL = 6; // Mobile starts from 6th level difficulty

  // Check if current device is mobile
  const isMobile = () => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 768; // Mobile/tablet breakpoint
  };

  const [gameState, setGameState] = useState<GameState>({
    currentSubject: null,
    currentLevel: 1,
    mazeSize: 9,
    cellSize: 20,
    maze: [],
    explorerPos: { x: 1, y: 1 },
    gems: [],
    inventory: { gems: 0 },
    visitedCells: new Set(['1,1']),
    gameRunning: false,
    timeLeft: 180,
    totalScore: 0,
    gemsRequired: 3,
  });

  // NEW: Resize pause/resume state
  const [isResizing, setIsResizing] = useState(false);
  const [wasGameRunning, setWasGameRunning] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Get responsive cell size based on current maze size
  const responsiveCellSize = useResponsiveCell(gameState.mazeSize);

  // Update cellSize whenever the responsive size changes
  useEffect(() => {
    setGameState(prevState => ({
      ...prevState,
      cellSize: responsiveCellSize
    }));
  }, [responsiveCellSize]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // NEW: Tab visibility detection for pause/resume (CHANGED FROM RESIZE)
  useEffect(() => {
    const handleVisibilityChange = () => {
      // If tab becomes hidden (minimized, switched away, etc.)
      if (document.hidden) {
        // If game is currently running, pause it
        if (gameState.gameRunning && !isResizing) {

          setWasGameRunning(true);
          setIsResizing(true);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
        }
      } else {
        // Tab becomes visible again
        if (isResizing && wasGameRunning) {
     
          setIsResizing(false);
          setWasGameRunning(false);
          // Resume timer if game was running before hiding
          startTimer();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [gameState.gameRunning, isResizing, wasGameRunning]);

  // FIXED: Mobile-specific maze generation that removes extra blocking walls and closes bottom openings
  const generateMaze = useCallback((size: number): number[][] => {

    
    // Initialize maze array properly
    const maze: number[][] = [];
    for (let i = 0; i < size; i++) {
      maze[i] = new Array(size).fill(1);
    }

    const stack: Position[] = [];
    maze[1][1] = 0;
    stack.push({ x: 1, y: 1 });

    const dirs = [
      { dx: 0, dy: -2 },
      { dx: 2, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: -2, dy: 0 },
    ];

    const isWall = (x: number, y: number) =>
      x > 0 && x < size - 1 && y > 0 && y < size - 1 && maze[y] && maze[y][x] === 1;

    while (stack.length) {
      const cur = stack.at(-1)!;
      const neigh = dirs
        .map(d => ({ x: cur.x + d.dx, y: cur.y + d.dy }))
        .filter(n => isWall(n.x, n.y));

      if (neigh.length) {
        const nxt = neigh[Math.floor(Math.random() * neigh.length)];
        const wallY = cur.y + (nxt.y - cur.y) / 2;
        const wallX = cur.x + (nxt.x - cur.x) / 2;
        
        if (maze[wallY] && maze[wallY][wallX] !== undefined) {
          maze[wallY][wallX] = 0;
        }
        if (maze[nxt.y] && maze[nxt.y][nxt.x] !== undefined) {
          maze[nxt.y][nxt.x] = 0;
        }
        stack.push(nxt);
      } else stack.pop();
    }

    // Add some random openings for larger mazes but NOT on the bottom row
    const openings = Math.floor(size * 0.15);
    for (let i = 0; i < openings; i++) {
      const x = 2 + Math.floor(Math.random() * (size - 4));
      const y = 2 + Math.floor(Math.random() * (size - 6)); // FIXED: Prevent bottom openings by reducing y range
      
      if (maze[y] && maze[y][x] === 1 && maze[y][x - 1] === 0 && maze[y][x + 1] === 0)
        maze[y][x] = 0;
      if (maze[y] && maze[y][x] === 1 && maze[y - 1] && maze[y - 1][x] === 0 && maze[y + 1] && maze[y + 1][x] === 0)
        maze[y][x] = 0;
    }

    // FIXED: Ensure bottom row stays closed (except for designated exit path)
    for (let x = 0; x < size; x++) {
      if (maze[size - 1] && x !== size - 2) { // Keep all bottom walls except the exit connection
        maze[size - 1][x] = 1; // Force bottom wall
      }
    }

    // MOBILE-SPECIFIC FIX: Remove the second-to-last blocking wall column/row
    if (isMobile()) {

      
      // Remove second-to-last column blocking walls (column size-2)
      for (let y = 0; y < size - 1; y++) { // FIXED: Don't affect bottom row
        if (maze[y] && maze[y][size - 2] === 1) {
          // Check if removing this wall won't break maze structure
          const hasPathNearby = (
            (maze[y][size - 3] === 0) || // Left has path
            (y > 0 && maze[y - 1] && maze[y - 1][size - 2] === 0) || // Above has path
            (y < size - 1 && maze[y + 1] && maze[y + 1][size - 2] === 0) // Below has path
          );
          
          if (hasPathNearby) {
            maze[y][size - 2] = 0; // Convert wall to path
         
          }
        }
      }
      
      // Remove second-to-last row blocking walls (row size-2) but NOT the bottom row
      if (maze[size - 2]) {
        for (let x = 0; x < size; x++) {
          if (maze[size - 2][x] === 1) {
            // Check if removing this wall won't break maze structure
            const hasPathNearby = (
              (x > 0 && maze[size - 2][x - 1] === 0) || // Left has path
              (maze[size - 3] && maze[size - 3][x] === 0) || // Above has path
              (x < size - 1 && maze[size - 2][x + 1] === 0) // Right has path
            );
            
            if (hasPathNearby) {
              maze[size - 2][x] = 0; // Convert wall to path
          
            }
          }
        }
      }
    }

    // FIXED: Ensure exit connection for mobile (especially for 20x20 mazes)
    const connectionY = size - 2; // Exit row
    const connectionX = size - 1; // Exit column (outside maze)
    
    // Ensure the rightmost cell in exit row is accessible
    if (maze[connectionY]) {
      maze[connectionY][size - 1] = 0; // Make sure exit position is open
      
      // Create a clear path to the exit from inside the maze
      if (maze[connectionY][size - 2] === 1) {
        maze[connectionY][size - 2] = 0; // Open the cell leading to exit
      }
      
      // Also ensure there's a connection from above or below if needed
      if (maze[connectionY - 1] && maze[connectionY - 1][size - 2] === 0) {
        maze[connectionY][size - 2] = 0;
      } else if (maze[connectionY + 1] && maze[connectionY + 1][size - 2] === 0) {
        maze[connectionY][size - 2] = 0;
      }
      
      // Force at least one connection to the exit path
      let hasConnection = false;
      
      // Check vertical connections
      if (connectionY > 0 && maze[connectionY - 1] && maze[connectionY - 1][size - 2] === 0) {
        hasConnection = true;
      }
      if (connectionY < size - 1 && maze[connectionY + 1] && maze[connectionY + 1][size - 2] === 0) {
        hasConnection = true;
      }
      
      // If no connection exists, force one
      if (!hasConnection) {
        if (connectionY > 0 && maze[connectionY - 1]) {
          maze[connectionY - 1][size - 2] = 0;
        }
      }
    }

    // FINAL FIX: Double-check bottom row is properly sealed except exit
    for (let x = 0; x < size; x++) {
      if (maze[size - 1] && x !== size - 2) { // Keep exit connection open
        maze[size - 1][x] = 1; // Force close any unwanted bottom openings
      }
    }
    
  

    return maze;
  }, []);

  const placeGems = useCallback(
    (maze: number[][], size: number, count: number): Position[] => {
      const paths: Position[] = [];
      for (let y = 1; y < size - 1; y++)
        for (let x = 1; x < size - 1; x++)
          if (maze[y] && maze[y][x] === 0 && !(x === 1 && y === 1))
            paths.push({ x, y });

      const out: Position[] = [];
      const shuffled = shuffle(paths);
      const chunk = Math.floor(shuffled.length / count);

      for (let i = 0; i < count && i < shuffled.length; i++) {
        const startIdx = i * chunk;
        const endIdx = Math.min((i + 1) * chunk, shuffled.length);
        const slice = shuffled.slice(startIdx, endIdx);
        if (slice.length)
          out.push(slice[Math.floor(Math.random() * slice.length)]);
      }
      
      // If we don't have enough gems, fill from remaining paths
      while (out.length < count && out.length < shuffled.length) {
        const remaining = shuffled.filter(p => 
          !out.some(existing => existing.x === p.x && existing.y === p.y)
        );
        if (remaining.length === 0) break;
        out.push(remaining[Math.floor(Math.random() * remaining.length)]);
      }
      
      return out;
    },
    [],
  );

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(
      () =>
        setGameState(p =>
          p.timeLeft <= 1
            ? { ...p, timeLeft: 0, gameRunning: false }
            : { ...p, timeLeft: p.timeLeft - 1 },
        ),
      1_000,
    );
  };

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const pauseGame = () => {
    stopTimer();
    setGameState(p => ({ ...p, gameRunning: false }));
  };

  const buildMaze = useCallback(
    (level: number) => {
      // DEVICE-SPECIFIC DIFFICULTY LOGIC
      let settings: DifficultyLevel;
      let mazeSize: number;
      let effectiveLevel: number; // The actual difficulty level to use

      if (isMobile()) {
        // MOBILE: Start from 6th level difficulty, but display as level 1, 2, 3...
        effectiveLevel = Math.min(level + (MOBILE_START_LEVEL - 1), 10); // Cap at level 10
        settings = difficultySettings[effectiveLevel] || difficultySettings[10];
        mazeSize = MOBILE_FIXED_SIZE; // 20x20 fixed size
  
      } else {
        // DESKTOP: Use original progressive difficulty
        effectiveLevel = Math.min(level, 10);
        settings = difficultySettings[effectiveLevel] || difficultySettings[10];
        mazeSize = settings.mazeSize || 9; // Use mazeSize from settings, fallback to 9
       
      }

      const maze = generateMaze(mazeSize);
      const gems = placeGems(maze, mazeSize, settings.questionsCount);

      setGameState(prevState => ({
        ...prevState,
        currentLevel: level, // Still show the actual level number (1, 2, 3...)
        mazeSize: mazeSize,
        gemsRequired: settings.questionsCount,
        timeLeft: settings.timeLimit,
        maze,
        gems,
        explorerPos: { x: 1, y: 1 },
        inventory: { gems: 0 },
        visitedCells: new Set(['1,1']),
        gameRunning: true,
      }));
      
      startTimer();
    },
    [generateMaze, placeGems],
  );

  const startNewMaze = useCallback(
    () => buildMaze(gameState.currentLevel),
    [buildMaze, gameState.currentLevel],
  );

  // FIXED: Complete movement logic with exit door bug fixes
  const moveExplorer = (dir: 'up' | 'down' | 'left' | 'right') => {
    if (!gameState.gameRunning) return;
    setGameState(prev => {
      let { x, y } = prev.explorerPos;
      if (dir === 'up') y--;
      if (dir === 'down') y++;
      if (dir === 'left') x--;
      if (dir === 'right') x++;
      
      // DYNAMIC EXIT POSITION based on current maze size
      const exitX = prev.mazeSize;
      const exitY = prev.mazeSize - 2;
      
      // FIRST: Check if trying to move to exit door (this takes priority)
      if (x === exitX && y === exitY) {
  
        const visited = new Set(prev.visitedCells);
        visited.add(`${x},${y}`);
        return { ...prev, explorerPos: { x, y }, visitedCells: visited };
      }
      
      // SECOND: Check if movement is within maze bounds and valid
      if (
        x >= 0 &&
        x < prev.mazeSize &&
        y >= 0 &&
        y < prev.mazeSize &&
        prev.maze[y] && 
        prev.maze[y][x] === 0 // 0 = path, 1 = wall
      ) {
 
        const visited = new Set(prev.visitedCells);
        visited.add(`${x},${y}`);
        return { ...prev, explorerPos: { x, y }, visitedCells: visited };
      }
      
      // THIRD: Check if we're at the edge and trying to reach exit
      const currentX = prev.explorerPos.x;
      const currentY = prev.explorerPos.y;
      
      // Allow movement from the rightmost column to exit door
      if (currentX === prev.mazeSize - 1 && currentY === exitY && x === exitX && y === exitY) {

        const visited = new Set(prev.visitedCells);
        visited.add(`${x},${y}`);
        return { ...prev, explorerPos: { x, y }, visitedCells: visited };
      }
  
      return prev;
    });
  };

  const collectGem = (idx: number, correct: boolean) => {
    setGameState(prev => {
      const gems = [...prev.gems];
      gems.splice(idx, 1);

      if (correct) {
        return {
          ...prev,
          gems,
          inventory: { gems: prev.inventory.gems + 1 },
          totalScore: prev.totalScore + 100,
        };
      }
      
      return {
        ...prev,
        gems,
        inventory: { gems: prev.inventory.gems + 1 },
        timeLeft: Math.max(0, prev.timeLeft - 15),
        totalScore: Math.max(0, prev.totalScore - 50),
      };
    });
  };

  const nextLevel = () =>
    setGameState(prev => ({
      ...prev,
      currentLevel: prev.currentLevel + 1,
    }));

  const loadSubject = (s: Subject) => {
    pauseGame();
    setGameState(p => ({ 
      ...p, 
      currentSubject: s, 
      currentLevel: 1, 
      totalScore: 0,
      inventory: { gems: 0 }
    }));
  };

  const resetGame = () => {
    pauseGame();
    setGameState({
      currentSubject: null,
      currentLevel: 1,
      mazeSize: 9, // Will be set correctly by buildMaze based on device
      cellSize: 20,
      maze: [],
      explorerPos: { x: 1, y: 1 },
      gems: [],
      inventory: { gems: 0 },
      visitedCells: new Set(['1,1']),
      gameRunning: false,
      timeLeft: 120,
      totalScore: 0,
      gemsRequired: 3,
    });
  };

  const getCurrentSession = useCallback(() => {
    return {
      timeSpent: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
    };
  }, []);

  return {
    gameState,
    formatTime,
    startNewMaze,
    buildMaze,
    moveExplorer,
    collectGem,
    nextLevel,
    pauseGame,
    loadSubject,
    resetGame,
    getCurrentSession,
    isResizing, // Export resize state for optional visual feedback
  };
};