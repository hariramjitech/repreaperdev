import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Shield,
  Zap,
  UserX,
  UserCheck,
  Download,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Check,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useAdminAuth } from '../context/AdminAuthContext';
import { RoleBadge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const UsersPage = () => {
  const { isSuperAdmin } = useAdminAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successToast, setSuccessToast] = useState(null);

  // Modals state
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [newRole, setNewRole] = useState('ATHLETE');
  const [roleReason, setRoleReason] = useState('');

  const [statusModalUser, setStatusModalUser] = useState(null);
  const [newStatus, setNewStatus] = useState('ACTIVE');
  const [statusReason, setStatusReason] = useState('');

  const [xpModalUser, setXpModalUser] = useState(null);
  const [xpDelta, setXpDelta] = useState(100);
  const [xpReason, setXpReason] = useState('');

  const [isExporting, setIsExporting] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getUsers({
        page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      });

      if (res?.data) {
        setUsers(res.data.users || []);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err.message || 'Failed to retrieve user registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers(1);
  };

  // Toast auto-clear
  const showToast = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  // 1. Submit Role Update
  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!roleModalUser) return;
    setActionLoading(true);
    try {
      await adminApi.updateUserRole(roleModalUser._id, {
        role: newRole,
        reason: roleReason.trim() || 'Role modification by Super Admin',
      });
      showToast(`User ${roleModalUser.email} elevated to ${newRole}`);
      setRoleModalUser(null);
      setRoleReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to update user role');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Submit Status Update
  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!statusModalUser) return;
    setActionLoading(true);
    try {
      await adminApi.updateUserStatus(statusModalUser._id, {
        status: newStatus,
        reason: statusReason.trim() || `Status updated to ${newStatus}`,
      });
      showToast(`User ${statusModalUser.email} status changed to ${newStatus}`);
      setStatusModalUser(null);
      setStatusReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to update user status');
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Submit XP Adjustment
  const handleAdjustXp = async (e) => {
    e.preventDefault();
    if (!xpModalUser) return;
    setActionLoading(true);
    try {
      await adminApi.adjustUserXp(xpModalUser._id, {
        xpDelta: Number(xpDelta),
        reason: xpReason.trim() || 'Administrative manual XP adjustment',
      });
      showToast(`Successfully adjusted XP for ${xpModalUser.email} by ${xpDelta > 0 ? '+' : ''}${xpDelta}`);
      setXpModalUser(null);
      setXpReason('');
      setXpDelta(100);
      fetchUsers(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to adjust XP');
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Download India DPDP Data Archive
  const handleExportDpdp = async (user) => {
    setIsExporting(true);
    try {
      const res = await adminApi.exportUserDataDpdp(user._id);
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `DPDP_EXPORT_${user.email || user._id}_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast(`Statutory DPDP archive generated for ${user.email}`);
    } catch (err) {
      alert(err.message || 'Failed to generate DPDP export');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-sm shadow-xl shadow-black/60 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-red-500" />
            Athlete & User Governance
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            View, search, elevate roles, suspend accounts, and audit user records across the cluster.
          </p>
        </div>

        <button
          onClick={() => fetchUsers(pagination.page)}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
          Refresh Directory
        </button>
      </div>

      {/* Search and Filters Bar */}
      <div className="p-4 rounded-xl bg-[#12161c] border border-zinc-800/80 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search by email, first or last name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="ADMIN">ADMIN</option>
              <option value="COACH">COACH</option>
              <option value="ORGANIZER">ORGANIZER</option>
              <option value="ATHLETE">ATHLETE</option>
              <option value="MINOR_ATHLETE">MINOR_ATHLETE</option>
              <option value="GUEST">GUEST</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold tracking-wide transition-colors"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Users Registry Table */}
      <div className="rounded-xl bg-[#12161c] border border-zinc-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Athlete / Account</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Level & Rank</th>
                <th className="py-3 px-4">Total XP</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
                    Querying MongoDB user directory...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    No users found matching query.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const initials = `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase() || 'U';
                  const rankName = u.profile?.reaperRank || 'TRAINEE';
                  const level = u.profile?.currentLevel || 1;
                  const xp = u.profile?.totalXp || 0;

                  return (
                    <tr key={u._id} className="hover:bg-zinc-850/40 transition-colors">
                      {/* Name & Email */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-xs text-zinc-300">
                            {initials}
                          </div>
                          <div>
                            <div className="font-semibold text-zinc-100">
                              {u.firstName || ''} {u.lastName || ''}
                            </div>
                            <div className="text-zinc-400 text-xs font-mono">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3 px-4">
                        <RoleBadge role={u.role} />
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <StatusBadge status={u.status} />
                      </td>

                      {/* Rank & Level */}
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs">
                          <span className="text-amber-400 font-bold">LVL {level}</span>
                          <span className="text-zinc-500 mx-1.5">•</span>
                          <span className="text-zinc-300">{rankName}</span>
                        </div>
                      </td>

                      {/* XP */}
                      <td className="py-3 px-4 font-mono text-zinc-300 font-semibold">
                        {xp.toLocaleString()} XP
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Adjust XP */}
                          <button
                            onClick={() => {
                              setXpModalUser(u);
                              setXpDelta(100);
                              setXpReason('');
                            }}
                            title="Adjust XP"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 hover:text-amber-300 transition-colors"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>

                          {/* Role Elevation */}
                          <button
                            onClick={() => {
                              setRoleModalUser(u);
                              setNewRole(u.role);
                              setRoleReason('');
                            }}
                            title={isSuperAdmin ? 'Elevate Role' : 'Super Admin Role Elevation Required'}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-red-400 hover:text-red-300 transition-colors"
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </button>

                          {/* Status Toggle */}
                          <button
                            onClick={() => {
                              setStatusModalUser(u);
                              setNewStatus(u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
                              setStatusReason('');
                            }}
                            title={u.status === 'ACTIVE' ? 'Suspend User' : 'Activate User'}
                            className={`p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors ${
                              u.status === 'ACTIVE'
                                ? 'text-zinc-400 hover:text-rose-400'
                                : 'text-emerald-400 hover:text-emerald-300'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? (
                              <UserX className="w-3.5 h-3.5" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* India DPDP Export */}
                          <button
                            onClick={() => handleExportDpdp(u)}
                            title="Export DPDP Compliance Data Packet"
                            disabled={isExporting}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-400 hover:text-cyan-300 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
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
            Showing {users.length} of {pagination.total} registered athletes
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchUsers(pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-zinc-300">
              Page {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => fetchUsers(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal 1: Update Role */}
      <Modal
        isOpen={!!roleModalUser}
        onClose={() => setRoleModalUser(null)}
        title="Elevate User Role"
      >
        <form onSubmit={handleUpdateRole} className="space-y-4">
          <div>
            <div className="text-xs text-zinc-400 mb-1">Target Account:</div>
            <div className="font-semibold text-zinc-100 text-sm">
              {roleModalUser?.email} ({roleModalUser?.firstName} {roleModalUser?.lastName})
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Assigned Security Role:
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-red-500"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN (Full Platform Authority)</option>
              <option value="ADMIN">ADMIN (Moderator & Operational)</option>
              <option value="COACH">COACH (Coach & Squad Access)</option>
              <option value="ORGANIZER">ORGANIZER (Competition Organizer)</option>
              <option value="ATHLETE">ATHLETE (Standard Athlete)</option>
              <option value="MINOR_ATHLETE">MINOR_ATHLETE (DPDP Guarded)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Reason for Elevation / Modification (Mandatory for Audit Trail):
            </label>
            <textarea
              required
              rows={3}
              value={roleReason}
              onChange={(e) => setRoleReason(e.target.value)}
              placeholder="e.g. Appointed as system administrator for competitive season 2026..."
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRoleModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
            >
              {actionLoading ? 'Saving...' : 'Commit Role Change'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Update Status */}
      <Modal
        isOpen={!!statusModalUser}
        onClose={() => setStatusModalUser(null)}
        title="Update Account Status"
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <div>
            <div className="text-xs text-zinc-400 mb-1">Target Account:</div>
            <div className="font-semibold text-zinc-100 text-sm">
              {statusModalUser?.email}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              New Status:
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-red-500"
            >
              <option value="ACTIVE">ACTIVE (Full access)</option>
              <option value="SUSPENDED">SUSPENDED (Locked out of platform)</option>
              <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Reason (Audit Logged):
            </label>
            <textarea
              required
              rows={3}
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder="e.g. Terms of service violation / unblocked after review..."
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStatusModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className={`px-4 py-2 rounded-lg text-xs font-bold text-white ${
                newStatus === 'SUSPENDED' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {actionLoading ? 'Updating...' : `Set to ${newStatus}`}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Adjust XP */}
      <Modal
        isOpen={!!xpModalUser}
        onClose={() => setXpModalUser(null)}
        title="Manual XP Adjustment"
      >
        <form onSubmit={handleAdjustXp} className="space-y-4">
          <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              Adjusting XP recalculates the athlete's Level and Reaper Rank, creates an event record in the immutable Progression Ledger, and writes to the audit trail.
            </div>
          </div>

          <div>
            <div className="text-xs text-zinc-400 mb-1">Target Athlete:</div>
            <div className="font-semibold text-zinc-100 text-sm">
              {xpModalUser?.email}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5 font-mono">
              Current XP: {xpModalUser?.profile?.totalXp || 0} (Lvl {xpModalUser?.profile?.currentLevel || 1})
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              XP Delta (Positive to grant, negative to penalize):
            </label>
            <input
              type="number"
              required
              value={xpDelta}
              onChange={(e) => setXpDelta(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 font-mono focus:outline-none focus:border-red-500"
            />
            <div className="flex gap-2 mt-2">
              {[+50, +100, +500, +1000, -100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setXpDelta(preset)}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-mono text-zinc-300"
                >
                  {preset > 0 ? `+${preset}` : preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Justification / Reason (Mandatory):
            </label>
            <textarea
              required
              rows={3}
              value={xpReason}
              onChange={(e) => setXpReason(e.target.value)}
              placeholder="e.g. Compensatory XP for system challenge validation error..."
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setXpModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
            >
              {actionLoading ? 'Processing...' : 'Apply XP Delta'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
