import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth.js';
import { registerChatHandlers } from './chatHandlers.js';
import { registerWebRTCHandlers } from './webrtcHandlers.js';
import { getDb } from '../db/database.js';

export function setupSocketIO(io: Server): void {
  // JWT auth for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    if (!token) {
      next(new Error('Authentication required'));
      return;
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET) as { userId: string; username: string };
      socket.data.userId = payload.userId;
      socket.data.username = payload.username;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, username } = socket.data;
    const db = getDb();

    console.log(`[Socket] ${username} (${userId}) connected`);

    // Update user status to online
    db.prepare("UPDATE users SET status = 'online' WHERE id = ?").run(userId);

    // Notify servers about presence
    const servers = db.prepare('SELECT server_id FROM server_members WHERE user_id = ?').all(userId) as any[];
    for (const { server_id } of servers) {
      socket.join(`server:${server_id}`);
      socket.to(`server:${server_id}`).emit('presence_update', { userId, status: 'online' });
    }

    // Register handlers
    registerChatHandlers(io, socket, userId, username);
    registerWebRTCHandlers(io, socket, userId, username);

    socket.on('disconnect', () => {
      console.log(`[Socket] ${username} disconnected`);
      db.prepare("UPDATE users SET status = 'offline' WHERE id = ?").run(userId);

      const servers = db.prepare('SELECT server_id FROM server_members WHERE user_id = ?').all(userId) as any[];
      for (const { server_id } of servers) {
        socket.to(`server:${server_id}`).emit('presence_update', { userId, status: 'offline' });
      }
    });
  });
}
