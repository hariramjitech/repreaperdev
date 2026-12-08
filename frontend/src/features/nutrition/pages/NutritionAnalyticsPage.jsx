import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { nutritionService, profileService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { formatNumber } from '../../../utils/formatters';
import {
  Utensils,
  Target,
  Flame,
  Zap,
  Scale,
  Droplets,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Save,
} from 'lucide-react';

const GOAL_PRESETS = [
  {
    id: 'LEAN_BULK',
    title: 'Lean Hypertrophy',
    subtitle: 'Moderate caloric surplus for muscle gain',
    calorieMultiplier: 1.12,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
    description: '+12% above maintenance to support strength gains while limiting excess fat gain.',
  },
  {
    id: 'MAINTENANCE',
    title: 'Maintenance & Recomposition',
    subtitle: 'Hold bodyweight while optimizing protein intake',
    calorieMultiplier: 1.0,
    proteinPerKg: 2.2,
    fatPerKg: 0.8,
    description: '100% of TDEE. Best for maintaining weight while improving strength and body composition.',
  },
  {
    id: 'FAT_LOSS',
    title: 'Fat Loss',
    subtitle: 'Steady deficit with higher protein intake',
    calorieMultiplier: 0.80,
    proteinPerKg: 2.4,
    fatPerKg: 0.7,
    description: '-20% deficit with elevated protein to help retain muscle mass during a cut.',
  },
  {
    id: 'PERFORMANCE',
    title: 'High-Volume Training',
    subtitle: 'Higher carbohydrate intake for long sessions',
    calorieMultiplier: 1.18,
    proteinPerKg: 1.9,
    fatPerKg: 0.85,
    description: '+18% surplus skewed toward carbohydrates to fuel demanding training blocks.',
  },
];

export default function NutritionAnalyticsPage() {
  const { profile, refetchProfile } = useAuthContext();
  const [selectedGoal, setSelectedGoal] = useState('LEAN_BULK');
  const [customWeight, setCustomWeight] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [currentDailyTargets, setCurrentDailyTargets] = useState(null);

  const weightInput = customWeight ?? (profile?.weight ? String(profile.weight) : '');
  const weightKg = Number(weightInput) || Number(profile?.weight) || 75;
  const heightCm = Number(profile?.height) || 178;
  const age = Number(profile?.age) || 26;
  const gender = profile?.gender || 'MALE';

  const getLocalTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Fetch current targets
  useEffect(() => {
    const todayStr = getLocalTodayStr();
    nutritionService.getDaily(todayStr)
      .then((res) => {
        const d = res?.data?.daily;
        if (d?.targets) {
          setCurrentDailyTargets(d.targets);
        }
      })
      .catch((err) => {
        setFeedback({
          type: 'ERROR',
          message: err?.message || 'Unable to load current nutrition targets.',
        });
      });
  }, []);

  // Biomechanical BMR calculation (Mifflin-St Jeor)
  const bmr = useMemo(() => {
    const sexAdjustment = gender === 'MALE' ? 5 : gender === 'FEMALE' ? -161 : -78;
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexAdjustment);
  }, [weightKg, heightCm, age, gender]);

  // Activity multipliers
  const activityFactor = useMemo(() => {
    const level = profile?.activityLevel || 'MODERATE';
    const factors = {
      SEDENTARY: 1.2,
      LIGHT: 1.375,
      MODERATE: 1.55,
      VERY_ACTIVE: 1.725,
      EXTREME: 1.9,
    };
    return factors[level] || 1.55;
  }, [profile?.activityLevel]);

  const tdee = useMemo(() => Math.round(bmr * activityFactor), [bmr, activityFactor]);

  // Calibrate target calories & macros based on selected goal
  const calibrated = useMemo(() => {
    const preset = GOAL_PRESETS.find((g) => g.id === selectedGoal) || GOAL_PRESETS[0];
    const targetCalories = Math.round((tdee * preset.calorieMultiplier) / 50) * 50;
    const proteinGrams = Math.round(weightKg * preset.proteinPerKg);
    const fatGrams = Math.round(weightKg * preset.fatPerKg);
    const carbsGrams = Math.max(0, Math.round((targetCalories - (proteinGrams * 4 + fatGrams * 9)) / 4));
    const waterMl = Math.min(6000, Math.max(2500, Math.round((weightKg * 38) / 100) * 100));

    return {
      calories: targetCalories,
      protein: proteinGrams,
      carbs: carbsGrams,
      fat: fatGrams,
      waterMl,
      preset,
    };
  }, [tdee, selectedGoal, weightKg]);

  const handleApplyTargets = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const todayStr = getLocalTodayStr();
      await nutritionService.updateTargets({
        dateKey: todayStr,
        targets: {
          calories: calibrated.calories,
          protein: calibrated.protein,
          carbs: calibrated.carbs,
          fat: calibrated.fat,
          waterMl: calibrated.waterMl,
        },
      });

      // Also sync to profile dailyCalorieTarget
      await profileService.updateProfile({
        dailyCalorieTarget: calibrated.calories,
        dailyWaterTargetLiters: Math.round((calibrated.waterMl / 1000) * 10) / 10,
        weight: weightKg,
      });

      setCurrentDailyTargets({
        calories: calibrated.calories,
        protein: calibrated.protein,
        carbs: calibrated.carbs,
        fat: calibrated.fat,
        waterMl: calibrated.waterMl,
      });

      setFeedback({
        type: 'SUCCESS',
        text: `Targets successfully applied! Daily caloric budget set to ${calibrated.calories} kcal (${calibrated.protein}g Protein).`,
      });

      if (refetchProfile) refetchProfile();
    } catch (err) {
      setFeedback({
        type: 'ERROR',
        text: err?.message || 'Failed to save nutrition targets.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 md:pb-12">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Link
            to="/nutrition"
            className="min-h-[40px] px-2 text-xs font-semibold text-muted hover:text-ink flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to nutrition log</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-brand" />
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight">
              Nutrition Calculator &amp; Targets
            </h1>
          </div>
          <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
            Estimate maintenance calories with Mifflin-St Jeor and set daily macro targets for your goal.
          </p>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl text-xs sm:text-sm flex items-center justify-between transition-all ${
              feedback.type === 'SUCCESS'
                ? 'rr-alert-success'
                : 'rr-alert-danger'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold opacity-80 hover:opacity-100 ml-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1.5 shadow-[var(--shadow-card)]">
            <div className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-muted" />
              Bodyweight
            </div>
            <div className="flex items-baseline gap-2">
              <input
                type="number"
                min="35"
                max="300"
                value={weightInput}
                onChange={(e) => setCustomWeight(e.target.value)}
                className="w-20 bg-transparent text-2xl sm:text-3xl font-bold text-ink border-b border-line-strong focus:border-brand outline-none tabular-nums"
              />
              <span className="text-xs text-muted">kg</span>
            </div>
          </div>

          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1.5 shadow-[var(--shadow-card)]">
            <div className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-muted" />
              Basal metabolic rate
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {formatNumber(bmr)}
              <span className="text-xs text-muted ml-1.5 font-normal">kcal/d</span>
            </div>
          </div>

          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1.5 shadow-[var(--shadow-card)]">
            <div className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-muted" />
              Maintenance (TDEE)
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {formatNumber(tdee)}
              <span className="text-xs text-muted ml-1.5 font-normal">kcal/d</span>
            </div>
          </div>

          <div className="bg-surface border border-l-[3px] border-l-brand border-line p-4 sm:p-5 rounded-xl space-y-1.5 shadow-[var(--shadow-card)]">
            <div className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-brand" />
              Current target
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {formatNumber(currentDailyTargets?.calories || tdee)}
              <span className="text-xs text-muted ml-1.5 font-normal">kcal</span>
            </div>
          </div>
        </div>

        {/* Goal Preset Strategy Selector */}
        <div className="space-y-4">
          <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
            <Target className="w-4 h-4 text-brand" />
            <span>Select nutrition goal</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GOAL_PRESETS.map((preset) => {
              const isSelected = selectedGoal === preset.id;
              return (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => setSelectedGoal(preset.id)}
                  className={`p-5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between space-y-3 ${
                    isSelected
                      ? 'bg-surface-2 border-l-[3px] border-l-brand border-line-strong'
                      : 'bg-surface border-line hover:border-line-strong'
                  }`}
                >
                  <div className="space-y-1 w-full">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-ink text-base flex items-center gap-2">
                        <span>{preset.title}</span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-brand shrink-0" />
                        )}
                      </h3>
                      <span className="text-xs font-semibold text-brand-ink tabular-nums">
                        {preset.calorieMultiplier > 1
                          ? `+${Math.round((preset.calorieMultiplier - 1) * 100)}%`
                          : preset.calorieMultiplier < 1
                          ? `-${Math.round((1 - preset.calorieMultiplier) * 100)}%`
                          : 'Maintenance'}
                      </span>
                    </div>
                    <p className="text-xs text-muted">{preset.subtitle}</p>
                  </div>

                  <p className="text-xs text-ink-2 leading-relaxed">
                    {preset.description}
                  </p>

                  <div className="flex items-center gap-3 pt-2 border-t border-line w-full text-xs text-muted tabular-nums">
                    <span>Protein: <strong className="text-ink">{preset.proteinPerKg}g/kg</strong></span>
                    <span>·</span>
                    <span>Fat: <strong className="text-ink">{preset.fatPerKg}g/kg</strong></span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recommended Targets & Save */}
        <section className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <span className="text-xs font-semibold text-brand-ink">
                Recommended plan
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
                {calibrated.preset.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={handleApplyTargets}
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Apply targets to daily log'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-1">
              <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-brand" />
                Daily calories
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {formatNumber(calibrated.calories)}
              </div>
              <span className="text-xs text-muted">kcal/day</span>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-1">
              <span className="text-xs font-medium text-ink-2 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-muted" />
                Protein
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {calibrated.protein}g
              </div>
              <span className="text-xs text-muted tabular-nums">
                {Math.round((calibrated.protein * 4 / calibrated.calories) * 100)}% of calories
              </span>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-1">
              <span className="text-xs font-medium text-ink-2 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-muted" />
                Carbs
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {calibrated.carbs}g
              </div>
              <span className="text-xs text-muted tabular-nums">
                {Math.round((calibrated.carbs * 4 / calibrated.calories) * 100)}% of calories
              </span>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-1">
              <span className="text-xs font-medium text-ink-2 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-muted" />
                Fat
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {calibrated.fat}g
              </div>
              <span className="text-xs text-muted tabular-nums">
                {Math.round((calibrated.fat * 9 / calibrated.calories) * 100)}% of calories
              </span>
            </div>
          </div>

          <div className="bg-surface-2 border border-line rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-ink-2" />
                <span className="text-sm font-semibold text-ink">
                  Daily water target
                </span>
              </div>
              <p className="text-xs text-muted">
                Estimated at 38 ml per kg of bodyweight. Add 500–750 ml on heavy training days.
              </p>
            </div>
            <div className="text-left sm:text-right tabular-nums">
              <div className="text-xl sm:text-2xl font-bold text-ink">
                {formatNumber(calibrated.waterMl)} ml
              </div>
              <span className="text-xs text-muted">
                ~{(calibrated.waterMl / 1000).toFixed(1)} L / day
              </span>
            </div>
          </div>
        </section>

        {/* Calorie & Carbohydrate Cycling Strategy */}
        <section className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand" />
            <h3 className="text-base font-semibold text-ink">
              Training day vs. rest day macros
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
            Adjust carbohydrate intake based on daily training demand:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Training days
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-surface border border-line text-ink-2 font-medium">
                  Higher carbs
                </span>
              </div>
              <p className="text-xs text-ink-2 leading-relaxed">
                Place 60–70% of daily carbohydrates around your workout (pre- and post-training meals), keeping dietary fats lower before sessions.
              </p>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Rest &amp; recovery days
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-surface border border-line text-muted font-medium">
                  Moderate fat
                </span>
              </div>
              <p className="text-xs text-ink-2 leading-relaxed">
                Reduce daily calories by 200–300 kcal mostly from carbohydrates while keeping protein steady around 2.0 g/kg for recovery.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
