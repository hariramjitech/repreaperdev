import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { competitionService, leaderboardService, workoutService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { formatNumber } from '../../../utils/formatters';
import { formatRankLabel } from '../../../constants/progression';
import {
  Trophy,
  Shield,
  Video,
  ArrowLeft,
  CheckCircle2,
  Award,
  X,
  Loader2,
  UserPlus,
} from 'lucide-react';

export const CompetitionDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [competition, setCompetition] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Join Competition State
  const [joinPasscode, setJoinPasscode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState(null);

  // Submit Lift Modal
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [completedWorkouts, setCompletedWorkouts] = useState([]);
  const [loadingWorkouts, setLoadingWorkouts] = useState(false);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [proofNotes, setProofNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  useEffect(() => {
    async function fetchCompAndBoard() {
      try {
        setLoading(true);
        setError(null);
        const [compRes, boardRes] = await Promise.allSettled([
          competitionService.getById(id),
          leaderboardService.getCompetition(id),
        ]);

        const cData = compRes.value?.data?.competition || compRes.value?.competition || compRes.value?.data;
        if (compRes.status === 'fulfilled' && cData) {
          setCompetition(cData);
          if (cData.endDate || cData.endAt) {
            const targetDate = new Date(cData.endDate || cData.endAt).getTime();
            setDaysRemaining(Math.max(0, Math.ceil((targetDate - Date.now()) / (1000 * 60 * 60 * 24))));
          }
        } else {
          setCompetition(null);
          setError(
            compRes.status === 'rejected'
              ? compRes.reason?.message || 'Could not load tournament details.'
              : 'Tournament details were not found.'
          );
        }

        const bData = Array.isArray(boardRes.value?.data?.rankings)
          ? boardRes.value.data.rankings
          : Array.isArray(boardRes.value?.rankings)
            ? boardRes.value.rankings
            : Array.isArray(boardRes.value?.data)
              ? boardRes.value.data
              : [];
        setLeaderboard(bData.map((item, idx) => ({
          id: item.userId || `rank-${item.rankPosition || idx + 1}`,
          rank: item.rankPosition || idx + 1,
          handle: item.displayName || 'Athlete',
          reaperRank: formatRankLabel(item.rankInfo?.name || item.reaperRank, 'Trainee'),
          score: item.score || 0,
          verified: Boolean(item.approvedSubmissionsCount && item.approvedSubmissionsCount > 0),
        })));
      } catch (err) {
        setError(err?.message || 'Could not load tournament details.');
      } finally {
        setLoading(false);
      }
    }
    fetchCompAndBoard();
  }, [id, reloadKey]);

  const handleOpenSubmitModal = async () => {
    setSubmitError(null);
    setSubmitSuccess(null);
    setIsSubmitOpen(true);
    setLoadingWorkouts(true);
    try {
      const res = await workoutService.getHistory({ status: 'COMPLETED', limit: 20 });
      const workouts = res?.data?.workouts || res?.workouts || [];
      setCompletedWorkouts(workouts);
      if (workouts.length > 0 && !selectedWorkoutId) {
        setSelectedWorkoutId(workouts[0]._id);
      }
    } catch (err) {
      setSubmitError(err?.message || 'Could not load your completed workouts.');
    } finally {
      setLoadingWorkouts(false);
    }
  };

  const handleJoinCompetition = async () => {
    setJoining(true);
    setJoinError(null);
    try {
      await competitionService.join(id, competition?.isPrivate ? joinPasscode : undefined);
      setJoinPasscode('');
      queryClient.invalidateQueries({ queryKey: queryKeys.competitions.all });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setJoinError(err?.message || 'Unable to join this competition.');
    } finally {
      setJoining(false);
    }
  };

  const handleSubmitLift = async (e) => {
    e.preventDefault();
    if (submitting || submitSuccess) return;
    if (!selectedWorkoutId) {
      setSubmitError('Select a completed workout session to submit.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);
      await competitionService.submit(id, {
        workoutSessionId: selectedWorkoutId,
        ...(videoUrl.trim() ? { proofVideoUrl: videoUrl.trim() } : {}),
        ...(proofNotes.trim() ? { proofNotes: proofNotes.trim() } : {}),
      });
      setSubmitSuccess('Lift submitted for referee review.');
      queryClient.invalidateQueries({ queryKey: queryKeys.competitions.all });
      setReloadKey((k) => k + 1);
      setTimeout(() => {
        setSubmitSuccess(null);
        setIsSubmitOpen(false);
        setVideoUrl('');
        setProofNotes('');
      }, 1500);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to submit this lift.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app text-ink py-12 px-4 max-w-5xl mx-auto space-y-6">
        <div className="h-6 bg-surface-2 rounded-[8px] w-1/4 animate-pulse" />
        <div className="h-44 bg-surface border border-line rounded-[12px] animate-pulse" />
        <div className="h-64 bg-surface border border-line rounded-[12px] animate-pulse" />
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen bg-app text-ink py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <button
            type="button"
            onClick={() => navigate('/competitions')}
            className="min-h-[44px] px-3 text-xs font-semibold text-muted hover:text-ink flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to competitions</span>
          </button>
          <div className="p-4 rounded-[12px] rr-alert-danger text-xs sm:text-sm">
            {error || 'Competition details are unavailable.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 md:pb-12">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {error && (
          <div className="p-4 rounded-[10px] rr-alert-danger text-xs sm:text-sm">
            {error}
          </div>
        )}

        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <button
            type="button"
            onClick={() => navigate('/competitions')}
            className="min-h-[40px] px-2 text-xs font-semibold text-muted hover:text-ink flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to competitions</span>
          </button>
          <span className="text-xs font-mono px-3 py-1 rounded-[7px] bg-surface border border-line text-ink-2 font-semibold">
            {competition?.status || 'ACTIVE'} · {daysRemaining}d left
          </span>
        </div>

        {/* Hero Card */}
        <div className="bg-surface border border-line rounded-[12px] p-5 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-brand" />
                <span className="text-xs font-semibold text-brand-ink">
                  Official competition
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight">
                {competition?.title || competition?.name}
              </h1>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                {competition?.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              {competition?.userRegistration?.status === 'REGISTERED' ? (
                <button
                  type="button"
                  onClick={handleOpenSubmitModal}
                  className="min-h-[46px] px-5 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-[10px] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Submit lift</span>
                </button>
              ) : (
                <div className="space-y-2">
                  {competition?.isPrivate && (
                    <input
                      type="password"
                      placeholder="Private event passcode..."
                      value={joinPasscode}
                      onChange={(e) => setJoinPasscode(e.target.value)}
                      className="w-full min-h-[38px] bg-input border border-line-strong rounded-[8px] px-3 text-xs text-ink"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleJoinCompetition}
                    disabled={joining || competition?.status === 'COMPLETED' || competition?.status === 'ARCHIVED'}
                    className="w-full min-h-[46px] px-5 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    <span>{joining ? 'Joining...' : 'Join competition'}</span>
                  </button>
                  {joinError && (
                    <p className="text-xs text-brand-ink">{joinError}</p>
                  )}
                </div>
              )}
              <div className="text-xs font-mono text-muted text-center">
                Scoring:{' '}
                <span className="text-ink font-semibold">
                  {(competition?.scoringMode || competition?.scoringType || 'VOLUME_LOAD').replaceAll('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* Rules & Prize banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-line">
            <div className="bg-surface-2 border border-line rounded-[10px] p-4">
              <div className="text-xs font-semibold text-brand-ink mb-2 flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>Rules</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ink-2 leading-relaxed">
                {competition?.rules?.length ? (
                  competition.rules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-brand">•</span>
                      <span>{rule}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-muted">Standard verified workout rules apply.</li>
                )}
              </ul>
            </div>

            <div className="bg-surface-2 border border-line rounded-[10px] p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-brand-ink mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Prizes &amp; recognition</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-ink">
                  {competition?.prizeDescription || 'Official leaderboard ranking & verified badge'}
                </div>
              </div>
              <div className="text-xs text-muted mt-3">
                Referees review submitted videos for lockout, tempo, and loaded weight.
              </div>
            </div>
          </div>
        </div>

        {/* Standings Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2">
              <Trophy className="w-5 h-5 text-brand" />
              <span>Standings</span>
            </h2>
            <span className="text-xs font-mono text-muted">
              Top ranked athletes
            </span>
          </div>

          {/* Top 3 Podium Visual */}
          {leaderboard.length >= 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
              {/* Silver: Rank 2 */}
              <div className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 text-center flex flex-col items-center justify-between order-2 sm:order-1">
                <div className="w-10 h-10 rounded-[9px] bg-surface-2 border border-line-strong flex items-center justify-center font-mono font-bold text-ink-2 text-sm mb-2">
                  #2
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-ink truncate max-w-full">{leaderboard[1]?.handle}</div>
                  <div className="text-xs text-muted font-mono">{leaderboard[1]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-ink mt-2 tabular-nums">
                    {formatNumber(leaderboard[1]?.score)} <span className="text-xs font-normal text-muted">pts</span>
                  </div>
                </div>
              </div>

              {/* Gold: Rank 1 */}
              <div className="bg-surface border border-brand/50 rounded-[12px] p-5 sm:p-6 text-center flex flex-col items-center justify-between order-1 sm:order-2">
                <div className="w-11 h-11 rounded-[9px] bg-brand flex items-center justify-center text-white mb-2">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-brand-ink">
                    #1 Leader
                  </span>
                  <div className="text-base sm:text-lg font-bold text-ink mt-1 truncate max-w-full">{leaderboard[0]?.handle}</div>
                  <div className="text-xs text-muted font-mono">{leaderboard[0]?.reaperRank}</div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-ink mt-2 tabular-nums">
                    {formatNumber(leaderboard[0]?.score)} <span className="text-sm font-normal text-brand-ink">pts</span>
                  </div>
                </div>
              </div>

              {/* Bronze: Rank 3 */}
              <div className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 text-center flex flex-col items-center justify-between order-3 sm:order-3">
                <div className="w-10 h-10 rounded-[9px] bg-surface-2 border border-line-strong flex items-center justify-center font-mono font-bold text-ink-2 text-sm mb-2">
                  #3
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-ink truncate max-w-full">{leaderboard[2]?.handle}</div>
                  <div className="text-xs text-muted font-mono">{leaderboard[2]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-ink mt-2 tabular-nums">
                    {formatNumber(leaderboard[2]?.score)} <span className="text-xs font-normal text-muted">pts</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Table */}
          <div className="bg-surface border border-line rounded-[12px] overflow-hidden mt-6">
            <div className="overflow-x-auto w-full scroll-touch">
              <table className="w-full text-left text-xs min-w-0">
                <thead className="bg-surface-2 border-b border-line text-xs font-semibold text-muted">
                  <tr>
                    <th className="py-3.5 px-2 sm:px-4 w-12 sm:w-16 text-center">Rank</th>
                    <th className="py-3.5 px-2 sm:px-4">Athlete</th>
                    <th className="hidden sm:table-cell py-3.5 px-4">Rank tier</th>
                    <th className="py-3.5 px-2 sm:px-4 text-right">Score</th>
                    <th className="py-3.5 px-2 sm:px-4 text-center w-20 sm:w-28">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted text-sm">
                        No entries submitted yet.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-surface-2/60 transition-colors">
                        <td className="py-3.5 px-2 sm:px-4 text-center font-mono font-bold text-xs sm:text-sm tabular-nums">
                          <span className={idx < 3 ? 'text-brand-ink' : 'text-muted'}>
                            #{item.rank || idx + 1}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 sm:px-4">
                          <div className="font-semibold text-ink truncate max-w-[130px] sm:max-w-none text-sm">
                            {item.handle}
                          </div>
                          <div className="sm:hidden text-xs font-mono text-muted truncate">
                            {item.reaperRank}
                          </div>
                        </td>
                        <td className="hidden sm:table-cell py-3.5 px-4 font-mono text-ink-2">
                          {item.reaperRank}
                        </td>
                        <td className="py-3.5 px-2 sm:px-4 text-right font-mono font-bold text-ink tabular-nums text-xs sm:text-sm">
                          {formatNumber(item.score)}
                        </td>
                        <td className="py-3.5 px-2 sm:px-4 text-center">
                          {item.verified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-[6px] bg-surface-2 border border-line text-ink-2">
                              <CheckCircle2 className="w-3 h-3 text-ink" />
                              <span className="hidden xs:inline">Verified</span>
                            </span>
                          ) : (
                            <span className="text-xs font-mono text-muted">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Video Proof Lift Submission Modal */}
      {isSubmitOpen && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink">Submit lift</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLift} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Completed workout session *
                </label>
                {loadingWorkouts ? (
                  <div className="text-xs text-muted py-2">Loading your completed workouts...</div>
                ) : completedWorkouts.length === 0 ? (
                  <div className="p-3 rounded-[10px] rr-alert-warn text-xs">
                    Log and complete a workout session first before submitting an entry.
                  </div>
                ) : (
                  <select
                    required
                    value={selectedWorkoutId}
                    onChange={(e) => setSelectedWorkoutId(e.target.value)}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  >
                    {completedWorkouts.map((wk) => (
                      <option key={wk._id} value={wk._id}>
                        {wk.title || 'Workout'} · {Math.round(wk.totalVolumeKg || 0)} kg · {wk.totalSetsCount || 0} sets
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Proof video URL (optional, YouTube / Vimeo / Cloudinary)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Notes for referee (optional)
                </label>
                <textarea
                  rows="2"
                  maxLength={500}
                  placeholder="Belt/sleeves used, timestamp of top set..."
                  value={proofNotes}
                  onChange={(e) => setProofNotes(e.target.value)}
                  className="w-full bg-input border border-line-strong rounded-[10px] p-3 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              {submitError && (
                <div className="p-3 rr-alert-danger rounded-[10px] text-xs font-semibold" role="alert">
                  {submitError}
                </div>
              )}

              {submitSuccess && (
                <div className="p-3 rr-alert-success rounded-[10px] text-xs font-semibold text-center">
                  {submitSuccess}
                </div>
              )}

              <div className="flex gap-3 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsSubmitOpen(false)}
                  className="flex-1 min-h-[44px] bg-surface-2 hover:bg-surface-3 border border-line rounded-[10px] text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || completedWorkouts.length === 0 || !selectedWorkoutId}
                  className="flex-1 min-h-[44px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Submit lift</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitionDetailsPage;
