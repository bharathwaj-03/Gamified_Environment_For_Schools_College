
// hooks/useSound.ts
import { useRef, useCallback, useEffect, useState, useMemo } from 'react';

interface SoundOptions {
  volume?: number;
  loop?: boolean;
  playbackRate?: number;
}

interface SoundControls {
  play: () => void;
  pause: () => void;
  stop: () => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  isLoaded: boolean;
}

// Extended window interface to include webkitAudioContext
interface ExtendedWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export const useSound = (
  src: string,
  options: SoundOptions = {}
): SoundControls => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { volume = 0.5, loop = false, playbackRate = 1 } = options;

  useEffect(() => {
    // Create audio element
    const audio = new Audio();
    
    // Set up event listeners before setting src
    const handleCanPlayThrough = () => {
      setIsLoaded(true);
    };
    
    const handleError = () => {
      setIsLoaded(false);
    };

    const handleLoadStart = () => {
      // Audio loading started
    };

    audio.addEventListener('canplaythrough', handleCanPlayThrough);
    audio.addEventListener('error', handleError);
    audio.addEventListener('loadstart', handleLoadStart);
    
    // Configure audio
    audio.volume = volume;
    audio.loop = loop;
    audio.playbackRate = playbackRate;
    audio.preload = 'auto';
    
    // Set src after event listeners are attached
    audio.src = src;
    
    audioRef.current = audio;

    // Clean up on unmount
    return () => {
      if (audioRef.current) {
        audioRef.current.removeEventListener('canplaythrough', handleCanPlayThrough);
        audioRef.current.removeEventListener('error', handleError);
        audioRef.current.removeEventListener('loadstart', handleLoadStart);
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [src, volume, loop, playbackRate]);

  // Memoize all the control functions to prevent unnecessary re-renders
  const controls = useMemo(() => ({
    play: () => {
      if (audioRef.current && isLoaded) {
        try {
          audioRef.current.currentTime = 0; // Reset to start
          const playPromise = audioRef.current.play();
          
          if (playPromise !== undefined) {
            playPromise.catch(() => {
              // Audio play failed
            });
          }
        } catch (error) {
          // Audio play error
        }
      }
    },
    pause: () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    },
    stop: () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    },
    setVolume: (newVolume: number) => {
      if (audioRef.current) {
        audioRef.current.volume = Math.max(0, Math.min(1, newVolume));
      }
    },
    setPlaybackRate: (rate: number) => {
      if (audioRef.current) {
        audioRef.current.playbackRate = Math.max(0.25, Math.min(4, rate));
      }
    },
    isLoaded
  }), [isLoaded, src]);

  return controls;
};

// Global audio context instance
let globalAudioContext: AudioContext | null = null;

// Initialize audio context on first user interaction
const initAudioContext = () => {
  if (!globalAudioContext) {
    try {
      const extendedWindow = window as ExtendedWindow;
      globalAudioContext = new (window.AudioContext || extendedWindow.webkitAudioContext || AudioContext)();
    } catch (error) {
      // Web Audio API not supported
    }
  }
  
  // Resume if suspended
  if (globalAudioContext && globalAudioContext.state === 'suspended') {
    globalAudioContext.resume().then(() => {
      // Audio context resumed
    });
  }
  
  return globalAudioContext;
};

