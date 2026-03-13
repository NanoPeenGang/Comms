import React from 'react';
import { Message } from '../../types';

interface MessageItemProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString();
}

export function MessageItem({ message, isOwn: _isOwn, showAvatar }: MessageItemProps) {
  const content = message.decryptedContent;
  const isEncrypted = !content || content === '[Decryption failed]' || content === '[Key not loaded - re-login]';

  return (
    <div className={`flex gap-3 px-4 py-0.5 hover:bg-gaming-border/20 group transition-colors ${showAvatar ? 'mt-4' : ''}`}>
      {/* Avatar or spacer */}
      <div className="w-10 flex-shrink-0">
        {showAvatar ? (
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold mt-0.5"
            style={{ backgroundColor: message.senderColor }}
          >
            {message.senderName.slice(0, 2).toUpperCase()}
          </div>
        ) : (
          <div className="h-5 flex items-center justify-end opacity-0 group-hover:opacity-100">
            <span className="text-xs text-gaming-muted">{formatTime(message.createdAt)}</span>
          </div>
        )}
      </div>

      {/* Message content */}
      <div className="flex-1 min-w-0">
        {showAvatar && (
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="font-semibold text-gaming-text text-sm">{message.senderName}</span>
            <span className="text-xs text-gaming-muted">{formatTime(message.createdAt)}</span>
          </div>
        )}
        <div className={`text-sm leading-relaxed ${isEncrypted ? 'italic text-gaming-muted' : 'text-gaming-text'}`}>
          {content || (
            <span className="flex items-center gap-1.5 text-gaming-muted italic">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Encrypted message
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function DateDivider({ date }: { date: string }) {
  return (
    <div className="flex items-center gap-4 px-4 my-3">
      <div className="flex-1 h-px bg-gaming-border" />
      <span className="text-xs text-gaming-muted font-medium">{formatDate(date)}</span>
      <div className="flex-1 h-px bg-gaming-border" />
    </div>
  );
}
