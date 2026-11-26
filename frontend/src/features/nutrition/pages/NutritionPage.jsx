import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatNumber } from '../../../utils/formatters';
import { nutritionService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import ConfirmModal from '../../../components/shared/ConfirmModal';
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
  ExternalLink,
  Calendar,
  Copy,
  History,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  TrendingUp,
} from 'lucide-react';

const FOOD_CATEGORIES = ['ALL', 'PROTEIN', 'CARBS', 'FATS', 'DAIRY', 'FRUIT', 'VEGETABLE', 'MEALS', 'DRINKS'];
const BASE_TARGETS = { calories: 2000, protein: 120, carbs: 250, fat: 65, waterMl: 2500 };

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const MEAL_PHASES = [
  { id: 'DAWN', name: 'Breakfast', subtitle: 'Your first meal of the day' },
  { id: 'MIDDAY', name: 'Lunch', subtitle: 'A meal to keep you fueled' },
  { id: 'PRE_WORKOUT', name: 'Pre-workout', subtitle: 'Food eaten before training' },
  { id: 'POST_WORKOUT', name: 'Post-workout', subtitle: 'Food eaten after training' },
  { id: 'TWILIGHT', name: 'Dinner', subtitle: 'Your evening meal' },
];

export const NutritionPage = () => {
  const { role } = useAuthContext();
  const todayIsoDate = useMemo(() => getLocalDateKey(), []);
  const yesterdayIsoDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getLocalDateKey(d);
  }, []);
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey());
  const [pageView, setPageView] = useState('LOG'); // 'LOG' | 'HISTORY'
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [copyingMeals, setCopyingMeals] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');
  const [expandedHistoryDays, setExpandedHistoryDays] = useState(new Set());
  const [targets, setTargets] = useState(BASE_TARGETS);
  const [recommendedTargets, setRecommendedTargets] = useState(null);
  const [hasProfileWeight, setHasProfileWeight] = useState(false);
  const [isMinor, setIsMinor] = useState(false);
  const [meals, setMeals] = useState({});
  const [waterConsumed, setWaterConsumed] = useState(0);
  const [foods, setFoods] = useState([]);
  const [isFoodsLoading, setIsFoodsLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [nutritionError, setNutritionError] = useState('');
  const [foodCategory, setFoodCategory] = useState('ALL');
  const [quantity, setQuantity] = useState(1);
  const [activePhase, setActivePhase] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('CODEX');
  const [customFood, setCustomFood] = useState({
    name: '',
    portion: '1 Serving',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  });

  const [isEditingTargets, setIsEditingTargets] = useState(false);
  const [tempTargets, setTempTargets] = useState(targets);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setMeals({});
    setNutritionError('');

    nutritionService.getDaily(selectedDate)
      .then((response) => {
        if (!active) return;
        const daily = response?.data?.daily;
        if (!daily) {
          setMeals({});
          return;
        }
        const groupedMeals = {};
        (daily.entries || []).forEach((entry) => {
          const phaseEntries = groupedMeals[entry.phase] || [];
          phaseEntries.push({
            ...entry,
            entryId: entry._id,
          });
          groupedMeals[entry.phase] = phaseEntries;
        });
        setMeals(groupedMeals);
        setWaterConsumed(Number(daily.waterConsumedMl) || 0);
        setRecommendedTargets(daily.recommendation || null);
        setHasProfileWeight(Boolean(daily.hasProfileWeight));
        setIsMinor(Boolean(daily.isMinor));
        setTargets(daily.targets || daily.recommendation || BASE_TARGETS);
      })
      .catch((error) => {
        if (active) {
          setMeals({});
          setNutritionError(error?.message || 'Could not load your nutrition log.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  useEffect(() => {
    let active = true;
    setIsFoodsLoading(true);
    const params = { limit: 120 };
    if (foodCategory && foodCategory !== 'ALL') params.category = foodCategory;
    if (searchQuery.trim()) params.search = searchQuery.trim();

    const timer = setTimeout(() => {
      nutritionService.listFoods(params)
        .then((response) => {
          if (active) setFoods(response?.data?.foods || []);
        })
        .catch((error) => {
          if (active) setNutritionError(error?.message || 'Could not load the food catalogue.');
        })
        .finally(() => {
          if (active) setIsFoodsLoading(false);
        });
    }, searchQuery ? 300 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [foodCategory, searchQuery]);

  const applyDailyResponse = (response) => {
    const daily = response?.data?.daily;
    if (!daily) throw new Error('The nutrition update was not saved.');
    const groupedMeals = {};
    (daily.entries || []).forEach((entry) => {
      groupedMeals[entry.phase] = [...(groupedMeals[entry.phase] || []), {
        ...entry,
        entryId: entry._id,
      }];
    });
    setMeals(groupedMeals);
    setWaterConsumed(Number(daily.waterConsumedMl) || 0);
    setTargets(daily.targets || daily.recommendation || BASE_TARGETS);
    setRecommendedTargets(daily.recommendation || null);
    setHasProfileWeight(Boolean(daily.hasProfileWeight));
    setIsMinor(Boolean(daily.isMinor));
    setNutritionError('');
  };

  const handleAddFoodToPhase = async (foodItem) => {
    if (!activePhase) return false;
    setIsSaving(true);
    setNutritionError('');
    try {
      const payload = {
        dateKey: selectedDate,
        phase: activePhase,
        quantity: Number(quantity) || 1,
      };
      if (foodItem._id || foodItem.slug) {
        payload.foodId = foodItem.slug || foodItem._id;
      } else {
        payload.customFood = {
          name: foodItem.name,
          portion: foodItem.portion || '1 Serving',
          calories: foodItem.calories,
          protein: Number(foodItem.protein) || 0,
          carbs: Number(foodItem.carbs) || 0,
          fat: Number(foodItem.fat) || 0,
        };
      }
      const response = await nutritionService.addEntry(payload);
      applyDailyResponse(response);
      setActivePhase(null);
      setSearchQuery('');
      setQuantity(1);
      return true;
    } catch (error) {
      setNutritionError(error?.message || 'Could not add this food.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFood = async (entryId) => {
    setIsSaving(true);
    setNutritionError('');
    try {
      const response = await nutritionService.removeEntry(entryId, selectedDate);
      applyDailyResponse(response);
    } catch (error) {
      setNutritionError(error?.message || 'Could not remove this food.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveWater = async (amount) => {
    const clamped = Math.max(0, Math.round(amount));
    setIsSaving(true);
    setNutritionError('');
    try {
      const response = await nutritionService.updateWater({
        dateKey: selectedDate,
        waterConsumedMl: clamped,
      });
      applyDailyResponse(response);
    } catch (error) {
      setNutritionError(error?.message || 'Could not update water intake.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTargets = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setNutritionError('');
    try {
      const response = await nutritionService.updateTargets({
        dateKey: selectedDate,
        targets: {
          calories: Number(tempTargets.calories),
          protein: Number(tempTargets.protein),
          carbs: Number(tempTargets.carbs),
          fat: Number(tempTargets.fat),
          waterMl: Number(tempTargets.waterMl),
        },
      });
      applyDailyResponse(response);
      setIsEditingTargets(false);
    } catch (error) {
      setNutritionError(error?.message || 'Could not save your targets.');
    } finally {
      setIsSaving(false);
    }
  };

  const shiftDate = (days) => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() + days);
    setIsLoading(true);
    setNutritionError('');
    setMeals({});
    setSelectedDate(getLocalDateKey(d));
  };

  const handleClearDay = () => {
    setIsClearConfirmOpen(true);
  };

  const confirmClearDay = async () => {
    setIsSaving(true);
    setNutritionError('');
    try {
      const response = await nutritionService.clearDaily(selectedDate);
      applyDailyResponse(response);
      setIsClearConfirmOpen(false);
    } catch (err) {
      setNutritionError(err?.message || 'Could not clear food entries.');
      setIsClearConfirmOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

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

    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    };
  }, [meals]);

  const caloriesRemaining = Math.max(0, targets.calories - totals.calories);
  const calPercent = Math.min(100, Math.round((totals.calories / (targets.calories || 1)) * 100));
  const proteinPercent = Math.min(100, Math.round((totals.protein / (targets.protein || 1)) * 100));
  const carbsPercent = Math.min(100, Math.round((totals.carbs / (targets.carbs || 1)) * 100));
  const fatPercent = Math.min(100, Math.round((totals.fat / (targets.fat || 1)) * 100));
  const waterPercent = Math.min(100, Math.round((waterConsumed / (targets.waterMl || 1)) * 100));

  const filteredFoods = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return foods.filter((food) =>
      (foodCategory === 'ALL' || food.category === foodCategory) &&
      (!q || [food.name, food.category, food.cuisine, food.portion]
        .some((value) => String(value || '').toLowerCase().includes(q)))
    );
  }, [foods, searchQuery, foodCategory]);

  const handleCreateCustomFood = async (e) => {
    e.preventDefault();
    if (!customFood.name.trim()) return;
    const newFood = {
      name: customFood.name.trim(),
      portion: customFood.portion || '1 Serving',
      calories: customFood.calories === '' ? undefined : Number(customFood.calories),
      protein: Number(customFood.protein) || 0,
      carbs: Number(customFood.carbs) || 0,
      fat: Number(customFood.fat) || 0,
    };

    if (await handleAddFoodToPhase(newFood)) {
      setCustomFood({ name: '', portion: '1 Serving', calories: '', protein: '', carbs: '', fat: '' });
    }
  };

  const isToday = selectedDate === todayIsoDate;
  const isYesterday = selectedDate === yesterdayIsoDate;

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await nutritionService.getHistory(14);
      setHistoryData(res?.data || res);
    } catch (err) {
      console.error('[Nutrition History Error]:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (pageView === 'HISTORY') {
      fetchHistory();
    }
  }, [pageView]);

  const toggleExpandHistoryDay = (dateKey) => {
    setExpandedHistoryDays((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) {
        next.delete(dateKey);
      } else {
        next.add(dateKey);
      }
      return next;
    });
  };

  const handleCopyHistoryDayMeals = async (sourceDateKey) => {
    setCopyingMeals(true);
    setCopyFeedback('');
    setNutritionError('');
    try {
      const response = await nutritionService.copyDay({
        fromDateKey: sourceDateKey,
        toDateKey: todayIsoDate,
      });
      applyDailyResponse(response);
      setSelectedDate(todayIsoDate);
      setPageView('LOG');
      setCopyFeedback(`Successfully duplicated meals from ${formatSelectedDate(sourceDateKey)} into today's log!`);
      setTimeout(() => setCopyFeedback(''), 4500);
    } catch (err) {
      setNutritionError(err?.message || `Could not copy meals from ${sourceDateKey}.`);
    } finally {
      setCopyingMeals(false);
    }
  };

  const quickDateStrip = useMemo(() => {
    const list = [];
    const base = new Date();
    for (let i = 4; i >= -2; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const iso = getLocalDateKey(d);
      const isDayToday = iso === todayIsoDate;
      const isDayYesterday = iso === yesterdayIsoDate;
      const dayName = isDayToday ? 'Today' : isDayYesterday ? 'Yest' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.getDate();
      list.push({
        iso,
        dayName,
        dayNum,
        isToday: isDayToday,
        isYesterday: isDayYesterday,
      });
    }
    return list;
  }, [todayIsoDate, yesterdayIsoDate]);

  const handleCopyYesterdayMeals = async () => {
    setCopyingMeals(true);
    setCopyFeedback('');
    setNutritionError('');
    try {
      const response = await nutritionService.copyDay({
        fromDateKey: yesterdayIsoDate,
        toDateKey: selectedDate,
      });
      applyDailyResponse(response);
      setCopyFeedback(`Successfully duplicated yesterday's logged food into ${isToday ? 'today' : formatSelectedDate(selectedDate)}!`);
      setTimeout(() => setCopyFeedback(''), 4000);
    } catch (err) {
      setNutritionError(err?.message || 'Could not copy meals from yesterday. Ensure meals were logged yesterday.');
    } finally {
      setCopyingMeals(false);
    }
  };

  const formatSelectedDate = (dateKey) => {
    const date = new Date(`${dateKey}T12:00:00`);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.06),transparent_70%)]" />

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        
        {/* Header Hero & Date Switcher */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Utensils className="w-5 h-5 text-[#E10600]" />
              <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
                Nutrition & Meal Tracking
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
              NUTRITION
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl leading-relaxed">
              Log meals and water, follow profile-based calorie and macro suggestions, and review your intake by day.
            </p>
          </div>

          {/* Date Selector & Target Config */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
            {(role === 'ADMIN' || role === 'SUPER_ADMIN') && (
              <a
                href="http://localhost:5174/foods"
                target="_blank"
                rel="noreferrer"
                title="Manage Foods in Admin Portal"
                className="min-h-[44px] px-3.5 py-2 bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 rounded-2xl text-xs font-mono text-red-300 hover:text-white transition-all flex items-center gap-1.5"
              >
                <span>Admin Foods</span>
                <ExternalLink className="w-3.5 h-3.5 text-red-400" />
              </a>
            )}
            <div className="flex items-center bg-[#141414] border border-white/10 rounded-2xl p-1 gap-1">
              <button
                onClick={() => shiftDate(-1)}
                aria-label="Previous Day"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-neutral-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setIsLoading(true);
                      setMeals({});
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="bg-transparent text-xs font-mono font-bold text-white border-none outline-none cursor-pointer"
                />
                {!isToday && (
                  <button
                    onClick={() => {
                      setIsLoading(true);
                      setMeals({});
                      setSelectedDate(todayIsoDate);
                    }}
                    className="px-2 py-0.5 rounded-md bg-[#E10600]/20 hover:bg-[#E10600]/30 text-[#E10600] text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer"
                  >
                    Today
                  </button>
                )}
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

            <Link
              to="/nutrition/analytics"
              className="min-h-[44px] px-3.5 py-2 bg-[#141414] hover:bg-[#1E1E1E] border border-emerald-500/30 hover:border-emerald-500/60 rounded-2xl text-xs font-mono text-emerald-400 hover:text-emerald-300 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Analytics & Targets</span>
            </Link>
          </div>
        </div>

        {/* Navigation & Mode Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPageView('LOG')}
              className={`min-h-[40px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                pageView === 'LOG'
                  ? 'border-[#E10600] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Daily Meals & Water
            </button>
            <button
              onClick={() => setPageView('HISTORY')}
              className={`min-h-[40px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                pageView === 'HISTORY'
                  ? 'border-[#E10600] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              14-Day History & Trends
            </button>
          </div>

          {/* Quick Date Pills (When in Daily Log view) */}
          {pageView === 'LOG' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setIsLoading(true);
                  setMeals({});
                  setSelectedDate(yesterdayIsoDate);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer border ${
                  isYesterday
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold'
                    : 'bg-[#141414] border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                Yesterday
              </button>
              <button
                onClick={() => {
                  setIsLoading(true);
                  setMeals({});
                  setSelectedDate(todayIsoDate);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer border ${
                  isToday
                    ? 'bg-[#E10600]/20 border-[#E10600]/40 text-white font-bold'
                    : 'bg-[#141414] border-white/10 text-neutral-400 hover:text-white'
                }`}
              >
                Today
              </button>
              {isToday && (
                <button
                  onClick={handleCopyYesterdayMeals}
                  disabled={copyingMeals}
                  title="Copy meals from yesterday into today's log"
                  className="px-3 py-1.5 rounded-xl bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 hover:border-white/20 text-xs font-mono text-neutral-300 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{copyingMeals ? 'Copying...' : "Duplicate Yesterday's Meals"}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── 7-DAY INTERACTIVE QUICK STRIP ── */}
        {pageView === 'LOG' && (
          <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-2.5 flex items-center justify-between gap-1.5 sm:gap-2 shadow-xl overflow-x-auto">
            <button
              onClick={() => shiftDate(-1)}
              title="Previous Day"
              aria-label="Previous Day"
              className="min-h-[42px] min-w-[36px] flex items-center justify-center text-neutral-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-around">
              {quickDateStrip.map((item) => {
                const isSelected = item.iso === selectedDate;
                return (
                  <button
                    key={item.iso}
                    onClick={() => {
                      if (item.iso !== selectedDate) {
                        setIsLoading(true);
                        setMeals({});
                        setSelectedDate(item.iso);
                      }
                    }}
                    className={`flex-1 min-w-[48px] max-w-[120px] py-1.5 px-1 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? item.isYesterday
                          ? 'bg-amber-500/25 border border-amber-500/60 text-amber-200 shadow-md shadow-amber-950/40'
                          : item.isToday
                          ? 'bg-[#E10600]/25 border border-[#E10600]/60 text-white shadow-md shadow-red-950/40'
                          : 'bg-white/15 border border-white/30 text-white'
                        : 'bg-[#0B0B0B] border border-white/5 hover:border-white/15 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase font-bold tracking-wider">
                      {item.dayName}
                    </span>
                    <span className="text-sm font-bold font-mono text-white mt-0.5">
                      {item.dayNum}
                    </span>
                    {item.isToday && (
                      <span className="w-1 h-1 rounded-full bg-[#E10600] mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => shiftDate(1)}
              title="Next Day"
              aria-label="Next Day"
              className="min-h-[42px] min-w-[36px] flex items-center justify-center text-neutral-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Contextual Banners */}
        {copyFeedback && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
        )}

        {pageView === 'LOG' && isYesterday && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>You are viewing yesterday&apos;s log ({formatSelectedDate(selectedDate)}). Any items logged or edited will apply to yesterday.</span>
            </div>
            <button
              onClick={() => {
                setIsLoading(true);
                setMeals({});
                setSelectedDate(todayIsoDate);
              }}
              className="px-3 py-1 rounded-lg bg-[#E10600] hover:bg-[#C40500] text-white font-bold text-[10px] font-mono uppercase shrink-0 cursor-pointer"
            >
              Jump to Today
            </button>
          </div>
        )}

        {pageView === 'LOG' && !isToday && !isYesterday && (
          <div className="p-3.5 rounded-2xl bg-blue-950/40 border border-blue-500/40 text-xs text-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Viewing historical nutrition record: <strong>{formatSelectedDate(selectedDate)}</strong>.</span>
            </div>
            <button
              onClick={() => {
                setIsLoading(true);
                setMeals({});
                setSelectedDate(todayIsoDate);
              }}
              className="px-3 py-1 rounded-lg bg-[#E10600] hover:bg-[#C40500] text-white font-bold text-[10px] font-mono uppercase shrink-0 cursor-pointer"
            >
              Jump to Today
            </button>
          </div>
        )}

        {nutritionError && (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200">
            {nutritionError}
          </div>
        )}
        {isLoading && (
          <div className="rounded-xl border border-white/10 bg-[#141414] px-4 py-3 text-sm text-neutral-300" role="status">
            Loading your nutrition log…
          </div>
        )}

        {/* ── CONDITIONAL VIEW: LOG VS HISTORY ── */}
        {pageView === 'LOG' ? (
          <>
            {/* ── MACRO & CALORIC TELEMETRY HUD ── */}
            <section className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.06),transparent_70%)]" />

          {/* Calorie Dial Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                {isToday ? 'Calories today' : `Calories (${formatSelectedDate(selectedDate)})`}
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
                {totals.calories <= targets.calories ? (
                  <span className="text-emerald-400 font-bold">{formatNumber(caloriesRemaining)} kcal remaining</span>
                ) : (
                  <span className="text-amber-400 font-bold">Over target by {formatNumber(totals.calories - targets.calories)} kcal</span>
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
          <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-4 border-t border-white/[0.06]">
            {/* Protein Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1 sm:gap-1.5 truncate">
                  <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Protein</span>
                </span>
                <span className="text-[10px] sm:text-xs font-mono text-neutral-400">
                  {proteinPercent}%
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
                <div className="text-base sm:text-xl font-mono font-black text-white tabular-nums">
                  {totals.protein}g
                </div>
                <div className="text-[9px] sm:text-xs font-mono text-neutral-500">
                  target {targets.protein}g
                </div>
              </div>
              <div className="w-full h-1.5 sm:h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${proteinPercent}%` }}
                />
              </div>
            </div>

            {/* Carbs Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-mono uppercase text-amber-400 font-bold flex items-center gap-1 sm:gap-1.5 truncate">
                  <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">Carbs</span>
                </span>
                <span className="text-[10px] sm:text-xs font-mono text-neutral-400">
                  {carbsPercent}%
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
                <div className="text-base sm:text-xl font-mono font-black text-white tabular-nums">
                  {totals.carbs}g
                </div>
                <div className="text-[9px] sm:text-xs font-mono text-neutral-500">
                  target {targets.carbs}g
                </div>
              </div>
              <div className="w-full h-1.5 sm:h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${carbsPercent}%` }}
                />
              </div>
            </div>

            {/* Fats Card */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] sm:text-xs font-mono uppercase text-sky-400 font-bold flex items-center gap-1 sm:gap-1.5 truncate">
                  <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-400 shrink-0" />
                  <span className="truncate">Fats</span>
                </span>
                <span className="text-[10px] sm:text-xs font-mono text-neutral-400">
                  {fatPercent}%
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
                <div className="text-base sm:text-xl font-mono font-black text-white tabular-nums">
                  {totals.fat}g
                </div>
                <div className="text-[9px] sm:text-xs font-mono text-neutral-500">
                  target {targets.fat}g
                </div>
              </div>
              <div className="w-full h-1.5 sm:h-2 bg-[#141414] rounded-full overflow-hidden border border-white/5">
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
                  Water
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
                disabled={isSaving}
                className="min-h-[38px] px-3 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-mono text-neutral-300 hover:text-white transition-all cursor-pointer active:scale-95"
              >
                +250 ml (Glass)
              </button>
              <button
                onClick={() => saveWater(waterConsumed + 500)}
                disabled={isSaving}
                className="min-h-[38px] px-3 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-mono text-neutral-300 hover:text-white transition-all cursor-pointer active:scale-95"
              >
                +500 ml (Shaker)
              </button>
              <button
                onClick={() => saveWater(0)}
                disabled={isSaving}
                title="Reset Water Counter"
                className="min-h-[38px] px-2.5 bg-[#141414] hover:bg-red-950/40 border border-white/10 hover:border-red-500/40 rounded-xl text-neutral-500 hover:text-red-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {recommendedTargets && (
          <section className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-[#E10600]" />
                Suggested daily targets
              </h2>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-neutral-300">
                <span><strong className="text-white">{recommendedTargets.calories}</strong> kcal</span>
                <span><strong className="text-white">{recommendedTargets.protein} g</strong> protein
                  {recommendedTargets.weightKg ? ` (${(recommendedTargets.protein / recommendedTargets.weightKg).toFixed(1)} g/kg)` : ''}
                </span>
                <span><strong className="text-white">{recommendedTargets.carbs} g</strong> carbs</span>
                <span><strong className="text-white">{recommendedTargets.fat} g</strong> fat</span>
                <span><strong className="text-white">{recommendedTargets.waterMl} ml</strong> water</span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">{recommendedTargets.note}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                setTempTargets(recommendedTargets);
                setIsSaving(true);
                setNutritionError('');
                try {
                  const response = await nutritionService.updateTargets({
                    dateKey: selectedDate,
                    targets: {
                      calories: Number(recommendedTargets.calories),
                      protein: Number(recommendedTargets.protein),
                      carbs: Number(recommendedTargets.carbs),
                      fat: Number(recommendedTargets.fat),
                      waterMl: Number(recommendedTargets.waterMl),
                    },
                  });
                  applyDailyResponse(response);
                } catch (error) {
                  setNutritionError(error?.message || 'Could not apply suggested targets.');
                } finally {
                  setIsSaving(false);
                }
              }}
              disabled={isSaving}
              className="min-h-[40px] px-4 rounded-xl bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-xs font-bold text-white transition-colors"
            >
              Use suggestion
            </button>
          </section>
        )}
        {isMinor && (
          <section className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 text-sm text-neutral-300">
            Personalized calorie suggestions are disabled for athletes under 18. Ask a parent or qualified health professional for nutrition guidance.
          </section>
        )}
        {!hasProfileWeight && !isMinor && (
          <section className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 text-sm text-neutral-300">
            Add your current weight to get a personalized calorie, protein, and hydration suggestion.{' '}
            <Link to="/profile" className="font-semibold text-red-400 hover:text-red-300 underline underline-offset-2">
              Update your profile
            </Link>
          </section>
        )}

        {/* ── MEAL PHASES & LOG ENTRIES ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold font-brand text-white uppercase tracking-wider flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#E10600]" />
              Meals
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-neutral-400">
                Log food by meal
              </span>
              {Object.values(meals).some((items) => items && items.length > 0) && (
                <button
                  onClick={handleClearDay}
                  disabled={isSaving}
                  className="px-2.5 py-1 rounded-lg border border-red-500/30 bg-red-950/30 text-xs font-mono font-semibold text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-colors cursor-pointer"
                >
                  Clear day
                </button>
              )}
            </div>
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

                    <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto mt-1 sm:mt-0">
                      <div className="text-left sm:text-right font-mono text-[11px] sm:text-xs text-neutral-300">
                        <span className="font-bold text-white">{phaseCalories} kcal</span>
                        <span className="text-neutral-500 mx-1">•</span>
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
                          setQuantity(1);
                        }}
                        disabled={isSaving}
                        className="min-h-[38px] px-3.5 py-1.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-md shadow-red-950/40 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add food</span>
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
                              {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion} • {item.calories} kcal ({item.protein}g P • {item.carbs}g C • {item.fat}g F)
                            </div>
                          </div>

                          <button
                            onClick={() => handleRemoveFood(item.entryId)}
                            disabled={isSaving}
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
              Nutrition note
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Protein suggestions use about <strong className="text-white">1.8 g per kg of body weight</strong>. Calorie needs are estimates, not medical advice. Food values are estimates per listed serving; recipes, cooking oil, and portion size can change actual calories and macros.
            </p>
          </div>
        </div>
      </>
    ) : (
      /* ── 14-DAY NUTRITION HISTORY & TRENDS VIEW ── */
      <div className="space-y-6">
        {/* Summary Telemetry */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#E10600]" />
              Days Tracked
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {historyData?.summary?.daysTracked || 0} / 14
            </div>
            <div className="text-[11px] text-neutral-500">Days with logged food</div>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Average Calories
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-amber-400 tabular-nums">
              {formatNumber(historyData?.summary?.averageCalories || 0)} kcal
            </div>
            <div className="text-[11px] text-neutral-500">Avg daily caloric intake</div>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              Average Protein
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-emerald-400 tabular-nums">
              {historyData?.summary?.averageProtein || 0} g
            </div>
            <div className="text-[11px] text-neutral-500">Avg daily protein synthesis</div>
          </div>
        </div>

        {/* Daily History List */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              <History className="w-4 h-4 text-[#E10600]" />
              14-Day Nutrition Log Records
            </h3>
            <span className="text-xs font-mono text-neutral-400">
              Select any day to inspect or log meals
            </span>
          </div>

          {historyLoading ? (
            <div className="py-12 flex items-center justify-center text-neutral-400 gap-2 text-xs">
              <RotateCcw className="w-4 h-4 animate-spin text-[#E10600]" />
              <span>Loading nutrition history...</span>
            </div>
          ) : !historyData?.history || historyData.history.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500">
              No historical nutrition records found.
            </div>
          ) : (
            <div className="space-y-3">
              {historyData.history.map((day) => {
                const isDayToday = day.dateKey === todayIsoDate;
                const isDayYesterday = day.dateKey === yesterdayIsoDate;
                const dateFormatted = formatSelectedDate(day.dateKey);
                const calRatio = Math.min(100, Math.round((day.totalCalories / (day.targetCalories || 2000)) * 100));

                const isExpanded = expandedHistoryDays.has(day.dateKey);

                return (
                  <div
                    key={day.dateKey}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                      day.hasEntries
                        ? 'bg-[#0B0B0B] border-white/10 hover:border-white/20'
                        : 'bg-black/40 border-white/5 opacity-75'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div
                        onClick={() => toggleExpandHistoryDay(day.dateKey)}
                        className="space-y-1.5 cursor-pointer flex-1"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm sm:text-base text-white">
                            {isDayToday ? 'Today' : isDayYesterday ? 'Yesterday' : dateFormatted}
                          </span>
                          <span className="text-[11px] font-mono text-neutral-500">
                            ({day.dateKey})
                          </span>
                          {day.hasEntries ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-950/50 text-emerald-400 border border-emerald-500/30">
                              {day.entriesCount} items logged
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-neutral-900 text-neutral-500 border border-neutral-800">
                              No entries
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-neutral-400 font-mono">
                          <span>
                            Calories: <strong className="text-white">{day.totalCalories}</strong> / {day.targetCalories} kcal ({calRatio}%)
                          </span>
                          <span>•</span>
                          <span>
                            Protein: <strong className="text-emerald-400">{day.totalProtein}g</strong> / {day.targetProtein}g
                          </span>
                          <span>•</span>
                          <span>
                            Carbs: <strong className="text-amber-300">{day.totalCarbs}g</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Fat: <strong className="text-sky-300">{day.totalFat}g</strong>
                          </span>
                          {day.waterConsumedMl > 0 && (
                            <>
                              <span>•</span>
                              <span>
                                Water: <strong className="text-blue-400">{day.waterConsumedMl}ml</strong>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                        {day.hasEntries && !isDayToday && (
                          <button
                            onClick={() => handleCopyHistoryDayMeals(day.dateKey)}
                            disabled={copyingMeals}
                            title={`Copy all meals from ${dateFormatted} to today's log`}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Copy to Today</span>
                          </button>
                        )}
                        <button
                          onClick={() => toggleExpandHistoryDay(day.dateKey)}
                          title={isExpanded ? 'Collapse items' : 'View logged items'}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 text-xs font-mono text-neutral-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                        >
                          <span>{isExpanded ? 'Hide Items' : 'View Items'}</span>
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setIsLoading(true);
                            setMeals({});
                            setSelectedDate(day.dateKey);
                            setPageView('LOG');
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E10600]/20 hover:bg-[#E10600]/30 border border-[#E10600]/40 text-xs font-semibold text-white transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                        >
                          <span>Log / Edit</span>
                        </button>
                      </div>
                    </div>

                    {/* Expandable Meal Breakdown for this History Day */}
                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-3">
                        {(!day.entries || day.entries.length === 0) ? (
                          <div className="text-center py-4 text-xs font-mono text-neutral-500 bg-[#141414] rounded-xl border border-white/5">
                            No meals were recorded on this day.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {MEAL_PHASES.map((phase) => {
                              const phaseItems = (day.entries || []).filter((e) => e.phase === phase.id);
                              if (phaseItems.length === 0) return null;
                              const pCalories = phaseItems.reduce((acc, i) => acc + Number(i.calories || 0), 0);
                              const pProtein = phaseItems.reduce((acc, i) => acc + Number(i.protein || 0), 0);
                              return (
                                <div key={phase.id} className="bg-[#141414] rounded-xl p-3 sm:p-3.5 border border-white/5 space-y-2">
                                  <div className="flex items-center justify-between text-[11px] font-mono uppercase font-bold text-neutral-400 border-b border-white/5 pb-1.5">
                                    <span className="text-white">{phase.name}</span>
                                    <span>
                                      {pCalories} kcal • <strong className="text-emerald-400">{pProtein}g P</strong>
                                    </span>
                                  </div>
                                  <div className="divide-y divide-white/[0.04]">
                                    {phaseItems.map((item, idx) => (
                                      <div key={item._id || `${item.name}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                                        <div className="min-w-0 pr-2">
                                          <div className="font-semibold text-white truncate">{item.name}</div>
                                          <div className="text-[10px] font-mono text-neutral-400">
                                            {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion}
                                          </div>
                                        </div>
                                        <div className="text-right font-mono text-[11px] text-neutral-300 shrink-0">
                                          <span className="font-bold text-white">{item.calories} kcal</span>
                                          <div className="text-[10px] text-neutral-400">
                                            <span className="text-emerald-400">{item.protein}P</span> • <span className="text-amber-300">{item.carbs}C</span> • <span className="text-sky-300">{item.fat}F</span>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    )}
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
                  Add food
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
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="food-quantity" className="text-xs font-semibold text-neutral-300">
                  Servings to log
                </label>
                <input
                  id="food-quantity"
                  type="number"
                  min="0.25"
                  max="10"
                  step="0.25"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(10, Math.max(0.25, Number(e.target.value) || 0.25)))}
                  className="w-24 min-h-[40px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>
              {activeTab === 'CODEX' ? (
                <>
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search foods (e.g. dal, roti, paneer, rice)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 bg-[#0B0B0B] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E10600] transition-colors"
                    />
                  </div>
                  <label className="block">
                    <span className="sr-only">Food category</span>
                    <select
                      value={foodCategory}
                      onChange={(e) => setFoodCategory(e.target.value)}
                      className="w-full min-h-[42px] bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-[#E10600]"
                    >
                      {FOOD_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category === 'ALL' ? 'All food categories' : category}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* List of foods */}
                  <div className="max-h-72 overflow-y-auto border border-white/10 rounded-2xl bg-[#0B0B0B] divide-y divide-white/[0.04]">
                    {filteredFoods.length === 0 ? (
                      <div className="p-6 text-center text-xs text-neutral-400 font-mono">
                        {foods.length === 0
                          ? (isFoodsLoading ? 'Loading the food catalogue…' : 'Food catalogue unavailable. Check your connection and reload.')
                          : `No foods match "${searchQuery}". Try another category or use Custom Food.`}
                      </div>
                    ) : (
                      filteredFoods.map((food) => (
                        <button
                          type="button"
                          key={food._id || food.slug}
                          onClick={() => handleAddFoodToPhase(food)}
                          disabled={isSaving}
                          className="w-full text-left p-3.5 flex items-center justify-between gap-3 hover:bg-[#181818] disabled:opacity-50 transition-colors cursor-pointer text-xs"
                        >
                          <span>
                            <span className="block font-semibold text-white text-xs sm:text-sm">{food.name}</span>
                            <span className="block text-[11px] font-mono text-neutral-400 mt-0.5">
                              {food.portion} · {food.cuisine} · <strong className="text-white">{food.calories} kcal</strong> ({food.protein}P · {food.carbs}C · {food.fat}F)
                            </span>
                          </span>
                          <span className="min-h-[38px] px-3 bg-[#1A1A1A] text-neutral-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1 shrink-0">
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </span>
                        </button>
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
                        Calories (kcal)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="20000"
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
                        min="0"
                        max="2000"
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
                        min="0"
                        max="2000"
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
                        min="0"
                        max="2000"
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
                    disabled={isSaving}
                    className="w-full min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 mt-2"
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
                  Daily calorie target (kcal)
                </label>
                <input
                  type="number"
                  required
                  min="500"
                  max="15000"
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
                    min="0"
                    max="1000"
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
                    min="0"
                    max="2000"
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
                    min="0"
                    max="1000"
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
                  min="500"
                  max="20000"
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
                  disabled={isSaving}
                  className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95"
                >
                  Save Targets
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={isClearConfirmOpen}
        onCancel={() => setIsClearConfirmOpen(false)}
        onConfirm={confirmClearDay}
        isLoading={isSaving}
        title="Clear Food Log?"
        message={`Clear all food entries for ${isToday ? 'today' : formatSelectedDate(selectedDate)}?`}
        confirmLabel="Clear Entries"
        variant="danger"
      />
    </div>
  );
};

export default NutritionPage;
