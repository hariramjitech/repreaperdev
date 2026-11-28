import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  profileService,
  competitionService,
  progressionService,
} from '../../../services/api';
import CreateCompetitionModal from '../../competitions/components/CreateCompetitionModal';
import {
  Shield,
  Trophy,
  Flame,
  Dumbbell,
  Scale,
  Activity,
  Droplets,
  Building2,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Lock,
  Globe,
  Plus,
  ArrowRight,
  ExternalLink,
  UserCheck
} from 'lucide-react';

const EQUIPMENT_OPTIONS = [
  { id: 'BARBELL', label: 'Barbell & Plates' },
  { id: 'DUMBBELLS', label: 'Dumbbells' },
  { id: 'FULL_GYM', label: 'Full Commercial Gym' },
  { id: 'CABLES', label: 'Cable Machines' },
  { id: 'MACHINES', label: 'Weight Machines' },
  { id: 'KETTLEBELL', label: 'Kettlebells' },
  { id: 'PULL_UP_BAR', label: 'Pull-up Bar' },
  { id: 'BODYWEIGHT', label: 'Bodyweight / Calisthenics' },
  { id: 'RESISTANCE_BANDS', label: 'Resistance Bands' },
];

const TRAINING_SPLITS = [
  { id: 'PUSH_PULL_LEGS', label: 'Push / Pull / Legs (PPL)' },
  { id: 'UPPER_LOWER', label: 'Upper / Lower' },
  { id: 'FULL_BODY', label: 'Full Body' },
  { id: 'BRO_SPLIT', label: 'Body Part Split' },
  { id: 'POWERLIFTING_SPLIT', label: 'Powerlifting' },
  { id: 'CUSTOM', label: 'Custom Split' },
];

const PRIMARY_GOALS = [
  { id: 'STRENGTH', label: 'Strength' },
  { id: 'HYPERTROPHY', label: 'Muscle Growth' },
  { id: 'ENDURANCE', label: 'Endurance & Work Capacity' },
  { id: 'HEALTH', label: 'General Fitness' },
];

