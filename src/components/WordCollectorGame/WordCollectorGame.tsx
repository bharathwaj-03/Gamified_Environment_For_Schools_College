"use client";

import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import axios from 'axios';
import { useSearchParams } from 'next/navigation';

import { GameState, Question } from './types/gametypes';
import { useResponsiveGameArea } from './hooks/useResponsiveGamearea';
import { useGameLogic } from './hooks/usegamelogic';
import { useGameSounds } from './hooks/usesound';

import { GameOverScreen } from './GameoverScreen';
import { Timer } from './Timer';
import { CircleLetterComponent } from './Circleletter';
import { PathDrawing } from './PathDrawing';
import { AnswerSlots } from './AnswerSlots';
import {API_ROUTES} from "@/services/apiRoutes"; // adjust the path if needed

const WordCollectorGame: React.FC = () => {
  const searchParams = useSearchParams();

  // ---------- NEW: Remote questions state ----------
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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

        if (!data?.questions || data.questions.length === 0) {
          throw new Error("No questions were found for this topic.");
        }

        // Map and normalize into your local Question type
        const formatted: Question[] = data.questions.map((q: any) => {
          const questionText = (q.question ?? '').toString().trim();
          const answerText = (q.correctAnswer ?? '').toString().trim();

          return {
            question: questionText,
            // Keep spaces, but normalize case since your current logic compares letters
            answer: answerText.toUpperCase(),
          };
        });

        setQuestions(formatted);
      } catch (err: any) {
        const errorMessage =
          axios.isAxiosError(err) && err.response?.data?.error
            ? err.response.data.error
            : err instanceof Error
              ? err.message
              : "An unknown error occurred while fetching questions.";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuestions();
  }, [searchParams]);

  // ---------- Existing hooks ----------
  const { width: gameAreaSize, scale } = useResponsiveGameArea();
  const prevLivesRef = useRef<number>(3);
  const prevIsCompleteRef = useRef<boolean>(false);
  const prevCurrentWordRef = useRef<string>('');
  const prevPathLengthRef = useRef<number>(0);
  const prevGameStateRef = useRef<GameState>(GameState.INSTRUCTIONS);

  const {
    playButtonClick,
    playCorrectAnswer,
    playIncorrectAnswer,
    playHeartLoss,
    playGameWin,
    playGameOver,
    playLetterSelect,
    playLetterConnect,
    stopTimeWarning
  } = useGameSounds();

  // Pass fetched questions into game logic (was hardcoded before)
  const {
    gameState,
    setGameState,
    currentQuestionIndex,
    questions: gameQuestions, // this will mirror the fetched questions
    circleLetters,
    path,
    currentMousePos,
    currentWord,
    isDrawing,
    score,
    lives,
    isComplete,
    timeLimit,
    gameCompleted,
    gameAreaRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerLeave,
    handleTimeUp,
    handleStartGame,
    handlePlayAgain,
    handleBackToMenu
  } = useGameLogic(gameAreaSize, scale, questions);

  // ---------- UX helpers ----------
  const handleStartGameWithSound = useCallback(() => {
    playButtonClick();
    handleStartGame();
  }, [playButtonClick, handleStartGame]);

  const handlePlayAgainWithSound = useCallback(() => {
    playButtonClick();
    handlePlayAgain();
  }, [playButtonClick, handlePlayAgain]);

  const handleBackToMenuWithSound = useCallback(() => {
    playButtonClick();
    handleBackToMenu();
  }, [playButtonClick, handleBackToMenu]);

  
  useEffect(() => {
    if (!isLoading && !error && questions.length > 0 && gameState === GameState.INSTRUCTIONS) {
      handleStartGameWithSound();
    }
  }, [isLoading, error, questions.length, gameState, handleStartGameWithSound]);

  const stableHandleTimeUp = useCallback(() => {
    handleTimeUp();
  }, [handleTimeUp]);

  // Sounds: lives
  useEffect(() => {
    if (prevLivesRef.current > lives && lives >= 0) {
      playHeartLoss();
    }
    prevLivesRef.current = lives;
  }, [lives, playHeartLoss]);

  // Sounds: completion
  useEffect(() => {
    if (!prevIsCompleteRef.current && isComplete && currentWord.length > 0) {
      const currentQuestion = gameQuestions[currentQuestionIndex];
      if (currentQuestion && currentWord === currentQuestion.answer) {
        stopTimeWarning();
        playCorrectAnswer();
      } else if (currentWord.length > 0) {
        playIncorrectAnswer();
      }
    }
    prevIsCompleteRef.current = isComplete;
  }, [
    isComplete,
    currentWord,
    gameQuestions,
    currentQuestionIndex,
    playCorrectAnswer,
    playIncorrectAnswer,
    stopTimeWarning
  ]);

  // Sounds: letter pick
  useEffect(() => {
    if (currentWord.length > prevCurrentWordRef.current.length && currentWord.length > 0) {
      playLetterSelect();
    }
    prevCurrentWordRef.current = currentWord;
  }, [currentWord, playLetterSelect]);

  // Sounds: connecting letters
  useEffect(() => {
    if (path.length > prevPathLengthRef.current && path.length > 1) {
      playLetterConnect();
    }
    prevPathLengthRef.current = path.length;
  }, [path.length, playLetterConnect]);

  // Sounds: game over / win
  useEffect(() => {
    if (prevGameStateRef.current !== GameState.GAME_OVER && gameState === GameState.GAME_OVER) {
      setTimeout(() => {
        if (gameCompleted) {
          playGameWin();
        } else {
          playGameOver();
        }
      }, 100);
    }
    prevGameStateRef.current = gameState;
  }, [gameState, gameCompleted, playGameWin, playGameOver]);

  // Dynamic font for question
  const getQuestionFontSize = (questionText: string) => {
    const baseLength = 50;
    const currentLength = questionText.length;

    if (currentLength <= baseLength) return 'text-sm';
    if (currentLength <= baseLength * 1.5) return 'text-xs';
    return 'text-[10px]';
  };

  // Calculate the actual circle size that will be rendered
  const actualCircleSize = useMemo(() => Math.min(gameAreaSize * 1.0, 260), [gameAreaSize]);

  // Dynamic letter size
  const getDynamicLetterSize = () => {
    const numLetters = circleLetters.length || 1;
    const baseRadius = actualCircleSize / 2;

    const circumference = 2 * Math.PI * (baseRadius * 0.7);
    const spacePerLetter = circumference / numLetters;

    let letterSize = Math.min(spacePerLetter * 0.7, 42 * scale);
    letterSize = Math.max(letterSize, 24);
    return letterSize;
  };

  const currentQuestion = gameQuestions[currentQuestionIndex];
  const isCorrectAnswer =
    currentQuestion && isComplete && currentWord === currentQuestion.answer;

  // --------------- LOADING / ERROR SCREENS ---------------
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 left-10 w-72 h-72 bg-emerald-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute top-10 right-10 w-72 h-72 bg-teal-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>

        <div className="text-center relative z-10">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent bg-gradient-to-r from-emerald-400 to-teal-400 mx-auto mb-6 relative">
              <div className="absolute inset-2 rounded-full bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900"></div>
            </div>
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 blur-lg opacity-50 animate-pulse"></div>
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent mb-2">Loading Questions</h2>
          <p className="text-emerald-200 font-medium">Fetching your word adventure…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-6 text-center">
          <h2 className="text-xl font-bold text-white mb-2">Couldn’t Load Questions</h2>
          <p className="text-emerald-200 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold shadow"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }


  if(gameState === GameState.GAME_OVER){
return (
    <GameOverScreen
      score={score}
      gameCompleted={gameCompleted}
      onPlayAgain={handlePlayAgainWithSound}
      onBackToMenu={handleBackToMenuWithSound}
    />
  );

}

