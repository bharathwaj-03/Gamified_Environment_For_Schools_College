
import React from 'react';
import { CircleLetter } from './types/gametypes';

interface CircleLetterComponentProps {
  letter: CircleLetter;
  isSelected: boolean;
  isCorrect?: boolean;
  onPointerEnter: (e: React.PointerEvent) => void;
  style: React.CSSProperties;
  scale?: number;
  isComplete?: boolean;
  dynamicSize?: number; // New prop for dynamic sizing
}

export const CircleLetterComponent: React.FC<CircleLetterComponentProps> = ({
  letter,
  isSelected,
  isCorrect,
  onPointerEnter,
  style,
  scale = 1,
  isComplete = false,
  dynamicSize
}) => {
  // Use dynamic size if provided, otherwise fall back to original calculation
  const baseSize = dynamicSize || Math.min(42 * scale, 38);
  
  // Calculate font size based on the container size
  const fontSize = Math.min(baseSize * 0.45, 18); // Font size is 45% of container size, max 18px
  
  // Ensure minimum readability
  const finalFontSize = Math.max(fontSize, 10); // Minimum font size of 10px
  
  // Determine the color based on selection state and completion
  const getLetterStyle = () => {
    if (isSelected) {
      if (isComplete) {
        // Show final result colors only when word is complete
        return isCorrect
          ? 'bg-gradient-to-br from-emerald-100 to-green-350 text-gray-900 ring-4 ring-emerald-300 shadow-emerald-400/40'
          : 'bg-gradient-to-br from-red-100 to-red-500 text-gray-900 ring-4 ring-red-300 shadow-red-400/40';
      } else {
        // Show yellow during selection process
        return 'bg-gradient-to-br from-amber-300 to-yellow-500 text-gray-900 ring-4 ring-yellow-300 scale-110 shadow-yellow-300/40';
      }
    }
    // Default unselected state
    return 'bg-gradient-to-br from-white to-gray-100 text-gray-800 hover:from-blue-50 hover:to-blue-100 hover:scale-110 border-2 border-gray-200 hover:border-blue-300 hover:shadow-blue-200/40';
  };

  return (
    <div
      className={`absolute rounded-full flex items-center justify-center font-black select-none cursor-pointer transition-all duration-300 shadow-lg ${getLetterStyle()}`}
      style={{
        ...style,
        width: `${baseSize}px`,
        height: `${baseSize}px`,
        fontSize: `${finalFontSize}px`,
        zIndex: 30,
        textShadow: isSelected
          ? '0 2px 4px rgba(0,0,0,0.2)'
          : '0 1px 2px rgba(0,0,0,0.1)',
        boxShadow: isSelected
          ? isComplete
            ? isCorrect
              ? `0 8px 25px rgba(52, 211, 153, 0.4), 0 0 20px rgba(52, 211, 153, 0.3)`
              : `0 8px 25px rgba(239, 68, 68, 0.4), 0 0 20px rgba(239, 68, 68, 0.3)`
            : `0 8px 25px rgba(252, 211, 77, 0.4), 0 0 20px rgba(252, 211, 77, 0.3)` // FIXED: Changed from blue to yellow
          : `0 4px 15px rgba(0, 0, 0, 0.1), 0 2px 8px rgba(0, 0, 0, 0.06)`
      }}
      onPointerEnter={onPointerEnter}
    >
      {letter.letter}
      {isSelected && (
        <div className={`absolute inset-0 rounded-full animate-pulse pointer-events-none ${
          isComplete 
            ? isCorrect
              ? 'bg-gradient-to-br from-emerald-200/30 to-green-200/30'
              : 'bg-gradient-to-br from-red-200/30 to-red-200/30'
            : 'bg-gradient-to-br from-yellow-200/30 to-amber-200/30' // FIXED: Changed from blue to yellow
        }`}></div>
      )}
    </div>
  );
};