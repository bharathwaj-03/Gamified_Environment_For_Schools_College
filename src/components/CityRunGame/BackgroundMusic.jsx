import { useEffect, useRef } from 'react';

function BackgroundMusic({ 
  gameState, 
  musicPath = '/assets/mission_impossible.mp3',
  volume = 0.7,
  fadeInDuration = 1000,
  fadeOutDuration = 1000
}) {
  const audioRef = useRef(null);
  const fadeIntervalRef = useRef(null);

  // Initialize audio
  useEffect(() => {
    const audio = new Audio(musicPath);
    audio.loop = true;
    audio.volume = 0; // Start with 0 volume for fade in
    audio.preload = 'auto';
    audioRef.current = audio;

   
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (fadeIntervalRef.current) {
        clearInterval(fadeIntervalRef.current);
      }
    };
  }, [musicPath]);


  const fadeIn = (audio, targetVolume, duration) => {
    const startVolume = 0;
    const volumeStep = targetVolume / (duration / 50);
    audio.volume = startVolume;
    
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }

    fadeIntervalRef.current = setInterval(() => {
      if (audio.volume < targetVolume) {
        audio.volume = Math.min(audio.volume + volumeStep, targetVolume);
      } else {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
      }
    }, 50);
  };


  const fadeOut = (audio, duration, callback) => {
    const startVolume = audio.volume;
    const volumeStep = startVolume / (duration / 50);
    
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }

    fadeIntervalRef.current = setInterval(() => {
      if (audio.volume > 0) {
        audio.volume = Math.max(audio.volume - volumeStep, 0);
      } else {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        if (callback) callback();
      }
    }, 50);
  };

 
  useEffect(() => {
    if (!audioRef.current) return;

    const audio = audioRef.current;

    if (gameState === 'playing') {
 
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            fadeIn(audio, volume, fadeInDuration);
          })
          .catch(error => {
            console.log('Audio play failed:', error);
          
          });
      }
    } 
    else if (gameState === 'paused') {
    
      audio.pause();
    }
    else if (gameState === 'resume') {
      // Resume music
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log('Audio resume failed:', error);
        });
      }
    }
    else if (gameState === 'gameOver' || gameState === 'ended') {

      fadeOut(audio, fadeOutDuration, () => {
        audio.pause();
        audio.currentTime = 0; // Reset to beginning
      });
    }
    else if (gameState === 'stopped' || gameState === 'menu') {
      // Stop immediately
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0;
    }

  }, [gameState, volume, fadeInDuration, fadeOutDuration]);

  
  useEffect(() => {
    const handleUserInteraction = () => {
      if (audioRef.current && gameState === 'playing' && audioRef.current.paused) {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              fadeIn(audioRef.current, volume, fadeInDuration);
            })
            .catch(error => {
              console.log('Audio play on interaction failed:', error);
            });
        }
      }
    };

 
    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('touchstart', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
  }, [gameState, volume, fadeInDuration]);


  return null;
}
export default BackgroundMusic;