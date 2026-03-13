import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { authMiddleware, signToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

const AVATAR_COLORS = [
  '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#3b82f6', '#14b8a6', '#f97316', '#ec4899'
];

// POST /api/auth/register
router.post('/register', async (req, res: Response) => {
  const { username, email, password, publicKey } = req.body;

  if (!username || !email || !password || !publicKey) {
    res.status(400).json({ error: 'All fields required' });
    return;
  }

  if (username.length < 2 || username.length > 32) {
    res.status(400).json({ error: 'Username must be 2-32 characters' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
  if (existing) {
    res.status(409).json({ error: 'Email or username already taken' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = uuidv4();
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  db.prepare(`
    INSERT INTO users (id, username, email, password_hash, public_key, avatar_color)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, username, email, passwordHash, publicKey, avatarColor);

  const token = signToken(id, username);
  res.status(201).json({
    token,
    user: { id, username, email, avatarColor, publicKey, status: 'online' }
  });
});

// POST /api/auth/login
router.post('/login', async (req, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password required' });
    return;
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const token = signToken(user.id, user.username);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      avatarColor: user.avatar_color,
      publicKey: user.public_key,
      status: user.status
    }
  });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const user = db.prepare('SELECT id, username, email, avatar_color, public_key, status FROM users WHERE id = ?').get(req.userId) as any;

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    avatarColor: user.avatar_color,
    publicKey: user.public_key,
    status: user.status
  });
});

// GET /api/users/:id/publicKey
router.get('/users/:id/publicKey', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const user = db.prepare('SELECT id, username, public_key, avatar_color, status FROM users WHERE id = ?').get(req.params.id) as any;

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({
    id: user.id,
    username: user.username,
    publicKey: user.public_key,
    avatarColor: user.avatar_color,
    status: user.status
  });
});

export default router;
