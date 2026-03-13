import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { getDb } from './db/database.js';
import authRouter from './routes/auth.js';
import serversRouter from './routes/servers.js';
import channelsRouter from './routes/channels.js';
import { setupSocketIO } from './socket/index.js';

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.use(cors({
  origin: CLIENT_URL,
  credentials: true
}));
app.use(express.json());

// Initialize database on startup
getDb();

// Routes
app.use('/api/auth', authRouter);
app.use('/api/servers', serversRouter);
app.use('/api/channels', channelsRouter);

// Users endpoint (for public key lookup)
app.use('/api/users', authRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Setup Socket.io
setupSocketIO(io);

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`\n🎮 Comms Gaming Platform Server`);
  console.log(`📡 HTTP + WebSocket: http://localhost:${PORT}`);
  console.log(`🔑 JWT auth enabled`);
  console.log(`🔒 E2E encryption via NaCl box (client-side)\n`);
});
