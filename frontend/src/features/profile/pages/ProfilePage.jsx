import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import {
  profileService,
  competitionService,
  progressionService,
} from '../../../services/api';
import CreateCompetitionModal from '../../competitions/components/CreateCompetitionModal';
import ProfileHeaderCard from '../components/ProfileHeaderCard';
import ProfileOverviewTab from '../components/ProfileOverviewTab';
import ProfileCoachTab from '../components/ProfileCoachTab';
import ProfileRecordsTab from '../components/ProfileRecordsTab';
import ProfileEditForm from '../components/ProfileEditForm';
import RankRoadmapModal from '../../dashboard/components/RankRoadmapModal';
import WarriorBadgesSection from '../../workouts/components/WarriorBadgesSection';
import { buildInitialProfileForm } from '../constants/profileOptions';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import {
  Shield,
  Trophy,
  Activity,
  Edit3,
  Trash2,
  AlertCircle,
} from 'lucide-react';

export const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const {
    clerkUser,
    backendUser,
    role: authRole,
    refetchProfile,
    signOut,
  } = useAuthContext();

  const isOwner = !userId || userId === backendUser?._id;
  const [activeTab, setActiveTab] = useState('overview');

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const [hostedArenas, setHostedArenas] = useState([]);
  const [personalRecords, setPersonalRecords] = useState([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [editForm, setEditForm] = useState(() => buildInitialProfileForm(null, 'ATHLETE'));

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError(null);
        const res = isOwner
          ? await profileService.getMyProfile()
          : await profileService.getPublicProfile(userId);
        const profile = res?.data?.profile || res?.profile || res?.data;
        setProfileData(profile);

        if (profile) {
          setEditForm(buildInitialProfileForm(profile, authRole));
        }
      } catch (err) {
        setError(err?.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [userId, isOwner, authRole]);

  useEffect(() => {
    async function loadExtras() {
      if (!isOwner) return;
      try {
        const [recordsRes, compsRes] = await Promise.allSettled([
          progressionService.getRecords(),
          competitionService.list({ limit: 50 }),
        ]);

        if (recordsRes.status === 'fulfilled') {
          const recs = recordsRes.value?.data?.records || recordsRes.value?.records || [];
          setPersonalRecords(recs);
        }

        if (compsRes.status === 'fulfilled') {
          const comps = compsRes.value?.data?.competitions || compsRes.value?.competitions || [];
          const myArenas = comps.filter((c) => {
            const orgId = c.organizerId?._id || c.organizerId;
            return orgId === backendUser?._id;
          });
          setHostedArenas(myArenas);
        }
      } catch (err) {
        console.warn('Could not load extra stats:', err);
      }
    }

    if (profileData && isOwner) {
      loadExtras();
    }
  }, [profileData, isOwner, backendUser?._id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaveSuccess(false);

    try {
      const payload = {
        displayName: editForm.displayName.trim() || undefined,
        bio: editForm.bio.slice(0, 500),
        role: editForm.role,
        isCoach: editForm.role === 'COACH',
        gymAffiliation: editForm.gymAffiliation.trim(),
        gymLocation: editForm.gymLocation.trim(),
        coachSpecialty: editForm.coachSpecialty.trim(),
        coachBio: editForm.coachBio.slice(0, 1000),
        coachingExperienceYears: Number(editForm.coachingExperienceYears) || 0,
        height: editForm.height ? Number(editForm.height) : null,
        weight: editForm.weight ? Number(editForm.weight) : null,
        targetWeight: editForm.targetWeight ? Number(editForm.targetWeight) : null,
        bodyFatPercentage: editForm.bodyFatPercentage ? Number(editForm.bodyFatPercentage) : null,
        gender: editForm.gender || undefined,
        age: editForm.age ? Number(editForm.age) : null,
        primaryGoal: editForm.primaryGoal,
        trainingSplit: editForm.trainingSplit,
        trainingDaysPerWeek: Number(editForm.trainingDaysPerWeek) || 4,
        activityLevel: editForm.activityLevel,
        dietaryPreference: editForm.dietaryPreference,
        dailyCalorieTarget: editForm.dailyCalorieTarget ? Number(editForm.dailyCalorieTarget) : null,
        dailyWaterTargetLiters: editForm.dailyWaterTargetLiters ? Number(editForm.dailyWaterTargetLiters) : null,
        equipmentAccess: editForm.equipmentAccess,
        injuriesOrLimitations: editForm.injuriesOrLimitations.slice(0, 500),
        privacyVisibility: editForm.privacyVisibility,
        preferredUnits: editForm.preferredUnits,
        timezone: editForm.timezone ? editForm.timezone.trim() : undefined,
      };

      const res = await profileService.updateProfile(payload);
      const updated = res?.data?.profile || res?.profile || res?.data;
      if (updated) {
        setProfileData(updated);
      }
      if (refetchProfile) {
        await refetchProfile();
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setActiveTab('overview');
      }, 1200);
    } catch (err) {
      setError(err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const isCoachUser =
    profileData?.role === 'COACH' ||
    profileData?.isCoach ||
    authRole === 'COACH' ||
    authRole === 'ORGANIZER' ||
    authRole === 'ADMIN' ||
    authRole === 'SUPER_ADMIN';

  if (loading) {
    return (
      <div className="min-h-screen bg-app text-ink flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted">Loading profile...</span>
        </div>
      </div>
    );
  }

  if (error && !profileData) {
    return (
      <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-6 space-y-4 text-center shadow-[var(--shadow-card)]">
          <div className="w-11 h-11 rounded-full bg-brand/10 border border-brand/25 text-brand flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-ink">Unable to load profile</h2>
            <p className="text-xs text-ink-2">{error}</p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="min-h-[38px] px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-semibold text-ink cursor-pointer"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {error && activeTab !== 'edit' && (
          <div className="p-3.5 rounded-xl rr-alert-danger flex items-center gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <ProfileHeaderCard
          profileData={profileData}
          clerkUser={clerkUser}
          isCoachUser={isCoachUser}
          isOwner={isOwner}
          activeTab={activeTab}
          onOpenCreateCompetition={() => setCreateModalOpen(true)}
          onToggleEditTab={() => setActiveTab(activeTab === 'edit' ? 'overview' : 'edit')}
          onOpenRankRoadmap={() => setRankModalOpen(true)}
        />

        <div className="flex items-center gap-2 border-b border-line overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'coach', label: 'Coaching & Events', icon: Shield },
            { id: 'records', label: 'Personal Records', icon: Trophy },
            ...(isOwner ? [{ id: 'edit', label: 'Edit Profile', icon: Edit3 }] : []),
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 cursor-pointer flex items-center gap-2 -mb-px ${
                activeTab === id
                  ? 'border-brand text-ink font-semibold'
                  : 'border-transparent text-ink-2 hover:text-ink'
              }`}
            >
              <Icon className={`w-4 h-4 ${activeTab === id ? 'text-brand' : 'text-muted'}`} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <ProfileOverviewTab
              profileData={profileData}
              isOwner={isOwner}
              onEdit={() => setActiveTab('edit')}
            />
            <WarriorBadgesSection
              unlockedBadges={profileData?.badges || []}
              showFullArmoryDefault
            />
          </div>
        )}

        {activeTab === 'coach' && (
          <ProfileCoachTab
            isCoachUser={isCoachUser}
            isOwner={isOwner}
            profileData={profileData}
            hostedArenas={hostedArenas}
            onOpenCreateModal={() => setCreateModalOpen(true)}
            onNavigate={navigate}
            onSwitchToCoachMode={() => {
              setEditForm((prev) => ({
                ...prev,
                role: 'COACH',
                isCoach: true,
              }));
              setActiveTab('edit');
            }}
          />
        )}

        {activeTab === 'records' && (
          <ProfileRecordsTab
            personalRecords={personalRecords}
            onGoWorkouts={() => navigate('/workouts')}
          />
        )}

        {activeTab === 'edit' && isOwner && (
          <div className="space-y-6">
            <ProfileEditForm
              editForm={editForm}
              setEditForm={setEditForm}
              saveSuccess={saveSuccess}
              error={error}
              saving={saving}
              onSave={handleSaveProfile}
              onCancel={() => setActiveTab('overview')}
            />

            {authRole !== 'SUPER_ADMIN' && (
              <div className="bg-surface border border-brand/35 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 text-brand" />
                    Delete Account &amp; Data
                  </h3>
                  <p className="text-xs text-ink-2 mt-1">
                    Permanently erase your profile, workouts, XP ledger, personal records, nutrition logs, and login access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-line-strong text-brand-ink hover:bg-brand hover:text-white hover:border-transparent text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                >
                  Delete account
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          setDeletingAccount(true);
          try {
            await profileService.deleteMyAccount();
            setDeleteConfirmOpen(false);
            if (signOut) await signOut();
            navigate('/');
          } catch (err) {
            setError(err?.message || 'Failed to delete account');
            setDeleteConfirmOpen(false);
          } finally {
            setDeletingAccount(false);
          }
        }}
        isLoading={deletingAccount}
        title="Permanently delete your account?"
        message="This permanently removes all workouts, XP, PRs, routines, and nutrition records. This cannot be undone."
        confirmLabel="Permanently delete"
        cancelLabel="Cancel"
        variant="danger"
      />

      <CreateCompetitionModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultGym={profileData?.gymAffiliation || ''}
        onSuccess={(newArena) => {
          if (newArena) {
            setHostedArenas((prev) => [newArena, ...prev]);
          }
          setActiveTab('coach');
        }}
      />

      <RankRoadmapModal
        isOpen={rankModalOpen}
        initialTab="LADDER"
        onClose={() => setRankModalOpen(false)}
        xp={profileData?.totalXp || 0}
        level={profileData?.currentLevel || 1}
        rank={profileData?.rankInfo?.name || profileData?.reaperRank?.replaceAll('_', ' ') || 'Trainee'}
        isXpMaxed={Boolean(profileData?.isXpMaxed)}
        blood={profileData?.blood || 0}
        bloodLevel={profileData?.bloodLevel || 0}
      />
    </div>
  );
};

export default ProfilePage;
