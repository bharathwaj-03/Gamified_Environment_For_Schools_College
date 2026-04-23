
// hooks/useGameLogic.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { Question, CircleLetter, PathPoint, GameState } from '../types/gametypes';
import { shuffleArray } from '../utils/gameutils';

export const useGameLogic = (gameAreaSize: number, scale: number, questions: Question[]) => {
  const [gameState, setGameState] = useState<GameState>(GameState.INSTRUCTIONS);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);
  const [circleLetters, setCircleLetters] = useState<CircleLetter[]>([]);
  const [path, setPath] = useState<PathPoint[]>([]);
  const [currentMousePos, setCurrentMousePos] = useState<{ x: number, y: number } | null>(null);
  const [currentWord, setCurrentWord] = useState<string>('');
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [timeLimit] = useState<number>(30);
  const [gameCompleted, setGameCompleted] = useState<boolean>(false);

  // Add a flag to prevent multiple simultaneous handleTimeUp calls
  const isProcessingTimeUp = useRef<boolean>(false);
  
  // Add ref for managing game over delay when final heart is lost
  const gameOverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const isPointerDown = useRef<boolean>(false);
  const lastSelectedLetter = useRef<number | null>(null);
  const selectedLetters = useRef<Set<number>>(new Set());
  const connectionOrder = useRef<number[]>([]);

  useEffect(() => {
    if (shuffledQuestions.length === 0 && gameState === GameState.PLAYING) {
      setShuffledQuestions(shuffleArray(questions));
    }
  }, [shuffledQuestions.length, gameState, questions]);

  useEffect(() => {
    if (gameState === GameState.PLAYING && shuffledQuestions.length > 0) {
      if (currentQuestionIndex < shuffledQuestions.length) {
        setupQuestion();
      } else {
        // All questions completed successfully
        setGameCompleted(true);
        setGameState(GameState.GAME_OVER);
      }
    }
  }, [currentQuestionIndex, shuffledQuestions, gameAreaSize, gameState]);

  const setupQuestion = () => {
   
    const currentQuestion = shuffledQuestions[currentQuestionIndex];
    if (!currentQuestion) return;

    // Reset all question-related state
    setCurrentWord('');
    setIsComplete(false);
    setIsDrawing(false);
    
    const answer = currentQuestion.answer;
    
    const extraLetters = ['A', 'E', 'I', 'O', 'U', 'N', 'T', 'L', 'R', 'S','Z','W','D'];
    const answerLetters = answer.split('');
    
    const numExtra = Math.min(3 + Math.floor(Math.random() * 3), 10 - answerLetters.length);
    const availableExtra = extraLetters.filter(letter => !answerLetters.includes(letter));
    const selectedExtra = shuffleArray(availableExtra).slice(0, numExtra);
    
    const allLetters = [...answerLetters, ...selectedExtra];
    const shuffledLetters = shuffleArray(allLetters);

    const centerX = gameAreaSize / 2;
    const centerY = gameAreaSize / 2;
    const radius = gameAreaSize * 0.35;
    const angleStep = (2 * Math.PI) / shuffledLetters.length;

    const newCircleLetters: CircleLetter[] = shuffledLetters.map((letter, index) => {
      const angle = index * angleStep - Math.PI / 2;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      
      return {
        letter,
        x,
        y,
        angle,
        index,
        isSelected: false
      };
    });

    setCircleLetters(newCircleLetters);
    resetPath();
    
    // Reset the time up processing flag
    isProcessingTimeUp.current = false;
  };

  const getLetterAt = (x: number, y: number): CircleLetter | null => {
    const letterRadius = Math.max(25, 30 * scale);
    return circleLetters.find(letter => {
      const distance = Math.sqrt(Math.pow(x - letter.x, 2) + Math.pow(y - letter.y, 2));
      return distance <= letterRadius;
    }) || null;
  };

  const getPointerPosition = (e: React.PointerEvent): { x: number, y: number } => {
    if (!gameAreaRef.current) return { x: 0, y: 0 };
    
    const rect = gameAreaRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const removeConnectionsFromDirectLink = (letterIndex: number) => {
    const orderIndex = connectionOrder.current.indexOf(letterIndex);
    if (orderIndex === -1) return;

    const lastIndex = connectionOrder.current.length - 1;
    
    if (orderIndex === lastIndex - 1 || (orderIndex < lastIndex && orderIndex >= lastIndex - 1)) {
      const removedLetters = connectionOrder.current.slice(orderIndex + 1);
      connectionOrder.current = connectionOrder.current.slice(0, orderIndex + 1);

      removedLetters.forEach(idx => {
        selectedLetters.current.delete(idx);
      });

      setPath(prevPath => prevPath.slice(0, orderIndex + 1));

      const newWord = connectionOrder.current.map(idx => {
        const letter = circleLetters[idx];
        return letter ? letter.letter : '';
      }).join('');
      setCurrentWord(newWord);

      setCircleLetters(prev => prev.map((l, idx) => ({
        ...l,
        isSelected: connectionOrder.current.includes(idx)
      })));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const { x, y } = getPointerPosition(e);
    
    const letter = getLetterAt(x, y);
    if (letter) {
      isPointerDown.current = true;
      setIsDrawing(true);
      lastSelectedLetter.current = letter.index;

      if (connectionOrder.current.includes(letter.index)) {
        removeConnectionsFromDirectLink(letter.index);
      } else {
        selectedLetters.current.add(letter.index);
        connectionOrder.current.push(letter.index);
        
        setPath(prevPath => [...prevPath, { x: letter.x, y: letter.y, letterIndex: letter.index }]);
        
        setCurrentWord(prev => prev + letter.letter);
        
        setCircleLetters(prev => prev.map((l, idx) => ({
          ...l,
          isSelected: idx === letter.index ? true : l.isSelected
        })));
      }
      
      setCurrentMousePos({ x, y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    e.preventDefault();
    const { x, y } = getPointerPosition(e);
    
    if (isPointerDown.current) {
      setCurrentMousePos({ x, y });
      
      const letter = getLetterAt(x, y);
      const currentAnswer = shuffledQuestions[currentQuestionIndex]?.answer;
      
      if (letter && currentAnswer) {
        if (connectionOrder.current.length >= currentAnswer.length && !connectionOrder.current.includes(letter.index)) {
          return;
        }

        if (connectionOrder.current.includes(letter.index)) {
          removeConnectionsFromDirectLink(letter.index);
        } else if (!selectedLetters.current.has(letter.index)) {
          selectedLetters.current.add(letter.index);
          connectionOrder.current.push(letter.index);
          lastSelectedLetter.current = letter.index;
          
          setPath(prevPath => [...prevPath, { x: letter.x, y: letter.y, letterIndex: letter.index }]);
          
          setCurrentWord(prev => prev + letter.letter);
          
          setCircleLetters(prev => prev.map((l, idx) => ({
            ...l,
            isSelected: idx === letter.index ? true : l.isSelected
          })));
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    e.preventDefault();
    if (isPointerDown.current) {
      isPointerDown.current = false;
      setIsDrawing(false);
      setIsComplete(true);
      setCurrentMousePos(null);
      lastSelectedLetter.current = null;
      
      const currentAnswer = shuffledQuestions[currentQuestionIndex]?.answer;
      if (currentWord === currentAnswer) {
        setScore(prev => prev + 10);
        
        setCircleLetters(prev => prev.map((l, idx) => ({
          ...l,
          isCorrect: selectedLetters.current.has(idx)
        })));
        
        setTimeout(() => {
          moveToNextQuestion();
        }, 1000);
      } else {
        setTimeout(() => {
          resetPath();
        }, 1000);
      }
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    handlePointerUp(e);
  };

  const moveToNextQuestion = () => {
    setCurrentWord('');
    setCurrentQuestionIndex(prev => prev + 1);
  };

  // FIXED: Updated loseLife function to delay game over when final heart is lost
  const loseLife = () => {
    const newLives = lives - 1;
    setLives(newLives);
    
    if (newLives <= 0) {
      setGameCompleted(false);
      
      // FIXED: Delay game over state transition to allow heart break sound to complete
      // Clear any existing timeout first
      if (gameOverTimeoutRef.current) {
        clearTimeout(gameOverTimeoutRef.current);
      }
      
      // Delay the game over transition by 1.2 seconds to let heart break sound complete
      gameOverTimeoutRef.current = setTimeout(() => {
        setGameState(GameState.GAME_OVER);
      }, 1200); // Sufficient time for heart break sound to complete (typically ~800-1000ms)
      
    } else {
      resetPath();
      
      setTimeout(() => {
        moveToNextQuestion();
      }, 1000);
    }
  };

  const handleTimeUp = useCallback(() => {
   
    // Prevent multiple simultaneous calls
    if (isProcessingTimeUp.current) {
      return;
    }
    
    // Only process if we're actually playing and have a valid question
    if (gameState !== GameState.PLAYING || currentQuestionIndex >= shuffledQuestions.length) {
      return;
    }
    
    isProcessingTimeUp.current = true;
    setTimeout(() => {
      loseLife();
      isProcessingTimeUp.current = false;
    }, 100);
  }, [gameState, currentQuestionIndex, shuffledQuestions.length, lives]);

  const resetPath = () => {
    setPath([]);
    setCurrentMousePos(null);
    setCurrentWord('');
    setIsDrawing(false);
    setIsComplete(false);
    lastSelectedLetter.current = null;
    selectedLetters.current = new Set();
    connectionOrder.current = [];
    setCircleLetters(prev => prev.map(l => ({ ...l, isSelected: false, isCorrect: false })));
  };

  const resetGame = () => {
    setCurrentQuestionIndex(0);
    setScore(0);
    setLives(3);
    setGameCompleted(false);
    setShuffledQuestions(shuffleArray(questions));
    setCurrentWord('');
    isProcessingTimeUp.current = false;
    
    // FIXED: Clear any pending game over timeout when resetting game
    if (gameOverTimeoutRef.current) {
      clearTimeout(gameOverTimeoutRef.current);
      gameOverTimeoutRef.current = null;
    }
    
    resetPath();
  };

  const handleStartGame = () => {
    setGameState(GameState.PLAYING);
    resetGame();
  };

  const handlePlayAgain = () => {
    setGameState(GameState.PLAYING);
    resetGame();
  };

  const handleBackToMenu = () => {
    setGameState(GameState.INSTRUCTIONS);
    resetGame();
  };

  // FIXED: Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (gameOverTimeoutRef.current) {
        clearTimeout(gameOverTimeoutRef.current);
      }
    };
  }, []);

  return {
    gameState,
    setGameState,
    currentQuestionIndex,
    questions: shuffledQuestions,
    circleLetters,
    path,
    currentMousePos,
    currentWord,
    isDrawing,
    score,
    lives,
    isComplete,
    timeLimit,
    gameCompleted,
    gameAreaRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerLeave,
    handleTimeUp,
    handleStartGame,
    handlePlayAgain,
    handleBackToMenu,
    scale
  };
};