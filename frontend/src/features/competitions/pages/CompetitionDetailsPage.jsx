import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { competitionService, leaderboardService } from '../../../services/api';
import { formatNumber } from '../../../utils/formatters';
import {
  Trophy,
  Shield,
  Video,
  ArrowLeft,
  CheckCircle2,
  Award,
  X,
  Loader2,
} from 'lucide-react';

export const CompetitionDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [competition, setCompetition] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [daysRemaining, setDaysRemaining] = useState(0);

  // Submit Lift Modal
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [reps, setReps] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  useEffect(() => {
    async function fetchCompAndBoard() {
      try {
        setLoading(true);
        setError(null);
        setCompetition(null);
        setLeaderboard([]);
        setDaysRemaining(0);
        const [compRes, boardRes] = await Promise.allSettled([
          competitionService.getById(id),
          leaderboardService.getCompetition(id)
        ]);

        const cData = compRes.value?.data?.competition || compRes.value?.competition || compRes.value?.data;
        if (compRes.status === 'fulfilled' && cData) {
          setCompetition(cData);
          if (cData.endDate || cData.endAt) {
            const targetDate = new Date(cData.endDate || cData.endAt).getTime();
            setDaysRemaining(Math.max(0, Math.ceil((targetDate - Date.now()) / (1000 * 60 * 60 * 24))));
          }
        } else {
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
          reaperRank: item.reaperRank || item.rankInfo?.name || 'Trainee',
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
  }, [id]);

  const handleSubmitLift = async (e) => {
    e.preventDefault();
    if (!videoUrl.trim() || !weightKg || !reps) return;

    try {
      setSubmitting(true);
      await competitionService.submit(id, {
        videoUrl,
        weightKg: Number(weightKg),
        reps: Number(reps)
      });
      setSubmitSuccess('Lift submitted for referee review.');
      setTimeout(() => {
        setSubmitSuccess(null);
        setIsSubmitOpen(false);
        setVideoUrl('');
      }, 1500);
    } catch (err) {
      setError(err?.message || 'Unable to submit this lift.');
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
          <span className="text-xs font-mono px-3 py-1 rounded-[7px] bg-surface border border-line text-[var(--success-ink)] font-semibold">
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
              <h1 className="text-2xl sm:text-3xl font-brand font-bold text-ink tracking-tight">
                {competition?.name}
              </h1>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                {competition?.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsSubmitOpen(true)}
                className="min-h-[46px] px-5 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-[10px] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Submit lift</span>
              </button>
              <div className="text-xs font-mono text-muted text-center">
                Scoring: <span className="text-ink font-semibold">{competition?.scoringType}</span>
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
                {competition?.rules?.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-brand">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-surface-2 border border-line rounded-[10px] p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-brand-ink mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Prize</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-ink">
                  {competition?.prizeDescription}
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
            <h2 className="text-lg sm:text-xl font-bold font-brand text-ink flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--warn-ink)]" />
              <span>Standings</span>
            </h2>
            <span className="text-xs font-mono text-muted">
              Top ranked athletes
            </span>
          </div>

          {/* Top 3 Podium Visual */}
          {leaderboard.length >= 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 pt-2 pb-2">
              {/* Silver: Rank 2 */}
              <div className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 text-center flex flex-col items-center justify-between order-2 sm:order-1 sm:translate-y-2">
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
              <div className="bg-surface border-2 border-amber-500/70 rounded-[12px] p-5 sm:p-6 text-center flex flex-col items-center justify-between order-1 sm:order-2">
                <div className="w-11 h-11 rounded-[9px] bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-[var(--warn-ink)] mb-2">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[var(--warn-ink)]">
                    #1 Leader
                  </span>
                  <div className="text-base sm:text-lg font-bold text-ink mt-1 truncate max-w-full">{leaderboard[0]?.handle}</div>
                  <div className="text-xs text-muted font-mono">{leaderboard[0]?.reaperRank}</div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-[var(--warn-ink)] mt-2 tabular-nums">
                    {formatNumber(leaderboard[0]?.score)} <span className="text-sm font-normal text-muted">pts</span>
                  </div>
                </div>
              </div>

              {/* Bronze: Rank 3 */}
              <div className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 text-center flex flex-col items-center justify-between order-3 sm:order-3 sm:translate-y-3">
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
                            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-[6px] rr-alert-success">
                              <CheckCircle2 className="w-3 h-3" />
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
                <h3 className="text-base font-bold text-ink font-brand">Submit lift</h3>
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
                  Proof video URL (YouTube, Vimeo, Cloudinary) *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">
                    Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="140"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">
                    Reps *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="5"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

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
                  disabled={submitting}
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
