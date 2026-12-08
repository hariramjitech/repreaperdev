import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Target, X } from 'lucide-react';
import { MAX_DAILY_CALORIE_TARGET } from '../../../constants/progression';

export function EditTargetsModal({
  isOpen,
  initialTargets,
  isSaving,
  error,
  onClose,
  onSubmitTargets,
}) {
  const { register, handleSubmit, reset } = useForm({
    defaultValues: initialTargets,
  });

  useEffect(() => {
    if (isOpen && initialTargets) {
      reset(initialTargets);
    }
  }, [isOpen, initialTargets, reset]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-3.5 sm:p-6">
      <div className="rr-modal w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-line pb-3.5">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-brand" />
            <h3 className="text-base font-semibold text-ink">Edit daily targets</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmitTargets)} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg rr-alert-danger text-xs">{error}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-ink-2 block">
              Daily calorie target (kcal)
            </label>
            <input
              type="number"
              required
              min="500"
              max={MAX_DAILY_CALORIE_TARGET}
              {...register('calories', { valueAsNumber: true })}
              className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink-2 block">
                Protein (g)
              </label>
              <input
                type="number"
                required
                min="0"
                max="1000"
                {...register('protein', { valueAsNumber: true })}
                className="w-full min-h-[44px] bg-input border border-line-strong rounded-lg px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink-2 block">
                Carbs (g)
              </label>
              <input
                type="number"
                required
                min="0"
                max="2000"
                {...register('carbs', { valueAsNumber: true })}
                className="w-full min-h-[44px] bg-input border border-line-strong rounded-lg px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink-2 block">
                Fat (g)
              </label>
              <input
                type="number"
                required
                min="0"
                max="1000"
                {...register('fat', { valueAsNumber: true })}
                className="w-full min-h-[44px] bg-input border border-line-strong rounded-lg px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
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
              {...register('waterMl', { valueAsNumber: true })}
              className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="flex gap-3 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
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
  );
}

export default EditTargetsModal;
