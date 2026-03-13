import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// GET /api/channels/:id/messages
router.get('/:id/messages', (req: AuthRequest, res: Response) => {
  const db = getDb();

  // Verify user has access to this channel
  const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(req.params.id) as any;
  if (!channel) {
    res.status(404).json({ error: 'Channel not found' });
    return;
  }

  let hasAccess = false;
  if (channel.type === 'dm') {
    const part = db.prepare('SELECT 1 FROM dm_participants WHERE channel_id = ? AND user_id = ?').get(req.params.id, req.userId);
    hasAccess = !!part;
  } else {
    const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(channel.server_id, req.userId);
    hasAccess = !!member;
  }

  if (!hasAccess) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  const before = req.query.before as string | undefined;
  const limit = Math.min(parseInt(req.query.limit as string || '50'), 100);

  let messages: any[];
  if (before) {
    messages = db.prepare(`
      SELECT m.*, u.username, u.avatar_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.channel_id = ? AND m.created_at < (SELECT created_at FROM messages WHERE id = ?)
      ORDER BY m.created_at DESC
      LIMIT ?
    `).all(req.params.id, before, limit) as any[];
  } else {
    messages = db.prepare(`
      SELECT m.*, u.username, u.avatar_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.channel_id = ?
      ORDER BY m.created_at DESC
      LIMIT ?
    `).all(req.params.id, limit) as any[];
  }

  res.json(messages.reverse().map((m: any) => ({
    id: m.id,
    channelId: m.channel_id,
    senderId: m.sender_id,
    senderName: m.username,
    senderColor: m.avatar_color,
    encryptedContent: m.encrypted_content,
    nonce: m.nonce,
    createdAt: m.created_at
  })));
});

// GET /api/channels/:id — channel members (for DMs)
router.get('/:id/members', (req: AuthRequest, res: Response) => {
  const db = getDb();
  const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(req.params.id) as any;

  if (!channel) {
    res.status(404).json({ error: 'Channel not found' });
    return;
  }

  if (channel.type === 'dm') {
    const part = db.prepare('SELECT 1 FROM dm_participants WHERE channel_id = ? AND user_id = ?').get(req.params.id, req.userId);
    if (!part) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const members = db.prepare(`
      SELECT u.id, u.username, u.avatar_color, u.public_key, u.status
      FROM users u
      JOIN dm_participants dp ON u.id = dp.user_id
      WHERE dp.channel_id = ?
    `).all(req.params.id) as any[];

    res.json(members.map((m: any) => ({
      id: m.id,
      username: m.username,
      avatarColor: m.avatar_color,
      publicKey: m.public_key,
      status: m.status
    })));
  } else {
    const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(channel.server_id, req.userId);
    if (!member) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const members = db.prepare(`
      SELECT u.id, u.username, u.avatar_color, u.public_key, u.status
      FROM users u
      JOIN server_members sm ON u.id = sm.user_id
      WHERE sm.server_id = ?
    `).all(channel.server_id) as any[];

    res.json(members.map((m: any) => ({
      id: m.id,
      username: m.username,
      avatarColor: m.avatar_color,
      publicKey: m.public_key,
      status: m.status
    })));
  }
});

// POST /api/dm — create or get DM channel
router.post('/dm', (req: AuthRequest, res: Response) => {
  const { userId } = req.body;
  if (!userId || userId === req.userId) {
    res.status(400).json({ error: 'Invalid user' });
    return;
  }

  const db = getDb();

  // Check if DM already exists between these two users
  const existing = db.prepare(`
    SELECT dp1.channel_id
    FROM dm_participants dp1
    JOIN dm_participants dp2 ON dp1.channel_id = dp2.channel_id
    JOIN channels c ON dp1.channel_id = c.id
    WHERE dp1.user_id = ? AND dp2.user_id = ? AND c.type = 'dm'
  `).get(req.userId, userId) as any;

  if (existing) {
    const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(existing.channel_id) as any;
    const otherUser = db.prepare('SELECT id, username, avatar_color, status FROM users WHERE id = ?').get(userId) as any;
    res.json({ channelId: channel.id, user: { id: otherUser.id, username: otherUser.username, avatarColor: otherUser.avatar_color, status: otherUser.status } });
    return;
  }

  const otherUser = db.prepare('SELECT id, username, avatar_color, status FROM users WHERE id = ?').get(userId) as any;
  if (!otherUser) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const channelId = uuidv4();
  const createDm = db.transaction(() => {
    db.prepare("INSERT INTO channels (id, name, type) VALUES (?, ?, 'dm')").run(channelId, `dm-${req.userId}-${userId}`);
    db.prepare('INSERT INTO dm_participants (channel_id, user_id) VALUES (?, ?)').run(channelId, req.userId);
    db.prepare('INSERT INTO dm_participants (channel_id, user_id) VALUES (?, ?)').run(channelId, userId);
  });
  createDm();

  res.status(201).json({
    channelId,
    user: {
      id: otherUser.id,
      username: otherUser.username,
      avatarColor: otherUser.avatar_color,
      status: otherUser.status
    }
  });
});

export default router;
