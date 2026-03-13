import { useState, useEffect, useCallback, useRef } from 'react';
import { Message, Member } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { decryptMessage, encryptMessage, getSessionPrivateKey } from '../utils/crypto';

export function useMessages(channelId: string | null) {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const channelIdRef = useRef(channelId);
  channelIdRef.current = channelId;

  // Fetch members for public key lookup
  const fetchMembers = useCallback(async (cid: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/channels/${cid}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMembers(data);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
    }
  }, [token]);

  // Decrypt a message using sender's public key
  const decryptMsg = useCallback((msg: Message, membersList: Member[]): Message => {
    if (!user) return msg;
    const privateKey = getSessionPrivateKey();
    if (!privateKey) return { ...msg, decryptedContent: '[Key not loaded - re-login]' };

    const sender = membersList.find(m => m.id === msg.senderId);
    if (!sender?.publicKey) return { ...msg, decryptedContent: '[Unknown sender]' };

    const decrypted = decryptMessage(
      msg.encryptedContent,
      msg.nonce,
      sender.publicKey,
      user.id,
      privateKey
    );

    return { ...msg, decryptedContent: decrypted ?? '[Decryption failed]' };
  }, [user]);

  // Load message history
  useEffect(() => {
    if (!channelId || !token) {
      setMessages([]);
      return;
    }

    setLoading(true);
    setMessages([]);

    Promise.all([
      fetch(`/api/channels/${channelId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(r => r.json()),
      fetch(`/api/channels/${channelId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(r => r.json())
    ])
      .then(([msgs, mems]) => {
        setMembers(mems);
        const decrypted = (msgs as Message[]).map(msg => decryptMsg(msg, mems));
        setMessages(decrypted);
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    // Join channel room
    socket?.emit('join_channel', { channelId });
  }, [channelId, token, socket, decryptMsg]);

  // Listen for new messages
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: Message) => {
      if (msg.channelId !== channelIdRef.current) return;

      setMembers(prev => {
        const decrypted = decryptMsg(msg, prev);
        setMessages(m => [...m, decrypted]);
        return prev;
      });
    };

    const handleTyping = ({ userId, username, channelId: cid, typing }: {
      userId: string;
      username: string;
      channelId: string;
      typing: boolean;
    }) => {
      if (cid !== channelIdRef.current) return;
      setTypingUsers(prev => {
        const next = new Set(prev);
        if (typing) next.add(username);
        else next.delete(username);
        return next;
      });
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleTyping);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleTyping);
    };
  }, [socket, decryptMsg]);

  // Send message
  const sendMessage = useCallback(async (text: string) => {
    if (!socket || !channelId || !user || !text.trim()) return;

    const privateKey = getSessionPrivateKey();
    if (!privateKey) {
      console.error('No private key loaded');
      return;
    }

    let currentMembers = members;
    if (currentMembers.length === 0) {
      await fetchMembers(channelId);
      currentMembers = members;
    }

    // Ensure we encrypt for all members including ourselves
    const recipients = currentMembers.filter(m => m.publicKey).map(m => ({
      id: m.id,
      publicKey: m.publicKey!
    }));

    if (recipients.length === 0) return;

    const { encryptedContent, nonce } = encryptMessage(text.trim(), recipients, privateKey);

    socket.emit('send_message', { channelId, encryptedContent, nonce });
    socket.emit('typing_stop', { channelId });
  }, [socket, channelId, user, members, fetchMembers]);

  // Typing indicators
  const startTyping = useCallback(() => {
    if (!socket || !channelId) return;
    socket.emit('typing_start', { channelId });
  }, [socket, channelId]);

  const stopTyping = useCallback(() => {
    if (!socket || !channelId) return;
    socket.emit('typing_stop', { channelId });
  }, [socket, channelId]);

  return { messages, loading, typingUsers, sendMessage, startTyping, stopTyping, members };
}
