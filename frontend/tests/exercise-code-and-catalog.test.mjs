import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import apiClient, {
  exerciseService,
} from '../src/services/api.js';
import {
  scoreExercise,
  matchesExerciseSearch,
  searchExercises,
} from '../src/utils/exerciseSearch.js';
import {
  buildExercisePickerListParams,
  filterPickerExercises,
} from '../src/features/workouts/utils/exercisePickerFilter.js';
import {
  getExerciseMetadata,
  resolveSubstitutionTarget,
} from '../src/utils/exerciseFormatters.js';
import {
  normalizeExerciseMetadata,
  withAllOption,
  getPrimaryMuscleRegions,
  resolveMetadataLabel,
  getExerciseFormDefaults,
} from '../src/utils/exerciseMetadata.js';
import {
  isAiDeprecatedError,
  resolveAiVerdictError,
} from '../src/features/workouts/utils/sessionFeedback.js';

describe('ExerciseCode Search, Picker Behavior, Catalog Metadata & 410 Handling', () => {
  const sampleExercises = [
    {
      _id: 'ex-1',
      exerciseCode: 'CH-001',
      canonicalName: 'Barbell Bench Press',
      primaryMuscle: 'Pectoralis Major',
      secondaryMuscles: ['Triceps'],
      equipmentRequired: 'BARBELL',
      movementPattern: 'PUSH_HORIZONTAL',
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'PUSH',
      skillLevel: 'BEGINNER',
    },
    {
      _id: 'ex-2',
      exerciseCode: 'CH-0012',
      canonicalName: 'Incline Dumbbell Fly',
      primaryMuscle: 'Pectoralis Major',
      equipmentRequired: 'DUMBBELLS',
      movementPattern: 'ISOLATION',
      exerciseType: 'STRENGTH',
      mechanics: 'ISOLATION',
      force: 'PUSH',
      skillLevel: 'INTERMEDIATE',
    },
    {
      _id: 'ex-3',
      exerciseCode: 'BK-001',
      canonicalName: 'Pull-Up',
      primaryMuscle: 'Latissimus Dorsi',
      equipmentRequired: 'BODYWEIGHT',
      movementPattern: 'PULL_VERTICAL',
      exerciseType: 'BODYWEIGHT',
      mechanics: 'COMPOUND',
      force: 'PULL',
      skillLevel: 'INTERMEDIATE',
    },
  ];

  test('scoreExercise and matchesExerciseSearch support exact, prefix, and substring exerciseCode matching', () => {
    const exactScore = scoreExercise(sampleExercises[0], 'CH-001');
    const prefixScore = scoreExercise(sampleExercises[1], 'ch-001');
    const substringScore = scoreExercise(sampleExercises[2], '001');

    assert.ok(exactScore >= 120);
    assert.ok(prefixScore >= 95 && prefixScore < exactScore);
    assert.ok(substringScore >= 80 && substringScore < prefixScore);

    assert.equal(matchesExerciseSearch(sampleExercises[0], 'ch-001'), true);
    assert.equal(matchesExerciseSearch(sampleExercises[0], 'CH-'), true);
    assert.equal(matchesExerciseSearch(sampleExercises[2], '001'), true);
    assert.equal(matchesExerciseSearch(sampleExercises[0], 'ZZ-999'), false);
    assert.equal(scoreExercise(null, 'CH-001'), 0);

    const rankedByCode = searchExercises([sampleExercises[2], sampleExercises[1], sampleExercises[0]], 'CH-001');
    assert.deepEqual(rankedByCode.map((ex) => ex.exerciseCode), ['CH-001', 'CH-0012']);

    const rankedBySubstring = searchExercises([sampleExercises[2], sampleExercises[1], sampleExercises[0]], '001');
    assert.equal(rankedBySubstring.length, 3);
  });

  test('buildExercisePickerListParams passes debouncedSearch to exerciseService.list and maps equipment chips', () => {
    assert.deepEqual(
      buildExercisePickerListParams({
        debouncedSearch: '  CH-001 ',
        selectedCategory: 'CHEST',
        selectedEquipment: 'DUMBBELL',
      }),
      {
        limit: 200,
        search: 'CH-001',
        primaryMuscle: 'CHEST',
        equipmentRequired: 'DUMBBELLS',
      }
    );

    assert.deepEqual(
      buildExercisePickerListParams({
        debouncedSearch: '',
        selectedDiagramMuscle: 'CHEST',
        selectedEquipment: 'CABLE',
      }),
      {
        limit: 200,
        primaryMuscle: 'CHEST',
        equipmentRequired: 'CABLES',
      }
    );
  });

  test('filterPickerExercises matches exerciseCode inline, ranks exact code first, and avoids AI fallback on direct hit', () => {
    const codeResult = filterPickerExercises({
      exercises: [sampleExercises[1], sampleExercises[0], sampleExercises[2]],
      search: 'CH-001',
      smartMatches: [
        { _id: 'ai-1', canonicalName: 'Machine Chest Press', equipmentRequired: 'MACHINES' },
      ],
    });

    assert.equal(codeResult.usingAiMatches, false);
    assert.equal(codeResult.filteredExercises[0].exerciseCode, 'CH-001');
    assert.ok(codeResult.filteredExercises.some((ex) => ex._id === 'ai-1'));

    const aiOnlyResult = filterPickerExercises({
      exercises: sampleExercises,
      search: 'nonexistent machine',
      selectedEquipment: 'MACHINES',
      smartMatches: [
        { _id: 'ai-1', canonicalName: 'Machine Chest Press', equipmentRequired: 'MACHINES' },
        { _id: 'ai-2', canonicalName: 'Barbell Overhead Press', equipmentRequired: 'BARBELL' },
      ],
    });

    assert.equal(aiOnlyResult.usingAiMatches, true);
    assert.deepEqual(aiOnlyResult.filteredExercises.map((ex) => ex._id), ['ai-1']);
  });

  test('getExerciseMetadata and resolveSubstitutionTarget expose exerciseCode, exerciseType, mechanics, and force for catalog display', () => {
    const meta = getExerciseMetadata(sampleExercises[0]);
    assert.deepEqual(meta, {
      exerciseCode: 'CH-001',
      exerciseType: 'Strength',
      mechanics: 'Compound',
      force: 'Push',
      laterality: '',
      equipment: 'Barbell',
      skillLevel: 'Beginner',
      movementPattern: 'Push Horizontal',
    });

    const emptyMeta = getExerciseMetadata({ canonicalName: 'Custom Move' });
    assert.equal(emptyMeta.exerciseCode, '');
    assert.equal(emptyMeta.exerciseType, '');
    assert.equal(emptyMeta.mechanics, '');
    assert.equal(emptyMeta.force, '');
    assert.equal(emptyMeta.equipment, 'Bodyweight');

    const sub = resolveSubstitutionTarget({
      equivalenceType: 'DIRECT_EQUIVALENT',
      targetExercise: {
        _id: 'ex-2',
        exerciseCode: 'ch-002',
        canonicalName: 'Dumbbell Bench Press',
        equipmentRequired: 'DUMBBELLS',
        primaryMuscle: 'Pectoralis Major',
      },
    });
    assert.equal(sub.exerciseCode, 'CH-002');
    assert.equal(sub.name, 'Dumbbell Bench Press');
  });

  test('resolveAiVerdictError handles HTTP 410 FEATURE_DEPRECATED cleanly for manual and silent requests', () => {
    const err410 = { status: 410, code: 'FEATURE_DEPRECATED', message: 'Endpoint disabled' };
    assert.equal(isAiDeprecatedError(err410), true);
    assert.equal(isAiDeprecatedError({ response: { status: 410 } }), true);
    assert.equal(isAiDeprecatedError({ status: 500, message: 'Server error' }), false);

    assert.deepEqual(resolveAiVerdictError(err410, { silent: false }), {
      aiUnavailable: true,
      aiUnavailableNotice: true,
      aiError: '',
    });

    assert.deepEqual(resolveAiVerdictError(err410, { silent: true }), {
      aiUnavailable: true,
      aiUnavailableNotice: false,
      aiError: '',
    });

    assert.deepEqual(resolveAiVerdictError({ status: 503, message: 'Timeout' }, { silent: false }), {
      aiUnavailable: false,
      aiUnavailableNotice: false,
      aiError: 'Timeout',
    });
  });

  test('exerciseService.getMetadata hits GET /exercises/metadata and metadata helpers normalize options & defaults cleanly', async () => {
    const sampleResponse = {
      statusCode: 200,
      success: true,
      data: {
        movementPatterns: [
          { value: 'PUSH_HORIZONTAL', label: 'Horizontal Push (Bench, Press)', shortLabel: 'Horizontal Push' },
        ],
        equipmentTypes: [
          { value: 'BARBELL', label: 'Barbell', shortLabel: 'Barbell' },
          { value: 'RESISTANCE_BANDS', label: 'Resistance Bands', shortLabel: 'Bands' },
        ],
        skillLevels: [{ value: 'BEGINNER', label: 'Beginner' }],
        lateralityTypes: [{ value: 'BILATERAL', label: 'Bilateral (Both Sides)', shortLabel: 'Bilateral' }],
        exerciseTypes: [{ value: 'STRENGTH', label: 'Strength' }],
        mechanicsTypes: [{ value: 'COMPOUND', label: 'Compound' }],
        forceTypes: [{ value: 'PUSH', label: 'Push' }],
        muscleRegions: [
          { value: 'CHEST', label: 'Chest', group: 'PRIMARY', patterns: ['PUSH_HORIZONTAL'] },
          { value: 'UPPER_BACK', label: 'Upper Back', group: 'SUBREGION', patterns: ['PULL_HORIZONTAL'] },
        ],
        defaults: {
          movementPattern: 'PUSH_HORIZONTAL',
          equipmentRequired: 'BARBELL',
          skillLevel: 'BEGINNER',
          laterality: 'BILATERAL',
          exerciseType: 'STRENGTH',
          mechanics: 'COMPOUND',
          force: 'PUSH',
          isPublished: true,
        },
      },
    };

    const originalAdapter = apiClient.defaults.adapter;
    let capturedUrl = null;
    apiClient.defaults.adapter = async (config) => {
      capturedUrl = config.url;
      return { status: 200, statusText: 'OK', headers: {}, config, data: sampleResponse };
    };

    try {
      const res = await exerciseService.getMetadata();
      assert.equal(capturedUrl, '/exercises/metadata');
      const normalized = normalizeExerciseMetadata(res);

      assert.equal(normalized.equipmentTypes.length, 2);
      assert.deepEqual(
        withAllOption(normalized.equipmentTypes, 'All Gear', { useShortLabel: true }).map((o) => o.label),
        ['All Gear', 'Barbell', 'Bands']
      );
      assert.deepEqual(
        getPrimaryMuscleRegions(normalized).map((r) => r.value),
        ['CHEST']
      );
      assert.equal(resolveMetadataLabel(normalized.equipmentTypes, 'RESISTANCE_BANDS'), 'Resistance Bands');
      assert.equal(resolveMetadataLabel([], 'PULL_UP_BAR'), 'Pull Up Bar');

      const defaults = getExerciseFormDefaults(normalized);
      assert.equal(defaults.movementPattern, 'PUSH_HORIZONTAL');
      assert.equal(defaults.equipmentRequired, 'BARBELL');
      assert.equal(defaults.exerciseType, 'STRENGTH');
      assert.equal(defaults.isPublished, true);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
