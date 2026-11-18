import React, { useState, useEffect } from 'react';
import { leaderboardService } from '../../../services/api';
import { formatNumber } from '../../../utils/formatters';
import {
  Trophy,
  AlertCircle,
  Droplets,
  Sparkles,
} from 'lucide-react';

export const LeaderboardPage = () => {
  const [activeBoard, setActiveBoard] = useState('GLOBAL'); // 'GLOBAL' | 'WEEKLY' | 'BLOOD'
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchLeaderboard() {
      try {
        setLoading(true);
        setError(null);
        let res;
        if (activeBoard === 'GLOBAL') {
          res = await leaderboardService.getGlobal({ limit: 50 });
        } else if (activeBoard === 'WEEKLY') {
          res = await leaderboardService.getWeekly({ limit: 50 });
        } else {
          res = await leaderboardService.getBlood({ limit: 50 });
        }

        const rawRankings =
          res?.data?.data?.rankings ??
          res?.data?.rankings ??
          res?.rankings;

        if (!Array.isArray(rawRankings)) {
          throw new Error('Leaderboard data was not returned in the expected format.');
        }
        setRecords(
          rawRankings.map((r, idx) => ({
            id: r.userId || `rank-${r.rankPosition || idx + 1}`,
            rank: r.rankPosition || idx + 1,
            handle: r.displayName || 'Athlete',
            level: activeBoard === 'BLOOD' ? r.bloodLevel || 1 : r.currentLevel || 1,
            reaperRank:
              activeBoard === 'BLOOD'
                ? r.bloodInfo?.bloodRank || r.bloodRank || 'Sanguine Initiate'
                : r.rankInfo?.name || r.reaperRank || 'Trainee',
            xp: Number(r.totalXp ?? 0),
            weeklyXp: Number(r.weeklyXp ?? 0),
            blood: Number(r.blood ?? 0),
            isMinor: Boolean(r.isMinor),
            isBlood: activeBoard === 'BLOOD',
          }))
        );
      } catch (err) {
        setRecords([]);
        setError(err?.message || 'Unable to load leaderboard records.');
      } finally {
        setLoading(false);
      }
    }
    fetchLeaderboard();
  }, [activeBoard]);

  const getRankBadgeColor = (reaperRank) => {
    switch (reaperRank) {
      // 7 Blood Tiers
      case 'Ascended Blood God':
      case 'ASCENDED_BLOOD_GOD':
        return 'text-[#FF3333] border-[#FF3333]/80 bg-red-950/80 shadow-md shadow-red-600/40';
      case 'Blood Overlord':
      case 'BLOOD_OVERLORD':
        return 'text-[#FF2222] border-[#FF2222]/60 bg-red-950/60';
      case 'Scarlet Sovereign':
      case 'SCARLET_SOVEREIGN':
        return 'text-[#F00000] border-[#F00000]/50 bg-red-950/50';
      case 'Gore Executioner':
      case 'GORE_EXECUTIONER':
        return 'text-[#E10600] border-[#E10600]/40 bg-red-950/40';
      case 'Blood Forger':
      case 'BLOOD_FORGER':
        return 'text-[#D60000] border-[#D60000]/30 bg-red-950/30';
      case 'Crimson Stalker':
      case 'CRIMSON_STALKER':
        return 'text-[#C40000] border-[#C40000]/20 bg-red-950/20';
      case 'Sanguine Initiate':
      case 'SANGUINE_INITIATE':
        return 'text-[#B30000] border-[#B30000]/20 bg-red-950/20';

      // 7 XP Levels
      case 'Grim Reaper':
      case 'GRIM_REAPER':
        return 'text-[#E10600] border-[#E10600]/60 bg-red-950/40 shadow-sm shadow-red-900/40';
      case 'Obsidian Overlord':
      case 'OBSIDIAN_OVERLORD':
        return 'text-red-400 border-red-500/50 bg-red-950/30';
      case 'Gold Gladiator':
      case 'GOLD_GLADIATOR':
        return 'text-amber-400 border-amber-500/50 bg-amber-950/40';
      case 'Silver Slayer':
      case 'SILVER_SLAYER':
        return 'text-zinc-300 border-zinc-400/50 bg-zinc-900/60';
      case 'Bronze Berserker':
      case 'BRONZE_BERSERKER':
        return 'text-[#CD7F32] border-[#CD7F32]/50 bg-amber-950/30';
      case 'Iron Initiate':
      case 'IRON_INITIATE':
        return 'text-zinc-300 border-white/10 bg-[#0B0B0B]';
      default:
        return 'text-zinc-400 border-white/10 bg-[#0B0B0B]';
    }
  };

  const getScore = (record) => {
    if (!record) return 0;
    if (activeBoard === 'BLOOD') return Number(record.blood || 0);
    return Number(activeBoard === 'WEEKLY' ? (record.weeklyXp || 0) : (record.xp || 0));
  };

  const getScoreLabel = () => {
    if (activeBoard === 'BLOOD') return 'BLOOD';
    return 'XP';
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-[11px] uppercase font-mono tracking-widest text-amber-400 font-bold">
                Hall of Reapers • {activeBoard === 'GLOBAL' ? 'All-Time XP' : activeBoard === 'WEEKLY' ? 'Weekly Sprint' : 'Blood Realm'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
              LEADERBOARDS
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl leading-relaxed">
              Calibrated athlete rankings with India DPDP Act minor privacy shielding and server-verified training tonnage.
            </p>
          </div>

          {/* Board Selector Tabs */}
          <div className="w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <div className="flex items-center gap-1.5 bg-[#141414] p-1.5 rounded-2xl border border-white/10 min-w-max">
              <button
                onClick={() => setActiveBoard('GLOBAL')}
                className={`min-h-[40px] px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition-all cursor-pointer ${
                  activeBoard === 'GLOBAL'
                    ? 'bg-[#E10600] text-white shadow-lg shadow-red-950/60'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>All-Time XP</span>
              </button>
              <button
                onClick={() => setActiveBoard('WEEKLY')}
                className={`min-h-[40px] px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition-all cursor-pointer ${
                  activeBoard === 'WEEKLY'
                    ? 'bg-[#E10600] text-white shadow-lg shadow-red-950/60'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>Weekly Sprint</span>
              </button>
              <button
                onClick={() => setActiveBoard('BLOOD')}
                className={`min-h-[40px] px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeBoard === 'BLOOD'
                    ? 'bg-gradient-to-r from-red-700 to-red-900 text-white shadow-lg shadow-red-950/80 border border-red-500/40'
                    : 'text-red-400/80 hover:text-red-300'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 fill-current text-red-400" />
                <span>Blood Realm</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between text-xs sm:text-sm text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Top 3 Podium Cards */}
        {!loading && records.length >= 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 pt-1 sm:pt-2">
            
            {/* Rank 2 - Silver */}
            <div className="bg-[#141414] border border-white/10 rounded-2xl p-4 sm:p-5 text-center flex flex-col justify-between order-2 sm:order-1 sm:translate-y-3 shadow-xl">
              <div>
                <div className="w-10 h-10 rounded-full bg-zinc-800 border-2 border-zinc-400 mx-auto flex items-center justify-center font-bold font-mono text-zinc-300 text-sm mb-2 shadow-sm">
                  #2
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate max-w-full px-1">
                  {records[1]?.handle || 'Athlete #2'}
                </div>
                <div className="text-[11px] font-mono text-neutral-400 mt-0.5 truncate">
                  {records[1]?.isBlood ? `BLOOD LVL ${records[1]?.level}` : `LVL ${records[1]?.level}`} • {records[1]?.reaperRank}
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono text-white mt-3 sm:mt-4 tabular-nums">
                {formatNumber(getScore(records[1]))}{' '}
                <span className="text-xs text-[#E10600] font-bold">{getScoreLabel()}</span>
              </div>
            </div>

            {/* Rank 1 - Gold (Elevated & Highlighted) */}
            <div className="bg-[#18150D] border-2 border-amber-500 rounded-3xl p-5 sm:p-6 text-center flex flex-col justify-between order-1 sm:order-2 shadow-2xl shadow-amber-950/40 sm:-translate-y-2 relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-amber-500 rounded-b-full" />
              <div>
                <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-400 mx-auto flex items-center justify-center text-amber-400 mb-2 shadow-md">
                  <Trophy className="w-6 h-6 fill-amber-400" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {activeBoard === 'BLOOD' ? 'Apex Blood God' : 'Apex Dominator'}
                </span>
                <div className="text-base sm:text-lg font-bold text-white mt-1 truncate max-w-full px-1">
                  {records[0]?.handle || 'Apex Athlete'}
                </div>
                <div className="text-xs font-mono text-neutral-400 mt-0.5 truncate">
                  {records[0]?.isBlood ? `BLOOD LVL ${records[0]?.level}` : `LVL ${records[0]?.level}`} • {records[0]?.reaperRank}
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400 mt-3 sm:mt-4 tabular-nums">
                {formatNumber(getScore(records[0]))}{' '}
                <span className="text-xs sm:text-sm font-bold text-amber-300">{getScoreLabel()}</span>
              </div>
            </div>

            {/* Rank 3 - Bronze */}
            <div className="bg-[#141414] border border-amber-900/40 rounded-2xl p-4 sm:p-5 text-center flex flex-col justify-between order-3 sm:order-3 sm:translate-y-5 shadow-xl">
              <div>
                <div className="w-10 h-10 rounded-full bg-amber-950/40 border-2 border-amber-700 mx-auto flex items-center justify-center font-bold font-mono text-amber-300 text-sm mb-2 shadow-sm">
                  #3
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate max-w-full px-1">
                  {records[2]?.handle || 'Athlete #3'}
                </div>
                <div className="text-[11px] font-mono text-neutral-400 mt-0.5 truncate">
                  {records[2]?.isBlood ? `BLOOD LVL ${records[2]?.level}` : `LVL ${records[2]?.level}`} • {records[2]?.reaperRank}
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono text-white mt-3 sm:mt-4 tabular-nums">
                {formatNumber(getScore(records[2]))}{' '}
                <span className="text-xs text-[#E10600] font-bold">{getScoreLabel()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Table View */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl">
          {loading ? (
            <div className="p-6 sm:p-8 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 sm:h-12 bg-[#0B0B0B] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-xs sm:text-sm text-neutral-400 font-mono">
              {error ? 'Leaderboard results are unavailable.' : 'No athletes recorded in this realm yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto w-full scroll-touch">
              <table className="w-full text-left text-xs min-w-0">
                <thead className="bg-[#0B0B0B] border-b border-white/[0.08] font-mono uppercase text-[10px] sm:text-[11px] text-neutral-400">
                  <tr>
                    <th className="py-3 px-2 sm:px-4 text-center w-10 sm:w-16">RANK</th>
                    <th className="py-3 px-2 sm:px-4">ATHLETE</th>
                    <th className="hidden sm:table-cell py-3 px-4">{activeBoard === 'BLOOD' ? 'BLOOD TIER' : 'REAPER RANK'}</th>
                    <th className="hidden md:table-cell py-3 px-4 text-center">LEVEL</th>
                    <th className="py-3 px-2 sm:px-4 text-right">
                      {activeBoard === 'BLOOD' ? 'TOTAL BLOOD' : activeBoard === 'WEEKLY' ? 'WEEKLY XP' : 'TOTAL XP'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {records.map((entry, idx) => (
                    <tr key={entry.id || idx} className="hover:bg-[#1A1A1A] transition-colors">
                      {/* Rank */}
                      <td className="py-3 px-2 sm:px-4 text-center font-mono font-bold text-white text-xs sm:text-sm">
                        <span className={idx < 3 ? 'text-amber-400 font-black' : 'text-neutral-400'}>
                          #{entry.rank || idx + 1}
                        </span>
                      </td>

                      {/* Athlete Handle + Minor Privacy Shield */}
                      <td className="py-3 px-2 sm:px-4">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-white truncate max-w-[130px] xs:max-w-[160px] sm:max-w-none text-xs sm:text-sm">
                              {entry.handle}
                            </span>
                            {entry.isMinor && (
                              <span
                                className="text-[8px] sm:text-[9px] font-mono px-1 sm:px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-white/10 shrink-0"
                                title="India DPDP Protected Minor Handle"
                              >
                                DPDP
                              </span>
                            )}
                          </div>
                          <div className="sm:hidden flex items-center gap-1 text-[10px] font-mono text-neutral-400">
                            <span className="truncate max-w-[110px] text-zinc-300">{entry.reaperRank}</span>
                            <span>•</span>
                            <span>LVL {entry.level}</span>
                          </div>
                        </div>
                      </td>

                      {/* Reaper Rank Pill (Desktop / Tablet) */}
                      <td className="hidden sm:table-cell py-3 px-4">
                        <span
                          className={`text-[9px] sm:text-[10px] font-mono px-2 py-0.5 rounded-lg border uppercase font-bold inline-block truncate max-w-[130px] sm:max-w-none ${getRankBadgeColor(
                            entry.reaperRank
                          )}`}
                        >
                          {entry.reaperRank}
                        </span>
                      </td>

                      {/* Level (Desktop) */}
                      <td className="hidden md:table-cell py-3 px-4 text-center font-mono text-neutral-400">
                        {entry.level}
                      </td>

                      {/* Score / XP / Blood */}
                      <td className="py-3 px-2 sm:px-4 text-right font-mono font-bold text-white tabular-nums text-xs sm:text-sm shrink-0">
                        <span>{formatNumber(getScore(entry))}</span>{' '}
                        <span className="text-[9px] sm:text-[10px] text-[#E10600]">
                          {getScoreLabel()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
