'use client';

import { useCallback, useRef, useEffect, useState } from 'react';

export const useGameAudio = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  
  // Create all game sounds using Web Audio API
  const createMovementSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Quick step sound
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1 * volume, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.05);
    } catch (error) {
      console.error('Movement sound failed:', error);
    }
  }, [volume]);

  const createGemSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create multiple tones for rich gem sound
      [600, 800, 1000].forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(freq * 1.5, audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.2 * volume, audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime + index * 0.02);
        oscillator.stop(audioContext.currentTime + 0.3 + index * 0.02);
      });
    } catch (error) {
      console.error('Gem sound failed:', error);
    }
  }, [volume]);

  const createCorrectAnswerSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Success chord progression
      const frequencies = [523, 659, 784]; // C, E, G major chord
      frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3 * volume, audioContext.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.8);
        
        oscillator.start(audioContext.currentTime + index * 0.1);
        oscillator.stop(audioContext.currentTime + 0.8 + index * 0.1);
      });
    } catch (error) {
      console.error('Correct answer sound failed:', error);
    }
  }, [volume]);

  const createWrongAnswerSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Descending error sound
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.5);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3 * volume, audioContext.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error('Wrong answer sound failed:', error);
    }
  }, [volume]);

  const createLevelCompleteSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Victory fanfare
      const melody = [523, 659, 784, 1047]; // C, E, G, C octave
      melody.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.4 * volume, audioContext.currentTime + index * 0.2 + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.2 + 0.4);
        
        oscillator.start(audioContext.currentTime + index * 0.2);
        oscillator.stop(audioContext.currentTime + index * 0.2 + 0.4);
      });
    } catch (error) {
      console.error('Level complete sound failed:', error);
    }
  }, [volume]);

  const createGameOverSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Sad descending sequence
      const frequencies = [392, 349, 294, 262]; // G, F, D, C
      frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3 * volume, audioContext.currentTime + index * 0.3 + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.3 + 0.6);
        
        oscillator.start(audioContext.currentTime + index * 0.3);
        oscillator.stop(audioContext.currentTime + index * 0.3 + 0.6);
      });
    } catch (error) {
      console.error('Game over sound failed:', error);
    }
  }, [volume]);

  const createKeyHoverSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1 * volume, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (error) {
      console.error('Key hover sound failed:', error);
    }
  }, [volume]);

  const createKeySelectSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.2 * volume, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.2);
    } catch (error) {
      console.error('Key select sound failed:', error);
    }
  }, [volume]);

  const createWallHitSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.2 * volume, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (error) {
      console.error('Wall hit sound failed:', error);
    }
  }, [volume]);

  // Background ambient sound
  const backgroundAudioRef = useRef<AudioContext | null>(null);
  const backgroundOscillatorRef = useRef<OscillatorNode | null>(null);

  const startBackgroundAmbient = useCallback(() => {
    if (!isEnabled) return;
    
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Soft ambient drone
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(55, audioContext.currentTime); // Low A
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.05 * volume, audioContext.currentTime + 2);
      
      oscillator.start(audioContext.currentTime);
      
      backgroundAudioRef.current = audioContext;
      backgroundOscillatorRef.current = oscillator;
    } catch (error) {
      console.error('Background ambient failed:', error);
    }
  }, [isEnabled, volume]);

  const stopBackgroundAmbient = useCallback(() => {
    if (backgroundOscillatorRef.current && backgroundAudioRef.current) {
      backgroundOscillatorRef.current.stop();
      backgroundAudioRef.current.close();
      backgroundOscillatorRef.current = null;
      backgroundAudioRef.current = null;
    }
  }, []);

  // Main API functions
  const playSound = useCallback((soundType: 
    'move' | 'gem' | 'correct' | 'wrong' | 'complete' | 'gameOver' | 
    'keyHover' | 'keySelect' | 'wallHit'
  ) => {
    if (!isEnabled) return;
    
    switch (soundType) {
      case 'move': createMovementSound(); break;
      case 'gem': createGemSound(); break;
      case 'correct': createCorrectAnswerSound(); break;
      case 'wrong': createWrongAnswerSound(); break;
      case 'complete': createLevelCompleteSound(); break;
      case 'gameOver': createGameOverSound(); break;
      case 'keyHover': createKeyHoverSound(); break;
      case 'keySelect': createKeySelectSound(); break;
      case 'wallHit': createWallHitSound(); break;
    }
  }, [
    isEnabled, 
    createMovementSound, 
    createGemSound, 
    createCorrectAnswerSound,
    createWrongAnswerSound,
    createLevelCompleteSound,
    createGameOverSound,
    createKeyHoverSound,
    createKeySelectSound,
    createWallHitSound
  ]);

  const toggleSound = useCallback(() => {
    setIsEnabled(!isEnabled);
    if (isEnabled) {
      stopBackgroundAmbient();
    } else {
      startBackgroundAmbient();
    }
  }, [isEnabled, stopBackgroundAmbient, startBackgroundAmbient]);

  return {
    playSound,
    startBackgroundAmbient,
    stopBackgroundAmbient,
    toggleSound,
    isEnabled,
    volume,
    setVolume,
  };
};