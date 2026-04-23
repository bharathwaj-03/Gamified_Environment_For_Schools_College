'use client';

import React from 'react';

interface GameModalProps {
  isVisible: boolean;
  title: string;
  message: string;
  type: 'success' | 'failure' | '';
  onNextLevel?: () => void;
  onNewAdventure?: () => void;
  onClose: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({
  isVisible,
  title,
  message,
  type,
  onNextLevel,
  onNewAdventure,
  onClose,
}) => {
  if (!isVisible) return null;

  return (
    <div className={`modal ${isVisible ? 'show' : ''}`} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 className={`modal-title ${type}`}>{title}</h2>
        <p className="modal-message">{message}</p>
        <div className="modal-buttons">
          {onNextLevel && (
            <button className="btn" onClick={onNextLevel}>
              Next Level
            </button>
          )}
         
          
        </div>
      </div>
    </div>
  );
};