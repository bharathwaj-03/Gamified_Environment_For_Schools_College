'use client';

import React, { useState, useEffect, useRef } from 'react';
// --- ADDED: Imports for data fetching ---
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { API_ROUTES } from '@/services/apiRoutes'; // Make sure this path is correct

import { GameHeader } from './GameHeader';
import { MazeGrid } from './MazeGrid';
import { QuestionPopup } from './QuestionPopup';
import { GameModal } from './GameModal';
import { PlayerStatsModal } from './PlayerStatsModal';
import { useGameState } from './hooks/useGameState';
import { usePlayerStats } from './hooks/usePlayerStats';
import { useGameAudio } from './hooks/useGameAudio';
import { MindMazeControls } from './MindMazeControls';
import './styles/module.css';
import { LeaderboardService } from '@/services/LeaderboardService';



// --- MODIFIED: Renamed interface for clarity ---
interface Question {
  question: string;
  answers: string[];
  correctAnswer: string;
}

export const MindMazeExplorer: React.FC = () => {
  // --- ADDED: State and hooks for fetching questions from the backend ---
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  // Add these state variables with your other useState declarations
const [leaderboardData, setLeaderboardData] = useState<any>(null);
const [isSubmittingScore, setIsSubmittingScore] = useState(false);
const [leaderboardError, setLeaderboardError] = useState<string | null>(null);


  // --- ADDED: useEffect to fetch questions from your API ---
  useEffect(() => {
    const fetchQuestions = async () => {
      const topic = searchParams.get('topic');
      const gameType = searchParams.get('gameType');

      if (!topic || !gameType) {
        setQuestionsError("Topic and/or gameType not found in URL");
        setQuestionsLoading(false);
        return;
      }

      setQuestionsLoading(true);
      setQuestionsError(null);

      try {
        const response = await axios.get(API_ROUTES.GAME.GET_QUESTIONS, {
          params: { topic, gameType }
        });
        
        const data = response.data;
        if (!data.questions || data.questions.length === 0) {
          throw new Error("No questions were found for this topic.");
        }

        // Transform questions to match your game's expected format
        const formattedQuestions: Question[] = data.questions.map((q: any) => ({
          question: q.question,
          answers: q.choices, // Maps backend 'choices' to frontend 'answers'
          correctAnswer: q.correctAnswer,
        }));
        
        setAllQuestions(formattedQuestions);
      } catch (err) {
        const errorMessage = axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : err instanceof Error ? err.message : "An unknown error occurred while fetching questions.";
        setQuestionsError(errorMessage);
      } finally {
        setQuestionsLoading(false);
      }
    };
  
    fetchQuestions();
  }, [searchParams]);


  const {
    gameState,
    formatTime,
    startNewMaze,
    buildMaze,
    moveExplorer,
    collectGem,
    nextLevel,
    pauseGame,
    resetGame,
  } = useGameState();

  const { playerStats, recordGameSession, resetStats } = usePlayerStats();
  const { 
    playSound, 
    startBackgroundAmbient, 
    stopBackgroundAmbient,
    toggleSound,
    isEnabled,
    volume,
    setVolume 
  } = useGameAudio();

  const [question, setQuestion] = useState<Question | null>(null);
  const [showQ, setShowQ] = useState(false);
  const [gemIdx, setGemIdx] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modal, setModal] = useState({
    title: '', message: '', type: '' as 'success' | 'failure' | '',
  });
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showCongratsModal, setShowCongratsModal] = useState(false);
  
  const [levelQuestions, setLevelQuestions] = useState<Question[]>([]);
  const [questionIndex, setQuestionIndex] = useState<number>(0);

  const lastGemRef = useRef<string | null>(null);
  const firstRender = useRef(true);

  const handleStartPlaying = () => {
    setShowWelcomeModal(false);
    setTimeout(() => buildMaze(1), 100);
  };
  const handleSubjectSelect = () => {};
  const handleNewAdventure = () => {
    resetGame();
    setShowWelcomeModal(true);
    setShowCongratsModal(false);
  };

  // --- MODIFIED: This useEffect now uses the fetched questions ---
  useEffect(() => {
    // Don't try to set questions if they haven't been loaded yet
    if (questionsLoading || allQuestions.length === 0) return;

    // This logic is moved from the old getQuestionsForLevel function
    let startIndex = 0;
    let questionsNeeded = 0;
    const cycleLevel = ((gameState.currentLevel - 1) % 5) + 1;
  
    switch (cycleLevel) {
      case 1: startIndex = 0; questionsNeeded = 3; break;
      case 2: startIndex = 3; questionsNeeded = 4; break;
      case 3: startIndex = 7; questionsNeeded = 5; break;
      case 4: startIndex = 12; questionsNeeded = 6; break;
      case 5: startIndex = 18; questionsNeeded = 7; break;
      default: startIndex = 0; questionsNeeded = 3;
    }
    
    const endIndex = Math.min(startIndex + questionsNeeded, allQuestions.length);

    
    // Slice the fetched questions and set them for the current level
    setLevelQuestions(allQuestions.slice(startIndex, endIndex));
    setQuestionIndex(0);

  }, [gameState.currentLevel, allQuestions, questionsLoading]); // Depends on fetched questions now

  useEffect(() => {
    if (!gameState.gameRunning) return;
    const idx = gameState.gems.findIndex(g => g.x === gameState.explorerPos.x && g.y === gameState.explorerPos.y);
    if (idx === -1) { lastGemRef.current = null; return; }
    if (showQ) return;
    const key = `${gameState.gems[idx].x},${gameState.gems[idx].y}`;
    if (lastGemRef.current === key) return;
    if (levelQuestions.length > 0 && questionIndex < levelQuestions.length) {
      playSound('gem');
      lastGemRef.current = key;
      setGemIdx(idx);
      setQuestion(levelQuestions[questionIndex]);
      setShowQ(true);
      setQuestionIndex(questionIndex + 1);
    }
  }, [gameState.explorerPos, gameState.gems, gameState.gameRunning, showQ, playSound, levelQuestions, questionIndex]);

  useEffect(() => {
    if (gameState.gameRunning) {
      startBackgroundAmbient();
    } else {
      stopBackgroundAmbient();
    }
  }, [gameState.gameRunning, startBackgroundAmbient, stopBackgroundAmbient]);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (gameState.currentLevel > 0) {
      buildMaze(gameState.currentLevel);
    }
  }, [gameState.currentLevel, buildMaze]);

  useEffect(() => {
    if (!gameState.gameRunning) return;
    const exitX = gameState.mazeSize;
    const exitY = gameState.mazeSize - 2;
    if (gameState.explorerPos.x === exitX && gameState.explorerPos.y === exitY) {
      openWinModal();
    }
  }, [gameState.gameRunning, gameState.explorerPos, gameState.mazeSize]);

  useEffect(() => {
    if (gameState.timeLeft === 0 && !gameState.gameRunning) {
      openLoseModal();
    }
  }, [gameState.timeLeft, gameState.gameRunning]);

  useEffect(() => {
    const c = document.getElementById('stars');
    if (!c) return;
    c.innerHTML = '';
    for (let i = 0; i < 50; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      s.style.left = Math.random() * 100 + '%';
      s.style.top  = Math.random() * 100 + '%';
      s.style.animationDelay = Math.random() * 3 + 's';
      s.style.animationDuration = Math.random() * 2 + 2 + 's';
      c.appendChild(s);
    }
  }, []);

  // Add this useEffect after your other useEffect hooks
