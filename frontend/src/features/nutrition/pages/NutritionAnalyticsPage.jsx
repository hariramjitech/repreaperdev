import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { nutritionService, profileService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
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
  Sparkles,
  Save,
} from 'lucide-react';

const GOAL_PRESETS = [
  {
    id: 'LEAN_BULK',
    title: 'Lean Hypertrophy',
    subtitle: 'Moderate caloric surplus for clean muscle synthesis',
    calorieMultiplier: 1.12,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
    description: '+12% above maintenance. Optimal for sustained hypertrophy with minimal adipose accumulation.',
  },
  {
    id: 'MAINTENANCE',
    title: 'Athletic Recomposition',
    subtitle: 'Maintain energy balance while optimizing protein turnover',
    calorieMultiplier: 1.0,
    proteinPerKg: 2.2,
    fatPerKg: 0.8,
    description: '100% of TDEE. Best for advanced lifters seeking body recomposition and baseline strength retention.',
  },
  {
    id: 'FAT_LOSS',
    title: 'Aggressive Fat Loss',
    subtitle: 'Controlled deficit with high protein sparing',
    calorieMultiplier: 0.80,
    proteinPerKg: 2.4,
    fatPerKg: 0.7,
    description: '-20% deficit with elevated protein to preserve contractile tissue during caloric restriction.',
  },
  {
    id: 'PERFORMANCE',
    title: 'Peak Crucible Power',
    subtitle: 'High carbohydrate fueling for 2+ hour heavy sessions',
    calorieMultiplier: 1.18,
    proteinPerKg: 1.9,
    fatPerKg: 0.85,
    description: '+18% surplus skewed toward glycogen replenishment for multi-set compound endurance.',
  },
];

