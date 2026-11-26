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
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Hero */}
        <div className="border-b border-[#2E2E2E] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-4 h-4 text-[#E10600] shrink-0" />
              <span className="text-xs uppercase tracking-wider text-[#E10600] font-semibold">
                {activeBoard === 'GLOBAL' ? 'All-Time XP' : activeBoard === 'WEEKLY' ? 'Weekly Sprint' : 'Blood Realm'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-bold text-white tracking-tight uppercase">
              Leaderboards
            </h1>
            <p className="text-sm text-neutral-400 mt-1.5 max-w-xl leading-relaxed">
              Calibrated athlete rankings with India DPDP Act minor privacy shielding and server-verified training tonnage.
            </p>
          </div>

          {/* Board Selector Tabs */}
          <div className="w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            <div className="flex items-center gap-1 bg-[#1F1F1F] p-1 rounded-[8px] border border-[#2E2E2E] min-w-max">
              <button
                onClick={() => setActiveBoard('GLOBAL')}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer ${
                  activeBoard === 'GLOBAL'
                    ? 'bg-[#E10600] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>All-Time XP</span>
              </button>
              <button
                onClick={() => setActiveBoard('WEEKLY')}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer ${
                  activeBoard === 'WEEKLY'
                    ? 'bg-[#E10600] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>Weekly Sprint</span>
              </button>
              <button
                onClick={() => setActiveBoard('BLOOD')}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeBoard === 'BLOOD'
                    ? 'bg-[#E10600] text-white'
                    : 'text-[#FF4D47] hover:text-white'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 fill-current" />
                <span>Blood Realm</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-[8px] bg-red-950/30 border border-red-500/40 flex items-center justify-between text-sm text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Top 3 Podium Cards */}
        {!loading && records.length >= 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            {/* Rank 2 - Silver */}
            <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-5 text-center flex flex-col justify-between order-2 sm:order-1 sm:translate-y-2">
              <div>
                <div className="w-10 h-10 rounded-[8px] bg-[#0B0B0B] border border-zinc-400/50 mx-auto flex items-center justify-center font-bold text-zinc-300 text-sm mb-2 tabular-nums">
                  #2
                </div>
                <div className="text-base font-bold text-white truncate max-w-full px-1">
                  {records[1]?.handle || 'Athlete #2'}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5 truncate">
                  {records[1]?.isBlood ? `Blood Lvl ${records[1]?.level}` : `Lvl ${records[1]?.level}`} · {records[1]?.reaperRank}
                </div>
              </div>
              <div className="text-2xl font-bold text-white mt-4 tabular-nums">
                {formatNumber(getScore(records[1]))}{' '}
                <span className="text-xs text-[#E10600] font-semibold">{getScoreLabel()}</span>
              </div>
            </div>

            {/* Rank 1 - Gold (Elevated & Highlighted) */}
            <div className="bg-[#1F1F1F] border-2 border-[#E10600] rounded-[12px] p-6 text-center flex flex-col justify-between order-1 sm:order-2 relative overflow-hidden">
              <div>
                <div className="w-11 h-11 rounded-[8px] bg-[#E10600] mx-auto flex items-center justify-center text-white mb-2.5">
                  <Trophy className="w-5 h-5" />
                </div>
                <span className="text-[11px] uppercase tracking-wider text-[#FF4D47] font-semibold inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {activeBoard === 'BLOOD' ? 'Apex Blood God' : 'Rank #1 Leader'}
                </span>
                <div className="text-lg font-bold text-white mt-1 truncate max-w-full px-1">
                  {records[0]?.handle || 'Apex Athlete'}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5 truncate">
                  {records[0]?.isBlood ? `Blood Lvl ${records[0]?.level}` : `Lvl ${records[0]?.level}`} · {records[0]?.reaperRank}
                </div>
              </div>
              <div className="text-3xl font-bold text-white mt-4 tabular-nums">
                {formatNumber(getScore(records[0]))}{' '}
                <span className="text-sm font-semibold text-[#E10600]">{getScoreLabel()}</span>
              </div>
            </div>

            {/* Rank 3 - Bronze */}
            <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-5 text-center flex flex-col justify-between order-3 sm:order-3 sm:translate-y-3">
              <div>
                <div className="w-10 h-10 rounded-[8px] bg-[#0B0B0B] border border-amber-700/60 mx-auto flex items-center justify-center font-bold text-amber-300 text-sm mb-2 tabular-nums">
                  #3
                </div>
                <div className="text-base font-bold text-white truncate max-w-full px-1">
                  {records[2]?.handle || 'Athlete #3'}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5 truncate">
                  {records[2]?.isBlood ? `Blood Lvl ${records[2]?.level}` : `Lvl ${records[2]?.level}`} · {records[2]?.reaperRank}
                </div>
              </div>
              <div className="text-2xl font-bold text-white mt-4 tabular-nums">
                {formatNumber(getScore(records[2]))}{' '}
                <span className="text-xs text-[#E10600] font-semibold">{getScoreLabel()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Table View */}
        <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 bg-[#0B0B0B] rounded-[8px] animate-pulse" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-400">
              {error ? 'Leaderboard results are unavailable.' : 'No athletes recorded in this realm yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto w-full scroll-touch">
              <table className="w-full text-left text-xs min-w-0">
                <thead className="bg-[#0B0B0B] border-b border-[#2E2E2E] uppercase text-[11px] font-semibold tracking-wider text-neutral-400">
                  <tr>
                    <th className="py-3.5 px-3 sm:px-4 text-center w-12 sm:w-16">Rank</th>
                    <th className="py-3.5 px-3 sm:px-4">Athlete</th>
                    <th className="hidden sm:table-cell py-3.5 px-4">{activeBoard === 'BLOOD' ? 'Blood Tier' : 'Reaper Rank'}</th>
                    <th className="hidden md:table-cell py-3.5 px-4 text-center">Level</th>
                    <th className="py-3.5 px-3 sm:px-4 text-right">
                      {activeBoard === 'BLOOD' ? 'Total Blood' : activeBoard === 'WEEKLY' ? 'Weekly XP' : 'Total XP'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E2E2E]">
                  {records.map((entry, idx) => (
                    <tr key={entry.id || idx} className="hover:bg-[#262626] transition-colors">
                      {/* Rank */}
                      <td className="py-3.5 px-3 sm:px-4 text-center font-bold text-sm tabular-nums">
                        <span className={idx < 3 ? 'text-[#E10600]' : 'text-neutral-400'}>
                          #{entry.rank || idx + 1}
                        </span>
                      </td>

                      {/* Athlete Handle + Minor Privacy Shield */}
                      <td className="py-3.5 px-3 sm:px-4">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-white truncate max-w-[140px] sm:max-w-none text-sm">
                              {entry.handle}
                            </span>
                            {entry.isMinor && (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#0B0B0B] text-neutral-300 border border-[#2E2E2E] shrink-0"
                                title="India DPDP Protected Minor Handle"
                              >
                                DPDP
                              </span>
                            )}
                          </div>
                          <div className="sm:hidden flex items-center gap-1.5 text-xs text-neutral-400">
                            <span className="truncate max-w-[120px] text-neutral-300">{entry.reaperRank}</span>
                            <span>·</span>
                            <span className="tabular-nums">Lvl {entry.level}</span>
                          </div>
                        </div>
                      </td>

                      {/* Reaper Rank Pill (Desktop / Tablet) */}
                      <td className="hidden sm:table-cell py-3.5 px-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-[4px] border font-semibold inline-block truncate max-w-[160px] sm:max-w-none ${getRankBadgeColor(
                            entry.reaperRank
                          )}`}
                        >
                          {entry.reaperRank}
                        </span>
                      </td>

                      {/* Level (Desktop) */}
                      <td className="hidden md:table-cell py-3.5 px-4 text-center font-medium text-neutral-300 tabular-nums">
                        {entry.level}
                      </td>

                      {/* Score / XP / Blood */}
                      <td className="py-3.5 px-3 sm:px-4 text-right font-bold text-white tabular-nums text-sm shrink-0">
                        <span>{formatNumber(getScore(entry))}</span>{' '}
                        <span className="text-xs text-[#E10600] font-semibold">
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
