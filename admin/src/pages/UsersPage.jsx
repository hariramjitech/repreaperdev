import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Search,
  Zap,
  UserX,
  UserCheck,
  Shield,
  UserPlus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { RoleBadge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState(null);
  const fetchRequestId = useRef(0);

  // Modals state
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollForm, setEnrollForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    role: 'ATHLETE',
  });

  const [roleModalUser, setRoleModalUser] = useState(null);
  const [newRole, setNewRole] = useState('ATHLETE');
  const [roleReason, setRoleReason] = useState('');

  const [xpModalUser, setXpModalUser] = useState(null);
  const [xpDelta, setXpDelta] = useState(100);
  const [xpReason, setXpReason] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchUsers = async (page = 1) => {
    const requestId = ++fetchRequestId.current;
    setLoading(true);
    setLoadError('');
    try {
      const res = await adminApi.getUsers({
        page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        role: roleFilter || undefined,
      });

      if (!Array.isArray(res?.data?.users) || !res.data.pagination) {
        throw new Error('The server returned an invalid user list.');
      }
      if (requestId !== fetchRequestId.current) return;
      setUsers(res.data.users);
      setPagination(res.data.pagination);
    } catch (err) {
      if (requestId === fetchRequestId.current) {
        setLoadError(err?.message || 'Could not load users. Check your connection and try again.');
      }
    } finally {
      if (requestId === fetchRequestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [roleFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchUsers(1);
  };

  // 1. Direct Member Enrollment
  const handleEnroll = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createMember(enrollForm);
      showToast(`Member ${enrollForm.email} registered!`);
      setEnrollModalOpen(false);
      setEnrollForm({ firstName: '', lastName: '', email: '', role: 'ATHLETE' });
      fetchUsers(1);
    } catch (err) {
      alert(err.message || 'Failed to enroll member');
    } finally {
      setSubmitting(false);
    }
  };

  // 2. Role Elevation
  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!roleModalUser) return;
    setSubmitting(true);
    try {
      await adminApi.updateUserRole(roleModalUser._id, {
        role: newRole,
        reason: roleReason.trim() || 'Role modification by Super Admin',
      });
      showToast(`Role updated to ${newRole}`);
      setRoleModalUser(null);
      setRoleReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to update role');
    } finally {
      setSubmitting(false);
    }
  };

  // 3. Status Toggle (Suspend / Activate)
  const handleToggleStatus = async (user) => {
    const nextStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!confirm(`Set ${user.email} status to ${nextStatus}?`)) return;
    try {
      await adminApi.updateUserStatus(user._id, {
        status: nextStatus,
        reason: `Status toggle to ${nextStatus}`,
      });
      showToast(`User set to ${nextStatus}`);
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  // 4. Adjust XP
  const handleAdjustXp = async (e) => {
    e.preventDefault();
    if (!xpModalUser) return;
    setSubmitting(true);
    try {
      await adminApi.adjustUserXp(xpModalUser._id, {
        xpDelta: Number(xpDelta),
        reason: xpReason.trim() || 'Admin manual XP calibration',
      });
      showToast(`Adjusted XP by ${xpDelta > 0 ? '+' : ''}${xpDelta}`);
      setXpModalUser(null);
      setXpDelta(100);
      setXpReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to adjust XP');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-emerald-500/50 text-emerald-400 text-xs font-semibold shadow-2xl animate-fade">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-red-500" />
            Users & Athletes
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Manage athlete accounts, elevate roles, and calibrate XP.
          </p>
        </div>

        <button
          onClick={() => setEnrollModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Enroll Member</span>
        </button>
      </div>

      {/* Search and Role Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
          />
        </form>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          <option value="ADMIN">ADMIN</option>
          <option value="COACH">COACH</option>
          <option value="ATHLETE">ATHLETE</option>
          <option value="MINOR_ATHLETE">MINOR_ATHLETE</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="rounded-xl bg-[#111318] border border-zinc-800/90 overflow-hidden">
        {loadError && (
          <div className="flex items-center justify-between gap-4 border-b border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200" role="alert">
            <span>{loadError}</span>
            <button
              onClick={() => fetchUsers(pagination.page)}
              disabled={loading}
              className="shrink-0 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Athlete / Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Level & Rank</th>
                <th className="py-3 px-4">Total XP</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-850">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500 text-xs">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
                    Loading user registry...
                  </td>
                </tr>
              ) : loadError && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400 text-xs">
                    The user list could not be loaded. Use Retry above to try again.
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400 text-xs">
                    No users found matching query.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const level = u.profile?.currentLevel || 1;
                  const rank = u.profile?.reaperRank || 'TRAINEE';
                  const xp = u.profile?.totalXp || 0;

                  return (
                    <tr key={u._id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">
                          {u.firstName || 'Athlete'} {u.lastName || ''}
                        </div>
                        <div className="text-zinc-500 text-xs font-mono">{u.email}</div>
                      </td>

                      <td className="py-3 px-4">
                        <RoleBadge role={u.role} />
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={u.status} />
                      </td>

                      <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                        <strong className="text-amber-400">LVL {level}</strong> • {rank}
                      </td>

                      <td className="py-3 px-4 font-mono text-xs font-semibold text-zinc-200">
                        {xp.toLocaleString()} XP
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setXpModalUser(u);
                              setXpDelta(100);
                              setXpReason('');
                            }}
                            title="Adjust XP"
                            className="p-1.5 rounded-md hover:bg-zinc-800 text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setRoleModalUser(u);
                              setNewRole(u.role);
                              setRoleReason('');
                            }}
                            title="Change Role"
                            className="p-1.5 rounded-md hover:bg-zinc-800 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(u)}
                            title={u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                            className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors cursor-pointer ${
                              u.status === 'ACTIVE' ? 'text-zinc-400 hover:text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="py-3 px-4 bg-zinc-900/60 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
          <div>
            Showing {users.length} of {pagination.total} registered accounts
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchUsers(pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-zinc-300">
              Page {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => fetchUsers(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal 1: Enroll Member */}
      <Modal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        title="Enroll Member"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleEnroll} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                First Name:
              </label>
              <input
                type="text"
                required
                placeholder="First name"
                value={enrollForm.firstName}
                onChange={(e) => setEnrollForm({ ...enrollForm, firstName: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Last Name:
              </label>
              <input
                type="text"
                placeholder="Last name"
                value={enrollForm.lastName}
                onChange={(e) => setEnrollForm({ ...enrollForm, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Email Address:
            </label>
            <input
              type="email"
              required
              placeholder="athlete@example.com"
              value={enrollForm.email}
              onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Role:
            </label>
            <select
              value={enrollForm.role}
              onChange={(e) => setEnrollForm({ ...enrollForm, role: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
            >
              <option value="ATHLETE">ATHLETE</option>
              <option value="COACH">COACH</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEnrollModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Enrolling...' : 'Confirm'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Update Role */}
      <Modal
        isOpen={!!roleModalUser}
        onClose={() => setRoleModalUser(null)}
        title="Update Role"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateRole} className="space-y-4">
          <div className="text-xs text-zinc-400">
            Target: <strong className="text-white">{roleModalUser?.email}</strong>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Role:
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="ADMIN">ADMIN</option>
              <option value="COACH">COACH</option>
              <option value="ATHLETE">ATHLETE</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRoleModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Role'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Adjust XP */}
      <Modal
        isOpen={!!xpModalUser}
        onClose={() => setXpModalUser(null)}
        title="Adjust Athlete XP"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustXp} className="space-y-4">
          <div className="text-xs text-zinc-400">
            Athlete: <strong className="text-white">{xpModalUser?.email}</strong>
            <div className="font-mono mt-0.5">Current XP: {xpModalUser?.profile?.totalXp || 0}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              XP Delta (Positive or negative):
            </label>
            <input
              type="number"
              required
              value={xpDelta}
              onChange={(e) => setXpDelta(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 font-mono"
            />
            <div className="flex gap-2 mt-2">
              {[+50, +100, +500, +1000, -100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setXpDelta(preset)}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-mono text-zinc-300 cursor-pointer"
                >
                  {preset > 0 ? `+${preset}` : preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setXpModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Applying...' : 'Apply XP'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
