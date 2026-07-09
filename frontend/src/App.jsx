import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';

// Pages
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import Dashboard from './pages/Dashboard';
import HCPList from './pages/HCPList';
import LogInteraction from './pages/LogInteraction';
import InteractionHistory from './pages/InteractionHistory';

// Authentication Guard Component
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login but save the current location they tried to visit
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();

  // If user is on the login or signup page, don't display sidebar
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  return (
    <div className="app-container">
      {/* Global Toast Alerts */}
      <Toast />

      {/* Render Sidebar only if authenticated and not on auth pages */}
      {isAuthenticated && !isAuthPage && (
        <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
      )}

      {/* Main Panel */}
      <main 
        className="main-content"
        style={{
          marginLeft: isAuthenticated && !isAuthPage 
            ? (sidebarCollapsed ? '80px' : '256px') 
            : '0px',
          padding: isAuthPage ? '0px' : '2rem'
        }}
      >
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Protected Application Routes */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/hcp" 
            element={
              <ProtectedRoute>
                <HCPList />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/log" 
            element={
              <ProtectedRoute>
                <LogInteraction />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/history" 
            element={
              <ProtectedRoute>
                <InteractionHistory />
              </ProtectedRoute>
            } 
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
