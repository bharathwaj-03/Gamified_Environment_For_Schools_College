'use client';

import React, { useState, useEffect } from 'react';
import {
  Upload,
  Gamepad2,
  Rocket,
  Car,
  Loader2,
  BrainCog,
  Puzzle,
  SearchCode,
  Waypoints,
  Leaf,
  TreePine,
  Droplets,
  Recycle
} from 'lucide-react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { API_ROUTES } from '@/services/apiRoutes';

type GenerationType = 'topic' | 'materials';
type GameType = 'rockets-defender' | 'city-run' | 'mind-maze' | 'sliding-puzzle' | 'word-hunt' | 'word-collector';

interface Game {
  id: GameType;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgGradient: string;
}

const games: Game[] = [
  {
    id: 'rockets-defender',
    name: 'Eco Defender',
    description: 'Defend Earth from pollution while learning',
    icon: <Rocket className="w-8 h-8" />,
    color: 'text-emerald-400',
    bgGradient: 'from-emerald-500/20 to-teal-500/20',
  },
  {
    id: 'city-run',
    name: 'Green City Run',
    description: 'Run through eco-city and collect knowledge',
    icon: <Car className="w-8 h-8" />,
    color: 'text-green-400',
    bgGradient: 'from-green-500/20 to-lime-500/20',
  },
  {
    id: 'mind-maze',
    name: 'Eco Mind Maze',
    description: 'Navigate through environmental knowledge',
    icon: <BrainCog className="w-8 h-8" />,
    color: 'text-teal-400',
    bgGradient: 'from-teal-500/20 to-cyan-500/20',
  },
  {
    id: 'sliding-puzzle',
    name: 'Process Puzzle',
    description: 'Arrange eco-steps in correct sequence',
    icon: <Puzzle className="w-8 h-8" />,
    color: 'text-emerald-400',
    bgGradient: 'from-emerald-500/20 to-green-500/20',
  },
  {
    id: 'word-hunt',
    name: 'Eco Word Hunt',
    description: 'Find hidden environmental terms',
    icon: <SearchCode className="w-8 h-8" />,
    color: 'text-lime-400',
    bgGradient: 'from-lime-500/20 to-green-500/20',
  },
  {
    id: 'word-collector',
    name: 'Word Connector',
    description: 'Connect eco-terms precisely to win',
    icon: <Waypoints className="w-8 h-8" />,
    color: 'text-teal-400',
    bgGradient: 'from-teal-500/20 to-emerald-500/20',
  },
];

