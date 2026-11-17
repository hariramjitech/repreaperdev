import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  Eye,
  Filter,
  RefreshCw,
  AlertTriangle,
  Clock,
  Check,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const ModerationPage = () => {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [actionType, setActionType] = useState('ACTION_TAKEN');
  const [actionNotes, setActionNotes] = useState('');
  const [takeDownPost, setTakeDownPost] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getReports({
        status: statusFilter || undefined,
      });
      if (res?.data) {
        setReports(res.data.reports || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [statusFilter]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    setSubmitting(true);
    try {
      await adminApi.resolveReport(selectedReport._id, {
        action: actionType,
        actionNotes: actionNotes.trim() || 'Report reviewed and resolved by admin.',
        takeDownPost,
      });
      showToast(`Report marked as ${actionType}`);
      setSelectedReport(null);
      setActionNotes('');
      setTakeDownPost(false);
      fetchReports();
    } catch (err) {
      alert(err.message || 'Failed to resolve report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-sm shadow-xl">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-rose-500" />
            Safety & Moderation Center
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Audit user complaints, content safety reports, and enforce platform standards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="ACTION_TAKEN">ACTION_TAKEN</option>
            <option value="DISMISSED">DISMISSED</option>
            <option value="REVIEWED">REVIEWED</option>
          </select>

          <button
            onClick={fetchReports}
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Reports Table */}
      <div className="rounded-xl bg-[#12161c] border border-zinc-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Target Type</th>
                <th className="py-3 px-4">Reason / Violation</th>
                <th className="py-3 px-4">Reporter</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {loading && reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-rose-500" />
                    Querying moderation logs...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60" />
                    No safety reports currently pending review.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id} className="hover:bg-zinc-850/40 transition-colors">
                    <td className="py-3 px-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-zinc-300">
                      {r.targetType}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-zinc-100">{r.reason}</div>
                      {r.details && (
                        <div className="text-zinc-400 text-xs line-clamp-1">{r.details}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-zinc-300 text-xs">
                      {r.reporterUserId?.email || 'Anonymous / System'}
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-400 text-xs">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedReport(r);
                          setActionType('ACTION_TAKEN');
                          setActionNotes('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      <Modal
        isOpen={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        title="Resolve Moderation Ticket"
      >
        {selectedReport && (
          <form onSubmit={handleResolve} className="space-y-4">
            <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs space-y-1.5">
              <div>
                <span className="text-zinc-500 font-mono">Target Type:</span>{' '}
                <span className="text-zinc-200 font-semibold">{selectedReport.targetType}</span>
              </div>
              <div>
                <span className="text-zinc-500 font-mono">Alleged Reason:</span>{' '}
                <span className="text-red-400 font-semibold">{selectedReport.reason}</span>
              </div>
              {selectedReport.details && (
                <div>
                  <span className="text-zinc-500 font-mono">Details:</span>{' '}
                  <span className="text-zinc-300">{selectedReport.details}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Resolution Verdict:
              </label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-red-500"
              >
                <option value="ACTION_TAKEN">ACTION_TAKEN (Sanction / Takedown)</option>
                <option value="DISMISSED">DISMISSED (No Violation Found)</option>
                <option value="REVIEWED">REVIEWED (Under Ongoing Monitoring)</option>
              </select>
            </div>

            {selectedReport.targetType === 'POST' && (
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={takeDownPost}
                  onChange={(e) => setTakeDownPost(e.target.checked)}
                  className="rounded bg-zinc-900 border-zinc-700 text-red-600 focus:ring-0"
                />
                Take down social feed post immediately
              </label>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Moderator Action Notes (Logged in Audit Ledger):
              </label>
              <textarea
                required
                rows={3}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Describe resolution justification..."
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                {submitting ? 'Applying...' : 'Apply Resolution'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
