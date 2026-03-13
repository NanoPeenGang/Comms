import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

const SERVER_COLORS = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

// GET /api/servers — list user's servers
router.get('/', (req: AuthRequest, res: Response) => {
  const db = getDb();
  const servers = db.prepare(`
    SELECT s.id, s.name, s.icon_color, s.owner_id, s.invite_code, s.created_at
    FROM servers s
    JOIN server_members sm ON s.id = sm.server_id
    WHERE sm.user_id = ?
    ORDER BY s.created_at ASC
  `).all(req.userId) as any[];

  res.json(servers.map(s => ({
    id: s.id,
    name: s.name,
    iconColor: s.icon_color,
    ownerId: s.owner_id,
    inviteCode: s.invite_code
  })));
});

// POST /api/servers — create server
router.post('/', (req: AuthRequest, res: Response) => {
  const { name } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ error: 'Server name required' });
    return;
  }

  const db = getDb();
  const id = uuidv4();
  const inviteCode = Math.random().toString(36).slice(2, 10).toUpperCase();
  const iconColor = SERVER_COLORS[Math.floor(Math.random() * SERVER_COLORS.length)];

  const generalId = uuidv4();
  const voiceId = uuidv4();

  const createServer = db.transaction(() => {
    db.prepare(`INSERT INTO servers (id, name, icon_color, owner_id, invite_code) VALUES (?, ?, ?, ?, ?)`)
      .run(id, name.trim(), iconColor, req.userId, inviteCode);

    db.prepare(`INSERT INTO server_members (server_id, user_id, role) VALUES (?, ?, 'owner')`)
      .run(id, req.userId);

    // Create default channels
    db.prepare(`INSERT INTO channels (id, server_id, name, type, position) VALUES (?, ?, ?, 'text', 0)`)
      .run(generalId, id, 'general');
    db.prepare(`INSERT INTO channels (id, server_id, name, type, position) VALUES (?, ?, ?, 'voice', 1)`)
      .run(voiceId, id, 'Voice Lounge');
  });

  createServer();

  const channels = db.prepare('SELECT * FROM channels WHERE server_id = ? ORDER BY position').all(id) as any[];

  res.status(201).json({
    id,
    name: name.trim(),
    iconColor,
    ownerId: req.userId,
    inviteCode,
    channels: channels.map(c => ({ id: c.id, name: c.name, type: c.type, position: c.position }))
  });
});

// POST /api/servers/join — join by invite code
router.post('/join', (req: AuthRequest, res: Response) => {
  const { inviteCode } = req.body;
  if (!inviteCode) {
    res.status(400).json({ error: 'Invite code required' });
    return;
  }

  const db = getDb();
  const server = db.prepare('SELECT * FROM servers WHERE invite_code = ?').get(inviteCode.toUpperCase()) as any;

  if (!server) {
    res.status(404).json({ error: 'Invalid invite code' });
    return;
  }

  const alreadyMember = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(server.id, req.userId);
  if (alreadyMember) {
    res.status(409).json({ error: 'Already a member' });
    return;
  }

  db.prepare('INSERT INTO server_members (server_id, user_id) VALUES (?, ?)').run(server.id, req.userId);

  const channels = db.prepare('SELECT * FROM channels WHERE server_id = ? ORDER BY position').all(server.id) as any[];

  res.json({
    id: server.id,
    name: server.name,
    iconColor: server.icon_color,
    ownerId: server.owner_id,
    inviteCode: server.invite_code,
    channels: channels.map((c: any) => ({ id: c.id, name: c.name, type: c.type, position: c.position }))
  });
});

// GET /api/servers/:id — server details with channels + members
router.get('/:id', (req: AuthRequest, res: Response) => {
  const db = getDb();

  // Check membership
  const member = db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!member) {
    res.status(403).json({ error: 'Not a member' });
    return;
  }

  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id) as any;
  if (!server) {
    res.status(404).json({ error: 'Server not found' });
    return;
  }

  const channels = db.prepare('SELECT * FROM channels WHERE server_id = ? ORDER BY position').all(req.params.id) as any[];
  const members = db.prepare(`
    SELECT u.id, u.username, u.avatar_color, u.status, sm.role
    FROM users u
    JOIN server_members sm ON u.id = sm.user_id
    WHERE sm.server_id = ?
    ORDER BY u.username
  `).all(req.params.id) as any[];

  res.json({
    id: server.id,
    name: server.name,
    iconColor: server.icon_color,
    ownerId: server.owner_id,
    inviteCode: server.invite_code,
    channels: channels.map((c: any) => ({ id: c.id, name: c.name, type: c.type, position: c.position })),
    members: members.map((m: any) => ({
      id: m.id,
      username: m.username,
      avatarColor: m.avatar_color,
      status: m.status,
      role: m.role
    }))
  });
});

// POST /api/servers/:id/channels — create channel
router.post('/:id/channels', (req: AuthRequest, res: Response) => {
  const { name, type } = req.body;
  if (!name?.trim() || !['text', 'voice'].includes(type)) {
    res.status(400).json({ error: 'Name and valid type required' });
    return;
  }

  const db = getDb();
  const member = db.prepare("SELECT role FROM server_members WHERE server_id = ? AND user_id = ?").get(req.params.id, req.userId) as any;
  if (!member || !['owner', 'admin'].includes(member.role)) {
    res.status(403).json({ error: 'Insufficient permissions' });
    return;
  }

  const maxPos = db.prepare('SELECT MAX(position) as pos FROM channels WHERE server_id = ?').get(req.params.id) as any;
  const position = (maxPos?.pos ?? -1) + 1;

  const id = uuidv4();
  db.prepare('INSERT INTO channels (id, server_id, name, type, position) VALUES (?, ?, ?, ?, ?)').run(id, req.params.id, name.trim(), type, position);

  res.status(201).json({ id, name: name.trim(), type, position });
});

export default router;
