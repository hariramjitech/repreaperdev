import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { competitionService } from '../../../services/api';
import CreateCompetitionModal from '../components/CreateCompetitionModal';
import LeaderboardPage from '../../leaderboard/pages/LeaderboardPage';
import { PageHeader, Tabs, Button, Card, EmptyState } from '../../../components/ui';
import {
  Trophy,
  Shield,
  Award,
  ArrowRight,
  AlertCircle,
  Lock,
  X,
  Plus,
} from 'lucide-react';

export const CompetitionsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { role, profile } = useAuthContext();
  const sectionTab = searchParams.get('tab') === 'leaderboards' ? 'LEADERBOARDS' : 'EVENTS';
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [nowMs] = useState(() => Date.now());

  const [createModalOpen, setCreateModalOpen] = useState(false);

  const [selectedComp, setSelectedComp] = useState(null);
  const [passcode, setPasscode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinSuccess, setJoinSuccess] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const joinTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (joinTimeoutRef.current) {
      clearTimeout(joinTimeoutRef.current);
    }
  }, []);

  const isCoachOrOrganizer =
    role === 'COACH' ||
    profile?.isCoach ||
    role === 'ORGANIZER' ||
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN';

  const competitionsQuery = useQuery({
    queryKey: queryKeys.competitions.list(),
    queryFn: async () => {
      const res = await competitionService.list();
      const compList = res?.data?.competitions || res?.competitions || res?.data;
      if (!Array.isArray(compList)) {
        throw new Error('Tournament data was not returned in the expected format.');
      }
      return compList;
    },
    staleTime: 60 * 1000,
  });

  const competitions = competitionsQuery.data ?? [];
  const loading = competitionsQuery.isLoading;
  const error = competitionsQuery.error?.message || null;

  const setSectionTab = (next) => {
    if (next === 'LEADERBOARDS') {
      setSearchParams({ tab: 'leaderboards' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const filteredCompetitions = competitions.filter((comp) => {
    if (activeTab === 'ALL') return true;
    return comp.status === activeTab;
  });

  const handleJoinCompetition = async (e) => {
    e.preventDefault();
    if (!selectedComp || joining || joinSuccess) return;

    try {
      setJoining(true);
      setJoinError(null);
      await competitionService.join(selectedComp._id, passcode);
      setJoinSuccess('Joined competition.');
      joinTimeoutRef.current = setTimeout(() => {
        setJoinSuccess(null);
        setSelectedComp(null);
        setPasscode('');
        navigate(`/competitions/${selectedComp._id}`);
      }, 1000);
    } catch (err) {
      setJoinError(err?.message || 'Unable to join this competition.');
    } finally {
      setJoining(false);
    }
  };

  const tabItems = [
    { value: 'ACTIVE', label: 'Live' },
    { value: 'ALL', label: 'All events' },
    { value: 'UPCOMING', label: 'Upcoming' },
    { value: 'COMPLETED', label: 'Completed' },
  ];

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-6">
        <PageHeader
          icon={Trophy}
          title="Competitions & Ranks"
          description="Join strength challenges, submit verified lifts, and climb global or Blood standings."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Tabs
                variant="segmented"
                items={[
                  { value: 'EVENTS', label: 'Events', icon: Trophy },
                  { value: 'LEADERBOARDS', label: 'Leaderboards', icon: Award },
                ]}
                value={sectionTab}
                onChange={setSectionTab}
              />
              {sectionTab === 'EVENTS' && isCoachOrOrganizer && (
                <Button onClick={() => setCreateModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Create competition</span>
                </Button>
              )}
            </div>
          }
        />

        <AnimatePresence mode="wait">
          {sectionTab === 'LEADERBOARDS' ? (
            <motion.div
              key="leaderboards"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <LeaderboardPage embedded />
            </motion.div>
          ) : (
            <motion.div
              key="events"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="space-y-6"
            >
              <Tabs items={tabItems} value={activeTab} onChange={setActiveTab} />

        {error && (
          <div className="p-4 rounded-[10px] rr-alert-danger flex items-center gap-2 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="space-y-4 animate-pulse">
                <div className="h-6 bg-surface-2 rounded w-2/3" />
                <div className="h-4 bg-surface-2 rounded w-full" />
                <div className="h-10 bg-surface-2 rounded-[8px] mt-4" />
              </Card>
            ))}
          </div>
        ) : filteredCompetitions.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No competitions in this category"
            description="Switch to Live to see active competitions accepting entries."
            className="max-w-md mx-auto"
            action={
              <Button onClick={() => setActiveTab('ACTIVE')}>Show live events</Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredCompetitions.map((comp) => {
              const isActive = comp.status === 'ACTIVE';
              const endRaw = comp.endAt || comp.endDate;
              const endMs = endRaw ? new Date(endRaw).getTime() : NaN;
              const daysLeft = Number.isFinite(endMs)
                ? Math.max(0, Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24)))
                : 0;
              const compTitle = comp.title || comp.name || 'Competition';
              const compScoring = (comp.scoringMode || comp.scoringType || 'VOLUME_LOAD').replaceAll('_', ' ');
              const participantTotal = comp.participantsCount ?? comp.participantCount ?? 0;

              return (
                    <Card
                      key={comp._id}
                      interactive
                      accent={isActive}
                      className="flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3.5">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-[5px] font-semibold border ${
                              isActive
                                ? 'bg-brand/10 border-brand/30 text-brand-ink'
                                : comp.status === 'UPCOMING'
                                ? 'bg-surface-2 border-line-strong text-ink-2'
                                : 'bg-surface-2 border-line text-muted'
                            }`}
                          >
                            {isActive ? `Live · ${daysLeft}d left` : comp.status}
                          </span>

                          {comp.isPrivate && (
                            <span className="flex items-center gap-1 text-xs font-medium text-ink-2 bg-surface-2 border border-line px-2 py-0.5 rounded-[5px]">
                              <Lock className="w-3 h-3 text-muted" />
                              <span>Private</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-ink group-hover:text-brand-ink transition-colors leading-snug mb-2">
                          {compTitle}
                        </h3>

                        <p className="text-xs sm:text-sm text-muted line-clamp-2 mb-4 leading-relaxed">
                          {comp.description}
                        </p>

                        <div className="space-y-2 bg-surface-2 border border-line rounded-[9px] p-3.5 mb-5 text-xs tabular-nums">
                          <div className="flex justify-between items-center">
                            <span className="text-muted">Scoring</span>
                            <span className="text-ink font-mono font-semibold">{compScoring}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-muted">Participants</span>
                            <span className="text-ink font-mono font-semibold">{participantTotal} athletes</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-muted">Rules / Info</span>
                            <span className="font-semibold text-brand-ink truncate max-w-[170px] text-right">
                              {comp.prizeDescription || (comp.rules?.length ? `${comp.rules.length} verified rules` : 'XP & standings')}
                            </span>
                          </div>
                        </div>
                      </div>

                  <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 pt-2">
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/competitions/${comp._id}`)}
                      className="w-full xs:flex-1 text-xs"
                    >
                      Standings &amp; rules
                    </Button>
                    {isActive && (
                      <Button
                        onClick={() => {
                          setJoinError(null);
                          setJoinSuccess(null);
                          setPasscode('');
                          setSelectedComp(comp);
                        }}
                        className="w-full xs:flex-1 text-xs"
                      >
                        <span>Join event</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Join Passcode Modal */}
      {selectedComp && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <form
            onSubmit={handleJoinCompetition}
            className="rr-modal w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto scroll-touch"
          >
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink">Join competition</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComp(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-lg font-bold text-ink">{selectedComp.title || selectedComp.name}</h4>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">{selectedComp.description}</p>

              {selectedComp.isPrivate && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-semibold text-ink-2 block">
                    Passcode *
                  </label>
                  <input
                    type="password"
                    placeholder="Enter private gym passcode..."
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[8px] px-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                  />
                </div>
              )}

              {joinError && (
                <div className="p-3 rr-alert-danger rounded-[8px] text-xs font-semibold text-center" role="alert">
                  {joinError}
                </div>
              )}

              {joinSuccess && (
                <div className="p-3 rr-alert-success rounded-[8px] text-xs font-semibold text-center">
                  {joinSuccess}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-3 border-t border-line">
              <Button type="button" variant="secondary" onClick={() => setSelectedComp(null)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" loading={joining} className="flex-1">
                Join competition
              </Button>
            </div>
          </form>
        </div>
      )}

      <CreateCompetitionModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultGym={profile?.gymAffiliation || ''}
        onSuccess={(newArena) => {
          if (newArena) {
            queryClient.setQueryData(queryKeys.competitions.list(), (prev) =>
              Array.isArray(prev) ? [newArena, ...prev] : [newArena]
            );
            navigate(`/competitions/${newArena._id}`);
          }
        }}
      />
    </div>
  );
};

export default CompetitionsPage;
