"use client";
import React, { Suspense, useState, useCallback, useEffect, CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { Model, McqUI, useMcqState, HeartsDisplay, HeartBreakAnimation } from "@/Components/CityRunGame/Model";
import InstructionsModal from '@/components/CityRunGame/InstructionsModal';
import TouchControls from '@/components/CityRunGame/TouchControls';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { API_ROUTES } from '@/services/apiRoutes';
import { LeaderboardService } from '@/services/LeaderboardService';


type GameState = 'instructions' | 'playing' | 'paused' | 'gameOver';
type GameOverReason = 'default' | 'completed' | 'hearts';

interface McqItem {
  question: string;
  answers: string[];
  correctAnswer: string;
}

interface ScoreDisplayProps {
  score: number;
  gameState: GameState;
  modelsLoaded: boolean;
}

interface ControlsDisplayProps {
  gameState: GameState;
  modelsLoaded: boolean;
}

interface ApiQuestion {
  question: string;
  choices?: string[];
  answers?: string[];
  correctAnswer: string;
}

interface GameOverModalProps {
  isVisible: boolean;
  score: number;
  onRestart: () => void;
  reason?: GameOverReason;
  completedQuestions?: number;
  totalQuestions?: number;
}

interface ErrorDisplayProps {
  error: string | null;
  onRetry: () => void;
}

interface PauseMenuProps {
  isVisible: boolean;
  onResume: () => void;
}

function PauseMenu({ isVisible, onResume }: PauseMenuProps) {
  if (!isVisible) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 3000,
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        textAlign: 'center',
        color: 'white'
      }}>
        <h1 style={{
          fontSize: '3em',
          marginBottom: '30px',
          textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
          fontWeight: 'bold'
        }}>
          CITY RUN GAME PAUSED
        </h1>
        
        <button
          onClick={onResume}
          style={{
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            padding: '20px 40px',
            fontSize: '24px',
            borderRadius: '15px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 6px 12px rgba(0,0,0,0.3)',
            fontWeight: 'bold'
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#45a049';
            e.currentTarget.style.transform = 'translateY(-3px)';
            e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.4)';
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#4CAF50';
            e.currentTarget.style.transform = 'translateY(0px)';
            e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.3)';
          }}
        >
          RESUME GAME
        </button>
      </div>
    </div>
  );
}

function PauseButton({ gameState, onPause, modelsLoaded }: { gameState: GameState; onPause: () => void; modelsLoaded: boolean }) {
  if (!modelsLoaded || gameState !== 'playing') return null;

  return (
    <button
      onClick={onPause}
      style={{
        position: 'fixed',
        top: '30px',
        right: '200px', // Positioned to the left of score display
        zIndex: 1000,
        backgroundColor: 'rgba(0,0,0,0.7)',
        color: 'white',
        border: '2px solid #fff',
        padding: '10px 15px',
        borderRadius: '10px',
        cursor: 'pointer',
        fontSize: '18px',
        fontWeight: 'bold',
        transition: 'all 0.3s ease',
        display: 'flex',
        alignItems: 'center',
        gap: '5px'
      }}
      onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
        e.currentTarget.style.transform = 'scale(1.05)';
      }}
      onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.7)';
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      ⏸️ PAUSE
    </button>
  );
}

function ScoreDisplay({ score, gameState, modelsLoaded }: ScoreDisplayProps) {
  if (!modelsLoaded || (gameState !== 'playing' && gameState !== 'paused')) return null;
  
  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      zIndex: 1000,
      color: 'white',
      fontSize: '24px',
      fontWeight: 'bold',
      fontFamily: 'Arial, sans-serif',
      textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
      background: 'rgba(0,0,0,0.5)',
      padding: '10px 20px',
      borderRadius: '10px',
      border: '2px solid #fff'
    }}>
      Score: {score}
    </div>
  )
}

function ControlsDisplay({ gameState, modelsLoaded }: ControlsDisplayProps) {
  if (!modelsLoaded || (gameState !== 'playing' && gameState !== 'paused')) return null;
  
}