export const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const {
    clerkUser,
    backendUser,
    role: authRole,
    refetchProfile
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

  const [editForm, setEditForm] = useState({
    displayName: '',
    bio: '',
    role: 'ATHLETE',
    isCoach: false,
    gymAffiliation: '',
    gymLocation: '',
    coachSpecialty: '',
    coachBio: '',
    coachingExperienceYears: 0,
    height: '',
    weight: '',
    targetWeight: '',
    bodyFatPercentage: '',
    gender: '',
    age: '',
    primaryGoal: 'STRENGTH',
    trainingSplit: 'PUSH_PULL_LEGS',
    trainingDaysPerWeek: 4,
    activityLevel: 'MODERATE',
    dietaryPreference: 'STANDARD',
    dailyCalorieTarget: '',
    dailyWaterTargetLiters: '',
    equipmentAccess: ['BARBELL', 'DUMBBELLS', 'BODYWEIGHT'],
    injuriesOrLimitations: '',
    privacyVisibility: 'PRIVATE',
    preferredUnits: 'METRIC_KG',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  });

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
          const isCoachRole =
            profile.role === 'COACH' ||
            profile.isCoach ||
            authRole === 'COACH' ||
            authRole === 'ORGANIZER';

          setEditForm({
            displayName: profile.displayName || '',
            bio: profile.bio || '',
            role: isCoachRole ? 'COACH' : 'ATHLETE',
            isCoach: Boolean(isCoachRole),
            gymAffiliation: profile.gymAffiliation || '',
            gymLocation: profile.gymLocation || '',
            coachSpecialty: profile.coachSpecialty || '',
            coachBio: profile.coachBio || '',
            coachingExperienceYears: profile.coachingExperienceYears || 0,
            height: profile.height || '',
            weight: profile.weight || '',
            targetWeight: profile.targetWeight || '',
            bodyFatPercentage: profile.bodyFatPercentage || '',
            gender: profile.gender || '',
            age: profile.age || '',
            primaryGoal: profile.primaryGoal || 'STRENGTH',
            trainingSplit: profile.trainingSplit || 'PUSH_PULL_LEGS',
            trainingDaysPerWeek: profile.trainingDaysPerWeek || 4,
            activityLevel: profile.activityLevel || 'MODERATE',
            dietaryPreference: profile.dietaryPreference || 'STANDARD',
            dailyCalorieTarget: profile.dailyCalorieTarget || '',
            dailyWaterTargetLiters: profile.dailyWaterTargetLiters || '',
            equipmentAccess: Array.isArray(profile.equipmentAccess) ? profile.equipmentAccess : ['BODYWEIGHT'],
            injuriesOrLimitations: profile.injuriesOrLimitations || '',
            privacyVisibility: profile.privacyVisibility || 'PRIVATE',
            preferredUnits: profile.preferredUnits || 'METRIC_KG',
            timezone: profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          });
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

  const formatHeight = (cm) => {
    if (!cm) return '--';
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${cm} cm (${feet}'${inches}")`;
  };

  const calculateBMI = (weightKg, heightCm) => {
    if (!weightKg || !heightCm) return null;
    const heightM = heightCm / 100;
    const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
    let label = 'Normal';
    let color = 'rr-alert-success';
    if (bmi < 18.5) {
      label = 'Underweight';
      color = 'rr-alert-warn';
    } else if (bmi >= 25 && bmi < 30) {
      label = 'Athletic';
      color = 'rr-alert-info';
    } else if (bmi >= 30) {
      label = 'Heavyweight';
      color = 'rr-alert-danger';
    }
    return { bmi, label, color };
  };

  const bmiData = calculateBMI(profileData?.weight, profileData?.height);

  const isCoachUser =
    profileData?.role === 'COACH' ||
    profileData?.isCoach ||
    authRole === 'COACH' ||
    authRole === 'ORGANIZER' ||
    authRole === 'ADMIN';

  const inputClass =
    'w-full bg-input border border-line-strong focus:border-brand rounded-lg px-3.5 py-2.5 text-ink text-xs sm:text-sm outline-none transition-colors';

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

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Profile Header Card */}
        <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 shadow-[var(--shadow-card)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4 sm:gap-5">
              <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-surface-2 border-2 border-brand p-0.5 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={
                    profileData?.avatarUrl ||
                    clerkUser?.imageUrl ||
                    '/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png'
                  }
                  alt={profileData?.displayName || 'Profile avatar'}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-brand font-bold text-ink">
                    {profileData?.displayName || clerkUser?.fullName || 'Athlete'}
                  </h1>

                  {isCoachUser ? (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-medium rr-alert-danger flex items-center gap-1">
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
                      <Building2 className="w-3 h-3 text-brand" />
                      {profileData.gymAffiliation}
                    </span>
                  )}
                </div>

                {profileData?.bio && (
                  <p className="text-xs sm:text-sm text-ink-2 max-w-xl leading-relaxed">
                    {profileData.bio}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-ink font-semibold">
                    <Flame className="w-3.5 h-3.5 text-brand" />
                    <span className="text-brand-ink">
                      {profileData?.rankInfo?.name || profileData?.reaperRank?.replace('_', ' ') || 'Trainee'}
                    </span>
                    <span className="text-muted">·</span>
                    <span className="text-ink-2">
                      Level {profileData?.currentLevel || 1}
                    </span>
                  </div>

                  <span className="text-line-strong">|</span>

                  <span className="text-ink-2">
                    <strong className="text-ink font-semibold">{profileData?.totalXp || 0}</strong> XP
                  </span>

                  {profileData?.blood > 0 && (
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
                    onClick={() => setCreateModalOpen(true)}
                    className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Create competition</span>
                  </button>
                )}

                <button
                  onClick={() => setActiveTab(activeTab === 'edit' ? 'overview' : 'edit')}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-brand" />
                  <span>{activeTab === 'edit' ? 'View profile' : 'Edit profile'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 pt-5 border-t border-line">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-ink-2">
                Rank progress: {profileData?.rankInfo?.name || 'Trainee'}
              </span>
              <span className="text-ink font-mono font-semibold">
                {profileData?.levelProgress?.progressPercent || profileData?.rankInfo?.rankProgressPercent || 0}%
              </span>
            </div>
            <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    profileData?.levelProgress?.progressPercent || profileData?.rankInfo?.rankProgressPercent || 15
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Tabs */}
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

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-ink-2 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-brand" />
                  Body metrics
                </h2>
                {isOwner && (
                  <button
                    onClick={() => setActiveTab('edit')}
                    className="text-xs font-medium text-brand-ink hover:underline cursor-pointer"
                  >
                    Edit metrics
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">Weight</span>
                  <div className="text-lg font-mono font-bold text-ink">
                    {profileData?.weight ? `${profileData.weight} kg` : '--'}
                  </div>
                  <div className="text-xs font-mono text-muted">
                    {profileData?.weight ? `${Math.round(profileData.weight * 2.20462)} lbs` : 'Not set'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">Target weight</span>
                  <div className="text-lg font-mono font-bold text-ink">
                    {profileData?.targetWeight ? `${profileData.targetWeight} kg` : '--'}
                  </div>
                  <div className="text-xs font-mono text-brand-ink">
                    {profileData?.targetWeight && profileData?.weight
                      ? `${profileData.weight - profileData.targetWeight > 0 ? '-' : '+'}${Math.abs(
                          Math.round((profileData.weight - profileData.targetWeight) * 10) / 10
                        )} kg`
                      : 'Open'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">Height</span>
                  <div className="text-lg font-mono font-bold text-ink">
                    {profileData?.height ? `${profileData.height} cm` : '--'}
                  </div>
                  <div className="text-xs font-mono text-muted">
                    {profileData?.height ? formatHeight(profileData.height).split(' ')[1] : 'Not set'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">Body fat</span>
                  <div className="text-lg font-mono font-bold text-ink">
                    {profileData?.bodyFatPercentage ? `${profileData.bodyFatPercentage}%` : '--'}
                  </div>
                  <div className="text-xs text-muted">
                    {profileData?.bodyFatPercentage ? 'Recorded' : 'Optional'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">BMI</span>
                  <div className="text-lg font-mono font-bold text-ink">
                    {bmiData ? bmiData.bmi : '--'}
                  </div>
                  <div className="text-xs">
                    {bmiData ? (
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${bmiData.color}`}>
                        {bmiData.label}
                      </span>
                    ) : (
                      <span className="text-muted">Needs H+W</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
                  <span className="text-xs text-muted">Age</span>
                  <div className="text-lg font-mono font-bold text-ink truncate">
                    {profileData?.age ? `${profileData.age} yrs` : '--'}
                  </div>
                  <div className="text-xs text-muted truncate capitalize">
                    {profileData?.gender ? profileData.gender.toLowerCase().replaceAll('_', ' ') : 'Not set'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 sm:p-6 rounded-xl bg-surface border border-line space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-line">
                  <Dumbbell className="w-4 h-4 text-brand" />
                  <h3 className="font-brand font-bold text-sm text-ink">
                    Training preferences
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Goal</span>
                    <span className="font-semibold text-ink">{profileData?.primaryGoal || 'STRENGTH'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Split</span>
                    <span className="font-semibold text-ink">
                      {profileData?.trainingSplit?.replace(/_/g, ' ') || 'Push / Pull / Legs'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Frequency</span>
                    <span className="font-semibold text-ink">
                      {profileData?.trainingDaysPerWeek || 4} days / week
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Experience</span>
                    <span className="font-semibold text-ink">{profileData?.experienceLevel || 'INTERMEDIATE'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Calorie target</span>
                    <span className="font-semibold text-ink">
                      {profileData?.dailyCalorieTarget ? `${profileData.dailyCalorieTarget} kcal` : 'Auto'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted block mb-0.5">Water target</span>
                    <span className="font-semibold text-ink">
                      {profileData?.dailyWaterTargetLiters ? `${profileData.dailyWaterTargetLiters} L` : '3.0 L'}
                    </span>
                  </div>
                </div>

                {profileData?.injuriesOrLimitations && (
                  <div className="p-3 rounded-lg rr-alert-warn text-xs">
                    <span className="font-semibold block mb-0.5">Notes / limitations</span>
                    <p>{profileData.injuriesOrLimitations}</p>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 rounded-xl bg-surface border border-line space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-line">
                  <Building2 className="w-4 h-4 text-brand" />
                  <h3 className="font-brand font-bold text-sm text-ink">
                    Gym &amp; equipment
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-line">
                    <div>
                      <span className="text-xs text-muted block">Gym</span>
                      <span className="text-sm font-semibold text-ink">
                        {profileData?.gymAffiliation || 'Home / Independent'}
                      </span>
                    </div>
                    {profileData?.gymLocation && (
                      <span className="text-xs text-ink-2 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-brand" />
                        {profileData.gymLocation}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs text-muted block mb-2">Available equipment</span>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(profileData?.equipmentAccess) && profileData.equipmentAccess.length > 0 ? (
                        profileData.equipmentAccess.map((item) => (
                          <span
                            key={item}
                            className="px-2.5 py-1 rounded-md bg-surface-2 border border-line text-xs text-ink-2"
                          >
                            {item.replace(/_/g, ' ')}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted">Barbell &amp; Dumbbells</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1">
                    <span className="text-xs text-muted block mb-1">Profile visibility</span>
                    <span className="text-xs text-ink-2 flex items-center gap-1.5">
                      {profileData?.privacyVisibility === 'PUBLIC' ? (
                        <>
                          <Globe className="w-3.5 h-3.5 text-emerald-500" />
                          Public profile
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-brand" />
                          Private profile
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COACH & EVENTS */}
        {activeTab === 'coach' && (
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
                          <h2 className="text-lg font-brand font-bold text-ink">
                            Coach Account
                          </h2>
                          <span className="px-2 py-0.5 rr-alert-success text-xs font-medium rounded-md">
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
                        onClick={() => setCreateModalOpen(true)}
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
                      <h3 className="text-base font-brand font-bold text-ink flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-brand" />
                        Hosted competitions
                      </h3>
                      <p className="text-xs text-ink-2">
                        Events you created.
                      </p>
                    </div>

                    <button
                      onClick={() => navigate('/competitions')}
                      className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
                    >
                      <span>View all events</span>
                      <ArrowRight className="w-3.5 h-3.5 text-brand" />
                    </button>
                  </div>

                  {hostedArenas.length === 0 ? (
                    <div className="p-8 rounded-xl bg-surface border border-line text-center space-y-3">
                      <h4 className="font-brand font-bold text-ink text-base">
                        No events hosted yet
                      </h4>
                      <p className="text-xs text-ink-2 max-w-md mx-auto">
                        Create an open or private competition for your gym members.
                      </p>
                      {isOwner && (
                        <button
                          onClick={() => setCreateModalOpen(true)}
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
                              <h4 className="text-base font-brand font-bold text-ink">
                                {arena.title || arena.name}
                              </h4>
                            </div>
                            <button
                              onClick={() => navigate(`/competitions/${arena._id}`)}
                              className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-brand text-ink-2 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-ink-2 line-clamp-2 leading-relaxed">
                            {arena.description}
                          </p>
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
                  <h3 className="text-lg font-brand font-bold text-ink">
                    Coach account mode
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                    If you run a gym or coach athletes, switch to Coach mode to host private competitions and review video submissions.
                  </p>
                </div>

                {isOwner && (
                  <button
                    onClick={() => {
                      setEditForm((prev) => ({
                        ...prev,
                        role: 'COACH',
                        isCoach: true,
                      }));
                      setActiveTab('edit');
                    }}
                    className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Switch to Coach mode</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PERSONAL RECORDS */}
        {activeTab === 'records' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-brand font-bold text-ink flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-brand" />
                  Personal records
                </h3>
                <p className="text-xs text-ink-2">
                  Best estimated 1RMs and benchmark sets across your logged workouts.
                </p>
              </div>
              <button
                onClick={() => navigate('/workouts')}
                className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
              >
                <span>Workouts</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand" />
              </button>
            </div>

            {personalRecords.length === 0 ? (
              <div className="p-8 rounded-xl bg-surface border border-line text-center space-y-3">
                <Dumbbell className="w-8 h-8 text-muted mx-auto" />
                <h4 className="font-brand font-bold text-ink text-base">No records yet</h4>
                <p className="text-xs text-ink-2 max-w-sm mx-auto">
                  Complete a workout to start tracking your personal records.
                </p>
                <button
                  onClick={() => navigate('/workouts')}
                  className="px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Go to workouts
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {personalRecords.map((rec) => (
                  <div
                    key={rec._id || rec.exerciseId}
                    className="p-4 sm:p-5 rounded-xl bg-surface border border-line space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-ink">
                        {rec.metricType ? rec.metricType.replace('_', ' ') : 'Max 1RM'}
                      </span>
                      <span className="text-xs font-mono text-muted">
                        {rec.achievedAt ? new Date(rec.achievedAt).toLocaleDateString() : ''}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-ink">
                      {rec.exerciseName || rec.exerciseId?.canonicalName || 'Exercise'}
                    </h4>

                    <div className="flex items-baseline gap-2 pt-2 border-t border-line">
                      <span className="text-xl font-mono font-bold text-ink">
                        {rec.metricValue} {rec.unit || 'kg'}
                      </span>
                      {rec.metricValue && (
                        <span className="text-xs font-mono text-muted">
                          ({Math.round(rec.metricValue * 2.20462)} lbs)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EDIT DETAILS */}
        {activeTab === 'edit' && isOwner && (
          <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div>
                <h3 className="text-lg font-brand font-bold text-ink flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-brand" />
                  Edit profile
                </h3>
                <p className="text-xs text-ink-2 mt-0.5">
                  Update your stats, gym details, and training preferences.
                </p>
              </div>

              {saveSuccess && (
                <div className="px-3 py-1.5 rounded-lg rr-alert-success text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3.5 rounded-lg rr-alert-danger text-xs sm:text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-6 text-xs sm:text-sm">
              {/* Identity */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider">
                  1. Basic info
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-2 mb-1.5">
                      Display name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.displayName}
                      onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-2 mb-1.5">
                      Profile visibility
                    </label>
                    <select
                      value={editForm.privacyVisibility}
                      onChange={(e) => setEditForm({ ...editForm, privacyVisibility: e.target.value })}
                      className={inputClass}
                    >
                      <option value="PUBLIC">Public (leaderboards &amp; community)</option>
                      <option value="PRIVATE">Private (only you)</option>
                      <option value="FRIENDS_ONLY">Friends only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1.5">
                    Bio
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    className={`${inputClass} resize-none`}
                    placeholder="Short bio or training focus..."
                  />
                </div>
              </div>

              {/* Role & Gym */}
              <div className="space-y-4 pt-4 border-t border-line">
                <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  2. Role &amp; gym
                </h4>

                <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-3">
                  <label className="block text-xs font-medium text-ink-2">
                    Account type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, role: 'ATHLETE', isCoach: false })}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                        editForm.role === 'ATHLETE'
                          ? 'bg-surface border-line-strong text-ink font-semibold'
                          : 'bg-app border-line text-ink-2'
                      }`}
                    >
                      <div className="text-xs font-semibold text-ink mb-0.5">Athlete</div>
                      <div className="text-xs text-muted">Log workouts and enter competitions.</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, role: 'COACH', isCoach: true })}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                        editForm.role === 'COACH'
                          ? 'bg-surface border-brand text-ink font-semibold'
                          : 'bg-app border-line text-ink-2'
                      }`}
                    >
                      <div className="text-xs font-semibold text-brand-ink mb-0.5 flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        Coach / Organizer
                      </div>
                      <div className="text-xs text-muted">Host competitions and review lift videos.</div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-2 mb-1.5">
                      Gym name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Gold's Gym"
                      value={editForm.gymAffiliation}
                      onChange={(e) => setEditForm({ ...editForm, gymAffiliation: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-2 mb-1.5">
                      City / Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Bengaluru"
                      value={editForm.gymLocation}
                      onChange={(e) => setEditForm({ ...editForm, gymLocation: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                {editForm.role === 'COACH' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-medium text-ink-2 mb-1.5">
                        Coaching specialty
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Powerlifting, Hypertrophy"
                        value={editForm.coachSpecialty}
                        onChange={(e) => setEditForm({ ...editForm, coachSpecialty: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink-2 mb-1.5">
                        Years coaching
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={editForm.coachingExperienceYears}
                        onChange={(e) => setEditForm({ ...editForm, coachingExperienceYears: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-ink-2 mb-1.5">
                        Coaching bio &amp; credentials
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Certifications, coaching background..."
                        value={editForm.coachBio}
                        onChange={(e) => setEditForm({ ...editForm, coachBio: e.target.value })}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Body metrics */}
              <div className="space-y-4 pt-4 border-t border-line">
                <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  3. Body metrics
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Weight (kg)</label>
                    <input type="number" step="0.1" min={30} max={400} placeholder="75" value={editForm.weight} onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Target (kg)</label>
                    <input type="number" step="0.1" min={30} max={400} placeholder="78" value={editForm.targetWeight} onChange={(e) => setEditForm({ ...editForm, targetWeight: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Height (cm)</label>
                    <input type="number" min={80} max={260} placeholder="175" value={editForm.height} onChange={(e) => setEditForm({ ...editForm, height: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Body fat %</label>
                    <input type="number" step="0.1" min={3} max={60} placeholder="15" value={editForm.bodyFatPercentage} onChange={(e) => setEditForm({ ...editForm, bodyFatPercentage: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Age</label>
                    <input type="number" min={12} max={110} placeholder="25" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Gender</label>
                    <select value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} className={inputClass}>
                      <option value="">Select...</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                      <option value="PREFER_NOT_TO_SAY">Private</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Training preferences */}
              <div className="space-y-4 pt-4 border-t border-line">
                <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5" />
                  4. Training &amp; targets
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Goal</label>
                    <select value={editForm.primaryGoal} onChange={(e) => setEditForm({ ...editForm, primaryGoal: e.target.value })} className={inputClass}>
                      {PRIMARY_GOALS.map((g) => (
                        <option key={g.id} value={g.id}>{g.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Split</label>
                    <select value={editForm.trainingSplit} onChange={(e) => setEditForm({ ...editForm, trainingSplit: e.target.value })} className={inputClass}>
                      {TRAINING_SPLITS.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-ink-2 mb-1">
                      Days per week ({editForm.trainingDaysPerWeek})
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={7}
                      value={editForm.trainingDaysPerWeek}
                      onChange={(e) => setEditForm({ ...editForm, trainingDaysPerWeek: e.target.value })}
                      className="w-full accent-red-600 cursor-pointer mt-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Daily calorie target (kcal)</label>
                    <input type="number" placeholder="e.g. 2400" value={editForm.dailyCalorieTarget} onChange={(e) => setEditForm({ ...editForm, dailyCalorieTarget: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Daily water target (L)</label>
                    <input type="number" step="0.1" placeholder="e.g. 3.0" value={editForm.dailyWaterTargetLiters} onChange={(e) => setEditForm({ ...editForm, dailyWaterTargetLiters: e.target.value })} className={inputClass} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-ink-2 mb-2">Available equipment</label>
                  <div className="flex flex-wrap gap-2">
                    {EQUIPMENT_OPTIONS.map((eq) => {
                      const selected = editForm.equipmentAccess.includes(eq.id);
                      return (
                        <button
                          type="button"
                          key={eq.id}
                          onClick={() => {
                            setEditForm((prev) => ({
                              ...prev,
                              equipmentAccess: selected
                                ? prev.equipmentAccess.filter((id) => id !== eq.id)
                                : [...prev.equipmentAccess, eq.id],
                            }));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            selected
                              ? 'bg-brand text-white'
                              : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                          }`}
                        >
                          {eq.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-ink-2 mb-1">Injuries or limitations</label>
                  <input
                    type="text"
                    placeholder="Optional notes..."
                    value={editForm.injuriesOrLimitations}
                    onChange={(e) => setEditForm({ ...editForm, injuriesOrLimitations: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Timezone & Units */}
              <div className="space-y-4 pt-4 border-t border-line">
                <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  5. Timezone &amp; units
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Timezone</label>
                    <input
                      type="text"
                      placeholder="e.g. Asia/Kolkata"
                      value={editForm.timezone}
                      onChange={(e) => setEditForm({ ...editForm, timezone: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                    <span className="text-xs text-muted mt-1 block">
                      Device timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs text-ink-2 mb-1">Units</label>
                    <select
                      value={editForm.preferredUnits}
                      onChange={(e) => setEditForm({ ...editForm, preferredUnits: e.target.value })}
                      className={inputClass}
                    >
                      <option value="METRIC_KG">Metric (kg, cm)</option>
                      <option value="IMPERIAL_LBS">Imperial (lbs, in)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-line flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="px-4 py-2 rounded-lg border border-line text-ink-2 hover:text-ink text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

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
    </div>
  );
};

export default ProfilePage;
