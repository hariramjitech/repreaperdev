import React, { useState, useEffect, useRef } from 'react';
import { competitionService, exerciseService } from '../../../services/api';
import {
  Trophy,
  Shield,
  Calendar,
  Users,
  Lock,
  Plus,
  Trash2,
  X,
  AlertCircle,
  Building2,
  Dumbbell,
  CheckCircle2
} from 'lucide-react';

const SCORING_MODES = [
  {
    id: 'VOLUME_LOAD',
    name: 'Volume Load (kg / lbs)',
    desc: 'Total tonnage lifted across verified sets. Best for hypertrophy and volume challenges.',
  },
  {
    id: 'TOTAL_REPS',
    name: 'Total Reps',
    desc: 'Ranks athletes by total verified repetitions completed.',
  },
  {
    id: 'RELATIVE_STRENGTH',
    name: 'Relative Strength (DOTS)',
    desc: 'Bodyweight-adjusted strength scoring across all weight classes.',
  },
  {
    id: 'SESSION_FREQUENCY',
    name: 'Workout Consistency',
    desc: 'Ranks athletes by the number of verified training days logged.',
  },
];

function toLocalDateTimeInputValue(date) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const CreateCompetitionModal = ({ isOpen, onClose, onSuccess, defaultGym = '' }) => {
  const [exercises, setExercises] = useState([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const successTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
    }
  }, []);

  const [formData, setFormData] = useState(() => {
    const now = Date.now();
    const tomorrow = new Date(now + 86400000);
    const twoWeeksLater = new Date(now + 14 * 86400000);
    return {
      title: '',
      gymAffiliation: null,
      description: '',
      scoringMode: 'VOLUME_LOAD',
      startAt: toLocalDateTimeInputValue(tomorrow),
      endAt: toLocalDateTimeInputValue(twoWeeksLater),
      registrationDeadline: toLocalDateTimeInputValue(tomorrow),
      participantLimit: 100,
      isPrivate: false,
      passcode: '',
      targetExerciseIds: [],
      rules: [
        'Record full video proof of every qualifying set.',
        'Maintain standard competition depth on squats and chest touches on presses.',
        'Entries without video link will be denied during referee review.',
      ],
    };
  });

  const [newRuleInput, setNewRuleInput] = useState('');
  const effectiveGymAffiliation = formData.gymAffiliation ?? defaultGym ?? '';

  // Load exercises for target exercise selector
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    async function loadExercises() {
      try {
        setLoadingExercises(true);
        const res = await exerciseService.list({ limit: 60 });
        const list = res?.data?.exercises || res?.exercises || [];
        setExercises(list);
      } catch (err) {
        console.warn('Could not load exercise list:', err);
      } finally {
        setLoadingExercises(false);
      }
    }
    loadExercises();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExerciseToggle = (exerciseId) => {
    setFormData((prev) => {
      const exists = prev.targetExerciseIds.includes(exerciseId);
      return {
        ...prev,
        targetExerciseIds: exists
          ? prev.targetExerciseIds.filter((id) => id !== exerciseId)
          : [...prev.targetExerciseIds, exerciseId],
      };
    });
  };

  const handleAddRule = () => {
    if (!newRuleInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      rules: [...prev.rules, newRuleInput.trim()],
    }));
    setNewRuleInput('');
  };

  const handleRemoveRule = (index) => {
    setFormData((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || success) return;
    setError(null);

    // Basic validation
    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setError('Competition title must be at least 3 characters.');
      return;
    }
    if (!formData.description.trim() || formData.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    const start = new Date(formData.startAt);
    const end = new Date(formData.endAt);
    const regDeadline = new Date(formData.registrationDeadline || formData.startAt);

    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      !Number.isFinite(regDeadline.getTime())
    ) {
      setError('Please enter valid start, end, and registration deadline dates.');
      return;
    }

    if (start >= end) {
      setError('Start date must be before end date.');
      return;
    }
    if (regDeadline > end) {
      setError('Registration deadline must be before or equal to the end date.');
      return;
    }
    if (formData.isPrivate && (!formData.passcode || formData.passcode.length < 4)) {
      setError('Private competitions require a passcode of at least 4 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.title.trim(),
        gymAffiliation: effectiveGymAffiliation.trim() || undefined,
        description: formData.description.trim(),
        scoringMode: formData.scoringMode,
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        registrationDeadline: regDeadline.toISOString(),
        participantLimit: Number(formData.participantLimit) || 100,
        isPrivate: Boolean(formData.isPrivate),
        passcode: formData.isPrivate ? formData.passcode.trim() : undefined,
        targetExerciseIds: formData.targetExerciseIds,
        rules: formData.rules,
      };

      const res = await competitionService.create(payload);
      setSuccess(true);
      successTimeoutRef.current = setTimeout(() => {
        setSuccess(false);
        if (onSuccess) onSuccess(res?.data?.competition || res?.competition);
        onClose();
      }, 1200);
    } catch (err) {
      setError(err?.message || 'Failed to create competition. Check organizer permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 rr-modal-backdrop overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create competition"
        className="rr-modal relative w-full max-w-2xl p-4 xs:p-5 sm:p-7 my-auto sm:my-8 max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-line shrink-0 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[10px] bg-brand/10 flex items-center justify-center border border-brand/25 shrink-0">
              <Shield className="w-5 h-5 text-brand" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-ink truncate">
                  Create competition
                </h2>
                <span className="px-2 py-0.5 rounded-[5px] text-xs font-medium bg-surface-2 text-ink-2 border border-line shrink-0">
                  Organizer
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5 line-clamp-1 sm:line-clamp-none">
                Set up an open or private competition for your gym or community.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] rounded-[8px] text-muted hover:text-ink hover:bg-surface-2 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success Banner */}
        {success && (
          <div className="my-4 p-4 rounded-[10px] rr-alert-success flex items-center gap-3 text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="font-semibold">Competition created. Opening event...</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="my-4 p-3.5 rounded-[10px] rr-alert-danger flex items-center gap-2.5 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-5 pr-1 pt-4 text-xs sm:text-sm">
          {/* Title & Gym */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5">
                Competition title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Spring Deadlift Challenge"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-input border border-line-strong focus:border-brand rounded-[10px] px-3.5 py-2.5 text-ink placeholder:text-muted text-xs sm:text-sm outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-brand" />
                Host gym or club
              </label>
              <input
                type="text"
                placeholder="e.g. Metroflex Austin"
                value={effectiveGymAffiliation}
                onChange={(e) => setFormData({ ...formData, gymAffiliation: e.target.value })}
                className="w-full bg-input border border-line-strong focus:border-brand rounded-[10px] px-3.5 py-2.5 text-ink placeholder:text-muted text-xs sm:text-sm outline-none transition-colors"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-ink-2 mb-1.5">
              Description *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Outline entry requirements, prizes, and movement standards..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-input border border-line-strong focus:border-brand rounded-[10px] p-3 text-ink placeholder:text-muted text-xs sm:text-sm outline-none transition-colors resize-none"
            />
          </div>

          {/* Scoring Mode Selection */}
          <div>
            <label className="block text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-brand" />
              Scoring method *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCORING_MODES.map((mode) => {
                const selected = formData.scoringMode === mode.id;
                return (
                  <button
                    type="button"
                    key={mode.id}
                    onClick={() => setFormData({ ...formData, scoringMode: mode.id })}
                    className={`p-3 rounded-[10px] border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-brand/10 border-brand'
                        : 'bg-surface-2 border-line hover:border-line-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-ink">
                        {mode.name}
                      </span>
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-brand shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted leading-snug">{mode.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates & Participant Limit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand" />
                Start time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startAt}
                onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
                className="w-full min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-2.5 py-2 text-ink text-xs outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand" />
                End time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.endAt}
                onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
                className="w-full min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-2.5 py-2 text-ink text-xs outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand" />
                Entry deadline
              </label>
              <input
                type="datetime-local"
                value={formData.registrationDeadline}
                onChange={(e) => setFormData({ ...formData, registrationDeadline: e.target.value })}
                className="w-full min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-2.5 py-2 text-ink text-xs outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand" />
                Participant limit
              </label>
              <input
                type="number"
                min={2}
                max={5000}
                value={formData.participantLimit}
                onChange={(e) => setFormData({ ...formData, participantLimit: e.target.value })}
                className="w-full min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-3 py-2 text-ink text-xs outline-none transition-colors"
              />
            </div>
          </div>

          {/* Privacy & Passcode */}
          <div className="p-3.5 rounded-[10px] bg-surface-2 border border-line space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-muted shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-ink">
                    Private competition
                  </div>
                  <div className="text-[11px] text-muted">
                    Require an access passcode to join.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                id="private-arena-toggle"
                checked={formData.isPrivate}
                onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
                className="w-5 h-5 accent-[var(--accent)] cursor-pointer"
              />
            </div>

            {formData.isPrivate && (
              <div className="pt-2 border-t border-line">
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">
                  Passcode *
                </label>
                <input
                  type="text"
                  required={formData.isPrivate}
                  placeholder="e.g. GYM2026"
                  value={formData.passcode}
                  onChange={(e) => setFormData({ ...formData, passcode: e.target.value })}
                  className="w-full sm:w-1/2 min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-3 py-2 text-ink placeholder:text-muted font-mono text-xs outline-none"
                />
              </div>
            )}
          </div>

          {/* Target Exercise Selection (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-ink-2 flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-brand" />
                Eligible exercises (optional)
              </label>
              <span className="text-xs font-mono text-muted">
                {formData.targetExerciseIds.length} selected
              </span>
            </div>

            {loadingExercises ? (
              <div className="text-xs text-muted py-2">Loading exercises...</div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto scroll-touch p-2.5 rounded-[10px] bg-surface-2 border border-line">
                {exercises.slice(0, 40).map((ex) => {
                  const active = formData.targetExerciseIds.includes(ex._id);
                  return (
                    <button
                      type="button"
                      key={ex._id}
                      onClick={() => handleExerciseToggle(ex._id)}
                      className={`min-h-[34px] px-3 py-1 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand text-white font-semibold'
                          : 'bg-surface border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                      }`}
                    >
                      {ex.canonicalName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Competition Rules */}
          <div>
            <label className="block text-xs font-semibold text-ink-2 mb-1.5">
              Competition rules
            </label>
            <div className="space-y-1.5 mb-2.5">
              {formData.rules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-[9px] bg-surface-2 border border-line text-xs text-ink-2"
                >
                  <span className="leading-snug">{rule}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(idx)}
                    aria-label="Remove rule"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink transition-colors p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a rule or movement standard..."
                value={newRuleInput}
                onChange={(e) => setNewRuleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                className="flex-1 min-h-[44px] bg-input border border-line-strong focus:border-brand rounded-[10px] px-3 py-2 text-ink placeholder:text-muted text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="min-h-[44px] px-4 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-[10px] text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-brand" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-4 border-t border-line flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-[10px] border border-line bg-surface-2 text-ink-2 hover:text-ink text-xs font-semibold transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || success}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>Create competition</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCompetitionModal;
