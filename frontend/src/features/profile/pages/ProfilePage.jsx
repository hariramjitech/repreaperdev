import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  profileService,
  competitionService,
  progressionService,
  workoutService
} from '../../../services/api';
import CreateCompetitionModal from '../../competitions/components/CreateCompetitionModal';
import {
  Shield,
  Trophy,
  Flame,
  Dumbbell,
  Scale,
  Ruler,
  Activity,
  Heart,
  Droplets,
  Calendar,
  Building2,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Award,
  Sparkles,
  Lock,
  Globe,
  Plus,
  ArrowRight,
  ExternalLink,
  Zap,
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
  { id: 'BRO_SPLIT', label: 'Body Part / Bro Split' },
  { id: 'POWERLIFTING_SPLIT', label: 'Powerlifting Periodization' },
  { id: 'CUSTOM', label: 'Custom Athletic Split' },
];

const PRIMARY_GOALS = [
  { id: 'STRENGTH', label: 'Pure Maximal Strength' },
  { id: 'HYPERTROPHY', label: 'Hypertrophy & Muscle Growth' },
  { id: 'ENDURANCE', label: 'Endurance & Work Capacity' },
  { id: 'HEALTH', label: 'General Health & Functional Longevity' },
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

  // Active Tab: 'overview' | 'coach' | 'records' | 'edit'
  const [activeTab, setActiveTab] = useState('overview');

  // Profile data state
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Arenas & Personal Records state
  const [hostedArenas, setHostedArenas] = useState([]);
  const [personalRecords, setPersonalRecords] = useState([]);
  const [loadingExtras, setLoadingExtras] = useState(false);

  // Modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Edit Form State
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

  // Load profile details
  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError(null);
        let res;
        if (isOwner) {
          res = await profileService.getMyProfile();
        } else {
          res = await profileService.getPublicProfile(userId);
        }
        const profile = res?.data?.profile || res?.profile || res?.data;
        setProfileData(profile);

        // Populate edit form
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
        setError(err?.message || 'Failed to load athlete profile');
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [userId, isOwner, authRole]);

  // Load Hosted Arenas (if coach) and Personal Records
  useEffect(() => {
    async function loadExtras() {
      if (!isOwner) return;
      try {
        setLoadingExtras(true);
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
          // Filter competitions organized by this user
          const myArenas = comps.filter((c) => {
            const orgId = c.organizerId?._id || c.organizerId;
            return orgId === backendUser?._id;
          });
          setHostedArenas(myArenas);
        }
      } catch (err) {
        console.warn('Could not load extra stats:', err);
      } finally {
        setLoadingExtras(false);
      }
    }

    if (profileData && isOwner) {
      loadExtras();
    }
  }, [profileData, isOwner, backendUser?._id]);

  // Handle Profile Update Form Submission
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
      setError(err?.message || 'Failed to update athlete profile');
    } finally {
      setSaving(false);
    }
  };

  // Helper: Format Height (cm and ft/in)
  const formatHeight = (cm) => {
    if (!cm) return '--';
    const totalInches = cm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${cm} cm (${feet}'${inches}")`;
  };

  // Helper: Calculate BMI
  const calculateBMI = (weightKg, heightCm) => {
    if (!weightKg || !heightCm) return null;
    const heightM = heightCm / 100;
    const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
    let label = 'Normal';
    let color = 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30';
    if (bmi < 18.5) {
      label = 'Underweight';
      color = 'text-amber-400 bg-amber-950/40 border-amber-500/30';
    } else if (bmi >= 25 && bmi < 30) {
      label = 'Athletic / Solid';
      color = 'text-blue-400 bg-blue-950/40 border-blue-500/30';
    } else if (bmi >= 30) {
      label = 'Heavy Lifter / Mass';
      color = 'text-purple-400 bg-purple-950/40 border-purple-500/30';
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-[#E10600] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-widest text-neutral-400 uppercase">
            Summoning Athlete Records...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* ===================== HERO PROFILE CARD ===================== */}
        <div className="relative bg-[#121212] border border-white/[0.08] rounded-3xl p-5 sm:p-8 overflow-hidden shadow-2xl">
          {/* Subtle Cyber Red Glow Backdrop */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-red-950/15 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Left: Avatar & Title info */}
            <div className="flex items-start sm:items-center gap-4 sm:gap-6">
              {/* Avatar with Glow Ring */}
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-black to-neutral-800 border-2 border-[#E10600] p-1 shadow-[0_0_20px_rgba(225,6,0,0.35)] flex items-center justify-center overflow-hidden">
                  <img
                    src={
                      profileData?.avatarUrl ||
                      clerkUser?.imageUrl ||
                      '/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png'
                    }
                    alt={profileData?.displayName || 'Athlete Avatar'}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                {/* Status Dot */}
                <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#E10600] border-2 border-[#121212] shadow-[0_0_8px_#E10600]" />
              </div>

              {/* Identity & Rank */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-3xl font-brand font-black text-white tracking-wide uppercase">
                    {profileData?.displayName || clerkUser?.fullName || 'Iron Athlete'}
                  </h1>

                  {/* Role Badge */}
                  {isCoachUser ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/40 uppercase tracking-wider flex items-center gap-1 shadow-[0_0_10px_rgba(225,6,0,0.2)]">
                      <Shield className="w-3 h-3 text-[#E10600]" />
                      Gym Coach & Arena Host
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/[0.08] text-neutral-300 border border-white/[0.1] uppercase tracking-wider">
                      Reaper Athlete
                    </span>
                  )}

                  {/* Gym Affiliation Pill */}
                  {profileData?.gymAffiliation && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-neutral-900 border border-white/[0.08] text-neutral-300 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-[#E10600]" />
                      {profileData.gymAffiliation}
                    </span>
                  )}
                </div>

                {/* Subtitle / Bio */}
                <p className="text-xs sm:text-sm text-neutral-400 max-w-xl leading-relaxed">
                  {profileData?.bio || 'Dedicated to maximum iron progression, calibrated volume, and arena glory.'}
                </p>

                {/* Rank & Level Strip */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-white font-bold">
                    <Flame className="w-3.5 h-3.5 text-[#E10600]" />
                    <span className="uppercase text-[#E10600]">
                      {profileData?.rankInfo?.name || profileData?.reaperRank?.replace('_', ' ') || 'Initiate'}
                    </span>
                    <span className="text-neutral-500">•</span>
                    <span className="text-neutral-300">
                      LVL {profileData?.currentLevel || 1}
                    </span>
                  </div>

                  <span className="text-neutral-600">|</span>

                  <span className="text-neutral-400">
                    <strong className="text-white font-bold">{profileData?.totalXp || 0}</strong> Total XP
                  </span>

                  {profileData?.blood > 0 && (
                    <>
                      <span className="text-neutral-600">|</span>
                      <span className="text-[#E10600] flex items-center gap-1">
                        <Droplets className="w-3 h-3 fill-current" />
                        Blood LVL {profileData?.bloodLevel || 1}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Quick Action Buttons */}
            {isOwner && (
              <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 w-full md:w-auto">
                {isCoachUser && (
                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(225,6,0,0.35)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Create Battle Arena</span>
                  </button>
                )}

                <button
                  onClick={() => setActiveTab(activeTab === 'edit' ? 'overview' : 'edit')}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-[#1C1C1C] hover:bg-[#252525] active:scale-95 text-white border border-white/[0.1] text-xs font-semibold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>{activeTab === 'edit' ? 'View Profile' : 'Edit Profile'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Level Progress Bar */}
          <div className="mt-6 pt-5 border-t border-white/[0.08]">
            <div className="flex items-center justify-between text-[11px] font-mono mb-2">
              <span className="text-neutral-400 uppercase tracking-wider">
                Rank Progression: {profileData?.rankInfo?.name || 'Initiate'}
              </span>
              <span className="text-white font-bold">
                {profileData?.levelProgress?.progressPercent || profileData?.rankInfo?.rankProgressPercent || 0}% Complete
              </span>
            </div>
            <div className="h-2 w-full bg-[#1A1A1A] rounded-full overflow-hidden border border-white/[0.06]">
              <div
                className="h-full bg-gradient-to-r from-[#7A0400] via-[#E10600] to-red-400 rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(225,6,0,0.5)]"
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

        {/* ===================== NAVIGATION TABS ===================== */}
        <div className="flex items-center gap-2 sm:gap-3 border-b border-white/[0.08] overflow-x-auto scroll-touch scrollbar-none pb-0.5">
          <button
            onClick={() => setActiveTab('overview')}
            className={`min-h-[44px] px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-[#E10600]" />
            <span>Overview & Biometrics</span>
          </button>

          <button
            onClick={() => setActiveTab('coach')}
            className={`min-h-[44px] px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
              activeTab === 'coach'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-[#E10600]" />
            <span>Coach & Battle Arena</span>
            {isCoachUser && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('records')}
            className={`min-h-[44px] px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
              activeTab === 'records'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
            <span>Personal Records</span>
          </button>

          {isOwner && (
            <button
              onClick={() => setActiveTab('edit')}
              className={`min-h-[44px] px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
                activeTab === 'edit'
                  ? 'border-[#E10600] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 text-[#E10600]" />
              <span>Edit Details</span>
            </button>
          )}
        </div>

        {/* ===================== TAB 1: OVERVIEW & BIOMETRICS ===================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
            {/* Top Biometrics Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#E10600]" />
                  Physical Biometrics & Body Metrics
                </h2>
                {isOwner && (
                  <button
                    onClick={() => setActiveTab('edit')}
                    className="text-[11px] font-mono text-[#E10600] hover:underline"
                  >
                    Update Metrics
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                {/* Weight Card */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Current Weight
                  </span>
                  <div className="text-lg sm:text-xl font-brand font-black text-white">
                    {profileData?.weight ? `${profileData.weight} kg` : '--'}
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400">
                    {profileData?.weight ? `${Math.round(profileData.weight * 2.20462)} lbs` : 'Not recorded'}
                  </div>
                </div>

                {/* Target Weight Card */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Target Weight
                  </span>
                  <div className="text-lg sm:text-xl font-brand font-black text-white">
                    {profileData?.targetWeight ? `${profileData.targetWeight} kg` : '--'}
                  </div>
                  <div className="text-[10px] font-mono text-[#E10600]">
                    {profileData?.targetWeight && profileData?.weight
                      ? `${(profileData.weight - profileData.targetWeight > 0 ? '-' : '+')}${Math.abs(
                          Math.round((profileData.weight - profileData.targetWeight) * 10) / 10
                        )} kg delta`
                      : 'Goal open'}
                  </div>
                </div>

                {/* Height Card */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Height
                  </span>
                  <div className="text-lg sm:text-xl font-brand font-black text-white">
                    {profileData?.height ? `${profileData.height} cm` : '--'}
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400">
                    {profileData?.height ? formatHeight(profileData.height).split(' ')[1] : 'Not recorded'}
                  </div>
                </div>

                {/* Body Fat % */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Body Fat Est.
                  </span>
                  <div className="text-lg sm:text-xl font-brand font-black text-white">
                    {profileData?.bodyFatPercentage ? `${profileData.bodyFatPercentage}%` : '--'}
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400">
                    {profileData?.bodyFatPercentage ? 'Calibrated' : 'Optional'}
                  </div>
                </div>

                {/* BMI Calculated */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Body Mass Index
                  </span>
                  <div className="text-lg sm:text-xl font-brand font-black text-white">
                    {bmiData ? bmiData.bmi : '--'}
                  </div>
                  <div className="text-[10px] font-mono">
                    {bmiData ? (
                      <span className={`px-1.5 py-0.2 rounded text-[9px] border ${bmiData.color}`}>
                        {bmiData.label}
                      </span>
                    ) : (
                      'Calculates with H+W'
                    )}
                  </div>
                </div>

                {/* Age & Gender */}
                <div className="p-4 rounded-2xl bg-[#141414] border border-white/[0.08] space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 tracking-wider">
                    Demographics
                  </span>
                  <div className="text-base sm:text-lg font-brand font-bold text-white truncate">
                    {profileData?.age ? `${profileData.age} yrs` : '--'}
                  </div>
                  <div className="text-[10px] font-mono text-neutral-400 truncate capitalize">
                    {profileData?.gender ? profileData.gender.toLowerCase() : 'Unspecified'}
                  </div>
                </div>
              </div>
            </div>

            {/* Training Blueprint & Facility */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Training Blueprint */}
              <div className="p-6 rounded-3xl bg-[#141414] border border-white/[0.08] space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-white/[0.06]">
                  <Dumbbell className="w-4 h-4 text-[#E10600]" />
                  <h3 className="font-brand font-bold text-sm uppercase tracking-wider text-white">
                    Training Blueprint & Schedule
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Primary Objective
                    </span>
                    <span className="font-bold text-white uppercase tracking-wide">
                      {profileData?.primaryGoal || 'STRENGTH'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Training Split
                    </span>
                    <span className="font-bold text-white">
                      {profileData?.trainingSplit?.replace(/_/g, ' ') || 'Push / Pull / Legs'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Weekly Frequency
                    </span>
                    <span className="font-bold text-white">
                      {profileData?.trainingDaysPerWeek || 4} Days / Week
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Experience Tier
                    </span>
                    <span className="font-bold text-white uppercase">
                      {profileData?.experienceLevel || 'INTERMEDIATE'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Daily Calorie Target
                    </span>
                    <span className="font-bold text-white">
                      {profileData?.dailyCalorieTarget ? `${profileData.dailyCalorieTarget} kcal` : 'Dynamic Pacing'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                      Daily Hydration
                    </span>
                    <span className="font-bold text-white">
                      {profileData?.dailyWaterTargetLiters
                        ? `${profileData.dailyWaterTargetLiters} Liters`
                        : '3.0+ Liters recommended'}
                    </span>
                  </div>
                </div>

                {profileData?.injuriesOrLimitations && (
                  <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/20 text-xs">
                    <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block mb-1">
                      Physical Restrictions / Recovery Notes
                    </span>
                    <p className="text-amber-200/90 leading-relaxed">
                      {profileData.injuriesOrLimitations}
                    </p>
                  </div>
                )}
              </div>

              {/* Card 2: Gym Facility & Equipment */}
              <div className="p-6 rounded-3xl bg-[#141414] border border-white/[0.08] space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-white/[0.06]">
                  <Building2 className="w-4 h-4 text-[#E10600]" />
                  <h3 className="font-brand font-bold text-sm uppercase tracking-wider text-white">
                    Gym Facility & Iron Arsenal
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#1A1A1A] border border-white/[0.05]">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block">
                        Home Gym / Affiliated Facility
                      </span>
                      <span className="text-sm font-brand font-bold text-white">
                        {profileData?.gymAffiliation || 'Independent / Home Gym'}
                      </span>
                    </div>
                    {profileData?.gymLocation && (
                      <span className="text-[11px] font-mono text-neutral-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#E10600]" />
                        {profileData.gymLocation}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-2">
                      Available Equipment Types
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(profileData?.equipmentAccess) && profileData.equipmentAccess.length > 0 ? (
                        profileData.equipmentAccess.map((item) => (
                          <span
                            key={item}
                            className="px-2.5 py-1 rounded-xl bg-[#202020] border border-white/[0.08] text-[11px] font-mono text-neutral-300"
                          >
                            {item.replace(/_/g, ' ')}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-neutral-500">Standard Barbell & Dumbbells</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-2">
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                      Account Privacy Status
                    </span>
                    <span className="text-xs text-neutral-300 flex items-center gap-1.5">
                      {profileData?.privacyVisibility === 'PUBLIC' ? (
                        <>
                          <Globe className="w-3.5 h-3.5 text-emerald-400" />
                          Public Athlete Profile
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-[#E10600]" />
                          Private Profile (Shielded from strangers)
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: COACH COMMAND & BATTLE ARENA ===================== */}
        {activeTab === 'coach' && (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
            {isCoachUser ? (
              <>
                {/* Coach Banner */}
                <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-950/40 via-[#181818] to-[#121212] border border-[#E10600]/30 shadow-2xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-[#E10600] flex items-center justify-center text-white shadow-[0_0_20px_rgba(225,6,0,0.5)]">
                        <Shield className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg sm:text-2xl font-brand font-black text-white uppercase tracking-wide">
                            Gym Coach & Arena Commander
                          </h2>
                          <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold rounded-full uppercase">
                            Authorized Organizer
                          </span>
                        </div>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {profileData?.gymAffiliation
                            ? `Head Coach at ${profileData.gymAffiliation}`
                            : 'Certified Gym Coach & Tournament Director'}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <button
                        onClick={() => setCreateModalOpen(true)}
                        className="px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(225,6,0,0.4)] flex items-center justify-center gap-2 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Forge Battle Arena</span>
                      </button>
                    )}
                  </div>

                  {/* Coach Credentials & Specialties */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                        Coaching Specialty
                      </span>
                      <span className="text-sm font-bold text-white">
                        {profileData?.coachSpecialty || 'Strength & Conditioning / Powerlifting'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                        Experience in the Trenches
                      </span>
                      <span className="text-sm font-bold text-white">
                        {profileData?.coachingExperienceYears
                          ? `${profileData.coachingExperienceYears} Years Active Coaching`
                          : 'Veteran Practitioner'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-0.5">
                        Gym Homebase
                      </span>
                      <span className="text-sm font-bold text-white">
                        {profileData?.gymAffiliation || 'Independent Facility'}
                      </span>
                    </div>
                  </div>

                  {profileData?.coachBio && (
                    <div className="pt-2 text-xs text-neutral-300 leading-relaxed border-t border-white/[0.04]">
                      <span className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                        Coach Philosophy:
                      </span>
                      <p className="italic">{profileData.coachBio}</p>
                    </div>
                  )}
                </div>

                {/* Tournaments Created by this Coach */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-brand font-black uppercase tracking-wider text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-[#E10600]" />
                        Your Battle Arenas & Tournaments
                      </h3>
                      <p className="text-xs text-neutral-400">
                        Competitive tournaments launched and refereed under your jurisdiction.
                      </p>
                    </div>

                    <button
                      onClick={() => navigate('/competitions')}
                      className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1"
                    >
                      <span>Browse All Arenas</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E10600]" />
                    </button>
                  </div>

                  {hostedArenas.length === 0 ? (
                    <div className="p-8 rounded-3xl bg-[#141414] border border-white/[0.08] text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-red-950/30 border border-red-500/20 text-[#E10600] flex items-center justify-center mx-auto">
                        <Shield className="w-6 h-6" />
                      </div>
                      <h4 className="font-brand font-bold text-white text-base uppercase">
                        No Active Arenas Forged Yet
                      </h4>
                      <p className="text-xs text-neutral-400 max-w-md mx-auto">
                        As a gym coach, you have full authority to launch tournaments, set scoring engines, and challenge your members.
                      </p>
                      {isOwner && (
                        <button
                          onClick={() => setCreateModalOpen(true)}
                          className="px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(225,6,0,0.3)] inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Forge Your First Arena</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {hostedArenas.map((arena) => (
                        <div
                          key={arena._id}
                          className="p-5 rounded-3xl bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 transition-all space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider ${
                                    arena.status === 'ACTIVE'
                                      ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-white/[0.06] text-neutral-400'
                                  }`}
                                >
                                  {arena.status}
                                </span>
                                {arena.gymAffiliation && (
                                  <span className="text-[10px] font-mono text-neutral-400">
                                    {arena.gymAffiliation}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-base font-brand font-bold text-white">
                                {arena.title}
                              </h4>
                            </div>
                            <button
                              onClick={() => navigate(`/competitions/${arena._id}`)}
                              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-[#E10600] text-neutral-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                            {arena.description}
                          </p>

                          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-neutral-400">
                            <span>
                              Scoring: <strong className="text-white">{arena.scoringMode}</strong>
                            </span>
                            <span>
                              Athletes: <strong className="text-white">{arena.participantsCount || 0}</strong>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Non-Coach View: Promote Coach Mode */
              <div className="p-8 sm:p-12 rounded-3xl bg-[#141414] border border-white/[0.08] text-center space-y-4 max-w-2xl mx-auto shadow-2xl">
                <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#7A0400] to-[#E10600] flex items-center justify-center text-white mx-auto shadow-[0_0_25px_rgba(225,6,0,0.5)]">
                  <Shield className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-brand font-black text-white uppercase tracking-wide">
                    Gym Coach & Arena Commander Program
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-lg mx-auto">
                    Are you a gym owner, personal trainer, or strength coach? Switch to Coach Mode to create custom Battle Arenas, host private gym challenges, set verified rules, and crown tournament champions.
                  </p>
                </div>

                {isOwner && (
                  <div className="pt-2">
                    <button
                      onClick={() => {
                        setEditForm((prev) => ({
                          ...prev,
                          role: 'COACH',
                          isCoach: true,
                        }));
                        setActiveTab('edit');
                      }}
                      className="px-6 py-3 bg-[#E10600] hover:bg-[#C40500] active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(225,6,0,0.4)] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Register As Gym Coach Now</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 3: PERSONAL RECORDS ===================== */}
        {activeTab === 'records' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-brand font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#E10600]" />
                  Verified Personal Records & Benchmark Lifts
                </h3>
                <p className="text-xs text-neutral-400">
                  All-time peak performance milestones calibrated across your logged workout sets.
                </p>
              </div>

              <button
                onClick={() => navigate('/workouts')}
                className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1"
              >
                <span>Workout History</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#E10600]" />
              </button>
            </div>

            {personalRecords.length === 0 ? (
              <div className="p-8 rounded-3xl bg-[#141414] border border-white/[0.08] text-center space-y-3">
                <Dumbbell className="w-10 h-10 text-neutral-600 mx-auto" />
                <h4 className="font-brand font-bold text-white uppercase text-base">
                  No Personal Records Recorded Yet
                </h4>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                  Complete your first workout routine to record estimated 1RMs and benchmark strength metrics.
                </p>
                <button
                  onClick={() => navigate('/workouts')}
                  className="px-4 py-2 bg-[#E10600] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all"
                >
                  Start Workout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {personalRecords.map((rec) => (
                  <div
                    key={rec._id || rec.exerciseId}
                    className="p-4 sm:p-5 rounded-2xl bg-[#141414] border border-white/[0.08] hover:border-white/20 transition-all space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase text-[#E10600] font-bold">
                        {rec.metricType ? rec.metricType.replace('_', ' ') : 'MAX 1RM'}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-500">
                        {rec.achievedAt ? new Date(rec.achievedAt).toLocaleDateString() : ''}
                      </span>
                    </div>

                    <h4 className="text-sm font-brand font-bold text-white">
                      {rec.exerciseName || rec.exerciseId?.canonicalName || 'Benchmark Movement'}
                    </h4>

                    <div className="flex items-baseline gap-2 pt-1 border-t border-white/[0.06]">
                      <span className="text-xl font-brand font-black text-white">
                        {rec.metricValue} {rec.unit || 'kg'}
                      </span>
                      {rec.metricValue && (
                        <span className="text-xs font-mono text-neutral-400">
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

        {/* ===================== TAB 4: EDIT DETAILS ===================== */}
        {activeTab === 'edit' && isOwner && (
          <div className="bg-[#121212] border border-white/[0.08] rounded-3xl p-5 sm:p-8 space-y-6 shadow-2xl animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-lg font-brand font-black uppercase text-white tracking-wide flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#E10600]" />
                  Edit Athlete Profile & Settings
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Update your biometric stats, gym affiliation, coach authority, and workout parameters.
                </p>
              </div>

              {saveSuccess && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 animate-in fade-in">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Profile Synchronized!</span>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#E10600] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-6 text-xs sm:text-sm">
              {/* SECTION: Identity */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600]">
                  1. Athlete Identity & Bio
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.displayName}
                      onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Privacy Visibility
                    </label>
                    <select
                      value={editForm.privacyVisibility}
                      onChange={(e) => setEditForm({ ...editForm, privacyVisibility: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                    >
                      <option value="PUBLIC">Public (Visible to Community & Leaderboards)</option>
                      <option value="PRIVATE">Private (Restricted to Self)</option>
                      <option value="FRIENDS_ONLY">Friends Only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                    Bio / Athlete Creed (Max 500 characters)
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl p-3 text-white text-xs sm:text-sm outline-none resize-none"
                    placeholder="Tell the community about your strength journey..."
                  />
                </div>
              </div>

              {/* SECTION: Role & Coaching Authority */}
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  2. Role & Gym Coach Authority
                </h4>

                <div className="p-4 rounded-2xl bg-[#161616] border border-white/[0.08] space-y-3">
                  <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300">
                    Platform Role
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, role: 'ATHLETE', isCoach: false })}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        editForm.role === 'ATHLETE'
                          ? 'bg-white/[0.08] border-white/30 text-white font-bold'
                          : 'bg-[#1C1C1C] border-white/[0.06] text-neutral-400'
                      }`}
                    >
                      <div className="text-xs uppercase font-bold text-white mb-0.5">Reaper Athlete</div>
                      <div className="text-[10px] text-neutral-400">Log workouts, enter arena tournaments, climb ranks.</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, role: 'COACH', isCoach: true })}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        editForm.role === 'COACH'
                          ? 'bg-[#E10600]/15 border-[#E10600] text-white font-bold shadow-[0_0_12px_rgba(225,6,0,0.2)]'
                          : 'bg-[#1C1C1C] border-white/[0.06] text-neutral-400'
                      }`}
                    >
                      <div className="text-xs uppercase font-bold text-[#E10600] mb-0.5 flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        Gym Coach & Arena Commander
                      </div>
                      <div className="text-[10px] text-neutral-400">Authority to create battle arenas, organize gym tournaments, and review athlete lift submissions.</div>
                    </button>
                  </div>
                </div>

                {/* Gym & Coach Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#E10600]" />
                      Gym Name / Affiliation
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Metroflex Gym Austin"
                      value={editForm.gymAffiliation}
                      onChange={(e) => setEditForm({ ...editForm, gymAffiliation: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E10600]" />
                      Gym City / Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Austin, Texas"
                      value={editForm.gymLocation}
                      onChange={(e) => setEditForm({ ...editForm, gymLocation: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                    />
                  </div>
                </div>

                {editForm.role === 'COACH' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                        Coach Specialty
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Powerlifting, Hypertrophy, Strongman"
                        value={editForm.coachSpecialty}
                        onChange={(e) => setEditForm({ ...editForm, coachSpecialty: e.target.value })}
                        className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                        Coaching Experience (Years)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={editForm.coachingExperienceYears}
                        onChange={(e) => setEditForm({ ...editForm, coachingExperienceYears: e.target.value })}
                        className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                        Coach Credentials & Bio
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Certifications (e.g. CSCS, NASM, USAW), coaching philosophy, achievements..."
                        value={editForm.coachBio}
                        onChange={(e) => setEditForm({ ...editForm, coachBio: e.target.value })}
                        className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl p-3 text-white text-xs sm:text-sm outline-none resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION: Physical Biometrics */}
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600] flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  3. Physical Biometrics & Health Metrics
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Current Wt (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={30}
                      max={400}
                      placeholder="82.5"
                      value={editForm.weight}
                      onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Target Wt (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={30}
                      max={400}
                      placeholder="80.0"
                      value={editForm.targetWeight}
                      onChange={(e) => setEditForm({ ...editForm, targetWeight: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min={80}
                      max={260}
                      placeholder="180"
                      value={editForm.height}
                      onChange={(e) => setEditForm({ ...editForm, height: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Body Fat %
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={3}
                      max={60}
                      placeholder="14.0"
                      value={editForm.bodyFatPercentage}
                      onChange={(e) => setEditForm({ ...editForm, bodyFatPercentage: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min={12}
                      max={110}
                      placeholder="26"
                      value={editForm.age}
                      onChange={(e) => setEditForm({ ...editForm, age: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold uppercase text-neutral-300 mb-1">
                      Biological Sex
                    </label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-2.5 py-2 text-white text-xs outline-none"
                    >
                      <option value="">Select...</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                      <option value="PREFER_NOT_TO_SAY">Private</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION: Training Blueprint */}
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600] flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5" />
                  4. Training Program & Targets
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Primary Goal
                    </label>
                    <select
                      value={editForm.primaryGoal}
                      onChange={(e) => setEditForm({ ...editForm, primaryGoal: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    >
                      {PRIMARY_GOALS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Training Split
                    </label>
                    <select
                      value={editForm.trainingSplit}
                      onChange={(e) => setEditForm({ ...editForm, trainingSplit: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
                    >
                      {TRAINING_SPLITS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Training Days Per Week ({editForm.trainingDaysPerWeek} Days)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={7}
                      value={editForm.trainingDaysPerWeek}
                      onChange={(e) => setEditForm({ ...editForm, trainingDaysPerWeek: e.target.value })}
                      className="w-full accent-[#E10600] cursor-pointer mt-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Daily Calorie Target (kcal)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 2800"
                      value={editForm.dailyCalorieTarget}
                      onChange={(e) => setEditForm({ ...editForm, dailyCalorieTarget: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2 text-white text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Daily Water Target (Liters)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 3.5"
                      value={editForm.dailyWaterTargetLiters}
                      onChange={(e) => setEditForm({ ...editForm, dailyWaterTargetLiters: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2 text-white text-xs outline-none"
                    />
                  </div>
                </div>

                {/* Equipment Checkbox Chips */}
                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-2">
                    Available Equipment Access
                  </label>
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
                          className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#E10600] text-white font-bold shadow-[0_0_10px_rgba(225,6,0,0.4)]'
                              : 'bg-[#181818] border border-white/[0.08] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {eq.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                    Injuries, Soreness, or Physical Restrictions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mild lower back sensitivity, right rotator cuff precaution..."
                    value={editForm.injuriesOrLimitations}
                    onChange={(e) => setEditForm({ ...editForm, injuriesOrLimitations: e.target.value })}
                    className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs outline-none"
                  />
                </div>
              </div>

              {/* SECTION: Regional Timezone & Units */}
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#E10600] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  5. Regional Timezone & Units
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      IANA Timezone (Daily Caps & Routine Split Sync)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Asia/Kolkata, America/New_York, Europe/London"
                      value={editForm.timezone}
                      onChange={(e) => setEditForm({ ...editForm, timezone: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white text-xs font-mono outline-none"
                    />
                    <span className="text-[10px] text-neutral-400 mt-1 block">
                      Local device detected: {Intl.DateTimeFormat().resolvedOptions().timeZone}
                    </span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-neutral-300 mb-1.5">
                      Measurement System
                    </label>
                    <select
                      value={editForm.preferredUnits}
                      onChange={(e) => setEditForm({ ...editForm, preferredUnits: e.target.value })}
                      className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2.5 text-white text-xs outline-none"
                    >
                      <option value="METRIC_KG">Metric System (kg, cm)</option>
                      <option value="IMPERIAL_LBS">Imperial System (lbs, inches)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-6 border-t border-white/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="px-5 py-2.5 rounded-xl border border-white/10 text-neutral-400 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-2.5 bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(225,6,0,0.4)] transition-all cursor-pointer flex items-center gap-2 active:scale-95"
                >
                  {saving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save Profile Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Battle Arena Creation Modal */}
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
