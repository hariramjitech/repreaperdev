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
  X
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
        <div className="h-6 bg-[#1F1F1F] rounded w-1/4 animate-pulse" />
        <div className="h-44 bg-[#1F1F1F] rounded-3xl animate-pulse" />
        <div className="h-64 bg-[#1F1F1F] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <button
            onClick={() => navigate('/competitions')}
            className="min-h-[44px] px-3 text-xs font-semibold uppercase text-[#A3A3A3] hover:text-white flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            Back to Arena
          </button>
          <div className="p-4 rounded-xl bg-red-950/30 border border-[#E10600]/40 text-sm text-red-200">
            {error || 'Tournament details are unavailable.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-32">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {error && (
          <div className="p-4 rounded-xl bg-red-950/30 border border-[#E10600]/40 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/competitions')}
            className="min-h-[44px] px-3 text-xs font-semibold uppercase text-[#A3A3A3] hover:text-white flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            Back to Arena
          </button>
          <span className="text-xs font-mono px-3 py-1 rounded bg-[#1F1F1F] border border-[#333333] text-emerald-400 font-bold">
            • {competition?.status || 'ACTIVE'} ({daysRemaining} days remaining)
          </span>
        </div>

        {/* Hero Card */}
        <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E10600]" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  Official Tournament
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-brand font-black text-white">
                {competition?.name}
              </h1>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">
                {competition?.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <button
                onClick={() => setIsSubmitOpen(true)}
                className="min-h-[48px] px-6 py-3 bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <Video className="w-4 h-4" />
                Submit Verified Lift
              </button>
              <div className="text-[11px] font-mono text-[#A3A3A3] text-center">
                Scoring: <span className="text-white font-bold">{competition?.scoringType}</span>
              </div>
            </div>
          </div>

          {/* Rules & Bounty banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#2A2A2A]">
            <div className="bg-[#0B0B0B] border border-[#333333] rounded-2xl p-4">
              <div className="text-xs font-bold font-mono uppercase text-[#E10600] mb-2 flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                Tournament Rules
              </div>
              <ul className="space-y-1.5 text-xs text-[#A3A3A3]">
                {competition?.rules?.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-white">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold font-mono uppercase text-[#E10600] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Prize Bounty
                </div>
                <div className="text-sm font-semibold text-white">
                  {competition?.prizeDescription}
                </div>
              </div>
              <div className="text-[11px] text-[#A3A3A3] mt-3 font-mono">
                Verification: Referees inspect all video proof for lockout, tempo, and calibrated weights.
              </div>
            </div>
          </div>
        </div>

        {/* Live Podium Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#333333] pb-3">
            <h2 className="text-xl font-bold font-brand text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              LIVE TOURNAMENT PODIUM
            </h2>
            <span className="text-xs font-mono text-[#A3A3A3]">
              Top Ranked Athletes
            </span>
          </div>

          {/* Top 3 Podium Visual */}
          {leaderboard.length >= 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 pt-2 sm:pt-4 pb-2">
              {/* Silver: Rank 2 */}
              <div className="bg-[#1F1F1F] border border-zinc-600 rounded-2xl p-4 sm:p-5 text-center flex flex-col items-center justify-between order-2 sm:order-1 sm:translate-y-4 shadow-lg">
                <div className="w-10 h-10 rounded-full bg-zinc-700 border-2 border-zinc-400 flex items-center justify-center font-bold text-white mb-2 shadow-sm">
                  2
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-white truncate max-w-full">{leaderboard[1]?.handle}</div>
                  <div className="text-[11px] text-[#A3A3A3] font-mono">{leaderboard[1]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-zinc-300 mt-2">
                    {formatNumber(leaderboard[1]?.score)} <span className="text-xs font-normal">pts</span>
                  </div>
                </div>
              </div>

              {/* Gold: Rank 1 */}
              <div className="bg-[#1C1A14] border-2 border-amber-500 rounded-3xl p-5 sm:p-6 text-center flex flex-col items-center justify-between order-1 sm:order-2 shadow-xl shadow-amber-950/20 sm:-translate-y-2 relative overflow-hidden">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-400 mb-2 shadow-md">
                  <Trophy className="w-6 h-6 fill-amber-400" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                    Arena Leader
                  </span>
                  <div className="text-base sm:text-lg font-bold text-white mt-1 truncate max-w-full">{leaderboard[0]?.handle}</div>
                  <div className="text-[11px] text-[#A3A3A3] font-mono">{leaderboard[0]?.reaperRank}</div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400 mt-2">
                    {formatNumber(leaderboard[0]?.score)} <span className="text-sm font-normal">pts</span>
                  </div>
                </div>
              </div>

              {/* Bronze: Rank 3 */}
              <div className="bg-[#1F1F1F] border border-amber-700/60 rounded-2xl p-4 sm:p-5 text-center flex flex-col items-center justify-between order-3 sm:order-3 sm:translate-y-6 shadow-lg">
                <div className="w-10 h-10 rounded-full bg-amber-900/40 border-2 border-amber-700 flex items-center justify-center font-bold text-amber-200 mb-2 shadow-sm">
                  3
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-white truncate max-w-full">{leaderboard[2]?.handle}</div>
                  <div className="text-[11px] text-[#A3A3A3] font-mono">{leaderboard[2]?.reaperRank}</div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-amber-500 mt-2">
                    {formatNumber(leaderboard[2]?.score)} <span className="text-xs font-normal">pts</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Table */}
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl overflow-hidden mt-6 shadow-xl">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs min-w-[450px] sm:min-w-full">
                <thead className="bg-[#0B0B0B] border-b border-[#333333] font-mono uppercase text-[10px] sm:text-[11px] text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-3 sm:px-4 w-12 sm:w-16 text-center">RANK</th>
                    <th className="py-3 px-3 sm:px-4">ATHLETE</th>
                    <th className="py-3 px-3 sm:px-4">REAPER RANK</th>
                    <th className="py-3 px-3 sm:px-4 text-right">SCORE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2A2A]">
                  {leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="py-8 px-4 text-center text-[#A3A3A3]">
                        No ranked submissions yet.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-[#252525] transition-colors">
                      <td className="py-3 px-3 sm:px-4 text-center font-mono font-bold text-white text-xs sm:text-sm">
                        #{row.rank || idx + 1}
                      </td>
                      <td className="py-3 px-3 sm:px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white truncate max-w-[150px] sm:max-w-none">{row.handle}</span>
                          {row.verified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" title="Verified by Referee" />
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 sm:px-4 font-mono text-[#A3A3A3] text-xs">
                        {row.reaperRank}
                      </td>
                      <td className="py-3 px-3 sm:px-4 text-right font-mono font-bold text-white text-xs sm:text-sm tabular-nums">
                        {formatNumber(row.score)} pts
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

      {/* Submit Lift Modal */}
      {isSubmitOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl w-full max-w-lg p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#333333] pb-4">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Submit Verified Lift Entry</h3>
              </div>
              <button
                onClick={() => setIsSubmitOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLift} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                  Video Proof URL * (YouTube, Google Drive, or Cloud MP4)
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://youtu.be/... or drive link"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-xl px-4 text-xs text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                    Barbell Weight (kg) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="500"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-xl px-4 text-sm font-mono text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                    Repetitions *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-xl px-4 text-sm font-mono text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#0B0B0B] border border-[#333333] rounded-xl text-[11px] text-[#A3A3A3]">
                <div className="text-white font-semibold mb-1">Anti-Cheat Enforcement:</div>
                Submissions exceeding 500kg or 100 reps trigger automatic rejection. Submissions will appear on the live board once referee video review concludes.
              </div>

              {submitSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold text-center">
                  {submitSuccess}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitOpen(false)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-xl text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C00500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/40"
                >
                  {submitting ? 'Submitting...' : 'Transmit Lift'}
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
