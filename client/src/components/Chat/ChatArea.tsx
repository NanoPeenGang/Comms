import React, { useEffect, useRef } from 'react';
import { Channel } from '../../types';
import { useMessages } from '../../hooks/useMessages';
import { useAuth } from '../../contexts/AuthContext';
import { MessageItem, DateDivider } from './MessageItem';
import { MessageInput } from './MessageInput';

interface ChatAreaProps {
  channel: Channel | null;
}

export function ChatArea({ channel }: ChatAreaProps) {
  const { user } = useAuth();
  const { messages, loading, typingUsers, sendMessage, startTyping, stopTyping } = useMessages(channel?.id ?? null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!channel) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gaming-bg">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-gaming-panel border border-gaming-border flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-gaming-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-gaming-text font-semibold text-lg mb-1">No channel selected</h3>
          <p className="text-gaming-muted text-sm">Pick a channel from the sidebar to start chatting</p>
        </div>
      </div>
    );
  }

  if (channel.type === 'voice') {
    return null; // Voice channels handled by VoiceChannel component
  }

  return (
    <div className="flex-1 flex flex-col bg-gaming-bg min-w-0">
      {/* Channel header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gaming-border shadow-sm">
        <span className="text-gaming-muted text-xl font-light">#</span>
        <h2 className="font-semibold text-gaming-text">{channel.name}</h2>
        <div className="ml-auto flex items-center gap-1.5 text-gaming-online text-xs font-medium">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          E2E Encrypted
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin w-6 h-6 border-2 border-gaming-accent border-t-transparent rounded-full" />
          </div>
        ) : messages.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <div className="w-16 h-16 rounded-full bg-gaming-panel border border-gaming-border flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-bold text-gaming-muted">#</span>
            </div>
            <h3 className="text-gaming-text font-semibold mb-1">Welcome to #{channel.name}!</h3>
            <p className="text-gaming-muted text-sm">This is the start of the #{channel.name} channel.</p>
            <p className="text-gaming-muted text-xs mt-2 flex items-center justify-center gap-1">
              <svg className="w-3 h-3 text-gaming-online" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              All messages are end-to-end encrypted
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => {
              const prevMsg = messages[i - 1];
              const showAvatar = !prevMsg || prevMsg.senderId !== msg.senderId ||
                (new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime()) > 5 * 60 * 1000;

              const showDate = !prevMsg ||
                new Date(msg.createdAt).toDateString() !== new Date(prevMsg.createdAt).toDateString();

              return (
                <React.Fragment key={msg.id}>
                  {showDate && <DateDivider date={msg.createdAt} />}
                  <MessageItem
                    message={msg}
                    isOwn={msg.senderId === user?.id}
                    showAvatar={showAvatar}
                  />
                </React.Fragment>
              );
            })}
          </>
        )}

        {/* Typing indicator */}
        {typingUsers.size > 0 && (
          <div className="px-4 py-1 flex items-center gap-2">
            <div className="flex gap-0.5">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 bg-gaming-muted rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            <span className="text-xs text-gaming-muted">
              {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageInput
        channelName={channel.name}
        onSend={sendMessage}
        onTypingStart={startTyping}
        onTypingStop={stopTyping}
      />
    </div>
  );
}
