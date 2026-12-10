const UserRoles = {
  GUEST: 'GUEST',
  ATHLETE: 'ATHLETE',
  MINOR_ATHLETE: 'MINOR_ATHLETE',
  ORGANIZER: 'ORGANIZER',
  COACH: 'COACH',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

const UserStatuses = {
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  PENDING_INVITATION: 'PENDING_INVITATION',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
};

const RoleHierarchy = {
  [UserRoles.GUEST]: 0,
  [UserRoles.MINOR_ATHLETE]: 10,
  [UserRoles.ATHLETE]: 20,
  [UserRoles.ORGANIZER]: 30,
  [UserRoles.COACH]: 40,
  [UserRoles.ADMIN]: 80,
  [UserRoles.SUPER_ADMIN]: 100,
};

const Permissions = {
  WORKOUT_READ: 'workout:read',
  WORKOUT_WRITE: 'workout:write',
  ROUTINE_WRITE: 'routine:write',
  NUTRITION_WRITE: 'nutrition:write',
  SOCIAL_WRITE: 'social:write',
  COMPETITION_JOIN: 'competition:join',
  COMPETITION_MANAGE: 'competition:manage',
  COACH_ROSTER_MANAGE: 'coach:roster:manage',
  ADMIN_ACCESS: 'admin:access',
  ADMIN_USERS_MANAGE: 'admin:users:manage',
  ADMIN_ROLES_MANAGE: 'admin:roles:manage',
  ADMIN_MODERATION: 'admin:moderation',
  ADMIN_XP_ADJUST: 'admin:xp:adjust',
};

const ATHLETE_BASE_PERMISSIONS = [
  Permissions.WORKOUT_READ,
  Permissions.WORKOUT_WRITE,
  Permissions.ROUTINE_WRITE,
  Permissions.NUTRITION_WRITE,
  Permissions.SOCIAL_WRITE,
  Permissions.COMPETITION_JOIN,
];

const RolePermissions = Object.freeze({
  [UserRoles.GUEST]: Object.freeze([Permissions.WORKOUT_READ]),
  [UserRoles.MINOR_ATHLETE]: Object.freeze([...ATHLETE_BASE_PERMISSIONS]),
  [UserRoles.ATHLETE]: Object.freeze([...ATHLETE_BASE_PERMISSIONS]),
  [UserRoles.ORGANIZER]: Object.freeze([...ATHLETE_BASE_PERMISSIONS, Permissions.COMPETITION_MANAGE]),
  [UserRoles.COACH]: Object.freeze([
    ...ATHLETE_BASE_PERMISSIONS,
    Permissions.COMPETITION_MANAGE,
    Permissions.COACH_ROSTER_MANAGE,
  ]),
  [UserRoles.ADMIN]: Object.freeze([
    ...ATHLETE_BASE_PERMISSIONS,
    Permissions.COMPETITION_MANAGE,
    Permissions.COACH_ROSTER_MANAGE,
    Permissions.ADMIN_ACCESS,
    Permissions.ADMIN_USERS_MANAGE,
    Permissions.ADMIN_MODERATION,
    Permissions.ADMIN_XP_ADJUST,
  ]),
  [UserRoles.SUPER_ADMIN]: Object.freeze(Object.values(Permissions)),
});

const RolePermissionSets = Object.fromEntries(
  Object.entries(RolePermissions).map(([role, perms]) => [role, new Set(perms)])
);

function getPermissionsForRole(role) {
  return RolePermissions[role] || RolePermissions[UserRoles.GUEST];
}

function hasRoleOrHigher(role, minRole) {
  return (RoleHierarchy[role] ?? -1) >= (RoleHierarchy[minRole] ?? Infinity);
}

function hasPermission(userOrRole, permission) {
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole?.role;
  const set = RolePermissionSets[role] || RolePermissionSets[UserRoles.GUEST];
  return set.has(permission);
}

module.exports = {
  UserRoles,
  UserStatuses,
  RoleHierarchy,
  Permissions,
  RolePermissions,
  getPermissionsForRole,
  hasRoleOrHigher,
  hasPermission,
};
