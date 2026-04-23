'use client';
import { Gamepad2, Trophy, Sprout, Video, Award, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<'student' | 'teacher' | null>(null);

  // Fetch user role from localStorage
  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      try {
        const userData = JSON.parse(user);
        setUserRole(userData.role);
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  // Student Navigation
  const studentApps = [
    {
      id: 'arcade',
      name: 'Arcade Games',
      path: '/student/arcade',
      basePath: '/student/arcade',
      icon: Gamepad2,
      description: 'Play eco-themed games',
      color: 'text-emerald-600',
      gradient: 'from-emerald-500 to-teal-500'
    },
    {
      id: 'leaderboards',
      name: 'Leaderboards',
      path: '/student/leaderboard',
      basePath: '/student/leaderboard',
      icon: Trophy,
      description: 'Top environmental heroes',
      color: 'text-amber-600',
      gradient: 'from-amber-500 to-orange-500'
    },
    // {
    //   id: 'ecopoints',
    //   name: 'Top Eco Points',
    //   path: '/eco-points',
    //   basePath: '/eco-points',
    //   icon: Sprout,
    //   description: 'Track your green impact',
    //   color: 'text-green-600',
    //   gradient: 'from-green-500 to-emerald-500'
    // }
  ];

  // Teacher Navigation
  const teacherApps = [
    {
      id: 'demo-games',
      name: 'Demo Games',
      path: '/teacher/demo-games',
      basePath: '/teacher/demo-games',
      icon: Video,
      description: 'Watch game demonstrations',
      color: 'text-purple-600',
      gradient: 'from-purple-500 to-indigo-500'
    },
    {
      id: 'assign-points',
      name: 'Assign Eco Points',
      path: '/teacher/assign-points',
      basePath: '/teacher/assign-points',
      icon: Award,
      description: 'Reward top performers',
      color: 'text-amber-600',
      gradient: 'from-amber-500 to-orange-500'
    }
  ];

  // Select apps based on role
  const apps = userRole === 'teacher' ? teacherApps : studentApps;
  const themeColor = userRole === 'teacher' ? 'purple' : 'emerald';
  const headerIcon = userRole === 'teacher' ? '👨‍🏫' : '🎮';
  const headerText = userRole === 'teacher' ? 'Teacher Dashboard' : 'Gamified Learning';

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 bg-gradient-to-b from-white to-${themeColor}-50/30 dark:from-slate-900 dark:to-slate-900 
          border-r border-${themeColor}-200 dark:border-slate-800
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-full flex flex-col">
          {/* Mobile close button */}
          <div className="lg:hidden flex justify-end p-4">
            <button 
              onClick={onClose} 
              className={`p-2 rounded-lg text-slate-500 hover:bg-${themeColor}-100 dark:hover:bg-slate-800 transition-colors`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="flex-1 px-3 py-4 space-y-2">
            <h2 className={`px-3 mb-4 text-xs font-semibold text-${themeColor}-700 dark:text-${themeColor}-400 uppercase tracking-wider flex items-center gap-2`}>
              {headerIcon} {headerText}
            </h2>
            
            {apps.map((app) => {
              const Icon = app.icon;
              const isActive = pathname.startsWith(app.basePath);
              
              return (
                <Link
                  key={app.id}
                  href={app.path}
                  onClick={onClose}
                  className={`
                    flex items-start gap-3 px-3 py-3 rounded-xl transition-all duration-200 group
                    ${isActive
                      ? 'bg-gradient-to-r ' + app.gradient + ' text-white shadow-lg scale-[1.02]'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-' + themeColor + '-100 dark:hover:bg-slate-800/50 hover:scale-[1.01]'
                    }
                  `}
                >
                  <Icon 
                    className={`w-5 h-5 mt-0.5 flex-shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : app.color
                    }`} 
                  />
                  <div className="text-left">
                    <div className={`font-semibold text-sm ${isActive ? 'text-white' : ''}`}>
                      {app.name}
                    </div>
                    <div className={`text-[11px] leading-tight ${
                      isActive ? 'text-white/90' : 'opacity-70'
                    }`}>
                      {app.description}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Bottom Info Card */}
          <div className="p-4 border-t border-emerald-200 dark:border-slate-800">
            <div className={`text-[11px] text-slate-600 dark:text-slate-400  from-emerald-50 via-teal-50 to-green-50 dark:from-slate-800 dark:to-${themeColor}-900/20 p-4 rounded-lg border border-${themeColor}-200 dark:border-${themeColor}-800 shadow-sm`}>
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br from-${themeColor}-500 to-${themeColor === 'teacher' ? 'indigo' : 'teal'}-500 flex items-center justify-center`}>
                  {userRole === 'teacher' ? (
                    <Award className="w-4 h-4 text-white" />
                  ) : (
                    <Sprout className="w-4 h-4 text-white" />
                  )}
                </div>
                <p className={`font-bold text-${themeColor}-900 dark:text-${themeColor}-100`}>
                  {userRole === 'teacher' ? 'EcoLearn Teacher' : 'EcoLearn Pro'}
                </p>
              </div>
              <p className={`text-${themeColor}-700 dark:text-${themeColor}-300`}>
                {userRole === 'teacher' 
                  ? 'Environmental Education Management' 
                  : 'Gamified Environmental Education Platform'
                }
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
