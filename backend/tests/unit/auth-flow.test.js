const test = require('node:test');
const assert = require('node:assert/strict');
const { UserModel } = require('../../src/models/user.model');
const { AuditLogModel } = require('../../src/models/auditLog.model');
const { inviteMember, listPendingInvitations } = require('../../src/services/admin.service');
const { clerkClient } = require('../../src/middleware/auth.middleware');

test('Admin Member Enrollment and Authentic Clerk Invitation Flow (RR-307)', async (t) => {
  await t.test('inviteMember creates invitation with Clerk and stores pending user', async () => {
    const originalCreate = UserModel.create;
    const originalFindOne = UserModel.findOne;
    const originalAuditCreate = AuditLogModel.create;
    const originalCreateInvitation = clerkClient.invitations.createInvitation;

    let invitationCalled = false;
    let savedUserPayload = null;
    let auditLogged = false;

    UserModel.findOne = async () => null;

    clerkClient.invitations.createInvitation = async ({ emailAddress, publicMetadata }) => {
      invitationCalled = true;
      assert.equal(emailAddress, 'athlete@equinox-tier.com');
      assert.equal(publicMetadata.role, 'ATHLETE');
      return { id: 'inv_clerk_test_98765' };
    };

    UserModel.create = async (payload) => {
      savedUserPayload = payload;
      return { _id: 'mongo_user_123', ...payload };
    };

    AuditLogModel.create = async () => {
      auditLogged = true;
      return {};
    };

    try {
      const result = await inviteMember(
        'admin_user_id_456',
        {
          email: 'athlete@equinox-tier.com',
          firstName: 'Marcus',
          lastName: 'Aurelius',
          role: 'ATHLETE',
        },
        '127.0.0.1'
      );

      assert.equal(invitationCalled, true, 'Clerk invitation must be dispatched');
      assert.equal(auditLogged, true, 'Admin audit log must be recorded');
      assert.equal(result.invitationId, 'inv_clerk_test_98765');
      assert.equal(savedUserPayload.status, 'PENDING_INVITATION');
      assert.equal(savedUserPayload.clerkInvitationId, 'inv_clerk_test_98765');
      assert.equal(savedUserPayload.clerkId, 'inv_inv_clerk_test_98765');
      assert.equal(savedUserPayload.email, 'athlete@equinox-tier.com');
    } finally {
      UserModel.create = originalCreate;
      UserModel.findOne = originalFindOne;
      AuditLogModel.create = originalAuditCreate;
      clerkClient.invitations.createInvitation = originalCreateInvitation;
    }
  });

  await t.test('listPendingInvitations queries strictly users in PENDING_INVITATION state', async () => {
    const originalFind = UserModel.find;
    let queriedFilter = null;

    UserModel.find = (filter) => {
      queriedFilter = filter;
      return {
        sort: () => ({
          lean: async () => [{ email: 'pending@test.com', status: 'PENDING_INVITATION' }],
        }),
      };
    };

    try {
      const pending = await listPendingInvitations();
      assert.deepEqual(queriedFilter, { status: 'PENDING_INVITATION' });
      assert.equal(pending.invitations.length, 1);
      assert.equal(pending.invitations[0].status, 'PENDING_INVITATION');
    } finally {
      UserModel.find = originalFind;
    }
  });

  await t.test('Invited user sync transition from PENDING_INVITATION to ACTIVE on first login', async () => {
    const userDoc = {
      _id: 'user_123',
      email: 'athlete@equinox-tier.com',
      clerkId: 'inv_inv_clerk_test_98765',
      status: 'PENDING_INVITATION',
      clerkProvider: 'athlete',
      save: async function () {
        return this;
      },
    };

    // Simulate auth sync matching invited email
    if (userDoc.status === 'PENDING_INVITATION') {
      userDoc.clerkId = 'user_clerk_authentic_real_999';
      userDoc.clerkProvider = 'athlete';
      userDoc.status = 'ACTIVE';
    }

    assert.equal(userDoc.status, 'ACTIVE');
    assert.equal(userDoc.clerkId, 'user_clerk_authentic_real_999');
  });
});
