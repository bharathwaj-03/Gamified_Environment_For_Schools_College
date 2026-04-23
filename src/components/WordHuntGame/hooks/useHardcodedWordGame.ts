

// hooks/useHardcodedWordGame.ts
import { useState } from "react";

export interface QnA {
  question: string;
  answer: string;
}

export function useHardcodedWordGame(questions: QnA[]) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);

  const currentQnA: QnA = questions[currentIndex];

  const nextQuestion = () => {
    setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1));
  };

  const incrementScore = () => {
    setScore((prev) => prev + 1);
  };

  // Add reset function to reset all hook state
  const resetGame = () => {
    setCurrentIndex(0);
    setScore(0);
  };

  const isFinished = currentIndex >= questions.length - 1;

  return {
    currentQnA,
    nextQuestion,
    incrementScore,
    score,
    isFinished,
    currentIndex,
    resetGame, // Export the reset function
    totalQuestions: questions.length // Export total questions count
  };
}