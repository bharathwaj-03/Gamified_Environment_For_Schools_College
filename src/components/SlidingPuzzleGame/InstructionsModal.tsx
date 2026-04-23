'use client';

import React from 'react';

interface InstructionsModalProps {
  isVisible: boolean;
  onStartGame: () => void;
}

const InstructionsModal: React.FC<InstructionsModalProps> = ({ isVisible, onStartGame }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999] p-4">
      <div 
        className="bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 p-6 md:p-8 rounded-2xl w-full max-w-2xl border border-blue-500/30 shadow-2xl"
        style={{ maxHeight: '90vh', overflowY: 'auto' }}
      >
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-6 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
          🧩 How to Play 🧩
        </h2>
        
        <div className="space-y-4 text-white">
          <div className="bg-black/30 p-4 rounded-xl border border-cyan-500/20">
            <h3 className="text-xl font-bold text-cyan-400 mb-3 flex items-center">
              <span className="mr-2">🎯</span> Your Goal:
            </h3>
            <p className="text-sm md:text-base leading-relaxed">
              Arrange the  learning steps in the correct numerical order (1-8), leaving the empty space in the bottom-right corner.
            </p>
          </div>

          <div className="bg-black/30 p-4 rounded-xl border border-purple-500/20">
            <h3 className="text-xl font-bold text-purple-400 mb-3 flex items-center">
              <span className="mr-2">📜</span> Game Rules:
            </h3>
            <ul className="space-y-2 text-sm md:text-base leading-relaxed list-inside">
              <li>• Click a card adjacent to the empty space to move it.</li>
            
              <li>• Cards that are already in their correct final position will have a <span className="text-green-400 font-semibold">green glow</span>.</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={onStartGame}
            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 px-8 text-lg md:text-xl rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 active:scale-95 border-2 border-green-400/30"
          >
            Start Puzzle
          </button>
          
          <div className="mt-4 text-gray-400 text-sm">
            Good luck! 🧠
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstructionsModal;