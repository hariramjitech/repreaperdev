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
    accent: 'border-red-500/50 bg-red-950/20 text-red-400',
  },
  {
    id: 'HYPERTROPHY',
    title: 'Muscle Hypertrophy',
    subtitle: 'High training volume for maximum muscle mass and density',
    icon: Flame,
    accent: 'border-amber-500/50 bg-amber-950/20 text-amber-400',
  },
  {
    id: 'ENDURANCE',
    title: 'Work Capacity',
    subtitle: 'Conditioning, high-density circuits, and stamina building',
    icon: Zap,
    accent: 'border-emerald-500/50 bg-emerald-950/20 text-emerald-400',
  },
  {
    id: 'HEALTH',
    title: 'Functional Longevity',
    subtitle: 'Mobility, joint integrity, and sustainable everyday fitness',
    icon: Shield,
    accent: 'border-blue-500/50 bg-blue-950/20 text-blue-400',
  },
];

const EXPERIENCE_LEVELS = [
  {
    id: 'BEGINNER',
    title: 'Initiate (< 1 Year)',
    description: 'Learning motor patterns and building baseline gym consistency.',
  },
  {
    id: 'INTERMEDIATE',
    title: 'Adept (1 – 3 Years)',
    description: 'Familiar with linear progression, RPE, and solid compound form.',
  },
  {
    id: 'ADVANCED',
    title: 'Veteran (3+ Years)',
    description: 'High training age, managing fatigue, and targeting specific strength goals.',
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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] flex flex-col justify-center items-center px-3.5 sm:px-6 py-8 sm:py-12 pb-24 relative overflow-hidden">
      {/* Dark fantasy backdrop glow */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-[#E10600]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 bg-red-900/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10">
        {/* Header Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F1F1F] border border-[#2E2E2E] text-xs font-semibold uppercase tracking-widest text-[#E10600] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Crucible Protocol • Step {step} of {totalSteps}
          </div>
          <h1 className="font-brand text-2xl sm:text-3xl font-black tracking-wider text-white">
            FORGE YOUR <span className="text-[#E10600]">REAPER</span>
          </h1>
          <p className="text-sm text-[#A3A3A3] mt-2">
            Calibrate your physical parameters. RepReaper will sculpt your progression engine.
          </p>
        </div>

        {/* Step Indicator Progress Bar */}
        <div className="w-full bg-[#1F1F1F] h-1.5 rounded-full overflow-hidden mb-8 border border-[#2E2E2E]">
          <div
            className="bg-[#E10600] h-full transition-all duration-300 ease-out"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/50 text-red-300 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Card Container */}
        <div className="reaper-card p-6 sm:p-8 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] shadow-2xl">
          {/* STEP 1: PRIMARY FITNESS GOAL */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-[#E10600]" />
                What is your primary training ambition?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {GOALS.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = formData.primaryGoal === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, primaryGoal: goal.id })}
                      className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between touch-target ${
                        isSelected
                          ? 'border-[#E10600] bg-[#0B0B0B] shadow-lg shadow-red-950/30'
                          : 'border-[#2E2E2E] bg-[#1F1F1F] hover:border-[#424242]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className={`w-6 h-6 ${isSelected ? 'text-[#E10600]' : 'text-[#A3A3A3]'}`} />
                        {isSelected && <CheckCircle2 className="w-5 h-5 text-[#E10600]" />}
                      </div>
                      <div className="font-bold text-white text-base">{goal.title}</div>
                      <div className="text-xs text-[#A3A3A3] mt-1">{goal.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: EXPERIENCE LEVEL */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-[#E10600]" />
                Select your lifting experience
              </h2>
              <div className="space-y-3 pt-2">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const isSelected = formData.experienceLevel === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, experienceLevel: exp.id })}
                      className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between touch-target ${
                        isSelected
                          ? 'border-[#E10600] bg-[#0B0B0B] shadow-lg shadow-red-950/30'
                          : 'border-[#2E2E2E] bg-[#1F1F1F] hover:border-[#424242]'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-white text-sm sm:text-base">{exp.title}</div>
                        <div className="text-xs text-[#A3A3A3] mt-0.5">{exp.description}</div>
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
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#E10600]" />
                What training equipment do you have access to?
              </h2>
              <p className="text-xs text-[#A3A3A3]">
                Select all that apply. RepReaper tailors exercise recommendations and substitutions to your gear.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {EQUIPMENT_OPTIONS.map((item) => {
                  const isChecked = formData.equipmentAccess.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleEquipment(item.id)}
                      className={`p-3.5 rounded-xl border text-left text-sm font-semibold transition-all flex items-center justify-between touch-target ${
                        isChecked
                          ? 'border-[#E10600] bg-[#0B0B0B] text-white'
                          : 'border-[#2E2E2E] bg-[#1F1F1F] text-[#A3A3A3] hover:border-[#424242]'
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
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#E10600]" />
                  Weekly Schedule & Athlete Persona
                </h2>
                <p className="text-xs text-[#A3A3A3] mt-1">
                  Final details to configure your weekly consistency adherence target.
                </p>
              </div>

              {/* Training Days Stepper */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Workouts Per Week ({formData.trainingDaysPerWeek} Days)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setFormData({ ...formData, trainingDaysPerWeek: days })}
                      className={`py-3 rounded-xl border text-center font-bold text-sm touch-target transition-all ${
                        formData.trainingDaysPerWeek === days
                          ? 'border-[#E10600] bg-[#E10600] text-white shadow-md shadow-red-950/50'
                          : 'border-[#2E2E2E] bg-[#0B0B0B] text-[#A3A3A3] hover:border-[#424242]'
                      }`}
                    >
                      {days} Days
                    </button>
                  ))}
                </div>
              </div>

              {/* Units Selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Preferred Weight Units
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'METRIC_KG', label: 'Metric (Kilograms - kg)' },
                    { id: 'IMPERIAL_LBS', label: 'Imperial (Pounds - lbs)' },
                  ].map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, preferredUnits: unit.id })}
                      className={`p-3 rounded-xl border text-center text-xs font-bold touch-target transition-all ${
                        formData.preferredUnits === unit.id
                          ? 'border-[#E10600] bg-[#0B0B0B] text-white'
                          : 'border-[#2E2E2E] bg-[#1F1F1F] text-[#A3A3A3] hover:border-[#424242]'
                      }`}
                    >
                      {unit.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display Name Input */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Athlete Handle / Display Name
                </label>
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="e.g. IronReaper_07"
                  maxLength={50}
                  className="w-full px-4 py-3 bg-[#0B0B0B] border border-[#2E2E2E] focus:border-[#E10600] rounded-xl text-white text-sm outline-none transition-colors"
                />
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-8 border-t border-[#2E2E2E] mt-8">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 1 || isSubmitting}
              className={`px-4 py-2.5 rounded-xl border border-[#2E2E2E] text-xs font-semibold uppercase tracking-wider flex items-center gap-2 touch-target transition-colors ${
                step === 1 || isSubmitting
                  ? 'opacity-40 cursor-not-allowed text-[#A3A3A3]'
                  : 'text-white hover:bg-[#2E2E2E]'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 touch-target transition-all shadow-lg shadow-red-950/40"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Forging Profile...
                </>
              ) : step === totalSteps ? (
                <>
                  Enter Crucible
                  <Sparkles className="w-4 h-4" />
                </>
              ) : (
                <>
                  Next Step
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
