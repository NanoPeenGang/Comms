import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';

const typingTimers: Map<string, NodeJS.Timeout> = new Map();

export function registerChatHandlers(io: Server, socket: Socket, userId: string, username: string): void {
  const db = getDb();

  // Join a server room
  socket.on('join_server', ({ serverId }: { serverId: string }) => {
    const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(serverId, userId);
    if (member) {
      socket.join(`server:${serverId}`);
    }
  });

  // Join a channel room
  socket.on('join_channel', ({ channelId }: { channelId: string }) => {
    const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(channelId) as any;
    if (!channel) return;

    let hasAccess = false;
    if (channel.type === 'dm') {
      const part = db.prepare('SELECT 1 FROM dm_participants WHERE channel_id = ? AND user_id = ?').get(channelId, userId);
      hasAccess = !!part;
    } else {
      const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(channel.server_id, userId);
      hasAccess = !!member;
    }

    if (hasAccess) {
      socket.join(`channel:${channelId}`);
    }
  });

  // Send message
  socket.on('send_message', ({ channelId, encryptedContent, nonce }: {
    channelId: string;
    encryptedContent: string;
    nonce: string;
  }) => {
    if (!channelId || !encryptedContent || !nonce) return;

    const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(channelId) as any;
    if (!channel) return;

    // Verify access
    let hasAccess = false;
    if (channel.type === 'dm') {
      const part = db.prepare('SELECT 1 FROM dm_participants WHERE channel_id = ? AND user_id = ?').get(channelId, userId);
      hasAccess = !!part;
    } else {
      const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(channel.server_id, userId);
      hasAccess = !!member;
    }

    if (!hasAccess) return;

    const user = db.prepare('SELECT username, avatar_color FROM users WHERE id = ?').get(userId) as any;
    const messageId = uuidv4();

    db.prepare(`
      INSERT INTO messages (id, channel_id, sender_id, encrypted_content, nonce)
      VALUES (?, ?, ?, ?, ?)
    `).run(messageId, channelId, userId, encryptedContent, nonce);

    const message = {
      id: messageId,
      channelId,
      senderId: userId,
      senderName: user?.username || username,
      senderColor: user?.avatar_color || '#7c3aed',
      encryptedContent,
      nonce,
      createdAt: new Date().toISOString()
    };

    io.to(`channel:${channelId}`).emit('new_message', message);
  });

  // Typing indicators
  socket.on('typing_start', ({ channelId }: { channelId: string }) => {
    const key = `${userId}:${channelId}`;
    if (typingTimers.has(key)) {
      clearTimeout(typingTimers.get(key)!);
    }
    socket.to(`channel:${channelId}`).emit('user_typing', { userId, username, channelId, typing: true });

    const timer = setTimeout(() => {
      socket.to(`channel:${channelId}`).emit('user_typing', { userId, username, channelId, typing: false });
      typingTimers.delete(key);
    }, 3000);
    typingTimers.set(key, timer);
  });

  socket.on('typing_stop', ({ channelId }: { channelId: string }) => {
    const key = `${userId}:${channelId}`;
    if (typingTimers.has(key)) {
      clearTimeout(typingTimers.get(key)!);
      typingTimers.delete(key);
    }
    socket.to(`channel:${channelId}`).emit('user_typing', { userId, username, channelId, typing: false });
  });

  // Status update
  socket.on('update_status', ({ status }: { status: string }) => {
    const validStatuses = ['online', 'idle', 'dnd', 'offline'];
    if (!validStatuses.includes(status)) return;

    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, userId);

    // Notify all servers this user is in
    const servers = db.prepare('SELECT server_id FROM server_members WHERE user_id = ?').all(userId) as any[];
    for (const { server_id } of servers) {
      io.to(`server:${server_id}`).emit('presence_update', { userId, status });
    }
  });
}
