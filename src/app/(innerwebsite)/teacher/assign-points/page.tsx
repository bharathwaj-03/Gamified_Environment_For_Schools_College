'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Crown, 
  Loader2, 
  Save, 
  CheckCircle,
  Leaf,
  Gamepad2,
  Calendar,
  Clock,
  AlertCircle
} from 'lucide-react';

interface LeaderboardEntry {
  positionOnLeaderboard: number;
  studentName: string;
  studentEmail: string;
  totalScore: number;
  globalEcoPoints: number;
  topThree: boolean;
}

export default function AssignPointsPage() {
  const [masterLeaderboard, setMasterLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ecoPoints, setEcoPoints] = useState<{ [email: string]: number }>({});
  
  // ✅ NEW: One-week restriction states
  const [canAssign, setCanAssign] = useState(true);
  const [lastAssignedDate, setLastAssignedDate] = useState<Date | null>(null);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [nextAssignmentDate, setNextAssignmentDate] = useState<Date | null>(null);

  useEffect(() => {
    fetchLeaderboard();
    checkAssignmentEligibility();
  }, []);

  // ✅ NEW: Check if teacher can assign points
  const checkAssignmentEligibility = async () => {
    try {
      const user = localStorage.getItem('user');
      if (!user) return;

      const teacherData = JSON.parse(user);
      const response = await axios.get(
        `http://localhost:5000/api/teacher/can-assign-ecopoints/${teacherData.email}`
      );

      if (response.data.success) {
        setCanAssign(response.data.canAssign);
        setLastAssignedDate(
          response.data.lastAssignedDate ? new Date(response.data.lastAssignedDate) : null
        );
        setDaysRemaining(response.data.daysRemaining || 0);
        setNextAssignmentDate(
          response.data.nextAssignmentDate ? new Date(response.data.nextAssignmentDate) : null
        );
      }
    } catch (err) {
      console.error('Failed to check assignment eligibility:', err);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/leaderboard');
      const rawData = response.data.data;

      const masterData = {};
      rawData.forEach((entry) => {
        if (!masterData[entry.studentEmail]) {
          masterData[entry.studentEmail] = {
            studentName: entry.studentName,
            studentEmail: entry.studentEmail,
            totalScore: 0,
            globalEcoPoints: entry.globalEcoPoints || 0
          };
        }
        masterData[entry.studentEmail].totalScore += entry.totalScore || 0;
      });

      const masterArray = Object.values(masterData)
        .sort((a, b) => b.totalScore - a.totalScore)
        .map((entry, index) => ({
          ...entry,
          positionOnLeaderboard: index + 1,
          topThree: index < 3
        }));

      setMasterLeaderboard(masterArray);
    } catch (err) {
      setError('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const handlePointsChange = (email, value, rank) => {
    if (!canAssign) return; // ✅ Block if not eligible
    
    const numValue = parseInt(value) || 0;
    let max = 0;
    if (rank === 1) max = 30;
    else if (rank === 2) max = 20;
    else if (rank === 3) max = 10;

    if (numValue < 0 || numValue > max) return;
    setEcoPoints({ ...ecoPoints, [email]: numValue });
  };

  const handleSavePoints = async () => {
    if (!canAssign) {
      setError(`You can only assign eco points once per week. Please wait ${daysRemaining} more day(s).`);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(false);

      const user = localStorage.getItem('user');
      if (!user) {
        setError('Teacher not logged in');
        return;
      }

      const teacherData = JSON.parse(user);
      const updates = Object.entries(ecoPoints)
        .filter(([_, points]) => points > 0)
        .map(([email, points]) => ({
          studentEmail: email,
          pointsAssigned: points
        }));

      if (updates.length === 0) {
        setError('Please assign at least one eco point');
        return;
      }

      const response = await axios.post('http://localhost:5000/api/teacher/assign-ecopoints', {
        teacherEmail: teacherData.email,
        assignments: updates
      });

      setSuccess(true);
      setEcoPoints({});
      
      // ✅ Update restriction states
      setCanAssign(false);
      setLastAssignedDate(new Date());
      setDaysRemaining(7);
      setNextAssignmentDate(response.data.nextAssignmentDate ? new Date(response.data.nextAssignmentDate) : null);
      
      await fetchLeaderboard();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign eco points');
    } finally {
      setSaving(false);
    }
  };

  const getMaxPoints = (rank) => {
    if (rank === 1) return 30;
    if (rank === 2) return 20;
    if (rank === 3) return 10;
    return 0;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900">
        <Loader2 className="w-16 h-16 text-emerald-600 animate-spin" />
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Leaf className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-5xl font-bold text-emerald-900 dark:text-white">
              Assign Eco Points
            </h1>
          </div>
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent">
              Reward Top Performers
            </span>
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-lg flex items-center justify-center gap-2">
            <Gamepad2 className="w-5 h-5 text-emerald-600" />
            Award bonus points to top 3 students (1st: 20-30, 2nd: 10-20, 3rd: 1-10)
          </p>
        </div>

        {/* ✅ NEW: Last Assignment Date Banner */}
        {lastAssignedDate && (
          <div className={`max-w-2xl mx-auto mb-6 ${canAssign ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'} backdrop-blur-sm border-2 rounded-2xl p-6`}>
            <div className="flex items-start gap-4">
              {canAssign ? (
                <CheckCircle className="w-8 h-8 text-emerald-600 flex-shrink-0 mt-1" />
              ) : (
                <Clock className="w-8 h-8 text-amber-600 flex-shrink-0 mt-1 animate-pulse" />
              )}
              <div className="flex-1">
                <h3 className={`font-bold text-lg mb-2 ${canAssign ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}`}>
                  {canAssign ? '✅ Ready to Assign!' : '⏳ Assignment Locked'}
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-600" />
                    <span className="text-slate-700 dark:text-slate-300">
                      <strong>Last Assigned:</strong> {formatDate(lastAssignedDate)}
                    </span>
                  </div>
                  {!canAssign && nextAssignmentDate && (
                    <>
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        <span className="text-amber-700 dark:text-amber-300">
                          <strong>Days Remaining:</strong> {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-600" />
                        <span className="text-slate-700 dark:text-slate-300">
                          <strong>Next Available:</strong> {formatDate(nextAssignmentDate)}
                        </span>
                      </div>
                    </>
                  )}
                  {canAssign && (
                    <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                      You can now assign eco points to top 3 students!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ✅ RESTRICTION WARNING */}
        {!canAssign && (
          <div className="max-w-2xl mx-auto mb-6">
            <div className="bg-red-500/10 dark:bg-red-500/20 border-2 border-red-500/30 rounded-xl p-4 flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
              <p className="text-red-600 dark:text-red-400 font-medium">
                Eco points can only be assigned once per week. You'll be able to assign again in {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="max-w-2xl mx-auto mb-6">
            <div className="bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 rounded-xl p-4">
              <p className="text-red-600 dark:text-red-400 text-center font-medium">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="max-w-2xl mx-auto mb-6">
            <div className="bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Eco points assigned successfully!</span>
            </div>
          </div>
        )}

        {/* Top 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {masterLeaderboard.slice(0, 3).map((entry, index) => {
            const rank = index + 1;
            const maxPoints = getMaxPoints(rank);
            const medal = ['🥇', '🥈', '🥉'][index];

            return (
              <div key={entry.studentEmail} className="relative group">
                <div className={`bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-sm rounded-xl p-6 border border-emerald-200 dark:border-slate-700 shadow-md bg-white dark:bg-slate-800/50 ${!canAssign ? 'opacity-50' : 'hover:border-emerald-400 hover:shadow-xl'}`}>
                  {/* Medal */}
                  <div className="flex justify-center mb-4">
                    <span className="text-3xl">{medal}</span>
                  </div>

                  {/* Student Info */}
                  <div className="text-center mb-4">
                    <h3 className="text-slate-900 dark:text-white font-semibold text-lg mb-1">
                      {entry.studentName}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{entry.studentEmail}</p>
                  </div>

                  {/* Score */}
                  <div className="text-center mb-6">
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-1">Total Score</p>
                    <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      {entry.totalScore.toLocaleString()}
                    </div>
                  </div>

                  {/* Current Eco Points */}
                  <div className="text-center mb-6">
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-1">Eco Points</p>
                    <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                      {entry.globalEcoPoints}
                    </div>
                  </div>

                  {/* Assign Points Input */}
                  <div className="text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide font-medium">
                      Assign Bonus (Max: {maxPoints})
                    </p>
                    <input
                      type="number"
                      min="0"
                      max={maxPoints}
                      value={ecoPoints[entry.studentEmail] || ''}
                      onChange={(e) => handlePointsChange(entry.studentEmail, e.target.value, rank)}
                      placeholder="0"
                      disabled={!canAssign}
                      className={`w-20 mx-auto px-3 py-2 text-center border-2 rounded-lg font-bold focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all ${
                        canAssign
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-slate-900/50 text-slate-900 dark:text-white cursor-pointer'
                          : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Button */}
        {Object.keys(ecoPoints).length > 0 && (
          <div className="text-center">
            <button
              onClick={handleSavePoints}
              disabled={saving || !canAssign}
              className={`inline-flex items-center gap-3 px-8 py-4 font-semibold rounded-xl shadow-lg transition-all duration-300 transform ${
                canAssign && !saving
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 text-white shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-105'
                  : 'bg-slate-400 text-slate-200 cursor-not-allowed opacity-50'
              }`}
            >
              {saving ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Saving Points...
                </>
              ) : (
                <>
                  <Save className="w-6 h-6" />
                  Assign Eco Points
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
