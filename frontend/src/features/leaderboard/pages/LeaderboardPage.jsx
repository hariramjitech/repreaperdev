import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { leaderboardService } from '../../../services/api';
import { formatNumber } from '../../../utils/formatters';
import { formatRankLabel } from '../../../constants/progression';
import { PageHeader, Tabs, Card } from '../../../components/ui';
import {
  Trophy,
  AlertCircle,
  Droplets,
} from 'lucide-react';

export const LeaderboardPage = ({ embedded = false }) => {
  const [activeBoard, setActiveBoard] = useState('GLOBAL');

  const leaderboardQuery = useQuery({
    queryKey: queryKeys.leaderboard.board(activeBoard),
    queryFn: async () => {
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

      return rawRankings.map((r, idx) => ({
        id: r.userId || `rank-${r.rankPosition || idx + 1}`,
        rank: r.rankPosition || idx + 1,
        handle: r.displayName || 'Athlete',
        level: activeBoard === 'BLOOD' ? r.bloodLevel || 1 : r.currentLevel || 1,
        reaperRank:
          activeBoard === 'BLOOD'
            ? formatRankLabel(r.bloodInfo?.bloodRank || r.bloodRank, 'Sanguine Initiate')
            : formatRankLabel(r.rankInfo?.name || r.reaperRank, 'E-Rank Trainee'),
        xp: Number(r.totalXp ?? 0),
        weeklyXp: Number(r.weeklyXp ?? 0),
        blood: Number(r.blood ?? 0),
        isMinor: Boolean(r.isMinor),
        isBlood: activeBoard === 'BLOOD',
      }));
    },
    staleTime: 60 * 1000,
  });

  const records = leaderboardQuery.data ?? [];
  const loading = leaderboardQuery.isLoading;
  const error = leaderboardQuery.error?.message || null;

  const getRankBadgeColor = (reaperRank) => {
    switch (reaperRank) {
      case 'Ascended Blood God':
      case 'ASCENDED_BLOOD_GOD':
      case 'Blood Overlord':
      case 'BLOOD_OVERLORD':
      case 'Scarlet Sovereign':
      case 'SCARLET_SOVEREIGN':
        return 'text-brand-ink border-brand/45 bg-brand/10';
      case 'Gore Executioner':
      case 'GORE_EXECUTIONER':
      case 'Blood Forger':
      case 'BLOOD_FORGER':
      case 'Crimson Stalker':
      case 'CRIMSON_STALKER':
      case 'Sanguine Initiate':
      case 'SANGUINE_INITIATE':
      case 'S-Rank Reaper':
      case 'S_RANK':
      case 'Shadow Monarch':
      case 'MONARCH':
      case 'Grim Reaper':
      case 'GRIM_REAPER':
      case 'Obsidian Overlord':
      case 'OBSIDIAN_OVERLORD':
        return 'text-brand-ink border-brand/30 bg-brand/5';
      case 'A-Rank Gladiator':
      case 'A_RANK':
      case 'B-Rank Slayer':
      case 'B_RANK':
      case 'C-Rank Berserker':
      case 'C_RANK':
      case 'D-Rank Striker':
      case 'D_RANK':
      case 'Gold Gladiator':
      case 'GOLD_GLADIATOR':
      case 'Bronze Berserker':
      case 'BRONZE_BERSERKER':
      case 'Silver Slayer':
      case 'SILVER_SLAYER':
      case 'Iron Initiate':
      case 'IRON_INITIATE':
        return 'text-ink-2 border-line-strong bg-surface-2';
      default:
        return 'text-muted border-line bg-surface-2';
    }
  };

  const getScore = (record) => {
    if (!record) return 0;
    if (activeBoard === 'BLOOD') return Number(record.blood || 0);
    return Number(activeBoard === 'WEEKLY' ? (record.weeklyXp || 0) : (record.xp || 0));
  };

  const getScoreLabel = () => (activeBoard === 'BLOOD' ? 'Blood' : 'XP');

  const boardTabs = [
    { value: 'GLOBAL', label: 'All-time XP' },
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'BLOOD', label: 'Blood Rank', icon: Droplets },
  ];

  const content = (
    <div className={embedded ? 'space-y-6' : 'max-w-5xl mx-auto space-y-6'}>
      {embedded ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-ink-2">
            Verified XP, weekly standings, and Blood Ascendance rankings.
          </p>
          <Tabs
            variant="segmented"
            items={boardTabs}
            value={activeBoard}
            onChange={setActiveBoard}
          />
        </div>
      ) : (
        <PageHeader
          icon={Trophy}
          title="Leaderboards"
          description="Verified XP, weekly standings, and Blood Ascendance rankings with underage account privacy."
          actions={
            <Tabs
              variant="segmented"
              items={boardTabs}
              value={activeBoard}
              onChange={setActiveBoard}
            />
          }
        />
      )}

        {error && (
          <div className="p-4 rounded-[10px] rr-alert-danger flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Top 3 Podium Cards */}
        {!loading && records.length >= 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 items-stretch">
            {/* Rank 2 */}
            <Card className="text-center flex flex-col justify-between order-2 sm:order-1">
              <div>
                <div className="w-10 h-10 rounded-[9px] bg-surface-2 border border-line-strong mx-auto flex items-center justify-center font-mono font-bold text-ink-2 text-sm mb-2.5 tabular-nums">
                  #2
                </div>
                <div className="text-base font-bold text-ink truncate max-w-full px-1">
                  {records[1]?.handle || 'Athlete #2'}
                </div>
                <div className="text-xs text-muted mt-0.5 truncate">
                  {records[1]?.isBlood ? `Blood Lvl ${records[1]?.level}` : `Lvl ${records[1]?.level}`} · {records[1]?.reaperRank}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-ink mt-4 tabular-nums">
                {formatNumber(getScore(records[1]))}{' '}
                <span className="text-xs text-muted font-semibold">{getScoreLabel()}</span>
              </div>
            </Card>

            {/* Rank 1 */}
            <Card className="border-brand/50 text-center flex flex-col justify-between order-1 sm:order-2">
              <div>
                <div className="w-11 h-11 rounded-[9px] bg-brand mx-auto flex items-center justify-center text-white mb-2.5">
                  <Trophy className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-brand-ink">
                  #1 Leader
                </span>
                <div className="text-lg font-bold text-ink mt-1 truncate max-w-full px-1">
                  {records[0]?.handle || 'Leader'}
                </div>
                <div className="text-xs text-muted mt-0.5 truncate">
                  {records[0]?.isBlood ? `Blood Lvl ${records[0]?.level}` : `Lvl ${records[0]?.level}`} · {records[0]?.reaperRank}
                </div>
              </div>
              <div className="font-mono text-3xl font-bold text-ink mt-4 tabular-nums">
                {formatNumber(getScore(records[0]))}{' '}
                <span className="text-sm font-semibold text-brand-ink">{getScoreLabel()}</span>
              </div>
            </Card>

            {/* Rank 3 */}
            <Card className="text-center flex flex-col justify-between order-3 sm:order-3">
              <div>
                <div className="w-10 h-10 rounded-[9px] bg-surface-2 border border-line-strong mx-auto flex items-center justify-center font-mono font-bold text-ink-2 text-sm mb-2.5 tabular-nums">
                  #3
                </div>
                <div className="text-base font-bold text-ink truncate max-w-full px-1">
                  {records[2]?.handle || 'Athlete #3'}
                </div>
                <div className="text-xs text-muted mt-0.5 truncate">
                  {records[2]?.isBlood ? `Blood Lvl ${records[2]?.level}` : `Lvl ${records[2]?.level}`} · {records[2]?.reaperRank}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-ink mt-4 tabular-nums">
                {formatNumber(getScore(records[2]))}{' '}
                <span className="text-xs text-muted font-semibold">{getScoreLabel()}</span>
              </div>
            </Card>
          </div>
        )}

        {/* Table View */}
        <Card padding="none" className="overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 bg-surface-2 rounded-[8px] animate-pulse" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              {error ? 'Leaderboard data is unavailable right now.' : 'No rankings available yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto w-full scroll-touch">
              <table className="w-full text-left text-xs min-w-0">
                <thead className="bg-surface-2 border-b border-line text-xs font-semibold text-muted">
                  <tr>
                    <th className="py-3.5 px-3 sm:px-4 text-center w-12 sm:w-16">Rank</th>
                    <th className="py-3.5 px-3 sm:px-4">Athlete</th>
                    <th className="hidden sm:table-cell py-3.5 px-4">{activeBoard === 'BLOOD' ? 'Blood Tier' : 'Rank'}</th>
                    <th className="hidden md:table-cell py-3.5 px-4 text-center">Level</th>
                    <th className="py-3.5 px-3 sm:px-4 text-right">
                      {activeBoard === 'BLOOD' ? 'Total Blood' : activeBoard === 'WEEKLY' ? 'Weekly XP' : 'Total XP'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {records.map((entry, idx) => (
                    <tr key={entry.id || idx} className="hover:bg-surface-2/60 transition-colors">
                      <td className="py-3.5 px-3 sm:px-4 text-center font-mono font-bold text-sm tabular-nums">
                        <span className={idx < 3 ? 'text-brand-ink' : 'text-muted'}>
                          #{entry.rank || idx + 1}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 sm:px-4">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-ink truncate max-w-[140px] sm:max-w-none text-sm">
                              {entry.handle}
                            </span>
                            {entry.isMinor && (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-surface-2 text-ink-2 border border-line shrink-0"
                                title="India DPDP Protected Minor Handle"
                              >
                                DPDP
                              </span>
                            )}
                          </div>
                          <div className="sm:hidden flex items-center gap-1.5 text-xs text-muted">
                            <span className="truncate max-w-[120px] text-ink-2">{entry.reaperRank}</span>
                            <span>·</span>
                            <span className="tabular-nums">Lvl {entry.level}</span>
                          </div>
                        </div>
                      </td>

                      <td className="hidden sm:table-cell py-3.5 px-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-[5px] border font-semibold inline-block truncate max-w-[160px] sm:max-w-none ${getRankBadgeColor(
                            entry.reaperRank
                          )}`}
                        >
                          {entry.reaperRank}
                        </span>
                      </td>

                      <td className="hidden md:table-cell py-3.5 px-4 text-center font-mono font-medium text-ink-2 tabular-nums">
                        {entry.level}
                      </td>

                      <td className="py-3.5 px-3 sm:px-4 text-right font-mono font-bold text-ink tabular-nums text-sm shrink-0">
                        <span>{formatNumber(getScore(entry))}</span>{' '}
                        <span className="text-xs text-brand-ink font-semibold">
                          {getScoreLabel()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      {content}
    </div>
  );
};

export default LeaderboardPage;
