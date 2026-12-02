import React from 'react';
import { Scale, Dumbbell, Building2, MapPin, Globe, Lock } from 'lucide-react';
import { calculateBMI, formatHeight } from '../constants/profileOptions';

export function ProfileOverviewTab({ profileData, isOwner, onEdit }) {
  const bmiData = calculateBMI(profileData?.weight, profileData?.height);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Scale className="w-4 h-4 text-muted" />
            Body metrics
          </h2>
          {isOwner && (
            <button
              type="button"
              onClick={onEdit}
              className="text-xs font-medium text-ink-2 hover:text-ink transition-colors cursor-pointer"
            >
              Edit metrics
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">Weight</span>
            <div className="text-lg font-bold text-ink tabular-nums">
              {profileData?.weight ? `${profileData.weight} kg` : '--'}
            </div>
            <div className="text-xs text-muted tabular-nums">
              {profileData?.weight ? `${Math.round(profileData.weight * 2.20462)} lbs` : 'Not set'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">Target weight</span>
            <div className="text-lg font-bold text-ink tabular-nums">
              {profileData?.targetWeight ? `${profileData.targetWeight} kg` : '--'}
            </div>
            <div className="text-xs text-ink-2 tabular-nums">
              {profileData?.targetWeight && profileData?.weight
                ? `${profileData.weight - profileData.targetWeight > 0 ? '-' : '+'}${Math.abs(
                    Math.round((profileData.weight - profileData.targetWeight) * 10) / 10
                  )} kg`
                : 'Open'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">Height</span>
            <div className="text-lg font-bold text-ink tabular-nums">
              {profileData?.height ? `${profileData.height} cm` : '--'}
            </div>
            <div className="text-xs text-muted tabular-nums">
              {profileData?.height ? formatHeight(profileData.height).split(' ')[1] : 'Not set'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">Body fat</span>
            <div className="text-lg font-bold text-ink tabular-nums">
              {profileData?.bodyFatPercentage ? `${profileData.bodyFatPercentage}%` : '--'}
            </div>
            <div className="text-xs text-muted">
              {profileData?.bodyFatPercentage ? 'Recorded' : 'Optional'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">BMI</span>
            <div className="text-lg font-bold text-ink tabular-nums">
              {bmiData ? bmiData.bmi : '--'}
            </div>
            <div className="text-xs">
              {bmiData ? (
                <span className="px-2 py-0.5 rounded bg-surface-2 border border-line text-[11px] font-medium text-ink-2">
                  {bmiData.label}
                </span>
              ) : (
                <span className="text-muted">Needs H+W</span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-line space-y-1">
            <span className="text-xs text-muted">Age</span>
            <div className="text-lg font-bold text-ink truncate tabular-nums">
              {profileData?.age ? `${profileData.age} yrs` : '--'}
            </div>
            <div className="text-xs text-muted truncate capitalize">
              {profileData?.gender ? profileData.gender.toLowerCase().replaceAll('_', ' ') : 'Not set'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 sm:p-6 rounded-xl bg-surface border border-line space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <Dumbbell className="w-4 h-4 text-muted" />
            <h3 className="font-semibold text-sm text-ink">Training preferences</h3>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <span className="text-xs text-muted block mb-0.5">Goal</span>
              <span className="font-semibold text-ink">{profileData?.primaryGoal || 'STRENGTH'}</span>
            </div>
            <div>
              <span className="text-xs text-muted block mb-0.5">Split</span>
              <span className="font-semibold text-ink">
                {profileData?.trainingSplit?.replace(/_/g, ' ') || 'Push / Pull / Legs'}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted block mb-0.5">Frequency</span>
              <span className="font-semibold text-ink tabular-nums">
                {profileData?.trainingDaysPerWeek || 4} days / week
              </span>
            </div>
            <div>
              <span className="text-xs text-muted block mb-0.5">Experience</span>
              <span className="font-semibold text-ink">{profileData?.experienceLevel || 'INTERMEDIATE'}</span>
            </div>
            <div>
              <span className="text-xs text-muted block mb-0.5">Calorie target</span>
              <span className="font-semibold text-ink tabular-nums">
                {profileData?.dailyCalorieTarget ? `${profileData.dailyCalorieTarget} kcal` : 'Auto'}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted block mb-0.5">Water target</span>
              <span className="font-semibold text-ink tabular-nums">
                {profileData?.dailyWaterTargetLiters ? `${profileData.dailyWaterTargetLiters} L` : '3.0 L'}
              </span>
            </div>
          </div>

          {profileData?.injuriesOrLimitations && (
            <div className="p-3 rounded-lg bg-surface-2 border border-line text-xs text-ink-2">
              <span className="font-semibold text-ink block mb-0.5">Notes / limitations</span>
              <p>{profileData.injuriesOrLimitations}</p>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 rounded-xl bg-surface border border-line space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <Building2 className="w-4 h-4 text-muted" />
            <h3 className="font-semibold text-sm text-ink">Gym &amp; equipment</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-line">
              <div>
                <span className="text-xs text-muted block">Gym</span>
                <span className="text-sm font-semibold text-ink">
                  {profileData?.gymAffiliation || 'Home / Independent'}
                </span>
              </div>
              {profileData?.gymLocation && (
                <span className="text-xs text-ink-2 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-muted" />
                  {profileData.gymLocation}
                </span>
              )}
            </div>

            <div>
              <span className="text-xs text-muted block mb-2">Available equipment</span>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(profileData?.equipmentAccess) && profileData.equipmentAccess.length > 0 ? (
                  profileData.equipmentAccess.map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-md bg-surface-2 border border-line text-xs text-ink-2"
                    >
                      {item.replace(/_/g, ' ')}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted">Barbell &amp; Dumbbells</span>
                )}
              </div>
            </div>

            <div className="pt-1">
              <span className="text-xs text-muted block mb-1">Profile visibility</span>
              <span className="text-xs text-ink-2 flex items-center gap-1.5">
                {profileData?.privacyVisibility === 'PUBLIC' ? (
                  <>
                    <Globe className="w-3.5 h-3.5 text-ink-2" />
                    Public profile
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-brand" />
                    Private profile
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfileOverviewTab;
