import React, { useState, useEffect } from 'react';
import {
  FileText,
  Filter,
  RefreshCw,
  Search,
  Code,
  Shield,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';

export const AuditTrailPage = () => {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [inspectLog, setInspectLog] = useState(null);

  const fetchLogs = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs({
        page,
        limit: pagination.limit,
        action: actionFilter || undefined,
      });
      if (res?.data) {
        setLogs(res.data.logs || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            Statutory Audit Trail & Compliance Ledger
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Cryptographically timestamped, append-only records of all administrative actions and mutations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Actions</option>
            <option value="USER_ROLE_UPDATED">USER_ROLE_UPDATED</option>
            <option value="USER_STATUS_UPDATED">USER_STATUS_UPDATED</option>
            <option value="XP_MANUAL_ADJUSTMENT">XP_MANUAL_ADJUSTMENT</option>
            <option value="REPORT_ACTION_TAKEN">REPORT_ACTION_TAKEN</option>
            <option value="REPORT_DISMISSED">REPORT_DISMISSED</option>
          </select>

          <button
            onClick={() => fetchLogs(pagination.page)}
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-xl bg-[#12161c] border border-zinc-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Target Type</th>
                <th className="py-3 px-4">Reason / Details</th>
                <th className="py-3 px-4">IP & Timestamp</th>
                <th className="py-3 px-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-cyan-400" />
                    Querying audit collection...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    No audit records registered for current filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-850/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400 text-xs">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-zinc-200">
                      {log.actorId?.email || 'Master Admin'}
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-400 text-xs">
                      {log.targetType}
                    </td>
                    <td className="py-3 px-4 text-zinc-300 max-w-xs truncate">
                      {log.reason || 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-400">
                      <div>{new Date(log.createdAt).toLocaleString()}</div>
                      <div className="text-zinc-600">{log.ipAddress}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setInspectLog(log)}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-mono inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3 h-3 text-cyan-400" /> Diff
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="py-3 px-4 bg-zinc-900/60 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
          <div>Total {pagination.total} entries</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchLogs(pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-zinc-300">
              Page {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => fetchLogs(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inspect Diff Modal */}
      <Modal
        isOpen={!!inspectLog}
        onClose={() => setInspectLog(null)}
        title="Audit Record Payload & Diff"
        maxWidth="max-w-2xl"
      >
        {inspectLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded bg-zinc-900 border border-zinc-800">
                <span className="text-zinc-500 font-mono block">Action:</span>
                <span className="font-bold text-cyan-400 font-mono">{inspectLog.action}</span>
              </div>
              <div className="p-2.5 rounded bg-zinc-900 border border-zinc-800">
                <span className="text-zinc-500 font-mono block">Target ID:</span>
                <span className="font-mono text-zinc-300 truncate block">{inspectLog.targetId}</span>
              </div>
            </div>

            <div className="text-xs">
              <span className="text-zinc-400 font-semibold block mb-1">State Mutation Diff:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-black/60 border border-zinc-800">
                  <div className="text-[11px] font-mono font-bold text-rose-400 mb-1">BEFORE STATE</div>
                  <pre className="text-[11px] font-mono text-zinc-300 overflow-x-auto">
                    {JSON.stringify(inspectLog.beforeState || {}, null, 2)}
                  </pre>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-zinc-800">
                  <div className="text-[11px] font-mono font-bold text-emerald-400 mb-1">AFTER STATE</div>
                  <pre className="text-[11px] font-mono text-zinc-300 overflow-x-auto">
                    {JSON.stringify(inspectLog.afterState || {}, null, 2)}
                  </pre>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs">
              <span className="text-zinc-500 font-mono block">Full Audit Metadata:</span>
              <pre className="text-[10px] font-mono text-zinc-400 overflow-x-auto mt-1">
                {JSON.stringify(inspectLog, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
