import React from 'react';

const roleStyles = {
  SUPER_ADMIN: 'bg-red-600/15 text-red-400 border-red-500/35',
  ADMIN: 'bg-zinc-800 text-zinc-200 border-zinc-700',
  COACH: 'bg-zinc-900 text-zinc-200 border-zinc-700',
  ORGANIZER: 'bg-zinc-900 text-zinc-300 border-zinc-700',
  ATHLETE: 'bg-zinc-900 text-zinc-300 border-zinc-800',
  MINOR_ATHLETE: 'bg-zinc-900 text-zinc-400 border-zinc-800',
  GUEST: 'bg-zinc-900 text-zinc-500 border-zinc-800',
};

const statusStyles = {
  ACTIVE: 'bg-zinc-900 text-white border-zinc-700',
  SUSPENDED: 'bg-red-950/50 text-red-400 border-red-500/35',
  PENDING_VERIFICATION: 'bg-zinc-900 text-zinc-300 border-zinc-700',
  DELETED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
  PENDING: 'bg-zinc-900 text-zinc-300 border-zinc-700',
  REVIEWED: 'bg-zinc-800 text-zinc-200 border-zinc-700',
  ACTION_TAKEN: 'bg-red-950/50 text-red-400 border-red-500/35',
  DISMISSED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
  UPCOMING: 'bg-zinc-900 text-zinc-200 border-zinc-700',
  FINALIZING: 'bg-red-950/40 text-red-300 border-red-500/30',
  COMPLETED: 'bg-zinc-800 text-zinc-200 border-zinc-700',
  ARCHIVED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
};

export const RoleBadge = ({ role }) => {
  const style = roleStyles[role] || 'bg-zinc-900 text-zinc-400 border-zinc-800';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {role}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = statusStyles[status] || 'bg-zinc-900 text-zinc-400 border-zinc-800';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-red-500' : 'bg-current'}`} />
      {status}
    </span>
  );
};
