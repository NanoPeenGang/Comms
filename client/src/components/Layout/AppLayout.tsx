import React, { useState, useEffect, useCallback } from 'react';
import { Server, Channel, Member } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { ServerList } from './ServerList';
import { ChannelList } from './ChannelList';
import { ChatArea } from '../Chat/ChatArea';
import { VoiceChannel } from '../Voice/VoiceChannel';
import { MemberList } from '../Members/MemberList';

export function AppLayout() {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [servers, setServers] = useState<Server[]>([]);
  const [activeServer, setActiveServer] = useState<Server | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [showInvite, setShowInvite] = useState(false);

  // Load servers on mount
  useEffect(() => {
    if (!token) return;
    fetch('/api/servers', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(setServers)
      .catch(console.error);
  }, [token]);

  // Load server details when active server changes
  useEffect(() => {
    if (!activeServer || !token) return;

    fetch(`/api/servers/${activeServer.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        setChannels(data.channels || []);
        setMembers(data.members || []);
        // Auto-select first text channel
        const firstText = data.channels?.find((c: Channel) => c.type === 'text');
        if (firstText) setActiveChannel(firstText);
        // Join server room
        socket?.emit('join_server', { serverId: activeServer.id });
      })
      .catch(console.error);
  }, [activeServer?.id, token, socket]);

  // Listen for presence updates
  useEffect(() => {
    if (!socket) return;
    const handlePresence = ({ userId, status }: { userId: string; status: string }) => {
      setMembers(prev => prev.map(m => m.id === userId ? { ...m, status: status as Member['status'] } : m));
    };
    socket.on('presence_update', handlePresence);
    return () => { socket.off('presence_update', handlePresence); };
  }, [socket]);

  const handleSelectServer = useCallback((server: Server) => {
    setActiveServer(server);
    setActiveChannel(null);
    setChannels([]);
    setMembers([]);
  }, []);

  const handleCreateServer = useCallback(async (name: string) => {
    if (!token) return;
    const res = await fetch('/api/servers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name })
    });
    if (!res.ok) throw new Error((await res.json()).error);
    const server = await res.json();
    setServers(prev => [...prev, server]);
    setActiveServer(server);
    setChannels(server.channels || []);
    const firstText = server.channels?.find((c: Channel) => c.type === 'text');
    if (firstText) setActiveChannel(firstText);
  }, [token]);

  const handleJoinServer = useCallback(async (inviteCode: string) => {
    if (!token) return;
    const res = await fetch('/api/servers/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ inviteCode })
    });
    if (!res.ok) throw new Error((await res.json()).error);
    const server = await res.json();
    setServers(prev => prev.find(s => s.id === server.id) ? prev : [...prev, server]);
    setActiveServer(server);
    setChannels(server.channels || []);
  }, [token]);

  const handleCreateChannel = useCallback(async (name: string, type: 'text' | 'voice') => {
    if (!token || !activeServer) return;
    const res = await fetch(`/api/servers/${activeServer.id}/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, type })
    });
    if (!res.ok) throw new Error((await res.json()).error);
    const channel = await res.json();
    setChannels(prev => [...prev, channel]);
  }, [token, activeServer]);

  return (
    <div className="flex h-screen bg-gaming-bg overflow-hidden">
      {/* Server list */}
      <ServerList
        servers={servers}
        activeServerId={activeServer?.id ?? null}
        onSelectServer={handleSelectServer}
        onCreateServer={handleCreateServer}
        onJoinServer={handleJoinServer}
      />

      {/* Channel list */}
      <ChannelList
        server={activeServer}
        channels={channels}
        activeChannelId={activeChannel?.id ?? null}
        onSelectChannel={setActiveChannel}
        onCreateChannel={handleCreateChannel}
        onShowInvite={() => setShowInvite(true)}
      />

      {/* Main content */}
      {activeChannel?.type === 'voice' ? (
        <VoiceChannel channel={activeChannel} />
      ) : (
        <ChatArea channel={activeChannel} />
      )}

      {/* Member list */}
      {activeServer && activeChannel?.type !== 'voice' && (
        <MemberList members={members} />
      )}

      {/* Invite modal */}
      {showInvite && activeServer && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowInvite(false)}>
          <div className="bg-gaming-panel border border-gaming-border rounded-2xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-gaming-text font-semibold text-lg mb-1">Invite Friends</h2>
            <p className="text-gaming-muted text-sm mb-4">Share this invite code to let others join <strong>{activeServer.name}</strong></p>
            <div className="flex items-center gap-2 bg-gaming-bg border border-gaming-border rounded-lg px-3 py-2">
              <code className="flex-1 text-gaming-accent font-mono text-sm">{activeServer.inviteCode}</code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(activeServer.inviteCode);
                }}
                className="text-gaming-muted hover:text-gaming-text transition-colors p-1"
                title="Copy"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
            <button
              onClick={() => setShowInvite(false)}
              className="mt-4 w-full py-2 bg-gaming-bg border border-gaming-border text-gaming-muted rounded-lg hover:text-gaming-text transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
