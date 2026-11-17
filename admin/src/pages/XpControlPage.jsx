import React, { useState, useEffect } from 'react';
import {
  Zap,
  TrendingUp,
  Award,
  Shield,
  Search,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  MinusCircle,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { RoleBadge } from '../components/ui/Badge';

const REAPER_RANKS = [
  { id: 'TRAINEE', label: 'Trainee', minLevel: 1, xpReq: '0 XP', color: 'text-zinc-400', badge: 'bg-zinc-800' },
  { id: 'INITIATE', label: 'Initiate', minLevel: 5, xpReq: '1,000 XP', color: 'text-emerald-400', badge: 'bg-emerald-950/60 border-emerald-500/30' },
  { id: 'GRIM_ACOLYTE', label: 'Grim Acolyte', minLevel: 10, xpReq: '2,500 XP', color: 'text-cyan-400', badge: 'bg-cyan-950/60 border-cyan-500/30' },
  { id: 'SHADOW_REAPER', label: 'Shadow Reaper', minLevel: 20, xpReq: '6,000 XP', color: 'text-purple-400', badge: 'bg-purple-950/60 border-purple-500/30' },
  { id: 'DEATH_KNIGHT', label: 'Death Knight', minLevel: 35, xpReq: '15,000 XP', color: 'text-amber-400', badge: 'bg-amber-950/60 border-amber-500/30' },
  { id: 'SOUL_HARVESTER', label: 'Soul Harvester', minLevel: 50, xpReq: '30,000 XP', color: 'text-rose-400', badge: 'bg-rose-950/60 border-rose-500/30' },
  { id: 'APEX_REAPER', label: 'Apex Reaper', minLevel: 75, xpReq: '60,000+ XP', color: 'text-red-500', badge: 'bg-red-950/80 border-red-500/50' },
];

export const XpControlPage = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [xpDelta, setXpDelta] = useState(250);
  const [reason, setReason] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const loadAthletes = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({ limit: 50, search: search.trim() || undefined });
      if (res?.data?.users) {
        setUsers(res.data.users);
        if (res.data.users.length > 0 && !selectedUser) {
          setSelectedUser(res.data.users[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAthletes();
  }, []);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const res = await adminApi.adjustUserXp(selectedUser._id, {
        xpDelta: Number(xpDelta),
        reason: reason.trim() || 'Manual adjustment via XP Control Module',
      });
      setResult(res.data);
      setReason('');
      // update selectedUser locally
      setSelectedUser((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          totalXp: res.data.newTotalXp,
          currentLevel: res.data.currentLevel,
          reaperRank: res.data.reaperRank,
        },
      }));
    } catch (err) {
      setError(err.message || 'Failed to adjust XP');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
          <Zap className="w-6 h-6 text-amber-500" />
          XP Progression & Rank Tier Engine
        </h1>
        <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
          Execute manual XP events with automatic level re-computation and progression ledger verification.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Athlete Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="reaper-card p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold mb-3">
              Select Athlete
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Search athlete..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadAthletes()}
                className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5 max-h-[460px] overflow-y-auto">
              {loading ? (
                <div className="py-8 text-center text-xs text-zinc-500">
                  <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1 text-amber-500" />
                  Loading athletes...
                </div>
              ) : users.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500">No athletes found.</div>
              ) : (
                users.map((u) => {
                  const isSelected = selectedUser?._id === u._id;
                  return (
                    <button
                      key={u._id}
                      onClick={() => {
                        setSelectedUser(u);
                        setResult(null);
                        setError(null);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-amber-950/30 border-amber-500/50 shadow-sm shadow-amber-500/10'
                          : 'bg-zinc-900/60 hover:bg-zinc-850 border-zinc-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-zinc-200 truncate">
                          {u.firstName || ''} {u.lastName || ''} ({u.email})
                        </span>
                        <RoleBadge role={u.role} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-1 font-mono">
                        <span>Lvl {u.profile?.currentLevel || 1} • {u.profile?.reaperRank || 'TRAINEE'}</span>
                        <span className="text-amber-400 font-bold">{(u.profile?.totalXp || 0).toLocaleString()} XP</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: XP Action Console */}
        <div className="lg:col-span-8 space-y-6">
          {selectedUser ? (
            <div className="reaper-card p-6">
              <div className="flex items-start justify-between pb-4 border-b border-zinc-800 mb-6">
                <div>
                  <span className="text-xs font-mono text-zinc-500 uppercase">Target Athlete</span>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    {selectedUser.firstName} {selectedUser.lastName}
                    <span className="text-xs font-mono font-normal text-zinc-400">({selectedUser.email})</span>
                  </h2>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black font-brand text-amber-400">
                    {(selectedUser.profile?.totalXp || 0).toLocaleString()} XP
                  </div>
                  <div className="text-xs font-mono text-zinc-400">
                    Level {selectedUser.profile?.currentLevel || 1} • {selectedUser.profile?.reaperRank || 'TRAINEE'}
                  </div>
                </div>
              </div>

              {/* Success Result */}
              {result && (
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 mb-6 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-sm">XP Mutation Successfully Committed</div>
                    <div className="font-mono">
                      Previous XP: {result.previousXp} → New XP: {result.newTotalXp} (Level {result.currentLevel}, Rank: {result.reaperRank})
                    </div>
                    <div className="text-[11px] text-emerald-400">
                      Progression ledger event & immutable audit log written.
                    </div>
                  </div>
                </div>
              )}

              {/* Error Callout */}
              {error && (
                <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 mb-6 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs">{error}</div>
                </div>
              )}

              {/* Action Form */}
              <form onSubmit={handleAdjust} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    XP Delta Value:
                  </label>
                  <input
                    type="number"
                    required
                    value={xpDelta}
                    onChange={(e) => setXpDelta(e.target.value)}
                    className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {[+50, +100, +250, +500, +1000, +5000, -100, -500].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setXpDelta(preset)}
                        className={`px-2.5 py-1 rounded text-xs font-mono font-medium border ${
                          preset > 0
                            ? 'bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border-emerald-500/20'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {preset > 0 ? `+${preset} XP` : `${preset} XP`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Statutory Reason / Audit Trail Justification:
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Provide mandatory reason for administrative ledger transaction..."
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  {submitting ? 'Committing Ledger Mutation...' : 'Execute XP Delta'}
                </button>
              </form>
            </div>
          ) : (
            <div className="reaper-card p-12 text-center text-zinc-500 text-xs">
              Select an athlete from the left panel to execute XP adjustments.
            </div>
          )}

          {/* Reaper Rank Hierarchy Reference Table */}
          <div className="reaper-card p-6">
            <h3 className="text-sm font-bold font-brand tracking-wide text-white mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-red-500" />
              RepReaper Rank Hierarchy & Thresholds
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {REAPER_RANKS.map((rank) => (
                <div
                  key={rank.id}
                  className={`p-3 rounded-lg border bg-zinc-900/60 ${rank.badge} flex flex-col justify-between`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-bold font-brand text-xs ${rank.color}`}>{rank.label}</span>
                    <span className="text-[10px] font-mono text-zinc-500">Lvl {rank.minLevel}+</span>
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">{rank.xpReq}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
