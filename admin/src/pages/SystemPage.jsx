import React, { useState, useEffect } from 'react';
import {
  Server,
  Database,
  Cpu,
  Activity,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
} from 'lucide-react';
import { adminApi } from '../services/api';

export const SystemPage = () => {
  const [systemData, setSystemData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSystemData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getSystemStatus();
      if (res?.data?.status) {
        setSystemData(res.data.status);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to reach backend diagnostics endpoint');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemData();
  }, []);

  const formatBytes = (bytes) => {
    if (!bytes) return '0 MB';
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <Server className="w-6 h-6 text-emerald-400" />
            Platform & Database Diagnostics
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Real-time telemetry, MongoDB Atlas collections inspect, and Node.js process runtime stats.
          </p>
        </div>

        <button
          onClick={fetchSystemData}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          Run Diagnostics
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Mongo Connection */}
        <div className="reaper-card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400 font-medium">Database State</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold font-brand text-white flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                systemData?.database?.status === 'CONNECTED' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            {systemData?.database?.status || 'QUERYING'}
          </div>
          <div className="text-[11px] font-mono text-zinc-500 mt-2 truncate">
            {systemData?.database?.name || 'repreaper'} ({systemData?.database?.host || 'Atlas Cluster'})
          </div>
        </div>

        {/* Node Process */}
        <div className="reaper-card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400 font-medium">Node Environment</span>
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold font-brand text-white">
            {systemData?.nodeVersion || 'v24.x'}
          </div>
          <div className="text-[11px] font-mono text-zinc-500 mt-2">
            V8 Engine • Windows Server
          </div>
        </div>

        {/* Memory RSS */}
        <div className="reaper-card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400 font-medium">Heap Memory Allocated</span>
            <HardDrive className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold font-brand text-white">
            {systemData?.memoryUsage?.heapUsedMb || 0} MB
          </div>
          <div className="text-[11px] font-mono text-zinc-500 mt-2">
            Total Heap: {systemData?.memoryUsage?.heapTotalMb || 0} MB (RSS: {systemData?.memoryUsage?.rssMb || 0} MB)
          </div>
        </div>

        {/* Uptime */}
        <div className="reaper-card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400 font-medium">Process Uptime</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-xl font-bold font-brand text-white">
            {Math.floor((systemData?.uptime || 0) / 60)} min {Math.floor((systemData?.uptime || 0) % 60)}s
          </div>
          <div className="text-[11px] font-mono text-zinc-500 mt-2">
            Daemon Heartbeat Active
          </div>
        </div>
      </div>

      {/* MongoDB Collections Inspector */}
      <div className="reaper-card p-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold font-brand text-white">
              MongoDB Atlas Collection Inventory
            </h2>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {Object.keys(systemData?.collections || {}).length} Collections Discovered
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(systemData?.collections || {}).map(([collectionName, docCount]) => {
            const isUsers = collectionName === 'users';
            return (
              <div
                key={collectionName}
                className={`p-4 rounded-xl border transition-all ${
                  isUsers
                    ? 'bg-red-950/20 border-red-500/40 shadow-sm shadow-red-500/10'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-mono text-xs font-bold ${isUsers ? 'text-red-400' : 'text-zinc-200'}`}>
                    {collectionName}
                  </span>
                  <Database className={`w-3.5 h-3.5 ${isUsers ? 'text-red-400' : 'text-zinc-500'}`} />
                </div>
                <div className="text-2xl font-extrabold font-brand text-white mt-1">
                  {docCount.toLocaleString()}
                </div>
                <div className="text-[10px] text-zinc-500 font-mono mt-0.5">
                  documents stored
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
