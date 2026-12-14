import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  Dumbbell,
  Edit3,
  LoaderCircle,
  Plus,
  Save,
  Utensils,
  X,
} from 'lucide-react';
import { exerciseService, nutritionService, routineService } from '../../../services/api';
import { PageHeader } from '../../../components/ui';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import { useExerciseMetadata } from '../../exercises/hooks/useExerciseMetadata';
import { getExerciseFormDefaults, resolveMetadataLabel } from '../../../utils/exerciseMetadata';

const TABS = [
  { id: 'foods', label: 'Nutrition Foods', icon: Utensils },
  { id: 'exercises', label: 'Exercises', icon: Dumbbell },
  { id: 'templates', label: 'Routine Templates', icon: Edit3 },
];

const FOOD_CATEGORIES = ['PROTEIN', 'CARBS', 'FATS', 'DAIRY', 'FRUIT', 'VEGETABLE', 'MEALS', 'DRINKS'];
const SPLIT_TYPES = [
  'FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS', 'ARNOLD_SPLIT',
  'BRO_SPLIT', 'POWERLIFTING', 'CALISTHENICS', 'CUSTOM',
];

const FOOD_DEFAULTS = {
  name: '',
  slug: '',
  portion: '1 serving',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  category: 'PROTEIN',
  cuisine: 'General',
  isPublished: true,
};

const TEMPLATE_DEFAULTS = {
  name: '',
  description: '',
  splitType: 'CUSTOM',
  daysPerWeek: 1,
  schedule: JSON.stringify(
    [
      {
        dayNumber: 1,
        dayName: 'Day 1',
        targetMuscleGroups: ['CHEST'],
        isRestDay: false,
        exercises: [],
      },
    ],
    null,
    2
  ),
};

const inputClass = 'w-full min-h-[42px] rounded-[9px] border border-line-strong bg-input px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none';
const selectClass = `${inputClass} cursor-pointer`;
const labelClass = 'block space-y-1.5 text-xs font-semibold text-ink-2';
const numberInput = (value) => (value === '' ? '' : Number(value));
const textList = (value) => value.split(/\r?\n|,/).map((part) => part.trim()).filter(Boolean);

function responseData(response) {
  return response?.data || response;
}

function Field({ label, children }) {
  return <label className={labelClass}><span>{label}</span>{children}</label>;
}