export default function StudyFetchArcade() {
  const [selectedGeneration, setSelectedGeneration] = useState<GenerationType>('topic');
  const [selectedGame, setSelectedGame] = useState<GameType | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userData, setUserData] = useState<{ name: string; email: string } | null>(null);

  const games_Mapping: Record<GameType, { options: number; questions?: number }> = {
    'rockets-defender': { options: 4, questions: 10 },
    'city-run': { options: 3, questions: 10 },
    'mind-maze': { options: 3, questions: 20 },
    'sliding-puzzle': { options: 0, questions: 0 },
    'word-hunt': { options: 0, questions: 10 },
    'word-collector': { options: 0, questions: 10 },
  };

  useEffect(() => {
    // Get user data from localStorage
    const user = localStorage.getItem('user');
    if (user) {
      const parsedUser = JSON.parse(user);
      setUserData({
        name: parsedUser.name,
        email: parsedUser.email
      });
    } else {
      // If no user found, redirect to login
      window.location.href = '/login';
    }
  }, []);

  const router = useRouter();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? []);
    setUploadedFiles((prev) => [...prev, ...files]);
  };

  const handleCreateGame = async (): Promise<void> => {
    if (!selectedGame || !userData) return;

    if (
      selectedGame !== 'rockets-defender' &&
      selectedGame !== 'city-run' &&
      selectedGame !== 'mind-maze' &&
      selectedGame !== 'sliding-puzzle' &&
      selectedGame !== 'word-hunt' &&
      selectedGame !== 'word-collector'
    ) {
      setError('This game is currently under development');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let gamePrompt = '';
      const topic = selectedGeneration === 'topic' ? topicInput.trim() : 'Environmental Knowledge';
      const num_of_options = games_Mapping[selectedGame].options;
      const num_of_questions = games_Mapping[selectedGame].questions;

      console.log('Creating game for topic:', topic);
      console.log('User:', userData);

      switch (selectedGame) {
        case 'rockets-defender':
        case 'city-run':
        case 'mind-maze':
          gamePrompt = `Generate exactly ${num_of_questions} MCQ questions and answers about ${topic}. 

IMPORTANT: Return ONLY a valid JSON array with no extra text, no markdown, no explanations. Format:
[
  {
    "question": "Your question here?",
    "choices": ["Option A","Option B",...],
    "correctAnswer": "Answer"
  }
]
Keep the question and answers short, don't provide any calculation/formula based questions.
Make sure each question has ${num_of_options} options and the correctAnswer matches one of them. Please again make sure each question has ${num_of_options} options.`;
          break;

        case 'word-hunt':
        case 'word-collector':
          gamePrompt = `Generate exactly ${num_of_questions} questions and answers about ${topic}.
Return ONLY a valid JSON array (no extra text, no markdown, no explanations).

Format strictly as:
[
  {
    "question": "Your question here?",
    "choices": [],
    "correctAnswer": "Answer"
  }
]

Rules:
Each question must include an empty "choices": [] array.
The Answer must be a single word "Please make sure Maximum of 15 letters per word for answers" and no spaces between characters.
None of the "correctAnswer" values should be "All of the above".
Output must be a clean JSON array with exactly ${num_of_questions} objects.`;
          break;

        case 'sliding-puzzle':
          gamePrompt = `You are to create a clear sequential process for the topic: "${topic}".
Generate exactly 8 steps that logically follow one another, as if you are personally designing the process.
Each step must be concise, in plain English, and describe a single action or stage.
IMPORTANT: Return ONLY a valid JSON object with no extra text, no markdown, no explanations.
Format:
{
  "steps": [
    "Step 1 here",
    "Step 2 here",
    "Step 3 here",
    "Step 4 here",
    "Step 5 here",
    "Step 6 here",
    "Step 7 here",
    "Step 8 here"
  ]
}
Rules: - Always generate exactly 8 steps (never fewer, never more).
- Each step must be a single sentence.
Don't provide any calculation/formula based steps.
- Do not include anything outside the JSON object.`;
          break;

        default:
          console.log('No game selected');
      }

      const prompt = gamePrompt;
      console.log(prompt);

      // Prepare request payload with user data
      const requestPayload = {
        prompt: prompt,
        topic: topic,
        gameType: selectedGame,
        studentName: userData.name,
        studentEmail: userData.email,
      };

      if (selectedGame !== 'sliding-puzzle') {
        const response = await axios.post(API_ROUTES.GAME.CREATE_QUESTIONS, requestPayload);
        const result = response.data;
        console.log('Game created successfully:', result);
      } else {
        const response = await axios.post(API_ROUTES.GAME.CREATE_PUZZLE_QUESTIONS, requestPayload);
        const result = response.data;
        console.log('Game created successfully:', result);
      }

      switch (selectedGame) {
        case 'rockets-defender':
          router.push(`../student/RocketDefender?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        case 'city-run':
          router.push(`../student/CityRun?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        case 'mind-maze':
          router.push(`../student/MindMazeGame?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        case 'sliding-puzzle':
          router.push(`../student/SlidingPuzzle?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        case 'word-hunt':
          router.push(`../student/WordHunt?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        case 'word-collector':
          router.push(`../student/WordCollector?topic=${encodeURIComponent(topic)}&gameType=${encodeURIComponent(selectedGame)}`);
          break;
        default:
          setError('Please select a game!');
      }
    } catch (err) {
      console.error('Error creating game:', err);

      let errorMessage = 'An unknown error occurred.';
      if (axios.isAxiosError(err) && err.response) {
        errorMessage = err.response.data?.error || err.response.data?.details || err.message;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isCreateDisabled = () => {
    if (loading) return true;
    if (!selectedGame) return true;
    if (!userData) return true;
    if (selectedGeneration === 'topic') return !topicInput.trim();
    return uploadedFiles.length === 0;
  };

  return (
    <main className="flex-1 overflow-y-auto bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Leaf className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-5xl font-bold text-emerald-900 dark:text-white">
              Learn Through
            </h1>
          </div>
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent">
              Interactive Eco-Games
            </span>
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-lg flex items-center justify-center gap-2">
            <TreePine className="w-5 h-5 text-emerald-600" />
            Transform environmental learning into an exciting adventure
            <Droplets className="w-5 h-5 text-teal-600" />
          </p>
          
          {/* User Welcome Banner */}
          {userData && (
            <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-full border border-emerald-300 dark:border-emerald-700">
              <Recycle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                Welcome, {userData.name}!
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="max-w-2xl mx-auto mb-6">
            <div className="bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 rounded-xl p-4">
              <p className="text-red-600 dark:text-red-400 text-center font-medium">{error}</p>
            </div>
          </div>
        )}

        {/* Generation Type Selection */}
        <div className="flex justify-center mb-8">
          <div className="bg-white dark:bg-slate-800/50 backdrop-blur-sm rounded-xl p-2 border border-emerald-200 dark:border-slate-700 shadow-lg">
            <button
              onClick={() => setSelectedGeneration('topic')}
              disabled={loading}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 ${
                selectedGeneration === 'topic'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                  : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700/50'
              }`}
            >
              🌱 Generate from Topic
            </button>
          </div>
        </div>

        {/* Topic Input */}
        <div className="mb-12">
          {selectedGeneration === 'topic' && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white dark:bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-emerald-200 dark:border-slate-700 shadow-lg">
                <label className="block text-emerald-900 dark:text-emerald-100 text-sm font-medium mb-3 flex items-center gap-2">
                  <Leaf className="w-4 h-4" />
                  Enter an environmental topic to generate games
                </label>
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  disabled={loading}
                  placeholder="e.g., Climate Change, Renewable Energy, Water Conservation..."
                  className="w-full px-4 py-3 bg-emerald-50 dark:bg-slate-900/50 border border-emerald-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 disabled:opacity-50"
                />
              </div>
            </div>
          )}
        </div>

        {/* Game Cards */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-emerald-900 dark:text-white text-center mb-8 flex items-center justify-center gap-2">
            <Gamepad2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            Choose Your Eco-Game
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {games.map((game) => (
              <div
                key={game.id}
                onClick={() => !loading && setSelectedGame(game.id)}
                className={`relative group cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                  selectedGame === game.id ? 'scale-105' : ''
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div
                  className={`bg-gradient-to-br ${game.bgGradient} backdrop-blur-sm rounded-xl p-6 border transition-all duration-300 bg-white dark:bg-slate-800/50 ${
                    selectedGame === game.id
                      ? 'border-emerald-500 shadow-xl shadow-emerald-500/25 ring-2 ring-emerald-500'
                      : 'border-emerald-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 shadow-md'
                  }`}
                >
                  <div className={`${game.color} mb-4 flex justify-center`}>
                    {game.icon}
                  </div>
                  <h3 className="text-slate-900 dark:text-white font-semibold text-lg text-center mb-2">
                    {game.name}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 text-sm text-center">
                    {game.description}
                  </p>
                  {selectedGame === game.id && (
                    <div className="absolute inset-0 bg-emerald-500/10 rounded-xl border-2 border-emerald-500 animate-pulse"></div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Create Button */}
        {selectedGame && (
          <div className="text-center">
            <button
              onClick={handleCreateGame}
              disabled={isCreateDisabled()}
              className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <Gamepad2 className="w-6 h-6" />
              )}
              {loading
                ? '🌱 Creating Eco-Game...'
                : `🎮 Create ${games.find((g) => g.id === selectedGame)?.name}`}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}