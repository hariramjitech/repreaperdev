import React from 'react';
import { PageHeader, Button, EmptyState } from '../../../components/ui';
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
        <PageHeader
          eyebrow="Training"
          title="Workouts"
          description="Manage your saved routines, try suggested splits, or review past sessions."
          actions={
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
              <Button
                variant="secondary"
                onClick={() => c.handleGenerateSplit(false)}
                loading={c.generating}
                className="w-full sm:w-auto"
              >
                <Calendar className="w-3.5 h-3.5 text-ink-2" />
                <span>{c.generating ? 'Generating...' : 'Auto split'}</span>
              </Button>
              <Button
                variant="secondary"
                onClick={c.handleOpenCreateModal}
                className="w-full sm:w-auto"
              >
                <Plus className="w-3.5 h-3.5 text-ink-2" />
                <span>New routine</span>
              </Button>
              <Button
                onClick={() => c.handleStartWorkout(null)}
                className="w-full sm:w-auto"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start empty workout</span>
              </Button>
            </div>
          }
        />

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
            <EmptyState
              icon={Dumbbell}
              title="No saved routines yet"
              description="Create your own routine or browse suggested splits to save one here."
              className="max-w-lg mx-auto"
              action={
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                  <Button onClick={() => c.switchTab('suggestions')}>
                    Browse suggestions
                  </Button>
                  <Button variant="secondary" onClick={c.handleOpenCreateModal}>
                    Create routine
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {c.myRoutines.map((routine) => (
                <RoutineCard
                  key={routine._id}
                  routine={routine}
                  variant="owned"
                  loadingExercises={c.loadingExercises}
                  deletingRoutineId={c.deletingRoutineId}
                  togglingRoutineId={c.togglingRoutineId}
                  onEdit={c.handleEditRoutine}
                  onDelete={c.handleDeleteRoutine}
                  onToggleActive={c.handleToggleRoutineActive}
                  onStart={c.handleStartWorkout}
                />
              ))}
            </div>
          )
        ) : c.activeTab === 'suggestions' ? (
          c.suggestedRoutines.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="No templates yet"
              description="Use Auto split above to preview and save a custom training plan."
              className="max-w-lg mx-auto"
            />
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
        onUpdateExercise={c.handleUpdateSelectedExercise}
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
