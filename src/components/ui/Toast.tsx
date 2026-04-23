'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

// The "toast" object we will export
export let toast: {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
};

export function ToastContainer() {
  const [toasts, setToasts] = useState<{ id: number; msg: string; type: 'success' | 'error' | 'info' }[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

 const addToast = useCallback((msg: string, type: 'success' | 'error' | 'info') => {
    // Generate a truly unique ID by combining timestamp and a random number
    const id = Date.now() + Math.random(); 
    
    setToasts((prev) => [...prev, { id, msg, type }]);
    
    // Auto-remove after 4 seconds
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  // Assign the internal function to the exported object
  useEffect(() => {
    toast = {
      success: (msg) => addToast(msg, 'success'),
      error: (msg) => addToast(msg, 'error'),
      info: (msg) => addToast(msg, 'info'),
    };
  }, [addToast]);

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 w-full max-w-xs sm:max-w-md">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`
            flex items-center justify-between p-4 rounded-xl shadow-2xl border animate-in slide-in-from-right-5 duration-300
            ${t.type === 'success' ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300' : ''}
            ${t.type === 'error' ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300' : ''}
            ${t.type === 'info' ? 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300' : ''}
          `}
        >
          <div className="flex items-center gap-3">
            {t.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {t.type === 'error' && <AlertCircle className="w-5 h-5" />}
            {t.type === 'info' && <Info className="w-5 h-5" />}
            <p className="text-sm font-medium">{t.msg}</p>
          </div>
          <button onClick={() => removeToast(t.id)} className="opacity-50 hover:opacity-100 transition-opacity">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}