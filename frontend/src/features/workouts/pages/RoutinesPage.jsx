import React from 'react';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import RoutineCard from '../components/routines/RoutineCard';
import RoutineDraftBanner from '../components/routines/RoutineDraftBanner';
import RoutineHistoryList from '../components/routines/RoutineHistoryList';
import CreateRoutineModal from '../components/routines/CreateRoutineModal';
import RoutineBuilderModal from '../components/routines/RoutineBuilderModal';
import EditRoutineModal from '../components/routines/EditRoutineModal';
import { useRoutinesController } from '../hooks/useRoutinesController';
import {
  Plus,
  Play,
  RotateCcw,
  Calendar,
  Dumbbell,
  AlertCircle,
  Trash2,
} from 'lucide-react';

export const RoutinesPage = () => {
  const c = useRoutinesController();

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink">
              Workouts
            </h1>
            <p className="text-sm text-ink-2 mt-1 max-w-xl leading-relaxed">
              Manage your saved routines, try suggested splits, or review past sessions.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <button
              onClick={() => c.handleStartWorkout(null)}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer order-1 sm:order-3"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start empty workout</span>
            </button>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto order-2 sm:order-1">
              <button
                onClick={() => c.handleGenerateSplit(false)}
                disabled={c.generating}
                className="min-h-[42px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-ink-2" />
                <span>{c.generating ? 'Generating...' : 'Auto split'}</span>
              </button>
              <button
                onClick={c.handleOpenCreateModal}
                className="min-h-[42px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-ink-2" />
                <span>New routine</span>
              </button>
            </div>
          </div>
        </div>

        {c.activeWorkout && (
          <div className="p-4 sm:p-5 rounded-xl bg-surface border border-l-[3px] border-l-brand border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-brand shrink-0">
                <Play className="w-4 h-4 fill-current" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink text-sm sm:text-base">
                    {c.activeSessionDateInfo?.sessionName || 'Active workout'}
                  </h3>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2">
                    {c.activeSessionDateInfo?.tag || 'In progress'}
                  </span>
                </div>
                <p className="text-xs text-ink-2 mt-0.5">
                  {c.activeSessionDateInfo?.notice || 'You have an unfinished workout in progress.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={() => c.navigate(`/workouts/active?id=${c.activeWorkout._id}`)}
                className="min-h-[38px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{c.activeSessionDateInfo?.label || 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={c.handleDiscardActiveWorkout}
                aria-label="Discard active workout"
                title="Discard active workout"
                className="min-h-[38px] px-3 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-brand-ink transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2 border-b border-line overflow-x-auto no-scrollbar">
          {[
            { id: 'myRoutines', label: `My routines (${c.myRoutines.length})` },
            { id: 'suggestions', label: `Suggestions (${c.suggestedRoutines.length + (c.routineDraft ? 1 : 0)})` },
            { id: 'history', label: `History (${c.history.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => c.switchTab(tab.id)}
              className={`min-h-[44px] px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 cursor-pointer -mb-px ${
                c.activeTab === tab.id
                  ? 'border-brand text-ink font-semibold'
                  : 'border-transparent text-ink-2 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {c.error && (
          <div className="p-4 rounded-xl rr-alert-danger flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{c.error}</span>
            </div>
            <button
              onClick={c.fetchRoutinesAndHistory}
              className="min-h-[36px] px-3 py-1 bg-surface border border-line rounded-lg text-xs font-medium text-ink flex items-center gap-1.5 cursor-pointer ml-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {c.activeTab === 'suggestions' && (
          <RoutineDraftBanner
            draft={c.routineDraft}
            savingDraft={c.savingDraft}
            onCustomize={() => {
              c.setError(null);
              c.setIsRoutineBuilderOpen(true);
            }}
            onDiscard={() => c.setRoutineDraft(null)}
            onSave={(mode) => c.handleSaveGeneratedRoutine({ mode })}
          />
        )}

        {c.loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-surface border border-line rounded-xl p-6 space-y-4">
                <div className="h-5 skeleton w-2/3" />
                <div className="h-4 skeleton w-full" />
                <div className="h-10 skeleton mt-4" />
              </div>
            ))}
          </div>
        ) : c.activeTab === 'myRoutines' ? (
          c.myRoutines.length === 0 ? (
            <div className="text-center py-14 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto shadow-[var(--shadow-card)]">
              <div className="w-12 h-12 rounded-xl bg-surface-2 border border-line mx-auto flex items-center justify-center text-brand mb-4">
                <Dumbbell className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-ink mb-2">No saved routines yet</h3>
              <p className="text-sm text-ink-2 mb-6 leading-relaxed">
                Create your own routine or browse suggested splits to save one here.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={() => c.switchTab('suggestions')}
                  className="min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Browse suggestions
                </button>
                <button
                  onClick={c.handleOpenCreateModal}
                  className="min-h-[42px] px-5 py-2 bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Create routine
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {c.myRoutines.map((routine) => (
                <RoutineCard
                  key={routine._id}
                  routine={routine}
                  variant="owned"
                  loadingExercises={c.loadingExercises}
                  deletingRoutineId={c.deletingRoutineId}
                  onEdit={c.handleEditRoutine}
                  onDelete={c.handleDeleteRoutine}
                  onStart={c.handleStartWorkout}
                />
              ))}
            </div>
          )
        ) : c.activeTab === 'suggestions' ? (
          c.suggestedRoutines.length === 0 ? (
            <div className="text-center py-12 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto">
              <Dumbbell className="w-10 h-10 text-muted mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-ink mb-1.5">No templates yet</h3>
              <p className="text-sm text-ink-2 leading-relaxed">
                Use Auto split above to preview and save a custom training plan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {c.suggestedRoutines.map((routine) => (
                <RoutineCard
                  key={routine._id}
                  routine={routine}
                  variant="template"
                  savingDraft={c.savingDraft}
                  onSaveTemplate={c.handleSaveSuggestedRoutine}
                  onStart={c.handleStartWorkout}
                />
              ))}
            </div>
          )
        ) : (
          <RoutineHistoryList
            history={c.history}
            onNavigate={c.navigate}
            onStartEmpty={() => c.handleStartWorkout(null)}
            onDeleteWorkout={c.handleDeleteWorkout}
          />
        )}
      </div>

      <CreateRoutineModal
        key={c.isCreateOpen ? 'open' : 'closed'}
        isOpen={c.isCreateOpen}
        exercisesList={c.exercisesList}
        loadingExercises={c.loadingExercises}
        exerciseError={c.exerciseError}
        exerciseSearch={c.exerciseSearch}
        onSearchChange={c.setExerciseSearch}
        equipmentFilter={c.equipmentFilter}
        onEquipmentFilterChange={c.setEquipmentFilter}
        selectedExercises={c.selectedExercises}
        onAddExercise={c.handleAddExerciseToRoutine}
        onRemoveExercise={(exerciseId) =>
          c.setSelectedExercises((prev) => prev.filter((item) => item.exerciseId !== exerciseId))
        }
        savingRoutine={c.savingRoutine}
        error={c.error}
        onClose={() => {
          c.setError(null);
          c.setIsCreateOpen(false);
        }}
        onSubmitRoutine={c.handleSaveRoutine}
      />

      <RoutineBuilderModal
        isOpen={c.isRoutineBuilderOpen}
        error={c.error}
        onClearError={() => c.setError(null)}
        generating={c.generating}
        preferences={c.routinePreferences}
        onUpdatePreferences={c.updateRoutinePreferences}
        onToggleEquipment={c.toggleRoutineEquipment}
        onClose={() => c.setIsRoutineBuilderOpen(false)}
        onGenerate={() => c.handleGenerateSplit(true)}
      />

      <EditRoutineModal
        editDraft={c.editDraft}
        setEditDraft={c.setEditDraft}
        exercisesList={c.exercisesList}
        savingEdit={c.savingEdit}
        error={c.error}
        onClose={() => {
          c.setError(null);
          c.setEditDraft(null);
        }}
        onSave={c.handleSaveRoutineEdits}
        onUpdateDay={c.updateEditDay}
        onUpdateExercise={c.updateEditExercise}
        onAddDay={c.addEditDay}
        onRemoveDay={c.removeEditDay}
        onAddExercise={c.addEditExercise}
      />

      <ConfirmModal
        isOpen={Boolean(c.confirmState)}
        onCancel={() => c.setConfirmState(null)}
        onConfirm={c.confirmState?.onConfirm}
        isLoading={c.confirmLoading}
        title={c.confirmState?.title || 'Are you sure?'}
        message={c.confirmState?.message}
        confirmLabel={c.confirmState?.confirmLabel || 'Confirm'}
        variant="danger"
      />
    </div>
  );
};

export default RoutinesPage;
