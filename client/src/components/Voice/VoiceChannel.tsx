import React, { useEffect, useRef } from 'react';
import { Channel } from '../../types';
import { useWebRTC } from '../../hooks/useWebRTC';
import { useAuth } from '../../contexts/AuthContext';
import { VoiceUser } from '../../types';

interface VoiceChannelProps {
  channel: Channel;
}

function AudioPlayer({ stream }: { stream: MediaStream }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [stream]);
  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
}

function ScreenShareView({ stream, username }: { stream: MediaStream; username: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative rounded-xl overflow-hidden bg-black">
      <video ref={videoRef} autoPlay playsInline className="w-full h-auto max-h-96 object-contain" />
      <div className="absolute bottom-2 left-2 bg-black/60 rounded px-2 py-0.5 text-xs text-white">
        {username}'s screen
      </div>
    </div>
  );
}

function VoiceUserCard({ voiceUser, isLocal }: { voiceUser: VoiceUser; isLocal?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-2 p-4 rounded-xl bg-gaming-panel border transition-all ${
      voiceUser.isSpeaking
        ? 'border-gaming-accent shadow-lg shadow-gaming-accent/30 animate-pulse-glow'
        : 'border-gaming-border'
    }`}>
      <div className="relative">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold transition-all ${
            voiceUser.isSpeaking ? 'ring-2 ring-gaming-accent ring-offset-2 ring-offset-gaming-panel' : ''
          }`}
          style={{ backgroundColor: voiceUser.avatarColor }}
        >
          {voiceUser.username.slice(0, 2).toUpperCase()}
        </div>
        {voiceUser.isMuted && (
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gaming-dnd rounded-full flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          </div>
        )}
        {voiceUser.isScreenSharing && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-gaming-cyan rounded-full flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-gaming-text">
          {voiceUser.username} {isLocal && <span className="text-gaming-muted">(You)</span>}
        </p>
        {voiceUser.isSpeaking && (
          <p className="text-xs text-gaming-accent">Speaking...</p>
        )}
      </div>
    </div>
  );
}

export function VoiceChannel({ channel }: VoiceChannelProps) {
  const { user } = useAuth();
  const {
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
  } = useWebRTC(channel.id);

  const sharingUsers = voiceUsers.filter(u => u.isScreenSharing && u.stream);

  return (
    <div className="flex-1 flex flex-col bg-gaming-bg min-w-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gaming-border shadow-sm">
        <svg className="w-5 h-5 text-gaming-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
        <h2 className="font-semibold text-gaming-text">{channel.name}</h2>
        {isInVoice && (
          <span className="ml-auto text-xs text-gaming-online font-medium flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-gaming-online animate-pulse" />
            Connected
          </span>
        )}
      </div>

      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        {!isInVoice ? (
          /* Join prompt */
          <div className="flex flex-col items-center justify-center h-full gap-6">
            <div className="text-center">
              <div className="w-24 h-24 rounded-full bg-gaming-panel border border-gaming-border flex items-center justify-center mx-auto mb-4">
                <svg className="w-12 h-12 text-gaming-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gaming-text mb-2">{channel.name}</h3>
              <p className="text-gaming-muted text-sm mb-6">Voice channel — join to talk with your squad</p>
              <button
                onClick={joinVoice}
                className="px-8 py-3 bg-gaming-online hover:bg-gaming-online/80 text-white font-semibold rounded-xl transition-colors shadow-lg shadow-gaming-online/20"
              >
                Join Voice
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Screen shares */}
            {sharingUsers.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gaming-muted uppercase tracking-wide">Screen Shares</h3>
                {sharingUsers.map(u => u.stream && (
                  <ScreenShareView key={u.id} stream={u.stream} username={u.username} />
                ))}
                {isScreenSharing && screenStream && (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-gaming-cyan">
                    <div className="p-3 text-center text-gaming-cyan text-sm font-medium">
                      You are sharing your screen
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Voice users grid */}
            <div>
              <h3 className="text-sm font-semibold text-gaming-muted uppercase tracking-wide mb-3">
                In Voice — {voiceUsers.length + 1}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {/* Local user (you) */}
                {user && (
                  <VoiceUserCard
                    voiceUser={{
                      id: user.id,
                      username: user.username,
                      avatarColor: user.avatarColor,
                      isSpeaking: false,
                      isMuted,
                      isScreenSharing
                    }}
                    isLocal
                  />
                )}
                {/* Remote users */}
                {voiceUsers.map(vu => (
                  <React.Fragment key={vu.id}>
                    <VoiceUserCard voiceUser={vu} />
                    {vu.stream && <AudioPlayer stream={vu.stream} />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Voice controls */}
      {isInVoice && (
        <div className="p-4 border-t border-gaming-border bg-gaming-panel">
          <div className="flex items-center justify-center gap-3">
            {/* Mute toggle */}
            <button
              onClick={toggleMute}
              className={`p-3 rounded-xl transition-all ${
                isMuted
                  ? 'bg-gaming-dnd text-white shadow-lg shadow-gaming-dnd/30'
                  : 'bg-gaming-border text-gaming-text hover:bg-gaming-border/80'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              )}
            </button>

            {/* Screen share toggle */}
            <button
              onClick={isScreenSharing ? stopScreenShare : startScreenShare}
              className={`p-3 rounded-xl transition-all ${
                isScreenSharing
                  ? 'bg-gaming-cyan text-white shadow-lg shadow-gaming-cyan/30'
                  : 'bg-gaming-border text-gaming-text hover:bg-gaming-border/80'
              }`}
              title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </button>

            {/* Leave voice */}
            <button
              onClick={leaveVoice}
              className="p-3 rounded-xl bg-gaming-dnd hover:bg-gaming-dnd/80 text-white transition-all shadow-lg shadow-gaming-dnd/20"
              title="Disconnect"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
