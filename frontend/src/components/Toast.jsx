import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

let toastTimeout = null;
let toastListener = null;

export const showToast = (message, type = 'success') => {
  if (toastListener) {
    toastListener(message, type);
  }
};

export default function Toast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    toastListener = (message, type) => {
      if (toastTimeout) clearTimeout(toastTimeout);
      setToast({ message, type });
      toastTimeout = setTimeout(() => {
        setToast(null);
      }, 4000);
    };

    return () => {
      toastListener = null;
      if (toastTimeout) clearTimeout(toastTimeout);
    };
  }, []);

  if (!toast) return null;

  const styles = {
    success: {
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />
    },
    error: {
      bg: 'bg-rose-50 border-rose-200 text-rose-800',
      icon: <AlertCircle className="w-5 h-5 text-rose-600" />
    },
    info: {
      bg: 'bg-blue-50 border-blue-200 text-blue-800',
      icon: <Info className="w-5 h-5 text-blue-600" />
    }
  }[toast.type] || {
    bg: 'bg-slate-50 border-slate-200 text-slate-800',
    icon: <Info className="w-5 h-5 text-slate-600" />
  };

  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg animate-slide-in max-w-sm ${styles.bg}`}>
      {styles.icon}
      <span className="text-sm font-medium pr-2">{toast.message}</span>
      <button 
        onClick={() => setToast(null)} 
        className="p-1 rounded-lg hover:bg-black hover:bg-opacity-5 transition"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
