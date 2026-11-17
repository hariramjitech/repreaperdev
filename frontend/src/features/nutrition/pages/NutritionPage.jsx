import React, { useState, useEffect, useMemo } from 'react';
import { formatNumber } from '../../../utils/formatters';
import {
  Utensils,
  Flame,
  Droplets,
  Plus,
  Trash2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Search,
  RotateCcw,
  Scale,
  Zap,
  Target,
  X,
} from 'lucide-react';

// Common athletic staples calibrated per 100g or standard serving
const FOOD_CODEX = [
  { id: 'chicken-breast', name: 'Chicken Breast (Cooked)', portion: '100g', calories: 165, protein: 31, carbs: 0, fat: 3.6, category: 'PROTEIN' },
  { id: 'whey-protein', name: 'Whey Protein Isolate', portion: '1 Scoop (30g)', calories: 120, protein: 25, carbs: 2, fat: 1, category: 'PROTEIN' },
  { id: 'eggs-whole', name: 'Whole Eggs (2 Large)', portion: '100g (2 eggs)', calories: 143, protein: 13, carbs: 1, fat: 10, category: 'PROTEIN' },
  { id: 'egg-whites', name: 'Liquid Egg Whites', portion: '150g', calories: 75, protein: 16, carbs: 1, fat: 0.2, category: 'PROTEIN' },
  { id: 'greek-yogurt', name: 'Greek Yogurt 0% Plain', portion: '170g', calories: 100, protein: 17, carbs: 6, fat: 0, category: 'PROTEIN' },
  { id: 'ground-beef', name: 'Lean Ground Beef (90/10)', portion: '100g', calories: 176, protein: 26, carbs: 0, fat: 10, category: 'PROTEIN' },
  { id: 'salmon-fillet', name: 'Atlantic Salmon Fillet', portion: '100g', calories: 206, protein: 22, carbs: 0, fat: 13, category: 'PROTEIN' },
  { id: 'tuna-canned', name: 'Tuna in Springwater', portion: '1 Can (120g)', calories: 132, protein: 30, carbs: 0, fat: 1, category: 'PROTEIN' },
  { id: 'cottage-cheese', name: 'Low-Fat Cottage Cheese', portion: '150g', calories: 120, protein: 18, carbs: 5, fat: 2, category: 'PROTEIN' },
  { id: 'paneer-lowfat', name: 'Low-Fat Paneer', portion: '100g', calories: 180, protein: 24, carbs: 4, fat: 7, category: 'PROTEIN' },
  { id: 'white-rice', name: 'Cooked Jasmine/Basmati Rice', portion: '150g', calories: 195, protein: 4, carbs: 43, fat: 0.4, category: 'CARBS' },
  { id: 'rolled-oats', name: 'Rolled Oats (Dry)', portion: '60g', calories: 234, protein: 8, carbs: 40, fat: 4, category: 'CARBS' },
  { id: 'sweet-potato', name: 'Baked Sweet Potato', portion: '150g', calories: 135, protein: 3, carbs: 31, fat: 0.2, category: 'CARBS' },
  { id: 'banana-large', name: 'Banana (Medium-Large)', portion: '1 Fruit (120g)', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, category: 'CARBS' },
  { id: 'whole-wheat-bread', name: 'Whole Wheat Toast', portion: '2 Slices (60g)', calories: 150, protein: 7, carbs: 26, fat: 2, category: 'CARBS' },
  { id: 'quinoa-cooked', name: 'Cooked Quinoa', portion: '150g', calories: 180, protein: 6, carbs: 32, fat: 3, category: 'CARBS' },
  { id: 'peanut-butter', name: 'Natural Peanut Butter', portion: '2 Tbsp (32g)', calories: 190, protein: 8, carbs: 7, fat: 16, category: 'FATS' },
  { id: 'almonds-raw', name: 'Raw Whole Almonds', portion: '30g (~23 nuts)', calories: 170, protein: 6, carbs: 6, fat: 15, category: 'FATS' },
  { id: 'olive-oil', name: 'Extra Virgin Olive Oil', portion: '1 Tbsp (14ml)', calories: 120, protein: 0, carbs: 0, fat: 14, category: 'FATS' },
  { id: 'avocado', name: 'Fresh Avocado', portion: '100g (1/2 fruit)', calories: 160, protein: 2, carbs: 9, fat: 15, category: 'FATS' },
];

