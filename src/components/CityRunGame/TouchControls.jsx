import { useEffect, useRef, useCallback } from 'react';


const TouchControls = ({ 
  setCurrentLane, 
  gameState, 
  isLoading,
  sensitivity = 50, 
  preventScroll = true 
}) => {
  const touchStartRef = useRef(null);
  const touchEndRef = useRef(null);
  const lastMoveTime = useRef(0);
  const containerRef = useRef(null);
  
  const MOVE_COOLDOWN = 300; 
  const MIN_SWIPE_DISTANCE = sensitivity;

  // Handle touch start
  const handleTouchStart = useCallback((e) => {
    
    if (isLoading || gameState !== 'playing') return;
    
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now()
    };
    
    touchEndRef.current = null;

    if (preventScroll) {
      e.preventDefault();
    }
  }, [gameState, isLoading, preventScroll]);

  const handleTouchMove = useCallback((e) => {
    if (isLoading || gameState !== 'playing') return;
    if (!touchStartRef.current) return;
    
    touchEndRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now()
    };

    if (preventScroll) {
      e.preventDefault();
    }
  }, [gameState, isLoading, preventScroll]);

  // Handle touch end and process swipe
  const handleTouchEnd = useCallback((e) => {
    if (isLoading || gameState !== 'playing') return;
    if (!touchStartRef.current || !touchEndRef.current) return;
    
    const deltaX = touchEndRef.current.x - touchStartRef.current.x;
    const deltaY = touchEndRef.current.y - touchStartRef.current.y;
    const deltaTime = touchEndRef.current.time - touchStartRef.current.time;
    
 
    const now = Date.now();
    if (now - lastMoveTime.current < MOVE_COOLDOWN) return;
    
    // Calculate swipe distance and direction
    const horizontalDistance = Math.abs(deltaX);
    const verticalDistance = Math.abs(deltaY);

    if (horizontalDistance < MIN_SWIPE_DISTANCE) return;
    if (verticalDistance > horizontalDistance * 0.5) return; // Allow some vertical drift
    
    // Determine swipe direction and update lane
    if (deltaX > 0) {
      // Right swipe
      setCurrentLane(prev => Math.min(2, prev + 1));
      lastMoveTime.current = now;
    } else {
      // Left swipe
      setCurrentLane(prev => Math.max(0, prev - 1));
      lastMoveTime.current = now;
    }
    

    touchStartRef.current = null;
    touchEndRef.current = null;
    
    if (preventScroll) {
      e.preventDefault();
    }
  }, [setCurrentLane, gameState, isLoading, preventScroll]);

  // Set up touch event listeners
  useEffect(() => {
    const container = containerRef.current || document.body;
    
 
    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: false });
    
 
    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);


  const TouchIndicator = () => {
    if (isLoading || gameState !== 'playing') return null;
    

  };

  return (
    <>
  
      <div
        ref={containerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 10, 
          pointerEvents: gameState === 'playing' && !isLoading ? 'auto' : 'none',
          touchAction: preventScroll && gameState === 'playing' ? 'none' : 'auto'
        }}
      />
      
   
      <TouchIndicator />
    </>
  );
};

export default TouchControls;