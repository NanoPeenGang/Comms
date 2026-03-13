import { Server, Socket } from 'socket.io';
import { getDb } from '../db/database.js';

// Track active voice users: channelId → Set<userId>
const voiceChannels: Map<string, Set<string>> = new Map();
// Track which channel each socket is in
const socketVoiceChannel: Map<string, string> = new Map();

export function registerWebRTCHandlers(io: Server, socket: Socket, userId: string, username: string): void {
  const db = getDb();

  // Join voice channel
  socket.on('join_voice', ({ channelId }: { channelId: string }) => {
    const channel = db.prepare("SELECT * FROM channels WHERE id = ? AND type = 'voice'").get(channelId) as any;
    if (!channel) return;

    // Check membership
    const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(channel.server_id, userId);
    if (!member) return;

    // Leave any previous voice channel
    leaveVoice(io, socket, userId);

    if (!voiceChannels.has(channelId)) {
      voiceChannels.set(channelId, new Set());
    }

    const channelUsers = voiceChannels.get(channelId)!;
    const existingUsers = Array.from(channelUsers);

    // Add user to voice channel
    channelUsers.add(userId);
    socketVoiceChannel.set(socket.id, channelId);
    socket.join(`voice:${channelId}`);

    // Send existing users to the new joiner
    socket.emit('voice_users', {
      channelId,
      users: existingUsers.map(uid => {
        const u = db.prepare('SELECT id, username, avatar_color FROM users WHERE id = ?').get(uid) as any;
        return u ? { id: u.id, username: u.username, avatarColor: u.avatar_color } : null;
      }).filter(Boolean)
    });

    // Notify others that user joined
    socket.to(`voice:${channelId}`).emit('user_joined_voice', {
      channelId,
      user: { id: userId, username }
    });
  });

  // Leave voice channel
  socket.on('leave_voice', () => {
    leaveVoice(io, socket, userId);
  });

  // WebRTC signaling relay
  socket.on('webrtc_offer', ({ targetUserId, offer, channelId }: { targetUserId: string; offer: object; channelId: string }) => {
    // Find target socket
    const targetSocketId = getUserSocketId(io, targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc_offer', { fromUserId: userId, offer, channelId });
    }
  });

  socket.on('webrtc_answer', ({ targetUserId, answer, channelId }: { targetUserId: string; answer: object; channelId: string }) => {
    const targetSocketId = getUserSocketId(io, targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc_answer', { fromUserId: userId, answer, channelId });
    }
  });

  socket.on('webrtc_ice', ({ targetUserId, candidate }: { targetUserId: string; candidate: object }) => {
    const targetSocketId = getUserSocketId(io, targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('webrtc_ice', { fromUserId: userId, candidate });
    }
  });

  // Screen share status
  socket.on('screen_share_start', ({ channelId }: { channelId: string }) => {
    socket.to(`voice:${channelId}`).emit('screen_sharing', { userId, channelId, active: true });
  });

  socket.on('screen_share_stop', ({ channelId }: { channelId: string }) => {
    socket.to(`voice:${channelId}`).emit('screen_sharing', { userId, channelId, active: false });
  });

  // Cleanup on disconnect
  socket.on('disconnect', () => {
    leaveVoice(io, socket, userId);
  });
}

function leaveVoice(io: Server, socket: Socket, userId: string): void {
  const channelId = socketVoiceChannel.get(socket.id);
  if (!channelId) return;

  const channelUsers = voiceChannels.get(channelId);
  if (channelUsers) {
    channelUsers.delete(userId);
    if (channelUsers.size === 0) {
      voiceChannels.delete(channelId);
    }
  }

  socketVoiceChannel.delete(socket.id);
  socket.leave(`voice:${channelId}`);
  socket.to(`voice:${channelId}`).emit('user_left_voice', { userId, channelId });
  io.to(`voice:${channelId}`).emit('screen_sharing', { userId, channelId, active: false });
}

function getUserSocketId(io: Server, userId: string): string | null {
  const sockets = io.sockets.sockets;
  for (const [socketId, s] of sockets) {
    const data = (s as any).data;
    if (data?.userId === userId) {
      return socketId;
    }
  }
  return null;
}
