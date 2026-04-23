// Updated useResponsiveCell.ts - Fixed calculation with proper bounds and scroll handling
'use client';

import { useEffect, useState, useCallback } from 'react';

export const useResponsiveCell = (mazeSize: number) => {
  const [cellSize, setCellSize] = useState(20);

  const calculateCellSize = useCallback(() => {
    if (typeof window === 'undefined' || !mazeSize) return;
    
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    
    const isMobile = viewport.width <= 768;
    const isSmallMobile = viewport.width <= 480;
    
    // More accurate height calculations based on your CSS
    const headerHeight = isMobile ? 140 : 180; // Header + stats + margins
    const controlsHeight = isMobile ? 100 : 70; // Bottom controls
    const margins = isMobile ? 30 : 40; // Total vertical margins
    
    const availableWidth = viewport.width - (isMobile ? 30 : 60); // Side padding
    const availableHeight = viewport.height - headerHeight - controlsHeight - margins;
    
  
    
    // Account for maze grid padding and borders
    const gridPadding = 20; // Border + internal padding
    const gridGaps = (mazeSize - 1) * 2; // Gaps between cells
    
    const effectiveWidth = availableWidth - gridPadding;
    const effectiveHeight = availableHeight - gridPadding;
    
    // Calculate cell size from available space
    const cellFromWidth = Math.floor((effectiveWidth - gridGaps) / (mazeSize + 1)); // +1 for exit column
    const cellFromHeight = Math.floor((effectiveHeight - gridGaps) / mazeSize);
    
    // Use the constraining dimension
    const calculatedSize = Math.min(cellFromWidth, cellFromHeight);
    
 
    
    // Set device-specific bounds
    let minSize: number, maxSize: number;
    
    if (isSmallMobile) {
      minSize = 8;
      maxSize = mazeSize > 20 ? 12 : 16;
    } else if (isMobile) {
      minSize = 10;
      maxSize = mazeSize > 20 ? 14 : 18;
    } else {
      // Desktop
      minSize = 12;
      maxSize = mazeSize > 25 ? 18 : 25;
    }
    
    // Apply bounds
    const boundedSize = Math.max(minSize, Math.min(maxSize, calculatedSize));
    
 
    
    // Check if scrolling is needed
    const totalMazeWidth = (mazeSize + 1) * boundedSize + gridGaps + gridPadding;
    const totalMazeHeight = mazeSize * boundedSize + gridGaps + gridPadding;
    
    const needsScroll = totalMazeWidth > availableWidth || totalMazeHeight > availableHeight;
    
    // Apply scroll class to maze container
    requestAnimationFrame(() => {
      const mazeContainer = document.querySelector('.maze-container');
      if (mazeContainer) {
        if (needsScroll) {
          mazeContainer.classList.add('needs-scroll');
        } else {
          mazeContainer.classList.remove('needs-scroll');
        }
      }
    });
    
    setCellSize(boundedSize);
  }, [mazeSize]);

  useEffect(() => {
    // Initial calculation
    calculateCellSize();
    
    // Debounced resize handler
    let resizeTimeout: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(calculateCellSize, 150);
    };
    
    // Event listeners
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      // Wait for orientation change to complete
      setTimeout(calculateCellSize, 300);
    });
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', calculateCellSize);
      clearTimeout(resizeTimeout);
    };
  }, [calculateCellSize]);

  return cellSize;
};