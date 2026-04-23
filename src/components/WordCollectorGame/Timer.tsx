// components/Timer.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useGameSounds } from './hooks/usesound';

interface TimerProps {
  timeLimit?: number;
  onTimeUp: () => void;
  isActive?: boolean;
  questionIndex: number;
  shouldPause?: boolean; // New prop to control pausing only for correct answers
}

export const Timer: React.FC<TimerProps> = ({
  timeLimit = 30,
  onTimeUp,
  isActive = true,
  questionIndex,
  shouldPause = false
}) => {
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  
  // Use refs to store current values without causing effect re-runs
  const onTimeUpRef = useRef(onTimeUp);
  const isActiveRef = useRef(isActive);
  const shouldPauseRef = useRef(shouldPause);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasPlayedWarningRef = useRef(false);
  const currentQuestionIndexRef = useRef(questionIndex);
  const timeLimitRef = useRef(timeLimit);
  const isTimerRunningRef = useRef(false);
  
  const { playTimeWarning, stopTimeWarning } = useGameSounds();
  
  // Store sound function refs to prevent dependencies from changing
  const playTimeWarningRef = useRef(playTimeWarning);
  const stopTimeWarningRef = useRef(stopTimeWarning);
  
  // Update refs silently without causing re-renders or timer restarts
  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  });
  
  useEffect(() => {
    isActiveRef.current = isActive;
  });

  useEffect(() => {
    shouldPauseRef.current = shouldPause;
  });

  useEffect(() => {
    timeLimitRef.current = timeLimit;
  });

  useEffect(() => {
    playTimeWarningRef.current = playTimeWarning;
  });

  useEffect(() => {
    stopTimeWarningRef.current = stopTimeWarning;
  });

  // Only reset timer when question actually changes
  useEffect(() => {
    if (currentQuestionIndexRef.current !== questionIndex) {
      // Stop the timer warning sound when question changes
      stopTimeWarningRef.current();
      
      currentQuestionIndexRef.current = questionIndex;
      setTimeLeft(timeLimitRef.current);
      hasPlayedWarningRef.current = false;
      isTimerRunningRef.current = false;
      
      // Clear existing timer when question changes
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [questionIndex]);

  // Main timer logic - runs independently and only stops for specific conditions
  useEffect(() => {
    // Clear any existing interval first
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Don't start timer if time is already up
    if (timeLeft <= 0) {
        return;
    }

    // Start the countdown - this runs continuously regardless of game state changes
    isTimerRunningRef.current = true;
    intervalRef.current = setInterval(() => {
      setTimeLeft(prevTime => {
        // Check if timer should be paused (only for correct answers or explicit pause)
        if (shouldPauseRef.current) {
          return prevTime; // Pause but don't stop the interval
        }

        // Stop only if explicitly not active (for game state changes like menu/game over)
        if (!isActiveRef.current) {
            return prevTime;
        }

        const newTime = prevTime - 1;
        
        // Play warning sound at 10 seconds (only once per question)
        if (newTime === 10 && !hasPlayedWarningRef.current) {
            hasPlayedWarningRef.current = true;
          try {
            playTimeWarningRef.current();
          } catch (error) {
            // Error playing warning sound
          }
        }
        
        // Time's up - call the callback and stop warning sound
        if (newTime <= 0) {
          stopTimeWarningRef.current();
          isTimerRunningRef.current = false;
          // Use setTimeout to avoid calling during render
          setTimeout(() => {
            onTimeUpRef.current();
          }, 0);
          return 0;
        }
        
        return newTime;
      });
    }, 1000);

    // Cleanup function
    return () => {
       if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        isTimerRunningRef.current = false;
      }
    };
  }, [questionIndex, timeLeft]); // Minimal dependencies - only question changes and initial timeLeft

  // Final cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      isTimerRunningRef.current = false;
      stopTimeWarningRef.current();
    };
  }, []);

  const percentage = (timeLeft / timeLimit) * 100;
  const isLowTime = timeLeft <= 5;
  const isCriticalTime = timeLeft <= 2;

  return (
    <div className="p-2 h-full flex flex-col justify-center relative z-10">
      <div className="text-center mb-1">
        <h4 className={`text-xs font-bold transition-all duration-300 uppercase tracking-wider ${
          isCriticalTime ? 'text-red-400 animate-pulse' : 
          isLowTime ? 'text-amber-400' : 'text-white/90'
        }`}>
          Time
        </h4>
        <div className={`text-sm font-black transition-all duration-300 ${
          isCriticalTime ? 'text-red-400 animate-pulse' : 
          isLowTime ? 'text-amber-400' : 'text-white'
        }`}>
          {timeLeft}s
        </div>
      </div>
      
      <div className="w-full bg-white/20 rounded-full h-1 shadow-inner">
        <div 
          className={`h-1 rounded-full transition-all duration-1000 ease-linear ${
            isCriticalTime ? 'bg-gradient-to-r from-red-500 to-red-600 animate-pulse' : 
            isLowTime ? 'bg-gradient-to-r from-amber-500 to-yellow-500' : 'bg-gradient-to-r from-emerald-500 to-green-600'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};