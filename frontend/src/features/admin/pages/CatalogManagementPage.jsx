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
import ConfirmModal from '../../../components/shared/ConfirmModal';

const TABS = [
  { id: 'foods', label: 'Nutrition Foods', icon: Utensils },
  { id: 'exercises', label: 'Exercises', icon: Dumbbell },
  { id: 'templates', label: 'Routine Templates', icon: Edit3 },
];

const FOOD_CATEGORIES = ['PROTEIN', 'CARBS', 'FATS', 'DAIRY', 'FRUIT', 'VEGETABLE', 'MEALS', 'DRINKS'];
const MOVEMENT_PATTERNS = [
  'SQUAT', 'HINGE', 'PUSH_HORIZONTAL', 'PUSH_VERTICAL', 'PULL_HORIZONTAL',
  'PULL_VERTICAL', 'CARRY', 'CORE', 'ISOLATION',
];
const EQUIPMENT_TYPES = [
  'BODYWEIGHT', 'DUMBBELLS', 'BARBELL', 'KETTLEBELL', 'CABLES',
  'MACHINES', 'RESISTANCE_BANDS', 'PULL_UP_BAR', 'FULL_GYM',
];
const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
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

const EXERCISE_DEFAULTS = {
  canonicalName: '',
  aliases: '',
  movementPattern: 'ISOLATION',
  primaryMuscle: '',
  secondaryMuscles: '',
  equipmentRequired: 'BODYWEIGHT',
  skillLevel: 'BEGINNER',
  instructions: '',
  coachingCues: '',
  contraindications: '',
  isPublished: true,
};

const TEMPLATE_DEFAULTS = {
  name: '',
  description: '',
  splitType: 'CUSTOM',
  daysPerWeek: 1,
  schedule: '[]',
};

