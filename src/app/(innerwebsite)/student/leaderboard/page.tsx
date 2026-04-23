'use client';

import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  Crown, 
  Leaf, 
  Gamepad2, 
  Loader2,
  ChevronDown,
  ChevronUp 
} from 'lucide-react';
import axios from 'axios';

interface LeaderboardEntry {
  positionOnLeaderboard: number;
  studentName: string;
  studentEmail: string;
  bestScore: number;
  totalScore: number;
  totalEcoPoints: number;
  globalEcoPoints: number;
  gamesPlayed: number;
  gameType: string;
  topThree: boolean;
}

interface LeaderboardData {
  [gameType: string]: LeaderboardEntry[];
  master: LeaderboardEntry[];
}

const gameConfig = {
  'rockets-defender': { name: 'Eco Defender', color: 'from-emerald-500 to-teal-500', icon: '🚀' },
  'city-run': { name: 'Green City Run', color: 'from-green-500 to-lime-500', icon: '🏃‍♂️' },
  'mind-maze': { name: 'Eco Mind Maze', color: 'from-teal-500 to-cyan-500', icon: '🧠' },
  'sliding-puzzle': { name: 'Process Puzzle', color: 'from-emerald-500 to-green-500', icon: '🧩' },
  'word-hunt': { name: 'Eco Word Hunt', color: 'from-lime-500 to-green-500', icon: '🔍' },
  'word-collector': { name: 'Word Connector', color: 'from-teal-500 to-emerald-500', icon: '🔗' },
};

