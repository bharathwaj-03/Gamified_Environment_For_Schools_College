"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from 'next/navigation';
import axios from 'axios'; 
import { useHardcodedWordGame, QnA } from "./hooks/useHardcodedWordGame";
import { generateGrid } from "./utilis/generateGrid";
import { useSounds } from "./hooks/useSounds";
import styles from './WordGridGame.module.css';
import { API_ROUTES } from "@/services/apiRoutes";
import { LeaderboardService } from '@/services/LeaderboardService';

interface WordGridGameProps {
  onGameReset: () => void;
}

type Cell = [number, number];

// TIMER CONFIGURATION - You can easily change this value
const TIMER_DURATION = 60; // Change this to 30 for 30 seconds, or any other value

// Interpolates all cells along a horizontal/vertical/diagonal straight line
function getCellsInLine(start: Cell, end: Cell): Cell[] {
  const [startRow, startCol] = start;
  const [endRow, endCol] = end;
  const rowDiff = endRow - startRow;
  const colDiff = endCol - startCol;
  let dRow = 0, dCol = 0;
  if (rowDiff === 0 && colDiff !== 0) dCol = colDiff > 0 ? 1 : -1; // horizontal
  else if (colDiff === 0 && rowDiff !== 0) dRow = rowDiff > 0 ? 1 : -1; // vertical
  else if (Math.abs(rowDiff) === Math.abs(colDiff) && rowDiff !== 0) {
    dRow = rowDiff > 0 ? 1 : -1;
    dCol = colDiff > 0 ? 1 : -1;
  } else {
    return [];
  }
  const length = Math.max(Math.abs(rowDiff), Math.abs(colDiff));
  const path: Cell[] = [];
  for (let i = 0; i <= length; ++i) {
    path.push([startRow + dRow * i, startCol + dCol * i]);
  }
  return path;
}

