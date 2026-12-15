import React from 'react';
import { Shield, Building2, Flame, Droplets, Edit3 } from 'lucide-react';
import { formatNumber, formatVolume } from '../../../utils/formatters';

export function ProfileHeaderCard({
  profileData,
  clerkUser,
  isCoachUser,
  isOwner,
  activeTab,
  onOpenCreateCompetition,
  onToggleEditTab,
  onOpenRankRoadmap,
}) {
  return (
    <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 shadow-[var(--shadow-card)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 sm:gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-surface-2 border border-line-strong p-0.5 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={
                profileData?.avatarUrl ||
                clerkUser?.imageUrl ||
                '/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png'
              }
              alt={profileData?.displayName || 'Profile avatar'}
              className="w-full h-full object-cover rounded-[10px]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-display font-bold text-ink">
                {profileData?.displayName || clerkUser?.fullName || 'Athlete'}
              </h1>

              {isCoachUser ? (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Coach
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-surface-2 text-ink-2 border border-line">
                  Athlete
                </span>
              )}

              {profileData?.gymAffiliation && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-surface-2 border border-line text-ink-2 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-muted" />
                  {profileData.gymAffiliation}
                </span>
              )}
            </div>

            {profileData?.bio && (
              <p className="text-xs sm:text-sm text-ink-2 max-w-xl leading-relaxed">
                {profileData.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs tabular-nums">
              <button
                type="button"
                onClick={() => isOwner && onOpenRankRoadmap?.()}
                className={`flex items-center gap-1.5 text-ink font-semibold ${isOwner ? 'hover:underline cursor-pointer' : 'cursor-default'}`}
              >
                <Flame className="w-3.5 h-3.5 text-brand" />
                <span className="text-ink">
                  {profileData?.rankInfo?.name || (profileData?.reaperRank ? profileData.reaperRank.replaceAll('_', ' ') : 'E-Rank Trainee')}
                </span>
                <span className="text-muted">·</span>
                <span className="text-ink font-bold">Lv {profileData?.currentLevel || 1}</span>
              </button>

              {Number(profileData?.currentStreak || 0) > 0 && (
                <>
                  <span className="text-line-strong">|</span>
                  <span className="text-ink-2">
                    <strong className="text-ink font-semibold">{profileData.currentStreak}d</strong> streak
                  </span>
                </>
              )}

              <span className="text-line-strong">|</span>

              <span className="text-ink-2">
                <strong className="text-ink font-semibold">{formatNumber(profileData?.totalXp || 0)}</strong> XP
              </span>

              {profileData?.totalWorkouts !== undefined && (
                <>
                  <span className="text-line-strong">|</span>
                  <span className="text-ink-2">
                    <strong className="text-ink font-semibold">{formatNumber(profileData.totalWorkouts)}</strong>{' '}
                    {Number(profileData.totalWorkouts) === 1 ? 'workout' : 'workouts'}
                  </span>
                </>
              )}

              {Number(profileData?.totalReps || 0) > 0 && (
                <>
                  <span className="text-line-strong">|</span>
                  <span className="text-ink-2">
                    <strong className="text-ink font-semibold">{formatNumber(profileData.totalReps)}</strong> reps
                  </span>
                </>
              )}

              {Number(profileData?.totalVolumeKg || 0) > 0 && (
                <>
                  <span className="text-line-strong">|</span>
                  <span className="text-ink-2">
                    <strong className="text-ink font-semibold">
                      {formatVolume(profileData.totalVolumeKg, profileData?.preferredUnits)}
                    </strong>{' '}
                    volume
                  </span>
                </>
              )}

              {Boolean(profileData?.isXpMaxed) && Number(profileData?.blood) > 0 && (
                <>
                  <span className="text-line-strong">|</span>
                  <span className="text-brand-ink flex items-center gap-1">
                    <Droplets className="w-3 h-3 fill-current" />
                    Blood Lv {profileData?.bloodLevel || 1}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {isOwner && (
          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0 w-full md:w-auto">
            {isCoachUser && (
              <button
                type="button"
                onClick={onOpenCreateCompetition}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Create competition</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleEditTab}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-ink-2" />
              <span>{activeTab === 'edit' ? 'View profile' : 'Edit profile'}</span>
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => isOwner && onOpenRankRoadmap?.()}
        className={`mt-5 pt-5 border-t border-line w-full text-left block ${isOwner ? 'cursor-pointer group' : 'cursor-default'}`}
      >
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-ink-2 group-hover:text-ink transition-colors">
            Rank progress · {profileData?.rankInfo?.name || 'Trainee'}
          </span>
          <span className="text-ink font-semibold tabular-nums">
            {profileData?.levelProgress?.progressPercent ?? profileData?.rankInfo?.rankProgressPercent ?? 0}%
          </span>
        </div>
        <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(
                100,
                profileData?.levelProgress?.progressPercent ?? profileData?.rankInfo?.rankProgressPercent ?? 0
              )}%`,
            }}
          />
        </div>
      </button>
    </div>
  );
}

export default ProfileHeaderCard;
