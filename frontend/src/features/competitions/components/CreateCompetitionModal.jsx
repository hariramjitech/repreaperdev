import React, { useState, useEffect } from 'react';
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
  CheckCircle2,
  Info
} from 'lucide-react';

const SCORING_MODES = [
  {
    id: 'VOLUME_LOAD',
    name: 'Volume Load (kg / lbs)',
    desc: 'Total tonnage lifted across all valid sets. Perfect for gym hypertrophy and volume wars.',
  },
  {
    id: 'TOTAL_REPS',
    name: 'Total Repetition Count',
    desc: 'Pure grit endurance. Ranks athletes on total verified reps performed.',
  },
  {
    id: 'RELATIVE_STRENGTH',
    name: 'Relative Strength (DOTS Coefficient)',
    desc: 'Bodyweight-adjusted power calculation. Fair across lightweights and heavyweights.',
  },
  {
    id: 'SESSION_FREQUENCY',
    name: 'Iron Consistency (Frequency)',
    desc: 'Reward discipline. Ranks athletes by number of days they crushed verified workouts.',
  },
];

export const CreateCompetitionModal = ({ isOpen, onClose, onSuccess, defaultGym = '' }) => {
  const [exercises, setExercises] = useState([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Form state
  const tomorrow = new Date(Date.now() + 86400000);
  const twoWeeksLater = new Date(Date.now() + 14 * 86400000);

  const [formData, setFormData] = useState({
    title: '',
    gymAffiliation: defaultGym || '',
    description: '',
    scoringMode: 'VOLUME_LOAD',
    startAt: tomorrow.toISOString().slice(0, 16),
    endAt: twoWeeksLater.toISOString().slice(0, 16),
    registrationDeadline: tomorrow.toISOString().slice(0, 16),
    participantLimit: 100,
    isPrivate: false,
    passcode: '',
    targetExerciseIds: [],
    rules: [
      'Record full video proof of every qualifying set.',
      'Maintain standard competition depth on squats and chest touches on presses.',
      'Entries without video link will be denied during referee review.',
    ],
  });

  const [newRuleInput, setNewRuleInput] = useState('');

  // Update default gym if prop updates
  useEffect(() => {
    if (defaultGym && !formData.gymAffiliation) {
      setFormData((prev) => ({ ...prev, gymAffiliation: defaultGym }));
    }
  }, [defaultGym]);

  // Load exercises for target exercise selector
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
    setError(null);

    // Basic validation
    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setError('Arena title must be at least 3 characters.');
      return;
    }
    if (!formData.description.trim() || formData.description.trim().length < 10) {
      setError('Arena description must be at least 10 characters.');
      return;
    }

    const start = new Date(formData.startAt);
    const end = new Date(formData.endAt);
    const regDeadline = new Date(formData.registrationDeadline);

    if (start >= end) {
      setError('Start date must be before end date.');
      return;
    }
    if (regDeadline > end) {
      setError('Registration deadline must be before or equal to the end date.');
      return;
    }
    if (formData.isPrivate && (!formData.passcode || formData.passcode.length < 4)) {
      setError('Private arenas require a passcode of at least 4 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.title.trim(),
        gymAffiliation: formData.gymAffiliation.trim() || undefined,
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
      setTimeout(() => {
        setSuccess(false);
        if (onSuccess) onSuccess(res?.data?.competition || res?.competition);
        onClose();
      }, 1200);
    } catch (err) {
      setError(err?.message || 'Failed to create battle arena. Ensure your coach role is active.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#111111] border border-white/[0.12] rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] p-4 xs:p-5 sm:p-7 my-auto sm:my-8 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-white/[0.08] shrink-0 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E10600] to-red-950 flex items-center justify-center border border-red-500/40 shadow-[0_0_15px_rgba(225,6,0,0.35)] shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-brand font-black text-white tracking-wide uppercase truncate">
                  Forge Battle Arena
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/30 uppercase tracking-wider shrink-0">
                  Gym Coach Authority
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
                Host a verified competitive arena for your gym athletes and community.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success Banner */}
        {success && (
          <div className="my-4 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 flex items-center gap-3 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-semibold">Battle Arena successfully forged! Initiating arena...</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="my-4 p-3.5 rounded-2xl bg-red-950/40 border border-red-500/40 text-red-200 flex items-center gap-2.5 text-xs sm:text-sm animate-in fade-in">
            <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-5 pr-1 pt-4 text-xs sm:text-sm">
          {/* Arena Title & Gym */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                Arena / Tournament Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Iron Vault Spring Lift Clash"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-500 text-xs sm:text-sm outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#E10600]" />
                Host Gym / Organization
              </label>
              <input
                type="text"
                placeholder="e.g. Metroflex Gym Austin"
                value={formData.gymAffiliation}
                onChange={(e) => setFormData({ ...formData, gymAffiliation: e.target.value })}
                className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-500 text-xs sm:text-sm outline-none transition-all"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
              Description & Tournament Overview *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Detail the arena conditions, prize/accolades, who should enter, and lift standards..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl p-3 text-white placeholder-neutral-500 text-xs sm:text-sm outline-none transition-all resize-none"
            />
          </div>

          {/* Scoring Mode Selection */}
          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-2 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
              Tournament Scoring Engine *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCORING_MODES.map((mode) => {
                const selected = formData.scoringMode === mode.id;
                return (
                  <button
                    type="button"
                    key={mode.id}
                    onClick={() => setFormData({ ...formData, scoringMode: mode.id })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E10600]/10 border-[#E10600] shadow-[0_0_12px_rgba(225,6,0,0.2)]'
                        : 'bg-[#161616] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-brand font-bold text-xs uppercase text-white tracking-wide">
                        {mode.name}
                      </span>
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600]" />
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-snug">{mode.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates & Participant Limit */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#E10600]" />
                Start Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startAt}
                onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
                className="w-full min-h-[44px] bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-2.5 py-2 text-white text-xs outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#E10600]" />
                End Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.endAt}
                onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
                className="w-full min-h-[44px] bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-2.5 py-2 text-white text-xs outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3 h-3 text-[#E10600]" />
                Athlete Limit
              </label>
              <input
                type="number"
                min={2}
                max={5000}
                value={formData.participantLimit}
                onChange={(e) => setFormData({ ...formData, participantLimit: e.target.value })}
                className="w-full min-h-[44px] bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none transition-all"
              />
            </div>
          </div>

          {/* Privacy & Passcode */}
          <div className="p-3.5 rounded-2xl bg-[#161616] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-neutral-400" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-white">
                    Private Gym Arena
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    Restricts entry to lifters with your secret gym access code.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                id="private-arena-toggle"
                checked={formData.isPrivate}
                onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
                className="w-5 h-5 accent-[#E10600] cursor-pointer"
              />
            </div>

            {formData.isPrivate && (
              <div className="pt-2 border-t border-white/[0.06]">
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                  Gym Passcode * (Share with your athletes)
                </label>
                <input
                  type="text"
                  required={formData.isPrivate}
                  placeholder="e.g. IRON2026"
                  value={formData.passcode}
                  onChange={(e) => setFormData({ ...formData, passcode: e.target.value })}
                  className="w-full sm:w-1/2 min-h-[44px] bg-[#202020] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white font-mono text-xs outline-none"
                />
              </div>
            )}
          </div>

          {/* Target Exercise Selection (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-[#E10600]" />
                Target Movements (Optional — Leave blank for all exercises)
              </label>
              <span className="text-[10px] font-mono text-neutral-400">
                {formData.targetExerciseIds.length} selected
              </span>
            </div>

            {loadingExercises ? (
              <div className="text-xs text-neutral-500 py-2">Loading exercises...</div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto scroll-touch p-2 rounded-xl bg-[#161616] border border-white/[0.08]">
                {exercises.slice(0, 40).map((ex) => {
                  const active = formData.targetExerciseIds.includes(ex._id);
                  return (
                    <button
                      type="button"
                      key={ex._id}
                      onClick={() => handleExerciseToggle(ex._id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                        active
                          ? 'bg-[#E10600] text-white font-bold shadow-[0_0_8px_rgba(225,6,0,0.5)]'
                          : 'bg-[#222222] text-neutral-400 hover:text-white hover:bg-[#2c2c2c]'
                      }`}
                    >
                      {ex.canonicalName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Arena Rules */}
          <div>
            <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
              Arena Rules & Verification Directives
            </label>
            <div className="space-y-1.5 mb-2.5">
              {formData.rules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#161616] border border-white/[0.06] text-xs text-neutral-300"
                >
                  <span className="leading-snug">{rule}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(idx)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-500 hover:text-red-400 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add tournament rule or lift requirement..."
                value={newRuleInput}
                onChange={(e) => setNewRuleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                className="flex-1 min-h-[44px] bg-[#181818] border border-white/[0.1] focus:border-[#E10600] rounded-xl px-3 py-2 text-white text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="min-h-[44px] px-4 bg-[#222222] hover:bg-[#2b2b2b] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-white/10 text-neutral-400 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-[0_0_15px_rgba(225,6,0,0.35)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Forging Arena...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>Launch Battle Arena</span>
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
