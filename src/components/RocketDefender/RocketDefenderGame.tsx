import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createGameScene } from './GameScene';
import { useResponsiveGame } from './useResponsiveGame';
import TouchControls from './TouchControls';
import InstructionsModal from './InstructionsModal';
import axios from 'axios';
import { API_ROUTES } from '@/services/apiRoutes'; 

interface MCQ {
  question: string;
  choices: string[];
  correctAnswer: string;
}

interface TouchControlsType {
  moveLeft: () => void;
  moveRight: () => void;
  stopMoving: () => void;
  shoot: () => void;
  startGame: (scene: Phaser.Scene) => void;
}

interface GameConfig extends Phaser.Types.Core.GameConfig {
  parent?: string | HTMLElement | null;
}

const RocketDefenderGame: React.FC = () => {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);
  const touchControlsRef = useRef<TouchControlsType | null>(null);
  
  const searchParams = useSearchParams();
  const { dimensions, isMobile, isTablet, isDesktop } = useResponsiveGame();

  const [PhaserModule, setPhaserModule] = useState<typeof import('phaser') | null>(null);
  const [mcqs, setMcqs] = useState<MCQ[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameInitialized, setGameInitialized] = useState(false);
  const [gameType, setGameType] = useState<string>('space-shooter-quiz'); // ADD THIS STATE

  useEffect(() => {
    import('phaser').then(phaser => {
      setPhaserModule(phaser);
    });
  }, []);

  useEffect(() => {
    const fetchQuestions = async () => {
      const topic = searchParams.get('topic');
      const gameTypeParam = searchParams.get('gameType'); // GET GAME TYPE

      if (!topic || !gameTypeParam) {
        setError("Topic and/or gameType not found in URL.");
        setLoading(false);
        return;
      }

      setGameType(gameTypeParam); // SET GAME TYPE
      setLoading(true);
      setError(null);

      try {
        const response = await axios.get(API_ROUTES.GAME.GET_QUESTIONS, {
          params: {
            topic: topic,
            gameType: gameTypeParam
          }
        });
        
        const data = response.data;
        
        if (!data.questions || data.questions.length === 0) {
          throw new Error("No questions were found for this topic.");
        }
        
        setMcqs(data.questions);
        setShowInstructions(true);

      } catch (err) {
        const errorMessage = axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : (err as Error).message;
        setError(errorMessage || "An unknown error occurred while fetching questions.");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [searchParams]);

  useEffect(() => {
    if (!mcqs || !PhaserModule || phaserGameRef.current || dimensions.width === 0) {
      return;
    }

    if (phaserGameRef.current) {
      phaserGameRef.current.destroy(true);
      phaserGameRef.current = null;
    }

    // PASS GAMETYPE HERE - THIS IS THE CRITICAL FIX
    const gameScene = createGameScene(mcqs, dimensions.scale, isMobile, gameType);
    touchControlsRef.current = gameScene.touchControls;

    const config: GameConfig = {
      type: PhaserModule.AUTO,
      width: dimensions.width,
      height: dimensions.height,
      parent: gameRef.current,
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 300 * dimensions.scale },
          debug: false,
        },
      },
      scene: {
        preload: gameScene.preload,
        create: gameScene.create,
        update: gameScene.update,
      },
      scale: {
        mode: PhaserModule.Scale.FIT,
        autoCenter: PhaserModule.Scale.CENTER_BOTH,
      }
    };

    phaserGameRef.current = new PhaserModule.Game(config);
    setGameInitialized(true);

    return () => {
      if (phaserGameRef.current) {
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
        setGameInitialized(false);
      }
    };
  }, [mcqs, PhaserModule, dimensions, gameType]); // ADD GAMETYPE TO DEPENDENCIES

  useEffect(() => {
    if (gameStarted && touchControlsRef.current && phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.scenes[0];
      if (scene) {
        touchControlsRef.current.startGame(scene);
      }
    }
  }, [gameStarted]);

  const handleStartGame = () => {
    setShowInstructions(false);
    setGameStarted(true);
  };

  const getContainerStyles = () => {
    if (isMobile) {
      return {
        width: '100vw',
        height: '100vh',
        padding: '0',
        overflow: 'hidden'
      };
    } else if (isTablet) {
      return {
        width: '100vw',
        height: '100vh',
        padding: '10px',
        overflow: 'hidden'
      };
    } else {
      return {
        width: '100vw',
        height: '100vh',
        padding: '20px',
        overflow: 'hidden'
      };
    }
  };

  const containerStyles = getContainerStyles();
  
  if (loading) {
    return (
      <div 
        className="flex justify-center items-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white text-2xl font-bold"
        style={containerStyles}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
          <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem' }}>Loading Game...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div 
        className="flex flex-col gap-4 justify-center items-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-red-400 font-semibold"
        style={containerStyles}
      >
        <p style={{ fontSize: isMobile ? '1.1rem' : '1.25rem' }} className="text-center px-4">
          Error: {error}
        </p>
        <button 
          onClick={() => window.history.back()}
          className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          style={{ fontSize: isMobile ? '1rem' : '1.1rem' }}
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div 
      className="flex justify-center items-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900"
      style={containerStyles}
    >
      <InstructionsModal 
        onStartGame={handleStartGame}
        isVisible={showInstructions}
        isMobile={isMobile}
        isTablet={isTablet}
        gameWidth={dimensions.width}
        gameHeight={dimensions.height}
      />

      <div 
        ref={gameRef} 
        className="relative"
        style={{
          width: `${dimensions.containerWidth}px`,
          height: `${dimensions.containerHeight}px`,
          maxWidth: '100vw',
          maxHeight: '100vh'
        }}
      >
        {touchControlsRef.current && gameInitialized && (
          <TouchControls
            onMoveLeft={touchControlsRef.current.moveLeft}
            onMoveRight={touchControlsRef.current.moveRight}
            onStopMoving={touchControlsRef.current.stopMoving}
            onShoot={touchControlsRef.current.shoot}
            gameWidth={dimensions.width}
            gameHeight={dimensions.height}
            isMobile={isMobile}
            isTablet={isTablet}
            scale={dimensions.scale}
          />
        )}
        
        <div id="labels-container" className="absolute inset-0 pointer-events-none z-[100]" />
        
        <div
          id="question-card"
          className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-white/95 p-3 rounded-lg font-sans text-black text-center z-[200] shadow-lg"
          style={{
            width: `${Math.min(450 * dimensions.scale, dimensions.width * 0.9)}px`,
            fontSize: `${Math.max(12, 16 * dimensions.scale)}px`,
            top: `${Math.max(8, 10 * dimensions.scale)}px`,
            padding: `${Math.max(8, 12 * dimensions.scale)}px`,
          }}
        />
      </div>

      <style jsx>{`
        :global(.answer-label) {
          position: absolute;
          left: 50%;
          transform: translateX(-50%);
          display: inline-block;
          color: white;
          background-color: rgba(0, 0, 0, 0.8);
          padding: ${Math.max(4, 6 * dimensions.scale)}px ${Math.max(6, 10 * dimensions.scale)}px;
          border-radius: ${Math.max(4, 6 * dimensions.scale)}px;
          font-family: Arial, sans-serif;
          font-size: ${Math.max(10, 14 * dimensions.scale)}px;
          text-align: center;
          pointer-events: none;
          width: ${Math.max(120, 180 * dimensions.scale)}px;
          min-height: ${Math.max(18, 24 * dimensions.scale)}px;
          line-height: 1.2;
          word-wrap: break-word;
          overflow-wrap: break-word;
          hyphens: auto;
          box-sizing: border-box;
          border: 1px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }

        :global(body) {
          overflow: hidden;
          margin: 0;
          padding: 0;
        }

        :global(html) {
          overflow: hidden;
          margin: 0;
          padding: 0;
        }
      `}</style>
    </div>
  );
};

export default RocketDefenderGame;