// === COMPONENT ===
export default function WordGridGame({ onGameReset }: WordGridGameProps) {
  // Question fetching state
  const [questions, setQuestions] = useState<QnA[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  // Leaderboard state
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [isSubmittingScore, setIsSubmittingScore] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  // Fetch questions from backend
  useEffect(() => {
    const fetchQuestions = async () => {
      const topic = searchParams.get('topic');
      const gameType = searchParams.get('gameType');

      if (!topic || !gameType) {
        setError("Topic and/or gameType not found in URL");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await axios.get(API_ROUTES.GAME.GET_QUESTIONS, {
          params: { topic, gameType }
        });

        const data = response.data;
        if (!data.questions || data.questions.length === 0) {
          throw new Error("No questions were found for this topic.");
        }

        const formattedQuestions = data.questions.map((q: any) => ({
          question: q.question,
          answer: q.correctAnswer,
        }));

        setQuestions(formattedQuestions);
      } catch (err) {
        const errorMessage = axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : err instanceof Error ? err.message : "An unknown error occurred while fetching questions.";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuestions();
  }, [searchParams]);

  // Game hook
  const { 
    currentQnA, 
    nextQuestion, 
    incrementScore, 
    score, 
    isFinished, 
    currentIndex, 
    resetGame,
    totalQuestions 
  } = useHardcodedWordGame(questions);

  const [gameFinished, setGameFinished] = useState(false);

  // Hearts system state
  const [hearts, setHearts] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [gameOverSoundPlayed, setGameOverSoundPlayed] = useState(false);

  // Timer state
  const [timeLeft, setTimeLeft] = useState(TIMER_DURATION);
  const [timerActive, setTimerActive] = useState(false);
  const [timerSoundPlaying, setTimerSoundPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize sound effects
  const sounds = useSounds();

  const [grid, setGrid] = useState<string[][]>([]);
  const [answerCells, setAnswerCells] = useState<Cell[]>([]);
  const [selected, setSelected] = useState<Cell[]>([]);
  const [completed, setCompleted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Selection state
  const [isSelecting, setIsSelecting] = useState(false);
  const [startCell, setStartCell] = useState<Cell | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  // Function to stop timer sound
  const stopTimerSound = () => {
    if (timerSoundPlaying) {
      sounds.stopTimerTick();
      setTimerSoundPlaying(false);
    }
  };

  // Function to stop game over sound
  const stopGameOverSound = () => {
    sounds.stopGameOver();
  };

  // Submit score to leaderboard
  const submitScoreToLeaderboard = async () => {
    try {
      const user = localStorage.getItem('user');
      if (!user) {
        console.log('User not logged in, skipping leaderboard submission');
        setLeaderboardError('Not logged in');
        setIsSubmittingScore(false);
        return;
      }

      setIsSubmittingScore(true);
      setLeaderboardError(null);

      const gameType = searchParams.get('gameType') || 'word-grid-game';

      console.log('Submitting Word Grid Game score to leaderboard:', { 
        score, 
        gameType,
        totalQuestions,
        gameOver,
        gameFinished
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
      }
    } catch (err) {
      console.error('Error submitting score:', err);
      setLeaderboardError('Error submitting score');
    } finally {
      setIsSubmittingScore(false);
    }
  };

  // Auto-submit function when selection is complete
  const autoSubmitSelection = (selectedCells: Cell[]) => {
    if (selectedCells.length === 0 || gameOver || completed) return;

    stopTimerSound();

    const word = selectedCells.map(([r, c]) => grid[r][c]).join("");
    const answer = answerCells.map(([r, c]) => grid[r][c]).join("");
    const correct = word === answer || word.split("").reverse().join("") === answer;

    setCompleted(true);
    setIsCorrect(correct);

    if (correct) {
      incrementScore();
      sounds.correctAnswer();
    } else {
      sounds.incorrectAnswer();
      const newHearts = hearts - 1;
      setHearts(newHearts);
      sounds.loseLife();
      if (newHearts <= 0) {
        setTimeout(() => {
          setGameOver(true);
          setGameOverSoundPlayed(false);
        }, 2000);
      }
    }
  };

  // Timer effect
  useEffect(() => {
    if (timerActive && !completed && !gameFinished && !gameOver && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(prev => {
          const newTime = prev - 1;
          if (newTime === 10 && !timerSoundPlaying && !completed && !gameFinished && !gameOver) {
            sounds.timerTick();
            setTimerSoundPlaying(true);
          }
          if (newTime === 0 && timerSoundPlaying) {
            stopTimerSound();
          }
          return newTime;
        });
      }, 1000);
    } else if (timeLeft === 0 && !completed && !gameFinished && !gameOver && timerActive) {
      handleTimeOut();
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [timeLeft, timerActive, completed, gameFinished, gameOver, timerSoundPlaying, sounds]);

  // Function to handle timeout
  const handleTimeOut = () => {
    setTimerActive(false);
    setCompleted(true);
    setIsCorrect(false);
    stopTimerSound();
    sounds.incorrectAnswer();
    const newHearts = hearts - 1;
    setHearts(newHearts);
    sounds.loseLife();
    if (newHearts <= 0) {
      setTimeout(() => {
        setGameOver(true);
        setGameOverSoundPlayed(false);
      }, 2000);
    }
  };

  // Initialize and reset grid/timer for each question
  useEffect(() => {
    if (!isLoading && !gameFinished && !gameOver && currentQnA) {
      const { grid, answerCells } = generateGrid(currentQnA.answer);
      setGrid(grid);
      setAnswerCells(answerCells);
      setSelected([]);
      setCompleted(false);
      setIsCorrect(null);
      setIsSelecting(false);
      setStartCell(null);

      stopTimerSound();
      setTimeLeft(TIMER_DURATION);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      setTimeout(() => {
        setTimerActive(true);
      }, 50);
    }
  }, [currentQnA, gameFinished, gameOver, isLoading]);

  // Additional effect to ensure timer starts for the very first question
  useEffect(() => {
    if (!isLoading && questions.length > 0 && currentQnA && grid.length > 0 && !timerActive && !completed && !gameFinished && !gameOver) {
      console.log('Starting timer for first question');
      setTimerActive(true);
    }
  }, [isLoading, questions.length, currentQnA, grid.length, timerActive, completed, gameFinished, gameOver]);

  // Handle transition to the next question
  useEffect(() => {
    if (completed && !gameFinished && !gameOver) {
      setTimerActive(false);
      stopTimerSound();

      const timer = setTimeout(() => {
        if (currentIndex < totalQuestions - 1) {
          nextQuestion();
        } else {
          setGameFinished(true);
          sounds.gameWin();
          submitScoreToLeaderboard();
        }
        setCompleted(false);
        setIsCorrect(null);
        setSelected([]);
        setStartCell(null);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [completed, gameFinished, gameOver, currentIndex, totalQuestions, nextQuestion, sounds]);

  // Effect for game over sound
  useEffect(() => {
    if (gameOver && !gameOverSoundPlayed) {
      sounds.gameOver();
      setGameOverSoundPlayed(true);
      setTimerActive(false);
      stopTimerSound();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    }
  }, [gameOver, gameOverSoundPlayed, sounds]);

  // Submit score when game over occurs
  useEffect(() => {
    if (gameOver && gameOverSoundPlayed) {
      submitScoreToLeaderboard();
    }
  }, [gameOver, gameOverSoundPlayed]);

  // Conditional rendering for loading
  if (isLoading) {
    return <div className={styles.loadingContainer}>Loading questions...</div>;
  }

  // Conditional rendering for errors
  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h2>Something went wrong</h2>
        <p>{error}</p>
        <button className={styles.btnSecondary} onClick={handleBackToMenu}>
          Back to Menu
        </button>
      </div>
    );
  }

  // Conditional rendering if no questions
  if (!currentQnA) {
    return (
      <div className={styles.errorContainer}>
        <h2>Ready to Play</h2>
        <p>No questions loaded. Please return to the menu and select a topic.</p>
        <button className={styles.btnSecondary} onClick={handleBackToMenu}>
          Back to Menu
        </button>
      </div>
    );
  }

  function getCellFromPointer(clientX: number, clientY: number): Cell | null {
    if (!gridRef.current) return null;

    const rect = gridRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const gridElement = gridRef.current;
    const computedStyle = window.getComputedStyle(gridElement);
    const gap = parseInt(computedStyle.gap) || 4;

    const gridWidth = rect.width - (parseInt(computedStyle.paddingLeft) + parseInt(computedStyle.paddingRight));
    const gridHeight = rect.height - (parseInt(computedStyle.paddingTop) + parseInt(computedStyle.paddingBottom));

    const cols = grid.length > 0 ? grid[0].length : 1;
    const rows = grid.length;

    const cellWidth = (gridWidth - (gap * (cols - 1))) / cols;
    const cellHeight = (gridHeight - (gap * (rows - 1))) / rows;

    const adjustedX = x - parseInt(computedStyle.paddingLeft);
    const adjustedY = y - parseInt(computedStyle.paddingTop);

    const col = Math.floor(adjustedX / (cellWidth + gap));
    const row = Math.floor(adjustedY / (cellHeight + gap));

    if (row >= 0 && row < rows && col >= 0 && col < cols) {
      return [row, col];
    }

    return null;
  }

  function handleMouseDown(row: number, col: number) {
    if (completed || gameOver) return;
    sounds.cellSelect();
    setIsSelecting(true);
    setStartCell([row, col]);
    setSelected([[row, col]]);
  }

  function handleMouseMove(event: React.MouseEvent) {
    if (!isSelecting || completed || gameOver) return;
    const cell = getCellFromPointer(event.clientX, event.clientY);
    if (!cell || !startCell) return;
    const path = getCellsInLine(startCell, cell);

    const newPathString = path.map(([r, c]) => `${r}-${c}`).join(',');
    const currentPathString = selected.map(([r, c]) => `${r}-${c}`).join(',');

    if (newPathString !== currentPathString && path.length > 0) {
      sounds.cellSelect();
    }

    if (path.length === 0) setSelected([startCell]);
    else setSelected(path);
  }

  function handleMouseUp() {
    if (!isSelecting || completed || gameOver) return;
    setIsSelecting(false);

    if (selected.length > 0) {
      autoSubmitSelection(selected);
    }
  }

  function handleTouchStart(e: React.TouchEvent, row: number, col: number) {
    if (completed || gameOver) return;
    e.preventDefault();
    e.stopPropagation();
    sounds.cellSelect();
    setIsSelecting(true);
    setStartCell([row, col]);
    setSelected([[row, col]]);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!isSelecting || completed || gameOver) return;
    e.preventDefault();
    e.stopPropagation();

    if (!gridRef.current || !startCell) return;

    const touch = e.touches[0];
    if (!touch) return;

    const cell = getCellFromPointer(touch.clientX, touch.clientY);
    if (!cell) return;

    const path = getCellsInLine(startCell, cell);

    const newPathString = path.map(([r, c]) => `${r}-${c}`).join(',');
    const currentPathString = selected.map(([r, c]) => `${r}-${c}`).join(',');

    if (newPathString !== currentPathString && path.length > 0) {
      sounds.cellSelect();
    }

    if (path.length === 0) setSelected([startCell]);
    else setSelected(path);
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!isSelecting || completed || gameOver) return;
    e.preventDefault();
    e.stopPropagation();
    setIsSelecting(false);

    if (selected.length > 0) {
      autoSubmitSelection(selected);
    }
  }

  function handleRetryGame() {
    setLeaderboardData(null);
    setIsSubmittingScore(false);
    setLeaderboardError(null);

    if (gameOver) {
      stopGameOverSound();
      setGameOverSoundPlayed(true);
      setTimeout(() => {
        sounds.buttonClick();
        resetGame(); 
        setHearts(3);
        setGameFinished(false);
        setGameOver(false);
        setGameOverSoundPlayed(false);
        setCompleted(false);
        setIsCorrect(null);
        setSelected([]);
        setIsSelecting(false);
        setStartCell(null);
        setTimeLeft(TIMER_DURATION);
        setTimerActive(false); 
      }, 50); 
    } else {
      stopTimerSound();
      setTimeout(() => {
        sounds.buttonClick();
      }, 50);

      resetGame(); 
      setHearts(3);
      setGameFinished(false);
      setGameOver(false);
      setGameOverSoundPlayed(false);
      setCompleted(false);
      setIsCorrect(null);
      setSelected([]);
      setIsSelecting(false);
      setStartCell(null);
      setTimeLeft(TIMER_DURATION);
      setTimerActive(false); 
    }
  }

  function handlePlayAgain() {
    setLeaderboardData(null);
    setIsSubmittingScore(false);
    setLeaderboardError(null);

    sounds.buttonClick();
    stopTimerSound();
    resetGame(); 
    setHearts(3);
    setGameFinished(false);
    setGameOver(false);
    setGameOverSoundPlayed(false);
    setCompleted(false);
    setIsCorrect(null);
    setSelected([]);
    setIsSelecting(false);
    setStartCell(null);
    setTimeLeft(TIMER_DURATION);
    setTimerActive(false);
  }

  function handleBackToMenu() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setTimerActive(false);
    stopTimerSound();

    if (gameOver) {
      stopGameOverSound();
      setGameOverSoundPlayed(true); 
      setTimeout(() => {
        sounds.buttonClick();
        setTimeout(() => {
          onGameReset();
        }, 100);
      }, 50); 
    } else {
      setTimeout(() => {
        sounds.buttonClick();
        setTimeout(() => {
          onGameReset();
        }, 100);
      }, 50);
    }
  }

  const getGridColumns = () => {
    if (grid.length === 0) return "repeat(1, 1fr)";
    return `repeat(${grid[0].length}, 1fr)`;
  };

  const renderHearts = () => {
    return (
      <div className={styles.heartsContainer}>
        <span className={styles.heartsLabel}>Lives:</span>
        <div className={styles.heartsDisplay}>
          {[...Array(3)].map((_, index) => (
            <span
              key={index}
              className={`${styles.heart} ${
                index < hearts ? styles.heartFull : styles.heartEmpty
              }`}
            >
              {index < hearts ? '❤️' : '💔'}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderTimer = () => {
    const getTimerClass = () => {
      const warningThreshold = Math.floor(TIMER_DURATION / 3);
      const criticalThreshold = Math.floor(TIMER_DURATION / 6);

      if (timeLeft <= criticalThreshold) return styles.timerCritical;
      if (timeLeft <= warningThreshold) return styles.timerWarning;
      return styles.timerNormal;
    };

    return (
      <div className={`${styles.timerContainer} ${getTimerClass()}`}>
        <span className={styles.timerLabel}>⏰ Time:</span>
        <span className={styles.timerValue}>{timeLeft}s</span>
      </div>
    );
  };

  // Game Over Modal
  if (gameOver) {
    return (
      <div className={styles.gameOver}>
        <h2 className={styles.gameOverTitle}>💔 Game Over! 💔</h2>
        <div className={styles.gameOverMessage}>
          {"You've run out of lives! Don't worry, practice makes perfect."}
        </div>
        <div className={styles.gameOverScore}>
          Final Score: {score} / {totalQuestions}
        </div>

        {/* Leaderboard Section for Game Over */}
        {isSubmittingScore ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '20px',
            backgroundColor: 'rgba(255, 170, 0, 0.1)',
            borderRadius: '10px',
            border: '2px solid rgba(255, 170, 0, 0.3)',
            maxWidth: '400px'
          }}>
            <div style={{ color: '#ffaa00', fontSize: '1rem' }}>
              📊 Submitting to leaderboard...
            </div>
          </div>
        ) : leaderboardError ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '20px',
            backgroundColor: 'rgba(255, 102, 102, 0.1)',
            borderRadius: '10px',
            border: '2px solid rgba(255, 102, 102, 0.3)',
            maxWidth: '400px'
          }}>
            <div style={{ color: '#ff6666', fontSize: '0.9rem' }}>
              ⚠️ {leaderboardError === 'Not logged in' ? 'Not logged in - Score not saved' : leaderboardError}
            </div>
          </div>
        ) : leaderboardData ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '25px',
            backgroundColor: 'rgba(255, 102, 102, 0.15)',
            borderRadius: '15px',
            border: '3px solid rgba(255, 102, 102, 0.5)',
            maxWidth: '450px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.3)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-around',
              marginBottom: leaderboardData.topThree ? '20px' : '0',
              gap: '20px'
            }}>
              <div style={{ 
                textAlign: 'center',
                flex: 1,
                padding: '15px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '10px'
              }}>
                <div style={{ 
                  color: '#ff9999',
                  fontSize: '0.9rem',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  🏅 Your Rank
                </div>
                <div style={{ 
                  color: '#ff6666',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                  #{leaderboardData.position}
                </div>
              </div>

              <div style={{ 
                textAlign: 'center',
                flex: 1,
                padding: '15px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '10px'
              }}>
                <div style={{ 
                  color: '#ff9999',
                  fontSize: '0.9rem',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  🌱 Total Points
                </div>
                <div style={{ 
                  color: '#ff6666',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                  {leaderboardData.totalScore}
                </div>
              </div>
            </div>

            {leaderboardData.topThree && (
              <div style={{
                padding: '12px 20px',
                backgroundColor: '#ffd700',
                color: '#000',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '1rem',
                boxShadow: '0 4px 10px rgba(255, 215, 0, 0.5)',
                animation: 'pulse 2s ease-in-out infinite'
              }}>
                🏆 TOP 3 PLAYER! 🏆
              </div>
            )}
          </div>
        ) : null}

        <div className={styles.gameOverButtons}>
          <button className={styles.btnDanger} onClick={handleRetryGame}>
            Retry Game
          </button>
          <button className={styles.btnSecondary} onClick={handleBackToMenu}>
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // Game Finished Modal
  if (gameFinished) {
    return (
      <div className={styles.gameFinished}>
        <h2 className={styles.congratulations}>🎉 Congratulations! 🎉</h2>
        <div className={styles.finalScore}>
          <h3>Final Score: {score} / {totalQuestions}</h3>
          <p className={styles.scorePercentage}>
            You got {Math.round((score / totalQuestions) * 100)}% correct!
          </p>
        </div>

        {/* Leaderboard Section for Game Finished */}
        {isSubmittingScore ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '20px',
            backgroundColor: 'rgba(76, 175, 80, 0.1)',
            borderRadius: '10px',
            border: '2px solid rgba(76, 175, 80, 0.3)',
            maxWidth: '400px'
          }}>
            <div style={{ color: '#4CAF50', fontSize: '1rem' }}>
              📊 Submitting to leaderboard...
            </div>
          </div>
        ) : leaderboardError ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '20px',
            backgroundColor: 'rgba(255, 102, 102, 0.1)',
            borderRadius: '10px',
            border: '2px solid rgba(255, 102, 102, 0.3)',
            maxWidth: '400px'
          }}>
            <div style={{ color: '#ff6666', fontSize: '0.9rem' }}>
              ⚠️ {leaderboardError === 'Not logged in' ? 'Not logged in - Score not saved' : leaderboardError}
            </div>
          </div>
        ) : leaderboardData ? (
          <div className={styles.leaderboardContainer} style={{
            margin: '20px auto',
            padding: '25px',
            backgroundColor: 'rgba(76, 175, 80, 0.15)',
            borderRadius: '15px',
            border: '3px solid rgba(76, 175, 80, 0.5)',
            maxWidth: '450px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.3)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-around',
              marginBottom: leaderboardData.topThree ? '20px' : '0',
              gap: '20px'
            }}>
              <div style={{ 
                textAlign: 'center',
                flex: 1,
                padding: '15px',
                backgroundColor: 'rgba(100, 255, 218, 0.1)',
                borderRadius: '10px'
              }}>
                <div style={{ 
                  color: '#64ffda',
                  fontSize: '0.9rem',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  🏅 Your Rank
                </div>
                <div style={{ 
                  color: '#4CAF50',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                  #{leaderboardData.position}
                </div>
              </div>

              <div style={{ 
                textAlign: 'center',
                flex: 1,
                padding: '15px',
                backgroundColor: 'rgba(100, 255, 218, 0.1)',
                borderRadius: '10px'
              }}>
                <div style={{ 
                  color: '#64ffda',
                  fontSize: '0.9rem',
                  marginBottom: '8px',
                  fontWeight: '600'
                }}>
                  🌱 Total Points
                </div>
                <div style={{ 
                  color: '#4CAF50',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                  {leaderboardData.totalScore}
                </div>
              </div>
            </div>

            {leaderboardData.topThree && (
              <div style={{
                padding: '12px 20px',
                backgroundColor: '#ffd700',
                color: '#000',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '1rem',
                boxShadow: '0 4px 10px rgba(255, 215, 0, 0.5)',
                animation: 'pulse 2s ease-in-out infinite'
              }}>
                🏆 TOP 3 PLAYER! 🏆
              </div>
            )}
          </div>
        ) : null}

        <div className={styles.gameEndButtons}>
          <button className={styles.btnSuccess} onClick={handlePlayAgain}>
            Play Again
          </button>
          <button className={styles.btnSecondary} onClick={handleBackToMenu}>
            Back to Menu
          </button>
        </div>

        {/* Add pulse animation */}
        <style>{`
          @keyframes pulse {
            0%, 100% {
              transform: scale(1);
            }
            50% {
              transform: scale(1.05);
            }
          }
        `}</style>
      </div>
    );
  }

  // Main Game Render
  return (
    <div className={styles.gameContainer}>
      <div className={styles.gameHeader}>
        <h2 className={styles.currentScore}>Score: {score} / {totalQuestions}</h2>
        <div className={styles.questionCounter}>
          Question {currentIndex + 1} of {totalQuestions}
        </div>
        {renderHearts()}
        {renderTimer()}
      </div>

      <h3 className={styles.question}>{currentQnA.question}</h3>

      <div className={styles.gridContainer}>
        <div 
          ref={gridRef}
          className={styles.grid}
          style={{ 
            gridTemplateColumns: getGridColumns(),
            touchAction: "none",
            userSelect: "none"
          }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          {grid.map((row, rowIndex) =>
            row.map((cell, colIndex) => {
              const isSelected = selected.some(([r, c]) => r === rowIndex && c === colIndex);
              let cellClass = styles.cell;

              if (completed) {
                if (isCorrect && isSelected) cellClass += ` ${styles.cellCorrect}`;
                else if (!isCorrect && isSelected) cellClass += ` ${styles.cellIncorrect}`;
              } else if (isSelected) {
                cellClass += ` ${styles.cellSelected}`;
              }

              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={cellClass}
                  onMouseDown={() => handleMouseDown(rowIndex, colIndex)}
                  onTouchStart={e => handleTouchStart(e, rowIndex, colIndex)}
                  style={{
                    cursor: completed ? "default" : "pointer",
                    position: "relative"
                  }}
                >
                  {cell}
                </div>
              );
            })
          )}
        </div>
      </div>
      <div className={styles.gameInstruction}>
      </div>
    </div>
  );
}