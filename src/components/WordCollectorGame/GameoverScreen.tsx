"use client";

import React, { useState, useEffect,useRef } from 'react';
import { useGameSounds } from './hooks/usesound';
import { LeaderboardService } from '@/services/LeaderboardService';
import { useSearchParams } from 'next/navigation';

interface GameOverScreenProps {
  score: number;
  gameCompleted: boolean;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  score,
  gameCompleted,
  onPlayAgain,
  onBackToMenu
}) => {
  const { playButtonClick } = useGameSounds();
  const searchParams = useSearchParams();
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [isSubmittingScore, setIsSubmittingScore] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

    const hasSubmittedRef = useRef(false);

  const submitScoreToLeaderboard = async () => {
    // ✅ Prevent duplicate submission
    if (hasSubmittedRef.current) {
      console.log('Score already submitted, skipping...');
      return;
    }

    try {
      const user = localStorage.getItem('user');
      if (!user) {
        console.log('User not logged in, skipping leaderboard submission');
        setLeaderboardError('Not logged in');
        return;
      }

      // ✅ Mark as submitted BEFORE API call
      hasSubmittedRef.current = true;
      setIsSubmittingScore(true);
      setLeaderboardError(null);

      const gameType = searchParams.get('gameType') || 'word-collector';

      console.log('Submitting Word Collector score to leaderboard:', { 
        score, 
        gameType,
        gameCompleted
      });

      const response = await LeaderboardService.submitScore({
        score: score,
        gameType: gameType,
        gameAttempts: 1,
        totalScore: score,
      
        date: new Date()
      });

      console.log('Leaderboard response:', response);

      if (response.success && response.data) {
        setLeaderboardData(response.data);
        console.log('Leaderboard data set:', response.data);
      } else {
        console.error('Leaderboard submission failed:', response);
        setLeaderboardError('Failed to submit score');
        hasSubmittedRef.current = false; // ✅ Reset on failure
      }
    } catch (err) {
      console.error('Error submitting score:', err);
      setLeaderboardError('Error submitting score');
      hasSubmittedRef.current = false; // ✅ Reset on error
    } finally {
      setIsSubmittingScore(false);
    }
  };

  // ✅ IMPROVED: Only submit once with strict dependency array
  useEffect(() => {
    submitScoreToLeaderboard();
  }, []); // Empty deps = run only once on mount


  const handlePlayAgain = () => {
    playButtonClick();
    onPlayAgain();
  };

  const handleBackToMenu = () => {
    playButtonClick();
    onBackToMenu();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900 overflow-hidden relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-8">
        <div className="absolute top-20 left-10 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob"></div>
        <div className="absolute top-40 right-10 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-1/3 w-96 h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>
      </div>

      {/* Main Container */}
      <div className="min-h-screen flex flex-col items-center justify-center p-2 sm:p-4 relative z-10">
        {/* Game Title */}
        <div className="text-center mb-6">
          <div className="relative inline-block">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-2xl mb-2 relative z-10">
              Word Collector
            </h1>
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 blur-xl opacity-30 -z-10"></div>
          </div>
        </div>

        {/* Game Over Container */}
        <div className="relative">
          <div className="bg-gradient-to-br from-slate-800/95 via-gray-800/95 to-zinc-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 relative overflow-hidden"
               style={{ 
                 width: 'min(450px, 90vw)',
                 minHeight: '600px'
               }}>
            
            {/* Content */}
            <div className="flex flex-col h-full p-6 text-center">
              
              {/* Result Status */}
              <div className="mb-6">
                {gameCompleted ? (
                  <div className="relative">
                    <div className="text-6xl mb-4 animate-bounce">🎉</div>
                    <h2 className="text-2xl font-black bg-gradient-to-r from-emerald-400 to-green-500 bg-clip-text text-transparent mb-2">
                      Congratulations!
                    </h2>
                    <p className="text-emerald-200 font-medium">
                      You completed all challenges!
                    </p>
                  </div>
                ) : (
                  <div className="relative">
                    <h2 className="text-2xl font-black bg-gradient-to-r from-orange-400 to-red-500 bg-clip-text text-transparent mb-2">
                      Game Over
                    </h2>
                    <p className="text-orange-200 font-medium">
                      Better luck next time!
                    </p>
                  </div>
                )}
              </div>

              {/* Score Display */}
              <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-xl rounded-xl p-6 mb-6 border border-white/20 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-500/5 to-gray-500/5"></div>
                <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 rounded-t-xl"></div>
                <div className="relative z-10">
                  <h3 className="text-sm font-semibold text-emerald-200 uppercase tracking-wider mb-3">Final Score</h3>
                  <div className="text-4xl font-black bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                    {score}
                  </div>
                  <p className="text-xs text-white/70 mt-2">Points Earned</p>
                </div>
              </div>

              {/* Leaderboard Section */}
              {isSubmittingScore ? (
                <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-400/30 rounded-xl p-5 mb-6 backdrop-blur-xl">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <div className="w-5 h-5 bg-yellow-400 rounded-full animate-spin"></div>
                    <span className="text-yellow-300 font-semibold">Submitting to leaderboard...</span>
                  </div>
                </div>
              ) : leaderboardError ? (
                <div className="bg-gradient-to-br from-red-500/10 to-rose-500/10 border border-red-400/30 rounded-xl p-4 mb-6 backdrop-blur-xl">
                  <div className="text-red-300 text-sm font-medium">
                    ⚠️ {leaderboardError === 'Not logged in' ? 'Not logged in - Score not saved' : leaderboardError}
                  </div>
                </div>
              ) : leaderboardData ? (
                <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border border-emerald-400/40 rounded-2xl p-6 mb-6 backdrop-blur-xl shadow-xl">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent">
                      🏆 Leaderboard
                    </h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-gradient-to-br from-white/10 to-transparent rounded-xl p-4 backdrop-blur-sm border border-white/20">
                      <div className="text-xs text-emerald-300 uppercase tracking-wider mb-2 font-semibold">Your Rank</div>
                      <div className="text-3xl font-black text-emerald-400 drop-shadow-lg">
                        #{leaderboardData.position}
                      </div>
                    </div>
                    
                    <div className="bg-gradient-to-br from-white/10 to-transparent rounded-xl p-4 backdrop-blur-sm border border-white/20">
                      <div className="text-xs text-emerald-300 uppercase tracking-wider mb-2 font-semibold">Total Points</div>
                      <div className="text-3xl font-black text-emerald-400 drop-shadow-lg">
                        {leaderboardData.totalScore}
                      </div>
                    </div>
                  </div>

                  {leaderboardData.topThree && (
                    <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-gray-900 rounded-xl p-4 font-bold shadow-2xl mb-6 animate-pulse">
                      🏆 TOP 3 PLAYER! 🏆
                    </div>
                  )}
                </div>
              ) : null}

              {/* Action Buttons */}
              <div className="space-y-3 flex-1 flex flex-col justify-end">
                <button
                  onClick={handlePlayAgain}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border border-emerald-400/50 relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
                  <div className="relative z-10 flex items-center justify-center gap-2">
                    <span>🔄 Play Again</span>
                  </div>
                </button>

                <button
                  onClick={handleBackToMenu}
                  className="w-full bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border border-gray-500/50"
                >
                  🚪 Back to Menu
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Motivational Message */}
        <div className="text-center mt-6 max-w-md">
          <p className="text-emerald-200/80 text-sm font-medium">
            {gameCompleted 
              ? "Amazing word skills! Ready for another challenge?"
              : "Every word master started with a single letter. Keep practicing!"
            }
          </p>
        </div>
      </div>

      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};
