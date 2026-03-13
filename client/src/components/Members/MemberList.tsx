import React from 'react';
import { Member } from '../../types';

interface MemberListProps {
  members: Member[];
}

function StatusDot({ status }: { status: Member['status'] }) {
  const colors = {
    online: 'bg-gaming-online',
    idle: 'bg-gaming-idle',
    dnd: 'bg-gaming-dnd',
    offline: 'bg-gaming-offline'
  };
  return <div className={`w-2.5 h-2.5 rounded-full ${colors[status] || colors.offline}`} />;
}

export function MemberList({ members }: MemberListProps) {
  const online = members.filter(m => m.status !== 'offline');
  const offline = members.filter(m => m.status === 'offline');

  const MemberItem = ({ member }: { member: Member }) => (
    <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-gaming-border/50 group cursor-pointer transition-colors">
      <div className="relative flex-shrink-0">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
          style={{ backgroundColor: member.avatarColor }}
        >
          {member.username.slice(0, 2).toUpperCase()}
        </div>
        <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-gaming-sidebar flex items-center justify-center">
          <StatusDot status={member.status} />
        </div>
      </div>
      <div className="min-w-0">
        <p className={`text-sm font-medium truncate ${member.status === 'offline' ? 'text-gaming-muted' : 'text-gaming-text'}`}>
          {member.username}
        </p>
        {member.role === 'owner' && (
          <p className="text-xs text-gaming-accent">Owner</p>
        )}
        {member.role === 'admin' && (
          <p className="text-xs text-gaming-cyan">Admin</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-60 bg-gaming-sidebar flex flex-col">
      <div className="px-4 py-3 border-b border-gaming-border">
        <h3 className="text-sm font-semibold text-gaming-muted">Members — {members.length}</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
        {online.length > 0 && (
          <div className="mb-2">
            <p className="text-xs font-semibold text-gaming-muted uppercase tracking-wide px-2 py-1">
              Online — {online.length}
            </p>
            {online.map(m => <MemberItem key={m.id} member={m} />)}
          </div>
        )}
        {offline.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gaming-muted uppercase tracking-wide px-2 py-1">
              Offline — {offline.length}
            </p>
            {offline.map(m => <MemberItem key={m.id} member={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}