export default function NutritionAnalyticsPage() {
  const { profile, refetchProfile } = useAuthContext();
  const [selectedGoal, setSelectedGoal] = useState('LEAN_BULK');
  const [customWeight, setCustomWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [currentDailyTargets, setCurrentDailyTargets] = useState(null);

  const weightKg = Number(customWeight) || Number(profile?.weight) || 75;
  const heightCm = Number(profile?.height) || 178;
  const age = Number(profile?.age) || 26;
  const gender = profile?.gender || 'MALE';

  // Fetch current targets
  useEffect(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    nutritionService.getDaily(todayStr)
      .then((res) => {
        const d = res?.data?.daily;
        if (d?.targets) {
          setCurrentDailyTargets(d.targets);
        }
      })
      .catch((err) => console.error('[Nutrition Target Fetch Error]:', err));
  }, []);

  useEffect(() => {
    if (profile?.weight && !customWeight) {
      setCustomWeight(String(profile.weight));
    }
  }, [profile?.weight]);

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
      const todayStr = new Date().toISOString().slice(0, 10);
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
      await profileService.update({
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
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[550px] h-[550px] pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.06),transparent_70%)]" />

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <Link
            to="/nutrition"
            className="min-h-[40px] px-2 text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            <span>Back to Nutrition Log</span>
          </Link>
          <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Biomechanical Calibrator
          </span>
        </div>

        {/* Page Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#E10600]" />
            <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
              Metabolic & Macronutrient Calibration
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
            NUTRITION ANALYTICS & TARGETS
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl leading-relaxed">
            Calibrate energy expenditure using Mifflin-St Jeor metabolic formulas. Set precision macro splits tailored to lean hypertrophy, recomposition, or fat loss.
          </p>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center justify-between transition-all ${
              feedback.type === 'SUCCESS'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/40 border-red-500/40 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-xs font-mono uppercase tracking-wider opacity-75 hover:opacity-100 ml-2"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Biomechanical Telemetry Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#E10600]" />
              Bodyweight
            </div>
            <div className="flex items-baseline gap-2">
              <input
                type="number"
                min="35"
                max="300"
                value={customWeight}
                onChange={(e) => setCustomWeight(e.target.value)}
                className="w-20 bg-transparent text-2xl sm:text-3xl font-brand font-black text-white border-b border-white/20 focus:border-[#E10600] outline-none"
              />
              <span className="text-xs font-mono text-neutral-400">kg</span>
            </div>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Basal Metabolic Rate
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {formatNumber(bmr)}
              <span className="text-xs font-mono text-neutral-400 ml-1.5 font-normal">kcal/d</span>
            </div>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              TDEE Maintenance
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {formatNumber(tdee)}
              <span className="text-xs font-mono text-neutral-400 ml-1.5 font-normal">kcal/d</span>
            </div>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-sky-400" />
              Current Target
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {formatNumber(currentDailyTargets?.calories || tdee)}
              <span className="text-xs font-mono text-neutral-400 ml-1.5 font-normal">kcal</span>
            </div>
          </div>
        </div>

        {/* Goal Preset Strategy Selector */}
        <div className="space-y-4">
          <h2 className="text-base sm:text-lg font-bold font-brand text-white uppercase tracking-wider flex items-center gap-2">
            <Target className="w-4 h-4 text-[#E10600]" />
            <span>Select Hypertrophy & Performance Objective</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GOAL_PRESETS.map((preset) => {
              const isSelected = selectedGoal === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => setSelectedGoal(preset.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#181818] to-[#121212] border-[#E10600] shadow-xl shadow-red-950/30'
                      : 'bg-[#141414] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white text-base flex items-center gap-2">
                        <span>{preset.title}</span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
                        )}
                      </h3>
                      <span className="text-xs font-mono font-bold text-[#E10600]">
                        {preset.calorieMultiplier > 1
                          ? `+${Math.round((preset.calorieMultiplier - 1) * 100)}%`
                          : preset.calorieMultiplier < 1
                          ? `-${Math.round((1 - preset.calorieMultiplier) * 100)}%`
                          : 'Maintenance'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400">{preset.subtitle}</p>
                  </div>

                  <p className="text-xs text-neutral-500 leading-relaxed font-mono">
                    {preset.description}
                  </p>

                  <div className="flex items-center gap-3 pt-2 border-t border-white/5 text-[11px] font-mono text-neutral-400">
                    <span>Protein: <strong className="text-emerald-400">{preset.proteinPerKg}g/kg</strong></span>
                    <span>•</span>
                    <span>Fat: <strong className="text-sky-300">{preset.fatPerKg}g/kg</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Calibrated Target Recommendation & 1-Click Save */}
        <section className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                Computed Recommendation
              </span>
              <h3 className="text-xl sm:text-2xl font-black font-brand text-white mt-0.5">
                {calibrated.preset.title} Telemetry
              </h3>
            </div>

            <button
              onClick={handleApplyTargets}
              disabled={saving}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-red-950/60 active:scale-95 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Applying...' : 'Apply Targets to Daily Log'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {/* Calories Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-neutral-400 font-bold flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#E10600]" />
                Daily Calories
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-black text-white tabular-nums">
                {formatNumber(calibrated.calories)}
              </div>
              <span className="text-[10px] font-mono text-neutral-500">kcal/day</span>
            </div>

            {/* Protein Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                Protein
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-black text-emerald-400 tabular-nums">
                {calibrated.protein}g
              </div>
              <span className="text-[10px] font-mono text-neutral-500">
                {Math.round((calibrated.protein * 4 / calibrated.calories) * 100)}% of caloric budget
              </span>
            </div>

            {/* Carbs Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-amber-400 font-bold flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                Carbohydrates
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-black text-amber-300 tabular-nums">
                {calibrated.carbs}g
              </div>
              <span className="text-[10px] font-mono text-neutral-500">
                {Math.round((calibrated.carbs * 4 / calibrated.calories) * 100)}% of caloric budget
              </span>
            </div>

            {/* Fat Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-sky-400 font-bold flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-sky-400" />
                Lipids / Fats
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-black text-sky-300 tabular-nums">
                {calibrated.fat}g
              </div>
              <span className="text-[10px] font-mono text-neutral-500">
                {Math.round((calibrated.fat * 9 / calibrated.calories) * 100)}% of caloric budget
              </span>
            </div>
          </div>

          {/* Hydration Guidance Card */}
          <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400 fill-current animate-pulse" />
                <span className="text-sm font-bold text-white uppercase font-brand tracking-wider">
                  Baseline Hydration Milestone
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Calculated at 38 ml per kg of bodyweight. Heavy training sessions require +500–750 ml with sodium replenishment.
              </p>
            </div>
            <div className="text-left sm:text-right font-mono">
              <div className="text-xl sm:text-2xl font-black text-sky-400">
                {formatNumber(calibrated.waterMl)} ml
              </div>
              <span className="text-[10px] text-neutral-500 uppercase">
                ~{(calibrated.waterMl / 1000).toFixed(1)} Liters / Day
              </span>
            </div>
          </div>
        </section>

        {/* Calorie & Carbohydrate Cycling Strategy */}
        <section className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white font-brand uppercase tracking-wider">
              Training Day vs Rest Day Calorie Cycling
            </h3>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            For maximum insulin sensitivity and nutrient partitioning, elite strength athletes modulate carbohydrate intake based on daily neuromuscular demand:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="bg-[#0B0B0B] border border-emerald-500/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold font-brand text-emerald-400 uppercase tracking-wider">
                  Training Days (Heavy Compound Sessions)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 font-bold">
                  HIGH CARBS
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                Consume 60–70% of daily carbohydrates surrounding the workout window (Pre-workout and Post-workout meals). Keep dietary fats lower (0.6g/kg) to accelerate gastric clearance.
              </p>
            </div>

            <div className="bg-[#0B0B0B] border border-amber-500/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold font-brand text-amber-300 uppercase tracking-wider">
                  Sanctuary Days (Complete Rest / Active Recovery)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 font-bold">
                  MODERATE FATS
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                Reduce overall caloric intake by 200–300 kcal primarily from carbohydrates. Maintain baseline protein intake (2.0g/kg) to sustain muscle protein synthesis during recovery.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
