const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../src/config/env');
const { UserModel } = require('../../src/models/user.model');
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
