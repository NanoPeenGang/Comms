import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

interface RegisterProps {
  onSwitchToLogin: () => void;
}

export function Register({ onSwitchToLogin }: RegisterProps) {
  const { register } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      await register(username, email, password);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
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
          <h1 className="text-3xl font-bold text-gaming-text">Join Comms</h1>
          <p className="text-gaming-muted mt-1">Create your gaming account</p>
        </div>

        <div className="bg-gaming-panel border border-gaming-border rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gaming-text mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-gaming-bg border border-gaming-border rounded-lg text-gaming-text placeholder-gaming-muted focus:outline-none focus:border-gaming-accent focus:ring-1 focus:ring-gaming-accent transition-colors"
                placeholder="CoolGamer42"
                minLength={2}
                maxLength={32}
                required
              />
            </div>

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
                placeholder="Min. 8 characters"
                minLength={8}
                required
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="bg-gaming-accent/10 border border-gaming-accent/20 rounded-lg px-4 py-3 text-xs text-gaming-muted">
              <strong className="text-gaming-text">🔒 E2E Encryption:</strong> Your password is used to protect your private key locally. It never leaves your device in plain text.
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gaming-accent hover:bg-gaming-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors shadow-lg shadow-gaming-accent/20"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-gaming-muted text-sm">Already have an account? </span>
            <button
              onClick={onSwitchToLogin}
              className="text-gaming-accent hover:text-gaming-accent-hover text-sm font-medium transition-colors"
            >
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
