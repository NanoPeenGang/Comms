import React, { useState, useRef, useCallback } from 'react';

interface MessageInputProps {
  channelName: string;
  onSend: (text: string) => Promise<void>;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
}

export function MessageInput({ channelName, onSend, onTypingStart, onTypingStop, disabled }: MessageInputProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const typingRef = useRef(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);

    if (!typingRef.current) {
      typingRef.current = true;
      onTypingStart();
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      typingRef.current = false;
      onTypingStop();
    }, 2000);
  };

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed || sending || disabled) return;

    setSending(true);
    try {
      await onSend(trimmed);
      setText('');
      typingRef.current = false;
      onTypingStop();
    } finally {
      setSending(false);
    }
  }, [text, sending, disabled, onSend, onTypingStop]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center gap-2 bg-gaming-border/50 border border-gaming-border rounded-xl px-4 py-3 focus-within:border-gaming-accent/50 transition-colors">
        {/* Lock icon showing E2E */}
        <svg className="w-4 h-4 text-gaming-online flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
        </svg>

        <input
          type="text"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Select a channel to chat...' : `Message #${channelName}`}
          disabled={disabled || sending}
          className="flex-1 bg-transparent text-gaming-text placeholder-gaming-muted text-sm focus:outline-none disabled:opacity-50"
        />

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!text.trim() || sending || disabled}
          className="p-1.5 text-gaming-muted hover:text-gaming-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
      <p className="text-xs text-gaming-muted mt-1 ml-1">
        🔒 Messages are end-to-end encrypted with NaCl box (Curve25519 + XSalsa20)
      </p>
    </div>
  );
}
