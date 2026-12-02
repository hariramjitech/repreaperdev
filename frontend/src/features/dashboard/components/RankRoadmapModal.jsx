import React, { useState, useEffect } from 'react';
import {
  X,
  Trophy,
  Flame,
  Droplets,
  Calculator,
  History,
  CheckCircle2,
  Lock,
  Sparkles,
  Zap,
  Shield,
} from 'lucide-react';
import { profileService, progressionService } from '../../../services/api';
import {
  MAX_XP,
  MAX_BLOOD,
  REAPER_RANK_TIERS,
  BLOOD_RANK_TIERS,
  calculateSessionXpEstimate,
  formatRankLabel,
} from '../../../constants/progression';
import { formatNumber, formatDate } from '../../../utils/formatters';

export function RankRoadmapModal(props) {
  const [ranksData, setRanksData] = useState(null);

  useEffect(() => {
    if (!props.isOpen || ranksData) return;
    let active = true;
    profileService.getRanks()
      .then((res) => {
        if (active && res?.data?.ranks) setRanksData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [props.isOpen, ranksData]);

  if (!props.isOpen) return null;

  return (
    <RankRoadmapModalContent
      key={`${props.initialTab || 'LADDER'}-${Boolean(props.isXpMaxed)}-${props.level || 1}-${props.bloodLevel || 0}`}
      {...props}
      ranksData={ranksData}
    />
  );
}

function RankRoadmapModalContent({
  initialTab = 'LADDER',
  onClose,
  xp = 0,
  level = 1,
  rank = 'Trainee',
  isXpMaxed = false,
  blood = 0,
  bloodLevel = 0,
  dailyBudget = null,
  ranksData = null,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [ladderMode, setLadderMode] = useState(isXpMaxed ? 'BLOOD' : 'XP');
  const [selectedTierIdx, setSelectedTierIdx] = useState(
    Math.max(0, (isXpMaxed ? Math.max(1, bloodLevel) : level) - 1)
  );
  const [ledgerState, setLedgerState] = useState({ loaded: false, entries: [] });
  const [ledgerFilter, setLedgerFilter] = useState('ALL');

  // Interactive Session & Weekly Progression Simulator state
  const [simSets, setSimSets] = useState(6);
  const [simEffort, setSimEffort] = useState(1.5);
  const [simHasPr, setSimHasPr] = useState(false);
  const [simDaysPerWeek, setSimDaysPerWeek] = useState(4);
  const [simDailyQuestsXp, setSimDailyQuestsXp] = useState(2);

  useEffect(() => {
    if (activeTab !== 'LEDGER') return;
    let active = true;
    progressionService.getHistory({ limit: 30 })
      .then((res) => {
        if (!active) return;
        const entries = res?.data?.entries || res?.entries || [];
        setLedgerState({
          loaded: true,
          entries: Array.isArray(entries) ? entries : [],
        });
      })
      .catch(() => {
        if (!active) return;
        setLedgerState({ loaded: true, entries: [] });
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleSelectTab = (tabId) => {
    if (tabId === 'LEDGER' && activeTab !== 'LEDGER') {
      setLedgerState((prev) => ({ ...prev, loaded: false }));
    }
    setActiveTab(tabId);
  };

  const loadingLedger = activeTab === 'LEDGER' && !ledgerState.loaded;
  const ledgerEntries = ledgerState.entries;

  const xpBands = ranksData?.ranks?.length
    ? ranksData.ranks.map((r, i) => ({
        level: r.firstLevel || i + 1,
        id: r.id,
        name: r.name,
        minXp: r.minXp,
        maxXp: r.nextBandXp ? Math.min(MAX_XP, r.id === 'GRIM_REAPER' ? MAX_XP : r.nextBandXp - 1) : MAX_XP,
        nextThreshold: r.id === 'GRIM_REAPER' ? MAX_XP : (r.nextBandXp || MAX_XP),
        description: r.description || REAPER_RANK_TIERS[i]?.focus,
        feats: r.feats || REAPER_RANK_TIERS[i]?.feats || [],
        cosmetics: r.cosmetics || [],
        badgeColor: r.badgeColor || REAPER_RANK_TIERS[i]?.badgeColor || '#FFFFFF',
      }))
    : REAPER_RANK_TIERS.map((r) => ({
        ...r,
        nextThreshold: r.id === 'GRIM_REAPER' ? MAX_XP : r.maxXp + 1,
      }));

  const bloodBands = ranksData?.bloodRanks?.length
    ? ranksData.bloodRanks.map((b, i) => ({
        level: b.firstLevel || i + 1,
        id: b.id,
        name: b.name,
        minBlood: b.minBlood,
        maxBlood: b.nextBandBlood ? Math.min(MAX_BLOOD, i === 6 ? MAX_BLOOD : b.nextBandBlood - 1) : MAX_BLOOD,
        nextThreshold: b.nextBandBlood || MAX_BLOOD,
        description: b.description || 'Blood Ascendance tier progression.',
        cosmetics: b.cosmetics || [],
        badgeColor: b.badgeColor || '#E10600',
      }))
    : BLOOD_RANK_TIERS.map((b) => ({
        ...b,
        nextThreshold: b.maxBlood + (b.level === 7 ? 0 : 1),
      }));

  const simulatedSessionXp = calculateSessionXpEstimate({
    completedWorkingSets: simSets,
    effortMultiplier: simEffort,
    intensityNumber: simEffort,
    newPrCount: simHasPr ? 1 : 0,
  });

  const restDaysPerWeek = Math.max(0, 7 - simDaysPerWeek);
  const effectiveDailyMax = simEffort > 1.0 ? 26 : 10;
  const simulatedTrainingDayXp = Math.min(effectiveDailyMax, simulatedSessionXp + simDailyQuestsXp);
  const simulatedRestDayXp = Math.min(10, 5 + simDailyQuestsXp);
  const weeklyPaceXp =
    simDaysPerWeek * simulatedTrainingDayXp + restDaysPerWeek * simulatedRestDayXp;
  const avgDailyPaceXp = Math.max(1, weeklyPaceXp / 7);

  const totalProgressPct = Math.min(100, Math.round((Math.max(0, xp) / MAX_XP) * 100));

  const filteredLedger = ledgerEntries.filter((entry) => {
    const src = entry.metadata?.originalSourceType || entry.sourceType || '';
    const isBloodEntry = Number(entry.bloodDelta || 0) !== 0 && Number(entry.xpDelta || 0) === 0;
    if (ledgerFilter === 'WORKOUT') return src === 'WORKOUT_COMPLETE' || src === 'PR_ACHIEVED' || src === 'WORKOUT_EDIT_CORRECTION';
    if (ledgerFilter === 'QUEST') return src === 'QUEST_COMPLETE';
    if (ledgerFilter === 'REST') return src === 'REST_DAY_ADHERENCE';
    if (ledgerFilter === 'BLOOD') return isBloodEntry || src === 'BLOOD_GAIN';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="rr-modal w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand/10 border border-brand/25 text-brand-ink flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-ink">
                Rank &amp; XP Progression
              </h2>
              <p className="text-xs text-muted tabular-nums">
                {rank} · Level {level || 1} ({formatNumber(xp)} XP{isXpMaxed ? ` · ${formatNumber(blood)} Blood` : ''})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 border-b border-line flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'LADDER', label: 'Rank Ladder', icon: Flame },
            { id: 'ALLOCATION', label: 'XP Rules & Simulator', icon: Calculator },
            { id: 'LEDGER', label: 'XP Ledger', icon: History },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectTab(id)}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                activeTab === id
                  ? 'border-brand text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-brand" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {activeTab === 'LADDER' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-surface-2 border border-line space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-brand" />
                    Reaper Ascendance Progress ({formatNumber(xp)} / {formatNumber(MAX_XP)} XP)
                  </span>
                  <span className="font-mono text-ink-2 tabular-nums">{totalProgressPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full bg-brand rounded-full transition-all duration-300"
                    style={{ width: `${totalProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex rounded-lg bg-surface-2 border border-line p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLadderMode('XP');
                      setSelectedTierIdx(Math.max(0, (level || 1) - 1));
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      ladderMode === 'XP' ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    Reaper Ranks (1–7)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLadderMode('BLOOD');
                      setSelectedTierIdx(Math.max(0, (bloodLevel || 1) - 1));
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                      ladderMode === 'BLOOD' ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    <span>Blood Ascendance (I–VII)</span>
                  </button>
                </div>

                <span className="text-xs font-mono text-muted tabular-nums">
                  {ladderMode === 'XP'
                    ? `${formatNumber(Math.max(0, MAX_XP - xp))} XP until Blood realm`
                    : isXpMaxed
                    ? `${formatNumber(Math.max(0, MAX_BLOOD - blood))} Blood to max tier`
                    : 'Unlocks at 7,440 XP'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6 space-y-2">
                  {(ladderMode === 'XP' ? xpBands : bloodBands).map((tier, idx) => {
                    const currentVal = ladderMode === 'XP' ? xp : blood;
                    const tierMin = ladderMode === 'XP' ? tier.minXp : tier.minBlood;
                    const tierMax = ladderMode === 'XP' ? tier.nextThreshold : tier.nextThreshold;
                    const isUnlocked =
                      ladderMode === 'XP' ? xp >= tier.minXp : isXpMaxed && blood >= tier.minBlood;
                    const isCurrent =
                      ladderMode === 'XP'
                        ? (level || 1) === tier.level
                        : isXpMaxed && (bloodLevel || 1) === tier.level;
                    const isSelected = selectedTierIdx === idx;
                    const bandSpan = Math.max(1, tierMax - tierMin);
                    const tierFillPct = !isUnlocked
                      ? 0
                      : currentVal >= tierMax && tier.level < 7
                      ? 100
                      : Math.min(100, Math.round(((currentVal - tierMin) / bandSpan) * 100));

                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedTierIdx(idx)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-surface-2 border-brand shadow-sm'
                            : 'bg-surface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                              style={{ backgroundColor: tier.badgeColor || '#E10600' }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-ink flex items-center gap-1.5 truncate">
                                <span>Lv {tier.level} · {tier.name}</span>
                                {isCurrent && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand/15 text-brand-ink font-mono">
                                    Current
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-muted tabular-nums">
                                {ladderMode === 'XP'
                                  ? `${formatNumber(tier.minXp)} – ${formatNumber(tier.maxXp)} XP`
                                  : `${formatNumber(tier.minBlood)} – ${formatNumber(tier.maxBlood)} Blood`}
                              </div>
                            </div>
                          </div>

                          {isUnlocked ? (
                            <CheckCircle2 className="w-4 h-4 text-brand-ink shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-muted shrink-0" />
                          )}
                        </div>
                        <div className="w-full h-1 rounded-full bg-surface-2 overflow-hidden">
                          <div
                            className="h-full bg-brand rounded-full transition-all"
                            style={{ width: `${tierFillPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="md:col-span-6">
                  {(() => {
                    const list = ladderMode === 'XP' ? xpBands : bloodBands;
                    const selected = list[selectedTierIdx] || list[0];
                    const threshold = ladderMode === 'XP' ? selected.minXp : selected.minBlood;
                    const currentVal = ladderMode === 'XP' ? xp : blood;
                    const unlocked = ladderMode === 'XP' ? xp >= threshold : isXpMaxed && blood >= threshold;
                    const remaining = Math.max(0, threshold - currentVal);
                    const estDaysAtSimPace = Math.max(1, Math.ceil(remaining / avgDailyPaceXp));

                    return (
                      <div className="p-4 sm:p-5 rounded-xl bg-surface-2 border border-line space-y-4 h-full">
                        <div>
                          <div className="text-[11px] font-mono text-muted uppercase tracking-wider">
                            {ladderMode === 'XP' ? `Reaper Stage ${selected.level}` : `Blood Tier ${selected.level}`}
                          </div>
                          <h3 className="text-lg font-bold text-ink mt-0.5">
                            {selected.name}
                          </h3>
                          <p className="text-xs text-ink-2 mt-1.5 leading-relaxed">
                            {selected.description}
                          </p>
                        </div>

                        <div className="p-3 rounded-lg bg-surface border border-line text-xs space-y-1">
                          {unlocked ? (
                            <span className="text-ink font-semibold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-brand-ink" />
                              Tier unlocked
                            </span>
                          ) : ladderMode === 'BLOOD' && !isXpMaxed ? (
                            <span className="text-muted">
                              Reach 7,440 XP (Grim Reaper) first to enter Blood Ascendance.
                            </span>
                          ) : (
                            <>
                              <div className="text-ink-2 font-mono tabular-nums">
                                <strong className="text-ink">{formatNumber(remaining)}</strong>{' '}
                                {ladderMode === 'XP' ? 'XP' : 'Blood'} remaining
                              </div>
                              <div className="text-[11px] text-muted font-mono tabular-nums">
                                ~{estDaysAtSimPace} days at your simulator pace ({Math.round(avgDailyPaceXp * 10) / 10}/day)
                              </div>
                            </>
                          )}
                        </div>

                        {selected.feats?.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-ink-2 uppercase tracking-wider">
                              Perks &amp; Features
                            </div>
                            <ul className="space-y-1 text-xs text-ink-2">
                              {selected.feats.map((feat) => (
                                <li key={feat} className="flex items-start gap-1.5">
                                  <span className="text-brand">•</span>
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {selected.cosmetics?.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> Cosmetics
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {selected.cosmetics.map((cosmetic) => (
                                <span
                                  key={cosmetic}
                                  className="text-[11px] px-2 py-0.5 rounded bg-surface border border-line text-ink-2"
                                >
                                  {cosmetic}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ALLOCATION' && (
            <div className="space-y-5">
              {dailyBudget && (
                <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">
                      Today&apos;s Daily Allocation ({dailyBudget.currency})
                    </span>
                    <span className="font-mono text-ink-2 tabular-nums">
                      {dailyBudget.totalEarned} / {dailyBudget.totalCap} earned · {dailyBudget.remainingDailyTotal} left
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-lg bg-surface border border-line">
                      <div className="text-muted">Workouts</div>
                      <div className="font-mono font-bold text-ink mt-0.5 tabular-nums">
                        {dailyBudget.workoutEarned} / {dailyBudget.workoutCap} {dailyBudget.currency}
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">
                        8 baseline · up to 22 intense (1.5x–2.0x)
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-surface border border-line">
                      <div className="text-muted">Daily Goals</div>
                      <div className="font-mono font-bold text-ink mt-0.5 tabular-nums">
                        {dailyBudget.questEarned} / {dailyBudget.questCap} {dailyBudget.currency}
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">+1 to +2 per daily target</div>
                    </div>
                    <div className="p-3 rounded-lg bg-surface border border-line">
                      <div className="text-muted">Rest Day Check-in</div>
                      <div className="font-mono font-bold text-ink mt-0.5 tabular-nums">
                        {dailyBudget.restDayClaimedToday ? `Claimed (+${dailyBudget.restEarned})` : `+${dailyBudget.restDayXp} ${dailyBudget.currency}`}
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">Once daily on recovery days</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-2.5 text-xs">
                <div className="font-semibold text-ink flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-brand" />
                  <span>What happens after crossing Max XP (7,440 XP)?</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg bg-surface border border-line space-y-1">
                    <div className="font-semibold text-ink">1. Mortal Crucible (0–7,440 XP)</div>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      Climb 7 Reaper Ranks from Trainee to Grim Reaper. Unlock core analytics, custom splits, and arena entry.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-surface border border-line space-y-1">
                    <div className="font-semibold text-brand-ink">2. Blood Ascendance (0–7,000 Blood)</div>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      At 7,440 XP, all XP converts 1:1 into Blood Essence across 7 Blood Tiers, unlocking Crimson Heraldry &amp; the Blood Realm leaderboard.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-surface border border-line space-y-1">
                    <div className="font-semibold text-ink">3. Eternal Paragon (7,000+ Blood)</div>
                    <p className="text-[11px] text-ink-2 leading-relaxed">
                      After maxing Blood, overflow converts 1:1 into infinite Paragon Essence (1,000 per Paragon Tier) + Mythic Warrior Badges.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-surface-2 border border-line space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">Interactive Session &amp; Rank Simulator</h3>
                    <p className="text-xs text-muted">
                      Adjust sets, effort multiplier, training frequency, and daily goals to project rank pace.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="px-3.5 py-2 rounded-lg bg-surface border border-brand/40 text-right">
                      <div className="text-[10px] font-mono text-muted uppercase">Per Workout</div>
                      <div className="text-lg font-mono font-bold text-brand tabular-nums">
                        +{simulatedSessionXp} {isXpMaxed ? 'Blood' : 'XP'}
                      </div>
                    </div>
                    <div className="px-3.5 py-2 rounded-lg bg-surface border border-line text-right">
                      <div className="text-[10px] font-mono text-muted uppercase">Weekly Total</div>
                      <div className="text-lg font-mono font-bold text-ink tabular-nums">
                        +{weeklyPaceXp}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="sim-sets-range" className="font-medium text-ink-2">
                        Completed working sets (min 3 required)
                      </label>
                      <span className="font-mono font-bold text-ink tabular-nums">{simSets} sets</span>
                    </div>
                    <input
                      id="sim-sets-range"
                      type="range"
                      min="0"
                      max="15"
                      value={simSets}
                      onChange={(e) => setSimSets(Number(e.target.value))}
                      className="w-full accent-brand cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-medium text-ink-2">Effort Multiplier</div>
                    <div className="flex items-center gap-1.5">
                      {[
                        { val: 1.0, label: '1.0x Normal' },
                        { val: 1.5, label: '1.5x Hard' },
                        { val: 2.0, label: '2.0x Max' },
                      ].map((tier) => (
                        <button
                          key={tier.val}
                          type="button"
                          onClick={() => setSimEffort(tier.val)}
                          className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                            simEffort === tier.val
                              ? 'bg-brand border-brand text-white'
                              : 'bg-surface border-line text-ink-2 hover:text-ink'
                          }`}
                        >
                          {tier.val === 2.0 && <Zap className="w-3 h-3" />}
                          <span>{tier.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="sim-days-range" className="font-medium text-ink-2">
                        Workouts per week ({restDaysPerWeek} rest day{restDaysPerWeek === 1 ? '' : 's'})
                      </label>
                      <span className="font-mono font-bold text-ink tabular-nums">{simDaysPerWeek}d / wk</span>
                    </div>
                    <input
                      id="sim-days-range"
                      type="range"
                      min="1"
                      max="7"
                      value={simDaysPerWeek}
                      onChange={(e) => setSimDaysPerWeek(Number(e.target.value))}
                      className="w-full accent-brand cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-medium text-ink-2">Daily Goals Completed</div>
                    <div className="flex items-center gap-1.5">
                      {[
                        { val: 0, label: '+0' },
                        { val: 2, label: '+2 (1 Goal)' },
                        { val: 3, label: '+3 (Cap)' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setSimDailyQuestsXp(opt.val)}
                          className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            simDailyQuestsXp === opt.val
                              ? 'bg-brand border-brand text-white'
                              : 'bg-surface border-line text-ink-2 hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simHasPr}
                    onChange={(e) => setSimHasPr(e.target.checked)}
                    className="accent-brand"
                  />
                  <span>Includes a new Personal Record (+2 base XP before multiplier)</span>
                </label>

                <div className="p-3 rounded-lg bg-surface border border-line text-[11px] font-mono text-muted space-y-1">
                  <div>
                    Formula: floor((6 base + min(2, floor(sets / 3)) + PR bonus) × effort) · Capped at{' '}
                    {simEffort > 1.0 ? '22' : '8'} per workout.
                  </div>
                  {!isXpMaxed && (
                    <div className="text-ink-2">
                      At +{Math.round(avgDailyPaceXp * 10) / 10} avg XP/day: Grim Reaper (7,440 XP) in ~
                      <strong className="text-ink">{Math.ceil(Math.max(0, MAX_XP - xp) / avgDailyPaceXp)}</strong> days.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'LEDGER' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'ALL', label: 'All' },
                    { id: 'WORKOUT', label: 'Workouts' },
                    { id: 'QUEST', label: 'Goals' },
                    { id: 'REST', label: 'Rest Day' },
                    { id: 'BLOOD', label: 'Blood' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setLedgerFilter(chip.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        ledgerFilter === chip.id
                          ? 'bg-brand border-brand text-white'
                          : 'bg-surface-2 border-line text-ink-2 hover:text-ink'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-mono text-muted tabular-nums">
                  Current balance: <strong className="text-ink">{formatNumber(xp)} XP</strong>
                </span>
              </div>

              {loadingLedger ? (
                <div className="py-10 text-center text-xs text-muted">Loading XP ledger...</div>
              ) : filteredLedger.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted">
                  Complete a workout, goal, or rest-day check-in to record ledger entries in this category.
                </div>
              ) : (
                <div className="divide-y divide-line border border-line rounded-xl bg-surface overflow-hidden">
                  {filteredLedger.map((entry) => {
                    const isParagonEntry = Number(entry.paragonDelta || 0) !== 0 && Number(entry.xpDelta || 0) === 0 && Number(entry.bloodDelta || 0) === 0;
                    const isBloodEntry = !isParagonEntry && Number(entry.bloodDelta || 0) !== 0 && Number(entry.xpDelta || 0) === 0;
                    const delta = isParagonEntry ? entry.paragonDelta : isBloodEntry ? entry.bloodDelta : entry.xpDelta;
                    const unit = isParagonEntry ? 'Paragon' : isBloodEntry ? 'Blood' : 'XP';
                    const balance = isParagonEntry ? entry.paragonSnapshot : isBloodEntry ? entry.bloodSnapshot : entry.balanceSnapshot;
                    const sourceLabel = formatRankLabel(entry.metadata?.originalSourceType || entry.sourceType, 'Activity');
                    return (
                      <div key={entry._id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-ink">{sourceLabel}</div>
                          <div className="text-[11px] text-muted font-mono">
                            {entry.createdAt ? formatDate(entry.createdAt) : ''}
                            {entry.metadata?.workoutTitle ? ` · ${entry.metadata.workoutTitle}` : ''}
                            {entry.metadata?.questTitle ? ` · ${entry.metadata.questTitle}` : ''}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0 tabular-nums">
                          <div className={`font-bold ${delta >= 0 ? 'text-ink' : 'text-brand-ink'}`}>
                            {delta >= 0 ? `+${delta}` : delta} {unit}
                          </div>
                          <div className="text-[11px] text-muted">
                            Bal: {formatNumber(balance)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RankRoadmapModal;
