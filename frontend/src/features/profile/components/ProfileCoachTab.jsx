import React from 'react';
import { Shield, Trophy, Plus, ArrowRight, ExternalLink, UserCheck } from 'lucide-react';

export function ProfileCoachTab({
  isCoachUser,
  isOwner,
  profileData,
  hostedArenas,
  onOpenCreateModal,
  onNavigate,
  onSwitchToCoachMode,
}) {
  return (
    <div className="space-y-6">
      {isCoachUser ? (
        <>
          <div className="p-5 sm:p-7 rounded-xl bg-surface border border-line space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-brand flex items-center justify-center text-white shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-ink">Coach account</h2>
                    <span className="px-2 py-0.5 bg-surface-2 border border-line text-ink-2 text-xs font-medium rounded-md">
                      Organizer
                    </span>
                  </div>
                  <p className="text-xs text-ink-2 mt-0.5">
                    {profileData?.gymAffiliation
                      ? `Coach at ${profileData.gymAffiliation}`
                      : 'Verified event organizer'}
                  </p>
                </div>
              </div>

              {isOwner && (
                <button
                  onClick={onOpenCreateModal}
                  className="px-4 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create competition</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
              <div>
                <span className="text-muted block mb-0.5">Specialty</span>
                <span className="text-sm font-semibold text-ink">
                  {profileData?.coachSpecialty || 'Strength & Conditioning'}
                </span>
              </div>
              <div>
                <span className="text-muted block mb-0.5">Experience</span>
                <span className="text-sm font-semibold text-ink">
                  {profileData?.coachingExperienceYears
                    ? `${profileData.coachingExperienceYears} years`
                    : 'Coach'}
                </span>
              </div>
              <div>
                <span className="text-muted block mb-0.5">Gym</span>
                <span className="text-sm font-semibold text-ink">
                  {profileData?.gymAffiliation || 'Independent'}
                </span>
              </div>
            </div>

            {profileData?.coachBio && (
              <div className="pt-3 text-xs text-ink-2 leading-relaxed border-t border-line">
                <span className="text-muted block mb-1">Coaching bio</span>
                <p>{profileData.coachBio}</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-muted" />
                  Hosted competitions
                </h3>
                <p className="text-xs text-ink-2">Events you created.</p>
              </div>

              <button
                onClick={() => onNavigate('/competitions')}
                className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
              >
                <span>View all events</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand" />
              </button>
            </div>

            {hostedArenas.length === 0 ? (
              <div className="p-8 rounded-xl bg-surface border border-line text-center space-y-3">
                <h4 className="font-semibold text-ink text-base">No events hosted yet</h4>
                <p className="text-xs text-ink-2 max-w-md mx-auto">
                  Create an open or private competition for your gym members.
                </p>
                {isOwner && (
                  <button
                    onClick={onOpenCreateModal}
                    className="px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create competition</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hostedArenas.map((arena) => (
                  <div
                    key={arena._id}
                    className="p-5 rounded-xl bg-surface border border-line hover:border-line-strong transition-colors space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              arena.status === 'ACTIVE'
                                ? 'rr-alert-success'
                                : 'bg-surface-2 text-ink-2'
                            }`}
                          >
                            {arena.status}
                          </span>
                          {arena.gymAffiliation && (
                            <span className="text-xs text-muted">{arena.gymAffiliation}</span>
                          )}
                        </div>
                        <h4 className="text-base font-semibold text-ink">
                          {arena.title || arena.name}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/competitions/${arena._id}`)}
                        aria-label={`Open ${arena.title || arena.name || 'competition'}`}
                        className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-brand text-ink-2 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-ink-2 line-clamp-2 leading-relaxed">{arena.description}</p>
                    <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-muted font-mono">
                      <span>Scoring: <strong className="text-ink">{arena.scoringMode || arena.scoringType}</strong></span>
                      <span>Athletes: <strong className="text-ink">{arena.participantsCount || arena.participantCount || 0}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="p-8 sm:p-10 rounded-xl bg-surface border border-line text-center space-y-4 max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-brand text-white flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-ink">Coach account mode</h3>
            <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
              If you run a gym or coach athletes, switch to Coach mode to host private competitions and review video submissions.
            </p>
          </div>

          {isOwner && (
            <button
              onClick={onSwitchToCoachMode}
              className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Switch to Coach mode</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ProfileCoachTab;
