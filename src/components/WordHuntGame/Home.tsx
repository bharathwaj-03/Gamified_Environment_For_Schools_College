
//components/Home.tsx
"use client";

import React, { useState } from "react";
import WordGridGame from "./WordGridGame";
import { useSounds } from "./hooks/useSounds";
import styles from './Home.module.css';

export default function Home() {
  const [showInstructions, setShowInstructions] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Initialize sound effects
  const sounds = useSounds();

  const resetGame = () => {
    sounds.buttonClick();
    setIsTransitioning(true);
    
    // Add delay before showing instructions and hiding game
    setTimeout(() => {
      setShowInstructions(true);
      setGameStarted(false);
      setIsTransitioning(false);
    }, 500); // 500ms delay
  };

  const handleOkClick = () => {
    sounds.buttonClick();
    setIsTransitioning(true);
    
    // Add delay before hiding instructions
    setTimeout(() => {
      setShowInstructions(false);
      setIsTransitioning(false);
    }, 600); // 600ms delay to let user see the click feedback
  };

  const handleStartGame = () => {
    sounds.buttonClick();
    setIsTransitioning(true);
    
    // Add delay before starting the game
    setTimeout(() => {
      setGameStarted(true);
      setIsTransitioning(false);
    }, 800); // 800ms delay to build anticipation
  };

  return (
    <main className={styles.mainContainer}>
      <h1 className={styles.gameTitle}>Word Hunt Grid</h1>

      {showInstructions && (
        <div className={styles.instructionsContainer}>
          <h2 className={styles.instructionsTitle}>How to Play</h2>
          <ul className={styles.instructionsList}>
            <li>Read the question displayed.</li>
            <li>Click and drag the letters in the grid to select them in order.</li>
            <li>Form the answer by selecting the correct letters.</li>
            <li>You have to answer within the time limit or you will lose a life.</li>
            <li>Once you lose all your lives, the game will be over.</li>
            <li>Green highlights mean correct, red means incorrect.</li>
            <li>Try to get the highest score possible!</li>
          </ul>
          

          <button
  className={styles.btnPrimary}
  onClick={handleOkClick}
  disabled={isTransitioning}
  style={{
    opacity: isTransitioning ? 0.7 : 1,
    cursor: isTransitioning ? 'wait' : 'pointer'
  }}
    >
            {isTransitioning ? 'Loading...' : 'OK'}
          </button>
        </div>
      )}

      {!showInstructions && !gameStarted && (
        
<button
  className={styles.btnSuccess}
  onClick={handleStartGame}
  disabled={isTransitioning}
  style={{
    opacity: isTransitioning ? 0.7 : 1,
    cursor: isTransitioning ? 'wait' : 'pointer'
  }}
>

          {isTransitioning ? 'Starting Game...' : 'Start Game'}
        </button>
      )}

      {isTransitioning && !showInstructions && !gameStarted && (
        <div style={{
          textAlign: 'center',
          padding: '20px',
          fontSize: '18px',
          color: '#666'
        }}>
          🎮 Loading Game...
        </div>
      )}

      {gameStarted && !showInstructions && (
        <WordGridGame onGameReset={resetGame} />
      )}
    </main>
  );
}