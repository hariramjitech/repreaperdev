import React, { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { profileService, routineService } from '../../../services/api';
import {
  Flame,
  Dumbbell,
  Target,
  Calendar,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  Zap
} from 'lucide-react';

const GOALS = [
  {
    id: 'STRENGTH',
    title: 'Raw Strength',
    subtitle: 'Overload heavy compound lifts (Squat, Bench, Deadlift, Press)',
    icon: Dumbbell,
  },
  {
    id: 'HYPERTROPHY',
    title: 'Muscle Hypertrophy',
    subtitle: 'High training volume for maximum muscle mass and density',
    icon: Flame,
  },
  {
    id: 'ENDURANCE',
    title: 'Work Capacity',
    subtitle: 'Conditioning, high-density circuits, and stamina building',
    icon: Zap,
  },
  {
    id: 'HEALTH',
    title: 'Functional Longevity',
    subtitle: 'Mobility, joint integrity, and sustainable everyday fitness',
    icon: Shield,
  },
];

const EXPERIENCE_LEVELS = [
  {
    id: 'BEGINNER',
    title: 'Beginner (< 1 Year)',
    description: 'Learning core exercises and building a consistent weekly gym routine.',
  },
  {
    id: 'INTERMEDIATE',
    title: 'Intermediate (1 – 3 Years)',
    description: 'Comfortable with progressive overload, RPE, and compound lifts.',
  },
  {
    id: 'ADVANCED',
    title: 'Advanced (3+ Years)',
    description: 'Experienced lifter managing volume, fatigue, and specific strength targets.',
  },
];

const EQUIPMENT_OPTIONS = [
  { id: 'BODYWEIGHT', label: 'Bodyweight / Calisthenics' },
  { id: 'DUMBBELLS', label: 'Dumbbells' },
  { id: 'BARBELL', label: 'Barbell & Plates' },
  { id: 'CABLES', label: 'Cable Station' },
  { id: 'MACHINES', label: 'Gym Resistance Machines' },
  { id: 'PULL_UP_BAR', label: 'Pull-up Bar' },
  { id: 'FULL_GYM', label: 'Full Commercial Gym' },
];

export const OnboardingPage = () => {
  const { profile, refetchProfile } = useAuthContext();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    primaryGoal: 'STRENGTH',
    experienceLevel: 'BEGINNER',
    equipmentAccess: ['BODYWEIGHT', 'BARBELL', 'DUMBBELLS'],
    trainingDaysPerWeek: 4,
    preferredUnits: 'METRIC_KG',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const submitInProgress = useRef(false);

  const toggleEquipment = (id) => {
    setFormData((prev) => {
      const exists = prev.equipmentAccess.includes(id);
      if (exists) {
        if (prev.equipmentAccess.length === 1) return prev; // keep at least 1
        return { ...prev, equipmentAccess: prev.equipmentAccess.filter((e) => e !== id) };
      }
      return { ...prev, equipmentAccess: [...prev.equipmentAccess, id] };
    });
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep((s) => s + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep((s) => s - 1);
    }
  };

  const handleSubmit = async () => {
    if (profile?.isOnboardingCompleted) {
      navigate('/dashboard', { replace: true });
      return;
    }
    if (submitInProgress.current) return;

    submitInProgress.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // 1. Complete profile onboarding on backend
      await profileService.completeOnboarding({
        displayName: formData.displayName.trim() || undefined,
        primaryGoal: formData.primaryGoal,
        experienceLevel: formData.experienceLevel,
        equipmentAccess: formData.equipmentAccess,
        trainingDaysPerWeek: formData.trainingDaysPerWeek,
        preferredUnits: formData.preferredUnits,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      });

      // 2. Auto-generate recommended initial routine template
      try {
        await routineService.generate({
          daysPerWeek: formData.trainingDaysPerWeek,
          primaryGoal: formData.primaryGoal,
        });
      } catch (genErr) {
        console.warn('[Onboarding] Auto routine generation skipped:', genErr.message);
      }

      // 3. Refresh context and navigate to dashboard
      await refetchProfile();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error('[Onboarding Error]:', err);
      setErrorMessage(err.message || 'Failed to complete onboarding. Please try again.');
    } finally {
      submitInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  if (profile?.isOnboardingCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white flex flex-col justify-center items-center px-4 sm:px-6 py-8 sm:py-12 pb-28 relative overflow-hidden font-sans">
      <div className="w-full max-w-2xl relative z-10 space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-[#1F1F1F] border border-[#2E2E2E] text-xs font-semibold uppercase tracking-wider text-[#E10600] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Step {step} of {totalSteps}</span>
          </div>
          <h1 className="font-brand text-2xl sm:text-4xl font-bold tracking-tight text-white uppercase">
            Configure your <span className="text-[#E10600]">profile</span>
          </h1>
          <p className="text-sm text-neutral-400 mt-2 max-w-md mx-auto leading-relaxed">
            Set your training goal, equipment, and schedule so RepReaper can tailor your routines and progression.
          </p>
        </div>

        {/* Step Indicator Progress Bar */}
        <div className="w-full bg-[#1F1F1F] h-2 rounded-[4px] overflow-hidden border border-[#2E2E2E]">
          <div
            className="bg-[#E10600] h-full transition-all duration-300 ease-out"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="p-4 rounded-[8px] bg-red-950/40 border border-red-500/40 text-red-200 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Card Container */}
        <div className="p-5 sm:p-8 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] space-y-6">
          {/* STEP 1: PRIMARY FITNESS GOAL */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-[#E10600]" />
                What is your primary training goal?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {GOALS.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = formData.primaryGoal === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, primaryGoal: goal.id })}
                      className={`min-h-[96px] p-4 rounded-[8px] border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-[#E10600] bg-[#0B0B0B]'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] hover:border-[#424242]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className={`w-5 h-5 ${isSelected ? 'text-[#E10600]' : 'text-neutral-400'}`} />
                        {isSelected && <CheckCircle2 className="w-5 h-5 text-[#E10600]" />}
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm sm:text-base">{goal.title}</div>
                        <div className="text-xs text-neutral-400 mt-0.5 leading-relaxed">{goal.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: EXPERIENCE LEVEL */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-[#E10600]" />
                Select your lifting experience
              </h2>
              <div className="space-y-3 pt-1">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const isSelected = formData.experienceLevel === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, experienceLevel: exp.id })}
                      className={`w-full min-h-[64px] p-4 rounded-[8px] border text-left transition-colors flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'border-[#E10600] bg-[#0B0B0B]'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] hover:border-[#424242]'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-white text-sm sm:text-base">{exp.title}</div>
                        <div className="text-xs text-neutral-400 mt-0.5">{exp.description}</div>
                      </div>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-[#E10600] shrink-0 ml-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: EQUIPMENT ACCESS */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#E10600]" />
                  What equipment do you have access to?
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Select all that apply. RepReaper tailors routine recommendations and swaps to your gear.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {EQUIPMENT_OPTIONS.map((item) => {
                  const isChecked = formData.equipmentAccess.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleEquipment(item.id)}
                      className={`min-h-[48px] p-3.5 rounded-[8px] border text-left text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                        isChecked
                          ? 'border-[#E10600] bg-[#0B0B0B] text-white'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] text-neutral-400 hover:border-[#424242] hover:text-neutral-200'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isChecked && <CheckCircle2 className="w-4 h-4 text-[#E10600]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: FREQUENCY, UNITS & ATHLETE HANDLE */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#E10600]" />
                  Weekly schedule &amp; athlete handle
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Final details to configure your weekly consistency target.
                </p>
              </div>

              {/* Training Days Stepper */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Workouts per week ({formData.trainingDaysPerWeek} days)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setFormData({ ...formData, trainingDaysPerWeek: days })}
                      className={`min-h-[44px] py-2.5 rounded-[8px] border text-center font-semibold text-sm transition-colors cursor-pointer tabular-nums ${
                        formData.trainingDaysPerWeek === days
                          ? 'border-[#E10600] bg-[#E10600] text-white'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] text-neutral-400 hover:border-[#424242] hover:text-white'
                      }`}
                    >
                      {days}d
                    </button>
                  ))}
                </div>
              </div>

              {/* Units Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Preferred weight units
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:gap-3">
                  {[
                    { id: 'METRIC_KG', label: 'Metric (Kilograms - kg)' },
                    { id: 'IMPERIAL_LBS', label: 'Imperial (Pounds - lbs)' },
                  ].map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, preferredUnits: unit.id })}
                      className={`min-h-[48px] p-3 rounded-[8px] border text-center text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        formData.preferredUnits === unit.id
                          ? 'border-[#E10600] bg-[#0B0B0B] text-white'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] text-neutral-400 hover:border-[#424242] hover:text-white'
                      }`}
                    >
                      {unit.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display Name Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Athlete handle / display name
                </label>
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="e.g. IronReaper_07"
                  maxLength={50}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[#0B0B0B] border border-[#2E2E2E] focus:border-[#E10600] rounded-[8px] text-white text-sm outline-none transition-colors"
                />
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between gap-3 pt-6 border-t border-[#2E2E2E]">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 1 || isSubmitting}
              className={`min-h-[44px] px-4 py-2.5 rounded-[8px] border border-[#2E2E2E] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                step === 1 || isSubmitting
                  ? 'opacity-35 cursor-not-allowed text-neutral-500'
                  : 'text-white hover:bg-[#292929]'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isSubmitting}
              className="min-h-[44px] px-6 py-2.5 rounded-[8px] bg-[#E10600] hover:bg-[#C40500] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving profile...</span>
                </>
              ) : step === totalSteps ? (
                <>
                  <span>Complete setup</span>
                  <Sparkles className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Next step</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;