function GameOverModal({ isVisible, score, onRestart, reason = 'default', completedQuestions = 0, totalQuestions = 0 }: GameOverModalProps) {
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isVisible) {
      // Reset state when modal closes
      setLeaderboardData(null);
      setIsSubmitting(true);
      setError(null);
      return;
    }

    const submitToLeaderboard = async () => {
      try {
        const user = localStorage.getItem('user');
        if (!user) {
          setError('Not logged in');
          setIsSubmitting(false);
          return;
        }

        // Determine game type from URL params
        const searchParams = new URLSearchParams(window.location.search);
        const gameType = searchParams.get('gameType') || 'city-run';

        console.log('Submitting City Run score to leaderboard:', { score, gameType, completedQuestions });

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
        } else {
          setError('Failed to submit score');
        }
      } catch (err) {
        console.error('Error submitting score:', err);
        setError('Error submitting score');
      } finally {
        setIsSubmitting(false);
      }
    };

    submitToLeaderboard();
  }, [isVisible, score, completedQuestions]);

  if (!isVisible) return null;
  
  let title = 'Game Over!';
  let message = `Final Score: ${score}`;
  let titleColor = '#ff4444';
  
  if (reason === 'completed') {
    title = 'Congratulations! 🎉';
    message = `You completed all ${totalQuestions} questions!`;
    titleColor = '#4CAF50';
  } else if (reason === 'hearts') {
    title = 'Out of Hearts! 💔';
    message = `You answered ${completedQuestions} out of ${totalQuestions} questions`;
    titleColor = '#ff4444';
  }
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 2000,
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        backgroundColor: '#1a1a1a',
        padding: '40px',
        borderRadius: '20px',
        textAlign: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        minWidth: '400px',
        maxWidth: '500px',
        border: `3px solid ${titleColor}`
      }}>
        <h1 style={{ 
          color: titleColor, 
          marginBottom: '20px',
          fontSize: '2.5em',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
        }}>
          {title}
        </h1>
        
        <h2 style={{ 
          color: '#fff', 
          marginBottom: '10px',
          fontSize: '1.8em'
        }}>
          {message}
        </h2>

        <div style={{ 
          color: '#ccc', 
          fontSize: '1.3em',
          marginBottom: '20px'
        }}>
          Final Score: {score}
        </div>

        {/* Leaderboard Info Section */}
        {isSubmitting ? (
          <div style={{
            color: '#ffaa00',
            fontSize: '0.9em',
            marginBottom: '20px',
            padding: '15px',
            backgroundColor: 'rgba(255, 170, 0, 0.1)',
            borderRadius: '10px',
            border: '1px solid rgba(255, 170, 0, 0.3)'
          }}>
            📊 Submitting to leaderboard...
          </div>
        ) : error ? (
          <div style={{
            color: '#ff6666',
            fontSize: '0.9em',
            marginBottom: '20px',
            padding: '15px',
            backgroundColor: 'rgba(255, 102, 102, 0.1)',
            borderRadius: '10px',
            border: '1px solid rgba(255, 102, 102, 0.3)'
          }}>
            ⚠️ {error === 'Not logged in' ? 'Not logged in - Score not saved' : error}
          </div>
        ) : leaderboardData ? (
          <div style={{
            marginBottom: '20px',
            padding: '20px',
            backgroundColor: reason === 'completed' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 102, 102, 0.1)',
            borderRadius: '10px',
            border: reason === 'completed' ? '2px solid rgba(76, 175, 80, 0.5)' : '2px solid rgba(255, 102, 102, 0.5)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-around',
              marginBottom: leaderboardData.topThree ? '15px' : '0'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  color: reason === 'completed' ? '#4CAF50' : '#ff9999',
                  fontSize: '0.8em',
                  marginBottom: '5px'
                }}>
                  Your Rank
                </div>
                <div style={{ 
                  color: reason === 'completed' ? '#4CAF50' : '#ff9999',
                  fontSize: '1.5em',
                  fontWeight: 'bold'
                }}>
                  #{leaderboardData.position}
                </div>
              </div>
              
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  color: reason === 'completed' ? '#4CAF50' : '#ff9999',
                  fontSize: '0.8em',
                  marginBottom: '5px'
                }}>
                  Total Points
                </div>
                <div style={{ 
                  color: reason === 'completed' ? '#4CAF50' : '#ff9999',
                  fontSize: '1.5em',
                  fontWeight: 'bold'
                }}>
                  🌱 {leaderboardData.totalScore}
                </div>
              </div>
            </div>

            {leaderboardData.topThree && (
              <div style={{
                marginTop: '10px',
                padding: '10px',
                backgroundColor: '#ffd700',
                color: '#000',
                borderRadius: '8px',
                fontWeight: 'bold',
                fontSize: '0.9em'
              }}>
                🏆 TOP 3 PLAYER!
              </div>
            )}
          </div>
        ) : null}

        <button
          onClick={onRestart}
          style={{
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            padding: '15px 30px',
            fontSize: '18px',
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
            marginRight: '10px'
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#45a049';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#4CAF50';
            e.currentTarget.style.transform = 'translateY(0px)';
          }}
        >
          🔁 Play Again
        </button>

        <button
          onClick={() => { window.location.href = '/student/arcade'; }}
          style={{
            backgroundColor: '#ff6666',
            color: 'white',
            border: 'none',
            padding: '15px 30px',
            fontSize: '18px',
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#ff4444';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#ff6666';
            e.currentTarget.style.transform = 'translateY(0px)';
          }}
        >
          🚪 Exit Game
        </button>
      </div>
    </div>
  )
}


