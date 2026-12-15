import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Flame,
  Save,
  CheckCircle2,
  AlertCircle,
  Droplets,
  Utensils,
} from 'lucide-react';
import { nutritionService, profileService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { formatNumber } from '../../../utils/formatters';
import { getLocalDateKey } from '../utils/portionMeasure';

const GOAL_PRESETS = [
  {
    id: 'AGGRESSIVE_CUT',
    title: 'Aggressive Cut',
    subtitle: '-25% calorie deficit · high protein retention',
    calorieMultiplier: 0.75,
    proteinPerKg: 2.4,
    fatPerKg: 0.7,
  },
  {
    id: 'FAT_LOSS',
    title: 'Fat Loss',
    subtitle: '-20% steady deficit · sustainable cut',
    calorieMultiplier: 0.80,
    proteinPerKg: 2.2,
    fatPerKg: 0.75,
  },
  {
    id: 'MAINTENANCE',
    title: 'Recomp & Maintain',
    subtitle: '100% TDEE · build strength at current weight',
    calorieMultiplier: 1.0,
    proteinPerKg: 2.0,
    fatPerKg: 0.8,
  },
  {
    id: 'LEAN_BULK',
    title: 'Lean Hypertrophy',
    subtitle: '+12% clean surplus · steady muscle growth',
    calorieMultiplier: 1.12,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
  },
  {
    id: 'PERFORMANCE',
    title: 'High-Volume Surplus',
    subtitle: '+18% surplus · carb-fueled intense training',
    calorieMultiplier: 1.18,
    proteinPerKg: 1.9,
    fatPerKg: 0.85,
  },
];

const ACTIVITY_OPTIONS = [
  { value: 'SEDENTARY', label: 'Sedentary (Desk / little exercise)', factor: 1.2 },
  { value: 'LIGHT', label: 'Light (1–2 workouts/wk)', factor: 1.375 },
  { value: 'MODERATE', label: 'Moderate (3–5 workouts/wk)', factor: 1.55 },
  { value: 'VERY_ACTIVE', label: 'Very Active (6–7 workouts/wk)', factor: 1.725 },
  { value: 'EXTREME', label: 'Athlete / 2× daily training', factor: 1.9 },
];

const MEAL_SPLIT_GUIDE = [
  { label: 'Breakfast', pct: 0.22 },
  { label: 'Lunch', pct: 0.28 },
  { label: 'Pre-workout', pct: 0.15 },
  { label: 'Post-workout', pct: 0.20 },
  { label: 'Dinner', pct: 0.15 },
];

export function NutritionCalculatorPanel({
  selectedDate,
  currentTargets = null,
  onAppliedTargets,
}) {
  const { profile, refetchProfile } = useAuthContext();
  const [weightInput, setWeightInput] = useState(() => String(profile?.weight || 75));
  const [heightInput, setHeightInput] = useState(() => String(profile?.height || 175));
  const [ageInput, setAgeInput] = useState(() => String(profile?.age || 25));
  const [gender, setGender] = useState(() => profile?.gender || 'MALE');
  const [activityLevel, setActivityLevel] = useState(() => profile?.activityLevel || 'MODERATE');
  const [selectedGoal, setSelectedGoal] = useState('LEAN_BULK');
  const [proteinPerKg, setProteinPerKg] = useState(2.0);
  const [fatPerKg, setFatPerKg] = useState(0.85);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const weightKg = Math.max(30, Math.min(300, Number(weightInput) || 75));
  const heightCm = Math.max(110, Math.min(240, Number(heightInput) || 175));
  const age = Math.max(14, Math.min(99, Number(ageInput) || 25));

  const bmr = useMemo(() => {
    const sexAdj = gender === 'MALE' ? 5 : gender === 'FEMALE' ? -161 : -78;
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexAdj);
  }, [weightKg, heightCm, age, gender]);

  const activityFactor = useMemo(() => {
    return ACTIVITY_OPTIONS.find((a) => a.value === activityLevel)?.factor || 1.55;
  }, [activityLevel]);

  const tdee = useMemo(() => Math.round(bmr * activityFactor), [bmr, activityFactor]);

  const activePreset = useMemo(
    () => GOAL_PRESETS.find((g) => g.id === selectedGoal) || GOAL_PRESETS[3],
    [selectedGoal]
  );

  const handleSelectGoal = (preset) => {
    setSelectedGoal(preset.id);
    setProteinPerKg(preset.proteinPerKg);
    setFatPerKg(preset.fatPerKg);
  };

  const calibrated = useMemo(() => {
    const rawCalories = Math.max(1200, Math.round((tdee * activePreset.calorieMultiplier) / 25) * 25);
    const protein = Math.round(weightKg * proteinPerKg);
    const fat = Math.round(weightKg * fatPerKg);
    const remainingForCarbs = rawCalories - (protein * 4 + fat * 9);
    const carbs = Math.max(0, Math.round(remainingForCarbs / 4));
    const macroCalories = protein * 4 + carbs * 4 + fat * 9;
    const waterMl = Math.min(6000, Math.max(2200, Math.round((weightKg * 38) / 100) * 100));

    return {
      calories: Math.max(rawCalories, macroCalories),
      protein,
      carbs,
      fat,
      waterMl,
      proteinPct: Math.round(((protein * 4) / Math.max(1, macroCalories)) * 100),
      carbsPct: Math.round(((carbs * 4) / Math.max(1, macroCalories)) * 100),
      fatPct: Math.round(((fat * 9) / Math.max(1, macroCalories)) * 100),
    };
  }, [tdee, activePreset, weightKg, proteinPerKg, fatPerKg]);

  const handleApply = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const targetDate = selectedDate || getLocalDateKey(new Date());
      const res = await nutritionService.updateTargets({
        dateKey: targetDate,
        targets: {
          calories: calibrated.calories,
          protein: calibrated.protein,
          carbs: calibrated.carbs,
          fat: calibrated.fat,
          waterMl: calibrated.waterMl,
        },
      });
      await profileService.updateProfile({
        weight: weightKg,
        height: heightCm,
        age,
        gender,
        activityLevel,
        dailyCalorieTarget: calibrated.calories,
        dailyWaterTargetLiters: Math.round((calibrated.waterMl / 1000) * 10) / 10,
      }).catch(() => {});

      if (onAppliedTargets) onAppliedTargets(res);
      if (refetchProfile) refetchProfile();

      setFeedback({
        type: 'SUCCESS',
        text: `Applied ${formatNumber(calibrated.calories)} kcal (${calibrated.protein}P · ${calibrated.carbs}C · ${calibrated.fat}F) to your daily targets.`,
      });
    } catch (err) {
      setFeedback({
        type: 'ERROR',
        text: err?.message || 'Unable to save calculated targets.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'SUCCESS' ? 'rr-alert-success' : 'rr-alert-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'SUCCESS' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Biometric Inputs */}
      <section className="bg-surface border border-line rounded-xl p-5 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-brand" />
            <h2 className="text-base font-semibold text-ink">TDEE &amp; Macro Calculator</h2>
          </div>
          <span className="text-xs text-muted">Mifflin-St Jeor equation</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-2 block">Weight (kg)</span>
            <input
              type="number"
              min="30"
              max="300"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm font-semibold text-ink tabular-nums focus:outline-none focus:border-brand"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-2 block">Height (cm)</span>
            <input
              type="number"
              min="110"
              max="240"
              value={heightInput}
              onChange={(e) => setHeightInput(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm font-semibold text-ink tabular-nums focus:outline-none focus:border-brand"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-2 block">Age</span>
            <input
              type="number"
              min="14"
              max="99"
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm font-semibold text-ink tabular-nums focus:outline-none focus:border-brand"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-ink-2 block">Sex</span>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="space-y-1 text-xs col-span-2 sm:col-span-1">
            <span className="font-medium text-ink-2 block">Activity</span>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-2.5 text-xs text-ink focus:outline-none focus:border-brand"
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-lg bg-surface-2 border border-line">
            <div className="text-[11px] text-muted">Basal Metabolic Rate (BMR)</div>
            <div className="text-lg font-bold text-ink tabular-nums mt-0.5">{formatNumber(bmr)} kcal</div>
          </div>
          <div className="p-3.5 rounded-lg bg-surface-2 border border-line">
            <div className="text-[11px] text-muted">Maintenance (TDEE)</div>
            <div className="text-lg font-bold text-ink tabular-nums mt-0.5">{formatNumber(tdee)} kcal</div>
          </div>
          <div className="p-3.5 rounded-lg bg-surface-2 border border-line col-span-2 sm:col-span-1">
            <div className="text-[11px] text-muted">Current Active Target</div>
            <div className="text-lg font-bold text-brand-ink tabular-nums mt-0.5">
              {currentTargets?.calories ? `${formatNumber(currentTargets.calories)} kcal` : 'Not set'}
            </div>
          </div>
        </div>
      </section>

      {/* Goal & Macro Tuning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 space-y-4 shadow-[var(--shadow-card)]">
          <h3 className="text-sm font-semibold text-ink">1. Choose your goal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GOAL_PRESETS.map((preset) => {
              const active = selectedGoal === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectGoal(preset)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-brand'
                      : 'bg-surface-2/60 border-line hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-ink">{preset.title}</span>
                    <span className="text-[11px] font-mono font-bold text-brand-ink">
                      {preset.calorieMultiplier === 1
                        ? '0%'
                        : preset.calorieMultiplier > 1
                        ? `+${Math.round((preset.calorieMultiplier - 1) * 100)}%`
                        : `-${Math.round((1 - preset.calorieMultiplier) * 100)}%`}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted mt-1">{preset.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-line space-y-3">
            <h3 className="text-sm font-semibold text-ink">2. Fine-tune protein &amp; fat</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-ink-2 font-medium">Protein per kg</span>
                  <span className="font-mono font-bold text-ink tabular-nums">
                    {proteinPerKg.toFixed(1)} g/kg ({calibrated.protein}g)
                  </span>
                </div>
                <input
                  type="range"
                  min="1.4"
                  max="2.8"
                  step="0.1"
                  value={proteinPerKg}
                  onChange={(e) => setProteinPerKg(Number(e.target.value))}
                  className="w-full accent-brand cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-ink-2 font-medium">Fat per kg</span>
                  <span className="font-mono font-bold text-ink tabular-nums">
                    {fatPerKg.toFixed(2)} g/kg ({calibrated.fat}g)
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.3"
                  step="0.05"
                  value={fatPerKg}
                  onChange={(e) => setFatPerKg(Number(e.target.value))}
                  className="w-full accent-brand cursor-pointer"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted">
              Carbohydrates automatically fill remaining daily calories ({calibrated.carbs}g · {calibrated.carbsPct}% of intake).
            </p>
          </div>
        </section>

        {/* Computed Targets & Meal Split */}
        <section className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 flex flex-col justify-between space-y-4 shadow-[var(--shadow-card)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <div className="text-xs text-muted">Recommended daily plan</div>
                <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-0.5">
                  {formatNumber(calibrated.calories)} <span className="text-sm font-normal text-muted">kcal</span>
                </div>
              </div>
              <Flame className="w-6 h-6 text-brand" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="p-3 rounded-lg bg-surface-2 border border-line">
                <div className="text-[11px] text-muted">Protein ({calibrated.proteinPct}%)</div>
                <div className="text-base font-bold text-ink mt-0.5">{calibrated.protein}g</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-2 border border-line">
                <div className="text-[11px] text-muted">Carbs ({calibrated.carbsPct}%)</div>
                <div className="text-base font-bold text-ink mt-0.5">{calibrated.carbs}g</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-2 border border-line">
                <div className="text-[11px] text-muted">Fat ({calibrated.fatPct}%)</div>
                <div className="text-base font-bold text-ink mt-0.5">{calibrated.fat}g</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-surface-2 border border-line tabular-nums">
              <span className="flex items-center gap-1.5 text-ink-2">
                <Droplets className="w-3.5 h-3.5 text-brand" />
                Daily hydration target
              </span>
              <strong className="text-ink">{formatNumber(calibrated.waterMl)} ml</strong>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Utensils className="w-3 h-3" />
                <span>Suggested per-meal budget</span>
              </div>
              <div className="divide-y divide-line border border-line rounded-lg bg-surface-2/50 text-xs tabular-nums">
                {MEAL_SPLIT_GUIDE.map((slot) => (
                  <div key={slot.label} className="px-3 py-1.5 flex items-center justify-between">
                    <span className="text-ink-2">{slot.label}</span>
                    <span className="font-mono text-ink">
                      {Math.round(calibrated.calories * slot.pct)} kcal · {Math.round(calibrated.protein * slot.pct)}g P
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApply}
            disabled={saving}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-50 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Applying...' : 'Apply targets to my daily plan'}</span>
          </button>
        </section>
      </div>
    </div>
  );
}

export default NutritionCalculatorPanel;
