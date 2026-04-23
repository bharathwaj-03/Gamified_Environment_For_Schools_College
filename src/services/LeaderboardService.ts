import API_ROUTES from './apiRoutes';

interface SubmitScorePayload {
  score: number;
  gameType: string;
  date?: Date;
  gameAttempts?: number;  // ✅ Optional - backend calculates
  totalScore?: number;    // ✅ Optional - backend calculates
  // ✅ REMOVED ecoPoints - backend returns globalEcoPoints
}

interface LeaderboardResponse {
  success: boolean;
  message: string;
  data?: {
    position: number;
    avgScore: number;
    bestScore: number;
    currentScore: number;
    totalScore: number;
    topThree: boolean;
    attemptNumber: number;
    globalEcoPoints: number;  // ✅ Changed from ecoPoints
  };
}

export const LeaderboardService = {
  /**
   * Submit game score to the leaderboard
   */
  submitScore: async (payload: SubmitScorePayload): Promise<LeaderboardResponse> => {
    try {
      const token = localStorage.getItem('authToken');
      const user = localStorage.getItem('user');
      
      if (!token || !user) {
        throw new Error('User not authenticated');
      }

      const userData = JSON.parse(user);
      
      const response = await fetch(API_ROUTES.LEADERBOARD.SUBMIT_SCORE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          score: payload.score,
          gameType: payload.gameType,
          date: payload.date || new Date(),
          // ✅ REMOVED gameAttempts, totalScore, ecoPoints - backend handles
          studentEmail: userData.email,
          studentName: userData.name,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit score');
      }

      return data;
    } catch (error) {
      console.error('Error submitting score:', error);
      throw error;
    }
  },

  /**
   * Get leaderboard for a specific game type
   */
  getLeaderboard: async (gameType?: string): Promise<LeaderboardResponse> => {
    try {
      const url = gameType 
        ? `${API_ROUTES.LEADERBOARD.GET_LEADERBOARD}?gameType=${gameType}`
        : API_ROUTES.LEADERBOARD.GET_LEADERBOARD;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch leaderboard');
      }

      return data;
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      throw error;
    }
  },

  /**
   * Get student's personal stats
   */
  getStudentStats: async (studentEmail: string): Promise<LeaderboardResponse> => {
    try {
      const response = await fetch(
        `${API_ROUTES.LEADERBOARD.GET_STUDENT_STATS}/${studentEmail}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch student stats');
      }

      return data;
    } catch (error) {
      console.error('Error fetching student stats:', error);
      throw error;
    }
  },

  /**
   * ✅ NEW: Quick globalEcoPoints fetch (for your returnSoon query)
   */
  getGlobalEcoPoints: async (email: string): Promise<{ globalEcoPoints: number }> => {
    try {
      const response = await fetch(
        `${API_ROUTES.LEADERBOARD.SUBMIT_SCORE}?email=${email}&returnSoon=true`,
        { method: 'POST' }
      );
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching globalEcoPoints:', error);
      throw error;
    }
  },
};

export default LeaderboardService;
