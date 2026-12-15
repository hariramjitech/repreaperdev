import React, { useState, useEffect, useCallback, useRef } from 'react';
import { socialService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { formatKg, formatDate } from '../../../utils/formatters';
import { formatRankLabel } from '../../../constants/progression';
import { PageHeader, Button, Card, Tabs } from '../../../components/ui';
import {
  Flame,
  ShieldAlert,
  AlertCircle,
  Plus,
  X,
  CheckCircle2,
  Users,
  Ban,
} from 'lucide-react';

const getPostAuthorId = (post) => post?.author?.userId || post?.userId?._id || post?.userId || null;

const normalizeFeedPosts = (response) => {
  const feedPosts = response?.data?.posts || response?.posts || response?.data;
  if (!Array.isArray(feedPosts)) {
    throw new Error('Community feed data was not returned in the expected format.');
  }

  return feedPosts.map((post) => ({
    ...post,
    authorId: getPostAuthorId(post),
    authorHandle: post.author?.displayName || 'Athlete',
    authorRank: formatRankLabel(post.author?.reaperRank, 'Trainee'),
    volumeKg: post.workout?.totalVolumeKg ?? 0,
    kudosCount: post.kudosCount ?? 0,
    hasKudos: Boolean(post.hasKudosByMe),
  }));
};

export const SocialFeedPage = () => {
  const { backendUser } = useAuthContext();
  const [activeTab, setActiveTab] = useState('FEED');
  const [posts, setPosts] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [error, setError] = useState(null);

  // New Post Modal
  const [isPostOpen, setIsPostOpen] = useState(false);
  const [postCaption, setPostCaption] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState(null);

  // New Team Modal
  const [isTeamOpen, setIsTeamOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamError, setTeamError] = useState(null);
  const [teamActionId, setTeamActionId] = useState(null);
  const [teamMembershipOverrides, setTeamMembershipOverrides] = useState({});

  // Safety Report Modal
  const [reportPostId, setReportPostId] = useState(null);
  const [reportReason, setReportReason] = useState('UNSPORTSMANLIKE');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportNotice, setReportNotice] = useState(null);
  const [reportError, setReportError] = useState(null);
  const reportTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (reportTimeoutRef.current) {
      clearTimeout(reportTimeoutRef.current);
    }
  }, []);

  const fetchTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);
      const res = await socialService.listTeams({ limit: 30 });
      const list = res?.data?.teams || res?.teams || [];
      setTeams(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || 'Could not load teams.');
    } finally {
      setTeamsLoading(false);
    }
  }, []);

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

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'TEAMS') {
      fetchTeams();
    }
  };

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
      setPostError(null);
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
      setPostError(err?.message || 'Unable to publish this post.');
    } finally {
      setPosting(false);
    }
  };

  const handleFileReport = async (e) => {
    e.preventDefault();
    if (!reportPostId) return;

    try {
      setReporting(true);
      setReportError(null);
      await socialService.fileReport({
        targetType: 'POST',
        targetId: reportPostId,
        reason: reportReason,
        details: reportDetails
      });
      setReportNotice('Report filed. Moderation team has received notification.');
      reportTimeoutRef.current = setTimeout(() => {
        setReportNotice(null);
        setReportPostId(null);
        setReportDetails('');
      }, 1500);
    } catch (err) {
      setReportError(err?.message || 'Unable to submit this report.');
    } finally {
      setReporting(false);
    }
  };

  const handleBlockUser = async (targetUserId) => {
    if (!targetUserId) return;
    try {
      setError(null);
      await socialService.blockUser(targetUserId);
      setPosts((prev) =>
        prev.filter((p) => String(p.authorId || getPostAuthorId(p) || '') !== String(targetUserId))
      );
    } catch (err) {
      setError(err?.message || 'Unable to block this user.');
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    try {
      setCreatingTeam(true);
      setTeamError(null);
      setError(null);
      const createdRes = await socialService.createTeam({
        name: teamName.trim(),
        description: teamDesc.trim(),
      });
      const createdTeam = createdRes?.data?.team || createdRes?.team || createdRes?.data;
      if (createdTeam?._id) {
        setTeamMembershipOverrides((prev) => ({ ...prev, [createdTeam._id]: true }));
      }
      setIsTeamOpen(false);
      setTeamName('');
      setTeamDesc('');
      await fetchTeams();
    } catch (err) {
      setTeamError(err?.message || 'Unable to create team.');
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleJoinTeam = async (teamId) => {
    try {
      setTeamActionId(teamId);
      setError(null);
      await socialService.joinTeam(teamId);
      setTeamMembershipOverrides((prev) => ({ ...prev, [teamId]: true }));
      await fetchTeams();
    } catch (err) {
      const msg = err?.message || 'Unable to join team.';
      if (/already a member/i.test(msg)) {
        setTeamMembershipOverrides((prev) => ({ ...prev, [teamId]: true }));
      }
      setError(msg);
    } finally {
      setTeamActionId(null);
    }
  };

  const handleLeaveTeam = async (teamId) => {
    try {
      setTeamActionId(teamId);
      setError(null);
      await socialService.leaveTeam(teamId);
      setTeamMembershipOverrides((prev) => ({ ...prev, [teamId]: false }));
      await fetchTeams();
    } catch (err) {
      const msg = err?.message || 'Unable to leave team.';
      if (/not a member/i.test(msg)) {
        setTeamMembershipOverrides((prev) => ({ ...prev, [teamId]: false }));
      }
      setError(msg);
    } finally {
      setTeamActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <PageHeader
          icon={Flame}
          title="Community"
          description="Celebrate training milestones, share verified workouts, and join training guilds."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <Tabs
                variant="segmented"
                items={[
                  { value: 'FEED', label: 'Feed' },
                  { value: 'TEAMS', label: 'Teams', icon: Users },
                ]}
                value={activeTab}
                onChange={handleTabChange}
              />
              {activeTab === 'FEED' ? (
                <Button onClick={() => setIsPostOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>New post</span>
                </Button>
              ) : (
                <Button onClick={() => setIsTeamOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Create team</span>
                </Button>
              )}
            </div>
          }
        />

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-[10px] rr-alert-danger flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Feed or Teams View */}
        {activeTab === 'TEAMS' ? (
          teamsLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-surface border border-line rounded-[12px] p-5 h-28 animate-pulse" />
              ))}
            </div>
          ) : teams.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted">
              No public teams yet. Create a training guild to get started.
            </Card>
          ) : (
            <div className="space-y-3.5">
              {teams.map((team) => {
                const isLeader = backendUser?._id && String(team.leaderId?._id || team.leaderId) === String(backendUser._id);
                return (
                  <Card key={team._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-ink truncate">{team.name}</h3>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-[4px] bg-surface-2 border border-line text-ink-2 tabular-nums">
                          {team.memberCount || 1} / 30 members
                        </span>
                      </div>
                      {team.description && (
                        <p className="text-xs text-muted line-clamp-2">{team.description}</p>
                      )}
                    </div>
                    {!isLeader && (
                      <div className="flex items-center gap-2 shrink-0">
                        {teamMembershipOverrides[team._id] !== true && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={teamActionId === team._id}
                            onClick={() => handleJoinTeam(team._id)}
                          >
                            Join
                          </Button>
                        )}
                        {teamMembershipOverrides[team._id] !== false && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={teamActionId === team._id}
                            onClick={() => handleLeaveTeam(team._id)}
                          >
                            Leave
                          </Button>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface border border-line rounded-[12px] p-5 sm:p-6 space-y-4 animate-pulse"
              >
                <div className="h-6 bg-surface-2 rounded w-1/3" />
                <div className="h-16 bg-surface-2 rounded-[8px] w-full" />
                <div className="h-8 bg-surface-2 rounded-[8px] w-1/4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {posts.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted">
                No community posts yet. Share a training update to get started.
              </Card>
            ) : posts.map((post) => (
              <Card key={post._id} className="space-y-4">
                {/* Author Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[8px] bg-surface-2 border border-line flex items-center justify-center font-bold text-sm text-brand-ink shrink-0">
                      {post.authorHandle ? post.authorHandle[0].toUpperCase() : 'R'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink flex items-center gap-2 flex-wrap">
                        <span className="truncate">{post.authorHandle}</span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-[4px] bg-surface-2 border border-line text-ink-2 shrink-0">
                          {post.authorRank || 'Trainee'}
                        </span>
                      </div>
                      <div className="text-xs text-muted">
                        {formatDate(post.createdAt, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {post.authorId && backendUser?._id && String(post.authorId) !== String(backendUser._id) && (
                      <button
                        type="button"
                        onClick={() => handleBlockUser(post.authorId)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted hover:text-brand-ink transition-colors cursor-pointer rounded-[8px]"
                        title="Block user"
                        aria-label="Block user"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportPostId(post._id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted hover:text-brand-ink transition-colors cursor-pointer rounded-[8px]"
                      title="Report post"
                      aria-label="Report post"
                    >
                      <ShieldAlert className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div>
                  {post.title && (
                    <h3 className="text-base sm:text-lg font-bold text-ink mb-1">
                      {post.title}
                    </h3>
                  )}
                  <p className="text-sm text-ink-2 leading-relaxed">
                    {post.caption || post.content}
                  </p>
                </div>

                {/* Workout Metrics Tag */}
                {Number(post.volumeKg || 0) > 0 && (
                  <div className="bg-surface-2 border border-line rounded-[8px] p-3.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted">Total volume</span>
                    <span className="text-ink font-semibold">{formatKg(post.volumeKg)}</span>
                  </div>
                )}

                {/* Actions Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-line flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleKudos(post._id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-[8px] flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                      post.hasKudos
                        ? 'bg-brand/10 border border-brand text-brand-ink'
                        : 'bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    <Flame className={`w-4 h-4 ${post.hasKudos ? 'fill-current' : ''}`} />
                    <span>{post.kudosCount} Kudos</span>
                  </button>

                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    <CheckCircle2 className="w-3.5 h-3.5 text-ink-2" />
                    <span>{post.workout ? 'Verified workout' : 'Milestone'}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Post Modal */}
      {isPostOpen && (
        <div
          className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !posting) setIsPostOpen(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="New post" className="rr-modal w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink">New post</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPostOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              {postError && (
                <div className="p-3 rr-alert-danger rounded-lg text-xs">{postError}</div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Post content *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="Share a milestone, PR, or workout update..."
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  className="w-full bg-input border border-line-strong rounded-[10px] p-3.5 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand transition-colors leading-relaxed"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-line">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsPostOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={posting}
                  className="flex-1"
                >
                  {posting ? 'Posting...' : 'Publish post'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {isTeamOpen && (
        <div
          className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !creatingTeam) setIsTeamOpen(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Create team" className="rr-modal w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink">Create team</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTeamOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTeam} className="space-y-4">
              {teamError && (
                <div className="p-3 rr-alert-danger rounded-lg text-xs">{teamError}</div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">Team name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  placeholder="e.g., Iron Vanguard"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3.5 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">Description</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Describe your training focus..."
                  value={teamDesc}
                  onChange={(e) => setTeamDesc(e.target.value)}
                  className="w-full bg-input border border-line-strong rounded-[10px] p-3 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-line">
                <Button type="button" variant="secondary" onClick={() => setIsTeamOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" loading={creatingTeam} className="flex-1">
                  {creatingTeam ? 'Creating...' : 'Create team'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safety Report Modal */}
      {reportPostId && (
        <div
          className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !reporting) setReportPostId(null);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Report post" className="rr-modal w-full max-w-md p-5 sm:p-6 space-y-4 sm:space-y-5 max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink">Report post</h3>
              </div>
              <button
                type="button"
                onClick={() => setReportPostId(null)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFileReport} className="space-y-4">
              {reportError && (
                <div className="p-3 rr-alert-danger rounded-lg text-xs">{reportError}</div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Reason *
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3.5 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                >
                  <option value="UNSPORTSMANLIKE">Unsportsmanlike conduct</option>
                  <option value="HARASSMENT">Harassment or abuse</option>
                  <option value="SPAM">Spam or unwanted promotion</option>
                  <option value="INAPPROPRIATE_MEDIA">Inappropriate content</option>
                  <option value="OTHER">Other issue</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Details
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Describe the issue for review..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full bg-input border border-line-strong rounded-[10px] p-3 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              {reportNotice && (
                <div className="p-3 rr-alert-success rounded-[10px] text-xs font-semibold text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{reportNotice}</span>
                </div>
              )}

              <div className="flex gap-3 pt-2 border-t border-line">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setReportPostId(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={reporting}
                  className="flex-1"
                >
                  {reporting ? 'Submitting...' : 'Submit report'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialFeedPage;
