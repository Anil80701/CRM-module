import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Activity, Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { loginStart, loginSuccess, loginFailure } from '../store/slices/authSlice';
import { showToast } from '../components/Toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const validateEmail = (email) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('All fields are required.', 'error');
      return;
    }

    if (!validateEmail(email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    dispatch(loginStart());
    try {
      // Login request to FastAPI auth/login endpoint
      const response = await axios.post('http://localhost:8000/auth/login', {
        email,
        password,
      });

      const { access_token, user } = response.data;
      dispatch(loginSuccess({ token: access_token, user }));
      showToast(`Welcome back, ${user.full_name || user.name}!`);
      navigate('/');
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Authentication failed. Please check your credentials.';
      dispatch(loginFailure(errMsg));
      showToast(errMsg, 'error');
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    showToast('Password reset link sent to your email address (UI mockup only).', 'success');
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#0F172A',
      background: 'radial-gradient(circle at top right, #1E293B, #0F172A)',
      padding: '1.5rem'
    }}>
      <div className="card" style={{
        width: '100%',
        maxWidth: '440px',
        padding: '2.5rem',
        borderRadius: '1.25rem',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        backgroundColor: 'rgba(30, 41, 59, 0.7)',
        backdropFilter: 'blur(16px)',
        color: '#F8FAFC',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        animation: 'fadeIn 0.5s ease-out'
      }}>
        {/* Logo / Header */}
        <div className="flex flex-col items-center gap-3" style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <div style={{
            padding: '0.875rem',
            borderRadius: '1rem',
            background: 'linear-gradient(135deg, #2563EB, #14B8A6)',
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.3)'
          }}>
            <Activity className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h1 style={{ color: '#FFFFFF', fontSize: '1.75rem', margin: 0, fontWeight: 800 }}>
            HCP Connect CRM
          </h1>
          <p className="text-muted" style={{ color: '#94A3B8', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            AI-First Life Sciences Interaction Portal
          </p>
        </div>

        {/* Error Notice */}
        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: '0.75rem',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            fontSize: '0.825rem',
            color: '#FCA5A5'
          }}>
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ color: '#CBD5E1' }}>Representative Email</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }}>
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                style={{
                  paddingLeft: '2.5rem',
                  backgroundColor: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#FFFFFF'
                }}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
              <label className="form-label" style={{ color: '#CBD5E1', margin: 0 }}>Secure Password</label>
              <a 
                href="#forgot" 
                onClick={handleForgotPassword}
                style={{ fontSize: '0.75rem', color: '#3B82F6', textDecoration: 'none', fontWeight: 500 }}
                className="hover:underline"
              >
                Forgot Password?
              </a>
            </div>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }}>
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                style={{
                  paddingLeft: '2.5rem',
                  paddingRight: '2.5rem',
                  backgroundColor: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#FFFFFF'
                }}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{
                width: '16px',
                height: '16px',
                accentColor: '#2563EB',
                cursor: 'pointer'
              }}
            />
            <label 
              htmlFor="rememberMe" 
              style={{ fontSize: '0.825rem', color: '#94A3B8', cursor: 'pointer', userSelect: 'none' }}
            >
              Remember Me
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full"
            style={{
              padding: '0.875rem',
              fontSize: '0.95rem',
              marginTop: '0.5rem',
              background: 'linear-gradient(135deg, #2563EB, #1D4ED8)'
            }}
            disabled={loading}
          >
            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <div style={{
                  width: '18px',
                  height: '18px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#FFFFFF',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                <span>Securing Session...</span>
              </div>
            ) : 'Sign In to Portal'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: '#94A3B8' }}>
          <span>Don't have an account? </span>
          <Link to="/signup" style={{ color: '#3B82F6', fontWeight: 600, textDecoration: 'none' }} className="hover:underline">
            Sign Up
          </Link>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
