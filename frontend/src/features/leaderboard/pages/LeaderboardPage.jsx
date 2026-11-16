import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../auth/context/AuthContext';
import { leaderboardService } from '../../../services/api';
import {
  Trophy,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export const LeaderboardPage = () => {
  const { rank, level, totalXp, user } = useAuthContext();
  const [activeBoard, setActiveBoard] = useState('GLOBAL'); // 'GLOBAL' | 'WEEKLY'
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
        } else {
          res = await leaderboardService.getWeekly({ limit: 50 });
        }

        if (res.data?.data && res.data.data.length > 0) {
          setRecords(res.data.data);
        } else {
          // Canonical Reaper Ranks calibrated fallback data
          if (activeBoard === 'GLOBAL') {
            setRecords([
              { rank: 1, handle: 'Ares_Ascendant', level: 104, reaperRank: 'Grim Reaper', xp: 212500, workoutsCount: 680, isMinor: false },
              { rank: 2, handle: 'ValkyriePrime', level: 92, reaperRank: 'Diamond Reaper', xp: 168400, workoutsCount: 540, isMinor: false },
              { rank: 3, handle: 'IronTitan', level: 86, reaperRank: 'Diamond Reaper', xp: 142000, workoutsCount: 490, isMinor: false },
              { rank: 4, handle: 'ShadowReaper_99', level: 71, reaperRank: 'Platinum Reaper', xp: 92500, workoutsCount: 380, isMinor: false },
              { rank: 5, handle: 'KratosIron', level: 64, reaperRank: 'Platinum Reaper', xp: 78000, workoutsCount: 310, isMinor: false },
              { rank: 6, handle: 'ReaperShield_***', level: 48, reaperRank: 'Gold Reaper', xp: 47250, workoutsCount: 220, isMinor: true },
              { rank: 7, handle: 'SteelPhoenix', level: 42, reaperRank: 'Gold Reaper', xp: 39500, workoutsCount: 195, isMinor: false },
              { rank: 8, handle: 'AtlasDiver', level: 28, reaperRank: 'Silver Reaper', xp: 22800, workoutsCount: 140, isMinor: false },
              { rank: 9, handle: 'IronNovice', level: 14, reaperRank: 'Bronze Reaper', xp: 9100, workoutsCount: 75, isMinor: false },
              { rank: 10, handle: 'ForgeBound', level: 4, reaperRank: 'Trainee', xp: 1950, workoutsCount: 18, isMinor: false }
            ]);
          } else {
            setRecords([
              { rank: 1, handle: 'ValkyriePrime', level: 92, reaperRank: 'Diamond Reaper', weeklyXp: 3150, workoutsCount: 6, isMinor: false },
              { rank: 2, handle: 'Ares_Ascendant', level: 104, reaperRank: 'Grim Reaper', weeklyXp: 2940, workoutsCount: 5, isMinor: false },
              { rank: 3, handle: 'IronTitan', level: 86, reaperRank: 'Diamond Reaper', weeklyXp: 2800, workoutsCount: 5, isMinor: false },
              { rank: 4, handle: 'ShadowReaper_99', level: 71, reaperRank: 'Platinum Reaper', weeklyXp: 2520, workoutsCount: 5, isMinor: false },
              { rank: 5, handle: 'ReaperShield_***', level: 48, reaperRank: 'Gold Reaper', weeklyXp: 2100, workoutsCount: 4, isMinor: true }
            ]);
          }
        }
      } catch (err) {
        setError(err?.response?.data?.message || 'Unable to load leaderboard records.');
      } finally {
        setLoading(false);
      }
    }
    fetchLeaderboard();
  }, [activeBoard]);

  const getRankBadgeColor = (reaperRank) => {
    switch (reaperRank) {
      case 'Grim Reaper':
        return 'text-[#E10600] border-[#E10600] bg-red-950/40';
      case 'Diamond Reaper':
        return 'text-cyan-400 border-cyan-500 bg-cyan-950/40';
      case 'Platinum Reaper':
        return 'text-emerald-400 border-emerald-500 bg-emerald-950/40';
      case 'Gold Reaper':
        return 'text-amber-400 border-amber-500 bg-amber-950/40';
      case 'Silver Reaper':
        return 'text-zinc-300 border-zinc-400 bg-zinc-900/60';
      case 'Bronze Reaper':
        return 'text-amber-700 border-amber-800 bg-amber-950/30';
      default:
        return 'text-zinc-400 border-zinc-700 bg-zinc-900';
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-8 px-4 sm:px-6 lg:px-8 pb-32">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header Hero */}
        <div className="border-b border-[#333333] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="text-xs uppercase font-mono tracking-widest text-amber-400 font-bold">
                Hall of Reapers • Global Standings
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-brand font-black text-white">
              LEADERBOARDS
            </h1>
            <p className="text-sm text-[#A3A3A3] mt-1 max-w-xl">
              Immutable rankings anchored by the 3-Year Mastery Progression curve. DPDP privacy shielded for minor athletes.
            </p>
          </div>

          {/* Board Selector Tabs */}
          <div className="flex items-center gap-2 bg-[#1F1F1F] p-1.5 rounded-xl border border-[#333333]">
            <button
              onClick={() => setActiveBoard('GLOBAL')}
              className={`min-h-[44px] px-4 py-2 text-xs font-mono font-bold uppercase rounded-lg transition-colors ${
                activeBoard === 'GLOBAL'
                  ? 'bg-[#E10600] text-white shadow-md'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              All-Time Master
            </button>
            <button
              onClick={() => setActiveBoard('WEEKLY')}
              className={`min-h-[44px] px-4 py-2 text-xs font-mono font-bold uppercase rounded-lg transition-colors ${
                activeBoard === 'WEEKLY'
                  ? 'bg-[#E10600] text-white shadow-md'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              Weekly Sprint
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/30 border border-[#E10600]/40 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-red-200">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Top 3 Podium Cards */}
        {records.length >= 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {/* Rank 2 */}
            <div className="bg-[#1F1F1F] border border-zinc-600 rounded-2xl p-5 text-center flex flex-col justify-between order-2 sm:order-1 sm:translate-y-3">
              <div>
                <span className="w-9 h-9 rounded-full bg-zinc-800 border-2 border-zinc-400 inline-flex items-center justify-center font-bold font-mono text-zinc-300 text-sm mb-2">
                  #2
                </span>
                <div className="text-base font-bold text-white truncate">{records[1].handle}</div>
                <div className="text-[11px] font-mono text-[#A3A3A3] mt-0.5">
                  LVL {records[1].level} • {records[1].reaperRank}
                </div>
              </div>
              <div className="text-2xl font-black font-mono text-white mt-4 tabular-nums">
                {(records[1].xp || records[1].weeklyXp || 0).toLocaleString()}{' '}
                <span className="text-xs text-[#E10600]">XP</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="bg-[#1F1F1F] border-2 border-amber-500 rounded-3xl p-6 text-center flex flex-col justify-between order-1 sm:order-2 shadow-2xl shadow-amber-950/20 sm:-translate-y-2">
              <div>
                <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-400 mx-auto flex items-center justify-center text-amber-400 mb-2">
                  <Trophy className="w-6 h-6 fill-amber-400" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                  Apex Dominator
                </span>
                <div className="text-lg font-bold text-white mt-1 truncate">{records[0].handle}</div>
                <div className="text-xs font-mono text-[#A3A3A3] mt-0.5">
                  LVL {records[0].level} • {records[0].reaperRank}
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-amber-400 mt-4 tabular-nums">
                {(records[0].xp || records[0].weeklyXp || 0).toLocaleString()}{' '}
                <span className="text-sm">XP</span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="bg-[#1F1F1F] border border-amber-800/60 rounded-2xl p-5 text-center flex flex-col justify-between order-3 sm:order-3 sm:translate-y-5">
              <div>
                <span className="w-9 h-9 rounded-full bg-amber-950/40 border-2 border-amber-700 inline-flex items-center justify-center font-bold font-mono text-amber-300 text-sm mb-2">
                  #3
                </span>
                <div className="text-base font-bold text-white truncate">{records[2].handle}</div>
                <div className="text-[11px] font-mono text-[#A3A3A3] mt-0.5">
                  LVL {records[2].level} • {records[2].reaperRank}
                </div>
              </div>
              <div className="text-2xl font-black font-mono text-white mt-4 tabular-nums">
                {(records[2].xp || records[2].weeklyXp || 0).toLocaleString()}{' '}
                <span className="text-xs text-[#E10600]">XP</span>
              </div>
            </div>
          </div>
        )}

        {/* Table View */}
        <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 bg-[#0B0B0B] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0B0B] border-b border-[#333333] font-mono uppercase text-[11px] text-[#A3A3A3]">
                <tr>
                  <th className="py-3.5 px-4 text-center w-16">RANK</th>
                  <th className="py-3.5 px-4">ATHLETE</th>
                  <th className="py-3.5 px-4">REAPER RANK</th>
                  <th className="py-3.5 px-4 text-center">LEVEL</th>
                  <th className="py-3.5 px-4 text-right">TOTAL XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {records.map((entry, idx) => (
                  <tr key={idx} className="hover:bg-[#252525] transition-colors">
                    {/* Rank */}
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-white">
                      #{entry.rank || idx + 1}
                    </td>

                    {/* Athlete Handle + Minor Privacy Shield */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{entry.handle}</span>
                        {entry.isMinor && (
                          <span
                            className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700"
                            title="India DPDP Protected Minor Handle"
                          >
                            DPDP Shield
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Reaper Rank Pill */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${getRankBadgeColor(
                          entry.reaperRank
                        )}`}
                      >
                        {entry.reaperRank}
                      </span>
                    </td>

                    {/* Level */}
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-white">
                      {entry.level}
                    </td>

                    {/* XP Score */}
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-white tabular-nums">
                      {(entry.xp || entry.weeklyXp || 0).toLocaleString()} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Sticky Bottom User Rank Pill (Gym Floor Ergonomics) */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[#1F1F1F]/95 backdrop-blur-md border-t-2 border-[#E10600] p-4 shadow-2xl">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0B0B0B] border border-[#E10600] flex items-center justify-center font-mono font-bold text-sm text-white">
              #42
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>{user?.username || 'You (Active Reaper)'}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-950 border border-[#E10600] text-[#E10600]">
                  {rank}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#A3A3A3]">
                Level {level} • Total XP: {totalXp.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-[#A3A3A3]">
            <Sparkles className="w-4 h-4 text-[#E10600]" />
            <span>Complete today's daily quest to ascend higher</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