if (!currentQuestion) {
  return (
    <div className="min-h-screen flex items-center justify-center text-white">
      <p>No questions available.</p>
    </div>
  );
}


  // --------------- GAME OVER ---------------
  // if (gameState === GameState.GAME_OVER) {
  //   return (
  //     <GameOverScreen
  //       score={score}
  //       gameCompleted={gameCompleted}
  //       onPlayAgain={handlePlayAgainWithSound}
  //       onBackToMenu={handleBackToMenuWithSound}
  //     />
  //   );
  // }

  const dynamicLetterSize = getDynamicLetterSize();

  // --------------- MAIN GAME UI ---------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-zinc-900 overflow-hidden relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-8">
        <div className="absolute top-20 left-10 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob"></div>
        <div className="absolute top-40 right-10 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-1/3 w-96 h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>
      </div>

      {/* Floating particles effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="absolute animate-float opacity-20"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${3 + Math.random() * 4}s`
            }}
          >
            <div className="w-2 h-2 bg-white rounded-full"></div>
          </div>
        ))}
      </div>

      {/* Main Container */}
      <div className="min-h-screen flex flex-col items-center justify-center p-2 sm:p-4 relative z-10">
        {/* Game Title */}
        <div className="text-center mb-3 sm:mb-4">
          <div className="relative inline-block">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-2xl mb-1 relative z-10">
              Word Collector
            </h1>
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 blur-xl opacity-30 -z-10"></div>
          </div>
          <div className="flex items-center justify-center gap-2 mt-1">
            <div className="h-px w-4 bg-gradient-to-r from-transparent to-emerald-400"></div>
            <div className="h-px w-4 bg-gradient-to-l from-transparent to-emerald-400"></div>
          </div>
        </div>

        {/* Game Container */}
        <div className="relative">
          <div
            className="bg-gradient-to-br from-slate-800/95 via-gray-800/95 to-zinc-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 relative overflow-hidden"
            style={{
              width: 'min(380px, 95vw)',
              height: 'min(600px, 80vh)'
            }}
          >
            {/* Game content area */}
            <div className="flex flex-col h-full p-4" style={{ height: '100%' }}>
              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                {/* Lives */}
                <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-xl p-2 rounded-lg shadow-lg border border-white/15 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-rose-500/8 to-red-500/8"></div>
                  <div className="text-center relative z-10">
                    <h4 className="text-xs font-bold text-white/90 mb-1 uppercase tracking-wider">Lives</h4>
                    <div className="flex justify-center gap-0.5">
                      {Array.from({ length: 3 }, (_, index) => (
                        <span
                          key={index}
                          className={`text-sm transition-all duration-500 ${index < lives ? 'animate-pulse drop-shadow-lg' : 'opacity-30 grayscale'}`}
                        >
                          {index < lives ? '💖' : '🤍'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Timer */}
                <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-xl rounded-lg shadow-lg border border-white/15 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-600/8 to-indigo-600/8"></div>
                  <Timer
                    timeLimit={timeLimit}
                    onTimeUp={stableHandleTimeUp}
                    isActive={gameState === GameState.PLAYING}
                    questionIndex={currentQuestionIndex}
                    shouldPause={isCorrectAnswer}
                  />
                </div>

                {/* Score */}
                <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-xl p-2 rounded-lg shadow-lg border border-white/15 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/8 to-teal-600/8"></div>
                  <div className="text-center relative z-10">
                    <h4 className="text-xs font-bold text-white/90 mb-1 uppercase tracking-wider">Score</h4>
                    <span className="text-sm font-black bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                      {score}
                    </span>
                  </div>
                </div>
              </div>

              {/* Question */}
              <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-xl text-white p-3 rounded-xl shadow-xl mb-2 text-center border border-white/20 relative overflow-hidden h-[80px] flex flex-col justify-center">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-500/5 to-gray-500/5"></div>
                <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 rounded-t-xl"></div>
                <div className="relative z-10 flex flex-col justify-center h-full">
                  <h3 className="text-[10px] font-semibold text-emerald-200 uppercase tracking-wider mb-1">Question</h3>
                  <div className="flex-1 flex items-center justify-center px-1">
                    <p
                      className={`font-bold leading-tight text-white ${getQuestionFontSize(currentQuestion.question)} line-clamp-2 max-h-[40px] overflow-hidden`}
                      style={{
                        lineHeight: '1.2',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        wordBreak: 'break-word',
                        hyphens: 'auto'
                      }}
                    >
                      {currentQuestion.question}
                    </p>
                  </div>
                </div>
              </div>

              {/* Answer Slots */}
              <div className="mb-2 h-[70px] flex items-center">
                <AnswerSlots
                  currentAnswer={currentQuestion.answer}
                  currentWord={currentWord}
                  isComplete={isComplete}
                />
              </div>

              {/* Game Circle */}
              <div className="flex-1 flex justify-center items-center min-h-0">
                <div className="relative">
                  {/* Outer glow ring */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-600 blur-lg opacity-15 scale-110 animate-pulse"></div>

                  {/* Circle */}
                  <div
                    ref={gameAreaRef}
                    className="relative bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 rounded-full shadow-xl cursor-crosshair overflow-visible touch-none border-2 border-white/30"
                    style={{
                      width: `${actualCircleSize}px`,
                      height: `${actualCircleSize}px`,
                      boxShadow: `
                        0 0 20px rgba(20, 184, 166, 0.3),
                        0 0 40px rgba(6, 182, 212, 0.15),
                        inset 0 2px 8px rgba(255, 255, 255, 0.15),
                        inset 0 -2px 8px rgba(0, 0, 0, 0.1)
                      `
                    }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerLeave}
                  >
                    {/* Inner rings */}
                    <div className="absolute inset-2 rounded-full border border-white/15 pointer-events-none"></div>
                    <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none"></div>

                    {/* Path */}
                    <PathDrawing
                      path={path}
                      isDrawing={isDrawing}
                      currentMousePos={currentMousePos}
                      gameAreaSize={actualCircleSize}
                    />

                    {/* Letters */}
                    {circleLetters.map((letter, index) => (
                      <CircleLetterComponent
                        key={index}
                        letter={letter}
                        isSelected={letter.isSelected}
                        isCorrect={letter.isCorrect}
                        onPointerEnter={handlePointerMove}
                        dynamicSize={dynamicLetterSize}
                        isComplete={isComplete}
                        style={{
                          left: letter.x - (dynamicLetterSize / 2),
                          top: letter.y - (dynamicLetterSize / 2),
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Custom CSS */}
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

        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default WordCollectorGame;
