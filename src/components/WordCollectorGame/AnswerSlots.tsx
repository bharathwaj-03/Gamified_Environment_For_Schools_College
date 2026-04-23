
import React from 'react';

interface AnswerSlotsProps {
  currentAnswer: string;
  currentWord: string;
  isComplete: boolean;
}

export const AnswerSlots: React.FC<AnswerSlotsProps> = ({
  currentAnswer,
  currentWord,
  isComplete
}) => {
  // Check if the complete word matches the answer
  const isCorrectAnswer = currentWord === currentAnswer;
  
  // Simplified and robust dynamic sizing calculation
  const getSlotDimensions = () => {
    const answerLength = currentAnswer.length;
    const containerWidth = 300; // Conservative container width
    const gap = 4; // Gap between slots (4px = gap-1)
    
    // Calculate total gap space needed
    const totalGapSpace = gap * (answerLength - 1);
    
    // Calculate available width for actual slots
    const availableSlotWidth = containerWidth - totalGapSpace;
    
    // Calculate slot size
    let slotSize = Math.floor(availableSlotWidth / answerLength);
    
    // Apply size constraints for readability and aesthetics
    if (answerLength <= 4) {
      // For short words, allow larger slots
      slotSize = Math.min(slotSize, 36);
      slotSize = Math.max(slotSize, 28);
    } else if (answerLength <= 6) {
      // For medium words
      slotSize = Math.min(slotSize, 32);
      slotSize = Math.max(slotSize, 24);
    } else if (answerLength <= 8) {
      // For longer words
      slotSize = Math.min(slotSize, 28);
      slotSize = Math.max(slotSize, 20);
    } else {
      // For very long words
      slotSize = Math.min(slotSize, 24);
      slotSize = Math.max(slotSize, 16);
    }
    
    // Font size should be proportional to slot size
    const fontSize = Math.max(slotSize * 0.5, 8);
    
    return { slotSize, fontSize };
  };

  const { slotSize, fontSize } = getSlotDimensions();

  return (
    <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-xl p-3 rounded-xl shadow-lg border border-white/15 relative overflow-hidden w-full h-full flex flex-col justify-center">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/8 to-purple-600/8"></div>
      <div className="relative z-10 h-full flex flex-col justify-center">
        <h4 className="text-[10px] font-bold text-white/90 mb-1 uppercase tracking-wider text-center">Your Answer</h4>
        <div className="flex justify-center items-center h-full">
          <div 
            className="flex gap-1 justify-center items-center"
            style={{ 
              maxWidth: '100%',
              flexWrap: currentAnswer.length > 10 ? 'wrap' : 'nowrap', // Only wrap for very long words
              maxHeight: '45px',
              overflow: 'hidden'
            }}
          >
            {currentAnswer.split('').map((letter, index) => (
              <div
                key={index}
                className={`
                  rounded-lg flex items-center justify-center font-bold border-2 transition-all duration-300 flex-shrink-0
                  ${
                    index < currentWord.length
                      ? isComplete
                        ? isCorrectAnswer
                          ? 'bg-gradient-to-br from-emerald-400 to-green-500 text-white border-emerald-300 shadow-lg shadow-emerald-400/20'
                          : 'bg-gradient-to-br from-red-400 to-red-600 text-white border-red-300 shadow-lg shadow-red-400/20'
                        : 'bg-gradient-to-br from-blue-400 to-blue-600 text-white border-blue-300 shadow-lg shadow-blue-400/20'
                      : 'bg-gradient-to-br from-slate-700 to-slate-800 text-slate-400 border-slate-600'
                  }
                `}
                style={{
                  width: `${slotSize}px`,
                  height: `${slotSize}px`,
                  fontSize: `${fontSize}px`,
                  minWidth: `${slotSize}px`,
                  minHeight: `${slotSize}px`,
                }}
              >
                {index < currentWord.length ? currentWord[index] : ''}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};