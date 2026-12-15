import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Utensils } from 'lucide-react';
import { nutritionService } from '../../../services/api';
import NutritionCalculatorPanel from '../components/NutritionCalculatorPanel';
import { getLocalDateKey } from '../utils/portionMeasure';

export default function NutritionAnalyticsPage() {
  const [currentDailyTargets, setCurrentDailyTargets] = useState(null);
  const [todayStr] = useState(() => getLocalDateKey(new Date()));

  useEffect(() => {
    nutritionService.getDaily(todayStr)
      .then((res) => {
        const d = res?.data?.daily;
        if (d?.targets) setCurrentDailyTargets(d.targets);
      })
      .catch(() => {});
  }, [todayStr]);

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Link
            to="/nutrition"
            className="min-h-[40px] px-2 text-xs font-semibold text-muted hover:text-ink flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to nutrition log</span>
          </Link>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-brand" />
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight">
              Nutrition Calculator &amp; Macro Planner
            </h1>
          </div>
          <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
            Calculate your BMR and TDEE with Mifflin-St Jeor, tune your protein and fat split, and apply targets directly to your daily log.
          </p>
        </div>

        <NutritionCalculatorPanel
          selectedDate={todayStr}
          currentTargets={currentDailyTargets}
          onAppliedTargets={(res) => {
            const d = res?.data?.daily;
            if (d?.targets) setCurrentDailyTargets(d.targets);
          }}
        />
      </div>
    </div>
  );
}
