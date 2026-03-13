import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

interface LoginProps {
  onSwitchToRegister: () => void;
}

export function Login({ onSwitchToRegister }: LoginProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gaming-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gaming-accent mb-4 shadow-lg shadow-gaming-accent/30">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gaming-text">Welcome back</h1>
          <p className="text-gaming-muted mt-1">Sign in to your Comms account</p>
        </div>

        {/* Form */}
        <div className="bg-gaming-panel border border-gaming-border rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gaming-text mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-gaming-bg border border-gaming-border rounded-lg text-gaming-text placeholder-gaming-muted focus:outline-none focus:border-gaming-accent focus:ring-1 focus:ring-gaming-accent transition-colors"
                placeholder="gamer@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gaming-text mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gaming-bg border border-gaming-border rounded-lg text-gaming-text placeholder-gaming-muted focus:outline-none focus:border-gaming-accent focus:ring-1 focus:ring-gaming-accent transition-colors"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gaming-accent hover:bg-gaming-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors shadow-lg shadow-gaming-accent/20"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-gaming-muted text-sm">Don't have an account? </span>
            <button
              onClick={onSwitchToRegister}
              className="text-gaming-accent hover:text-gaming-accent-hover text-sm font-medium transition-colors"
            >
              Register
            </button>
          </div>
        </div>

        {/* E2E note */}
        <div className="mt-4 flex items-center justify-center gap-2 text-gaming-muted text-xs">
          <svg className="w-3.5 h-3.5 text-gaming-online" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          End-to-end encrypted with NaCl box
        </div>
      </div>
    </div>
  );
}