const MEAL_PHASES = [
  { id: 'DAWN', name: 'Dawn Fuel (Breakfast)', subtitle: 'Break fast & ignite central nervous drive' },
  { id: 'MIDDAY', name: 'Midday Sustenance (Lunch)', subtitle: 'Sustain metabolic burn and glycogen reserves' },
  { id: 'PRE_WORKOUT', name: 'Crucible Primer (Pre-Workout)', subtitle: 'Nitric oxide, electrolytes & fast glycogen' },
  { id: 'POST_WORKOUT', name: 'Anabolic Harvest (Post-Workout)', subtitle: 'Rapid muscle protein synthesis & glycogen replenishment' },
  { id: 'TWILIGHT', name: 'Twilight Feast (Dinner)', subtitle: 'Slow-release casein & tissue repair before slumber' },
];

export const NutritionPage = () => {
  const todayIsoDate = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Date Navigator state (defaults to today)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Daily Targets (customizable or defaults based on profile)
  const [targets, setTargets] = useState(() => {
    const saved = localStorage.getItem('repreaper_nutrition_targets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.warn('Target parse error:', err);
      }
    }
    return {
      calories: 2800,
      protein: 200,
      carbs: 320,
      fat: 70,
      waterMl: 4000,
    };
  });

  // Daily Meals & Water for current date
  const [meals, setMeals] = useState({});
  const [waterConsumed, setWaterConsumed] = useState(0);

  // Modal State
  const [activePhase, setActivePhase] = useState(null); // which meal phase is being added to
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('CODEX'); // 'CODEX' | 'CUSTOM' | 'TARGETS'
  const [customFood, setCustomFood] = useState({
    name: '',
    portion: '1 Serving',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  });

  // Targets Editor Modal
  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [tempTargets, setTempTargets] = useState(targets);

  // Load date's meal ledger from localStorage
  useEffect(() => {
    const key = `repreaper_meals_${selectedDate}`;
    const waterKey = `repreaper_water_${selectedDate}`;
    const savedMeals = localStorage.getItem(key);
    const savedWater = localStorage.getItem(waterKey);

    if (savedMeals) {
      try {
        setMeals(JSON.parse(savedMeals));
      } catch {
        setMeals({});
      }
    } else {
      setMeals({});
    }

    if (savedWater) {
      setWaterConsumed(Number(savedWater) || 0);
    } else {
      setWaterConsumed(0);
    }
  }, [selectedDate]);

  // Save changes to localStorage
  const saveMeals = (updatedMeals) => {
    setMeals(updatedMeals);
    localStorage.setItem(`repreaper_meals_${selectedDate}`, JSON.stringify(updatedMeals));
  };

  const saveWater = (amount) => {
    const clamped = Math.max(0, amount);
    setWaterConsumed(clamped);
    localStorage.setItem(`repreaper_water_${selectedDate}`, String(clamped));
  };

  const handleSaveTargets = (e) => {
    e.preventDefault();
    setTargets(tempTargets);
    localStorage.setItem('repreaper_nutrition_targets', JSON.stringify(tempTargets));
    setIsEditingTargets(false);
  };

  // Add food item to phase
  const handleAddFoodToPhase = (foodItem) => {
    if (!activePhase) return;
    const existingList = meals[activePhase] || [];
    const newEntry = {
      ...foodItem,
      entryId: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const updated = {
      ...meals,
      [activePhase]: [...existingList, newEntry],
    };
    saveMeals(updated);
    setActivePhase(null);
    setSearchQuery('');
  };

  // Remove food item from phase
  const handleRemoveFood = (phaseId, entryId) => {
    const existingList = meals[phaseId] || [];
    const updated = {
      ...meals,
      [phaseId]: existingList.filter((item) => item.entryId !== entryId),
    };
    saveMeals(updated);
  };

  // Date shifting
  const shiftDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  // Calculated totals across all meals today
  const totals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    Object.values(meals).forEach((items) => {
      (items || []).forEach((item) => {
        calories += Number(item.calories || 0);
        protein += Number(item.protein || 0);
        carbs += Number(item.carbs || 0);
        fat += Number(item.fat || 0);
      });
    });

    return { calories, protein, carbs, fat };
  }, [meals]);

  const caloriesRemaining = Math.max(0, targets.calories - totals.calories);
  const calPercent = Math.min(100, Math.round((totals.calories / (targets.calories || 1)) * 100));
  const proteinPercent = Math.min(100, Math.round((totals.protein / (targets.protein || 1)) * 100));
  const carbsPercent = Math.min(100, Math.round((totals.carbs / (targets.carbs || 1)) * 100));
  const fatPercent = Math.min(100, Math.round((totals.fat / (targets.fat || 1)) * 100));
  const waterPercent = Math.min(100, Math.round((waterConsumed / (targets.waterMl || 1)) * 100));

  // Filtered Food Library
  const filteredFoods = useMemo(() => {
    if (!searchQuery.trim()) return FOOD_CODEX;
    const q = searchQuery.toLowerCase();
    return FOOD_CODEX.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.portion.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Handle custom food submit
  const handleCreateCustomFood = (e) => {
    e.preventDefault();
    if (!customFood.name.trim()) return;
    const p = Number(customFood.protein) || 0;
    const c = Number(customFood.carbs) || 0;
    const f = Number(customFood.fat) || 0;
    const cal = Number(customFood.calories) || Math.round(p * 4 + c * 4 + f * 9);

    const newFood = {
      id: `custom-${Date.now()}`,
      name: customFood.name.trim(),
      portion: customFood.portion || '1 Serving',
      calories: cal,
      protein: p,
      carbs: c,
      fat: f,
      category: 'CUSTOM',
    };

    handleAddFoodToPhase(newFood);
    setCustomFood({
      name: '',
      portion: '1 Serving',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
    });
  };

  const isToday = selectedDate === todayIsoDate;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#E10600]/8 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        
        {/* Header Hero & Date Switcher */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Utensils className="w-5 h-5 text-[#E10600]" />
              <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
                Anabolic Fueling & Macro Forge
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
              CRUCIBLE NUTRITION
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl leading-relaxed">
              Track caloric density, optimize high-bioavailability protein distribution, and hydrate cells for maximal strength recovery.
            </p>
          </div>

          {/* Date Selector & Target Config */}
          <div className="flex items-center gap-2.5 self-start md:self-center">
            <div className="flex items-center bg-[#141414] border border-white/10 rounded-2xl p-1">
              <button
                onClick={() => shiftDate(-1)}
                aria-label="Previous Day"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-neutral-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 text-xs font-mono font-bold text-white min-w-[110px] text-center">
                {isToday ? 'Today' : selectedDate}
              </div>
              <button
                onClick={() => shiftDate(1)}
                aria-label="Next Day"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-neutral-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setTempTargets(targets);
                setIsEditingTargets(true);
              }}
              className="min-h-[44px] px-3.5 py-2 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 rounded-2xl text-xs font-mono text-neutral-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Target className="w-4 h-4 text-[#E10600]" />
              <span>Targets</span>
            </button>
          </div>
        </div>

        {/* ── MACRO & CALORIC TELEMETRY HUD ── */}
        <section className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#E10600]/8 rounded-full blur-[100px] pointer-events-none" />

          {/* Calorie Dial Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                Daily Calorie Furnace
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl sm:text-4xl font-black font-mono text-white tabular-nums">
                  {formatNumber(totals.calories)}
                </span>
                <span className="text-sm font-mono text-neutral-400">
                  / {formatNumber(targets.calories)} kcal
                </span>
              </div>
              <div className="text-xs text-neutral-400 font-mono mt-0.5">
                {caloriesRemaining > 0 ? (
                  <span className="text-emerald-400 font-bold">{formatNumber(caloriesRemaining)} kcal remaining</span>
                ) : (
                  <span className="text-amber-400 font-bold">Surplus of {formatNumber(Math.abs(targets.calories - totals.calories))} kcal reached</span>
                )}
              </div>
            </div>

            <div className="w-full sm:w-64 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-400">Budget Consumed</span>
                <span className="text-white font-bold">{calPercent}%</span>
              </div>
              <div className="w-full h-3 bg-[#0B0B0B] rounded-full overflow-hidden border border-white/10 shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-[#E10600] to-red-500 transition-all duration-500 ease-out"
                  style={{ width: `${calPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* The Big 3 Macro Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 pt-4 border-t border-white/[0.06]">
            {/* Protein Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Protein (MPS)
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  {proteinPercent}%
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-mono font-black text-white tabular-nums">
                  {totals.protein}g
                </div>
                <div className="text-xs font-mono text-neutral-500">
                  target {targets.protein}g
                </div>
              </div>
              <div className="w-full h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${proteinPercent}%` }}
                />
              </div>
            </div>

            {/* Carbs Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-amber-400 font-bold flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  Carbohydrates
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  {carbsPercent}%
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-mono font-black text-white tabular-nums">
                  {totals.carbs}g
                </div>
                <div className="text-xs font-mono text-neutral-500">
                  target {targets.carbs}g
                </div>
              </div>
              <div className="w-full h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${carbsPercent}%` }}
                />
              </div>
            </div>

            {/* Fats Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-sky-400 font-bold flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-sky-400" />
                  Essential Fats
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  {fatPercent}%
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-mono font-black text-white tabular-nums">
                  {totals.fat}g
                </div>
                <div className="text-xs font-mono text-neutral-500">
                  target {targets.fat}g
                </div>
              </div>
              <div className="w-full h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${fatPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Hydration Sanctuary Tracker */}
          <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400 fill-current animate-pulse" />
                <span className="text-xs font-mono uppercase font-bold text-white">
                  Intracellular Hydration
                </span>
                <span className="text-[11px] font-mono text-sky-400 font-bold">
                  {waterConsumed} / {targets.waterMl} ml ({waterPercent}%)
                </span>
              </div>
              <div className="w-full sm:w-80 h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5 mt-1">
                <div
                  className="h-full bg-gradient-to-r from-sky-600 to-sky-400 transition-all duration-300"
                  style={{ width: `${waterPercent}%` }}
                />
              </div>
            </div>

            {/* Quick Logging Buttons (Gym Ergonomic 44px) */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => saveWater(waterConsumed + 250)}
                className="min-h-[38px] px-3 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-mono text-neutral-300 hover:text-white transition-all cursor-pointer active:scale-95"
              >
                +250 ml (Glass)
              </button>
              <button
                onClick={() => saveWater(waterConsumed + 500)}
                className="min-h-[38px] px-3 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-mono text-neutral-300 hover:text-white transition-all cursor-pointer active:scale-95"
              >
                +500 ml (Shaker)
              </button>
              <button
                onClick={() => saveWater(0)}
                title="Reset Water Counter"
                className="min-h-[38px] px-2.5 bg-[#141414] hover:bg-red-950/40 border border-white/10 hover:border-red-500/40 rounded-xl text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ── MEAL PHASES & LOG ENTRIES ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold font-brand text-white uppercase tracking-wider flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#E10600]" />
              Crucible Feedings Breakdown
            </h2>
            <span className="text-xs font-mono text-neutral-400">
              5 Daily Phase Windows
            </span>
          </div>

          <div className="space-y-4">
            {MEAL_PHASES.map((phase) => {
              const entries = meals[phase.id] || [];
              const phaseCalories = entries.reduce((acc, item) => acc + Number(item.calories || 0), 0);
              const phaseProtein = entries.reduce((acc, item) => acc + Number(item.protein || 0), 0);
              const phaseCarbs = entries.reduce((acc, item) => acc + Number(item.carbs || 0), 0);
              const phaseFat = entries.reduce((acc, item) => acc + Number(item.fat || 0), 0);

              return (
                <div
                  key={phase.id}
                  className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 sm:p-5 shadow-xl space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                    <div>
                      <h3 className="font-bold text-white text-sm sm:text-base">{phase.name}</h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5">{phase.subtitle}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                      <div className="text-right font-mono text-xs text-neutral-300">
                        <span className="font-bold text-white">{phaseCalories} kcal</span>
                        <span className="text-neutral-500 mx-1.5">•</span>
                        <span className="text-emerald-400 font-bold">{phaseProtein}P</span>
                        <span className="text-neutral-500 mx-1">•</span>
                        <span className="text-amber-400">{phaseCarbs}C</span>
                        <span className="text-neutral-500 mx-1">•</span>
                        <span className="text-sky-400">{phaseFat}F</span>
                      </div>

                      <button
                        onClick={() => {
                          setActivePhase(phase.id);
                          setSearchQuery('');
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-md shadow-red-950/40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Fuel</span>
                      </button>
                    </div>
                  </div>

                  {/* Logged Items for this phase */}
                  {entries.length === 0 ? (
                    <div className="text-center py-4 text-xs font-mono text-neutral-500">
                      No fuel recorded for this feeding window yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.04]">
                      {entries.map((item) => (
                        <div
                          key={item.entryId}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">{item.name}</div>
                            <div className="text-[11px] font-mono text-neutral-400">
                              {item.portion} • {item.calories} kcal ({item.protein}g P • {item.carbs}g C • {item.fat}g F)
                            </div>
                          </div>

                          <button
                            onClick={() => handleRemoveFood(phase.id, item.entryId)}
                            title="Remove fuel entry"
                            aria-label={`Remove ${item.name}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-500 hover:text-red-400 hover:bg-[#1F1F1F] rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── BIOMECHANICAL NUTRITION WISDOM CARD ── */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-6 shadow-xl flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-red-950/60 border border-red-500/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#E10600]" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white font-brand uppercase tracking-wider">
              Harbinger Fueling Protocol
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              To maximize hypertrophy and barbell power output, consume <strong className="text-white">1.8 to 2.2 grams of protein per kilogram</strong> of bodyweight spaced across 4 to 5 feeding windows. Ingest 30-50g of fast-acting carbohydrates 45 minutes prior to heavy squats or pulls to saturate muscle glycogen and sustain intra-set ATP regeneration.
            </p>
          </div>
        </div>
      </div>

      {/* ── ADD FUEL MODAL (CODEX + CUSTOM ENTRY) ── */}
      {activePhase && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  {MEAL_PHASES.find((p) => p.id === activePhase)?.name}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white font-brand mt-0.5">
                  Ingest Crucible Fuel
                </h3>
              </div>
              <button
                onClick={() => setActivePhase(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-white/[0.08] px-4 pt-2">
              <button
                onClick={() => setActiveTab('CODEX')}
                className={`min-h-[38px] px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                  activeTab === 'CODEX'
                    ? 'border-[#E10600] text-white'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                Codex Library ({filteredFoods.length})
              </button>
              <button
                onClick={() => setActiveTab('CUSTOM')}
                className={`min-h-[38px] px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                  activeTab === 'CUSTOM'
                    ? 'border-[#E10600] text-white'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                Custom Food
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
              {activeTab === 'CODEX' ? (
                <>
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search fuel staples (e.g. Chicken, Oats, Whey, Rice)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 bg-[#0B0B0B] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E10600] transition-colors"
                    />
                  </div>

                  {/* List of foods */}
                  <div className="max-h-72 overflow-y-auto border border-white/10 rounded-2xl bg-[#0B0B0B] divide-y divide-white/[0.04]">
                    {filteredFoods.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-400 font-mono">
                        No food staples matching "{searchQuery}". Use the Custom Food tab to log unique meals.
                      </div>
                    ) : (
                      filteredFoods.map((food) => (
                        <div
                          key={food.id}
                          onClick={() => handleAddFoodToPhase(food)}
                          className="p-3.5 flex items-center justify-between hover:bg-[#181818] transition-colors cursor-pointer text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white text-xs sm:text-sm">{food.name}</div>
                            <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                              {food.portion} • <strong className="text-white">{food.calories} kcal</strong> ({food.protein}P • {food.carbs}C • {food.fat}F)
                            </div>
                          </div>

                          <button
                            type="button"
                            className="min-h-[38px] px-3 bg-[#1A1A1A] hover:bg-[#E10600] text-neutral-300 hover:text-white rounded-xl text-xs font-mono font-bold flex items-center gap-1 transition-colors shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                /* Custom Food Form */
                <form onSubmit={handleCreateCustomFood} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                      Food or Meal Description *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Steak Burrito Bowl, Post-Workout Smoothie"
                      value={customFood.name}
                      onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                      className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                        Serving / Portion
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1 Bowl, 200g"
                        value={customFood.portion}
                        onChange={(e) => setCustomFood({ ...customFood, portion: e.target.value })}
                        className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                        Total Calories (kcal)
                      </label>
                      <input
                        type="number"
                        placeholder="Auto-calc from macros"
                        value={customFood.calories}
                        onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                        className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 block">
                        Protein (g)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="0"
                        value={customFood.protein}
                        onChange={(e) => setCustomFood({ ...customFood, protein: e.target.value })}
                        className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 block">
                        Carbs (g)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="0"
                        value={customFood.carbs}
                        onChange={(e) => setCustomFood({ ...customFood, carbs: e.target.value })}
                        className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 block">
                        Fat (g)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="0"
                        value={customFood.fat}
                        onChange={(e) => setCustomFood({ ...customFood, fat: e.target.value })}
                        className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[44px] bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 mt-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Log Custom Fuel</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TARGETS CALIBRATION MODAL ── */}
      {isEditingTargets && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Calibrate Daily Targets</h3>
              </div>
              <button
                onClick={() => setIsEditingTargets(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Daily Caloric Ceiling (kcal)
                </label>
                <input
                  type="number"
                  required
                  value={tempTargets.calories}
                  onChange={(e) => setTempTargets({ ...tempTargets, calories: Number(e.target.value) })}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase text-emerald-400 block">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    required
                    value={tempTargets.protein}
                    onChange={(e) => setTempTargets({ ...tempTargets, protein: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase text-amber-400 block">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    required
                    value={tempTargets.carbs}
                    onChange={(e) => setTempTargets({ ...tempTargets, carbs: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase text-sky-400 block">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    required
                    value={tempTargets.fat}
                    onChange={(e) => setTempTargets({ ...tempTargets, fat: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                  Daily Water Target (ml)
                </label>
                <input
                  type="number"
                  step="100"
                  required
                  value={tempTargets.waterMl}
                  onChange={(e) => setTempTargets({ ...tempTargets, waterMl: Number(e.target.value) })}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsEditingTargets(false)}
                  className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95"
                >
                  Save Targets
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NutritionPage;
