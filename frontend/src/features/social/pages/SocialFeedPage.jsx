import React, { useState, useEffect } from 'react';
import { socialService } from '../../../services/api';
import { formatKg, formatDate } from '../../../utils/formatters';
import {
  Flame,
  ShieldAlert,
  Sparkles,
  AlertCircle,
  Plus,
  X,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

const normalizeFeedPosts = (response) => {
  const feedPosts = response?.data?.posts || response?.posts || response?.data;
  if (!Array.isArray(feedPosts)) {
    throw new Error('Community feed data was not returned in the expected format.');
  }

  return feedPosts.map((post) => ({
    ...post,
    authorHandle: post.author?.displayName || 'Athlete',
    authorRank: post.author?.reaperRank || 'TRAINEE',
    volumeKg: post.workout?.totalVolumeKg ?? 0,
    kudosCount: post.kudosCount ?? 0,
    hasKudos: Boolean(post.hasKudosByMe),
  }));
};

export const SocialFeedPage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // New Post Modal
  const [isPostOpen, setIsPostOpen] = useState(false);
  const [postCaption, setPostCaption] = useState('');
  const [posting, setPosting] = useState(false);

  // Safety Report Modal
  const [reportPostId, setReportPostId] = useState(null);
  const [reportReason, setReportReason] = useState('UNSPORTSMANLIKE');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportNotice, setReportNotice] = useState(null);

  useEffect(() => {
    async function fetchFeed() {
      try {
        setLoading(true);
        setError(null);
        const res = await socialService.getFeed();
        setPosts(normalizeFeedPosts(res));
      } catch (err) {
        setPosts([]);
        setError(err?.message || 'Could not load community feed.');
      } finally {
        setLoading(false);
      }
    }
    fetchFeed();
  }, []);

  const handleToggleKudos = async (postId) => {
    const previousPost = posts.find((post) => post._id === postId);
    // Optimistic UI update
    setPosts((prev) =>
      prev.map((p) => {
        if (p._id === postId) {
          const nextHasKudos = !p.hasKudos;
          return {
            ...p,
            hasKudos: nextHasKudos,
            kudosCount: nextHasKudos ? p.kudosCount + 1 : Math.max(0, p.kudosCount - 1)
          };
        }
        return p;
      })
    );

    try {
      await socialService.toggleKudos(postId);
    } catch (err) {
      if (previousPost) {
        setPosts((prev) =>
          prev.map((post) =>
            post._id === postId
              ? {
                  ...post,
                  hasKudos: previousPost.hasKudos,
                  kudosCount: previousPost.kudosCount,
                }
              : post
          )
        );
      }
      setError(err?.message || 'Unable to update kudos.');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postCaption.trim()) return;

    try {
      setPosting(true);
      await socialService.createPost({ caption: postCaption });
      setIsPostOpen(false);
      setPostCaption('');
      try {
        const feedResponse = await socialService.getFeed();
        setPosts(normalizeFeedPosts(feedResponse));
      } catch (err) {
        setError(`Post published, but the feed could not be refreshed: ${err?.message || 'Unknown error'}`);
      }
    } catch (err) {
      setError(err?.message || 'Unable to publish this post.');
    } finally {
      setPosting(false);
    }
  };

  const handleFileReport = async (e) => {
    e.preventDefault();
    if (!reportPostId) return;

    try {
      setReporting(true);
      await socialService.fileReport({
        targetType: 'POST',
        targetId: reportPostId,
        reason: reportReason,
        details: reportDetails
      });
      setReportNotice('Report filed. Moderation team has received notification.');
      setTimeout(() => {
        setReportNotice(null);
        setReportPostId(null);
        setReportDetails('');
      }, 1500);
    } catch (err) {
      setError(err?.message || 'Unable to submit this report.');
    } finally {
      setReporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Flame className="w-5 h-5 text-[#E10600]" />
              <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
                Reaper Syndicate & Community Activity
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
              COMMUNITY FEED
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl leading-relaxed">
              Witness warriors pushing iron limits. Celebrate milestones, share verified workout chronicles, and bestow flame kudos.
            </p>
          </div>

          <button
            onClick={() => setIsPostOpen(true)}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 shrink-0 border border-red-500/30"
          >
            <Plus className="w-4 h-4" />
            <span>Share Victory</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between text-xs sm:text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Posts Stream */}
        {loading ? (
          <div className="space-y-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-6 space-y-4 animate-pulse"
              >
                <div className="h-6 bg-white/10 rounded w-1/3" />
                <div className="h-16 bg-white/5 rounded-2xl w-full" />
                <div className="h-8 bg-white/5 rounded-xl w-1/4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {posts.length === 0 ? (
              <div className="p-8 text-center text-xs sm:text-sm text-neutral-400 bg-[#141414] border border-white/[0.08] rounded-3xl">
                No community posts yet. Be the first to broadcast a training victory!
              </div>
            ) : posts.map((post) => (
              <div
                key={post._id}
                className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl transition-all"
              >
                {/* Author Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#0B0B0B] border border-white/10 flex items-center justify-center font-bold text-sm text-[#E10600] shrink-0">
                      {post.authorHandle ? post.authorHandle[0].toUpperCase() : 'R'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                        <span className="truncate">{post.authorHandle}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/10 text-neutral-400 shrink-0">
                          {post.authorRank || 'Reaper'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-neutral-400">
                        {formatDate(post.createdAt, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setReportPostId(post._id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    title="Report Content to Moderation"
                    aria-label="Report Content to Moderation"
                  >
                    <ShieldAlert className="w-4 h-4" />
                  </button>
                </div>

                {/* Content */}
                <div>
                  {post.title && (
                    <h3 className="text-base sm:text-lg font-bold font-brand text-white mb-1">
                      {post.title}
                    </h3>
                  )}
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {post.caption || post.content}
                  </p>
                </div>

                {/* Workout Metrics Tag */}
                {Number(post.volumeKg || 0) > 0 && (
                  <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between text-xs font-mono">
                    <span className="text-neutral-400">Net Volume Lifted:</span>
                    <span className="text-white font-bold">{formatKg(post.volumeKg)}</span>
                  </div>
                )}

                {/* Actions Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] flex-wrap gap-2">
                  <button
                    onClick={() => handleToggleKudos(post._id)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-mono font-bold transition-all cursor-pointer active:scale-95 ${
                      post.hasKudos
                        ? 'bg-red-950/60 border border-[#E10600] text-[#E10600] scale-105'
                        : 'bg-[#0B0B0B] border border-white/10 text-neutral-400 hover:text-white hover:border-[#E10600]'
                    }`}
                  >
                    <Flame className={`w-4 h-4 ${post.hasKudos ? 'fill-[#E10600]' : ''}`} />
                    <span>{post.kudosCount} Kudos</span>
                  </button>

                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{post.workout ? 'Verified Session' : 'Community Victory'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {isPostOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-lg p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Broadcast Victory</h3>
              </div>
              <button
                onClick={() => setIsPostOpen(false)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Victory Report *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Share a milestone, PR victory, or reflections from the iron crucible..."
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600] transition-colors leading-relaxed"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsPostOpen(false)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                >
                  {posting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Broadcasting...</span>
                    </>
                  ) : (
                    <span>Publish Victory</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safety Report Modal */}
      {reportPostId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-red-500/40 rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">File Safety Report</h3>
              </div>
              <button
                onClick={() => setReportPostId(null)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFileReport} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Report Violation Reason *
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                >
                  <option value="UNSPORTSMANLIKE">Unsportsmanlike Conduct</option>
                  <option value="HARASSMENT">Harassment or Toxic Behavior</option>
                  <option value="SPAM">Spam or Irrelevant Marketing</option>
                  <option value="INAPPROPRIATE_MEDIA">Inappropriate Imagery or Text</option>
                  <option value="OTHER">Other Safety Violation</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Details / Evidence
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the context for our moderation team..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              {reportNotice && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{reportNotice}</span>
                </div>
              )}

              <div className="flex gap-3 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setReportPostId(null)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                >
                  {reporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Filing...</span>
                    </>
                  ) : (
                    <span>Submit Report</span>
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

export default SocialFeedPage;
