import React, { useState, useEffect } from 'react';
import { socialService } from '../../../services/api';
import { formatKg, formatDate } from '../../../utils/formatters';
import {
  Flame,
  ShieldAlert,
  Sparkles,
  AlertCircle,
  Plus,
  X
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
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-32">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header Hero */}
        <div className="border-b border-[#333333] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-5 h-5 text-[#E10600]" />
              <span className="text-xs uppercase font-mono tracking-widest text-[#E10600]">
                Reaper Syndicate & Community Activity
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-brand font-black text-white">
              COMMUNITY FEED
            </h1>
            <p className="text-sm text-[#A3A3A3] mt-1 max-w-xl">
              Witness warriors pushing human limits. Celebrate milestones, share battle logs, and bestow flame kudos.
            </p>
          </div>

          <button
            onClick={() => setIsPostOpen(true)}
            className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-red-950/40 transition-transform active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Share Victory
          </button>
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

        {/* Posts Stream */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-[#1F1F1F] border border-[#333333] rounded-3xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-6 bg-[#333333] rounded w-1/3" />
                <div className="h-16 bg-[#2A2A2A] rounded w-full" />
                <div className="h-8 bg-[#2A2A2A] rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {posts.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#A3A3A3] bg-[#1F1F1F] border border-[#333333] rounded-3xl">
                No community posts yet.
              </div>
            ) : posts.map((post) => (
              <div
                key={post._id}
                className="bg-[#1F1F1F] border border-[#333333] rounded-3xl p-6 space-y-4 shadow-xl transition-all"
              >
                {/* Author Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0B0B0B] border border-[#333333] flex items-center justify-center font-bold text-sm text-[#E10600]">
                      {post.authorHandle ? post.authorHandle[0].toUpperCase() : 'R'}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{post.authorHandle}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3]">
                          {post.authorRank || 'Reaper'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#A3A3A3]">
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
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B6B6B] hover:text-red-400"
                    title="Report Content to Moderation"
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
                  <p className="text-xs sm:text-sm text-[#A3A3A3] leading-relaxed">
                    {post.caption || post.content}
                  </p>
                </div>

                {/* Workout Metrics Tag */}
                {Number(post.volumeKg || 0) > 0 && (
                  <div className="bg-[#0B0B0B] border border-[#2A2A2A] rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                    <span className="text-[#A3A3A3]">Accumulated Volume:</span>
                    <span className="text-white font-bold">{formatKg(post.volumeKg)}</span>
                  </div>
                )}

                {/* Actions Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-[#2A2A2A]">
                  <button
                    onClick={() => handleToggleKudos(post._id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-mono font-bold transition-all ${
                      post.hasKudos
                        ? 'bg-red-950/60 border border-[#E10600] text-[#E10600] scale-105'
                        : 'bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] hover:text-white hover:border-[#E10600]'
                    }`}
                  >
                    <Flame className={`w-4 h-4 ${post.hasKudos ? 'fill-[#E10600]' : ''}`} />
                    <span>{post.kudosCount} Kudos</span>
                  </button>

                  <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>{post.workout ? 'Verified Session' : 'Community Post'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {isPostOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl w-full max-w-lg p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#333333] pb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Broadcast Victory</h3>
              </div>
              <button
                onClick={() => setIsPostOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                  Workout Reflection / Notes *
                </label>
                <textarea
                  rows="4"
                  required
                  placeholder="Share details on your lift, set progression, or mental focus..."
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-[#333333] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPostOpen(false)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-xl text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C00500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/40"
                >
                  {posting ? 'Posting...' : 'Post to Feed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safety Report Modal */}
      {reportPostId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#333333] pb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-400" />
                <h3 className="text-base font-bold text-white font-brand">File Safety Report</h3>
              </div>
              <button
                onClick={() => setReportPostId(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFileReport} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                  Reason for Violation
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-xl px-3 text-xs text-white focus:outline-none focus:border-[#E10600]"
                >
                  <option value="UNSPORTSMANLIKE">Unsportsmanlike Conduct / Harassment</option>
                  <option value="CHEATING">Suspected Cheat / Fabricated Video Lift</option>
                  <option value="SPAM">Spam or Inappropriate Advertising</option>
                  <option value="OTHER">Other Safety Violation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                  Additional Context
                </label>
                <textarea
                  rows="3"
                  placeholder="Describe why this content violates community guidelines..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-[#333333] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              {reportNotice && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold text-center">
                  {reportNotice}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReportPostId(null)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-xl text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C00500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/40"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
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
