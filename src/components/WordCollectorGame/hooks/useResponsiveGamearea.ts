
import { useState, useEffect } from 'react';

// Hook for responsive game area size - optimized for phone container
export const useResponsiveGameArea = () => {
  const [dimensions, setDimensions] = useState({ width: 280, height: 280, scale: 0.8 });

  useEffect(() => {
    const updateDimensions = () => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
           
      let gameAreaSize;
      let scale;
           
      // Since we're now in a phone container, we need to be more conservative with sizes
      // Mobile phones (portrait) - very small container
      if (viewportWidth < 480) {
        gameAreaSize = Math.min(240, viewportWidth * 0.6); // Increased from 0.5 to 0.6
        scale = Math.min(gameAreaSize / 300, 0.9); // Better scale calculation
      }
      // Mobile phones (landscape) and small tablets - small container
      else if (viewportWidth < 640) {
        gameAreaSize = Math.min(260, viewportWidth * 0.45); // Increased sizing
        scale = Math.min(gameAreaSize / 300, 0.95);
      }
      // Tablets - medium container
      else if (viewportWidth < 1024) {
        gameAreaSize = Math.min(280, viewportWidth * 0.4); // Better sizing
        scale = Math.min(gameAreaSize / 300, 1.0);
      }
      // Large tablets and small desktops - larger container
      else if (viewportWidth < 1280) {
        gameAreaSize = Math.min(300, viewportWidth * 0.3);
        scale = Math.min(gameAreaSize / 300, 1.0);
      }
      // Large desktops - max size container
      else {
        gameAreaSize = Math.min(320, viewportHeight * 0.35); // Increased max size
        scale = Math.min(gameAreaSize / 300, 1.0);
      }
           
      setDimensions({
        width: gameAreaSize,
        height: gameAreaSize,
        scale: Math.max(0.6, Math.min(1.0, scale)) // Increased min scale from 0.5 to 0.6
      });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
       
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  return dimensions;
};