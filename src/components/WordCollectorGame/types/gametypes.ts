// types.ts
export interface Question {
  question: string;
  answer: string;
}

export interface CircleLetter {
  letter: string;
  x: number;
  y: number;
  angle: number;
  index: number;
  isSelected: boolean;
  isCorrect?: boolean;
}

export interface PathPoint {
  x: number;
  y: number;
  letterIndex?: number;
  isMousePosition?: boolean;
}

export enum GameState {
  INSTRUCTIONS = 'instructions',
  START_MENU = 'start_menu',
  PLAYING = 'playing',
  GAME_OVER = 'game_over'
}