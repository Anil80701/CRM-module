import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  LayoutDashboard, 
  Users, 
  FileEdit, 
  History, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Activity
} from 'lucide-react';
import { logout } from '../store/slices/authSlice';

export default function Sidebar({ collapsed, setCollapsed }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'HCP Directory', path: '/hcp', icon: <Users className="w-5 h-5" /> },
    { name: 'Log Interaction', path: '/log', icon: <FileEdit className="w-5 h-5" /> },
    { name: 'Interaction History', path: '/history', icon: <History className="w-5 h-5" /> },
  ];

  return (
    <aside className={`bg-slate-900 text-slate-100 flex flex-col h-screen fixed left-0 top-0 transition-all duration-300 z-30 shadow-xl ${collapsed ? 'w-20' : 'w-64'}`}>
      {/* Sidebar Header */}
      <div className="flex items-center justify-between p-5 border-b border-slate-800">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-500 text-white shadow-md flex-shrink-0">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          {!collapsed && (
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent truncate">
              HCP Connect
            </span>
          )}
        </div>
        <button 
          onClick={() => setCollapsed(!collapsed)} 
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => 
              `flex items-center gap-4 px-4 py-3 rounded-xl transition duration-200 group relative ${
                isActive 
                  ? 'bg-blue-600 text-white font-medium shadow-md shadow-blue-600/10' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            {item.icon}
            {!collapsed && <span className="text-sm truncate">{item.name}</span>}
            
            {/* Tooltip for Collapsed Sidebar */}
            {collapsed && (
              <div className="absolute left-full ml-4 px-2 py-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition whitespace-nowrap z-50">
                {item.name}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Representative Profile Info */}
      <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-col gap-3">
        {!collapsed && user && (
          <div className="flex flex-col px-2">
            <span className="text-sm font-semibold text-slate-200 truncate">{user.full_name || user.name}</span>
            <span className="text-xs text-slate-500 truncate">{user.email}</span>
            <span className="text-[10px] text-teal-400 mt-1 uppercase tracking-wider font-semibold">
              Field Representative
            </span>
          </div>
        )}
        
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-200 text-slate-400 transition"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span className="text-xs font-semibold">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
