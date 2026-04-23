import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LeaderboardService } from '@/services/LeaderboardService';

interface GameEndModalProps {
  score: number;
  gameType: string;
  totalScore?: number;
  ecoPoints?: number;
  gameAttempts?: number;
  onPlayAgain: () => void;
}

export default function GameEndModal({
  score,
  gameType,
  totalScore,
  ecoPoints,
  gameAttempts,
  onPlayAgain
}: GameEndModalProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<any>(null);

  // Submit score when modal appears
  useEffect(() => {
    submitScore();
  }, []);

  const submitScore = async () => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await LeaderboardService.submitScore({
        score: score,
        gameType: gameType,
        gameAttempts: gameAttempts || 1,
        totalScore: totalScore || score,
        ecoPoints: ecoPoints || Math.floor(score / 10), // Example calculation
        date: new Date(),
      });

      if (response.success) {
        setLeaderboardData(response.data);
        console.log('Score submitted successfully:', response.data);
      }
    } catch (error: any) {
      console.error('Failed to submit score:', error);
      setSubmitError(error.message || 'Failed to submit score');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExitGame = () => {
    router.push('/student/arcade');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <h2 className="text-3xl font-bold text-center mb-4 text-emerald-600 dark:text-emerald-400">
          🎉 Game Complete!
        </h2>

        {/* Score Display */}
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-6 mb-6">
          <div className="text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              Your Score
            </p>
            <p className="text-5xl font-bold text-emerald-600 dark:text-emerald-400">
              {score}
            </p>
          </div>

          {/* Leaderboard Data (if available) */}
          {leaderboardData && (
            <div className="mt-4 pt-4 border-t border-emerald-200 dark:border-emerald-700">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Position
                  </p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    #{leaderboardData.position}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Eco Points
                  </p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {ecoPoints || 0}
                  </p>
                </div>
              </div>

              {leaderboardData.topThree && (
                <div className="mt-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3 border border-yellow-200 dark:border-yellow-800">
                  <p className="text-center text-sm font-semibold text-yellow-700 dark:text-yellow-400">
                    🏆 You're in the Top 3!
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Submission Status */}
        {isSubmitting && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
            <p className="text-sm text-blue-600 dark:text-blue-400">
              Submitting score to leaderboard...
            </p>
          </div>
        )}

        {submitError && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-center">
            <p className="text-sm text-red-600 dark:text-red-400">
              {submitError}
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onPlayAgain}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105"
          >
            Play Again
          </button>
          <button
            onClick={handleExitGame}
            className="flex-1 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg font-semibold transition-all transform hover:scale-105"
          >
            Exit Game
          </button>
        </div>
      </div>
    </div>
  );
}