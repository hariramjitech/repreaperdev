 import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Utensils,
  Search,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Flame,
  Check,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const FOOD_CATEGORIES = [
  { label: 'All Foods', value: '' },
  { label: 'Protein', value: 'PROTEIN' },
  { label: 'Carbs', value: 'CARBS' },
  { label: 'Fats', value: 'FATS' },
  { label: 'Dairy', value: 'DAIRY' },
  { label: 'Fruit', value: 'FRUIT' },
  { label: 'Vegetable', value: 'VEGETABLE' },
  { label: 'Meals', value: 'MEALS' },
  { label: 'Drinks', value: 'DRINKS' },
];

const DEFAULT_FORM = {
  name: '',
  portion: '100g',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  category: 'PROTEIN',
  cuisine: 'General',
  isPublished: true,
};

export const FoodsPage = () => {
  const [foods, setFoods] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [toast, setToast] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const searchRef = useRef('');
  const debounceRef = useRef(null);
  const requestCounterRef = useRef(0);

  const fetchFoods = useCallback(async () => {
    const reqId = ++requestCounterRef.current;
    setLoading(true);
    setFetchError(null);
    try {
      const params = {};
      if (searchRef.current.trim()) params.search = searchRef.current.trim();
      if (selectedCategory) params.category = selectedCategory;

      const res = await adminApi.getAdminFoods(params);

      if (reqId !== requestCounterRef.current) return;
      const payload = res?.data || res;
      const list = payload?.foods || (Array.isArray(payload) ? payload : []);
      setFoods(list);
    } catch (err) {
      if (reqId !== requestCounterRef.current) return;
      console.error('[FoodsPage] Fetch error:', err);
      setFetchError('Failed to load nutrition foods. Please check your network connection and try again.');
      setFoods([]);
    } finally {
      if (reqId === requestCounterRef.current) setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    Promise.resolve().then(fetchFoods);
  }, [fetchFoods]);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  const handleSearchChange = (value) => {
    searchRef.current = value;
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchFoods();
    }, 300);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    fetchFoods();
  };

  const resetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchRef.current = '';
    setSearch('');
    setStatusFilter('ALL');
    if (selectedCategory) {
      setSelectedCategory('');
    } else {
      fetchFoods();
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setModalError('');
    setForm(DEFAULT_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (food) => {
    setEditingItem(food);
    setModalError('');
    setForm({
      name: food.name || '',
      portion: food.portion || '100g',
      calories: food.calories ?? '',
      protein: food.protein ?? '',
      carbs: food.carbs ?? '',
      fat: food.fat ?? '',
      category: food.category || 'PROTEIN',
      cuisine: food.cuisine || 'General',
      isPublished: food.isPublished !== false,
    });
    setIsModalOpen(true);
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    setSubmitting(true);
    setModalError('');
    try {
      const payload = {
        name: form.name.trim(),
        portion: form.portion.trim() || '1 serving',
        calories: Number(form.calories) || 0,
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fat: Number(form.fat) || 0,
        category: form.category,
        cuisine: form.cuisine.trim() || 'General',
        isPublished: Boolean(form.isPublished),
      };

      if (editingItem) {
        await adminApi.updateFood(editingItem._id, payload);
        showToast(`Updated "${payload.name}" successfully`);
      } else {
        await adminApi.createFood(payload);
        showToast(`Added "${payload.name}" to nutrition catalog`);
      }

      setIsModalOpen(false);
      fetchFoods();
    } catch (err) {
      setModalError(err?.message || 'Failed to save food item');
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmDeleteFood, setConfirmDeleteFood] = useState(null);
  const [confirmFoodError, setConfirmFoodError] = useState('');
  const [deletingFood, setDeletingFood] = useState(false);

  const handleDeleteFood = (food) => {
    setConfirmFoodError('');
    setConfirmDeleteFood(food);
  };

  const confirmRemoveFood = async () => {
    if (!confirmDeleteFood) return;
    setDeletingFood(true);
    setConfirmFoodError('');
    try {
      await adminApi.deleteFood(confirmDeleteFood._id);
      showToast(`Removed "${confirmDeleteFood.name}" from active catalog`);
      setConfirmDeleteFood(null);
      fetchFoods();
    } catch (err) {
      setConfirmFoodError(err?.message || 'Failed to remove food item');
    } finally {
      setDeletingFood(false);
    }
  };

  const visibleFoods = foods.filter((food) => {
    if (statusFilter === 'PUBLISHED') return food.isPublished !== false;
    if (statusFilter === 'DRAFT') return food.isPublished === false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-zinc-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 border border-zinc-700 animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Utensils className="w-4 h-4 text-red-500" />
            <span className="text-[10px] font-mono font-bold tracking-widest text-red-500 uppercase">
              Catalogue Management
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">
              Nutrition Foods Catalog
            </h1>
            {visibleFoods.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-zinc-900 text-zinc-300 border border-zinc-700">
                {visibleFoods.length} Food {visibleFoods.length === 1 ? 'Item' : 'Items'}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manage foods, portion servings, calories, and macronutrient targets for athlete nutrition plans.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchFoods()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Food Item</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Pills */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search food by name or cuisine..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-9 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by publish status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published Only</option>
              <option value="DRAFT">Drafts Only</option>
            </select>

            {(search || selectedCategory || statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FOOD_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.label}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.value
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Foods Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {loading && foods.length === 0 ? (
          <div className="col-span-full py-16 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
            Loading nutrition catalogue...
          </div>
        ) : fetchError ? (
          <div className="col-span-full p-8 text-center rounded-2xl bg-red-950/20 border border-red-500/30 text-red-300 text-xs space-y-3">
            <p className="font-semibold">{fetchError}</p>
            <button
              type="button"
              onClick={fetchFoods}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : visibleFoods.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-obsidian-panel border border-zinc-800 text-zinc-400 text-xs space-y-3">
            <Utensils className="w-8 h-8 text-zinc-600 mx-auto" />
            <div>
              {search.trim()
                ? `No foods found matching "${search.trim()}".`
                : 'No foods found for the selected filters.'}
            </div>
            {(search || selectedCategory || statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          visibleFoods.map((food) => (
            <div
              key={food._id}
              className="p-4 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300">
                      {food.category || 'PROTEIN'}
                    </span>
                    {food.cuisine && (
                      <span className="text-[10px] font-mono text-zinc-500 uppercase">
                        {food.cuisine}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                      food.isPublished !== false
                        ? 'bg-zinc-900 text-white border-zinc-700'
                        : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {food.isPublished !== false ? 'PUBLISHED' : 'DRAFT'}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-white line-clamp-1">{food.name}</h3>

                <div className="text-xs text-zinc-400 mt-1 font-mono">
                  Portion: <span className="text-zinc-200">{food.portion || '1 serving'}</span>
                </div>

                {/* Macro breakdown pills */}
                <div className="grid grid-cols-4 gap-1.5 mt-3 pt-3 border-t border-zinc-800/60 text-center font-mono text-[11px]">
                  <div className="bg-zinc-900/80 rounded-lg p-1.5 border border-zinc-800">
                    <div className="text-[9px] text-zinc-400 uppercase flex items-center justify-center gap-0.5">
                      <Flame className="w-2.5 h-2.5 text-red-400" /> CAL
                    </div>
                    <div className="font-bold text-white mt-0.5">{food.calories || 0}</div>
                  </div>
                  <div className="bg-zinc-900/80 rounded-lg p-1.5 border border-zinc-800">
                    <div className="text-[9px] text-red-400 uppercase font-semibold">PRO</div>
                    <div className="font-bold text-white mt-0.5">{food.protein || 0}g</div>
                  </div>
                  <div className="bg-zinc-900/80 rounded-lg p-1.5 border border-zinc-800">
                    <div className="text-[9px] text-zinc-400 uppercase font-semibold">CARB</div>
                    <div className="font-bold text-zinc-200 mt-0.5">{food.carbs || 0}g</div>
                  </div>
                  <div className="bg-zinc-900/80 rounded-lg p-1.5 border border-zinc-800">
                    <div className="text-[9px] text-zinc-400 uppercase font-semibold">FAT</div>
                    <div className="font-bold text-zinc-200 mt-0.5">{food.fat || 0}g</div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-3 pt-3 border-t border-zinc-800/60 flex items-center justify-between text-xs">
                <span className="text-[10px] text-zinc-500 font-mono">
                  {food.slug || food._id?.slice(-6)}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(food)}
                    title="Edit Food"
                    aria-label={`Edit ${food.name}`}
                    className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={food.isPublished === false}
                    onClick={() => handleDeleteFood(food)}
                    title={food.isPublished === false ? 'Already Draft' : 'Unpublish'}
                    aria-label={`Unpublish ${food.name}`}
                    className="p-1.5 rounded-md hover:bg-red-950/50 text-zinc-400 hover:text-red-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="py-3 px-4 bg-obsidian-panel rounded-xl border border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
        <div>
          Showing {visibleFoods.length}
          {statusFilter !== 'ALL' ? ` of ${foods.length}` : ''} catalogued food{' '}
          {visibleFoods.length === 1 ? 'item' : 'items'}
        </div>
      </div>

      {/* Add / Edit Food Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingItem ? 'Edit Food Item' : 'Add Food Item'}
        >
          <form onSubmit={handleSaveFood} className="space-y-4 text-xs">
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Aromatic Jasmine White Rice, Cooked"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-300 font-semibold mb-1">
                  Serving / Portion Size *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 150g or 1 cup (240ml)"
                  value={form.portion}
                  onChange={(e) => setForm({ ...form, portion: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-zinc-300 font-semibold mb-1">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono"
                >
                  <option value="PROTEIN">PROTEIN</option>
                  <option value="CARBS">CARBS</option>
                  <option value="FATS">FATS</option>
                  <option value="DAIRY">DAIRY</option>
                  <option value="FRUIT">FRUIT</option>
                  <option value="VEGETABLE">VEGETABLE</option>
                  <option value="MEALS">MEALS</option>
                  <option value="DRINKS">DRINKS</option>
                </select>
              </div>
            </div>

            {/* Nutrition Macros */}
            <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800 space-y-3">
              <span className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">
                Macro Breakdown per Serving
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-zinc-400 text-[11px] font-mono mb-1">
                    Calories (kcal) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    placeholder="187"
                    value={form.calories}
                    onChange={(e) => setForm({ ...form, calories: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-red-400 text-[11px] font-mono mb-1">
                    Protein (g) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    placeholder="3.5"
                    value={form.protein}
                    onChange={(e) => setForm({ ...form, protein: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 text-[11px] font-mono mb-1">
                    Carbs (g) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    placeholder="42"
                    value={form.carbs}
                    onChange={(e) => setForm({ ...form, carbs: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 text-[11px] font-mono mb-1">
                    Fat (g) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    placeholder="0.5"
                    value={form.fat}
                    onChange={(e) => setForm({ ...form, fat: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-zinc-300 font-semibold mb-1">
                  Cuisine
                </label>
                <input
                  type="text"
                  placeholder="e.g. Asian, Indian, General"
                  value={form.cuisine}
                  onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-medium"
                />
              </div>

              <div className="pt-4">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                    className="w-4 h-4 accent-red-600 rounded bg-zinc-900 border-zinc-700"
                  />
                  <span className="text-zinc-300 font-medium">Publish to Athlete Codex</span>
                </label>
              </div>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
                {modalError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-md shadow-red-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingItem ? 'Save Changes' : 'Save Food Item'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteFood)}
        onClose={() => {
          setConfirmFoodError('');
          setConfirmDeleteFood(null);
        }}
        onConfirm={confirmRemoveFood}
        isLoading={deletingFood}
        error={confirmFoodError}
        title="Remove Food Item"
        description={`Unpublish and remove "${confirmDeleteFood?.name || ''}" from the active catalog?`}
        confirmLabel="Remove Food"
      />
    </div>
  );
};
