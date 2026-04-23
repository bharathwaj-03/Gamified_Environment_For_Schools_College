'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Leaf, Recycle, Award, Moon, Sun, Loader2, GraduationCap, BookOpen } from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeProvider';
import Image from 'next/image';

type AuthMode = 'login' | 'signup' | 'forgot';
type UserRole = 'student' | 'teacher';

interface AuthPayload {
  name?: string;
  email: string;
  password?: string;
  role?: UserRole;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [forgotData, setForgotData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      const userData = JSON.parse(user);
      // Redirect based on role
      if (userData.role === 'student') {
        router.push('/student/arcade');
      } else if (userData.role === 'teacher') {
        router.push('/teacher/demo-games')
      }
    }
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleForgotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForgotData({ ...forgotData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let endpoint = '';
      let payload: AuthPayload;

      if (authMode === 'login') {
        endpoint = `${API_URL}/auth/login`;
        payload = { 
          email: formData.email, 
          password: formData.password,
          role: selectedRole 
        };
        console.log('Login payload:', payload); // Debug log
      }

      if (authMode === 'signup') {
        endpoint = `${API_URL}/auth/register`;
        payload = { 
          ...formData,
          role: selectedRole 
        };
        console.log('Signup payload:', payload); // Debug log
      }

      if (authMode === 'forgot') {
        if (forgotData.newPassword !== forgotData.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        endpoint = `${API_URL}/auth/forgot-password`;
        payload = {
          email: forgotData.email,
          password: forgotData.newPassword,
          role: selectedRole
        };
        console.log('Forgot password payload:', payload); // Debug log
      }

      console.log('Making request to:', endpoint); // Debug log
      console.log('Making request to:', endpoint); // Debug log
      const res = await axios.post(endpoint, payload);

      console.log('Server response:', res.data); // Debug log

      if (res.data.success) {
        if (authMode === 'forgot') {
          alert('Password updated successfully. Please login.');
          setAuthMode('login');
        } else {
          localStorage.setItem('authToken', res.data.token);
          localStorage.setItem('user', JSON.stringify(res.data.user));
          
          console.log('Stored user data:', res.data.user); // Debug log
          
          // Redirect based on role
          if (res.data.user.role === 'student') {
            router.push('/student/arcade');
          } else if (res.data.user.role === 'teacher') {
            router.push('/teacher/demo-games')
          }
        }
      }
    } catch (err: any) {
      console.error('Login error:', err); // Debug log
      console.error('Error response:', err.response?.data); // Debug log
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-emerald-50 dark:bg-slate-950 transition-colors duration-300">

      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className="fixed top-6 right-6 p-2 rounded-full bg-white dark:bg-slate-800 shadow-md border border-emerald-200 dark:border-slate-700 z-50 hover:scale-105 transition-transform"
      >
        {theme === 'dark'
          ? <Sun className="w-5 h-5 text-yellow-500" />
          : <Moon className="w-5 h-5 text-slate-700" />
        }
      </button>

      {/* ================= LEFT PANEL ================= */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-slate-900 dark:to-emerald-950 items-center justify-center p-12 border-r border-emerald-200 dark:border-slate-800">
        <div className="max-w-md">
          <div className="relative w-48 h-48 mx-auto mb-8 rounded-2xl overflow-hidden shadow-2xl bg-emerald-100 dark:bg-slate-800 ring-4 ring-emerald-200 dark:ring-emerald-900">
            <Image
              src="/image/env2.jpg"
              alt="EcoLearn Platform"
              fill
              className="object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          </div>

          <h1 className="text-4xl font-bold text-center mb-4 text-emerald-900 dark:text-emerald-100">
            🌍 EcoQuest
          </h1>

          <p className="text-center text-emerald-700 dark:text-emerald-300 mb-8 text-lg font-medium">
            Gamified Environmental Education for a Sustainable Future
          </p>

          <div className="space-y-4">
            {[
              { 
                icon: Leaf, 
                color: 'emerald', 
                title: 'Interactive Lessons', 
                desc: 'Engaging environmental modules with gamification',
                bgLight: 'bg-emerald-100',
                bgDark: 'dark:bg-emerald-900/30',
                textLight: 'text-emerald-600',
                textDark: 'dark:text-emerald-400'
              },
              { 
                icon: Award, 
                color: 'green', 
                title: 'Earn Eco-Badges', 
                desc: 'Unlock achievements and track your impact',
                bgLight: 'bg-green-100',
                bgDark: 'dark:bg-green-900/30',
                textLight: 'text-green-600',
                textDark: 'dark:text-green-400'
              },
              { 
                icon: Recycle, 
                color: 'teal', 
                title: 'Real-World Challenges', 
                desc: 'Apply knowledge to solve environmental issues',
                bgLight: 'bg-teal-100',
                bgDark: 'dark:bg-teal-900/30',
                textLight: 'text-teal-600',
                textDark: 'dark:text-teal-400'
              }
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 p-4 bg-white dark:bg-slate-800/50 rounded-xl border border-emerald-200 dark:border-slate-700 hover:shadow-lg transition-shadow"
              >
                <div className={`w-12 h-12 rounded-lg ${item.bgLight} ${item.bgDark} flex items-center justify-center`}>
                  <item.icon className={`w-6 h-6 ${item.textLight} ${item.textDark}`} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================= RIGHT PANEL ================= */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-emerald-200 dark:border-slate-800 p-8">

          <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100 mb-1">
            {authMode === 'login' && '🌱 Welcome Back'}
            {authMode === 'signup' && '🌿 Join the Movement'}
            {authMode === 'forgot' && '🔒 Reset Password'}
          </h2>

          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            {authMode === 'login' && 'Continue your environmental learning journey'}
            {authMode === 'signup' && 'Start making a difference today'}
            {authMode === 'forgot' && 'Choose a new password for your account'}
          </p>

          {/* Role Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              Select Your Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRole('student')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  selectedRole === 'student'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 shadow-lg scale-105'
                    : 'border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700'
                }`}
              >
                <GraduationCap className={`w-8 h-8 mx-auto mb-2 ${
                  selectedRole === 'student' ? 'text-emerald-600' : 'text-slate-400'
                }`} />
                <p className={`font-semibold text-sm ${
                  selectedRole === 'student' 
                    ? 'text-emerald-900 dark:text-emerald-100' 
                    : 'text-slate-600 dark:text-slate-400'
                }`}>
                  Student
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole('teacher')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  selectedRole === 'teacher'
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-900/30 shadow-lg scale-105'
                    : 'border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-700'
                }`}
              >
                <BookOpen className={`w-8 h-8 mx-auto mb-2 ${
                  selectedRole === 'teacher' ? 'text-teal-600' : 'text-slate-400'
                }`} />
                <p className={`font-semibold text-sm ${
                  selectedRole === 'teacher' 
                    ? 'text-teal-900 dark:text-teal-100' 
                    : 'text-slate-600 dark:text-slate-400'
                }`}>
                  Teacher
                </p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {authMode === 'signup' && (
              <input
                name="name"
                placeholder="Full Name"
                required
                className="w-full px-4 py-2 rounded-lg border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                value={formData.name}
                onChange={handleChange}
              />
            )}

            <input
              name="email"
              type="email"
              placeholder="Email"
              required
              className="w-full px-4 py-2 rounded-lg border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              value={authMode === 'forgot' ? forgotData.email : formData.email}
              onChange={authMode === 'forgot' ? handleForgotChange : handleChange}
            />

            {authMode !== 'forgot' && (
              <input
                name="password"
                type="password"
                placeholder="Password"
                required
                className="w-full px-4 py-2 rounded-lg border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                value={formData.password}
                onChange={handleChange}
              />
            )}

            {authMode === 'forgot' && (
              <>
                <input
                  name="newPassword"
                  type="password"
                  placeholder="New Password"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  value={forgotData.newPassword}
                  onChange={handleForgotChange}
                />
                <input
                  name="confirmPassword"
                  type="password"
                  placeholder="Confirm Password"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  value={forgotData.confirmPassword}
                  onChange={handleForgotChange}
                />
              </>
            )}

            {error && (
              <p className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {authMode === 'login' && `Sign In as ${selectedRole === 'student' ? 'Student' : 'Teacher'}`}
              {authMode === 'signup' && `Create ${selectedRole === 'student' ? 'Student' : 'Teacher'} Account`}
              {authMode === 'forgot' && 'Update Password'}
            </button>
          </form>

          {/* Navigation */}
          <div className="mt-6 text-center space-y-2">
            {authMode !== 'login' && (
              <button 
                onClick={() => setAuthMode('login')} 
                className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
              >
                ← Back to Login
              </button>
            )}
            {authMode === 'login' && (
              <>
                <button 
                  onClick={() => setAuthMode('signup')} 
                  className="block text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                >
                  Don't have an account? Join now
                </button>
                <button 
                  onClick={() => setAuthMode('forgot')} 
                  className="block text-sm text-slate-500 dark:text-slate-400 hover:underline"
                >
                  Forgot password?
                </button>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}