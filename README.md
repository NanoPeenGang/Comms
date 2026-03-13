# Comms — Gaming Community Platform

A standalone Discord-like gaming community platform featuring instant messaging, voice calls, screen sharing, and end-to-end encryption.

## Features

- **Instant Messaging** — Real-time text channels with typing indicators, message history, and read receipts
- **Voice Calls** — Browser-native WebRTC peer-to-peer audio with voice activity detection (speaking indicators)
- **Screen Sharing** — Share your screen to anyone in a voice channel via WebRTC's `getDisplayMedia()` API
- **End-to-End Encryption** — All messages encrypted with NaCl box (Curve25519 DH + XSalsa20 + Poly1305). The server stores only ciphertext — it cannot read your messages
- **Gaming Community Servers** — Create servers, invite friends with an invite code, organize into text and voice channels
- **Dark Gaming UI** — Purple/cyan accent color scheme, custom scrollbars, voice activity animations

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Backend | Node.js + Express + Socket.io |
| WebRTC | simple-peer (voice + screen share) |
| E2E Encryption | tweetnacl-js (NaCl box) |
| Database | SQLite via better-sqlite3 |
| Styling | Tailwind CSS |
| Auth | JWT + bcrypt |

## Prerequisites

- Node.js 18+ and npm
- A modern browser (Chrome/Firefox/Edge for WebRTC + getDisplayMedia)

## Getting Started

```bash
# Clone and install all dependencies
git clone <repo-url>
cd Comms

# Install root, server, and client deps
cd server && npm install && cd ..
cd client && npm install && cd ..
npm install

# Start both server and client (from repo root)
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

## How E2E Encryption Works

1. **On Registration**: The client generates a NaCl box keypair. The public key is sent to the server. The private key is encrypted with your password and stored in `localStorage` — it never leaves your device.

2. **Sending a Message**: The client fetches the public keys of all channel members. For each member, it encrypts the message using `nacl.box(message, nonce, recipientPublicKey, yourSecretKey)`. The server stores a JSON map of `{ userId: encryptedCiphertext }` — a different ciphertext per recipient.

3. **Receiving a Message**: The client finds its own ciphertext from the map, decrypts it with `nacl.box.open(cipher, nonce, senderPublicKey, yourSecretKey)`.

4. **Server-side**: The server only ever sees base64 ciphertexts. It cannot decrypt messages.

## Project Structure

```
Comms/
├── server/          # Node.js backend (Express + Socket.io + SQLite)
│   └── src/
│       ├── db/         # SQLite schema + migrations
│       ├── routes/     # Auth, servers, channels REST API
│       ├── middleware/  # JWT auth
│       └── socket/     # Real-time: chat + WebRTC signaling
└── client/          # React frontend
    └── src/
        ├── contexts/   # Auth + Socket contexts
        ├── utils/      # tweetnacl E2E crypto helpers
        ├── hooks/      # useMessages, useWebRTC
        └── components/ # UI components (Auth, Chat, Voice, Layout)
```

## Usage Guide

1. **Register** with a username, email, and password (min 8 chars)
2. **Create a Server** using the `+` button in the left sidebar
3. **Invite friends** using the person+ icon next to the server name — share the invite code
4. **Text channels**: Click a `#channel` to chat
5. **Voice channels**: Click a voice channel and press "Join Voice" to connect
6. **Screen Share**: Once in voice, click the monitor icon to share your screen
7. **Mute**: Toggle your microphone with the mic button in voice controls

## Security Notes

- Private keys are stored encrypted in `localStorage` — clearing browser storage will require re-registration
- The server stores hashed passwords (bcrypt, 12 rounds)
- JWT tokens expire after 30 days
- WebRTC connections use STUN servers for NAT traversal (no TURN relay server included — add one for production use behind strict NAT)
- Messages are encrypted per-recipient with NaCl box (authenticated encryption)
