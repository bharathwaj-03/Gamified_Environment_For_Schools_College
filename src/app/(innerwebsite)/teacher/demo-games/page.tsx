'use client';

import { useState, useRef } from 'react';
import { 
  Play, 
  Pause, 
  Maximize, 
  Volume2, 
  VolumeX,
  Gamepad2,
  Leaf 
} from 'lucide-react';
import { Rocket, Car, BrainCog, Puzzle, SearchCode, Waypoints } from 'lucide-react';

const games = [
  {
    id: 'rockets-defender',
    name: 'Eco Defender',
    video: '/videos/rockets-defender.mp4',
    description: 'Defend Earth from pollution while learning',
    icon: <Rocket className="w-8 h-8" />,
    color: 'text-emerald-400',
    bgGradient: 'from-emerald-500/20 to-teal-500/20',
  },
  {
    id: 'city-run',
    name: 'Green City Run',
    video: '/videos/city-run.mp4',
    description: 'Run through eco-city and collect knowledge',
    icon: <Car className="w-8 h-8" />,
    color: 'text-green-400',
    bgGradient: 'from-green-500/20 to-lime-500/20',
  },
  {
    id: 'mind-maze',
    name: 'Eco Mind Maze',
    video: '/videos/mind-maze.mp4',
    description: 'Navigate through environmental knowledge',
    icon: <BrainCog className="w-8 h-8" />,
    color: 'text-teal-400',
    bgGradient: 'from-teal-500/20 to-cyan-500/20',
  },
  {
    id: 'sliding-puzzle',
    name: 'Process Puzzle',
    video: '/videos/sliding-puzzle.mp4',
    description: 'Arrange eco-steps in correct sequence',
    icon: <Puzzle className="w-8 h-8" />,
    color: 'text-emerald-400',
    bgGradient: 'from-emerald-500/20 to-green-500/20',
  },
  {
    id: 'word-hunt',
    name: 'Eco Word Hunt',
    video: '/videos/word-hunt.mp4',
    description: 'Find hidden environmental terms',
    icon: <SearchCode className="w-8 h-8" />,
    color: 'text-lime-400',
    bgGradient: 'from-lime-500/20 to-green-500/20',
  },
  {
    id: 'word-collector',
    name: 'Word Connector',
    video: '/videos/word-collector.mp4',
    description: 'Connect eco-terms precisely to win',
    icon: <Waypoints className="w-8 h-8" />,
    color: 'text-teal-400',
    bgGradient: 'from-teal-500/20 to-emerald-500/20',
  }
];

function VideoPlayer({ game }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current?.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative group cursor-pointer transition-all duration-300 transform hover:scale-105">
      {/* ✅ REMOVED loading condition - now always interactive */}
      <div className={`bg-gradient-to-br ${game.bgGradient} backdrop-blur-sm rounded-xl p-6 border transition-all duration-300 bg-white dark:bg-slate-800/50 border-emerald-200 dark:border-slate-700 shadow-md hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-xl`}>
        <div className={`${game.color} mb-4 flex justify-center`}>
          {game.icon}
        </div>
        <h3 className="text-slate-900 dark:text-white font-semibold text-lg text-center mb-2">
          {game.name}
        </h3>
        <p className="text-slate-600 dark:text-slate-300 text-sm text-center mb-4">
          {game.description}
        </p>

        <div className="relative bg-black rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            src={game.video}
            className="w-full aspect-video"
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
          />

          {/* Video Controls - hover overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 mb-3 bg-white/30 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:rounded-full"
              style={{
                background: `linear-gradient(to right, #10b981 0%, #10b981 ${(currentTime / duration) * 100}%, rgba(255,255,255,0.3) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.3) 100%)`
              }}
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePlay}
                  className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center transition-all duration-200 shadow-lg"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 text-white" />
                  ) : (
                    <Play className="w-5 h-5 text-white ml-0.5" />
                  )}
                </button>
                <button
                  onClick={toggleMute}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all duration-200"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-white" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-white" />
                  )}
                </button>
                <span className="text-white text-sm font-medium min-w-[70px]">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <button
                onClick={toggleFullscreen}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all duration-200"
              >
                <Maximize className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>

          {/* Play button overlay */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
              <button
                onClick={togglePlay}
                className="w-16 h-16 rounded-full bg-emerald-600/90 hover:bg-emerald-700 flex items-center justify-center transition-all duration-200 shadow-2xl hover:scale-110"
              >
                <Play className="w-6 h-6 text-white ml-1" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export default function DemoGamesPage() {
  return (
    <main className="flex-1 overflow-y-auto bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header - EXACT Arcade Style */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Leaf className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-5xl font-bold text-emerald-900 dark:text-white">
              Game Demonstrations
            </h1>
          </div>
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent">
              Watch & Learn
            </span>
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-lg flex items-center justify-center gap-2">
            <Gamepad2 className="w-5 h-5 text-emerald-600" />
            Preview all environmental education games in action
          </p>
        </div>

        {/* Game Cards Grid - EXACT Arcade Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {games.map((game) => (
            <VideoPlayer key={game.id} game={game} />
          ))}
        </div>
      </div>
    </main>
  );
}