function ErrorDisplay({ error, onRetry }: ErrorDisplayProps) {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 2000,
      color: 'white',
      fontSize: '18px',
      textAlign: 'center',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '40px',
        borderRadius: '20px',
        border: '2px solid rgba(255,100,100,0.5)',
        maxWidth: '500px'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>❌</div>
        <div style={{ marginBottom: '20px', fontSize: '24px', color: '#ff6b6b' }}>Error Loading Game</div>
        <div style={{ marginBottom: '30px', fontSize: '16px', opacity: 0.8, lineHeight: '1.5' }}>
          {error || "Failed to load questions. Please try again."}
        </div>
        <button
          onClick={onRetry}
          style={{
            backgroundColor: '#4285f4',
            color: 'white',
            border: 'none',
            padding: '15px 30px',
            fontSize: '16px',
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#3367d6';
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.currentTarget.style.backgroundColor = '#4285f4';
          }}
        >
          Retry
        </button>
      </div>
    </div>
  )
}

const Page = () => {
  const [score, setScore] = useState<number>(0);
  const [gameState, setGameState] = useState<GameState>('instructions');
  const [showGameOver, setShowGameOver] = useState<boolean>(false);
  const [gameOverReason, setGameOverReason] = useState<GameOverReason>('default');
  const [showInstructions, setShowInstructions] = useState<boolean>(true);
  const [gameError, setGameError] = useState<string | null>(null);
  const [mcqData, setMcqData] = useState<McqItem[]>([]);
  const [dataLoaded, setDataLoaded] = useState<boolean>(false);
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(false);
  
  const [currentLane, setCurrentLane] = useState<number>(1);
  
  const [gameSession, setGameSession] = useState({
    startIndex: 0,
    questionsAnswered: 0,
    totalQuestionsAnswered: 0,
    isFirstAttempt: false
  });
 
  const searchParams = useSearchParams();

  useEffect(() => {
    const fetchQuestions = async () => {
      const topic = searchParams.get('topic');
      const gameType = searchParams.get('gameType');
      
      if (!topic || !gameType) {
        setGameError("Topic and/or gameType not found in URL.");
        return;
      }

      try {
        console.log('Fetching questions for:', { topic, gameType });
        
        const response = await axios.get(API_ROUTES.GAME.GET_QUESTIONS, {
          params: { topic, gameType }
        });
        
        const data = response.data;
        console.log('API Response:', data);
        
        if (!data.questions || data.questions.length === 0) {
          throw new Error("No questions were found for this topic.");
        }
        
    const transformedQuestions: McqItem[] = data.questions.map((q: ApiQuestion) => ({
    question: q.question,
    answers: q.choices || q.answers || [],
    correctAnswer: q.correctAnswer
}));
        
        console.log('Transformed questions:', transformedQuestions);
        setMcqData(transformedQuestions);
        setDataLoaded(true);
        
      } catch (err: unknown) {
        console.error('Error fetching questions:', err);
        const errorMessage = axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : (err instanceof Error ? err.message : "An unknown error occurred.");
        setGameError(errorMessage);
      }
    };

    fetchQuestions();
  }, [searchParams]);

  const mcqState = useMcqState(gameState, mcqData, gameSession); 

  const handleScoreUpdate = useCallback((scoreOrUpdater: React.SetStateAction<number>) => {
    setScore(scoreOrUpdater);
  }, []);

  const handleGameStateChange = useCallback((state: GameState, reason: GameOverReason = 'default', questionsAnswered: number = 0) => {
    setGameState(state);
    if (state === 'gameOver') {
      setGameOverReason(reason);
      setShowGameOver(true);
      
      setGameSession(prev => ({
        ...prev,
        questionsAnswered,
        totalQuestionsAnswered: prev.totalQuestionsAnswered + questionsAnswered
      }));
    }
  }, []);

const handlePause = useCallback(() => {
    if (gameState === 'playing') {
      setGameState('paused');
    }
  }, [gameState]);

  const handleResume = useCallback(() => {
    if (gameState === 'paused') {
      // Mark as not first attempt when resuming
      setGameSession(prev => ({
        ...prev,
        isFirstAttempt: false
      }));
      setGameState('playing');
    }
  }, [gameState]);

const restartGame = useCallback(() => {
    setScore(0);
    setGameState('playing');
    setShowGameOver(false);
    setGameOverReason('default');
    setGameError(null);
    setCurrentLane(1);
    
    if (gameOverReason === 'completed') {
      setGameSession(prev => ({
        startIndex: 0,
        questionsAnswered: 0,
        totalQuestionsAnswered: prev.totalQuestionsAnswered,
        isFirstAttempt: true // Fresh start
      }));
    } else if (gameOverReason === 'hearts') {
      const actualIndex = mcqState.actualQuestionIndex;
      setGameSession(prev => ({
        startIndex: actualIndex,
        questionsAnswered: 0,
        totalQuestionsAnswered: prev.totalQuestionsAnswered,
        isFirstAttempt: true // Fresh start from failed question
      }));
    } else {
      setGameSession(prev => ({
        startIndex: 0,
        questionsAnswered: 0,
        totalQuestionsAnswered: prev.totalQuestionsAnswered,
        isFirstAttempt: true // Fresh start
      }));
    }
  }, [gameOverReason, mcqState.actualQuestionIndex]);

  const handleModelsLoaded = useCallback(() => {
    console.log('3D Models loaded');
    setModelsLoaded(true);
  }, []);

  const canStartGame = dataLoaded && mcqData.length > 0;
  const gameReady = canStartGame && modelsLoaded;

  const handleStartGame = useCallback(() => {
    if (!canStartGame) {
      setGameError("Questions are still loading. Please wait a moment and try again.");
      return;
    }
    
    setShowInstructions(false);
    // Mark as first attempt when starting from instructions
    setGameSession(prev => ({
      ...prev,
      isFirstAttempt: true
    }));
    setGameState('playing');
  }, [canStartGame]);

  const handleRetry = useCallback(() => {
    setGameError(null);
    setGameState('instructions');
    setShowInstructions(true);
    setModelsLoaded(false);
    setDataLoaded(false);
    setCurrentLane(1);
    setGameSession({
      startIndex: 0,
      questionsAnswered: 0,
      totalQuestionsAnswered: 0,
      isFirstAttempt: true
    });
    window.location.reload();
  }, []);

  // Add keyboard shortcut for pause/resume
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === 'Escape') {
        event.preventDefault();
        if (gameState === 'playing') {
          handlePause();
        } else if (gameState === 'paused') {
          handleResume();
        }
      }
    };

    if (gameReady) {
      window.addEventListener('keydown', handleKeyPress);
      return () => window.removeEventListener('keydown', handleKeyPress);
    }
  }, [gameState, gameReady, handlePause, handleResume]);

  return (
    <>
      <InstructionsModal 
        isVisible={showInstructions && gameState === 'instructions'} 
        onStartGame={handleStartGame}
        isDataLoading={!canStartGame}
        questionsCount={mcqData.length}
      />
      
      {gameError && (
        <ErrorDisplay error={gameError} onRetry={handleRetry} />
      )}
      
      <PauseMenu isVisible={gameState === 'paused'} onResume={handleResume} />
      
      <TouchControls
        setCurrentLane={setCurrentLane}
        gameState={gameState}
        isLoading={!gameReady}
        sensitivity={50}
        preventScroll={true}
      />
      
      <PauseButton 
        gameState={gameState} 
        onPause={handlePause} 
        modelsLoaded={modelsLoaded} 
      />
      
      <ControlsDisplay gameState={gameState} modelsLoaded={modelsLoaded} />
      
      {gameReady && (gameState === 'playing' || gameState === 'paused') && (
        <HeartsDisplay hearts={mcqState.hearts} />
      )}
      
      <ScoreDisplay score={score} gameState={gameState} modelsLoaded={modelsLoaded} />
      
      {gameReady && gameState === 'playing' && (
        <HeartBreakAnimation show={mcqState.showHeartBreak} />
      )}
      
      {gameReady && (
        <McqUI 
          gameState={gameState}
          mcqData={mcqData}
          currentMcqIndex={mcqState.currentMcqIndex}
          showQuestion={mcqState.showQuestion}
          showChoices={mcqState.showChoices}
          choiceFlashes={mcqState.choiceFlashes}
          distanceTraveled={mcqState.distanceTraveled}
          distanceThreshold={mcqState.distanceThreshold}
          completedAllQuestions={mcqState.completedAllQuestions}
          gameSession={gameSession}
        />
      )}
      
      <GameOverModal 
        isVisible={showGameOver} 
        score={score} 
        onRestart={restartGame}
        reason={gameOverReason}
        completedQuestions={gameSession.questionsAnswered}
        totalQuestions={mcqData.length}
      />
      
      {(gameState === 'playing' && !gameReady && !gameError) && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2000,
          color: 'white',
          fontSize: '24px',
          textAlign: 'center'
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.1)',
            padding: '40px',
            borderRadius: '20px',
            border: '2px solid rgba(255,255,255,0.3)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎮</div>
            <div style={{ marginBottom: '20px' }}>Loading 3D Models...</div>
            <div style={{ fontSize: '16px', opacity: 0.8 }}>
              Questions ready ({mcqData.length}), loading game world...
            </div>
            
            <div style={{
              marginTop: '30px',
              display: 'flex',
              justifyContent: 'center',
              gap: '10px'
            }}>
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  style={{
                    width: '10px',
                    height: '10px',
                    backgroundColor: '#4285f4',
                    borderRadius: '50%',
                    animation: `pulse 1.5s ease-in-out ${i * 0.2}s infinite`
                  }}
                />
              ))}
            </div>
            
            <style>{`
              @keyframes pulse {
                0%, 100% {
                  opacity: 0.3;
                  transform: scale(0.8);
                }
                50% {
                  opacity: 1;
                  transform: scale(1.2);
                }
              }
            `}</style>
          </div>
        </div>
      )}
      
      {gameState !== 'instructions' && (
        <div id="canvas-container" style={{ width: '100vw', height: '100vh' }}>
          <Canvas 
            camera={{ position: [0, 4, 8], fov: 75 }}
            style={{ 
              background: "#87CEEB",
            }}
          >
            <Suspense fallback={null}>
              <Model 
                onLoaded={handleModelsLoaded}
                onScoreUpdate={handleScoreUpdate}
                onGameStateChange={handleGameStateChange}
                gameState={gameState}
                score={score}
                mcqData={mcqData}
                mcqState={mcqState}
                isLoading={!modelsLoaded}
                gameSession={gameSession}
                currentLane={currentLane}
                setCurrentLane={setCurrentLane}
              />
            </Suspense>
          </Canvas>
        </div>
      )}
    </>
  )
}

export default Page;