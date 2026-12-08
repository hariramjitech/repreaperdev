import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Eye,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useAdminAuth } from '../context/useAdminAuth';
import { RoleBadge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export const UsersPage = () => {
  const { isSuperAdmin, dbUser } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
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

  const [detailModalUser, setDetailModalUser] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [exportingDpdp, setExportingDpdp] = useState(false);
  const [deleteModalUser, setDeleteModalUser] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [modalError, setModalError] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const searchRef = useRef('');
  const debounceRef = useRef(null);

  const fetchUsers = useCallback(async (page = 1) => {
    const requestId = ++fetchRequestId.current;
    setLoading(true);
    setLoadError('');
    try {
      const res = await adminApi.getUsers({
        page,
        limit: 12,
        search: searchRef.current.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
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
  }, [roleFilter, statusFilter]);

  useEffect(() => {
    Promise.resolve().then(() => fetchUsers(1));
  }, [fetchUsers]);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  useEffect(() => {
    if (searchParams.get('focusSearch') === '1') {
      const input = document.getElementById('users-search-input');
      if (input) input.focus();
      const next = new URLSearchParams(searchParams);
      next.delete('focusSearch');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleSearchChange = (value) => {
    searchRef.current = value;
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchUsers(1);
    }, 300);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    fetchUsers(1);
  };

  const resetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchRef.current = '';
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    if (!roleFilter && !statusFilter) {
      fetchUsers(1);
    }
  };

  // 1. Direct Member Enrollment
  const handleEnroll = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setModalError('');
    try {
      await adminApi.createMember(enrollForm);
      showToast(`Member ${enrollForm.email} registered!`);
      setEnrollModalOpen(false);
      setEnrollForm({ firstName: '', lastName: '', email: '', role: 'ATHLETE' });
      fetchUsers(1);
    } catch (err) {
      setModalError(err.message || 'Failed to enroll member');
    } finally {
      setSubmitting(false);
    }
  };

  // 2. Role Elevation
  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!roleModalUser) return;
    const trimmedReason = roleReason.trim();
    if (trimmedReason && trimmedReason.length < 3) {
      setModalError('Audit reason must be at least 3 characters.');
      return;
    }
    setSubmitting(true);
    setModalError('');
    try {
      await adminApi.updateUserRole(roleModalUser._id, {
        role: newRole,
        reason: trimmedReason || 'Role modification by Super Admin',
      });
      showToast(`Role updated to ${newRole}`);
      setRoleModalUser(null);
      setRoleReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      setModalError(err.message || 'Failed to update role');
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmStatusUser, setConfirmStatusUser] = useState(null);
  const [confirmStatusError, setConfirmStatusError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // 3. Status Toggle (Suspend / Activate)
  const handleToggleStatus = (user) => {
    setConfirmStatusError('');
    setConfirmStatusUser(user);
  };

  const confirmToggleUserStatus = async () => {
    if (!confirmStatusUser) return;
    const nextStatus = confirmStatusUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setUpdatingStatus(true);
    setConfirmStatusError('');
    try {
      await adminApi.updateUserStatus(confirmStatusUser._id, {
        status: nextStatus,
        reason: `Status toggle to ${nextStatus}`,
      });
      showToast(`User set to ${nextStatus}`);
      setConfirmStatusUser(null);
      fetchUsers(pagination.page);
    } catch (err) {
      setConfirmStatusError(err.message || 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // 4. Adjust XP
  const handleAdjustXp = async (e) => {
    e.preventDefault();
    if (!xpModalUser) return;
    const numericDelta = Number(xpDelta);
    if (!Number.isFinite(numericDelta) || !Number.isInteger(numericDelta) || numericDelta === 0) {
      setModalError('Enter a non-zero whole number for XP delta.');
      return;
    }
    const trimmedReason = xpReason.trim();
    if (trimmedReason && trimmedReason.length < 5) {
      setModalError('Audit reason must be at least 5 characters.');
      return;
    }
    setSubmitting(true);
    setModalError('');
    try {
      await adminApi.adjustUserXp(xpModalUser._id, {
        xpDelta: numericDelta,
        reason: trimmedReason || 'Admin manual XP calibration',
      });
      showToast(`Adjusted XP by ${numericDelta > 0 ? '+' : ''}${numericDelta}`);
      setXpModalUser(null);
      setXpDelta(100);
      setXpReason('');
      fetchUsers(pagination.page);
    } catch (err) {
      setModalError(err.message || 'Failed to adjust XP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenUserDetail = async (user) => {
    setDetailModalUser(user);
    setDetailData(null);
    setModalError('');
    setLoadingDetail(true);
    try {
      const res = await adminApi.getUserDetails(user._id);
      setDetailData(res?.data || null);
    } catch (err) {
      setModalError(err?.message || 'Failed to load athlete dossier.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleExportDpdp = async (user) => {
    if (!user?._id) return;
    setExportingDpdp(true);
    setModalError('');
    try {
      const res = await adminApi.exportUserDataDpdp(user._id);
      const exportPayload = res?.data || res;
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dpdp-export-${user.email || user._id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`DPDP data exported for ${user.email || 'user'}`);
    } catch (err) {
      setModalError(err?.message || 'Failed to export DPDP dossier.');
    } finally {
      setExportingDpdp(false);
    }
  };

  const handleDeleteUser = async (e) => {
    e.preventDefault();
    if (!deleteModalUser) return;
    const trimmedReason = deleteReason.trim();
    if (trimmedReason && trimmedReason.length < 3) {
      setModalError('Audit reason must be at least 3 characters.');
      return;
    }
    setSubmitting(true);
    setModalError('');
    try {
      await adminApi.deleteUser(deleteModalUser._id, {
        reason: trimmedReason || 'Permanent account cleanup by Admin',
      });
      showToast(`Deleted user ${deleteModalUser.email || deleteModalUser._id}`);
      setDeleteModalUser(null);
      setDeleteReason('');
      const nextPage = users.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      fetchUsers(nextPage);
    } catch (err) {
      setModalError(err?.message || 'Failed to delete user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-xs font-semibold shadow-2xl animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-red-500" />
              Users &amp; Athletes
            </h1>
            {pagination.total > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-zinc-900 text-zinc-300 border border-zinc-700">
                {pagination.total} Accounts
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Manage athlete accounts, elevate roles, and calibrate XP.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => fetchUsers(pagination.page)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalError('');
              setEnrollModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Enroll Member</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            id="users-search-input"
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-9 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Roles</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            <option value="ADMIN">ADMIN</option>
            <option value="ORGANIZER">ORGANIZER</option>
            <option value="COACH">COACH</option>
            <option value="ATHLETE">ATHLETE</option>
            <option value="MINOR_ATHLETE">MINOR_ATHLETE</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING_INVITATION">Pending Invitation</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="DELETED">Deleted</option>
          </select>

          {(search || roleFilter || statusFilter) && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-xl bg-obsidian-panel border border-zinc-800/90 overflow-hidden">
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
            <tbody className="divide-y divide-zinc-800/70">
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
                  <td colSpan={6} className="py-12 text-center text-zinc-400 text-xs space-y-2">
                    <div>No users found matching query.</div>
                    {(search || roleFilter || statusFilter) && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    )}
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
                        <strong className="text-white">LVL {level}</strong> · {rank}
                      </td>

                      <td className="py-3 px-4 font-mono text-xs font-semibold text-zinc-200">
                        {xp.toLocaleString()} XP
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenUserDetail(u)}
                            title="Inspect User & DPDP Export"
                            aria-label={`Inspect ${u.email}`}
                            className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setModalError('');
                              setXpModalUser(u);
                              setXpDelta(100);
                              setXpReason('');
                            }}
                            title="Adjust XP"
                            aria-label={`Adjust XP for ${u.email}`}
                            className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>

                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setRoleModalUser(u);
                                setNewRole(u.role);
                                setRoleReason('');
                              }}
                              title="Change Role"
                              aria-label={`Change role for ${u.email}`}
                              className="p-1.5 rounded-md hover:bg-zinc-800 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {u.role !== 'SUPER_ADMIN' &&
                            u._id !== dbUser?._id &&
                            (u.status === 'ACTIVE' || u.status === 'SUSPENDED') && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              title={u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                              aria-label={`${u.status === 'ACTIVE' ? 'Suspend' : 'Activate'} ${u.email}`}
                              className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors cursor-pointer ${
                                u.status === 'ACTIVE' ? 'text-zinc-400 hover:text-red-400' : 'text-white'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          {u.role !== 'SUPER_ADMIN' && u._id !== dbUser?._id && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setDeleteModalUser(u);
                                setDeleteReason('');
                              }}
                              title="Permanently Delete User"
                              aria-label={`Delete ${u.email}`}
                              className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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
              type="button"
              onClick={() => fetchUsers(pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              aria-label="Previous page"
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-zinc-300">
              Page {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              type="button"
              onClick={() => fetchUsers(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              aria-label="Next page"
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
              <option value="ORGANIZER">ORGANIZER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>

          {modalError && enrollModalOpen && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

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
              <option value="ORGANIZER">ORGANIZER</option>
              <option value="COACH">COACH</option>
              <option value="ATHLETE">ATHLETE</option>
              <option value="MINOR_ATHLETE">MINOR_ATHLETE</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Audit Reason (min 3 chars):
            </label>
            <input
              type="text"
              placeholder="Role modification by Super Admin"
              value={roleReason}
              onChange={(e) => setRoleReason(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100"
            />
          </div>

          {modalError && roleModalUser && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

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
              step="1"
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

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Audit Reason (min 5 chars):
            </label>
            <input
              type="text"
              placeholder="Admin manual XP calibration"
              value={xpReason}
              onChange={(e) => setXpReason(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100"
            />
          </div>

          {modalError && xpModalUser && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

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
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Applying...' : 'Apply XP'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 4: User Details & DPDP Export */}
      <Modal
        isOpen={!!detailModalUser}
        onClose={() => setDetailModalUser(null)}
        title="Athlete Dossier & DPDP Compliance"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          {modalError && detailModalUser && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200" role="alert">
              {modalError}
            </div>
          )}

          {loadingDetail ? (
            <div className="py-8 text-center text-zinc-400">Loading athlete dossier...</div>
          ) : detailData ? (
            <>
              <div className="p-3.5 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">
                    {detailData.profile?.displayName || `${detailData.user?.firstName || ''} ${detailData.user?.lastName || ''}`.trim() || 'Athlete'}
                  </span>
                  <RoleBadge role={detailData.user?.role} />
                </div>
                <div className="font-mono text-zinc-400">{detailData.user?.email}</div>
                <div className="text-zinc-400">
                  Minor Account: <strong className="text-zinc-200">{detailData.user?.isMinor ? 'Yes' : 'No'}</strong> · Timezone:{' '}
                  <strong className="text-zinc-200">{detailData.profile?.timezone || 'UTC'}</strong>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-zinc-500">Workouts</div>
                  <div className="text-base font-bold text-white font-mono">
                    {detailData.performance?.completedWorkouts ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-zinc-500">Total Tonnage</div>
                  <div className="text-base font-bold text-white font-mono">
                    {Math.round(detailData.performance?.totalTonnageKg || 0).toLocaleString()} kg
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-zinc-500">PRs</div>
                  <div className="text-base font-bold text-white font-mono">
                    {detailData.performance?.personalRecordsCount ?? 0}
                  </div>
                </div>
              </div>

              {Array.isArray(detailData.recentWorkouts) && detailData.recentWorkouts.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-zinc-300">Recent Completed Workouts</div>
                  {detailData.recentWorkouts.map((wk) => (
                    <div key={wk._id} className="p-2.5 rounded-lg bg-zinc-900/70 border border-zinc-800/80 flex items-center justify-between">
                      <span className="text-zinc-200 font-medium">{wk.title || 'Workout'}</span>
                      <span className="font-mono text-zinc-400">
                        {Math.round(wk.totalVolumeKg || 0)} kg · {wk.endedAt ? new Date(wk.endedAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  disabled={exportingDpdp}
                  onClick={() => handleExportDpdp(detailModalUser)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exportingDpdp ? 'Exporting...' : 'Export DPDP Data JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModalUser(null)}
                  className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </>
          ) : null}
        </div>
      </Modal>

      {/* Modal 5: Delete User */}
      <Modal
        isOpen={!!deleteModalUser}
        onClose={() => setDeleteModalUser(null)}
        title="Permanently Delete User"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDeleteUser} className="space-y-4 text-xs">
          <p className="text-zinc-300 leading-relaxed">
            Permanently delete <strong className="text-white">{deleteModalUser?.email || deleteModalUser?._id}</strong> and erase their profile, workouts, XP ledger, PRs, nutrition logs, and Clerk login? This cannot be undone.
          </p>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Audit Reason (min 3 chars):
            </label>
            <input
              type="text"
              placeholder="Permanent account cleanup"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100"
            />
          </div>

          {modalError && deleteModalUser && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteModalUser(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmStatusUser)}
        onClose={() => {
          setConfirmStatusError('');
          setConfirmStatusUser(null);
        }}
        onConfirm={confirmToggleUserStatus}
        isLoading={updatingStatus}
        error={confirmStatusError}
        variant={confirmStatusUser?.status === 'ACTIVE' ? 'danger' : 'warning'}
        title={confirmStatusUser?.status === 'ACTIVE' ? 'Suspend User' : 'Activate User'}
        description={`Set ${confirmStatusUser?.email || 'this user'} status to ${
          confirmStatusUser?.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
        }?`}
        confirmLabel={confirmStatusUser?.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
      />
    </div>
  );
};
