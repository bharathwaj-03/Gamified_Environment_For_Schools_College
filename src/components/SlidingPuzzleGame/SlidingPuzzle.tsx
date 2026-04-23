"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Shuffle, Trophy, Clock } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { API_ROUTES } from '@/services/apiRoutes';
import InstructionsModal from './InstructionsModal';
import { LeaderboardService } from '@/services/LeaderboardService';

const SlidingPuzzle = () => {
  const SOLVED_STATE = [1, 2, 3, 4, 5, 6, 7, 8, null];
  const GAME_TIME = 5* 60; 

  const [steps, setSteps] = useState<string[]>([]); // fetched steps
  const [board, setBoard] = useState<(number | null)[]>(SOLVED_STATE);
  const [moves, setMoves] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [isGameActive, setIsGameActive] = useState(false);
  const [showTimeUpModal, setShowTimeUpModal] = useState(false);
  const [audioLoaded, setAudioLoaded] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [score, setScore] = useState(0);
const [leaderboardData, setLeaderboardData] = useState<any>(null);
const [isSubmittingScore, setIsSubmittingScore] = useState(false);
const [leaderboardError, setLeaderboardError] = useState<string | null>(null);


  const searchParams = useSearchParams();
  const router = useRouter();
  const topic = searchParams.get('topic') || '';
  const gameType = searchParams.get('gameType') || 'sliding-puzzle';

  // Initialize audio element
  useEffect(() => {
    const initializeAudio = async () => {
      try {
        if (!audioRef.current) {
          audioRef.current = new Audio();
          audioRef.current.preload = 'auto';
          audioRef.current.loop = true;
          audioRef.current.volume = 0.5;
          
          // Add event listeners
          audioRef.current.addEventListener('canplaythrough', () => {
            console.log('Audio loaded successfully');
            setAudioLoaded(true);
          });
          
          audioRef.current.addEventListener('error', (e) => {
            // Silently handle audio loading errors - audio is optional
            setAudioLoaded(false);
          });
          
          audioRef.current.addEventListener('loadstart', () => {
            // Audio loading started - no need to log this
          });
          
          // Try different audio file paths/formats
          const audioSources = [
            '/urgent_alarm.mp3',
            './urgent_alarm.mp3',
            'urgent_alarm.mp3'
          ];
          
          let audioLoaded = false;
          for (const src of audioSources) {
            try {
              audioRef.current.src = src;
              await new Promise((resolve, reject) => {
                const audio = audioRef.current!;
                audio.addEventListener('canplaythrough', resolve, { once: true });
                audio.addEventListener('error', reject, { once: true });
                audio.load();
              });
              console.log(`Audio loaded from: ${src}`);
              audioLoaded = true;
              break;
            } catch (error) {
              // Silently try next source
            }
          }
          
          if (!audioLoaded) {
            // Audio is optional - game works fine without it
            setAudioLoaded(false);
          }
        }
      } catch (error) {
        console.error('Error initializing audio:', error);
      }
    };
    
    initializeAudio();
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeEventListener('canplaythrough', () => {});
        audioRef.current.removeEventListener('error', () => {});
        audioRef.current.removeEventListener('loadstart', () => {});
        audioRef.current.src = '';
      }
    };
  }, []);

  // Play audio when less than 1 minute
  useEffect(() => {
    const playAudio = async () => {
      if (timeLeft <= 30 && timeLeft > 0 && isGameActive && !isWon && audioRef.current && audioLoaded) {
        try {
          // Ensure audio context is resumed (required by some browsers)
          if (audioRef.current.paused) {
            await audioRef.current.play();
            console.log('Audio started playing');
          }
        } catch (error) {
          // Audio playback failed - game continues without sound
          try {
            audioRef.current.load();
            setTimeout(async () => {
              if (audioRef.current) {
                await audioRef.current.play();
              }
            }, 100);
          } catch (retryError) {
            // Final retry failed - continue without audio
          }
        }
      }
    };

    playAudio();

    // Stop audio when time is up, game is won, or more than 30 seconds left
    if ((timeLeft === 0 || isWon || !isGameActive || timeLeft > 30) && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [timeLeft, isGameActive, isWon, audioLoaded]);

  // Play audio when less than 1 minute
  useEffect(() => {
    if (timeLeft <= 30 && timeLeft > 0 && isGameActive && !isWon && audioRef.current) {
      audioRef.current.play().catch(error => {
        console.error('Error playing audio:', error);
      });
    }

    // Stop audio when time is up, game is won, or more than 1 minute left
    if ((timeLeft === 0 || isWon || !isGameActive || timeLeft > 30) && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [timeLeft, isGameActive, isWon]);

  // Timer effect
  useEffect(() => {
    if (!isGameActive || isWon || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsGameActive(false);
          setShowTimeUpModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isGameActive, isWon, timeLeft]);

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Fetch steps from backend ---
  useEffect(() => {
    const fetchSteps = async () => {
      try {
        setLoading(true);
        const response = await axios.get(API_ROUTES.GAME.GET_PUZZLE_QUESTIONS, {
          params: { topic, gameType },
        });

        // backend should return { steps: ["...", "...", ...] }
        const fetchedSteps = response.data?.steps || [];
        setSteps(fetchedSteps);

        // reset board
        setBoard(SOLVED_STATE);
        shuffleBoard();
      } catch (error) {
        console.error("Error fetching puzzle steps:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSteps();
  }, [topic, gameType]);

  // Start game when instructions modal is closed
  const handleStartGame = () => {
    setShowInstructions(false);
    setIsGameActive(true);
    setTimeLeft(GAME_TIME);
  };

  // --- Game Logic ---
  const getPosition = (index: number) => ({
    row: Math.floor(index / 3),
    col: index % 3
  });

  const getIndex = (row: number, col: number) => row * 3 + col;

  const findEmptySpace = () => {
    const emptyIndex = board.findIndex(cell => cell === null);
    return getPosition(emptyIndex);
  };

  const areAdjacent = (pos1: { row: number, col: number }, pos2: { row: number, col: number }) => {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  };

  const canMove = (index: number) => {
    const clickedPos = getPosition(index);
    const emptyPos = findEmptySpace();
    return areAdjacent(clickedPos, emptyPos);
  };

  const moveCard = (index: number) => {
    if (!canMove(index) || isWon || !isGameActive || timeLeft <= 0) return;

    const newBoard = [...board];
    const emptyIndex = board.findIndex(cell => cell === null);

    newBoard[emptyIndex] = board[index];
    newBoard[index] = null;

    setBoard(newBoard);
    setMoves(prev => prev + 1);
  };

  const checkWin = () => {
    return board.every((cell, index) => {
      if (index === 8) return cell === null;
      return cell === index + 1;
    });
  };

  const shuffleBoard = () => {
    const newBoard = [...SOLVED_STATE];
    for (let i = 0; i < 1000; i++) {
      const emptyIndex = newBoard.findIndex(cell => cell === null);
      const emptyPos = getPosition(emptyIndex);

      const adjacentPositions = [
        { row: emptyPos.row - 1, col: emptyPos.col },
        { row: emptyPos.row + 1, col: emptyPos.col },
        { row: emptyPos.row, col: emptyPos.col - 1 },
        { row: emptyPos.row, col: emptyPos.col + 1 }
      ].filter(pos =>
        pos.row >= 0 && pos.row < 3 && pos.col >= 0 && pos.col < 3
      );

      const randomPos = adjacentPositions[Math.floor(Math.random() * adjacentPositions.length)];
      const randomIndex = getIndex(randomPos.row, randomPos.col);

      newBoard[emptyIndex] = newBoard[randomIndex];
      newBoard[randomIndex] = null;
    }

    setBoard(newBoard);
    setMoves(0);
    setIsWon(false);
    setIsShuffled(true);
  };
const handleNewShuffle = () => {
  shuffleBoard();
  setTimeLeft(GAME_TIME);
  setIsGameActive(true);
  setShowWinModal(false);
  setScore(0);
  setLeaderboardData(null);
  setIsSubmittingScore(false);
  setLeaderboardError(null);
  if (audioRef.current) {
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
  }
};

  const submitScoreToLeaderboard = async (earnedScore: number) => {
  try {
    const user = localStorage.getItem('user');
    if (!user) {
      setLeaderboardError('Not logged in');
      setIsSubmittingScore(false);
      return;
    }

    setIsSubmittingScore(true);

    console.log('Submitting Sliding Puzzle score to leaderboard:', { 
      score: earnedScore, 
      gameType,
      moves,
      timeLeft 
    });

    const response = await LeaderboardService.submitScore({
      score: earnedScore,
      gameType: gameType,
      gameAttempts: 1,
      totalScore: earnedScore,
  
      date: new Date()
    });

    console.log('Leaderboard response:', response);

    if (response.success && response.data) {
      setLeaderboardData(response.data);
    } else {
      setLeaderboardError('Failed to submit score');
    }
  } catch (err) {
    console.error('Error submitting score:', err);
    setLeaderboardError('Error submitting score');
  } finally {
    setIsSubmittingScore(false);
  }
};


useEffect(() => {
  if (isShuffled && checkWin()) {
    setIsWon(true);
    setIsGameActive(false);
    
    // Calculate score based on time taken
    const timeTaken = GAME_TIME - timeLeft;
    const halfTime = GAME_TIME / 2; // 2:30 minutes
    const earnedScore = timeTaken <= halfTime ? 100 : 50;
    setScore(earnedScore);
    
    // Submit to leaderboard
    submitScoreToLeaderboard(earnedScore);
    
    setShowWinModal(true);
  }
}, [board, isShuffled]);


  useEffect(() => {
    if (isShuffled && checkWin()) {
      setIsWon(true);
      setIsGameActive(false);
      setShowWinModal(true);
    }
  }, [board, isShuffled]);

  const getCardStyle = (index: number) => {
    const baseStyle = "w-40 h-32 flex items-center justify-center text-sm font-bold rounded-lg transition-all duration-200 cursor-pointer select-none p-2";
    if (board[index] === null) {
      return `${baseStyle} bg-gray-100 cursor-default`;
    }
    const isCorrect = board[index] === index + 1;
    if (isCorrect) {
      return `${baseStyle} bg-green-100 text-green-800 border-2 border-green-300 shadow-[0_0_12px_3px_rgba(34,197,94,0.4)]`;
    }
    return `${baseStyle} bg-gray-300 text-gray-600 ${(!isGameActive || timeLeft <= 0) ? 'cursor-not-allowed opacity-50' : ''}`;
  };

  // Time Up Modal Component
  const TimeUpModal = () => (
    showTimeUpModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md mx-4 text-center shadow-2xl">
          <div className="text-6xl mb-4">⏰</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Times Up!</h2>
          <p className="text-gray-600 mb-6">
            You ran out of time to solve the puzzle. Better luck next time!
          </p>
          <button
            onClick={() => router.back()}
            className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 shadow-md hover:shadow-lg"
          >
            End Game
          </button>
        </div>
      </div>
    )
  );

const WinModal = () => (
  showWinModal && (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-8 max-w-md mx-4 text-center shadow-2xl border-3 border-green-500">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-3xl font-bold text-green-400 mb-3">Congratulations!</h2>
        
        <div className="bg-slate-700/50 rounded-lg p-4 mb-4">
          <p className="text-gray-200 mb-2">
            You solved the puzzle in <span className="font-bold text-blue-400">{moves} moves</span>
          </p>
          <p className="text-gray-200 mb-2">
            Time remaining: <span className="font-bold text-green-400">{formatTime(timeLeft)}</span>
          </p>
          <p className="text-2xl font-bold text-yellow-400 mt-3">
            Score: {score} points
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {score === 100 ? '⚡ Completed under 2:30 - Excellent!' : '✓ Completed - Good job!'}
          </p>
        </div>

        {/* Leaderboard Section */}
        {isSubmittingScore ? (
          <div className="mb-4 p-4 bg-yellow-900/30 backdrop-blur-sm rounded-lg border-2 border-yellow-500/30">
            <div className="text-yellow-400 text-sm">
              📊 Submitting to leaderboard...
            </div>
          </div>
        ) : leaderboardError ? (
          <div className="mb-4 p-4 bg-red-900/30 backdrop-blur-sm rounded-lg border-2 border-red-500/30">
            <div className="text-red-400 text-sm">
              ⚠️ {leaderboardError === 'Not logged in' ? 'Not logged in - Score not saved' : leaderboardError}
            </div>
          </div>
        ) : leaderboardData ? (
          <div className="mb-4 p-5 bg-green-900/30 backdrop-blur-sm rounded-xl border-2 border-green-500/50 shadow-lg">
            <div className="flex justify-around gap-4 mb-3">
              <div className="flex-1 bg-slate-800/50 rounded-lg p-3">
                <div className="text-green-400 text-xs font-semibold mb-1">
                  🏅 YOUR RANK
                </div>
                <div className="text-green-300 text-2xl font-bold">
                  #{leaderboardData.position}
                </div>
              </div>
              
              <div className="flex-1 bg-slate-800/50 rounded-lg p-3">
                <div className="text-green-400 text-xs font-semibold mb-1">
                  🌱 TOTAL POINTS
                </div>
                <div className="text-green-300 text-2xl font-bold">
                  {leaderboardData.totalScore}
                </div>
              </div>
            </div>

            {leaderboardData.topThree && (
              <div className="bg-gradient-to-r from-yellow-600 to-yellow-500 text-gray-900 rounded-lg py-2 px-4 font-bold text-sm shadow-lg animate-pulse">
                🏆 TOP 3 PLAYER! 🏆
              </div>
            )}
          </div>
        ) : null}

        <div className="flex gap-3 justify-center mt-6">
          <button
            onClick={handleNewShuffle}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg hover:scale-105"
          >
            🔄 Play Again
          </button>
          <button
            onClick={() => router.push('/student/arcade')}
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg hover:scale-105"
          >
            🚪 Exit to Arcade
          </button>
        </div>
      </div>
    </div>
  )
);


  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <InstructionsModal
        isVisible={showInstructions}
        onStartGame={handleStartGame}
      />

      <TimeUpModal />
      <WinModal />

      <div className="bg-slate-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 max-w-4xl w-full">
        <div className="text-center text-white mb-6 relative">
          <h1 className="text-3xl font-bold text-gray-200 mb-2">8-Card Sliding Puzzle</h1>
          
          {/* Timer in top right corner */}
          {!showInstructions && (
            <div className="absolute top-0 right-0 flex items-center gap-2 bg-slate-700/50 backdrop-blur-sm rounded-lg px-3 py-2">
              <Clock className="w-4 h-4 text-gray-300" />
              <span className={`font-mono text-lg font-bold ${timeLeft <= 60 ? 'text-red-400 animate-pulse' : 'text-gray-300'}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
          )}
          
          <p className="text-gray-200">
            {loading ? "Loading steps..." : `Arrange the steps for ${topic}`}
          </p>
        </div>

        {!loading && steps.length > 0 && (
          <>
            <div className="flex justify-between items-center mb-8 px-2">
              <div className="text-xl font-semibold text-gray-300">
                Moves: <span className="text-blue-600">{moves}</span>
              </div>
              {isWon && (
                <div className="flex items-center text-green-600 font-semibold text-lg">
                  <Trophy className="w-6 h-6 mr-2" />
                  Solved!
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6 p-6 bg-gray-50 rounded-xl bg-slate-700/30 backdrop-blur-sm">
              {board.map((card, index) => (
                <div
                  key={index}
                  className={getCardStyle(index)}
                  onClick={() => moveCard(index)}
                >
                  {card && (
                    <span className="drop-shadow-sm text-xs text-center leading-tight">
                      {steps[card - 1]}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-3 justify-center">
              <button
                onClick={handleNewShuffle}
                className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors duration-200 shadow-md hover:shadow-lg"
              >
                <Shuffle className="w-4 h-4" />
                New Puzzle
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SlidingPuzzle;