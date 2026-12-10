const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../src/config/env');
const { UserModel } = require('../../src/models/user.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { AuditLogModel } = require('../../src/models/auditLog.model');
const adminService = require('../../src/services/admin.service');

test('configured Super Admin email cannot be demoted', async () => {
  const originalEmailAllowlist = config.SUPER_ADMIN_EMAILS;
  const originalFindById = UserModel.findById;
  config.SUPER_ADMIN_EMAILS = ['owner@example.test'];
  UserModel.findById = async () => ({
    _id: 'target-user',
    clerkId: 'clerk-owner',
    email: 'Owner@Example.Test',
    role: 'SUPER_ADMIN',
  });

  try {
    await assert.rejects(
      adminService.updateUserRole('admin-user', 'target-user', 'ATHLETE', 'role test', '127.0.0.1'),
      (error) => error.statusCode === 403
    );
  } finally {
    config.SUPER_ADMIN_EMAILS = originalEmailAllowlist;
    UserModel.findById = originalFindById;
  }
});

test('DB-promoted Super Admin can be demoted when another active Super Admin exists', async () => {
  const originalEmailAllowlist = config.SUPER_ADMIN_EMAILS;
  const originalIdAllowlist = config.ADMIN_CLERK_USER_IDS;
  const originalFindById = UserModel.findById;
  const originalCountDocuments = UserModel.countDocuments;
  const originalProfileUpdateOne = ProfileModel.updateOne;
  const originalAuditCreate = AuditLogModel.create;

  config.SUPER_ADMIN_EMAILS = [];
  config.ADMIN_CLERK_USER_IDS = [];

  const targetUser = {
    _id: 'target-superadmin',
    clerkId: 'clerk-promoted',
    email: 'promoted@example.test',
    role: 'SUPER_ADMIN',
    save: async function save() {
      return this;
    },
  };

  UserModel.findById = async () => targetUser;
  UserModel.countDocuments = async () => 1;
  ProfileModel.updateOne = async () => ({ acknowledged: true });
  AuditLogModel.create = async () => ({ _id: 'audit-1' });

  try {
    const updated = await adminService.updateUserRole(
      'root-admin',
      'target-superadmin',
      'ADMIN',
      'Stepping down from super admin',
      '127.0.0.1'
    );
    assert.equal(updated.role, 'ADMIN');
  } finally {
    config.SUPER_ADMIN_EMAILS = originalEmailAllowlist;
    config.ADMIN_CLERK_USER_IDS = originalIdAllowlist;
    UserModel.findById = originalFindById;
    UserModel.countDocuments = originalCountDocuments;
    ProfileModel.updateOne = originalProfileUpdateOne;
    AuditLogModel.create = originalAuditCreate;
  }
});

test('last active Super Admin cannot be demoted', async () => {
  const originalEmailAllowlist = config.SUPER_ADMIN_EMAILS;
  const originalIdAllowlist = config.ADMIN_CLERK_USER_IDS;
  const originalFindById = UserModel.findById;
  const originalCountDocuments = UserModel.countDocuments;

  config.SUPER_ADMIN_EMAILS = [];
  config.ADMIN_CLERK_USER_IDS = [];

  UserModel.findById = async () => ({
    _id: 'last-superadmin',
    clerkId: 'clerk-last',
    email: 'last@example.test',
    role: 'SUPER_ADMIN',
  });
  UserModel.countDocuments = async () => 0;

  try {
    await assert.rejects(
      adminService.updateUserRole('last-superadmin', 'last-superadmin', 'ADMIN', 'Self demotion', '127.0.0.1'),
      (error) => error.statusCode === 400
    );
  } finally {
    config.SUPER_ADMIN_EMAILS = originalEmailAllowlist;
    config.ADMIN_CLERK_USER_IDS = originalIdAllowlist;
    UserModel.findById = originalFindById;
    UserModel.countDocuments = originalCountDocuments;
  }
});

test('configured Super Admin cannot be suspended by another Super Admin', async () => {
  const originalEmailAllowlist = config.SUPER_ADMIN_EMAILS;
  const originalFindById = UserModel.findById;

  config.SUPER_ADMIN_EMAILS = ['root@example.test'];
  UserModel.findById = async () => ({
    _id: 'root-admin',
    clerkId: 'clerk-root',
    email: 'root@example.test',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
  });

  try {
    await assert.rejects(
      adminService.updateUserStatus(
        'other-superadmin',
        'root-admin',
        'SUSPENDED',
        'Invalid suspension',
        '127.0.0.1',
        { actorRole: 'SUPER_ADMIN' }
      ),
      (error) => error.statusCode === 403
    );
  } finally {
    config.SUPER_ADMIN_EMAILS = originalEmailAllowlist;
    UserModel.findById = originalFindById;
  }
});
