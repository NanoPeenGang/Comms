export interface User {
  id: string;
  username: string;
  email: string;
  avatarColor: string;
  publicKey: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
}

export interface Server {
  id: string;
  name: string;
  iconColor: string;
  ownerId: string;
  inviteCode: string;
  channels?: Channel[];
  members?: Member[];
}

export interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'dm';
  position: number;
  serverId?: string;
}

export interface Member {
  id: string;
  username: string;
  avatarColor: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  role?: 'owner' | 'admin' | 'member';
  publicKey?: string;
}

export interface Message {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  encryptedContent: string; // JSON map of userId→ciphertext
  nonce: string;
  decryptedContent?: string; // populated client-side after decryption
  createdAt: string;
}

export interface VoiceUser {
  id: string;
  username: string;
  avatarColor: string;
  isSpeaking?: boolean;
  isMuted?: boolean;
  isScreenSharing?: boolean;
  stream?: MediaStream;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

export interface SocketContextType {
  socket: import('socket.io-client').Socket | null;
  connected: boolean;
}
