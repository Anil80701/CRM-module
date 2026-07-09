import React from 'react';

export default function StatCard({ title, value, icon, color = 'blue', description }) {
  const colorMap = {
    blue: {
      border: 'border-blue-100',
      iconBg: 'bg-blue-50 text-blue-600',
      gradient: 'from-blue-500/10 to-indigo-500/5'
    },
    teal: {
      border: 'border-teal-100',
      iconBg: 'bg-teal-50 text-teal-600',
      gradient: 'from-teal-500/10 to-emerald-500/5'
    },
    orange: {
      border: 'border-orange-100',
      iconBg: 'bg-orange-50 text-orange-600',
      gradient: 'from-orange-500/10 to-amber-500/5'
    },
    indigo: {
      border: 'border-indigo-100',
      iconBg: 'bg-indigo-50 text-indigo-600',
      gradient: 'from-indigo-500/10 to-purple-500/5'
    }
  };

  const scheme = colorMap[color] || colorMap.blue;

  return (
    <div className={`bg-white rounded-2xl border ${scheme.border} p-6 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 flex justify-between items-start relative overflow-hidden group`}>
      {/* Background Gradient Detail */}
      <div className={`absolute inset-0 bg-gradient-to-br ${scheme.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />
      
      <div className="space-y-3 z-10">
        <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">
          {title}
        </span>
        <h3 className="text-3xl font-extrabold text-slate-800 tracking-tight">
          {value}
        </h3>
        {description && (
          <span className="text-slate-500 text-xs font-medium block">
            {description}
          </span>
        )}
      </div>
      
      <div className={`p-3 rounded-xl ${scheme.iconBg} shadow-sm z-10 transition duration-300 group-hover:scale-110`}>
        {icon}
      </div>
    </div>
  );
}
