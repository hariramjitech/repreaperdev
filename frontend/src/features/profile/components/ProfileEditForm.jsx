import React from 'react';
import {
  Shield,
  Scale,
  Dumbbell,
  Globe,
  Edit3,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  TRAINING_SPLITS,
  PRIMARY_GOALS,
} from '../constants/profileOptions';
import { useExerciseMetadata } from '../../exercises/hooks/useExerciseMetadata';
import { resolveMetadataLabel } from '../../../utils/exerciseMetadata';

const INPUT_CLASS =
  'w-full bg-input border border-line-strong focus:border-brand rounded-lg px-3.5 py-2.5 text-ink text-xs sm:text-sm outline-none transition-colors';

export function ProfileEditForm({
  editForm,
  setEditForm,
  saveSuccess,
  error,
  saving,
  onSave,
  onCancel,
}) {
  const { equipmentTypes } = useExerciseMetadata();
  const equipmentOptions = equipmentTypes.length > 0
    ? equipmentTypes
    : (editForm.equipmentAccess || []).map((value) => ({
        value,
        label: resolveMetadataLabel([], value),
      }));

  return (
    <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between pb-4 border-b border-line">
        <div>
          <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-muted" />
            Edit profile
          </h3>
          <p className="text-xs text-ink-2 mt-0.5">
            Update your stats, gym details, and training preferences.
          </p>
        </div>

        {saveSuccess && (
          <div className="px-3 py-1.5 rounded-lg rr-alert-success text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Saved</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-lg rr-alert-danger text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSave} className="space-y-6 text-xs sm:text-sm">
        <div className="space-y-4">
          <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider">
            1. Basic info
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">Display name</label>
              <input
                type="text"
                required
                value={editForm.displayName}
                onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">Profile visibility</label>
              <select
                value={editForm.privacyVisibility}
                onChange={(e) => setEditForm({ ...editForm, privacyVisibility: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="PUBLIC">Public (leaderboards &amp; community)</option>
                <option value="PRIVATE">Private (only you)</option>
                <option value="FRIENDS_ONLY">Friends only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">Bio</label>
            <textarea
              rows={2}
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              className={`${INPUT_CLASS} resize-none`}
              placeholder="Short bio or training focus..."
            />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-line">
          <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            2. Role &amp; gym
          </h4>

          <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-3">
            <label className="block text-xs font-medium text-ink-2">Account type</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditForm({ ...editForm, role: 'ATHLETE', isCoach: false })}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  editForm.role === 'ATHLETE'
                    ? 'bg-surface border-line-strong text-ink font-semibold'
                    : 'bg-app border-line text-ink-2'
                }`}
              >
                <div className="text-xs font-semibold text-ink mb-0.5">Athlete</div>
                <div className="text-xs text-muted">Log workouts and enter competitions.</div>
              </button>

              <button
                type="button"
                onClick={() => setEditForm({ ...editForm, role: 'COACH', isCoach: true })}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  editForm.role === 'COACH'
                    ? 'bg-surface border-brand text-ink font-semibold'
                    : 'bg-app border-line text-ink-2'
                }`}
              >
                <div className="text-xs font-semibold text-brand-ink mb-0.5 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Coach / Organizer
                </div>
                <div className="text-xs text-muted">Host competitions and review lift videos.</div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">Gym name</label>
              <input
                type="text"
                placeholder="e.g. Gold's Gym"
                value={editForm.gymAffiliation}
                onChange={(e) => setEditForm({ ...editForm, gymAffiliation: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">City / Location</label>
              <input
                type="text"
                placeholder="e.g. Bengaluru"
                value={editForm.gymLocation}
                onChange={(e) => setEditForm({ ...editForm, gymLocation: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {editForm.role === 'COACH' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">Coaching specialty</label>
                <input
                  type="text"
                  placeholder="e.g. Powerlifting, Hypertrophy"
                  value={editForm.coachSpecialty}
                  onChange={(e) => setEditForm({ ...editForm, coachSpecialty: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">Years coaching</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={editForm.coachingExperienceYears}
                  onChange={(e) => setEditForm({ ...editForm, coachingExperienceYears: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink-2 mb-1.5">Coaching bio &amp; credentials</label>
                <textarea
                  rows={2}
                  placeholder="Certifications, coaching background..."
                  value={editForm.coachBio}
                  onChange={(e) => setEditForm({ ...editForm, coachBio: e.target.value })}
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 pt-4 border-t border-line">
          <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            3. Body metrics
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-ink-2 mb-1">Weight (kg)</label>
              <input type="number" step="0.1" min={30} max={400} placeholder="75" value={editForm.weight} onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Target (kg)</label>
              <input type="number" step="0.1" min={30} max={400} placeholder="78" value={editForm.targetWeight} onChange={(e) => setEditForm({ ...editForm, targetWeight: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Height (cm)</label>
              <input type="number" min={80} max={260} placeholder="175" value={editForm.height} onChange={(e) => setEditForm({ ...editForm, height: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Body fat %</label>
              <input type="number" step="0.1" min={3} max={60} placeholder="15" value={editForm.bodyFatPercentage} onChange={(e) => setEditForm({ ...editForm, bodyFatPercentage: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Age</label>
              <input type="number" min={12} max={110} placeholder="25" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Gender</label>
              <select value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })} className={INPUT_CLASS}>
                <option value="">Select...</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
                <option value="PREFER_NOT_TO_SAY">Private</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-line">
          <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5" />
            4. Training &amp; targets
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ink-2 mb-1">Goal</label>
              <select value={editForm.primaryGoal} onChange={(e) => setEditForm({ ...editForm, primaryGoal: e.target.value })} className={INPUT_CLASS}>
                {PRIMARY_GOALS.map((g) => (
                  <option key={g.id} value={g.id}>{g.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-ink-2 mb-1">Split</label>
              <select value={editForm.trainingSplit} onChange={(e) => setEditForm({ ...editForm, trainingSplit: e.target.value })} className={INPUT_CLASS}>
                {TRAINING_SPLITS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-ink-2 mb-1">
                Days per week ({editForm.trainingDaysPerWeek})
              </label>
              <input
                type="range"
                min={1}
                max={7}
                value={editForm.trainingDaysPerWeek}
                onChange={(e) => setEditForm({ ...editForm, trainingDaysPerWeek: e.target.value })}
                className="w-full accent-red-600 cursor-pointer mt-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ink-2 mb-1">Daily calorie target (kcal)</label>
              <input type="number" placeholder="e.g. 2400" value={editForm.dailyCalorieTarget} onChange={(e) => setEditForm({ ...editForm, dailyCalorieTarget: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs text-ink-2 mb-1">Daily water target (L)</label>
              <input type="number" step="0.1" placeholder="e.g. 3.0" value={editForm.dailyWaterTargetLiters} onChange={(e) => setEditForm({ ...editForm, dailyWaterTargetLiters: e.target.value })} className={INPUT_CLASS} />
            </div>
          </div>

          <div>
            <label className="block text-xs text-ink-2 mb-2">Available equipment</label>
            <div className="flex flex-wrap gap-2">
              {equipmentOptions.map((eq) => {
                const selected = editForm.equipmentAccess.includes(eq.value);
                return (
                  <button
                    type="button"
                    key={eq.value}
                    onClick={() => {
                      if (selected && editForm.equipmentAccess.length <= 1) return;
                      setEditForm((prev) => ({
                        ...prev,
                        equipmentAccess: selected
                          ? prev.equipmentAccess.filter((id) => id !== eq.value)
                          : [...prev.equipmentAccess, eq.value],
                      }));
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-brand text-white'
                        : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                    }`}
                  >
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs text-ink-2 mb-1">Injuries or limitations</label>
            <input
              type="text"
              placeholder="Optional notes..."
              value={editForm.injuriesOrLimitations}
              onChange={(e) => setEditForm({ ...editForm, injuriesOrLimitations: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-line">
          <h4 className="text-xs font-semibold text-brand-ink uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" />
            5. Timezone &amp; units
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ink-2 mb-1">Timezone</label>
              <input
                type="text"
                placeholder="e.g. Asia/Kolkata"
                value={editForm.timezone}
                onChange={(e) => setEditForm({ ...editForm, timezone: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
              <span className="text-xs text-muted mt-1 block">
                Device timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </span>
            </div>

            <div>
              <label className="block text-xs text-ink-2 mb-1">Units</label>
              <select
                value={editForm.preferredUnits}
                onChange={(e) => setEditForm({ ...editForm, preferredUnits: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="METRIC_KG">Metric (kg, cm)</option>
                <option value="IMPERIAL_LBS">Imperial (lbs, in)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-line flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-line text-ink-2 hover:text-ink text-xs font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Save changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProfileEditForm;
