'use client';
import { Moon, Sun, LogOut, User, Menu, Award, Leaf } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import Image from 'next/image';
import { useEffect ,useState} from 'react';
import axios from 'axios';


export default function Navbar({ user, onLogout, onMenuClick }) {
  const { theme, toggleTheme } = useTheme();
  const [userMail,setUserMail]=useState('');
  const [ecoPoints,setEcoPoints]=useState(0);



  const fetchEcoPoints = async (email:string) => {
  if (!email) return; // Don't fetch if email is missing
  try {
   const response = await axios.post("http://localhost:5000/api/leaderboard/submit", 
  {}, // Empty body
  { params: { email: email, returnSoon: true } } // Query params
);
    console.log("Fetched Eco Points:", response.data);
    const points = response.data.data.globalEcoPoints;
    setEcoPoints(points);

    console.log("Eco Points Response:", response.data);
  } catch (error) {
    console.error("Error fetching eco points:", error);
  }
};

useEffect(() => {
  const initializeUser = async () => {
    // 1. Retrieve and Parse from localStorage
    const storedUser = localStorage.getItem('user');
    
    if (storedUser) {
      const user = JSON.parse(storedUser); // Convert string to object
      console.log("Navbar User:", user);

      if (user.role === 'student') {
        setUserMail(user.email);
        // 2. Call fetch directly with the email we just found
        fetchEcoPoints(user.email); 
      }
    }
  };

  initializeUser();
}, []); // Empty dependency array means this runs once on mount


  
  const buttonBase = "p-2 rounded-lg transition-all duration-200 flex items-center justify-center";
  const ghostButton = `${buttonBase} hover:bg-emerald-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400`;

  return (
    <nav className="h-16 border-b border-emerald-200 dark:border-slate-800 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-900 dark:to-slate-900 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className={`${ghostButton} lg:hidden`}
          aria-label="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-emerald-200 dark:bg-slate-800 border-2 border-emerald-300 dark:border-emerald-700 shadow-sm">
            <Image
              src="/image/env2.jpg"
              alt="EcoQuest"
              fill
              className="object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-emerald-900 dark:text-emerald-100">
              EcoQuest
            </h1>
            <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* User Info with Eco Points */}
        <div className="hidden sm:flex items-center gap-3 mr-2">
          {user.role==='student' ?( <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-300 dark:border-emerald-700">
            <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {ecoPoints} pts
            </span>
          </div>):null}
         
          
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700">
            <User className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {user?.name || 'User'}
            </span>
          </div>
        </div>

        <button
          onClick={toggleTheme}
          className={ghostButton}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 text-yellow-500" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>

        <div className="w-px h-6 bg-emerald-300 dark:bg-slate-700 mx-1" />

        <button
          onClick={onLogout}
          className={`${buttonBase} text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20`}
          aria-label="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </nav>
  );
}