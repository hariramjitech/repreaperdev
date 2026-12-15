import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { nutritionService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { ADMIN_APP_URL } from '../../../config/env';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import NutritionHeaderControls from '../components/NutritionHeaderControls';
import NutritionSummaryCard from '../components/NutritionSummaryCard';
import MealPhaseList from '../components/MealPhaseList';
import NutritionHistoryView from '../components/NutritionHistoryView';
import NutritionCalculatorPanel from '../components/NutritionCalculatorPanel';
import NutritionManagerPanel from '../components/NutritionManagerPanel';
import FoodPickerModal from '../components/FoodPickerModal';
import EditFoodEntryModal from '../components/EditFoodEntryModal';
import EditTargetsModal from '../components/EditTargetsModal';
import { computeMeasurePayload, getLocalDateKey } from '../utils/portionMeasure';

const FOOD_CATEGORIES = ['ALL', 'PROTEIN', 'CARBS', 'FATS', 'DAIRY', 'FRUIT', 'VEGETABLE', 'MEALS', 'DRINKS'];
const BASE_TARGETS = { calories: 2000, protein: 120, carbs: 250, fat: 65, waterMl: 2500 };

const MEAL_PHASES = [
  { id: 'DAWN', name: 'Breakfast', subtitle: 'Your first meal of the day' },
  { id: 'MIDDAY', name: 'Lunch', subtitle: 'A meal to keep you fueled' },
  { id: 'PRE_WORKOUT', name: 'Pre-workout', subtitle: 'Food eaten before training' },
  { id: 'POST_WORKOUT', name: 'Post-workout', subtitle: 'Food eaten after training' },
  { id: 'TWILIGHT', name: 'Dinner', subtitle: 'Your evening meal' },
];

const formatSelectedDate = (dateKey) => {
  const date = new Date(`${dateKey}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
};

function groupDailyMeals(entries = []) {
  const groupedMeals = {};
  entries.forEach((entry) => {
    const phaseEntries = groupedMeals[entry.phase] || [];
    phaseEntries.push({ ...entry, entryId: entry._id });
    groupedMeals[entry.phase] = phaseEntries;
  });
  return groupedMeals;
}

export const NutritionPage = () => {
  const { role } = useAuthContext();
  const [todayIsoDate, setTodayIsoDate] = useState(() => getLocalDateKey(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey(new Date()));

  const yesterdayIsoDate = useMemo(() => {
    const d = new Date(`${todayIsoDate}T12:00:00`);
    d.setDate(d.getDate() - 1);
    return getLocalDateKey(d);
  }, [todayIsoDate]);

  useEffect(() => {
    const syncToday = () => {
      const currentToday = getLocalDateKey(new Date());
      if (currentToday !== todayIsoDate) {
        setTodayIsoDate(currentToday);
        setSelectedDate(currentToday);
      }
    };

    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

    const midnightTimer = setTimeout(syncToday, msUntilMidnight);
    const intervalTimer = setInterval(syncToday, 30 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };

    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(midnightTimer);
      clearInterval(intervalTimer);
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [todayIsoDate]);

  const [pageView, setPageView] = useState('LOG');
  const [copyingMeals, setCopyingMeals] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');
  const [expandedHistoryDays, setExpandedHistoryDays] = useState(() => new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [foodCategory, setFoodCategory] = useState('ALL');
  const [foodCuisine, setFoodCuisine] = useState('ALL');
  const [macroFocus, setMacroFocus] = useState('ALL');
  const [saveToMyLibrary, setSaveToMyLibrary] = useState(true);
  const [measureUnit, setMeasureUnit] = useState('COUNT');
  const [measureAmount, setMeasureAmount] = useState(1);
  const [activePhase, setActivePhase] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedFoodSearch, setDebouncedFoodSearch] = useState('');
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
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFoodSearch(searchQuery.trim());
    }, searchQuery ? 300 : 0);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const dailyQuery = useQuery({
    queryKey: queryKeys.nutrition.daily(selectedDate),
    queryFn: () => nutritionService.getDaily(selectedDate),
  });

  const foodsQuery = useQuery({
    queryKey: ['nutrition-foods', foodCategory, foodCuisine, macroFocus, debouncedFoodSearch],
    queryFn: async () => {
      const params = { limit: 150 };
      if (foodCategory && foodCategory !== 'ALL') params.category = foodCategory;
      if (foodCuisine && foodCuisine !== 'ALL') params.cuisine = foodCuisine;
      if (macroFocus && macroFocus !== 'ALL') params.macroFocus = macroFocus;
      if (debouncedFoodSearch) params.search = debouncedFoodSearch;
      const response = await nutritionService.listFoods(params);
      return response?.data?.foods || [];
    },
    staleTime: 60 * 1000,
  });

  const foodFiltersQuery = useQuery({
    queryKey: ['nutrition-food-filters'],
    enabled: Boolean(activePhase),
    queryFn: async () => {
      const res = await nutritionService.getFoodFilters();
      return res?.data?.cuisines || ['ALL'];
    },
    staleTime: 10 * 60 * 1000,
  });

  const managerQuery = useQuery({
    queryKey: ['nutrition-manager'],
    queryFn: async () => {
      const res = await nutritionService.getManager();
      return res?.data || { customFoods: [], mealTemplates: [] };
    },
    staleTime: 60 * 1000,
  });

  const smartFoodsQuery = useQuery({
    queryKey: ['nutrition-smart-foods', foodCategory, foodCuisine, macroFocus, debouncedFoodSearch],
    enabled: Boolean(activePhase && debouncedFoodSearch.length >= 2),
    queryFn: async () => {
      const res = await nutritionService.smartSearchFoods(debouncedFoodSearch, foodCategory, 15, {
        cuisine: foodCuisine,
        macroFocus,
      });
      return res?.data?.foods || res?.foods || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const browserTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    } catch {
      return undefined;
    }
  }, []);

  const historyQuery = useQuery({
    queryKey: [...queryKeys.nutrition.history(14), todayIsoDate],
    enabled: pageView === 'HISTORY',
    queryFn: async () => {
      const res = await nutritionService.getHistory(14, browserTimeZone);
      return res?.data || res;
    },
  });

  const daily = dailyQuery.data?.data?.daily || null;
  const meals = useMemo(() => (daily ? groupDailyMeals(daily.entries || []) : {}), [daily]);
  const waterConsumed = Number(daily?.waterConsumedMl) || 0;
  const targets = daily?.targets || daily?.recommendation || BASE_TARGETS;
  const recommendedTargets = daily?.recommendation || null;
  const hasProfileWeight = Boolean(daily?.hasProfileWeight);
  const isMinor = Boolean(daily?.isMinor);

  const foods = useMemo(() => foodsQuery.data || [], [foodsQuery.data]);
  const nutritionError =
    actionError ||
    dailyQuery.error?.message ||
    foodsQuery.error?.message ||
    '';

  const applyDailyResponse = (response, targetDateKey = selectedDate) => {
    if (!response?.data?.daily) throw new Error('The nutrition update was not saved.');
    queryClient.setQueryData(queryKeys.nutrition.daily(targetDateKey), response);
    queryClient.invalidateQueries({ queryKey: queryKeys.nutrition.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
    setActionError('');
  };

  const handleAddFoodToPhase = async (foodItem) => {
    if (!activePhase) return false;
    setIsSaving(true);
    setActionError('');
    try {
      const isCustomFoodItem = !foodItem._id && !foodItem.slug;
      const customPortion = isCustomFoodItem
        ? (measureUnit === 'GRAMS' && (!foodItem.portion || foodItem.portion === '1 Serving')
            ? `${measureAmount || 100}g`
            : foodItem.portion || '1 Serving')
        : foodItem.portion;

      const measure = computeMeasurePayload({
        portion: customPortion,
        measureUnit,
        measureAmount,
      });
      const payload = {
        dateKey: selectedDate,
        phase: activePhase,
        quantity: measure.quantity,
        measureUnit: measure.measureUnit,
        measureAmount: measure.measureAmount,
      };
      if (!isCustomFoodItem) {
        payload.foodId = foodItem.slug || foodItem._id;
      } else {
        payload.customFood = {
          name: foodItem.name,
          portion: customPortion,
          calories:
            foodItem.calories !== undefined && foodItem.calories !== ''
              ? Number(foodItem.calories)
              : undefined,
          protein: Number(foodItem.protein) || 0,
          carbs: Number(foodItem.carbs) || 0,
          fat: Number(foodItem.fat) || 0,
        };
      }
      const response = await nutritionService.addEntry(payload);
      applyDailyResponse(response);
      setActivePhase(null);
      setSearchQuery('');
      setMeasureUnit('COUNT');
      setMeasureAmount(1);
      return true;
    } catch (error) {
      setActionError(error?.message || 'Could not add this food.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateFoodEntry = async (entryId, updates) => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.updateEntry(entryId, {
        dateKey: selectedDate,
        ...updates,
      });
      applyDailyResponse(response);
      setEditingEntry(null);
    } catch (error) {
      setActionError(error?.message || 'Could not update this food entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFood = async (entryId) => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.removeEntry(entryId, selectedDate);
      applyDailyResponse(response);
    } catch (error) {
      setActionError(error?.message || 'Could not remove this food.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveWater = async (amount) => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.updateWater({
        dateKey: selectedDate,
        waterConsumedMl: Math.max(0, Math.round(amount)),
      });
      applyDailyResponse(response);
    } catch (error) {
      setActionError(error?.message || 'Could not update water intake.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTargets = async (values) => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.updateTargets({
        dateKey: selectedDate,
        targets: {
          calories: Number(values.calories),
          protein: Number(values.protein),
          carbs: Number(values.carbs),
          fat: Number(values.fat),
          waterMl: Number(values.waterMl),
        },
      });
      applyDailyResponse(response);
      setIsEditingTargets(false);
    } catch (error) {
      setActionError(error?.message || 'Could not save your targets.');
    } finally {
      setIsSaving(false);
    }
  };

  const shiftDate = (days) => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() + days);
    setActionError('');
    setSelectedDate(getLocalDateKey(d));
  };

  const confirmClearDay = async () => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.clearDaily(selectedDate);
      applyDailyResponse(response);
      setIsClearConfirmOpen(false);
    } catch (err) {
      setActionError(err?.message || 'Could not clear food entries.');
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

  const { filteredFoods, usingAiMatches } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const direct = foods.filter((food) => {
      if (foodCategory !== 'ALL' && food.category !== foodCategory) return false;
      if (foodCuisine !== 'ALL' && food.cuisine !== foodCuisine) return false;
      if (macroFocus === 'HIGH_PROTEIN' && Number(food.protein || 0) < 15) return false;
      if (macroFocus === 'LOW_CAL' && Number(food.calories || 0) > 150) return false;
      if (macroFocus === 'LOW_CARB' && Number(food.carbs || 0) > 10) return false;
      if (!q) return true;
      return [food.name, food.category, food.cuisine, food.portion]
        .some((value) => String(value || '').toLowerCase().includes(q));
    });

    if (!q || direct.length >= 8) {
      return { filteredFoods: direct, usingAiMatches: false };
    }

    const aiList = Array.isArray(smartFoodsQuery.data) ? smartFoodsQuery.data : [];
    const seen = new Set(direct.map((f) => String(f._id || f.slug || f.name)));
    const extra = aiList.filter((f) => {
      const key = String(f._id || f.slug || f.name);
      if (seen.has(key)) return false;
      if (foodCategory !== 'ALL' && f.category && f.category !== foodCategory) return false;
      if (foodCuisine !== 'ALL' && f.cuisine && f.cuisine !== foodCuisine) return false;
      if (macroFocus === 'HIGH_PROTEIN' && Number(f.protein || 0) < 15) return false;
      if (macroFocus === 'LOW_CAL' && Number(f.calories || 0) > 150) return false;
      if (macroFocus === 'LOW_CARB' && Number(f.carbs || 0) > 10) return false;
      seen.add(key);
      return true;
    });

    return {
      filteredFoods: [...direct, ...extra],
      usingAiMatches: direct.length === 0 && extra.length > 0,
    };
  }, [foods, searchQuery, foodCategory, foodCuisine, macroFocus, smartFoodsQuery.data]);

  const handleSaveToCustomLibrary = async (foodPayload) => {
    setIsSaving(true);
    setActionError('');
    try {
      const res = await nutritionService.saveCustomFood(foodPayload);
      if (res?.data) {
        queryClient.setQueryData(['nutrition-manager'], res.data);
      } else {
        queryClient.invalidateQueries({ queryKey: ['nutrition-manager'] });
      }
      setCopyFeedback(`Saved "${foodPayload.name}" to My Foods!`);
      setTimeout(() => setCopyFeedback(''), 3500);
      return true;
    } catch (err) {
      setActionError(err?.message || 'Could not save custom food.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCustomFood = async (itemId) => {
    setIsSaving(true);
    try {
      const res = await nutritionService.deleteCustomFood(itemId);
      if (res?.data) queryClient.setQueryData(['nutrition-manager'], res.data);
    } catch (err) {
      setActionError(err?.message || 'Could not remove custom food.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePhaseAsTemplate = async (phase, entries) => {
    if (!entries?.length) return;
    setIsSaving(true);
    setActionError('');
    try {
      const res = await nutritionService.saveMealTemplate({
        name: `${phase.name} (${entries.length} items)`,
        defaultPhase: phase.id,
        items: entries.map((e) => ({
          foodId: e.foodId || null,
          name: e.name,
          portion: e.portion || '1 serving',
          quantity: Number(e.quantity) || 1,
          measureUnit: e.measureUnit || 'COUNT',
          measureAmount: Number(e.measureAmount ?? e.quantity ?? 1),
          calories: Number(e.calories) || 0,
          protein: Number(e.protein) || 0,
          carbs: Number(e.carbs) || 0,
          fat: Number(e.fat) || 0,
          category: e.category || 'CUSTOM',
        })),
      });
      if (res?.data) queryClient.setQueryData(['nutrition-manager'], res.data);
      setCopyFeedback(`Saved "${phase.name}" to Meal Manager!`);
      setTimeout(() => setCopyFeedback(''), 3500);
    } catch (err) {
      setActionError(err?.message || 'Could not save meal template.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMealTemplate = async (templateId) => {
    setIsSaving(true);
    try {
      const res = await nutritionService.deleteMealTemplate(templateId);
      if (res?.data) queryClient.setQueryData(['nutrition-manager'], res.data);
    } catch (err) {
      setActionError(err?.message || 'Could not delete meal template.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogMealTemplate = async (templateId, targetPhase) => {
    setIsSaving(true);
    setActionError('');
    try {
      const res = await nutritionService.logMealTemplate(templateId, {
        dateKey: selectedDate,
        phase: targetPhase,
      });
      applyDailyResponse(res);
      setPageView('LOG');
      setCopyFeedback('Logged saved meal into today’s log!');
      setTimeout(() => setCopyFeedback(''), 3500);
    } catch (err) {
      setActionError(err?.message || 'Could not log saved meal.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickLogCustomFood = async (cf, targetPhase) => {
    setIsSaving(true);
    setActionError('');
    try {
      const response = await nutritionService.addEntry({
        dateKey: selectedDate,
        phase: targetPhase,
        quantity: 1,
        measureUnit: 'COUNT',
        measureAmount: 1,
        customFood: {
          name: cf.name,
          portion: cf.portion || '1 serving',
          calories: Number(cf.calories) || 0,
          protein: Number(cf.protein) || 0,
          carbs: Number(cf.carbs) || 0,
          fat: Number(cf.fat) || 0,
        },
      });
      applyDailyResponse(response);
      setPageView('LOG');
      setCopyFeedback(`Logged "${cf.name}"!`);
      setTimeout(() => setCopyFeedback(''), 3000);
    } catch (err) {
      setActionError(err?.message || 'Could not log custom food.');
    } finally {
      setIsSaving(false);
    }
  };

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
    if (saveToMyLibrary) {
      await handleSaveToCustomLibrary(newFood);
    }
    if (await handleAddFoodToPhase(newFood)) {
      setCustomFood({ name: '', portion: '1 Serving', calories: '', protein: '', carbs: '', fat: '' });
    }
  };

  const isToday = selectedDate === todayIsoDate;
  const isYesterday = selectedDate === yesterdayIsoDate;

  const quickDateStrip = useMemo(() => {
    const list = [];
    const base = new Date(`${todayIsoDate}T12:00:00`);
    for (let i = 4; i >= -2; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const iso = getLocalDateKey(d);
      const isDayToday = iso === todayIsoDate;
      const isDayYesterday = iso === yesterdayIsoDate;
      list.push({
        iso,
        dayName: isDayToday ? 'Today' : isDayYesterday ? 'Yest' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: isDayToday,
        isYesterday: isDayYesterday,
      });
    }
    return list;
  }, [todayIsoDate, yesterdayIsoDate]);

  const handleCopyMeals = async (fromDateKey, toDateKey) => {
    setCopyingMeals(true);
    setCopyFeedback('');
    setActionError('');
    try {
      const response = await nutritionService.copyDay({ fromDateKey, toDateKey });
      applyDailyResponse(response, toDateKey);
      if (toDateKey === todayIsoDate) {
        setSelectedDate(todayIsoDate);
        setPageView('LOG');
      }
      setCopyFeedback(
        `Successfully duplicated meals from ${formatSelectedDate(fromDateKey)} into ${toDateKey === todayIsoDate ? "today's log" : formatSelectedDate(toDateKey)}!`
      );
      setTimeout(() => setCopyFeedback(''), 4000);
    } catch (err) {
      setActionError(err?.message || `Could not copy meals from ${fromDateKey}.`);
    } finally {
      setCopyingMeals(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        <NutritionHeaderControls
          role={role}
          adminAppUrl={ADMIN_APP_URL}
          selectedDate={selectedDate}
          todayIsoDate={todayIsoDate}
          yesterdayIsoDate={yesterdayIsoDate}
          isToday={isToday}
          isYesterday={isYesterday}
          pageView={pageView}
          copyingMeals={copyingMeals}
          quickDateStrip={quickDateStrip}
          copyFeedback={copyFeedback}
          formattedSelectedDate={formatSelectedDate(selectedDate)}
          onSelectDate={(dateKey) => {
            setActionError('');
            setSelectedDate(dateKey);
          }}
          onShiftDate={shiftDate}
          onOpenTargets={() => setIsEditingTargets(true)}
          onChangePageView={setPageView}
          onCopyYesterdayMeals={() => handleCopyMeals(yesterdayIsoDate, selectedDate)}
        />

        {nutritionError && (
          <div role="alert" className="rounded-[10px] rr-alert-danger px-4 py-3 text-sm">
            {nutritionError}
          </div>
        )}
        {dailyQuery.isLoading && (
          <div className="rounded-[10px] border border-line bg-surface px-4 py-3 text-sm text-ink-2" role="status">
            Loading nutrition log…
          </div>
        )}

        {pageView === 'LOG' ? (
          <>
            <NutritionSummaryCard
              isToday={isToday}
              formattedSelectedDate={formatSelectedDate(selectedDate)}
              totals={totals}
              targets={targets}
              caloriesRemaining={Math.max(0, targets.calories - totals.calories)}
              calPercent={Math.min(100, Math.round((totals.calories / (targets.calories || 1)) * 100))}
              proteinPercent={Math.min(100, Math.round((totals.protein / (targets.protein || 1)) * 100))}
              carbsPercent={Math.min(100, Math.round((totals.carbs / (targets.carbs || 1)) * 100))}
              fatPercent={Math.min(100, Math.round((totals.fat / (targets.fat || 1)) * 100))}
              waterConsumed={waterConsumed}
              waterPercent={Math.min(100, Math.round((waterConsumed / (targets.waterMl || 1)) * 100))}
              isSaving={isSaving}
              onUpdateWater={saveWater}
            />

            <MealPhaseList
              mealPhases={MEAL_PHASES}
              meals={meals}
              recommendedTargets={recommendedTargets}
              isMinor={isMinor}
              hasProfileWeight={hasProfileWeight}
              isSaving={isSaving}
              onApplyRecommendation={handleSaveTargets}
              onClearDay={() => setIsClearConfirmOpen(true)}
              onOpenPhaseModal={(phaseId) => {
                setActivePhase(phaseId);
                setSearchQuery('');
                setMeasureUnit('COUNT');
                setMeasureAmount(1);
              }}
              onEditFood={(entry) => setEditingEntry(entry)}
              onRemoveFood={handleRemoveFood}
              onSavePhaseTemplate={handleSavePhaseAsTemplate}
            />
          </>
        ) : pageView === 'CALCULATOR' ? (
          <NutritionCalculatorPanel
            selectedDate={selectedDate}
            currentTargets={targets}
            onAppliedTargets={(response) => applyDailyResponse(response)}
          />
        ) : pageView === 'MANAGER' ? (
          <NutritionManagerPanel
            customFoods={managerQuery.data?.customFoods || []}
            mealTemplates={managerQuery.data?.mealTemplates || []}
            mealPhases={MEAL_PHASES}
            isSaving={isSaving}
            onSaveCustomFood={handleSaveToCustomLibrary}
            onDeleteCustomFood={handleDeleteCustomFood}
            onDeleteMealTemplate={handleDeleteMealTemplate}
            onLogTemplate={handleLogMealTemplate}
            onQuickLogCustomFood={handleQuickLogCustomFood}
          />
        ) : (
          <NutritionHistoryView
            historyData={historyQuery.data}
            historyLoading={historyQuery.isLoading}
            todayIsoDate={todayIsoDate}
            yesterdayIsoDate={yesterdayIsoDate}
            expandedHistoryDays={expandedHistoryDays}
            copyingMeals={copyingMeals}
            mealPhases={MEAL_PHASES}
            formatSelectedDate={formatSelectedDate}
            onToggleExpandDay={(dateKey) => {
              setExpandedHistoryDays((prev) => {
                const next = new Set(prev);
                if (next.has(dateKey)) next.delete(dateKey);
                else next.add(dateKey);
                return next;
              });
            }}
            onCopyDayMeals={(sourceDateKey) => handleCopyMeals(sourceDateKey, todayIsoDate)}
            onEditDay={(dateKey) => {
              setSelectedDate(dateKey);
              setPageView('LOG');
            }}
          />
        )}
      </div>

      <FoodPickerModal
        activePhase={activePhase}
        mealPhases={MEAL_PHASES}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        measureUnit={measureUnit}
        onMeasureUnitChange={(nextUnit) => {
          setMeasureUnit(nextUnit);
          setMeasureAmount(nextUnit === 'GRAMS' ? 100 : 1);
        }}
        measureAmount={measureAmount}
        onMeasureAmountChange={setMeasureAmount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        foodCategory={foodCategory}
        onFoodCategoryChange={setFoodCategory}
        foodCategories={FOOD_CATEGORIES}
        foodCuisine={foodCuisine}
        onFoodCuisineChange={setFoodCuisine}
        foodCuisines={foodFiltersQuery.data || ['ALL']}
        macroFocus={macroFocus}
        onMacroFocusChange={setMacroFocus}
        foods={foods}
        filteredFoods={filteredFoods}
        myFoods={managerQuery.data?.customFoods || []}
        isFoodsLoading={foodsQuery.isLoading || smartFoodsQuery.isFetching}
        usingAiMatches={usingAiMatches}
        isSaving={isSaving}
        error={actionError}
        customFood={customFood}
        onCustomFoodChange={setCustomFood}
        saveToMyLibrary={saveToMyLibrary}
        onSaveToMyLibraryChange={setSaveToMyLibrary}
        onClose={() => {
          setActionError('');
          setActivePhase(null);
        }}
        onAddFood={handleAddFoodToPhase}
        onCreateCustomFood={handleCreateCustomFood}
      />

      <EditFoodEntryModal
        key={editingEntry?.entryId || 'closed'}
        entry={editingEntry}
        mealPhases={MEAL_PHASES}
        isSaving={isSaving}
        error={actionError}
        onClose={() => {
          setActionError('');
          setEditingEntry(null);
        }}
        onSave={handleUpdateFoodEntry}
      />

      <EditTargetsModal
        isOpen={isEditingTargets}
        initialTargets={targets}
        isSaving={isSaving}
        error={actionError}
        onClose={() => {
          setActionError('');
          setIsEditingTargets(false);
        }}
        onSubmitTargets={handleSaveTargets}
      />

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
