import React, { useState } from 'react';
import { Channel, Server, User } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

interface ChannelListProps {
  server: Server | null;
  channels: Channel[];
  activeChannelId: string | null;
  onSelectChannel: (channel: Channel) => void;
  onCreateChannel: (name: string, type: 'text' | 'voice') => Promise<void>;
  onShowInvite: () => void;
}

export function ChannelList({ server, channels, activeChannelId, onSelectChannel, onCreateChannel, onShowInvite }: ChannelListProps) {
  const { user, logout } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<'text' | 'voice'>('text');
  const [loading, setLoading] = useState(false);

  const textChannels = channels.filter(c => c.type === 'text');
  const voiceChannels = channels.filter(c => c.type === 'voice');

  const handleCreate = async () => {
    if (!channelName.trim()) return;
    setLoading(true);
    try {
      await onCreateChannel(channelName.trim(), channelType);
      setShowModal(false);
      setChannelName('');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: User['status']) => {
    const colors = { online: '#22c55e', idle: '#f59e0b', dnd: '#ef4444', offline: '#64748b' };
    return colors[status] || colors.offline;
  };

  return (
    <div className="w-60 bg-gaming-sidebar flex flex-col">
      {/* Server header */}
      {server ? (
        <div className="px-4 py-3 border-b border-gaming-border flex items-center justify-between">
          <h2 className="font-semibold text-gaming-text truncate">{server.name}</h2>
          <div className="flex gap-1">
            <button
              onClick={onShowInvite}
              title="Invite people"
              className="p-1.5 text-gaming-muted hover:text-gaming-text hover:bg-gaming-border rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 border-b border-gaming-border">
          <h2 className="font-semibold text-gaming-muted">Select a server</h2>
        </div>
      )}

      {/* Channels */}
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        {server && (
          <>
            {/* Text channels */}
            <div className="px-2 mb-1">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-semibold text-gaming-muted uppercase tracking-wide">Text Channels</span>
                <button
                  onClick={() => { setChannelType('text'); setShowModal(true); }}
                  className="text-gaming-muted hover:text-gaming-text transition-colors"
                  title="Add text channel"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
              {textChannels.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => onSelectChannel(channel)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors group ${
                    activeChannelId === channel.id
                      ? 'bg-gaming-border text-gaming-text'
                      : 'text-gaming-muted hover:text-gaming-text hover:bg-gaming-border/50'
                  }`}
                >
                  <span className="text-gaming-muted text-base">#</span>
                  <span className="text-sm truncate">{channel.name}</span>
                </button>
              ))}
            </div>

            {/* Voice channels */}
            <div className="px-2 mt-3">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-semibold text-gaming-muted uppercase tracking-wide">Voice Channels</span>
                <button
                  onClick={() => { setChannelType('voice'); setShowModal(true); }}
                  className="text-gaming-muted hover:text-gaming-text transition-colors"
                  title="Add voice channel"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
              {voiceChannels.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => onSelectChannel(channel)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors ${
                    activeChannelId === channel.id
                      ? 'bg-gaming-border text-gaming-text'
                      : 'text-gaming-muted hover:text-gaming-text hover:bg-gaming-border/50'
                  }`}
                >
                  <svg className="w-4 h-4 text-gaming-muted flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                  <span className="text-sm truncate">{channel.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* User bar */}
      <div className="p-2 border-t border-gaming-border bg-gaming-bg flex items-center gap-2">
        <div className="relative flex-shrink-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
            style={{ backgroundColor: user?.avatarColor }}
          >
            {user?.username.slice(0, 2).toUpperCase()}
          </div>
          <div
            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-gaming-bg"
            style={{ backgroundColor: getStatusColor(user?.status || 'offline') }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-gaming-text truncate">{user?.username}</p>
          <p className="text-xs text-gaming-muted capitalize">{user?.status}</p>
        </div>
        <button
          onClick={logout}
          title="Sign out"
          className="p-1.5 text-gaming-muted hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      {/* Create channel modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-gaming-panel border border-gaming-border rounded-2xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-gaming-text font-semibold text-lg mb-4">Create Channel</h2>
            <div className="flex gap-2 mb-4">
              {(['text', 'voice'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setChannelType(t)}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    channelType === t
                      ? 'bg-gaming-accent text-white'
                      : 'bg-gaming-bg border border-gaming-border text-gaming-muted hover:text-gaming-text'
                  }`}
                >
                  {t === 'text' ? '# Text' : '🎙 Voice'}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={channelName}
              onChange={e => setChannelName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              placeholder={channelType === 'text' ? 'channel-name' : 'Voice Lounge'}
              className="w-full px-4 py-3 bg-gaming-bg border border-gaming-border rounded-lg text-gaming-text placeholder-gaming-muted focus:outline-none focus:border-gaming-accent transition-colors"
              autoFocus
            />
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 px-4 bg-gaming-bg border border-gaming-border text-gaming-muted rounded-lg hover:text-gaming-text transition-colors">
                Cancel
              </button>
              <button onClick={handleCreate} disabled={loading} className="flex-1 py-2 px-4 bg-gaming-accent hover:bg-gaming-accent-hover text-white rounded-lg font-medium transition-colors disabled:opacity-50">
                {loading ? '...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
