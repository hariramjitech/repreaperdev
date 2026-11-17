import React from 'react';

const roleStyles = {
  SUPER_ADMIN: 'bg-red-500/15 text-red-400 border-red-500/30',
  ADMIN: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  COACH: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  ORGANIZER: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  ATHLETE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  MINOR_ATHLETE: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  GUEST: 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30',
};

const statusStyles = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  SUSPENDED: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  PENDING_VERIFICATION: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  DELETED: 'bg-zinc-800 text-zinc-500 border-zinc-700/40',
  PENDING: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  REVIEWED: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  ACTION_TAKEN: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  DISMISSED: 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30',
};

export const RoleBadge = ({ role }) => {
  const style = roleStyles[role] || 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {role}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = statusStyles[status] || 'bg-zinc-700/30 text-zinc-400 border-zinc-600/30';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-current'}`} />
      {status}
    </span>
  );
};
