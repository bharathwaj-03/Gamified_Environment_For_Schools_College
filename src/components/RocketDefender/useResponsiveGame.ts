'use client';

import { useState, useEffect } from 'react';

export interface GameDimensions {
  width: number;
  height: number;
  scale: number;
  containerWidth: number;
  containerHeight: number;
}

export const useResponsiveGame = () => {
  const [dimensions, setDimensions] = useState<GameDimensions>({
    width: 1000,
    height: 700,
    scale: 1,
    containerWidth: 1000,
    containerHeight: 700,
  });

  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  useEffect(() => {
    const calculateDimensions = () => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      
      // Base game dimensions
      const baseWidth = 1000;
      const baseHeight = 700;
      
      // Device detection
      const mobile = windowWidth < 768;
      const tablet = windowWidth >= 768 && windowWidth < 1024;
      
      setIsMobile(mobile);
      setIsTablet(tablet);
      
      let gameWidth = baseWidth;
      let gameHeight = baseHeight;
      let scale = 1;
      
      if (mobile) {
        // Mobile: prioritize fitting width, adjust height accordingly
        const availableWidth = windowWidth - 20; // 10px margin on each side
        const availableHeight = windowHeight - 120; // Space for UI elements
        
        const scaleByWidth = availableWidth / baseWidth;
        const scaleByHeight = availableHeight / baseHeight;
        
        scale = Math.min(scaleByWidth, scaleByHeight, 1);
        gameWidth = baseWidth * scale;
        gameHeight = baseHeight * scale;
      } else if (tablet) {
        // Tablet: similar to mobile but with more space
        const availableWidth = windowWidth - 40;
        const availableHeight = windowHeight - 100;
        
        const scaleByWidth = availableWidth / baseWidth;
        const scaleByHeight = availableHeight / baseHeight;
        
        scale = Math.min(scaleByWidth, scaleByHeight, 1);
        gameWidth = baseWidth * scale;
        gameHeight = baseHeight * scale;
      } else {
        // Desktop: use full size or scale down if needed
        const availableWidth = windowWidth - 60;
        const availableHeight = windowHeight - 100;
        
        if (baseWidth > availableWidth || baseHeight > availableHeight) {
          const scaleByWidth = availableWidth / baseWidth;
          const scaleByHeight = availableHeight / baseHeight;
          scale = Math.min(scaleByWidth, scaleByHeight, 1);
          gameWidth = baseWidth * scale;
          gameHeight = baseHeight * scale;
        }
      }
      
      setDimensions({
        width: Math.floor(gameWidth),
        height: Math.floor(gameHeight),
        scale,
        containerWidth: Math.floor(gameWidth),
        containerHeight: Math.floor(gameHeight),
      });
    };

    calculateDimensions();
    window.addEventListener('resize', calculateDimensions);
    window.addEventListener('orientationchange', () => {
      setTimeout(calculateDimensions, 100);
    });

    return () => {
      window.removeEventListener('resize', calculateDimensions);
      window.removeEventListener('orientationchange', calculateDimensions);
    };
  }, []);

  return {
    dimensions,
    isMobile,
    isTablet,
    isDesktop: !isMobile && !isTablet,
  };
};