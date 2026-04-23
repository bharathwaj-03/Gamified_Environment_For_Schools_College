const BASE_URL = 'http://localhost:5000';

// API endpoints configuration
export const API_ROUTES = {
  // Game related endpoints
  GAME: {
    CREATE_QUESTIONS: `${BASE_URL}/api/questions`,
    GET_QUESTIONS: `${BASE_URL}/api/get-questions`,
    CREATE_PUZZLE_QUESTIONS: `${BASE_URL}/api/puzzles`,
    GET_PUZZLE_QUESTIONS: `${BASE_URL}/api/get-puzzles`,
  },
  
  // Leaderboard endpoints
  LEADERBOARD: {
    SUBMIT_SCORE: `${BASE_URL}/api/leaderboard/submit`,
    GET_LEADERBOARD: `${BASE_URL}/api/leaderboard`,
    GET_STUDENT_STATS: `${BASE_URL}/api/leaderboard/student`,
  },
} as const;

export default API_ROUTES;