export default function CatalogManagementPage() {
  const [activeTab, setActiveTab] = useState('foods');
  const [foods, setFoods] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [foodForm, setFoodForm] = useState(null);
  const [exerciseForm, setExerciseForm] = useState(null);
  const [templateForm, setTemplateForm] = useState(null);

  const {
    metadata: exerciseMetadata,
    movementPatterns,
    equipmentTypes,
    skillLevels,
    lateralityTypes,
    exerciseTypes,
    mechanicsTypes,
    forceTypes,
  } = useExerciseMetadata();

  useEffect(() => {
    let active = true;
    const load = activeTab === 'foods'
      ? nutritionService.adminListFoods()
      : activeTab === 'exercises'
        ? exerciseService.adminList({ limit: 500 })
        : routineService.adminListTemplates();

    load.then((response) => {
      if (!active) return;
      const data = responseData(response);
      if (activeTab === 'foods') setFoods(Array.isArray(data?.foods) ? data.foods : []);
      if (activeTab === 'exercises') setExercises(Array.isArray(data?.exercises) ? data.exercises : []);
      if (activeTab === 'templates') setTemplates(Array.isArray(data?.routines) ? data.routines : []);
    }).catch((loadError) => {
      if (active) setError(loadError?.message || 'Could not load catalogue data.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [activeTab, refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };
  const closeForms = () => {
    setFoodForm(null);
    setExerciseForm(null);
    setTemplateForm(null);
  };

  const saveFood = async (event) => {
    event.preventDefault();
    const payload = {
      name: foodForm.name,
      slug: foodForm.slug || undefined,
      portion: foodForm.portion,
      calories: numberInput(foodForm.calories),
      protein: numberInput(foodForm.protein),
      carbs: numberInput(foodForm.carbs),
      fat: numberInput(foodForm.fat),
      category: foodForm.category,
      cuisine: foodForm.cuisine,
      isPublished: Boolean(foodForm.isPublished),
    };
    try {
      setSaving(true);
      setError('');
      if (foodForm._id) await nutritionService.adminUpdateFood(foodForm._id, payload);
      else await nutritionService.adminCreateFood(payload);
      setFoodForm(null);
      refresh();
    } catch (saveError) {
      setError(saveError?.message || 'Could not save this food.');
    } finally {
      setSaving(false);
    }
  };

  const saveExercise = async (event) => {
    event.preventDefault();
    const payload = {
      ...(exerciseForm.exerciseCode?.trim()
        ? { exerciseCode: exerciseForm.exerciseCode.trim().toUpperCase() }
        : {}),
      canonicalName: exerciseForm.canonicalName,
      aliases: textList(exerciseForm.aliases),
      movementPattern: exerciseForm.movementPattern,
      primaryMuscle: exerciseForm.primaryMuscle,
      secondaryMuscles: textList(exerciseForm.secondaryMuscles),
      equipmentRequired: exerciseForm.equipmentRequired,
      skillLevel: exerciseForm.skillLevel,
      ...(exerciseForm.laterality ? { laterality: exerciseForm.laterality } : {}),
      ...(exerciseForm.exerciseType ? { exerciseType: exerciseForm.exerciseType } : {}),
      ...(exerciseForm.mechanics ? { mechanics: exerciseForm.mechanics } : {}),
      ...(exerciseForm.force ? { force: exerciseForm.force } : {}),
      instructions: textList(exerciseForm.instructions),
      coachingCues: textList(exerciseForm.coachingCues),
      contraindications: textList(exerciseForm.contraindications),
      videoDemoUrl: exerciseForm.videoDemoUrl || null,
      isPublished: Boolean(exerciseForm.isPublished),
    };
    try {
      setSaving(true);
      setError('');
      if (exerciseForm._id) await exerciseService.update(exerciseForm._id, payload);
      else await exerciseService.create(payload);
      setExerciseForm(null);
      refresh();
    } catch (saveError) {
      setError(saveError?.message || 'Could not save this exercise.');
    } finally {
      setSaving(false);
    }
  };

  const saveTemplate = async (event) => {
    event.preventDefault();
    let schedule;
    try {
      schedule = JSON.parse(templateForm.schedule);
      if (!Array.isArray(schedule)) throw new Error('Schedule must be a JSON array.');
    } catch (parseError) {
      setError(`Invalid schedule JSON: ${parseError.message}`);
      return;
    }
    const payload = {
      name: templateForm.name,
      description: templateForm.description,
      splitType: templateForm.splitType,
      daysPerWeek: Number(templateForm.daysPerWeek),
      schedule,
    };
    try {
      setSaving(true);
      setError('');
      if (templateForm._id) await routineService.adminUpdateTemplate(templateForm._id, payload);
      else await routineService.adminCreateTemplate(payload);
      setTemplateForm(null);
      refresh();
    } catch (saveError) {
      setError(saveError?.message || 'Could not save this routine template.');
    } finally {
      setSaving(false);
    }
  };

  const archiveItem = (type, item) => {
    setArchiveTarget({ type, item });
  };

  const confirmArchiveItem = async () => {
    if (!archiveTarget) return;
    const { type, item } = archiveTarget;
    const archive = type === 'foods'
      ? nutritionService.adminArchiveFood(item._id)
      : type === 'exercises'
        ? exerciseService.delete(item._id)
        : routineService.adminArchiveTemplate(item._id);
    try {
      setSaving(true);
      setError('');
      await archive;
      setArchiveTarget(null);
      refresh();
    } catch (archiveError) {
      setError(archiveError?.message || 'Could not unpublish this catalogue item.');
      setArchiveTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-app px-4 py-8 pb-28 md:pb-12 text-ink sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Admin Workspace"
          title="Catalogue management"
          description="Changes apply to athlete workouts and nutrition logs right away."
          actions={
            <Link to="/nutrition" className="text-sm font-semibold text-ink-2 hover:text-ink">
              Back to nutrition
            </Link>
          }
        />

        <nav className="flex gap-2 overflow-x-auto border-b border-line">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === activeTab) return;
                closeForms();
                setError('');
                setLoading(true);
                setActiveTab(id);
              }}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === id ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </nav>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-[10px] rr-alert-danger p-3 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {activeTab === 'foods' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold text-ink">Nutrition foods</h2><p className="text-xs text-muted">Serving calories and macros are managed here.</p></div>
              <button type="button" onClick={() => setFoodForm({ ...FOOD_DEFAULTS })} className="flex min-h-[42px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-3.5 text-xs font-semibold text-white cursor-pointer"><Plus className="h-4 w-4" />Add food</button>
            </div>
            {foodForm && (
              <form onSubmit={saveFood} className="grid gap-3 rounded-[12px] border border-line bg-surface p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Food name"><input className={inputClass} required maxLength={120} value={foodForm.name} onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })} /></Field>
                <Field label="Slug (optional)"><input className={inputClass} maxLength={140} placeholder="Generated from name if blank" value={foodForm.slug || ''} onChange={(e) => setFoodForm({ ...foodForm, slug: e.target.value })} /></Field>
                <Field label="Serving / portion"><input className={inputClass} required maxLength={80} value={foodForm.portion} onChange={(e) => setFoodForm({ ...foodForm, portion: e.target.value })} /></Field>
                <Field label="Calories (kcal)"><input className={inputClass} type="number" min="0" max="20000" step="0.1" required value={foodForm.calories} onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })} /></Field>
                <Field label="Protein (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.protein} onChange={(e) => setFoodForm({ ...foodForm, protein: e.target.value })} /></Field>
                <Field label="Carbs (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.carbs} onChange={(e) => setFoodForm({ ...foodForm, carbs: e.target.value })} /></Field>
                <Field label="Fat (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.fat} onChange={(e) => setFoodForm({ ...foodForm, fat: e.target.value })} /></Field>
                <Field label="Category"><select className={selectClass} value={foodForm.category} onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}>{FOOD_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Cuisine"><input className={inputClass} maxLength={60} value={foodForm.cuisine || ''} onChange={(e) => setFoodForm({ ...foodForm, cuisine: e.target.value })} /></Field>
                <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="accent-[var(--accent)]" checked={Boolean(foodForm.isPublished)} onChange={(e) => setFoodForm({ ...foodForm, isPublished: e.target.checked })} />Published for athletes</label>
                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save food'}</button>
                  <button type="button" onClick={() => setFoodForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-[9px] border border-line bg-surface-2 hover:bg-surface-3 px-4 text-xs font-semibold text-ink cursor-pointer"><X className="h-4 w-4" />Cancel</button>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-surface-2 border-b border-line text-xs font-semibold text-muted"><tr><th className="p-3">Food</th><th className="p-3">Serving</th><th className="p-3">kcal · P · C · F</th><th className="p-3">Cuisine</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>{foods.map((food) => (
                    <tr key={food._id} className="border-t border-line hover:bg-surface-2/50">
                      <td className="p-3 font-semibold text-ink">{food.name}<div className="text-xs text-muted">{food.slug}</div></td>
                      <td className="p-3 text-ink-2">{food.portion}</td>
                      <td className="p-3 font-mono text-xs text-ink-2 tabular-nums">{food.calories} · {food.protein} · {food.carbs} · {food.fat}</td>
                      <td className="p-3 text-muted">{food.cuisine || 'General'}</td>
                      <td className="p-3 text-ink-2">{food.isPublished ? 'Published' : 'Unpublished'}</td>
                      <td className="p-3"><Actions onEdit={() => setFoodForm({ ...food })} onArchive={() => archiveItem('foods', food)} disabled={!food.isPublished} /></td>
                    </tr>
                  ))}{foods.length === 0 && <EmptyRow text="No foods yet. Add a catalogue item above." columns={6} />}</tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'exercises' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold text-ink">Exercise catalogue</h2><p className="text-xs text-muted">Exercise IDs are referenced by athlete routines and template schedules.</p></div>
              <button type="button" onClick={() => setExerciseForm(getExerciseFormDefaults(exerciseMetadata))} className="flex min-h-[42px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-3.5 text-xs font-semibold text-white cursor-pointer"><Plus className="h-4 w-4" />Add exercise</button>
            </div>
            {exerciseForm && (
              <form onSubmit={saveExercise} className="grid gap-3 rounded-[12px] border border-line bg-surface p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Exercise code (optional)"><input className={`${inputClass} font-mono uppercase`} maxLength={20} placeholder="Auto-generated if blank (e.g. CH-001)" value={exerciseForm.exerciseCode || ''} onChange={(e) => setExerciseForm({ ...exerciseForm, exerciseCode: e.target.value })} /></Field>
                <Field label="Exercise name"><input className={inputClass} required maxLength={100} value={exerciseForm.canonicalName} onChange={(e) => setExerciseForm({ ...exerciseForm, canonicalName: e.target.value })} /></Field>
                <Field label="Aliases (comma separated)"><input className={inputClass} value={exerciseForm.aliases} onChange={(e) => setExerciseForm({ ...exerciseForm, aliases: e.target.value })} /></Field>
                <Field label="Movement"><select className={selectClass} value={exerciseForm.movementPattern} onChange={(e) => setExerciseForm({ ...exerciseForm, movementPattern: e.target.value })}>{movementPatterns.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Primary muscle"><input className={inputClass} required value={exerciseForm.primaryMuscle} onChange={(e) => setExerciseForm({ ...exerciseForm, primaryMuscle: e.target.value })} /></Field>
                <Field label="Secondary muscles (comma separated)"><input className={inputClass} value={exerciseForm.secondaryMuscles} onChange={(e) => setExerciseForm({ ...exerciseForm, secondaryMuscles: e.target.value })} /></Field>
                <Field label="Equipment"><select className={selectClass} value={exerciseForm.equipmentRequired} onChange={(e) => setExerciseForm({ ...exerciseForm, equipmentRequired: e.target.value })}>{equipmentTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Skill level"><select className={selectClass} value={exerciseForm.skillLevel} onChange={(e) => setExerciseForm({ ...exerciseForm, skillLevel: e.target.value })}>{skillLevels.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Exercise type"><select className={selectClass} value={exerciseForm.exerciseType || ''} onChange={(e) => setExerciseForm({ ...exerciseForm, exerciseType: e.target.value })}>{exerciseTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Mechanics"><select className={selectClass} value={exerciseForm.mechanics || ''} onChange={(e) => setExerciseForm({ ...exerciseForm, mechanics: e.target.value })}>{mechanicsTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Force"><select className={selectClass} value={exerciseForm.force || ''} onChange={(e) => setExerciseForm({ ...exerciseForm, force: e.target.value })}>{forceTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Laterality"><select className={selectClass} value={exerciseForm.laterality || ''} onChange={(e) => setExerciseForm({ ...exerciseForm, laterality: e.target.value })}>{lateralityTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Instructions (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.instructions} onChange={(e) => setExerciseForm({ ...exerciseForm, instructions: e.target.value })} /></Field>
                <Field label="Coaching cues (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.coachingCues} onChange={(e) => setExerciseForm({ ...exerciseForm, coachingCues: e.target.value })} /></Field>
                <Field label="Contraindications (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.contraindications} onChange={(e) => setExerciseForm({ ...exerciseForm, contraindications: e.target.value })} /></Field>
                <label className="flex items-center gap-2 text-sm text-ink-2"><input type="checkbox" className="accent-[var(--accent)]" checked={Boolean(exerciseForm.isPublished)} onChange={(e) => setExerciseForm({ ...exerciseForm, isPublished: e.target.checked })} />Published for athletes</label>
                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save exercise'}</button>
                  <button type="button" onClick={() => setExerciseForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-[9px] border border-line bg-surface-2 hover:bg-surface-3 px-4 text-xs font-semibold text-ink cursor-pointer"><X className="h-4 w-4" />Cancel</button>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="bg-surface-2 border-b border-line text-xs font-semibold text-muted"><tr><th className="p-3">Exercise</th><th className="p-3">Movement</th><th className="p-3">Muscle</th><th className="p-3">Equipment</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>{exercises.map((exercise) => (
                    <tr key={exercise._id} className="border-t border-line hover:bg-surface-2/50">
                      <td className="p-3 font-semibold text-ink">
                        <div className="flex items-center gap-2">
                          {exercise.exerciseCode && (
                            <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-line font-mono text-[11px] text-ink-2">
                              {exercise.exerciseCode}
                            </span>
                          )}
                          <span>{exercise.canonicalName}</span>
                        </div>
                        <div className="max-w-56 truncate font-mono text-[11px] text-muted mt-0.5">{exercise._id}</div>
                      </td>
                      <td className="p-3 text-xs text-ink-2">{resolveMetadataLabel(movementPatterns, exercise.movementPattern)}</td>
                      <td className="p-3 text-muted">{exercise.primaryMuscle}</td>
                      <td className="p-3 text-xs text-muted">{resolveMetadataLabel(equipmentTypes, exercise.equipmentRequired)}</td>
                      <td className="p-3 text-ink-2">{exercise.isPublished === false ? 'Unpublished' : 'Published'}</td>
                      <td className="p-3"><Actions onEdit={() => setExerciseForm({
                        ...getExerciseFormDefaults(exerciseMetadata),
                        ...exercise,
                        aliases: (exercise.aliases || []).join(', '),
                        secondaryMuscles: (exercise.secondaryMuscles || []).join(', '),
                        instructions: (exercise.instructions || []).map((i) => typeof i === 'string' ? i : (i?.description || i?.text || '')).filter(Boolean).join('\n'),
                        coachingCues: (exercise.coachingCues || []).map((c) => typeof c === 'string' ? c : (c?.description || c?.text || '')).filter(Boolean).join('\n'),
                        contraindications: (exercise.contraindications || []).map((c) => typeof c === 'string' ? c : (c?.description || c?.message || '')).filter(Boolean).join('\n'),
                      })} onArchive={() => archiveItem('exercises', exercise)} disabled={exercise.isPublished === false} /></td>
                    </tr>
                  ))}{exercises.length === 0 && <EmptyRow text="No exercises found in catalogue." columns={6} />}</tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'templates' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold text-ink">Global routine templates</h2><p className="text-xs text-muted">Templates are shared read-only with athletes; saved routines remain personal.</p></div>
              <button type="button" onClick={() => setTemplateForm({ ...TEMPLATE_DEFAULTS })} className="flex min-h-[42px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-3.5 text-xs font-semibold text-white cursor-pointer"><Plus className="h-4 w-4" />Add template</button>
            </div>
            {templateForm && (
              <form onSubmit={saveTemplate} className="space-y-3 rounded-[12px] border border-line bg-surface p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="Template name"><input className={inputClass} required maxLength={80} value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} /></Field>
                  <Field label="Split type"><select className={selectClass} value={templateForm.splitType} onChange={(e) => setTemplateForm({ ...templateForm, splitType: e.target.value })}>{SPLIT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field>
                  <Field label="Training days per week"><input className={inputClass} type="number" min="1" max="7" required value={templateForm.daysPerWeek} onChange={(e) => setTemplateForm({ ...templateForm, daysPerWeek: e.target.value })} /></Field>
                  <Field label="Description"><input className={inputClass} maxLength={500} value={templateForm.description} onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })} /></Field>
                </div>
                <Field label="Schedule JSON — use exercise IDs shown in the Exercise tab">
                  <textarea className="min-h-64 w-full rounded-[9px] border border-line-strong bg-input p-3 font-mono text-xs text-ink focus:border-brand focus:outline-none" spellCheck="false" value={templateForm.schedule} onChange={(e) => setTemplateForm({ ...templateForm, schedule: e.target.value })} />
                </Field>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-[9px] bg-brand hover:bg-brand-hover px-4 font-semibold text-white disabled:opacity-50 cursor-pointer"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save template'}</button>
                  <button type="button" onClick={() => setTemplateForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-[9px] border border-line bg-surface-2 hover:bg-surface-3 px-4 font-semibold text-ink cursor-pointer"><X className="h-4 w-4" />Cancel</button>
                  <span className="self-center text-muted">Each scheduled exercise must include a valid database exerciseId.</span>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {templates.map((template) => (
                  <article key={template._id} className="rounded-[12px] border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="font-bold text-ink">{template.name}</h3><p className="mt-1 text-xs text-muted">{template.splitType} · {template.daysPerWeek} days</p></div>
                      <span className={`rounded-[5px] border px-2 py-0.5 text-xs font-medium ${template.isArchived ? 'bg-surface-2 border-line text-muted' : 'bg-brand/10 border-brand/30 text-brand-ink'}`}>{template.isArchived ? 'Archived' : 'Active'}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs text-ink-2">{template.description}</p>
                    <div className="mt-4 flex gap-2">
                      <button type="button" onClick={() => setTemplateForm({
                        ...template,
                        schedule: JSON.stringify(template.schedule || [], null, 2),
                      })} className="flex min-h-[38px] items-center gap-2 rounded-[9px] border border-line bg-surface-2 hover:bg-surface-3 px-3 text-xs font-semibold text-ink cursor-pointer"><Edit3 className="h-3.5 w-3.5" />Edit</button>
                      {!template.isArchived && <button type="button" onClick={() => archiveItem('templates', template)} className="flex min-h-[38px] items-center gap-2 rounded-[9px] border border-line bg-surface-2 hover:bg-surface-3 px-3 text-xs font-semibold text-ink-2 hover:text-ink cursor-pointer"><Archive className="h-3.5 w-3.5" />Unpublish</button>}
                    </div>
                  </article>
                ))}
                {templates.length === 0 && <p className="rounded-[12px] border border-line bg-surface p-5 text-sm text-muted">No routine templates found in catalogue.</p>}
              </div>
            )}
          </section>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={confirmArchiveItem}
        isLoading={saving}
        title="Unpublish catalogue item?"
        message={`Unpublish "${archiveTarget?.item?.name || archiveTarget?.item?.canonicalName || ''}"? Existing athlete records will keep their references.`}
        confirmLabel="Unpublish"
        variant="warning"
      />
    </div>
  );
}

function Actions({ onEdit, onArchive, disabled }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onEdit} aria-label="Edit catalogue item" title="Edit" className="flex h-9 w-9 items-center justify-center rounded-[8px] text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"><Edit3 className="h-4 w-4" /></button>
      <button type="button" onClick={onArchive} disabled={disabled} aria-label="Unpublish catalogue item" title="Unpublish" className="flex h-9 w-9 items-center justify-center rounded-[8px] text-muted hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)] disabled:opacity-30 cursor-pointer"><Archive className="h-4 w-4" /></button>
    </div>
  );
}

function Loading() {
  return <div className="flex items-center justify-center gap-2 rounded-[12px] border border-line bg-surface p-10 text-sm text-muted"><LoaderCircle className="h-4 w-4 animate-spin" />Loading catalogue…</div>;
}

function EmptyRow({ text, columns }) {
  return <tr><td className="p-6 text-center text-sm text-muted" colSpan={columns}>{text}</td></tr>;
}
