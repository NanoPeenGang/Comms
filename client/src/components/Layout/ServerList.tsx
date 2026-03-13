import React, { useState } from 'react';
import { Server } from '../../types';

interface ServerListProps {
  servers: Server[];
  activeServerId: string | null;
  onSelectServer: (server: Server) => void;
  onCreateServer: (name: string) => Promise<void>;
  onJoinServer: (inviteCode: string) => Promise<void>;
}

export function ServerList({ servers, activeServerId, onSelectServer, onCreateServer, onJoinServer }: ServerListProps) {
  const [showModal, setShowModal] = useState<'create' | 'join' | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError('');
    try {
      if (showModal === 'create') {
        await onCreateServer(input.trim());
      } else {
        await onJoinServer(input.trim());
      }
      setShowModal(null);
      setInput('');
    } catch (err: any) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => name.slice(0, 2).toUpperCase();

  return (
    <div className="w-[72px] bg-gaming-sidebar flex flex-col items-center py-3 gap-2 overflow-y-auto">
      {/* Home button */}
      <button className="w-12 h-12 rounded-2xl bg-gaming-accent flex items-center justify-center shadow-lg shadow-gaming-accent/30 flex-shrink-0 hover:rounded-xl transition-all">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      </button>

      {/* Divider */}
      <div className="w-8 h-px bg-gaming-border" />

      {/* Server list */}
      {servers.map(server => (
        <button
          key={server.id}
          onClick={() => onSelectServer(server)}
          title={server.name}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all flex-shrink-0 ${
            activeServerId === server.id
              ? 'rounded-xl shadow-lg'
              : 'hover:rounded-xl'
          }`}
          style={{
            backgroundColor: server.iconColor,
            boxShadow: activeServerId === server.id ? `0 0 12px ${server.iconColor}60` : undefined
          }}
        >
          <span className="text-white">{getInitials(server.name)}</span>
        </button>
      ))}

      {/* Divider */}
      <div className="w-8 h-px bg-gaming-border" />

      {/* Create server */}
      <button
        onClick={() => { setShowModal('create'); setInput(''); setError(''); }}
        title="Create Server"
        className="w-12 h-12 rounded-2xl bg-gaming-panel hover:bg-gaming-online/20 hover:rounded-xl border border-gaming-border flex items-center justify-center transition-all group flex-shrink-0"
      >
        <svg className="w-6 h-6 text-gaming-muted group-hover:text-gaming-online transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {/* Join server */}
      <button
        onClick={() => { setShowModal('join'); setInput(''); setError(''); }}
        title="Join Server"
        className="w-12 h-12 rounded-2xl bg-gaming-panel hover:bg-gaming-cyan/20 hover:rounded-xl border border-gaming-border flex items-center justify-center transition-all group flex-shrink-0"
      >
        <svg className="w-6 h-6 text-gaming-muted group-hover:text-gaming-cyan transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </button>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowModal(null)}>
          <div className="bg-gaming-panel border border-gaming-border rounded-2xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-gaming-text font-semibold text-lg mb-4">
              {showModal === 'create' ? '⚔️ Create Server' : '🔗 Join Server'}
            </h2>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder={showModal === 'create' ? 'Server name...' : 'Invite code (e.g. ABC12345)'}
              className="w-full px-4 py-3 bg-gaming-bg border border-gaming-border rounded-lg text-gaming-text placeholder-gaming-muted focus:outline-none focus:border-gaming-accent transition-colors"
              autoFocus
            />
            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setShowModal(null)}
                className="flex-1 py-2 px-4 bg-gaming-bg border border-gaming-border text-gaming-muted rounded-lg hover:text-gaming-text transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 py-2 px-4 bg-gaming-accent hover:bg-gaming-accent-hover text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {loading ? '...' : showModal === 'create' ? 'Create' : 'Join'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
