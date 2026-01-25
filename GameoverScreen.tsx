
import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import {  Home, BarChart3 } from "lucide-react";
import GameReport from './GameReport'; // Import your GameReport component

interface QuestionAttempt {
  question: string;
  correctAnswer: string;
  userAnswer: string;
  isCorrect: boolean;
}

interface GeneralGameData {
  userId: string;
  gameId: string;
  score: number;
  questionAnswers?: QuestionAttempt[];
  timestamp: number;
}

interface GameOverScreenProps {
  score: number;
  gameCompleted: boolean;
  questionAttempts?: QuestionAttempt[];
  gameId?: string;
  userId?: string;
}

// Function to save game data to localStorage
const saveGameData = (data: GeneralGameData) => {
  try {
    const key = `generalGameData_${data.userId}_${data.timestamp}`;
    localStorage.setItem(key, JSON.stringify(data));
    console.log("Game data saved:", data);
  } catch (error) {
    console.error("Error saving game data:", error);
  }
};

// Function to get leaderboard data from localStorage
const getLeaderboardData = (gameId: string): GeneralGameData[] => {
  try {
    const results: GeneralGameData[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("generalGameData_")) continue;
      const item = localStorage.getItem(key);
      if (!item) continue;
      const data: GeneralGameData = JSON.parse(item);
      if (data.gameId === gameId && typeof data.score === "number") {
        results.push(data);
      }
    }
    results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    return results.slice(0, 10);
  } catch (error) {
    console.error("Error getting leaderboard data:", error);
    return [];
  }
};

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  score,
  gameCompleted,
  questionAttempts = [],
  gameId = "wordcollector",
  userId = `user${Math.floor(Math.random() * 10000)}`,
}) => {
  const [currentView, setCurrentView] = useState<'gameOver' | 'report'>('gameOver');
  const [leaderboardData, setLeaderboardData] = useState<GeneralGameData[]>([]);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 600);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 600);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const gameData: GeneralGameData = {
      userId,
      gameId,
      score,
      questionAnswers: questionAttempts,
      timestamp: Date.now()
    };
    saveGameData(gameData);
    setLeaderboardData(getLeaderboardData(gameId));
  }, [score, gameCompleted, questionAttempts, gameId, userId]);

  useEffect(() => {
    if (gameCompleted) {
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const colors = ['#FFD700', '#FF4500', '#FF69B4', '#00BFFF', '#9370DB', '#FFFFFF'];
      const defaults = { 
        startVelocity: 30, 
        spread: 360, 
        ticks: 60, 
        zIndex: 3000,
        colors: colors,
        gravity: 1,
        scalar: 1.2,
        drift: 0
      };
      const randomInRange = (min: number, max: number) =>
        Math.random() * (max - min) + min;
      const interval = window.setInterval(() => {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) {
          return clearInterval(interval);
        }
        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
          shapes: ['circle', 'square', 'star']
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
          shapes: ['circle', 'square', 'star']
        });
        confetti({
          ...defaults,
          particleCount: particleCount / 2,
          origin: { x: 0.5, y: Math.random() - 0.2 },
          shapes: ['circle', 'square', 'star']
        });
      }, 250);
    }
  }, [gameCompleted]);

  const handleShowReport = () => {
    setCurrentView('report');
  };

  const handleBackToLeaderboard = () => {
    setCurrentView('gameOver');
  };

  const handleCloseReport = () => {
    setCurrentView('gameOver');
  };

  const goHome = () => {
    window.location.reload();
  };

  const getPlayerName = (userId: string, index: number) => {
    if (userId.includes("user")) {
      const userNum = userId.replace("user", "");
      return `Player_${userNum}`;
    }
    return `Student${index + 1}`;
  };

  const isCurrentPlayer = (playerScore: number, playerUserId: string) => {
    return playerUserId === userId && playerScore === score;
  };

  const getAvatarSrc = (): string => {
    return "/assets/games/wordcollect/male-avatar.png";
  };

  const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
    if (e.currentTarget.src.includes("/assets/games/wordcollect/male-avatar.png")) {
      return;
    }
    e.currentTarget.src = "/assets/games/wordcollect/male-avatar.png";
  };

  if (currentView === 'report') {
    return (
      <GameReport 
        questionAttempts={questionAttempts}
        finalScore={score}
        onClose={handleCloseReport}
        onBackToLeaderboard={handleBackToLeaderboard}
      />
    );
  }

  const containerStyle: React.CSSProperties = {
    backgroundImage: "url(/assets/games/wordcollect/background.png)",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  };

  return (
    <div 
      className="fixed top-0 left-0 w-screen h-screen flex flex-col items-center justify-center z-[2000] backdrop-blur-md"
      style={containerStyle}
    >
      <div className="absolute inset-0 bg-green-400/20"></div>

      {/* Score Display - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <div className="bg-white/20 backdrop-blur-md p-3 rounded-xl shadow-lg border border-white/30 text-center min-w-[90px]">
          <div className="flex items-center justify-center">
            <img
              src="/assets/games/wordcollect/coin1.png"
              alt="Coin"
              className="w-10 h-10 mr-1"
              style={{
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
              }}
            />
            <span className="text-2xl font-black text-white drop-shadow-lg">{score}</span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div 
        className="relative z-10 flex flex-col items-center"
        style={{
          width: "100%",
          maxWidth: "500px",
          padding: isMobile ? "0 10px" : "0",
        }}
      >
        {/* SVG Background */}
        <svg
          viewBox="0 0 900 1200"
          className="w-full h-auto"
          style={{
            maxWidth: "500px",
          }}
          preserveAspectRatio="xMidYMid meet"
        >
          <rect
            x="50"
            y="40"
            width="800"
            height="1120"
            rx="40"
            fill="#F0A872"
          />
          <path
            d="M 90 130 Q 450 175 810 130 L 810 1110 Q 810 1135 785 1135 L 115 1135 Q 90 1135 90 1110 Z"
            fill="#FFDCB8"
          />
        </svg>

        {/* Content Overlay */}
        <div 
          className="absolute top-0 left-0 right-0"
          style={{ 
            padding: isMobile ? '16px' : '32px',
            width: '100%',
          }}
        >
          {/* Banner Image */}
          <div className="flex justify-center">
            <img
              src="/assets/games/wordcollect/leaderboard.png"
              alt="Leaderboard Banner"
              className="w-full h-auto drop-shadow-2xl"
              style={{
                maxHeight: isMobile ? "180px" : "670px",
                objectFit: "contain",
                marginTop: isMobile ? "-27px" : "-40px",
                marginBottom: isMobile ? "-12px" : "0px",
              }}
            />
          </div>

          {/* Leaderboard Container */}
          <div
            className="rounded-2xl opacity-90"
            style={{
              background: "linear-gradient(180deg, #D17836 0%, #B86A30 50%, #A0592A 100%)",
              boxShadow: `inset 0 -4px 0px rgba(125, 60, 10, 0.2)`,
              height: isMobile ? "365px" : "537px",
              marginTop: isMobile ? "12px" : "0px",
              marginLeft: isMobile ? "31.5px" : "22px",
              marginRight: isMobile ? "31.5px" : "22px",
              padding: isMobile ? "6px" : "8px",
            }}
          >
            {/* Scrollable Content */}
            <div
              className="h-full overflow-y-auto scrollbar-hidden"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: isMobile ? "5px" : "8px",
                padding: isMobile ? "0 3px" : "0",
              }}
            >
              {leaderboardData.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-white text-lg font-semibold">No scores recorded yet!</p>
                  <p className="text-white/80 text-sm">Be the first to play and set a high score.</p>
                </div>
              ) : (
                leaderboardData.map((player, index) => {
                  const rank = index + 1;
                  let rowStyle: React.CSSProperties = {};

                  if (rank === 1) {
                    rowStyle = {
                      background: "linear-gradient(90deg, #FDD95C 0%, #FDD95C 50%, #FDD95C 100%)",
                      boxShadow: "inset 0 -4px 2px #f7c820ff, inset 0 4px 8px #ddccbe",
                    };
                  } else if (rank === 2) {
                    rowStyle = {
                      background: "linear-gradient(90deg, #91ECF5 0%, #68E5F4 50%, #64E6F4 100%)",
                      boxShadow: "inset 0 -3px 8px rgba(16, 113, 249, 0.88), inset 0 -4px 0 #1071F9",
                    };
                  } else if (rank === 3) {
                    rowStyle = {
                      background: "linear-gradient(90deg, #ef4150 0%, #ef4150 50%, #ef4150 100%)",
                      boxShadow: "inset 0 -3px 8px rgba(213, 17, 17, 0.95), inset 0 -4px 0 #e40c0c",
                    };
                  } else {
                    rowStyle = {
                      background: "linear-gradient(90deg, #FAAB70 0%, #FAAB70 50%, #FAAB70 100%)",
                      boxShadow: "inset 0 -3px 0 #e40c0c88, inset 0 2px 8px #ddccbe",
                    };
                  }

                  return (
                    <div
                      key={`${player.userId}-${player.timestamp}`}
                      className="flex items-center shadow-md opacity-85 hover:opacity-100 transition-opacity duration-200 flex-shrink-0"
                      style={{
                        ...rowStyle,
                        minHeight: isMobile ? "40px" : "60px",
                        padding: isMobile ? "5px 6px" : "8px 12px",
                        borderRadius: isMobile ? "10px" : "12px",
                      }}
                    >
                      {/* Rank Medal */}
                      <div 
                        className="flex-shrink-0 flex items-center justify-center" 
                        style={{ 
                          width: isMobile ? "34px" : "64px",
                          height: isMobile ? "34px" : "64px",
                          marginRight: isMobile ? "3px" : "4px",
                        }}
                      >
                        {rank === 1 && (
                          <img
                            src="/assets/games/wordcollect/gold-trophy.png"
                            alt="Gold Trophy"
                            className="object-contain drop-shadow-lg"
                            style={{
                              width: isMobile ? "34px" : "64px",
                              height: isMobile ? "38px" : "72px",
                              filter: "drop-shadow(2px 3px 6px rgba(0, 0, 0, 0.4))",
                            }}
                          />
                        )}
                        {rank === 2 && (
                          <img
                            src="/assets/games/wordcollect/silver-trophy.png"
                            alt="Silver Trophy"
                            className="object-contain drop-shadow-lg"
                            style={{
                              width: isMobile ? "34px" : "64px",
                              height: isMobile ? "38px" : "72px",
                              filter: "drop-shadow(2px 3px 6px rgba(0, 0, 0, 0.4))",
                            }}
                          />
                        )}
                        {rank === 3 && (
                          <img
                            src="/assets/games/wordcollect/bronze-trophy.png"
                            alt="Bronze Trophy"
                            className="object-contain drop-shadow-lg"
                            style={{
                              width: isMobile ? "34px" : "64px",
                              height: isMobile ? "38px" : "72px",
                              filter: "drop-shadow(2px 3px 6px rgba(0, 0, 0, 0.4))",
                            }}
                          />
                        )}
                        {rank > 3 && (
                          <span
                            className="font-black text-amber-800"
                            style={{
                              fontSize: isMobile ? "20px" : "34px",
                            }}
                          >
                            {rank}
                          </span>
                        )}
                      </div>

                      {/* Avatar */}
                      <div 
                        className="flex-shrink-0"
                        style={{
                          marginRight: isMobile ? "4px" : "8px",
                        }}
                      >
                        <div
                          className="rounded-full flex items-center justify-center shadow-md border-2 border-white overflow-hidden"
                          style={{ 
                            backgroundColor: "#2C5282",
                            width: isMobile ? "26px" : "32px",
                            height: isMobile ? "26px" : "32px",
                          }}
                        >
                          <img
                            src={getAvatarSrc()}
                            alt="Avatar"
                            className="w-full h-full object-cover"
                            onError={handleAvatarError}
                          />
                        </div>
                      </div>

                      {/* Username */}
                      <div 
                        className="flex-grow min-w-0"
                        style={{
                          marginRight: isMobile ? "4px" : "8px",
                        }}
                      >
                        <p 
                          className="text-white font-bold tracking-wide drop-shadow-sm break-words"
                          style={{
                            fontSize: isMobile ? "11.5px" : "18px",
                            lineHeight: isMobile ? "1.2" : "1.3",
                          }}
                        >
                          {getPlayerName(player.userId, index)}
                        </p>
                        {isCurrentPlayer(player.score ?? 0, player.userId) && (
                          <span 
                            className="bg-emerald-600 text-white rounded-full font-bold inline-block"
                            style={{
                              fontSize: isMobile ? "7.5px" : "12px",
                              padding: isMobile ? "1px 6px" : "2px 8px",
                              marginTop: isMobile ? "1px" : "2px",
                            }}
                          >
                            You
                          </span>
                        )}
                      </div>

                      {/* Score with Coin */}
                      <div className="flex-shrink-0 relative">
                        <div 
                          className="flex items-center justify-center bg-black bg-opacity-30 rounded-2xl shadow-md"
                          style={{
                            height: isMobile ? "22px" : "32px",
                            paddingLeft: isMobile ? "22px" : "32px",
                            paddingRight: isMobile ? "6px" : "12px",
                          }}
                        >
                          <img
                            src="/assets/games/wordcollect/coin1.png"
                            alt="Coin"
                            className="absolute top-1/2 transform -translate-y-1/2 rounded-full shadow-sm"
                            style={{
                              left: isMobile ? "-4px" : "-8px",
                              width: isMobile ? "28px" : "40px",
                              height: isMobile ? "28px" : "40px",
                            }}
                          />
                          <span 
                            className="text-white font-black text-center drop-shadow-sm whitespace-nowrap"
                            style={{
                              fontSize: isMobile ? "10.5px" : "16px",
                            }}
                          >
                            {player.score?.toLocaleString() || "0"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div 
        className="flex justify-center z-10"
        style={{
          marginTop: isMobile ? "10px" : "24px",
          gap: isMobile ? "8px" : "16px",
        }}
      >
        <button
          onClick={goHome}
          className="flex items-center justify-center bg-[#a0522d] hover:bg-[#8b4513] text-[#f5e6ca] border-none font-bold rounded-md cursor-pointer transition-all duration-300 shadow-lg hover:scale-105"
          style={{
            padding: isMobile ? "8px 12px" : "12px 32px",
            fontSize: isMobile ? "12px" : "18px",
          }}
        >
          <Home 
            style={{
              width: isMobile ? "14px" : "24px",
              height: isMobile ? "14px" : "24px",
              marginRight: "4px",
            }}
          /> 
          Go Home
        </button>
        
        <button
          onClick={handleShowReport}
          className="flex items-center justify-center bg-[#a0522d] hover:bg-[#8b4513] text-[#f5e6ca] border-none font-bold rounded-md cursor-pointer transition-all duration-300 shadow-lg hover:scale-105"
          style={{
            padding: isMobile ? "8px 12px" : "12px 32px",
            fontSize: isMobile ? "12px" : "18px",
          }}
        >
          <BarChart3 
            style={{
              width: isMobile ? "14px" : "24px",
              height: isMobile ? "14px" : "24px",
              marginRight: "4px",
            }}
          /> 
          View Stats
        </button>
      </div>

      {/* Global Styles */}
      <style jsx global>{`
        /* Hide scrollbar for Chrome, Safari and Opera */
        .scrollbar-hidden::-webkit-scrollbar {
          display: none;
        }

        /* Hide scrollbar for IE, Edge and Firefox */
        .scrollbar-hidden {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }

        img[alt*="Trophy"] {
          border: none !important;
          background: transparent !important;
          box-shadow: none !important;
        }

        img[alt*="Trophy"]:hover {
          filter: drop-shadow(3px 4px 8px rgba(0, 0, 0, 0.6)) !important;
          transform: scale(1.05);
          transition: all 0.2s ease-in-out;
        }
      `}</style>
    </div>
  );
};