export default function LeaderboardPage() {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string } | null>(null);
  const [expandedGames, setExpandedGames] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchLeaderboardData();
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = () => {
    const user = localStorage.getItem('user');
    if (user) {
      const parsedUser = JSON.parse(user);
      setCurrentUser({
        name: parsedUser.name,
        email: parsedUser.email
      });
    }
  };

  const fetchLeaderboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch ALL leaderboard data
      const response = await axios.get('http://localhost:5000/api/leaderboard');
      const rawData = response.data.data;
      console.log('✅ Raw API data:', rawData.slice(0, 3));

      // ✅ GROUP BY GAME TYPE - PRESERVE backend positions (NO RESORTING!)
      const groupedData: { [key: string]: LeaderboardEntry[] } = {};
      
      rawData.forEach((entry: any) => {
        const gameType = entry.gameType;
        if (!groupedData[gameType]) {
          groupedData[gameType] = [];
        }
        groupedData[gameType].push({
          positionOnLeaderboard: entry.positionOnLeaderboard || entry.position || 999,
          studentName: entry.studentName,
          studentEmail: `${entry.studentEmail}_${gameType}`, // ✅ FIXED: UNIQUE KEYS
          bestScore: entry.bestScore || 0,
          totalScore: entry.totalScore || 0,
          totalEcoPoints: entry.globalEcoPoints || entry.totalEcoPoints || 0,
          globalEcoPoints: entry.globalEcoPoints || entry.totalEcoPoints || 0,
          gamesPlayed: entry.gamesPlayed || 0,
          gameType,
          topThree: entry.topThree || false
        });
      });

      // ✅ MASTER LEADERBOARD: TOTAL SCORE ACROSS ALL GAMES
      const masterMap: { [email: string]: LeaderboardEntry } = {};
      rawData.forEach((entry: any) => {
        const email = entry.studentEmail;
        if (!masterMap[email]) {
          masterMap[email] = {
            positionOnLeaderboard: 999,
            studentName: entry.studentName,
            studentEmail: email,  // ✅ UNIQUE for master
            bestScore: 0,
            totalScore: 0,        // ✅ WILL SUM ALL GAMES
            totalEcoPoints: 0,
            globalEcoPoints: entry.globalEcoPoints || 0,
            gamesPlayed: 0,
            gameType: 'master',
            topThree: false
          };
        } else {
          // ✅ ACCUMULATE totalScore across ALL games
          masterMap[email].totalScore += entry.totalScore || 0;
          masterMap[email].totalEcoPoints += entry.globalEcoPoints || 0;
          masterMap[email].gamesPlayed += 1;
        }
      });

      // ✅ SORT MASTER BY totalScore DESCENDING (HIGHEST FIRST)
      const masterArray = Object.values(masterMap)
        .sort((a: LeaderboardEntry, b: LeaderboardEntry) => 
          b.totalScore - a.totalScore  // ✅ TOTAL SCORE ONLY!
        )
        .map((entry: LeaderboardEntry, index: number) => ({
          ...entry,
          positionOnLeaderboard: index + 1,
          topThree: index < 3
        }));

      console.log('✅ MASTER (totalScore):', masterArray.slice(0, 5));
      console.log('✅ Games grouped:', Object.keys(groupedData));

      setLeaderboardData({ ...groupedData, master: masterArray });
      
    } catch (err: any) {
      console.error('❌ Leaderboard fetch failed:', err);
      setError(err.response?.data?.message || 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const toggleGameSection = (gameType: string) => {
    const newExpanded = new Set(expandedGames);
    if (newExpanded.has(gameType)) {
      newExpanded.delete(gameType);
    } else {
      newExpanded.add(gameType);
    }
    setExpandedGames(newExpanded);
  };

  const isCurrentUser = (prefixedEmail: string) => {
    return currentUser && prefixedEmail.startsWith(currentUser.email);
  };

  const getDisplayRank = (entry: LeaderboardEntry) => {
  
    if (entry.topThree && entry.gameType !== 'master') {
        console.log('Entry for rank display:', entry.studentEmail, entry.positionOnLeaderboard, entry.gameType);
      return ['🥇', '🥈', '🥉'][entry.positionOnLeaderboard - 1];
    }
      console.log('Entry for rank display outside..:', entry.studentEmail, entry.positionOnLeaderboard, entry.gameType);
    return `#${entry.positionOnLeaderboard}`;
  };

  if (loading) {
    return (
      <main className="flex-1 overflow-y-auto bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 p-6 min-h-screen">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center py-20">
          <Loader2 className="w-16 h-16 text-emerald-600 dark:text-emerald-400 animate-spin mb-6" />
          <h2 className="text-2xl font-bold text-emerald-900 dark:text-white">Loading Leaderboards</h2>
          <p className="text-emerald-600 dark:text-emerald-400 mt-2">Fetching eco-warrior rankings...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 p-6 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Trophy className="w-16 h-16 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-6xl font-bold bg-gradient-to-r from-emerald-900 via-teal-900 to-green-900 dark:from-white dark:to-emerald-100 bg-clip-text text-transparent">
              Eco Leaderboards
            </h1>
          </div>
          <h2 className="text-3xl font-bold mb-4">
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent">
              🌿 Top Eco-Warriors Ranked
            </span>
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-xl">
            Master ranked by total score • Games ranked by backend positions
          </p>
          
          {currentUser && (
            <div className="mt-8 inline-flex items-center gap-3 px-6 py-3 bg-emerald-100 dark:bg-emerald-900/40 rounded-2xl border-2 border-emerald-300 dark:border-emerald-600 shadow-lg">
              <Crown className="w-6 h-6 text-emerald-600" />
              <span className="text-lg font-semibold text-emerald-800 dark:text-emerald-200">
                👋 Hi, {currentUser.name}! Find yourself below!
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="max-w-3xl mx-auto mb-12">
            <div className="bg-red-500/10 dark:bg-red-500/20 border-2 border-red-500/30 rounded-2xl p-8 text-center">
              <p className="text-red-600 dark:text-red-400 text-lg font-semibold mb-2">{error}</p>
              <button
                onClick={fetchLeaderboardData}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
              >
                🔄 Refresh Leaderboard
              </button>
            </div>
          </div>
        )}

        {/* ✅ MASTER LEADERBOARD - TOTAL SCORE */}
        <div className="mb-20">
          <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl rounded-3xl p-8 border-2 border-emerald-200 dark:border-slate-700 shadow-2xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-2xl">
                <Crown className="w-10 h-10 text-gray-900" />
              </div>
              <div>
                <h3 className="text-3xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
                  🏆 MASTER LEADERBOARD
                </h3>
                <p className="text-emerald-600 dark:text-emerald-400 text-lg font-semibold">
                  Total Score Across All Games <span className="text-sm">(Highest Score Wins)</span>
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 font-semibold text-sm uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-gradient-to-r from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/50 p-4 rounded-xl border mb-4">
                <div className="text-center lg:text-left">🏅 Rank</div>
                <div className="text-center">👤 Student</div>
                <div className="text-center lg:text-right">📊 Total Score</div>
                <div className="text-center lg:text-right">🌱 Eco Points</div>
                <div className="text-center lg:text-right">🎮 Games</div>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {leaderboardData.master.slice(0, 20).map((entry) => (
                  <div
                    key={entry.studentEmail}
                    className={`grid grid-cols-1 lg:grid-cols-5 gap-4 items-center p-4 rounded-xl border transition-all duration-300 hover:shadow-lg group ${
                      entry.topThree
                        ? 'bg-gradient-to-r from-yellow-400/20 to-orange-400/20 border-yellow-400/50 shadow-2xl shadow-yellow-500/25'
                        : isCurrentUser(entry.studentEmail)
                        ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-emerald-500/50 shadow-2xl shadow-emerald-500/25 ring-2 ring-emerald-500/50 animate-pulse'
                        : Math.random() > 0.5
                        ? 'bg-white/70 dark:bg-slate-700/50 hover:bg-emerald-50 dark:hover:bg-slate-800/70'
                        : 'bg-emerald-50/50 dark:bg-slate-800/30 hover:bg-emerald-100/50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <div className="text-center lg:text-left font-bold text-xl">
                      {entry.topThree ? ['🥇', '🥈', '🥉'][entry.positionOnLeaderboard - 1] : `#${entry.positionOnLeaderboard}`}
                    </div>
                    <div className="text-center font-semibold text-lg truncate px-2">
                      {entry.studentName}
                      {isCurrentUser(entry.studentEmail) && (
                        <span className="ml-2 inline-block w-3 h-3 bg-emerald-500 rounded-full animate-ping"></span>
                      )}
                    </div>
                    <div className="text-center lg:text-right font-bold text-2xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      {entry.totalScore.toLocaleString()}
                    </div>
                    <div className="text-center lg:text-right font-bold text-xl text-emerald-500">
                      {entry.globalEcoPoints.toLocaleString()}
                    </div>
                    <div className="text-center lg:text-right font-semibold text-lg text-slate-600">
                      {entry.gamesPlayed}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ✅ GAME LEADERBOARDS - BACKEND POSITIONS */}
        <div>
          <h3 className="text-3xl font-bold text-emerald-900 dark:text-white text-center mb-12 flex items-center justify-center gap-4">
            <Gamepad2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
            Game Leaderboards
          </h3>

          {Object.entries(leaderboardData).map(([gameType, entries]) => {
            if (gameType === 'master' || entries.length === 0) return null;

            const config = gameConfig[gameType as keyof typeof gameConfig];

            return (
              <div key={gameType} className="mb-12">
                <div
                  className={`bg-gradient-to-br ${config.color}/20 backdrop-blur-xl rounded-3xl p-8 border-2 border-emerald-200 dark:border-slate-700 shadow-2xl cursor-pointer transition-all hover:shadow-3xl hover:scale-[1.02] ${
                    expandedGames.has(gameType) ? 'ring-4 ring-emerald-500/30 shadow-emerald-500/25' : ''
                  }`}
                  onClick={() => toggleGameSection(gameType)}
                >
                  <div className="flex items-center gap-6 mb-6">
                    <div className={`w-20 h-20 bg-gradient-to-br ${config.color} rounded-2xl flex items-center justify-center shadow-2xl`}>
                      <span className="text-2xl">{config.icon}</span>
                    </div>
                    <div>
                      <h4 className="text-2xl font-bold bg-gradient-to-r ${config.color} bg-clip-text text-transparent">
                        {config.name}
                      </h4>
                      <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {entries.length} Players | Backend Official Rankings
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-8 h-8 text-emerald-600 ml-auto transition-transform duration-300 ${
                        expandedGames.has(gameType) ? 'rotate-180' : ''
                      }`}
                    />
                  </div>

                  {expandedGames.has(gameType) && (
                    <div className="mt-8">
                      <div className="overflow-x-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 font-semibold text-sm uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-gradient-to-r from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/50 p-4 rounded-xl border mb-4">
                          <div className="text-center lg:text-left">🏅 Backend Rank</div>
                          <div className="text-center">👤 Student</div>
                          <div className="text-center lg:text-right">📊 Score</div>
                          <div className="text-center lg:text-right">🌱 Eco Points</div>
                        </div>
                        <div className="space-y-3 max-h-80 overflow-y-auto">
                          {entries.slice(0, 15).map((entry,index) => {
                            const cleanEmail = entry.studentEmail.split('_')[0];
                            const cleanName = entry.studentName.split('_')[0];
               
                            
                            return (
                              <div
                              key={`${entry.studentEmail}-${entry.gameType}-${index}`}  // ✅ PERFECTLY UNIQUE
                                className={`grid grid-cols-1 lg:grid-cols-4 gap-4 items-center p-4 rounded-xl border transition-all duration-300 hover:shadow-lg group ${
                                  entry.topThree
                                    ? 'bg-gradient-to-r from-yellow-400/20 to-orange-400/20 border-yellow-400/50 shadow-2xl shadow-yellow-500/25'
                                    : isCurrentUser(entry.studentEmail)
                                    ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-emerald-500/50 shadow-2xl shadow-emerald-500/25 ring-2 ring-emerald-500/50 animate-pulse'
                                    : Math.random() > 0.5
                                    ? 'bg-white/70 dark:bg-slate-700/50 hover:bg-emerald-50 dark:hover:bg-slate-800/70'
                                    : 'bg-emerald-50/50 dark:bg-slate-800/30 hover:bg-emerald-100/50 dark:hover:bg-slate-700/50'
                                }`}
                              >
                                {/* <div className="text-center lg:text-left font-bold text-xl">
                                  {`#${entry.positionOnLeaderboard}`}
                                </div> */}
                                <div className="text-center lg:text-left font-bold text-xl">
                                  {getDisplayRank(entry)}
                                </div>
                                <div className="text-center font-semibold text-lg truncate px-2">
                                  {cleanName}
                                  {isCurrentUser(entry.studentEmail) && (
                                    <span className="ml-2 inline-block w-3 h-3 bg-emerald-500 rounded-full animate-ping"></span>
                                  )}
                                </div>
                                <div className="text-center lg:text-right font-bold text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                                  {entry.totalScore.toLocaleString()}
                                </div>
                                <div className="text-center lg:text-right font-bold text-xl text-emerald-500">
                                  {entry.globalEcoPoints.toLocaleString()}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
