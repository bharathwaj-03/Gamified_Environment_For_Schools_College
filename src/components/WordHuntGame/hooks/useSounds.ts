

// hooks/useSounds.ts
import { useRef, useCallback } from 'react';

export interface SoundEffects {
  buttonClick: () => void;
  cellSelect: () => void;
  submitAnswer: () => void;
  correctAnswer: () => void;
  incorrectAnswer: () => void;
  clearSelection: () => void;
  loseLife: () => void;
  gameOver: () => void;
  gameWin: () => void;
  timerTick: () => void;
  stopTimerTick: () => void; // NEW: Stop timer tick sound
  stopGameOver: () => void;  // NEW: Stop game over sound
}

export function useSounds(): SoundEffects {
  // Audio refs for each sound effect
  const buttonClickAudio = useRef<HTMLAudioElement | null>(null);
  const cellSelectAudio = useRef<HTMLAudioElement | null>(null);
  const submitAnswerAudio = useRef<HTMLAudioElement | null>(null);
  const correctAnswerAudio = useRef<HTMLAudioElement | null>(null);
  const incorrectAnswerAudio = useRef<HTMLAudioElement | null>(null);
  const clearSelectionAudio = useRef<HTMLAudioElement | null>(null);
  const loseLifeAudio = useRef<HTMLAudioElement | null>(null);
  const gameOverAudio = useRef<HTMLAudioElement | null>(null);
  const gameWinAudio = useRef<HTMLAudioElement | null>(null);
  const timerTickAudio = useRef<HTMLAudioElement | null>(null);

  // Initialize audio objects
  const initializeAudio = useCallback(() => {
    if (!buttonClickAudio.current) {
      buttonClickAudio.current = new Audio('/sounds/button-click.mp3');
      buttonClickAudio.current.volume = 0.5;
    }
    if (!cellSelectAudio.current) {
      cellSelectAudio.current = new Audio('/sounds/cell-select.wav');
      cellSelectAudio.current.volume = 0.3;
    }
    if (!submitAnswerAudio.current) {
      submitAnswerAudio.current = new Audio('/sounds/submit-Answer.mp3');
      submitAnswerAudio.current.volume = 0.6;
    }
    if (!correctAnswerAudio.current) {
      correctAnswerAudio.current = new Audio('/sounds/correct-Answer.wav');
      correctAnswerAudio.current.volume = 0.7;
    }
    if (!incorrectAnswerAudio.current) {
      incorrectAnswerAudio.current = new Audio('/sounds/lose-heart.mp3');
      incorrectAnswerAudio.current.volume = 0.5;
    }
    if (!clearSelectionAudio.current) {
      clearSelectionAudio.current = new Audio('/sounds/clear.mp3');
      clearSelectionAudio.current.volume = 0.4;
    }
    if (!loseLifeAudio.current) {
      loseLifeAudio.current = new Audio('/sounds/incorrect-answer.wav');
      loseLifeAudio.current.volume = 0.6;
    }
    if (!gameOverAudio.current) {
      gameOverAudio.current = new Audio('/sounds/game-over.mp3');
      gameOverAudio.current.volume = 0.8;
    }
    if (!gameWinAudio.current) {
      gameWinAudio.current = new Audio('/sounds/Game-win.wav');
      gameWinAudio.current.volume = 0.8;
    }
    if (!timerTickAudio.current) {
      timerTickAudio.current = new Audio('/sounds/timer.mp3');
      timerTickAudio.current.volume = 0.2;
      // Make timer audio loop for continuous ticking
      timerTickAudio.current.loop = true;
    }
  }, []);

  // Safe play function that handles errors and prevents conflicts
  const safePlay = useCallback((audio: HTMLAudioElement | null, stopOthers: boolean = false) => {
    if (!audio) return;
    
    try {
      // Stop other sounds if needed to prevent conflicts
      if (stopOthers) {
        // Stop all other audio to prevent conflicts
        [buttonClickAudio, cellSelectAudio, submitAnswerAudio, correctAnswerAudio, 
         incorrectAnswerAudio, clearSelectionAudio, loseLifeAudio, gameOverAudio, 
         gameWinAudio, timerTickAudio].forEach(audioRef => {
          if (audioRef.current && audioRef.current !== audio) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
        });
      }
      
      // Reset the audio to start from beginning
      audio.currentTime = 0;
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.warn('Audio play failed:', error);
        });
      }
    } catch (error) {
      console.warn('Audio play error:', error);
    }
  }, []);

  // Safe stop function for specific audio
  const safeStop = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) return;
    
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (error) {
      console.warn('Audio stop error:', error);
    }
  }, []);

  // Sound effect functions
  const buttonClick = useCallback(() => {
    initializeAudio();
    // Stop other sounds when playing button click to prevent conflicts
    safePlay(buttonClickAudio.current, true);
  }, [initializeAudio, safePlay]);

  const cellSelect = useCallback(() => {
    initializeAudio();
    safePlay(cellSelectAudio.current);
  }, [initializeAudio, safePlay]);

  const submitAnswer = useCallback(() => {
    initializeAudio();
    safePlay(submitAnswerAudio.current);
  }, [initializeAudio, safePlay]);

  const correctAnswer = useCallback(() => {
    initializeAudio();
    safePlay(correctAnswerAudio.current);
  }, [initializeAudio, safePlay]);

  const incorrectAnswer = useCallback(() => {
    initializeAudio();
    safePlay(incorrectAnswerAudio.current);
  }, [initializeAudio, safePlay]);

  const clearSelection = useCallback(() => {
    initializeAudio();
    safePlay(clearSelectionAudio.current);
  }, [initializeAudio, safePlay]);

  const loseLife = useCallback(() => {
    initializeAudio();
    safePlay(loseLifeAudio.current);
  }, [initializeAudio, safePlay]);

  const gameOver = useCallback(() => {
    initializeAudio();
    safePlay(gameOverAudio.current);
  }, [initializeAudio, safePlay]);

  const gameWin = useCallback(() => {
    initializeAudio();
    safePlay(gameWinAudio.current);
  }, [initializeAudio, safePlay]);

  const timerTick = useCallback(() => {
    initializeAudio();
    safePlay(timerTickAudio.current);
  }, [initializeAudio, safePlay]);

  // NEW: Stop functions
  const stopTimerTick = useCallback(() => {
    initializeAudio();
    safeStop(timerTickAudio.current);
  }, [initializeAudio, safeStop]);

  const stopGameOver = useCallback(() => {
    initializeAudio();
    safeStop(gameOverAudio.current);
  }, [initializeAudio, safeStop]);

  return {
    buttonClick,
    cellSelect,
    submitAnswer,
    correctAnswer,
    incorrectAnswer,
    clearSelection,
    loseLife,
    gameOver,
    gameWin,
    timerTick,
    stopTimerTick, // NEW: Export stop timer tick function
    stopGameOver,  // NEW: Export stop game over function
  };
}