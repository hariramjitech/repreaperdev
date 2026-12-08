import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  FileText,
  Mail,
  RefreshCw,
  Check,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Search,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const GovernancePage = () => {
  const [activeTab, setActiveTab] = useState('REPORTS');
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [selectedReport, setSelectedReport] = useState(null);
  const [actionChoice, setActionChoice] = useState('ACTION_TAKEN');
  const [actionNotes, setActionNotes] = useState('');
  const [takeDownPost, setTakeDownPost] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [modalError, setModalError] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'REPORTS') {
        const res = await adminApi.getReports({
          ...(reportFilter ? { status: reportFilter } : {}),
          limit: 50,
        });
        setReports(res?.data?.reports || []);
      } else if (activeTab === 'AUDIT') {
        const res = await adminApi.getAuditLogs({ limit: 50 });
        setAuditLogs(res?.data?.logs || []);
      } else {
        const res = await adminApi.getInvitations();
        setInvitations(res?.data?.invitations || []);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load governance records.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, reportFilter]);

  useEffect(() => {
    Promise.resolve().then(fetchData);
  }, [fetchData]);

  const handleResolveReport = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    if (actionNotes.trim().length < 3) {
      setModalError('Enter at least 3 characters of resolution notes.');
      return;
    }

    setResolving(true);
    setModalError('');
    try {
      await adminApi.resolveReport(selectedReport._id, {
        action: actionChoice,
        actionNotes: actionNotes.trim(),
        takeDownPost:
          actionChoice === 'ACTION_TAKEN' && selectedReport.targetType === 'POST'
            ? takeDownPost
            : false,
      });
      showToast(`Report resolved (${actionChoice})`);
      setSelectedReport(null);
      setActionNotes('');
      fetchData();
    } catch (err) {
      setModalError(err?.message || 'Failed to resolve report.');
    } finally {
      setResolving(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredReports = reports.filter((r) => {
    if (!query) return true;
    return (
      (r.reason && r.reason.toLowerCase().includes(query)) ||
      (r.details && r.details.toLowerCase().includes(query)) ||
      (r.targetType && r.targetType.toLowerCase().includes(query)) ||
      (r.targetId && String(r.targetId).toLowerCase().includes(query)) ||
      (r.reporterUserId?.email && r.reporterUserId.email.toLowerCase().includes(query))
    );
  });

  const filteredAuditLogs = auditLogs.filter((log) => {
    if (!query) return true;
    const actor = log.actorId?.email || `${log.actorId?.firstName || ''} ${log.actorId?.lastName || ''}`.trim();
    return (
      (log.action && log.action.toLowerCase().includes(query)) ||
      (log.reason && log.reason.toLowerCase().includes(query)) ||
      (actor && actor.toLowerCase().includes(query))
    );
  });

  const filteredInvitations = invitations.filter((inv) => {
    if (!query) return true;
    const name = `${inv.firstName || ''} ${inv.lastName || ''}`.trim();
    return (
      (name && name.toLowerCase().includes(query)) ||
      (inv.email && inv.email.toLowerCase().includes(query)) ||
      (inv.role && inv.role.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-xs font-semibold shadow-2xl animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Governance, Moderation &amp; Audit
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Review safety reports, inspect immutable audit logs, and track member invitations.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'REPORTS', label: 'Safety Reports', icon: ShieldAlert },
            { id: 'AUDIT', label: 'Audit Trail', icon: FileText },
            { id: 'INVITATIONS', label: 'Pending Invites', icon: Mail },
          ].map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              onClick={() => {
                setActiveTab(id);
                setSearch('');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder={
                activeTab === 'REPORTS'
                  ? 'Search reports...'
                  : activeTab === 'AUDIT'
                  ? 'Search action, actor, reason...'
                  : 'Search invites...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeTab === 'REPORTS' && (
            <select
              aria-label="Filter reports by status"
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value)}
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="PENDING">Pending Only</option>
              <option value="">All Reports</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="ACTION_TAKEN">Action Taken</option>
              <option value="DISMISSED">Dismissed</option>
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/30 text-red-200 text-xs flex items-center gap-2" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'REPORTS' && (
        <div className="rounded-xl bg-obsidian-panel border border-zinc-800/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Reason &amp; Details</th>
                  <th className="py-3 px-4">Reporter</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {loading && reports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-zinc-500 text-xs">Loading safety reports...</td>
                  </tr>
                ) : filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-zinc-400 text-xs">No safety reports found.</td>
                  </tr>
                ) : (
                  filteredReports.map((report) => (
                    <tr key={report._id} className="hover:bg-zinc-900/40">
                      <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                        <div>{report.targetType}</div>
                        <div className="text-[11px] text-zinc-500">{report.targetId}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{report.reason}</div>
                        {report.details && <div className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{report.details}</div>}
                        {report.actionNotes && <div className="text-[11px] text-zinc-300 mt-1">Notes: {report.actionNotes}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300">
                        {report.reporterUserId?.email || report.reporterUserId?.firstName || 'Athlete'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={report.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {report.status === 'PENDING' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReport(report);
                              setActionChoice('ACTION_TAKEN');
                              setActionNotes('');
                              setTakeDownPost(report.targetType === 'POST');
                              setModalError('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            Review
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono text-zinc-500">Resolved</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'AUDIT' && (
        <div className="rounded-xl bg-obsidian-panel border border-zinc-800/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {loading && auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-500 text-xs">Loading audit logs...</td>
                  </tr>
                ) : filteredAuditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-400 text-xs">
                      {search.trim() ? 'No audit logs match your search.' : 'No audit logs recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredAuditLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-zinc-900/40">
                      <td className="py-3 px-4 font-mono text-xs text-zinc-400 whitespace-nowrap">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-red-400">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300">
                        {log.actorId?.email || `${log.actorId?.firstName || ''} ${log.actorId?.lastName || ''}`.trim() || 'System'}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300">
                        {log.reason || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'INVITATIONS' && (
        <div className="rounded-xl bg-obsidian-panel border border-zinc-800/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Invited At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {loading && invitations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-500 text-xs">Loading pending invitations...</td>
                  </tr>
                ) : filteredInvitations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-400 text-xs">
                      {search.trim() ? 'No invitations match your search.' : 'No pending invitations.'}
                    </td>
                  </tr>
                ) : (
                  filteredInvitations.map((inv) => (
                    <tr key={inv._id} className="hover:bg-zinc-900/40">
                      <td className="py-3 px-4 font-semibold text-white">
                        {`${inv.firstName || ''} ${inv.lastName || ''}`.trim() || 'Invited User'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-300">{inv.email}</td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-200">{inv.role}</td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-400">
                        {inv.createdAt ? new Date(inv.createdAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Resolve Safety Report"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleResolveReport} className="space-y-4">
          <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs space-y-1">
            <div className="font-semibold text-white">Reason: {selectedReport?.reason}</div>
            {selectedReport?.details && <div className="text-zinc-400">{selectedReport.details}</div>}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActionChoice('ACTION_TAKEN')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                actionChoice === 'ACTION_TAKEN'
                  ? 'bg-red-600/20 border-red-500 text-red-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Take Action
            </button>
            <button
              type="button"
              onClick={() => setActionChoice('DISMISSED')}
              className={`py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                actionChoice === 'DISMISSED'
                  ? 'bg-zinc-800 border-zinc-500 text-white'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              Dismiss Report
            </button>
          </div>

          {selectedReport?.targetType === 'POST' && actionChoice === 'ACTION_TAKEN' && (
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={takeDownPost}
                onChange={(e) => setTakeDownPost(e.target.checked)}
                className="accent-red-600"
              />
              Hide reported community post immediately
            </label>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Resolution Notes *
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              placeholder="Document moderation decision for audit trail..."
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
            />
          </div>

          {modalError && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedReport(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resolving}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
            >
              {resolving ? 'Saving...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
