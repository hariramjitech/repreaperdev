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
  Sparkles,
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

        const bData = boardRes.value?.data?.rankings || boardRes.value?.rankings || boardRes.value?.data;
        if (boardRes.status === 'fulfilled' && Array.isArray(bData)) {
          setLeaderboard(bData.map((item, idx) => ({
            id: item.userId || `rank-${item.rankPosition || idx + 1}`,
            rank: item.rankPosition || idx + 1,
            handle: item.displayName || 'Athlete',
            reaperRank: item.reaperRank || item.rankInfo?.name || 'Trainee',
            score: item.score || 0,
            verified: item.approvedSubmissionsCount > 0,
          })));
        } else {
          setLeaderboard([]);
          if (boardRes.status === 'rejected') {
            setError(boardRes.reason?.message || 'Could not load tournament rankings.');
          } else {
            setError('Tournament rankings were not returned in the expected format.');
          }
        }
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
      setSubmitSuccess('Lift submitted to referee verification queue!');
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
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-5xl mx-auto space-y-6">
        <div className="h-6 bg-[#141414] rounded-lg w-1/4 animate-pulse" />
        <div className="h-44 bg-[#141414] border border-white/5 rounded-3xl animate-pulse" />
        <div className="h-64 bg-[#141414] border border-white/5 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <button
            onClick={() => navigate('/competitions')}
            className="min-h-[44px] px-3 text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            <span>Back to Arena</span>
          </button>
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-500/40 text-xs sm:text-sm text-red-200">
            {error || 'Tournament details are unavailable.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-xs sm:text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <button
            onClick={() => navigate('/competitions')}
            className="min-h-[40px] px-2 text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            <span>Back to Arena</span>
          </button>
          <span className="text-xs font-mono px-3 py-1 rounded-lg bg-[#141414] border border-white/10 text-emerald-400 font-bold">
            • {competition?.status || 'ACTIVE'} ({daysRemaining} days left)
          </span>
        </div>

        {/* Hero Card */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E10600]" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  Official Tournament
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
                {competition?.name}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                {competition?.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <button
                onClick={() => setIsSubmitOpen(true)}
                className="min-h-[48px] px-6 py-3 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 border border-red-500/30"
              >
                <Video className="w-4 h-4" />
                <span>Submit Verified Lift</span>
              </button>
              <div className="text-[11px] font-mono text-neutral-400 text-center">
                Scoring: <span className="text-white font-bold">{competition?.scoringType}</span>
              </div>
            </div>
          </div>

          {/* Rules & Bounty banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/[0.06]">
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4">
              <div className="text-xs font-bold font-mono uppercase text-[#E10600] mb-2 flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>Tournament Rules</span>
              </div>
              <ul className="space-y-1.5 text-xs text-neutral-400 leading-relaxed">
                {competition?.rules?.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-red-400">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold font-mono uppercase text-[#E10600] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Prize Bounty</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-white">
                  {competition?.prizeDescription}
                </div>
              </div>
              <div className="text-[11px] text-neutral-400 mt-3 font-mono">
                Verification: Referees inspect all video proof for lockout, tempo, and calibrated weights.
              </div>
            </div>
          </div>
        </div>

        {/* Live Podium Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="text-lg sm:text-xl font-bold font-brand text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              LIVE TOURNAMENT PODIUM
            </h2>
            <span className="text-xs font-mono text-neutral-400">
              Top Ranked Athletes
            </span>
          </div>

          {/* Top 3 Podium Visual */}
          {leaderboard.length >= 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 pt-2 sm:pt-4 pb-2">
              {/* Silver: Rank 2 */}
              <div className="bg-[#141414] border border-white/10 rounded-2xl p-4 sm:p-5 text-center flex flex-col items-center justify-between order-2 sm:order-1 sm:translate-y-4 shadow-xl">
                <div className="w-10 h-10 rounded-full bg-zinc-800 border-2 border-zinc-400 flex items-center justify-center font-bold text-white mb-2 shadow-sm">
                  2
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-white truncate max-w-full">{leaderboard[1]?.handle}</div>
                  <div className="text-[11px] text-neutral-400 font-mono">{leaderboard[1]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-zinc-300 mt-2">
                    {formatNumber(leaderboard[1]?.score)} <span className="text-xs font-normal">pts</span>
                  </div>
                </div>
              </div>

              {/* Gold: Rank 1 */}
              <div className="bg-[#18150D] border-2 border-amber-500 rounded-3xl p-5 sm:p-6 text-center flex flex-col items-center justify-between order-1 sm:order-2 shadow-2xl shadow-amber-950/30 sm:-translate-y-2 relative overflow-hidden">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-400 mb-2 shadow-md">
                  <Trophy className="w-6 h-6 fill-amber-400" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                    Arena Leader
                  </span>
                  <div className="text-base sm:text-lg font-bold text-white mt-1 truncate max-w-full">{leaderboard[0]?.handle}</div>
                  <div className="text-[11px] text-neutral-400 font-mono">{leaderboard[0]?.reaperRank}</div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400 mt-2">
                    {formatNumber(leaderboard[0]?.score)} <span className="text-sm font-normal">pts</span>
                  </div>
                </div>
              </div>

              {/* Bronze: Rank 3 */}
              <div className="bg-[#141414] border border-amber-900/40 rounded-2xl p-4 sm:p-5 text-center flex flex-col items-center justify-between order-3 sm:order-3 sm:translate-y-6 shadow-xl">
                <div className="w-10 h-10 rounded-full bg-amber-950/40 border-2 border-amber-700 flex items-center justify-center font-bold text-amber-200 mb-2 shadow-sm">
                  3
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-white truncate max-w-full">{leaderboard[2]?.handle}</div>
                  <div className="text-[11px] text-neutral-400 font-mono">{leaderboard[2]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-amber-400 mt-2">
                    {formatNumber(leaderboard[2]?.score)} <span className="text-xs font-normal">pts</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Table */}
          <div className="bg-[#141414] border border-white/[0.08] rounded-2xl sm:rounded-3xl overflow-hidden mt-6 shadow-2xl">
            <div className="overflow-x-auto w-full scroll-touch">
              <table className="w-full text-left text-xs min-w-0">
                <thead className="bg-[#0B0B0B] border-b border-white/[0.08] font-mono uppercase text-[10px] sm:text-[11px] text-neutral-400">
                  <tr>
                    <th className="py-3 px-2 sm:px-4 w-10 sm:w-16 text-center">RANK</th>
                    <th className="py-3 px-2 sm:px-4">ATHLETE</th>
                    <th className="hidden sm:table-cell py-3 px-4">REAPER RANK</th>
                    <th className="py-3 px-2 sm:px-4 text-right">SCORE</th>
                    <th className="py-3 px-2 sm:px-4 text-center w-16 sm:w-24">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-neutral-400 font-mono">
                        No combatants have submitted scores yet.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-[#1A1A1A] transition-colors">
                        <td className="py-3 px-2 sm:px-4 text-center font-mono font-bold text-white text-xs sm:text-sm">
                          <span className={idx < 3 ? 'text-amber-400 font-black' : 'text-neutral-400'}>
                            #{item.rank || idx + 1}
                          </span>
                        </td>
                        <td className="py-3 px-2 sm:px-4">
                          <div className="font-semibold text-white truncate max-w-[130px] sm:max-w-none">
                            {item.handle}
                          </div>
                          <div className="sm:hidden text-[10px] font-mono text-neutral-400 truncate">
                            {item.reaperRank}
                          </div>
                        </td>
                        <td className="hidden sm:table-cell py-3 px-4 font-mono text-neutral-300">
                          {item.reaperRank}
                        </td>
                        <td className="py-3 px-2 sm:px-4 text-right font-mono font-bold text-white tabular-nums text-xs sm:text-sm">
                          {formatNumber(item.score)}
                        </td>
                        <td className="py-3 px-2 sm:px-4 text-center">
                          {item.verified ? (
                            <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/40 px-1.5 sm:px-2 py-0.5 rounded-full border border-emerald-500/40">
                              <CheckCircle2 className="w-3 h-3" />
                              <span className="hidden xs:inline">VERIFIED</span>
                            </span>
                          ) : (
                            <span className="text-[9px] sm:text-[10px] font-mono text-neutral-500">
                              PENDING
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
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Submit Verified Lift</h3>
              </div>
              <button
                onClick={() => setIsSubmitOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLift} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Proof Video URL (YouTube, Vimeo, Cloudinary) *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                    Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="140"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                    Reps Logged *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="5"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              {submitSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold text-center">
                  {submitSuccess}
                </div>
              )}

              <div className="flex gap-3 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsSubmitOpen(false)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Transmitting...</span>
                    </>
                  ) : (
                    <span>Submit to Referee</span>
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
