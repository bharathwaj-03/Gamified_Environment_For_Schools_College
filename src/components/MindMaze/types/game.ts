export interface Question {
  question: string;
  answers: string[];
  correctAnswer: string;
}


export interface Subject {
  name: string;
  questions: Question[];
}

export interface GameData {
  [key: string]: Subject;
}

export interface Position {
  x: number;
  y: number;
}

export interface DifficultySettings {
  size: number;
  cellSize: number;
  gems: number;
  time: number;
  difficulty: string;
  color: string;
}

export interface GameState {
  currentSubject: Subject | null;
  currentLevel: number;
  mazeSize: number;
  cellSize: number;
  maze: number[][];
  explorerPos: Position;
  gems: Position[];
  inventory: { gems: number };
  visitedCells: Set<string>;
  gameRunning: boolean;
  timeLeft: number;
  totalScore: number;
  gemsRequired: number;
}