// Custom hook for game-specific sounds with stable function references
export const useGameSounds = () => {
  // Initialize all sound hooks with error handling for missing files
  const buttonClick = useSound('/sounds/button-click.mp3', { volume: 0.6 });
  const correctAnswer = useSound('/sounds/correct-answer.mp3', { volume: 0.4 });
  const incorrectAnswer = useSound('/sounds/incorrect-answer.mp3', { volume: 0.4 });
  const heartLoss = useSound('/sounds/heart-loss.mp3', { volume: 0.5 });
  const gameOver = useSound('/sounds/game-over.mp3', { volume: 0.6 });
  const gameWin = useSound('/sounds/game-win.mp3', { volume: 0.6 });
  const letterSelect = useSound('/sounds/letter-select.mp3', { volume: 0.2 });
  const letterConnect = useSound('/sounds/letter-link.mp3', { volume: 0.15 });
  const timeWarning = useSound('/sounds/timer1.mp3', { volume: 0.4 });

  // Enhanced fallback beep sounds using Web Audio API
  const playBeep = useCallback((frequency: number = 800, duration: number = 100, volume: number = 0.1) => {
    const audioContext = initAudioContext();
    if (!audioContext) {
      return;
    }

    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (error) {
      // Web Audio API error
    }
  }, []);

  // Memoize all game sound functions to prevent unnecessary re-renders
  const gameSounds = useMemo(() => ({
    playButtonClick: () => {
      initAudioContext();
      
      if (buttonClick.isLoaded) {
        buttonClick.play();
      }
      
      playBeep(600, 150, 0.15);
    },

    playLetterSelect: () => {
      initAudioContext();
      if (letterSelect.isLoaded) {
        letterSelect.play();
      } else {
        playBeep(800, 80, 0.1);
      }
    },

    playLetterConnect: () => {
      initAudioContext();
      if (letterConnect.isLoaded) {
        letterConnect.play();
      } else {
        playBeep(1000, 60, 0.08);
      }
    },

    playCorrectAnswer: () => {
      initAudioContext();
      if (correctAnswer.isLoaded) {
        correctAnswer.play();
      } else {
        playBeep(600, 100, 0.1);
        setTimeout(() => playBeep(800, 100, 0.1), 100);
        setTimeout(() => playBeep(1000, 150, 0.1), 200);
      }
    },

    playIncorrectAnswer: () => {
      initAudioContext();
      if (incorrectAnswer.isLoaded) {
        incorrectAnswer.play();
      } else {
        playBeep(300, 300, 0.12);
      }
    },

    playHeartLoss: () => {
      initAudioContext();
      if (heartLoss.isLoaded) {
        heartLoss.play();
      } else {
        playBeep(800, 100, 0.1);
        setTimeout(() => playBeep(600, 100, 0.1), 100);
        setTimeout(() => playBeep(400, 200, 0.1), 200);
      }
    },

    playGameOver: () => {
      initAudioContext();
      if (gameOver.isLoaded) {
        gameOver.play();
      } else {
        playBeep(500, 200, 0.1);
        setTimeout(() => playBeep(400, 200, 0.1), 200);
        setTimeout(() => playBeep(300, 300, 0.1), 400);
      }
    },

    playGameWin: () => {
      initAudioContext();
      if (gameWin.isLoaded) {
        gameWin.play();
      } else {
        playBeep(600, 150, 0.1);
        setTimeout(() => playBeep(800, 150, 0.1), 150);
        setTimeout(() => playBeep(1000, 150, 0.1), 300);
        setTimeout(() => playBeep(1200, 200, 0.1), 450);
      }
    },

    playTimeWarning: () => {
      initAudioContext();
      if (timeWarning.isLoaded) {
        timeWarning.play();
      } else {
        playBeep(1000, 100, 0.1);
        setTimeout(() => playBeep(1000, 100, 0.1), 150);
      }
    },

    // NEW: Function to stop timer warning sound
    stopTimeWarning: () => {
      if (timeWarning.isLoaded) {
        timeWarning.stop(); // This will pause and reset to beginning
      }
    }
  }), [
    buttonClick, correctAnswer, incorrectAnswer, heartLoss, 
    gameOver, gameWin, letterSelect, letterConnect, timeWarning, playBeep
  ]);

  // Initialize audio context on first render
  useEffect(() => {
    const handleFirstInteraction = () => {
      initAudioContext();
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };

    document.addEventListener('click', handleFirstInteraction);
    document.addEventListener('touchstart', handleFirstInteraction);

    return () => {
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, []);

  return gameSounds;
};