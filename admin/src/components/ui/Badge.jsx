import React from 'react';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  COACH: 'Coach',
  ORGANIZER: 'Organizer',
  ATHLETE: 'Athlete',
  MINOR_ATHLETE: 'Minor Athlete',
  GUEST: 'Guest',
};

const STATUS_LABELS = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  PENDING_VERIFICATION: 'Pending Verification',
  PENDING_INVITATION: 'Pending Invitation',
  DELETED: 'Deleted',
  PENDING: 'Pending',
  REVIEWED: 'Reviewed',
  ACTION_TAKEN: 'Action Taken',
  DISMISSED: 'Dismissed',
  UPCOMING: 'Upcoming',
  FINALIZING: 'Finalizing',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
};

function formatEnumLabel(value, map) {
  if (!value) return 'Unknown';
  if (map[value]) return map[value];
  return String(value)
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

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
  ACTIVE: 'bg-emerald-950/50 text-emerald-300 border-emerald-500/35',
  SUSPENDED: 'bg-red-950/50 text-red-400 border-red-500/35',
  PENDING_VERIFICATION: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
  PENDING_INVITATION: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
  DELETED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
  PENDING: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
  REVIEWED: 'bg-zinc-800 text-zinc-200 border-zinc-700',
  ACTION_TAKEN: 'bg-red-950/50 text-red-400 border-red-500/35',
  DISMISSED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
  UPCOMING: 'bg-zinc-900 text-zinc-200 border-zinc-700',
  FINALIZING: 'bg-amber-950/40 text-amber-300 border-amber-500/30',
  COMPLETED: 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30',
  ARCHIVED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
};

const statusDotColors = {
  ACTIVE: 'bg-emerald-400',
  COMPLETED: 'bg-emerald-400',
  SUSPENDED: 'bg-red-400',
  ACTION_TAKEN: 'bg-red-400',
  PENDING: 'bg-amber-400',
  PENDING_VERIFICATION: 'bg-amber-400',
  PENDING_INVITATION: 'bg-amber-400',
  FINALIZING: 'bg-amber-400',
};

export const RoleBadge = ({ role }) => {
  const style = roleStyles[role] || 'bg-zinc-900 text-zinc-400 border-zinc-800';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {formatEnumLabel(role, ROLE_LABELS)}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = statusStyles[status] || 'bg-zinc-900 text-zinc-400 border-zinc-800';
  const dotColor = statusDotColors[status] || 'bg-current';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {formatEnumLabel(status, STATUS_LABELS)}
    </span>
  );
};