const inputClass = 'w-full min-h-[42px] rounded-lg border border-white/10 bg-[#0B0B0B] px-3 text-sm text-white focus:border-[#E10600] focus:outline-none';
const selectClass = `${inputClass} cursor-pointer`;
const labelClass = 'block space-y-1.5 text-xs font-semibold text-neutral-300';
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
      canonicalName: exerciseForm.canonicalName,
      aliases: textList(exerciseForm.aliases),
      movementPattern: exerciseForm.movementPattern,
      primaryMuscle: exerciseForm.primaryMuscle,
      secondaryMuscles: textList(exerciseForm.secondaryMuscles),
      equipmentRequired: exerciseForm.equipmentRequired,
      skillLevel: exerciseForm.skillLevel,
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
    <div className="min-h-screen bg-[#0B0B0B] px-4 py-8 pb-32 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E10600]">Admin workspace</p>
            <h1 className="text-2xl font-black sm:text-4xl">CATALOGUE MANAGEMENT</h1>
            <p className="mt-2 text-sm text-neutral-400">Changes update athlete training and nutrition plans immediately.</p>
          </div>
          <Link to="/nutrition" className="text-sm font-semibold text-neutral-300 hover:text-white">Back to nutrition</Link>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-white/10">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => { closeForms(); setError(''); setLoading(true); setActiveTab(id); }}
              className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs font-bold uppercase tracking-wide ${
                activeTab === id ? 'border-[#E10600] text-white' : 'border-transparent text-neutral-500 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </nav>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {activeTab === 'foods' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">Nutrition foods</h2><p className="text-xs text-neutral-500">Serving calories and macros are managed here.</p></div>
              <button type="button" onClick={() => setFoodForm({ ...FOOD_DEFAULTS })} className="flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E10600] px-3 text-xs font-bold uppercase"><Plus className="h-4 w-4" />Add food</button>
            </div>
            {foodForm && (
              <form onSubmit={saveFood} className="grid gap-3 rounded-2xl border border-white/10 bg-[#1F1F1F] p-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Food name"><input className={inputClass} required maxLength={120} value={foodForm.name} onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })} /></Field>
                <Field label="Slug (optional)"><input className={inputClass} maxLength={140} placeholder="Generated from name if blank" value={foodForm.slug || ''} onChange={(e) => setFoodForm({ ...foodForm, slug: e.target.value })} /></Field>
                <Field label="Serving / portion"><input className={inputClass} required maxLength={80} value={foodForm.portion} onChange={(e) => setFoodForm({ ...foodForm, portion: e.target.value })} /></Field>
                <Field label="Calories (kcal)"><input className={inputClass} type="number" min="0" max="20000" step="0.1" required value={foodForm.calories} onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })} /></Field>
                <Field label="Protein (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.protein} onChange={(e) => setFoodForm({ ...foodForm, protein: e.target.value })} /></Field>
                <Field label="Carbs (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.carbs} onChange={(e) => setFoodForm({ ...foodForm, carbs: e.target.value })} /></Field>
                <Field label="Fat (g)"><input className={inputClass} type="number" min="0" max="2000" step="0.1" required value={foodForm.fat} onChange={(e) => setFoodForm({ ...foodForm, fat: e.target.value })} /></Field>
                <Field label="Category"><select className={selectClass} value={foodForm.category} onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}>{FOOD_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Cuisine"><input className={inputClass} maxLength={60} value={foodForm.cuisine || ''} onChange={(e) => setFoodForm({ ...foodForm, cuisine: e.target.value })} /></Field>
                <label className="flex items-center gap-2 text-sm text-neutral-300"><input type="checkbox" checked={Boolean(foodForm.isPublished)} onChange={(e) => setFoodForm({ ...foodForm, isPublished: e.target.checked })} />Published for athletes</label>
                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-lg bg-[#E10600] px-4 text-xs font-bold uppercase disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save food'}</button>
                  <button type="button" onClick={() => setFoodForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 px-4 text-xs font-bold uppercase"><X className="h-4 w-4" />Cancel</button>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#1F1F1F] text-[10px] uppercase text-neutral-500"><tr><th className="p-3">Food</th><th className="p-3">Serving</th><th className="p-3">kcal · P · C · F</th><th className="p-3">Cuisine</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>{foods.map((food) => (
                    <tr key={food._id} className="border-t border-white/5">
                      <td className="p-3 font-semibold">{food.name}<div className="text-[10px] text-neutral-600">{food.slug}</div></td>
                      <td className="p-3 text-neutral-300">{food.portion}</td>
                      <td className="p-3 font-mono text-xs">{food.calories} · {food.protein} · {food.carbs} · {food.fat}</td>
                      <td className="p-3 text-neutral-400">{food.cuisine || 'General'}</td>
                      <td className="p-3">{food.isPublished ? 'Published' : 'Unpublished'}</td>
                      <td className="p-3"><Actions onEdit={() => setFoodForm({ ...food })} onArchive={() => archiveItem('foods', food)} disabled={!food.isPublished} /></td>
                    </tr>
                  ))}{foods.length === 0 && <EmptyRow text="No foods yet. Add the first catalogue item above." columns={6} />}</tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'exercises' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">Exercise catalogue</h2><p className="text-xs text-neutral-500">Exercise IDs are referenced by athlete routines and template schedules.</p></div>
              <button type="button" onClick={() => setExerciseForm({ ...EXERCISE_DEFAULTS })} className="flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E10600] px-3 text-xs font-bold uppercase"><Plus className="h-4 w-4" />Add exercise</button>
            </div>
            {exerciseForm && (
              <form onSubmit={saveExercise} className="grid gap-3 rounded-2xl border border-white/10 bg-[#1F1F1F] p-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Exercise name"><input className={inputClass} required maxLength={100} value={exerciseForm.canonicalName} onChange={(e) => setExerciseForm({ ...exerciseForm, canonicalName: e.target.value })} /></Field>
                <Field label="Aliases (comma separated)"><input className={inputClass} value={exerciseForm.aliases} onChange={(e) => setExerciseForm({ ...exerciseForm, aliases: e.target.value })} /></Field>
                <Field label="Movement"><select className={selectClass} value={exerciseForm.movementPattern} onChange={(e) => setExerciseForm({ ...exerciseForm, movementPattern: e.target.value })}>{MOVEMENT_PATTERNS.map((item) => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Primary muscle"><input className={inputClass} required value={exerciseForm.primaryMuscle} onChange={(e) => setExerciseForm({ ...exerciseForm, primaryMuscle: e.target.value })} /></Field>
                <Field label="Secondary muscles (comma separated)"><input className={inputClass} value={exerciseForm.secondaryMuscles} onChange={(e) => setExerciseForm({ ...exerciseForm, secondaryMuscles: e.target.value })} /></Field>
                <Field label="Equipment"><select className={selectClass} value={exerciseForm.equipmentRequired} onChange={(e) => setExerciseForm({ ...exerciseForm, equipmentRequired: e.target.value })}>{EQUIPMENT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Skill level"><select className={selectClass} value={exerciseForm.skillLevel} onChange={(e) => setExerciseForm({ ...exerciseForm, skillLevel: e.target.value })}>{SKILL_LEVELS.map((item) => <option key={item}>{item}</option>)}</select></Field>
                <Field label="Instructions (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.instructions} onChange={(e) => setExerciseForm({ ...exerciseForm, instructions: e.target.value })} /></Field>
                <Field label="Coaching cues (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.coachingCues} onChange={(e) => setExerciseForm({ ...exerciseForm, coachingCues: e.target.value })} /></Field>
                <Field label="Contraindications (one per line)"><textarea className={`${inputClass} min-h-24 py-2`} value={exerciseForm.contraindications} onChange={(e) => setExerciseForm({ ...exerciseForm, contraindications: e.target.value })} /></Field>
                <label className="flex items-center gap-2 text-sm text-neutral-300"><input type="checkbox" checked={Boolean(exerciseForm.isPublished)} onChange={(e) => setExerciseForm({ ...exerciseForm, isPublished: e.target.checked })} />Published for athletes</label>
                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-lg bg-[#E10600] px-4 text-xs font-bold uppercase disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save exercise'}</button>
                  <button type="button" onClick={() => setExerciseForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 px-4 text-xs font-bold uppercase"><X className="h-4 w-4" />Cancel</button>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="bg-[#1F1F1F] text-[10px] uppercase text-neutral-500"><tr><th className="p-3">Exercise</th><th className="p-3">Movement</th><th className="p-3">Muscle</th><th className="p-3">Equipment</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>{exercises.map((exercise) => (
                    <tr key={exercise._id} className="border-t border-white/5">
                      <td className="p-3 font-semibold">{exercise.canonicalName}<div className="max-w-56 truncate font-mono text-[9px] text-neutral-600">{exercise._id}</div></td>
                      <td className="p-3 text-xs text-neutral-300">{exercise.movementPattern}</td>
                      <td className="p-3 text-neutral-400">{exercise.primaryMuscle}</td>
                      <td className="p-3 text-xs text-neutral-400">{exercise.equipmentRequired}</td>
                      <td className="p-3">{exercise.isPublished === false ? 'Unpublished' : 'Published'}</td>
                      <td className="p-3"><Actions onEdit={() => setExerciseForm({
                        ...exercise,
                        aliases: (exercise.aliases || []).join(', '),
                        secondaryMuscles: (exercise.secondaryMuscles || []).join(', '),
                        instructions: (exercise.instructions || []).join('\n'),
                        coachingCues: (exercise.coachingCues || []).join('\n'),
                        contraindications: (exercise.contraindications || []).join('\n'),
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
              <div><h2 className="text-lg font-bold">Global routine templates</h2><p className="text-xs text-neutral-500">Templates are shared read-only with athletes; their saved routines remain personal.</p></div>
              <button type="button" onClick={() => setTemplateForm({ ...TEMPLATE_DEFAULTS })} className="flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E10600] px-3 text-xs font-bold uppercase"><Plus className="h-4 w-4" />Add template</button>
            </div>
            {templateForm && (
              <form onSubmit={saveTemplate} className="space-y-3 rounded-2xl border border-white/10 bg-[#1F1F1F] p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="Template name"><input className={inputClass} required maxLength={80} value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} /></Field>
                  <Field label="Split type"><select className={selectClass} value={templateForm.splitType} onChange={(e) => setTemplateForm({ ...templateForm, splitType: e.target.value })}>{SPLIT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></Field>
                  <Field label="Training days per week"><input className={inputClass} type="number" min="1" max="7" required value={templateForm.daysPerWeek} onChange={(e) => setTemplateForm({ ...templateForm, daysPerWeek: e.target.value })} /></Field>
                  <Field label="Description"><input className={inputClass} maxLength={500} value={templateForm.description} onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })} /></Field>
                </div>
                <Field label="Schedule JSON — use exercise IDs shown in the Exercise tab">
                  <textarea className="min-h-64 w-full rounded-lg border border-white/10 bg-[#0B0B0B] p-3 font-mono text-xs text-white focus:border-[#E10600] focus:outline-none" spellCheck="false" value={templateForm.schedule} onChange={(e) => setTemplateForm({ ...templateForm, schedule: e.target.value })} />
                </Field>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button disabled={saving} className="flex min-h-[40px] items-center gap-2 rounded-lg bg-[#E10600] px-4 font-bold uppercase disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save template'}</button>
                  <button type="button" onClick={() => setTemplateForm(null)} className="flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 px-4 font-bold uppercase"><X className="h-4 w-4" />Cancel</button>
                  <span className="self-center text-neutral-500">Each scheduled exercise must include a valid database exerciseId.</span>
                </div>
              </form>
            )}
            {loading ? <Loading /> : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {templates.map((template) => (
                  <article key={template._id} className="rounded-2xl border border-white/10 bg-[#1F1F1F] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="font-bold">{template.name}</h3><p className="mt-1 text-xs text-neutral-500">{template.splitType} · {template.daysPerWeek} days</p></div>
                      <span className={`rounded px-2 py-1 text-[10px] uppercase ${template.isArchived ? 'bg-neutral-800 text-neutral-500' : 'bg-emerald-950 text-emerald-300'}`}>{template.isArchived ? 'Archived' : 'Active'}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs text-neutral-400">{template.description}</p>
                    <div className="mt-4 flex gap-2">
                      <button type="button" onClick={() => setTemplateForm({
                        ...template,
                        schedule: JSON.stringify(template.schedule || [], null, 2),
                      })} className="flex min-h-[38px] items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-bold uppercase"><Edit3 className="h-3.5 w-3.5" />Edit</button>
                      {!template.isArchived && <button type="button" onClick={() => archiveItem('templates', template)} className="flex min-h-[38px] items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-bold uppercase text-neutral-300"><Archive className="h-3.5 w-3.5" />Unpublish</button>}
                    </div>
                  </article>
                ))}
                {templates.length === 0 && <p className="rounded-xl border border-white/10 p-5 text-sm text-neutral-400">No routine templates found in catalogue.</p>}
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
        title="Unpublish Catalogue Item?"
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
      <button type="button" onClick={onEdit} aria-label="Edit catalogue item" title="Edit" className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/5 hover:text-white"><Edit3 className="h-4 w-4" /></button>
      <button type="button" onClick={onArchive} disabled={disabled} aria-label="Unpublish catalogue item" title="Unpublish" className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-950/30 hover:text-red-300 disabled:opacity-30"><Archive className="h-4 w-4" /></button>
    </div>
  );
}

function Loading() {
  return <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 p-10 text-sm text-neutral-400"><LoaderCircle className="h-4 w-4 animate-spin" />Loading catalogue…</div>;
}

function EmptyRow({ text, columns }) {
  return <tr><td className="p-6 text-center text-sm text-neutral-500" colSpan={columns}>{text}</td></tr>;
}
