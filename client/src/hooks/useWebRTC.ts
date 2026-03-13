import { useState, useEffect, useRef, useCallback } from 'react';
import SimplePeer from 'simple-peer';
import { useSocket } from '../contexts/SocketContext';
import { VoiceUser } from '../types';

interface PeerEntry {
  peer: SimplePeer.Instance;
  userId: string;
}

export function useWebRTC(channelId: string | null) {
  const { socket } = useSocket();
  const [voiceUsers, setVoiceUsers] = useState<VoiceUser[]>([]);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isInVoice, setIsInVoice] = useState(false);
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const channelIdRef = useRef(channelId);
  channelIdRef.current = channelId;

  // Voice Activity Detection
  const setupVAD = useCallback((stream: MediaStream, userId: string) => {
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let speaking = false;

      const check = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const nowSpeaking = avg > 15;

        if (nowSpeaking !== speaking) {
          speaking = nowSpeaking;
          setVoiceUsers(prev => prev.map(u =>
            u.id === userId ? { ...u, isSpeaking: speaking } : u
          ));
        }
        requestAnimationFrame(check);
      };
      check();
    } catch (e) {
      console.warn('VAD setup failed:', e);
    }
  }, []);

  const createPeer = useCallback((targetUserId: string, initiator: boolean, stream: MediaStream): SimplePeer.Instance => {
    const peer = new SimplePeer({
      initiator,
      stream,
      trickle: true,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    peer.on('signal', (data) => {
      if (data.type === 'offer') {
        socket?.emit('webrtc_offer', { targetUserId, offer: data, channelId: channelIdRef.current });
      } else if (data.type === 'answer') {
        socket?.emit('webrtc_answer', { targetUserId, answer: data, channelId: channelIdRef.current });
      } else {
        socket?.emit('webrtc_ice', { targetUserId, candidate: data });
      }
    });

    peer.on('stream', (remoteStream) => {
      setVoiceUsers(prev => prev.map(u =>
        u.id === targetUserId ? { ...u, stream: remoteStream } : u
      ));
      setupVAD(remoteStream, targetUserId);
    });

    peer.on('error', (err) => {
      console.warn(`[WebRTC] Peer error with ${targetUserId}:`, err);
      peersRef.current.delete(targetUserId);
    });

    peer.on('close', () => {
      peersRef.current.delete(targetUserId);
    });

    return peer;
  }, [socket, setupVAD]);

  // Join voice channel
  const joinVoice = useCallback(async () => {
    if (!socket || !channelId) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setupVAD(stream, 'self');

      socket.emit('join_voice', { channelId });
      setIsInVoice(true);
    } catch (err) {
      console.error('[WebRTC] Failed to get microphone:', err);
      alert('Could not access microphone. Please check permissions.');
    }
  }, [socket, channelId, setupVAD]);

  // Leave voice channel
  const leaveVoice = useCallback(() => {
    if (!socket) return;

    // Close all peers
    for (const { peer } of peersRef.current.values()) {
      peer.destroy();
    }
    peersRef.current.clear();

    // Stop streams
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    screenStream?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setScreenStream(null);
    setIsScreenSharing(false);
    setVoiceUsers([]);
    setIsInVoice(false);

    socket.emit('leave_voice');
  }, [socket, screenStream]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  }, []);

  // Start screen share
  const startScreenShare = useCallback(async () => {
    if (!socket || !channelId) return;

    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      setScreenStream(display);
      setIsScreenSharing(true);

      // Add video track to all existing peers
      const videoTrack = display.getVideoTracks()[0];
      for (const { peer } of peersRef.current.values()) {
        try {
          peer.addTrack(videoTrack, display);
        } catch (e) {
          console.warn('[WebRTC] Could not add screen track to peer:', e);
        }
      }

      socket.emit('screen_share_start', { channelId });

      // Stop when user ends screen share
      videoTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      console.error('[WebRTC] Screen share failed:', err);
    }
  }, [socket, channelId]);

  // Stop screen share
  const stopScreenShare = useCallback(() => {
    if (!socket || !channelId) return;

    screenStream?.getTracks().forEach(t => t.stop());
    setScreenStream(null);
    setIsScreenSharing(false);
    socket.emit('screen_share_stop', { channelId });
  }, [socket, channelId, screenStream]);

  // Socket event handlers for WebRTC signaling
  useEffect(() => {
    if (!socket) return;

    const handleVoiceUsers = ({ channelId: cid, users }: { channelId: string; users: VoiceUser[] }) => {
      if (cid !== channelIdRef.current) return;
      setVoiceUsers(users.map(u => ({ ...u, isSpeaking: false, isMuted: false })));

      // Initiate connections to all existing users
      const stream = localStreamRef.current;
      if (!stream) return;

      for (const voiceUser of users) {
        if (!peersRef.current.has(voiceUser.id)) {
          const peer = createPeer(voiceUser.id, true, stream);
          peersRef.current.set(voiceUser.id, { peer, userId: voiceUser.id });
        }
      }
    };

    const handleUserJoinedVoice = ({ channelId: cid, user }: { channelId: string; user: VoiceUser }) => {
      if (cid !== channelIdRef.current) return;
      setVoiceUsers(prev => {
        if (prev.find(u => u.id === user.id)) return prev;
        return [...prev, { ...user, isSpeaking: false, isMuted: false }];
      });
      // Don't initiate — they will initiate to us
    };

    const handleUserLeftVoice = ({ userId }: { userId: string }) => {
      peersRef.current.get(userId)?.peer.destroy();
      peersRef.current.delete(userId);
      setVoiceUsers(prev => prev.filter(u => u.id !== userId));
    };

    const handleOffer = ({ fromUserId, offer }: { fromUserId: string; offer: SimplePeer.SignalData }) => {
      const stream = localStreamRef.current;
      if (!stream) return;

      let peerEntry = peersRef.current.get(fromUserId);
      if (!peerEntry) {
        const peer = createPeer(fromUserId, false, stream);
        peerEntry = { peer, userId: fromUserId };
        peersRef.current.set(fromUserId, peerEntry);
      }
      peerEntry.peer.signal(offer);
    };

    const handleAnswer = ({ fromUserId, answer }: { fromUserId: string; answer: SimplePeer.SignalData }) => {
      peersRef.current.get(fromUserId)?.peer.signal(answer);
    };

    const handleIce = ({ fromUserId, candidate }: { fromUserId: string; candidate: SimplePeer.SignalData }) => {
      peersRef.current.get(fromUserId)?.peer.signal(candidate);
    };

    const handleScreenSharing = ({ userId, active }: { userId: string; channelId: string; active: boolean }) => {
      setVoiceUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, isScreenSharing: active } : u
      ));
    };

    socket.on('voice_users', handleVoiceUsers);
    socket.on('user_joined_voice', handleUserJoinedVoice);
    socket.on('user_left_voice', handleUserLeftVoice);
    socket.on('webrtc_offer', handleOffer);
    socket.on('webrtc_answer', handleAnswer);
    socket.on('webrtc_ice', handleIce);
    socket.on('screen_sharing', handleScreenSharing);

    return () => {
      socket.off('voice_users', handleVoiceUsers);
      socket.off('user_joined_voice', handleUserJoinedVoice);
      socket.off('user_left_voice', handleUserLeftVoice);
      socket.off('webrtc_offer', handleOffer);
      socket.off('webrtc_answer', handleAnswer);
      socket.off('webrtc_ice', handleIce);
      socket.off('screen_sharing', handleScreenSharing);
    };
  }, [socket, createPeer]);

  // Cleanup on channel change
  useEffect(() => {
    return () => {
      if (isInVoice) leaveVoice();
    };
  }, [channelId]);

  return {
    voiceUsers,
    localStream,
    screenStream,
    isMuted,
    isScreenSharing,
    isInVoice,
    joinVoice,
    leaveVoice,
    toggleMute,
    startScreenShare,
    stopScreenShare
  };
}
