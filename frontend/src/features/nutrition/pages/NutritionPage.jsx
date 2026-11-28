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
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 md:pb-12">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Header Hero & Date Switcher */}
        <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Utensils className="w-5 h-5 text-brand" />
              <h1 className="text-2xl sm:text-3xl font-brand font-bold text-ink tracking-tight">
                Nutrition
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-muted mt-1.5 max-w-xl leading-relaxed">
              Log meals and water, manage daily calorie and macro targets, and track 14-day intake trends.
            </p>
          </div>

          {/* Date Selector & Target Config */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
            {(role === 'ADMIN' || role === 'SUPER_ADMIN') && (
              <a
                href="http://localhost:5174/foods"
                target="_blank"
                rel="noreferrer"
                title="Manage foods in admin portal"
                className="min-h-[42px] px-3.5 py-2 rr-alert-danger hover:opacity-90 rounded-[10px] text-xs font-semibold transition-opacity flex items-center gap-1.5"
              >
                <span>Admin foods</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <div className="flex items-center bg-surface border border-line rounded-[10px] p-1 gap-1">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                aria-label="Previous Day"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer"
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
                  className="bg-transparent text-xs font-mono font-semibold text-ink border-none outline-none cursor-pointer"
                />
                {!isToday && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoading(true);
                      setMeals({});
                      setSelectedDate(todayIsoDate);
                    }}
                    className="px-2 py-0.5 rounded-[5px] bg-brand/10 hover:bg-brand/20 text-brand-ink text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    Today
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => shiftDate(1)}
                aria-label="Next Day"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setTempTargets(targets);
                setIsEditingTargets(true);
              }}
              className="min-h-[42px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-[10px] text-xs font-semibold text-ink-2 hover:text-ink transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Target className="w-4 h-4 text-brand" />
              <span>Targets</span>
            </button>

            <Link
              to="/nutrition/analytics"
              className="min-h-[42px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-[10px] text-xs font-semibold text-[var(--success-ink)] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Calculator &amp; Targets</span>
            </Link>
          </div>
        </div>

        {/* Navigation & Mode Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageView('LOG')}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                pageView === 'LOG'
                  ? 'border-brand text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Daily log
            </button>
            <button
              type="button"
              onClick={() => setPageView('HISTORY')}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                pageView === 'HISTORY'
                  ? 'border-brand text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              14-day history
            </button>
          </div>

          {/* Quick Date Pills */}
          {pageView === 'LOG' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setMeals({});
                  setSelectedDate(yesterdayIsoDate);
                }}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer border ${
                  isYesterday
                    ? 'rr-alert-warn'
                    : 'bg-surface border-line text-muted hover:text-ink'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setMeals({});
                  setSelectedDate(todayIsoDate);
                }}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer border ${
                  isToday
                    ? 'bg-brand/10 border-brand/40 text-brand-ink'
                    : 'bg-surface border-line text-muted hover:text-ink'
                }`}
              >
                Today
              </button>
              {isToday && (
                <button
                  type="button"
                  onClick={handleCopyYesterdayMeals}
                  disabled={copyingMeals}
                  title="Copy meals from yesterday into today's log"
                  className="px-3 py-1.5 rounded-[8px] bg-surface hover:bg-surface-2 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-muted" />
                  <span>{copyingMeals ? 'Copying...' : "Copy yesterday's meals"}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 7-Day Quick Strip */}
        {pageView === 'LOG' && (
          <div className="bg-surface border border-line rounded-[12px] p-2.5 flex items-center justify-between gap-1.5 sm:gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              title="Previous Day"
              aria-label="Previous Day"
              className="min-h-[42px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-around">
              {quickDateStrip.map((item) => {
                const isSelected = item.iso === selectedDate;
                return (
                  <button
                    type="button"
                    key={item.iso}
                    onClick={() => {
                      if (item.iso !== selectedDate) {
                        setIsLoading(true);
                        setMeals({});
                        setSelectedDate(item.iso);
                      }
                    }}
                    className={`flex-1 min-w-[48px] max-w-[120px] py-1.5 px-1 rounded-[9px] text-center flex flex-col items-center justify-center transition-colors cursor-pointer border ${
                      isSelected
                        ? item.isYesterday
                          ? 'rr-alert-warn'
                          : item.isToday
                          ? 'bg-brand/10 border-brand text-ink'
                          : 'bg-surface-3 border-line-strong text-ink'
                        : 'bg-surface-2 border-line hover:border-line-strong text-muted hover:text-ink'
                    }`}
                  >
                    <span className="text-[11px] font-mono font-semibold">
                      {item.dayName}
                    </span>
                    <span className="text-sm font-bold font-mono text-ink mt-0.5 tabular-nums">
                      {item.dayNum}
                    </span>
                    {item.isToday && (
                      <span className="w-1 h-1 rounded-full bg-brand mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              title="Next Day"
              aria-label="Next Day"
              className="min-h-[42px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Contextual Banners */}
        {copyFeedback && (
          <div className="p-3.5 rounded-[10px] rr-alert-success text-xs sm:text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
        )}

        {pageView === 'LOG' && isYesterday && (
          <div className="p-3.5 rounded-[10px] rr-alert-warn text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Viewing yesterday&apos;s log ({formatSelectedDate(selectedDate)}). Any changes will apply to yesterday.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setMeals({});
                setSelectedDate(todayIsoDate);
              }}
              className="px-3 py-1.5 rounded-[8px] bg-brand hover:bg-brand-hover text-white font-semibold text-xs shrink-0 cursor-pointer"
            >
              Jump to today
            </button>
          </div>
        )}

        {pageView === 'LOG' && !isToday && !isYesterday && (
          <div className="p-3.5 rounded-[10px] rr-alert-info text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Viewing log for <strong>{formatSelectedDate(selectedDate)}</strong>.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setMeals({});
                setSelectedDate(todayIsoDate);
              }}
              className="px-3 py-1.5 rounded-[8px] bg-brand hover:bg-brand-hover text-white font-semibold text-xs shrink-0 cursor-pointer"
            >
              Jump to today
            </button>
          </div>
        )}

        {nutritionError && (
          <div role="alert" className="rounded-[10px] rr-alert-danger px-4 py-3 text-sm">
            {nutritionError}
          </div>
        )}
        {isLoading && (
          <div className="rounded-[10px] border border-line bg-surface px-4 py-3 text-sm text-ink-2" role="status">
            Loading nutrition log…
          </div>
        )}

        {/* Log vs History */}
        {pageView === 'LOG' ? (
          <>
            {/* Calorie & Macro Summary */}
            <section className="bg-surface border border-line rounded-[12px] p-5 sm:p-7 space-y-6">
              {/* Calorie Progress */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-muted">
                    {isToday ? 'Calories today' : `Calories (${formatSelectedDate(selectedDate)})`}
                  </div>
                  <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                    <span className="text-3xl sm:text-4xl font-bold font-mono text-ink">
                      {formatNumber(totals.calories)}
                    </span>
                    <span className="text-sm font-mono text-muted">
                      / {formatNumber(targets.calories)} kcal
                    </span>
                  </div>
                  <div className="text-xs font-mono mt-1 tabular-nums">
                    {totals.calories <= targets.calories ? (
                      <span className="text-[var(--success-ink)] font-semibold">{formatNumber(caloriesRemaining)} kcal remaining</span>
                    ) : (
                      <span className="text-[var(--warn-ink)] font-semibold">Over target by {formatNumber(totals.calories - targets.calories)} kcal</span>
                    )}
                  </div>
                </div>

                <div className="w-full sm:w-64 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-muted">Daily budget</span>
                    <span className="text-ink font-semibold">{calPercent}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-surface-2 rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-brand transition-all duration-300"
                      style={{ width: `${calPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Big 3 Macros */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 border-t border-line">
                {/* Protein */}
                <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--success-ink)] flex items-center gap-1 truncate">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Protein</span>
                    </span>
                    <span className="text-xs font-mono text-muted tabular-nums">
                      {proteinPercent}%
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
                    <div className="text-base sm:text-xl font-mono font-bold text-ink">
                      {totals.protein}g
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      of {targets.protein}g
                    </div>
                  </div>
                  <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${proteinPercent}%` }}
                    />
                  </div>
                </div>

                {/* Carbs */}
                <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--warn-ink)] flex items-center gap-1 truncate">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Carbs</span>
                    </span>
                    <span className="text-xs font-mono text-muted tabular-nums">
                      {carbsPercent}%
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
                    <div className="text-base sm:text-xl font-mono font-bold text-ink">
                      {totals.carbs}g
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      of {targets.carbs}g
                    </div>
                  </div>
                  <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${carbsPercent}%` }}
                    />
                  </div>
                </div>

                {/* Fats */}
                <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--info-ink)] flex items-center gap-1 truncate">
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Fat</span>
                    </span>
                    <span className="text-xs font-mono text-muted tabular-nums">
                      {fatPercent}%
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
                    <div className="text-base sm:text-xl font-mono font-bold text-ink">
                      {totals.fat}g
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      of {targets.fat}g
                    </div>
                  </div>
                  <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${fatPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Water Tracker */}
              <div className="bg-surface-2 border border-line rounded-[10px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 tabular-nums">
                    <Droplets className="w-4 h-4 text-[var(--info-ink)]" />
                    <span className="text-xs font-semibold text-ink">
                      Water
                    </span>
                    <span className="text-xs font-mono text-[var(--info-ink)] font-semibold">
                      {waterConsumed} / {targets.waterMl} ml ({waterPercent}%)
                    </span>
                  </div>
                  <div className="w-full sm:w-80 h-2 bg-surface rounded-full overflow-hidden border border-line">
                    <div
                      className="h-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${waterPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => saveWater(waterConsumed + 250)}
                    disabled={isSaving}
                    className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-[8px] text-xs font-mono text-ink-2 hover:text-ink transition-colors cursor-pointer"
                  >
                    +250 ml (Glass)
                  </button>
                  <button
                    type="button"
                    onClick={() => saveWater(waterConsumed + 500)}
                    disabled={isSaving}
                    className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-[8px] text-xs font-mono text-ink-2 hover:text-ink transition-colors cursor-pointer"
                  >
                    +500 ml (Bottle)
                  </button>
                  <button
                    type="button"
                    onClick={() => saveWater(0)}
                    disabled={isSaving}
                    title="Reset water counter"
                    aria-label="Reset water counter"
                    className="min-h-[38px] px-2.5 bg-surface border border-line hover:border-brand rounded-[8px] text-muted hover:text-brand-ink transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {recommendedTargets && (
              <section className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                    <Target className="w-4 h-4 text-brand" />
                    Suggested daily targets
                  </h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-ink-2 tabular-nums">
                    <span><strong className="text-ink">{recommendedTargets.calories}</strong> kcal</span>
                    <span><strong className="text-ink">{recommendedTargets.protein} g</strong> protein
                      {recommendedTargets.weightKg ? ` (${(recommendedTargets.protein / recommendedTargets.weightKg).toFixed(1)} g/kg)` : ''}
                    </span>
                    <span><strong className="text-ink">{recommendedTargets.carbs} g</strong> carbs</span>
                    <span><strong className="text-ink">{recommendedTargets.fat} g</strong> fat</span>
                    <span><strong className="text-ink">{recommendedTargets.waterMl} ml</strong> water</span>
                  </div>
                  <p className="text-xs text-muted mt-1">{recommendedTargets.note}</p>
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
                  className="min-h-[40px] px-4 rounded-[9px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
                >
                  Apply suggestion
                </button>
              </section>
            )}
            {isMinor && (
              <section className="bg-surface border border-line rounded-[12px] p-4 text-sm text-ink-2">
                Personalized calorie suggestions are disabled for athletes under 18. Ask a parent or qualified health professional for nutrition guidance.
              </section>
            )}
            {!hasProfileWeight && !isMinor && (
              <section className="bg-surface border border-line rounded-[12px] p-4 text-sm text-ink-2">
                Add your current weight to get a personalized calorie, protein, and hydration suggestion.{' '}
                <Link to="/profile" className="font-semibold text-brand-ink hover:underline underline-offset-2">
                  Update your profile
                </Link>
              </section>
            )}

            {/* Meal Phases & Log Entries */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold font-brand text-ink flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-brand" />
                  <span>Meals</span>
                </h2>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">
                    Log food by meal
                  </span>
                  {Object.values(meals).some((items) => items && items.length > 0) && (
                    <button
                      type="button"
                      onClick={handleClearDay}
                      disabled={isSaving}
                      className="px-2.5 py-1 rounded-[8px] rr-alert-danger text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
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
                      className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                        <div>
                          <h3 className="font-bold text-ink text-sm sm:text-base">{phase.name}</h3>
                          <p className="text-xs text-muted mt-0.5">{phase.subtitle}</p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto mt-1 sm:mt-0">
                          <div className="text-left sm:text-right font-mono text-xs text-ink-2 tabular-nums">
                            <span className="font-bold text-ink">{phaseCalories} kcal</span>
                            <span className="text-muted mx-1">·</span>
                            <span className="text-[var(--success-ink)] font-semibold">{phaseProtein}P</span>
                            <span className="text-muted mx-1">·</span>
                            <span className="text-[var(--warn-ink)]">{phaseCarbs}C</span>
                            <span className="text-muted mx-1">·</span>
                            <span className="text-[var(--info-ink)]">{phaseFat}F</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setActivePhase(phase.id);
                              setSearchQuery('');
                              setQuantity(1);
                            }}
                            disabled={isSaving}
                            className="min-h-[38px] px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-[9px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add food</span>
                          </button>
                        </div>
                      </div>

                      {/* Logged Items */}
                      {entries.length === 0 ? (
                        <div className="text-center py-4 text-xs text-muted">
                          No foods logged for this meal yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-line">
                          {entries.map((item) => (
                            <div
                              key={item.entryId}
                              className="py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-ink truncate">{item.name}</div>
                                <div className="text-xs font-mono text-muted tabular-nums">
                                  {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion} · {item.calories} kcal ({item.protein}g P · {item.carbs}g C · {item.fat}g F)
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveFood(item.entryId)}
                                disabled={isSaving}
                                title="Remove entry"
                                aria-label={`Remove ${item.name}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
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

            {/* Nutrition Note */}
            <div className="bg-surface border border-line rounded-[12px] p-5 sm:p-6 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-[10px] bg-brand/10 border border-brand/25 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-brand" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-ink font-brand">
                  Nutrition estimates
                </h4>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  Protein suggestions use roughly <strong className="text-ink">1.8 g per kg of bodyweight</strong>. Calorie targets are estimates, not medical advice, and actual food values vary with preparation and portions.
                </p>
              </div>
            </div>
          </>
        ) : (
          /* 14-Day History View */
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
                <div className="text-xs font-medium text-muted flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand" />
                  Days tracked
                </div>
                <div className="text-2xl sm:text-3xl font-brand font-bold text-ink tabular-nums">
                  {historyData?.summary?.daysTracked || 0} / 14
                </div>
                <div className="text-xs text-muted">Days with logged food</div>
              </div>

              <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
                <div className="text-xs font-medium text-muted flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[var(--warn-ink)]" />
                  Average calories
                </div>
                <div className="text-2xl sm:text-3xl font-brand font-bold text-[var(--warn-ink)] tabular-nums">
                  {formatNumber(historyData?.summary?.averageCalories || 0)} kcal
                </div>
                <div className="text-xs text-muted">Average daily intake</div>
              </div>

              <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
                <div className="text-xs font-medium text-muted flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[var(--success-ink)]" />
                  Average protein
                </div>
                <div className="text-2xl sm:text-3xl font-brand font-bold text-[var(--success-ink)] tabular-nums">
                  {historyData?.summary?.averageProtein || 0} g
                </div>
                <div className="text-xs text-muted">Average daily protein</div>
              </div>
            </div>

            {/* Daily History List */}
            <div className="bg-surface border border-line rounded-[12px] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-ink font-brand flex items-center gap-2">
                  <History className="w-4 h-4 text-brand" />
                  <span>14-day nutrition log</span>
                </h3>
                <span className="text-xs text-muted">
                  Select a day to view or log meals
                </span>
              </div>

              {historyLoading ? (
                <div className="py-12 flex items-center justify-center text-muted gap-2 text-xs">
                  <RotateCcw className="w-4 h-4 animate-spin text-brand" />
                  <span>Loading nutrition history...</span>
                </div>
              ) : !historyData?.history || historyData.history.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted">
                  No nutrition records found for the last 14 days.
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
                        className={`p-4 sm:p-5 rounded-[12px] border transition-colors ${
                          day.hasEntries
                            ? 'bg-surface-2 border-line hover:border-line-strong'
                            : 'bg-surface-2/40 border-line opacity-75'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div
                            onClick={() => toggleExpandHistoryDay(day.dateKey)}
                            className="space-y-1.5 cursor-pointer flex-1"
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm sm:text-base text-ink">
                                {isDayToday ? 'Today' : isDayYesterday ? 'Yesterday' : dateFormatted}
                              </span>
                              <span className="text-xs font-mono text-muted">
                                ({day.dateKey})
                              </span>
                              {day.hasEntries ? (
                                <span className="px-2 py-0.5 rounded-[5px] text-xs font-mono font-semibold rr-alert-success">
                                  {day.entriesCount} items
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-[5px] text-xs font-mono bg-surface text-muted border border-line">
                                  No entries
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted font-mono tabular-nums">
                              <span>
                                Calories: <strong className="text-ink">{day.totalCalories}</strong> / {day.targetCalories} kcal ({calRatio}%)
                              </span>
                              <span>·</span>
                              <span>
                                Protein: <strong className="text-[var(--success-ink)]">{day.totalProtein}g</strong> / {day.targetProtein}g
                              </span>
                              <span>·</span>
                              <span>
                                Carbs: <strong className="text-[var(--warn-ink)]">{day.totalCarbs}g</strong>
                              </span>
                              <span>·</span>
                              <span>
                                Fat: <strong className="text-[var(--info-ink)]">{day.totalFat}g</strong>
                              </span>
                              {day.waterConsumedMl > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    Water: <strong className="text-[var(--info-ink)]">{day.waterConsumedMl}ml</strong>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                            {day.hasEntries && !isDayToday && (
                              <button
                                type="button"
                                onClick={() => handleCopyHistoryDayMeals(day.dateKey)}
                                disabled={copyingMeals}
                                title={`Copy all meals from ${dateFormatted} to today's log`}
                                className="min-h-[38px] px-3 py-1.5 rounded-[9px] rr-alert-success text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Copy to today</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleExpandHistoryDay(day.dateKey)}
                              title={isExpanded ? 'Hide items' : 'View items'}
                              className="min-h-[38px] px-3 py-1.5 rounded-[9px] bg-surface hover:bg-surface-3 border border-line text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <span>{isExpanded ? 'Hide' : 'View items'}</span>
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-muted" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-muted" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsLoading(true);
                                setMeals({});
                                setSelectedDate(day.dateKey);
                                setPageView('LOG');
                              }}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-[9px] bg-brand/10 hover:bg-brand/20 border border-brand/35 text-xs font-semibold text-brand-ink transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <span>Edit</span>
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-line space-y-3">
                            {(!day.entries || day.entries.length === 0) ? (
                              <div className="text-center py-4 text-xs text-muted bg-surface rounded-[10px] border border-line">
                                No meals were logged on this day.
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {MEAL_PHASES.map((phase) => {
                                  const phaseItems = (day.entries || []).filter((e) => e.phase === phase.id);
                                  if (phaseItems.length === 0) return null;
                                  const pCalories = phaseItems.reduce((acc, i) => acc + Number(i.calories || 0), 0);
                                  const pProtein = phaseItems.reduce((acc, i) => acc + Number(i.protein || 0), 0);
                                  return (
                                    <div key={phase.id} className="bg-surface rounded-[10px] p-3.5 border border-line space-y-2">
                                      <div className="flex items-center justify-between text-xs font-semibold text-muted border-b border-line pb-1.5 tabular-nums">
                                        <span className="text-ink">{phase.name}</span>
                                        <span className="font-mono">
                                          {pCalories} kcal · <strong className="text-[var(--success-ink)]">{pProtein}g P</strong>
                                        </span>
                                      </div>
                                      <div className="divide-y divide-line">
                                        {phaseItems.map((item, idx) => (
                                          <div key={item._id || `${item.name}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                                            <div className="min-w-0 pr-2">
                                              <div className="font-semibold text-ink truncate">{item.name}</div>
                                              <div className="text-xs font-mono text-muted">
                                                {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion}
                                              </div>
                                            </div>
                                            <div className="text-right font-mono text-xs text-ink-2 shrink-0 tabular-nums">
                                              <span className="font-bold text-ink">{item.calories} kcal</span>
                                              <div className="text-[11px] text-muted">
                                                <span className="text-[var(--success-ink)]">{item.protein}P</span> · <span className="text-[var(--warn-ink)]">{item.carbs}C</span> · <span className="text-[var(--info-ink)]">{item.fat}F</span>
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

      {/* Add Food Modal */}
      {activePhase && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-3.5 sm:p-6">
          <div className="rr-modal w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-brand-ink">
                  {MEAL_PHASES.find((p) => p.id === activePhase)?.name}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-ink font-brand mt-0.5">
                  Add food
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePhase(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-line px-4 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('CODEX')}
                className={`min-h-[38px] px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'CODEX'
                    ? 'border-brand text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                Food library ({filteredFoods.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('CUSTOM')}
                className={`min-h-[38px] px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'CUSTOM'
                    ? 'border-brand text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                Custom food
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="food-quantity" className="text-xs font-semibold text-ink-2">
                  Servings
                </label>
                <input
                  id="food-quantity"
                  type="number"
                  min="0.25"
                  max="10"
                  step="0.25"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(10, Math.max(0.25, Number(e.target.value) || 0.25)))}
                  className="w-24 min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              {activeTab === 'CODEX' ? (
                <>
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search foods (e.g. dal, roti, paneer, rice)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 bg-input border border-line-strong rounded-[10px] text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand transition-colors"
                    />
                  </div>
                  <label className="block">
                    <span className="sr-only">Food category</span>
                    <select
                      value={foodCategory}
                      onChange={(e) => setFoodCategory(e.target.value)}
                      className="w-full min-h-[42px] bg-input border border-line-strong rounded-[10px] px-3 text-xs text-ink focus:outline-none focus:border-brand"
                    >
                      {FOOD_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category === 'ALL' ? 'All food categories' : category}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* List of foods */}
                  <div className="max-h-72 overflow-y-auto border border-line rounded-[10px] bg-surface-2 divide-y divide-line">
                    {filteredFoods.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted">
                        {foods.length === 0
                          ? (isFoodsLoading ? 'Loading food library…' : 'Food library unavailable. Check your connection and reload.')
                          : `No foods match "${searchQuery}". Try another category or add a custom food.`}
                      </div>
                    ) : (
                      filteredFoods.map((food) => (
                        <button
                          type="button"
                          key={food._id || food.slug}
                          onClick={() => handleAddFoodToPhase(food)}
                          disabled={isSaving}
                          className="w-full text-left p-3.5 flex items-center justify-between gap-3 hover:bg-surface-3 disabled:opacity-50 transition-colors cursor-pointer text-xs"
                        >
                          <span>
                            <span className="block font-semibold text-ink text-xs sm:text-sm">{food.name}</span>
                            <span className="block text-xs font-mono text-muted mt-0.5 tabular-nums">
                              {food.portion} · {food.cuisine} · <strong className="text-ink">{food.calories} kcal</strong> ({food.protein}P · {food.carbs}C · {food.fat}F)
                            </span>
                          </span>
                          <span className="min-h-[36px] px-3 bg-surface border border-line text-ink-2 rounded-[8px] text-xs font-semibold flex items-center gap-1 shrink-0">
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
                    <label className="text-xs font-semibold text-ink-2 block">
                      Food or meal name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chicken rice bowl, whey shake"
                      value={customFood.name}
                      onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                      className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-ink-2 block">
                        Serving size
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1 bowl, 200g"
                        value={customFood.portion}
                        onChange={(e) => setCustomFood({ ...customFood, portion: e.target.value })}
                        className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-ink-2 block">
                        Calories (kcal)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="20000"
                        placeholder="Auto from macros"
                        value={customFood.calories}
                        onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                        className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[var(--success-ink)] block">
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
                        className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[var(--warn-ink)] block">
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
                        className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[var(--info-ink)] block">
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
                        className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full min-h-[44px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 mt-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add custom food</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Targets Modal */}
      {isEditingTargets && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-3.5 sm:p-6">
          <div className="rr-modal w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-brand" />
                <h3 className="text-base font-bold text-ink font-brand">Edit daily targets</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingTargets(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Daily calorie target (kcal)
                </label>
                <input
                  type="number"
                  required
                  min="500"
                  max="15000"
                  value={tempTargets.calories}
                  onChange={(e) => setTempTargets({ ...tempTargets, calories: Number(e.target.value) })}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--success-ink)] block">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="1000"
                    value={tempTargets.protein}
                    onChange={(e) => setTempTargets({ ...tempTargets, protein: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--warn-ink)] block">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="2000"
                    value={tempTargets.carbs}
                    onChange={(e) => setTempTargets({ ...tempTargets, carbs: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--info-ink)] block">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="1000"
                    value={tempTargets.fat}
                    onChange={(e) => setTempTargets({ ...tempTargets, fat: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">
                  Daily water target (ml)
                </label>
                <input
                  type="number"
                  step="100"
                  required
                  min="500"
                  max="20000"
                  value={tempTargets.waterMl}
                  onChange={(e) => setTempTargets({ ...tempTargets, waterMl: Number(e.target.value) })}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsEditingTargets(false)}
                  className="flex-1 min-h-[44px] bg-surface-2 hover:bg-surface-3 border border-line rounded-[10px] text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 min-h-[44px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold cursor-pointer"
                >
                  Save targets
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
        title="Clear food log?"
        message={`Clear all food entries for ${isToday ? 'today' : formatSelectedDate(selectedDate)}?`}
        confirmLabel="Clear entries"
        variant="danger"
      />
    </div>
  );
};

export default NutritionPage;
