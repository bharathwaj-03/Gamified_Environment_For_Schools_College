import React from "react";

interface InstructionsModalProps {
  isVisible: boolean;
  onStartGame: () => void;
  isDataLoading?: boolean;
  questionsCount?: number;
}

const InstructionsModal: React.FC<InstructionsModalProps> = ({
  isVisible,
  onStartGame,
  isDataLoading = false,
  questionsCount = 0,
}) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999]">
      <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900 p-8 rounded-2xl max-w-2xl mx-4 border border-blue-500/30 shadow-2xl text-white">
        <h1 className="text-4xl font-bold text-center mb-6 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
          🏃‍♂️ City Run Game
        </h1>

   
        <div className="bg-black/30 p-4 rounded-xl border border-cyan-500/20 mb-6">
          <h3 className="text-xl font-bold text-cyan-400 mb-3">How to Play:</h3>
          <ul className="space-y-2 text-sm leading-relaxed">
            <li>• Use <strong>← → arrow keys</strong> or <strong>A/D keys</strong> to switch lanes</li>
            <li>• Run forward automatically and answer questions by moving through the correct answer</li>
            <li>• You have <strong>3 hearts ❤️</strong> - lose one for each wrong answer</li>
            <li>• Gain <strong>100 points</strong> for correct answers, lose <strong>100 points</strong> for wrong ones</li>
            <li>• Complete all questions to win!</li>
          </ul>
        </div>
        
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
            <div className="bg-black/30 p-4 rounded-xl border border-blue-500/20">
              <h3 className="text-lg font-bold text-blue-400 mb-3 flex items-center">
                <span className="mr-2">💻</span>Desktop/Laptop Users:
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center">
                  <span className="bg-gray-700 px-2 py-1 rounded text-xs mr-2">← →</span>
                  Move player left/right
                </li>
             
              </ul>
            </div>

            <div className="bg-black/30 p-4 rounded-xl border border-green-500/20">
              <h3 className="text-lg font-bold text-green-400 mb-3 flex items-center">
                <span className="mr-2">📱</span>Mobile/Tablet Users:
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center">
                  <span className="bg-blue-600 px-2 py-1 rounded text-xs mr-2">← →</span>
                  Swipe left and right 
                </li>
             
              </ul>
            </div>
          </div>

        <div
          className={`p-4 rounded-xl mb-6 border ${
            isDataLoading
              ? "bg-yellow-900/30 border-yellow-500/30"
              : "bg-green-900/30 border-green-500/30"
          }`}
        >
          {isDataLoading ? (
            <div className="text-center">
              <div className="text-lg mb-2">⏳ Loading Questions...</div>
              <div className="text-sm text-gray-300">
                Please wait while we prepare your quiz
              </div>
              <div className="flex justify-center gap-2 mt-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-lg mb-2">✅ Ready to Play!</div>
              <div className="text-sm text-gray-300">
                {questionsCount} questions loaded and ready
              </div>
            </div>
          )}
        </div>

       
        <div className="text-center">
          <button
            onClick={onStartGame}
            disabled={isDataLoading}
            className={`${
              isDataLoading
                ? "bg-gray-600 cursor-not-allowed opacity-60"
                : "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
            } text-white font-bold py-4 px-8 rounded-xl text-xl shadow-lg transform transition-all duration-200 hover:scale-105 active:scale-95 border-2 border-green-400/30`}
          >
            {isDataLoading ? "Loading..." : "🏃 Start Game 🏃"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstructionsModal;
