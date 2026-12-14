import React, { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { profileService, routineService } from '../../../services/api';
import { useExerciseMetadata } from '../../exercises/hooks/useExerciseMetadata';
import { resolveMetadataLabel } from '../../../utils/exerciseMetadata';
import {
  Flame,
  Dumbbell,
  Target,
  Calendar,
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
    title: 'Strength',
    subtitle: 'Increase squat, bench, deadlift, and overhead press numbers',
    icon: Dumbbell,
  },
  {
    id: 'HYPERTROPHY',
    title: 'Muscle growth',
    subtitle: 'Higher training volume for hypertrophy and size',
    icon: Flame,
  },
  {
    id: 'ENDURANCE',
    title: 'Endurance',
    subtitle: 'Work capacity, conditioning, and stamina',
    icon: Zap,
  },
  {
    id: 'HEALTH',
    title: 'General fitness',
    subtitle: 'Mobility, joint health, and consistent weekly movement',
    icon: Shield,
  },
];

const EXPERIENCE_LEVELS = [
  {
    id: 'BEGINNER',
    title: 'Beginner (under 1 year)',
    description: 'Learning basic exercises and building a weekly routine.',
  },
  {
    id: 'INTERMEDIATE',
    title: 'Intermediate (1 – 3 years)',
    description: 'Comfortable with compound lifts, RPE, and progressive overload.',
  },
  {
    id: 'ADVANCED',
    title: 'Advanced (3+ years)',
    description: 'Experienced lifter managing volume, fatigue, and strength targets.',
  },
];

export const OnboardingPage = () => {
  const { profile, refetchProfile } = useAuthContext();
  const navigate = useNavigate();
  const { equipmentTypes } = useExerciseMetadata();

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
        if (prev.equipmentAccess.length === 1) return prev;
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
      await profileService.completeOnboarding({
        displayName: formData.displayName.trim() || undefined,
        primaryGoal: formData.primaryGoal,
        experienceLevel: formData.experienceLevel,
        equipmentAccess: formData.equipmentAccess,
        trainingDaysPerWeek: formData.trainingDaysPerWeek,
        preferredUnits: formData.preferredUnits,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      });

      try {
        await routineService.generate({
          daysPerWeek: formData.trainingDaysPerWeek,
          primaryGoal: formData.primaryGoal,
        });
      } catch (genErr) {
        console.warn('[Onboarding] Auto routine generation skipped:', genErr.message);
      }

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

  const equipmentOptions = equipmentTypes.length > 0
    ? equipmentTypes
    : formData.equipmentAccess.map((value) => ({
        value,
        label: resolveMetadataLabel([], value),
      }));

  if (profile?.isOnboardingCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col justify-center items-center px-4 sm:px-6 py-8 sm:py-12 pb-28 font-sans">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <div className="text-xs font-medium text-brand mb-2">
            Step {step} of {totalSteps}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Set up your profile
          </h1>
          <p className="text-sm text-ink-2 mt-1.5 max-w-md mx-auto leading-relaxed">
            Choose your training goal, equipment, and weekly schedule.
          </p>
        </div>

        <div className="w-full bg-surface-2 h-1.5 rounded-full overflow-hidden border border-line">
          <div
            className="bg-brand h-full transition-all duration-300 ease-out"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl rr-alert-danger text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="p-5 sm:p-8 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                <Target className="w-5 h-5 text-brand" />
                <span>What is your main goal?</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GOALS.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = formData.primaryGoal === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, primaryGoal: goal.id })}
                      className={`min-h-[96px] p-4 rounded-xl border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-brand bg-surface-2'
                          : 'border-line bg-app hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className={`w-5 h-5 ${isSelected ? 'text-brand' : 'text-muted'}`} />
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-brand" />}
                      </div>
                      <div>
                        <div className="font-semibold text-ink text-sm sm:text-base">{goal.title}</div>
                        <div className="text-xs text-ink-2 mt-0.5 leading-relaxed">{goal.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-brand" />
                <span>Training experience</span>
              </h2>
              <div className="space-y-2.5">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const isSelected = formData.experienceLevel === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, experienceLevel: exp.id })}
                      className={`w-full min-h-[64px] p-4 rounded-xl border text-left transition-colors flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'border-brand bg-surface-2'
                          : 'border-line bg-app hover:border-line-strong'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-ink text-sm sm:text-base">{exp.title}</div>
                        <div className="text-xs text-ink-2 mt-0.5">{exp.description}</div>
                      </div>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-brand shrink-0 ml-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                  <Shield className="w-5 h-5 text-brand" />
                  <span>Available equipment</span>
                </h2>
                <p className="text-xs text-ink-2 mt-1">
                  Select everything you have access to so routine suggestions fit your setup.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {equipmentOptions.map((item) => {
                  const isChecked = formData.equipmentAccess.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => toggleEquipment(item.value)}
                      className={`min-h-[46px] p-3.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition-colors flex items-center justify-between cursor-pointer ${
                        isChecked
                          ? 'border-brand bg-surface-2 text-ink'
                          : 'border-line bg-app text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isChecked && <CheckCircle2 className="w-4 h-4 text-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-brand" />
                  <span>Schedule &amp; display name</span>
                </h2>
                <p className="text-xs text-ink-2 mt-1">
                  Set your weekly target and unit preference.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-2">
                  Workouts per week ({formData.trainingDaysPerWeek} days)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setFormData({ ...formData, trainingDaysPerWeek: days })}
                      className={`min-h-[44px] py-2 rounded-lg border text-center font-semibold text-sm transition-colors cursor-pointer tabular-nums ${
                        formData.trainingDaysPerWeek === days
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-app text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {days}d
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-2">
                  Weight units
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5">
                  {[
                    { id: 'METRIC_KG', label: 'Kilograms (kg)' },
                    { id: 'IMPERIAL_LBS', label: 'Pounds (lbs)' },
                  ].map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, preferredUnits: unit.id })}
                      className={`min-h-[46px] p-3 rounded-lg border text-center text-sm font-medium transition-colors cursor-pointer ${
                        formData.preferredUnits === unit.id
                          ? 'border-brand bg-surface-2 text-ink font-semibold'
                          : 'border-line bg-app text-ink-2 hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {unit.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-2">
                  Display name
                </label>
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="Your name or handle"
                  maxLength={50}
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-input border border-line-strong focus:border-brand rounded-lg text-ink text-sm outline-none transition-colors"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-5 border-t border-line">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 1 || isSubmitting}
              className={`min-h-[42px] px-4 py-2 rounded-lg border border-line text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                step === 1 || isSubmitting
                  ? 'opacity-40 cursor-not-allowed text-muted'
                  : 'text-ink hover:bg-surface-2'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isSubmitting}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : step === totalSteps ? (
                <>
                  <span>Finish setup</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Continue</span>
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
