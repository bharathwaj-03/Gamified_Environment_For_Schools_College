'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Question } from './types/game';

/* ───────── helpers ───────── */
function shuffle<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ───────── props ───────── */
interface QuestionPopupProps {
  question: Question | null;
  isVisible: boolean;
  onAnswer: (correct: boolean) => void;
  onClose: () => void;
}

export const QuestionPopup: React.FC<QuestionPopupProps> = ({
  question,
  isVisible,
  onAnswer,
}) => {
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [isDesktop, setIsDesktop] = useState(false);

  // Check if desktop on mount
  useEffect(() => {
    const checkDesktop = () => {
      setIsDesktop(window.matchMedia('(min-width: 1024px)').matches);
    };
    
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  /* UPDATED: memoise shuffled answers for new format */
  const answers = useMemo(
    () => question ? shuffle([...question.answers]) : [],
    [question],
  );

  // Reset states when question changes
  useEffect(() => {
    if (question) {
      setSelected(null);
      setShowResult(false);
      setHoveredIndex(0);
    }
  }, [question]);

  // Keyboard navigation for desktop only
  useEffect(() => {
    if (!isVisible || !isDesktop || selected || !question) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          setHoveredIndex(prev => 
            prev === 0 ? answers.length - 1 : prev - 1
          );
          break;
        case 'ArrowDown':
          e.preventDefault();
          setHoveredIndex(prev => 
            prev === answers.length - 1 ? 0 : prev + 1
          );
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (answers[hoveredIndex]) {
            handleClick(answers[hoveredIndex]);
          }
          break;
        case '1':
        case '2':
        case '3':
        case '4':
          e.preventDefault();
          const index = parseInt(e.key) - 1;
          if (index < answers.length && answers[index]) {
            setHoveredIndex(index);
            handleClick(answers[index]);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isDesktop, selected, answers, hoveredIndex, question]);

  const handleClick = (answer: string) => {
    if (selected || !question) return; // already answered or no question
    
    setSelected(answer);
    setShowResult(true);

    // UPDATED: Check against correctAnswer instead of question.a
    const correct = answer === question.correctAnswer;

    // Show result for longer on wrong answers so user can see correct answer
    setTimeout(() => {
      onAnswer(correct);
      setSelected(null);
      setShowResult(false);
    }, correct ? 1_000 : 2_500);
  };

  const handleMouseEnter = (idx: number) => {
    if (!selected && isDesktop) {
      setHoveredIndex(idx);
    }
  };

  if (!question || !isVisible) return null;

  return (
    <div className="question-popup show">
      {/* UPDATED: Use question.question instead of question.q */}
      <div className="question-text">{question.question}</div>

      <div className="answer-options">
        {answers.map((answer, idx) => (
          <button
            key={idx}
            className={
              showResult
                ? answer === question.correctAnswer  // UPDATED: Use correctAnswer
                  ? 'answer-btn correct'
                  : answer === selected
                  ? 'answer-btn wrong'
                  : 'answer-btn'
                : hoveredIndex === idx && !selected
                ? 'answer-btn hovered'
                : 'answer-btn'
            }
            onClick={() => handleClick(answer)}
            onMouseEnter={() => handleMouseEnter(idx)}
            disabled={!!selected}
          >
            {isDesktop && <span className="answer-number">{idx + 1}</span>}
            <span className="answer-text">{answer}</span>
          </button>
        ))}
      </div>
      
      {/* UPDATED: Show correct answer using correctAnswer field */}
      {showResult && selected !== question.correctAnswer && (
        <div style={{ 
          marginTop: '15px', 
          padding: '10px', 
          backgroundColor: 'rgba(76, 175, 80, 0.2)', 
          borderRadius: '8px',
          border: '1px solid #4caf50',
          fontSize: '0.9rem',
          color: '#4caf50'
        }}>
          <strong>Correct Answer:</strong> {question.correctAnswer}
        </div>
      )}

      {/* Desktop keyboard hints */}
      {isDesktop && (
        <div className="keyboard-hints">
          Use ↑↓ arrows or number keys (1-3) to navigate, Enter/Space to select
        </div>
      )}
    </div>
  );
};