useEffect(() => {
  if (!showCongratsModal) {
    // Reset leaderboard state when modal closes
    setLeaderboardData(null);
    setIsSubmittingScore(false);
    setLeaderboardError(null);
    return;
  }

  const submitToLeaderboard = async () => {
    try {
      const user = localStorage.getItem('user');
      if (!user) {
        setLeaderboardError('Not logged in');
        setIsSubmittingScore(false);
        return;
      }

      setIsSubmittingScore(true);

      // Get game type from URL params
      const gameType = searchParams.get('gameType') || 'mind-maze';

      console.log('Submitting Mind Maze score to leaderboard:', { 
        score: gameState.totalScore, 
        gameType,
        level: gameState.currentLevel 
      });

      const response = await LeaderboardService.submitScore({
        score: gameState.totalScore,
        gameType: gameType,
        gameAttempts: 1,
        totalScore: gameState.totalScore,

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

  submitToLeaderboard();
}, [showCongratsModal, gameState.totalScore, gameState.currentLevel, searchParams]);


  const saveCurrentSession = (completed: boolean) => {
    recordGameSession({
      subject: 'all',
      level: gameState.currentLevel,
      score: gameState.totalScore,
      gems: gameState.inventory.gems,
      completed,
      timestamp: new Date().toISOString(),
    });
  };

  const openWinModal = () => {
    pauseGame();
    playSound('complete');
    saveCurrentSession(true);
    if (gameState.currentLevel >= 5) {
      setShowCongratsModal(true);
    } else {
      setModal({
        title: `Level ${gameState.currentLevel} Complete! 🎯`,
        message: `Exit Door Reached! 🚪\n\nGems Collected: ${gameState.inventory.gems}/${gameState.gemsRequired}\nTotal Score: ${gameState.totalScore}\n\nReady for the next challenge?`,
        type: 'success',
      });
      setShowModal(true);
    }
  };

  const openLoseModal = () => {
    playSound('gameOver');
    saveCurrentSession(false);
    if (gameState.currentLevel >= 5) {
      setShowCongratsModal(true);
    } else {
      setModal({
        title: "Time's Up! ⏰",
        message: `Level: ${gameState.currentLevel}\nGems Collected: ${gameState.inventory.gems}/${gameState.gemsRequired}\nScore: ${gameState.totalScore}\n\nDon't worry! Ready for the next challenge?`,
        type: 'success',
      });
      setShowModal(true);
    }
  };

  const handleAnswer = (correct: boolean) => {
    playSound(correct ? 'correct' : 'wrong');
    if (gemIdx !== null) collectGem(gemIdx, correct);
    setShowQ(false);
    setQuestion(null);
    setGemIdx(null);
    lastGemRef.current = null;
  };

  const nextLevelBtn = () => {
    setShowModal(false);
    nextLevel();
  };

 if (questionsLoading) {
  return (
    <div className="h-screen w-full grid place-items-center bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460]">
      <h2 className="text-white text-2xl md:text-3xl font-bold text-center mx-4">
        🚀 Loading questions for your adventure...
      </h2>
    </div>
  );
}
  if (questionsError) {
    return <div className="loading-screen error"><h2>😕 Oops! Something went wrong.</h2><p>{questionsError}</p></div>;
  }

  return (
    <div className="body1">
      <div id="stars" className="stars" />
      <div className="container">
        <GameHeader
          gameState={gameState}
          formatTime={formatTime}
          onSubjectSelect={handleSubjectSelect}
        />
        <div className="game-area">
          <MazeGrid gameState={gameState} onGemClick={() => {}} />
        </div>
        <MindMazeControls
          gameState={gameState}
          formatTime={formatTime}
          moveExplorer={moveExplorer}
          startNewMaze={startNewMaze}
          playSound={playSound}
          setShowStatsModal={setShowStatsModal}
          newAdventure={handleNewAdventure}
        />
      </div>
      <QuestionPopup
        question={question}
        isVisible={showQ}
        onAnswer={handleAnswer}
        onClose={() => setShowQ(false)}
      />

      {showWelcomeModal && (
        <div className="modal show">
          <div className="modal-content adventure-modal">
            <h2 className="modal-title">🗺️ Welcome to Mind Maze Explorer! 🗺️</h2>
            <p style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.1rem' }}>
              👤 Playing as: <strong style={{ color: '#64ffda' }}>{playerStats?.name ?? 'Loading...'}</strong>
            </p>
            <div className="game-rules">
              <h3>📋 Game Rules:</h3>
              <ul>
                <li>🧭 <strong>Navigate the maze</strong></li>
                <li>💎 <strong>Collect knowledge gems</strong> by answering educational questions</li>
                <li>🚪 <strong>Find the exit door</strong></li>
                <li>⏱️ <strong>Beat the clock</strong> - time varies per level</li>
                <li>🏆 <strong>Correct answers: +100 points</strong></li>
                <li>❌ <strong>Wrong answers: -50 points</strong> (lose 15 seconds)</li>
                <li>🎯 <strong>5 levels: 3→4→5→6→7 questions per level</strong></li>
                <li>🔊 <strong>Rich audio feedback</strong></li>
                <li>📚 <strong>High-quality questions!</strong></li>
              </ul>
            </div>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <button
                className="btn"
                onClick={handleStartPlaying}
                style={{
                  fontSize: '1.1rem',
                  padding: '12px 24px',
                  backgroundColor: '#4CAF50',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  cursor: 'pointer',
                  marginBottom: '15px'
                }}
              >
                🚀 Start Playing
              </button>
              <div style={{ fontSize: '0.9rem', opacity: 0.7, marginBottom: '20px' }}>
                Click to start immediately. 
              </div>
            </div>
            <div className="controls-info">
              <h3>🎮 Controls:</h3>
              <div className="controls-grid">
                <div>⌨️ <strong>Keyboard:</strong> Hold keys for movement</div>
                <div>🖱️ <strong>Mouse:</strong> Click & drag, instant stop on click</div>
                <div>📱 <strong>Touch:</strong> Swipe/tap gestures</div>
                <div>🛑 <strong>INSTANT STOP:</strong> Tap/click without direction stops immediately</div>
                <div>⚡ <strong>Dynamic Speed:</strong> Differs by control method</div>
                <div>💎 <strong>Gems:</strong> Movement stops instantly when collecting</div>
                <div>🚪 <strong>Exit:</strong> Find the glowing door</div>
                <div>🔊 <strong>Audio:</strong> Rich sound effects</div>
                <div>📚 <strong>Quality Questions:</strong> Every gem uses your questions</div>
              </div>
            </div>
          </div>
        </div>
      )}

 {showCongratsModal && (
  <div className="modal show">
    <div className="modal-content congratulations-modal">
      <h2 className="modal-title">🎉 Congratulations! 🎉</h2>
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <div style={{ fontSize: '1.5rem', marginBottom: '20px' }}>
          🏆 YOU COMPLETED ALL 5 LEVELS! 🏆
        </div>
        
        <p style={{ fontSize: '1.2rem', margin: '24px 0', color: '#64ffda' }}>
          <strong>Final Score: {gameState.totalScore}</strong>
        </p>

        {/* Leaderboard Section */}
        {isSubmittingScore ? (
          <div style={{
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
          <div style={{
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
          <div style={{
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

        <p style={{ fontSize: '1.1rem', marginBottom: '30px', lineHeight: '1.6' }}>
          Amazing work navigating through all the mazes and answering the challenging questions!
          <br />
          You've mastered the Mind Maze Explorer! 🧠✨
        </p>

        <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn"
            onClick={handleNewAdventure}
            style={{
              fontSize: '1.1rem',
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#45a049';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#4CAF50';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            🔄 Play Again
          </button>
          
          <button
            className="btn"
            onClick={() => setShowStatsModal(true)}
            style={{
              fontSize: '1.1rem',
              padding: '12px 24px',
              backgroundColor: '#2196F3',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#1976D2';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#2196F3';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            📊 View Stats
          </button>

          <button
            className="btn"
            onClick={() => { window.location.href = '/student/arcade'; }}
            style={{
              fontSize: '1.1rem',
              padding: '12px 24px',
              backgroundColor: '#ff6666',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#ff4444';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ff6666';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            🚪 Exit to Arcade
          </button>
        </div>
      </div>

      {/* Add pulse animation for top 3 badge */}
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
  </div>
)}

      <PlayerStatsModal
        isVisible={showStatsModal}
        playerStats={playerStats}
        onClose={() => setShowStatsModal(false)}
        onResetStats={() => {
          resetStats();
          setShowStatsModal(false);
        }}
      />
      
      <GameModal
        isVisible={showModal}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        onNextLevel={modal.type === 'success' ? nextLevelBtn : undefined}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
};