import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  EMPTY_EXERCISE_METADATA,
  EXERCISE_SEARCH_PLACEHOLDER,
  normalizeExerciseMetadataResponse,
  createExerciseFormState,
  validateAndBuildExercisePayload,
  resolveRequestReviewValues,
  validateAndBuildApprovePayload,
  buildExerciseCatalogParams,
  getExerciseCardMetadataBadges,
  getMetadataOptionLabel,
  parseExerciseImportRows,
  buildSampleExerciseCsv,
} from '../src/utils/exerciseMetadata.js';
import { ExercisesPage } from '../src/pages/ExercisesPage.jsx';
import { ExerciseRequestCard } from '../src/components/exercises/ExerciseRequestCard.jsx';
import { ExerciseFormModal } from '../src/components/exercises/ExerciseFormModal.jsx';
import { ExerciseCatalogCard } from '../src/components/exercises/ExerciseCatalogCard.jsx';
import { ExerciseBulkImportModal } from '../src/components/exercises/ExerciseBulkImportModal.jsx';

const SAMPLE_METADATA_RESPONSE = {
  statusCode: 200,
  success: true,
  message: 'Exercise metadata retrieved successfully',
  data: {
    movementPatterns: [
      { value: 'SQUAT', label: 'Squat', shortLabel: 'Squat' },
      { value: 'HINGE', label: 'Hinge (Deadlift, RDL)', shortLabel: 'Hinge' },
      { value: 'PUSH_HORIZONTAL', label: 'Horizontal Push (Bench, Press)', shortLabel: 'Horizontal Push' },
      { value: 'ISOLATION', label: 'Isolation (Curls, Extensions)', shortLabel: 'Isolation' },
    ],
    equipmentTypes: [
      { value: 'BODYWEIGHT', label: 'Bodyweight', shortLabel: 'Bodyweight' },
      { value: 'DUMBBELLS', label: 'Dumbbells', shortLabel: 'Dumbbells' },
      { value: 'BARBELL', label: 'Barbell', shortLabel: 'Barbell' },
      { value: 'CABLES', label: 'Cables', shortLabel: 'Cables' },
      { value: 'MACHINES', label: 'Machines', shortLabel: 'Machines' },
      { value: 'RESISTANCE_BANDS', label: 'Resistance Bands', shortLabel: 'Bands' },
    ],
    skillLevels: [
      { value: 'BEGINNER', label: 'Beginner' },
      { value: 'INTERMEDIATE', label: 'Intermediate' },
      { value: 'ADVANCED', label: 'Advanced' },
    ],
    lateralityTypes: [
      { value: 'BILATERAL', label: 'Bilateral (Both Sides)', shortLabel: 'Bilateral' },
      { value: 'UNILATERAL', label: 'Unilateral (Single Side)', shortLabel: 'Unilateral' },
    ],
    exerciseTypes: [
      { value: 'STRENGTH', label: 'Strength' },
      { value: 'BODYWEIGHT', label: 'Bodyweight' },
      { value: 'CARDIO', label: 'Cardio' },
      { value: 'MOBILITY', label: 'Mobility' },
      { value: 'ISOMETRIC', label: 'Isometric' },
    ],
    mechanicsTypes: [
      { value: 'COMPOUND', label: 'Compound' },
      { value: 'ISOLATION', label: 'Isolation' },
    ],
    forceTypes: [
      { value: 'PUSH', label: 'Push' },
      { value: 'PULL', label: 'Pull' },
      { value: 'STATIC', label: 'Static' },
      { value: 'OTHER', label: 'Other' },
    ],
    muscleRegions: [
      { value: 'CHEST', label: 'Chest', group: 'PRIMARY', patterns: ['PUSH_HORIZONTAL'] },
    ],
    defaults: {
      exerciseCode: '',
      canonicalName: '',
      movementPattern: 'PUSH_HORIZONTAL',
      primaryMuscle: 'Chest',
      equipmentRequired: 'BARBELL',
      skillLevel: 'BEGINNER',
      laterality: 'BILATERAL',
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'OTHER',
      isPublished: true,
      requestReview: {
        movementPattern: 'ISOLATION',
        equipmentRequired: 'MACHINES',
        skillLevel: 'BEGINNER',
        laterality: 'BILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'ISOLATION',
        force: 'OTHER',
      },
    },
  },
};

const METADATA = normalizeExerciseMetadataResponse(SAMPLE_METADATA_RESPONSE);

describe('ExercisesPage Metadata & Validation Helpers', () => {
  test('normalizeExerciseMetadataResponse parses backend metadata envelope without hardcoded fallback lists', () => {
    assert.deepEqual(EMPTY_EXERCISE_METADATA.exerciseTypes, []);
    assert.deepEqual(EMPTY_EXERCISE_METADATA.equipmentTypes, []);

    assert.equal(METADATA.equipmentTypes.length, 6);
    assert.equal(METADATA.equipmentTypes[5].shortLabel, 'Bands');
    assert.equal(METADATA.defaults.equipmentRequired, 'BARBELL');
    assert.equal(METADATA.defaults.requestReview.equipmentRequired, 'MACHINES');
    assert.equal(
      getMetadataOptionLabel('RESISTANCE_BANDS', METADATA.equipmentTypes, { preferShort: true }),
      'Bands'
    );
  });

  test('createExerciseFormState provides backend metadata defaults and hydrates full edit state', () => {
    const emptyState = createExerciseFormState(null, METADATA);
    assert.equal(emptyState.exerciseCode, '');
    assert.equal(emptyState.aliases, '');
    assert.equal(emptyState.secondaryMuscles, '');
    assert.equal(emptyState.coachingCues, '');
    assert.equal(emptyState.contraindications, '');
    assert.equal(emptyState.exerciseType, 'STRENGTH');
    assert.equal(emptyState.mechanics, 'COMPOUND');
    assert.equal(emptyState.force, 'OTHER');
    assert.equal(emptyState.laterality, 'BILATERAL');
    assert.equal(emptyState.equipmentRequired, 'BARBELL');

    const editState = createExerciseFormState(
      {
        exerciseCode: 'CH-001',
        canonicalName: 'Barbell Bench Press',
        aliases: ['Flat Bench', 'Chest Press'],
        secondaryMuscles: ['Triceps', 'Anterior Deltoid'],
        equipmentRequired: 'BARBELL',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        skillLevel: 'INTERMEDIATE',
        laterality: 'BILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        instructions: ['Lower bar to mid-chest', 'Press to lockout'],
        coachingCues: ['Pin shoulder blades back', 'Drive feet into floor'],
        contraindications: ['Acute shoulder impingement'],
        isPublished: true,
      },
      METADATA
    );

    assert.equal(editState.exerciseCode, 'CH-001');
    assert.equal(editState.canonicalName, 'Barbell Bench Press');
    assert.equal(editState.aliases, 'Flat Bench, Chest Press');
    assert.equal(editState.secondaryMuscles, 'Triceps, Anterior Deltoid');
    assert.equal(editState.force, 'PUSH');
    assert.equal(editState.instructions, 'Lower bar to mid-chest\nPress to lockout');
    assert.equal(editState.coachingCues, 'Pin shoulder blades back\nDrive feet into floor');
    assert.equal(editState.contraindications, 'Acute shoulder impingement');
  });

  test('validateAndBuildExercisePayload validates full metadata, parses arrays, normalizes code, and omits blank code', () => {
    const shortName = validateAndBuildExercisePayload(
      { canonicalName: 'A', primaryMuscle: 'Chest' },
      METADATA
    );
    assert.equal(shortName.payload, null);
    assert.match(shortName.error, /between 2 and 100 characters/i);

    const shortCode = validateAndBuildExercisePayload(
      { canonicalName: 'Incline Press', primaryMuscle: 'Chest', exerciseCode: 'A' },
      METADATA
    );
    assert.equal(shortCode.payload, null);
    assert.match(shortCode.error, /between 2 and 20 characters/i);

    const missingMeta = validateAndBuildExercisePayload(
      { canonicalName: 'Incline Press', primaryMuscle: 'Chest' },
      EMPTY_EXERCISE_METADATA
    );
    assert.equal(missingMeta.payload, null);
    assert.match(missingMeta.error, /metadata is still loading/i);

    const blankCodeResult = validateAndBuildExercisePayload(
      {
        canonicalName: '  Push Up  ',
        primaryMuscle: 'Chest',
        secondaryMuscles: 'Triceps, Anterior Deltoid',
        aliases: 'Press-Up, Standard Push Up',
        equipmentRequired: 'BODYWEIGHT',
        movementPattern: 'PUSH_HORIZONTAL',
        skillLevel: 'BEGINNER',
        laterality: 'BILATERAL',
        exerciseType: 'BODYWEIGHT',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        exerciseCode: '   ',
        instructions: 'Keep core tight\nLower chest to floor',
        coachingCues: 'Tuck elbows 45 degrees\nSqueeze glutes',
        contraindications: 'Wrist hyperextension pain',
        isPublished: true,
      },
      METADATA
    );
    assert.equal(blankCodeResult.error, null);
    assert.equal('exerciseCode' in blankCodeResult.payload, false);
    assert.equal(blankCodeResult.payload.exerciseType, 'BODYWEIGHT');
    assert.deepEqual(blankCodeResult.payload.aliases, ['Press-Up', 'Standard Push Up']);
    assert.deepEqual(blankCodeResult.payload.secondaryMuscles, ['Triceps', 'Anterior Deltoid']);
    assert.deepEqual(blankCodeResult.payload.instructions, ['Keep core tight', 'Lower chest to floor']);
    assert.deepEqual(blankCodeResult.payload.coachingCues, ['Tuck elbows 45 degrees', 'Squeeze glutes']);
    assert.deepEqual(blankCodeResult.payload.contraindications, ['Wrist hyperextension pain']);

    const withCodeResult = validateAndBuildExercisePayload(
      {
        canonicalName: 'Cable Fly',
        primaryMuscle: 'Chest',
        equipmentRequired: 'CABLES',
        movementPattern: 'ISOLATION',
        skillLevel: 'BEGINNER',
        laterality: 'BILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'ISOLATION',
        force: 'PUSH',
        exerciseCode: ' ch-042 ',
        isPublished: true,
      },
      METADATA
    );
    assert.equal(withCodeResult.error, null);
    assert.equal(withCodeResult.payload.exerciseCode, 'CH-042');
    assert.equal(withCodeResult.payload.mechanics, 'ISOLATION');
    assert.deepEqual(withCodeResult.payload.aliases, []);
    assert.deepEqual(withCodeResult.payload.secondaryMuscles, []);
    assert.deepEqual(withCodeResult.payload.coachingCues, []);
    assert.deepEqual(withCodeResult.payload.contraindications, []);
  });

  test('resolveRequestReviewValues and validateAndBuildApprovePayload handle all 16 approval fields and edge validations', () => {
    const reqItem = {
      _id: 'req-1',
      name: 'Pendulum Squat',
      targetMuscle: 'Quadriceps',
      howItIsDone: 'Stand on platform and squat smoothly.',
      aiAnalysis: {
        canonicalName: 'Pendulum Squat Machine',
        aliases: ['Pendulum Hack Squat'],
        primaryMuscle: 'Quadriceps',
        secondaryMuscles: ['Glutes', 'Adductors'],
        equipmentRequired: 'MACHINES',
        movementPattern: 'SQUAT',
        skillLevel: 'INTERMEDIATE',
        laterality: 'BILATERAL',
        exerciseType: 'PLYOMETRIC',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        instructions: ['Brace under shoulder pads', 'Lower into deep knee flexion'],
        coachingCues: ['Keep heels planted', 'Drive knees forward'],
        contraindications: ['Patellar tendinopathy flare-up'],
      },
    };

    const resolvedDefaults = resolveRequestReviewValues(reqItem, {}, METADATA);
    assert.equal(resolvedDefaults.exerciseType, 'STRENGTH');
    assert.equal(resolvedDefaults.mechanics, 'COMPOUND');
    assert.equal(resolvedDefaults.force, 'PUSH');
    assert.equal(resolvedDefaults.aliases, 'Pendulum Hack Squat');
    assert.equal(resolvedDefaults.secondaryMuscles, 'Glutes, Adductors');
    assert.equal(resolvedDefaults.instructions, 'Brace under shoulder pads\nLower into deep knee flexion');
    assert.equal(resolvedDefaults.coachingCues, 'Keep heels planted\nDrive knees forward');
    assert.equal(resolvedDefaults.contraindications, 'Patellar tendinopathy flare-up');

    const fallbackInstr = resolveRequestReviewValues(
      { name: 'Custom Row', targetMuscle: 'Back', howItIsDone: 'Pull handles back', aiAnalysis: {} },
      {},
      METADATA
    );
    assert.equal(fallbackInstr.instructions, 'Pull handles back');

    const invalidCode = validateAndBuildApprovePayload(reqItem, { exerciseCode: 'Q' }, METADATA);
    assert.equal(invalidCode.payload, null);
    assert.match(invalidCode.error, /between 2 and 20 characters/i);

    const tooManyAliases = validateAndBuildApprovePayload(
      reqItem,
      { aliases: Array.from({ length: 11 }, (_, i) => `Alias ${i}`).join(', ') },
      METADATA
    );
    assert.equal(tooManyAliases.payload, null);
    assert.match(tooManyAliases.error, /cannot exceed 10 entries/i);

    const tooLongCue = validateAndBuildApprovePayload(
      reqItem,
      { coachingCues: 'x'.repeat(301) },
      METADATA
    );
    assert.equal(tooLongCue.payload, null);
    assert.match(tooLongCue.error, /300 characters or fewer/i);

    const tooLongNotes = validateAndBuildApprovePayload(
      reqItem,
      { adminNotes: 'n'.repeat(501) },
      METADATA
    );
    assert.equal(tooLongNotes.payload, null);
    assert.match(tooLongNotes.error, /500 characters/i);

    const validApproval = validateAndBuildApprovePayload(
      reqItem,
      {
        exerciseCode: ' qd-099 ',
        canonicalName: 'Single-Leg Pendulum Squat',
        primaryMuscle: 'Quads',
        secondaryMuscles: 'Gluteus Maximus, Calves',
        aliases: '1-Leg Pendulum, Iso Pendulum Squat',
        movementPattern: 'HINGE',
        equipmentRequired: 'CABLES',
        skillLevel: 'ADVANCED',
        exerciseType: 'ISOMETRIC',
        mechanics: 'ISOLATION',
        force: 'STATIC',
        laterality: 'UNILATERAL',
        instructions: 'Set safety stop, one foot centered\nDescend slowly to parallel',
        coachingCues: 'Stay upright\nControl bottom pause',
        contraindications: 'Acute meniscus tear',
        adminNotes: 'Verified machine setup',
      },
      METADATA
    );
    assert.equal(validApproval.error, null);
    assert.deepEqual(validApproval.payload, {
      canonicalName: 'Single-Leg Pendulum Squat',
      primaryMuscle: 'Quads',
      secondaryMuscles: ['Gluteus Maximus', 'Calves'],
      aliases: ['1-Leg Pendulum', 'Iso Pendulum Squat'],
      equipmentRequired: 'CABLES',
      movementPattern: 'HINGE',
      laterality: 'UNILATERAL',
      skillLevel: 'ADVANCED',
      exerciseType: 'ISOMETRIC',
      mechanics: 'ISOLATION',
      force: 'STATIC',
      instructions: ['Set safety stop, one foot centered', 'Descend slowly to parallel'],
      coachingCues: ['Stay upright', 'Control bottom pause'],
      contraindications: ['Acute meniscus tear'],
      exerciseCode: 'QD-099',
      adminNotes: 'Verified machine setup',
    });

    const clearedArraysApproval = validateAndBuildApprovePayload(
      reqItem,
      {
        aliases: '',
        secondaryMuscles: '',
        coachingCues: '',
        contraindications: '',
      },
      METADATA
    );
    assert.equal(clearedArraysApproval.error, null);
    assert.deepEqual(clearedArraysApproval.payload.aliases, []);
    assert.deepEqual(clearedArraysApproval.payload.secondaryMuscles, []);
    assert.deepEqual(clearedArraysApproval.payload.coachingCues, []);
    assert.deepEqual(clearedArraysApproval.payload.contraindications, []);
  });

  test('buildExerciseCatalogParams and getExerciseCardMetadataBadges normalize catalog filters and badges', () => {
    const params = buildExerciseCatalogParams({
      page: 2,
      limit: 18,
      search: ' CH-001 ',
      equipmentRequired: 'BARBELL',
      skillLevel: 'BEGINNER',
      movementPattern: '',
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'PUSH',
    });

    assert.deepEqual(params, {
      page: 2,
      limit: 18,
      search: 'CH-001',
      equipmentRequired: 'BARBELL',
      skillLevel: 'BEGINNER',
      movementPattern: undefined,
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'PUSH',
    });

    assert.deepEqual(
      getExerciseCardMetadataBadges({
        exerciseCode: ' ch-001 ',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        laterality: 'UNILATERAL',
      }),
      {
        exerciseCode: 'CH-001',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        laterality: 'UNILATERAL',
      }
    );
  });

  test('parseExerciseImportRows and buildSampleExerciseCsv generate and parse full metadata rows', () => {
    const csv = buildSampleExerciseCsv(METADATA);
    const rows = parseExerciseImportRows(csv, METADATA);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].canonicalName, 'Incline Dumbbell Press');
    assert.equal(rows[0].exerciseCode, 'CH-001');
    assert.equal(rows[0].exerciseType, 'STRENGTH');
    assert.deepEqual(rows[0].aliases, ['Incline DB Press', '30-Degree DB Press']);
    assert.deepEqual(rows[0].secondaryMuscles, ['Triceps', 'Anterior Deltoid']);
    assert.deepEqual(rows[0].instructions, ['Set bench to 30 degrees', 'Press smoothly.']);
    assert.deepEqual(rows[0].coachingCues, ['Keep shoulder blades retracted', 'Control the eccentric']);
    assert.deepEqual(rows[0].contraindications, ['Avoid flaring elbows on shoulder impingement']);
    assert.equal(rows[1].exerciseCode, undefined);
  });
});

describe('ExercisesPage & Exercise Components Render', () => {
  test('renders metadata-driven filters and equipment pills when backend metadata is supplied', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExercisesPage, { initialMetadata: SAMPLE_METADATA_RESPONSE })
    );

    assert.ok(html.includes(EXERCISE_SEARCH_PLACEHOLDER));
    assert.ok(html.includes('aria-label="Filter by exercise type"'));
    assert.ok(html.includes('aria-label="Filter by mechanics"'));
    assert.ok(html.includes('aria-label="Filter by force"'));
    assert.ok(html.includes('value="STRENGTH"'));
    assert.ok(html.includes('value="ISOMETRIC"'));
    assert.ok(html.includes('value="COMPOUND"'));
    assert.ok(html.includes('value="PUSH"'));
    assert.ok(html.includes('>Bands</button>'));
  });

  test('renders cleanly without hardcoded taxonomy options before metadata arrives', () => {
    const html = renderToStaticMarkup(React.createElement(ExercisesPage));

    assert.ok(html.includes(EXERCISE_SEARCH_PLACEHOLDER));
    assert.ok(html.includes('All Equipment'));
    assert.equal(html.includes('value="STRENGTH"'), false);
    assert.equal(html.includes('value="COMPOUND"'), false);
  });

  test('ExerciseRequestCard displays user submission, machine photo zoom, full AI analysis, and all 16 editable fields', () => {
    const reqItem = {
      _id: 'req-42',
      name: 'Plate-Loaded Chest Press',
      targetMuscle: 'Pectorals',
      howItIsDone: 'Sit upright and press handles forward.',
      machineImageUrl: 'https://cdn.example.com/chest-press.jpg',
      status: 'PENDING',
      userId: { email: 'athlete@example.com' },
      aiAnalysis: {
        isRealExercise: false,
        authenticityReason: 'Needs verification against gym floor machine.',
        machineIdentified: 'Iso-Lateral Chest Press Machine',
        analysisSummary: 'Horizontal pressing machine targeting pectorals with triceps assistance.',
        confidence: 'HIGH',
        canonicalName: 'Iso-Lateral Chest Press',
        aliases: ['Hammer Chest Press'],
        primaryMuscle: 'Chest',
        secondaryMuscles: ['Triceps', 'Front Delts'],
        equipmentRequired: 'MACHINES',
        movementPattern: 'PUSH_HORIZONTAL',
        skillLevel: 'BEGINNER',
        laterality: 'UNILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        instructions: ['Adjust seat height', 'Press handles forward'],
        coachingCues: ['Keep chest tall'],
        contraindications: ['Shoulder joint pain'],
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(ExerciseRequestCard, {
        reqItem,
        edits: { adminNotes: 'Looks accurate' },
        error: '',
        metadata: METADATA,
        isProcessing: false,
        onFieldChange: () => {},
        onApprove: () => {},
        onReject: () => {},
      })
    );

    assert.ok(html.includes('Plate-Loaded Chest Press'));
    assert.ok(html.includes('Pectorals'));
    assert.ok(html.includes('Sit upright and press handles forward.'));
    assert.ok(html.includes('https://cdn.example.com/chest-press.jpg'));
    assert.ok(html.includes('Zoom machine photo'));
    assert.ok(html.includes('FLAGGED: FAKE / INVALID'));
    assert.ok(html.includes('Needs verification against gym floor machine.'));
    assert.ok(html.includes('Iso-Lateral Chest Press Machine'));
    assert.ok(html.includes('AI Confidence: HIGH'));
    assert.ok(html.includes('Secondary Muscles (comma-separated)'));
    assert.ok(html.includes('Aliases (comma-separated)'));
    assert.ok(html.includes('Instructions (one step per line)'));
    assert.ok(html.includes('Coaching Cues (one cue per line)'));
    assert.ok(html.includes('Contraindications (one warning per line)'));
    assert.ok(html.includes('Admin Notes (Approval / Rejection Reason)'));
    assert.ok(html.includes('Looks accurate'));

    const noPhotoHtml = renderToStaticMarkup(
      React.createElement(ExerciseRequestCard, {
        reqItem: { ...reqItem, machineImageUrl: '' },
        edits: {},
        error: '',
        metadata: METADATA,
        isProcessing: false,
        onFieldChange: () => {},
        onApprove: () => {},
        onReject: () => {},
      })
    );
    assert.ok(noPhotoHtml.includes('No machine photo'));
  });

  test('ExerciseFormModal, ExerciseCatalogCard, and ExerciseBulkImportModal render full metadata fields', () => {
    const formState = createExerciseFormState(
      {
        exerciseCode: 'BK-010',
        canonicalName: 'Single-Arm Cable Row',
        aliases: ['1-Arm Row'],
        primaryMuscle: 'Lats',
        secondaryMuscles: ['Rhomboids', 'Biceps'],
        equipmentRequired: 'CABLES',
        movementPattern: 'PUSH_HORIZONTAL',
        skillLevel: 'INTERMEDIATE',
        laterality: 'UNILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PULL',
        instructions: ['Pull handle to hip'],
        coachingCues: ['Keep torso steady'],
        contraindications: ['Acute lumbar strain'],
        isPublished: true,
      },
      METADATA
    );

    const modalHtml = renderToStaticMarkup(
      React.createElement(ExerciseFormModal, {
        isOpen: true,
        onClose: () => {},
        isEditing: true,
        title: 'Edit: Single-Arm Cable Row',
        form: formState,
        setForm: () => {},
        metadata: METADATA,
        metadataLoading: false,
        submitting: false,
        error: '',
        onSubmit: () => {},
      })
    );
    assert.ok(modalHtml.includes('Secondary Muscles (comma-separated)'));
    assert.ok(modalHtml.includes('Aliases (comma-separated)'));
    assert.ok(modalHtml.includes('Coaching Cues (one per line)'));
    assert.ok(modalHtml.includes('Contraindications (one per line)'));
    assert.ok(modalHtml.includes('BK-010'));

    const cardHtml = renderToStaticMarkup(
      React.createElement(ExerciseCatalogCard, {
        exercise: {
          _id: 'ex-1',
          exerciseCode: 'BK-010',
          canonicalName: 'Single-Arm Cable Row',
          aliases: ['1-Arm Row'],
          primaryMuscle: 'Lats',
          secondaryMuscles: ['Rhomboids', 'Biceps'],
          equipmentRequired: 'CABLES',
          movementPattern: 'PUSH_HORIZONTAL',
          skillLevel: 'INTERMEDIATE',
          laterality: 'UNILATERAL',
          exerciseType: 'STRENGTH',
          mechanics: 'COMPOUND',
          force: 'PULL',
          instructions: ['Pull handle to hip'],
          coachingCues: ['Keep torso steady'],
          contraindications: ['Acute lumbar strain'],
          isPublished: true,
        },
        metadata: METADATA,
        onEdit: () => {},
        onDelete: () => {},
      })
    );
    assert.ok(cardHtml.includes('BK-010'));
    assert.ok(cardHtml.includes('AKA: 1-Arm Row'));
    assert.ok(cardHtml.includes('Unilateral'));
    assert.ok(cardHtml.includes('1 cues'));
    assert.ok(cardHtml.includes('1 cautions'));
    assert.ok(cardHtml.includes('+Rhomboids, Biceps'));

    const importHtml = renderToStaticMarkup(
      React.createElement(ExerciseBulkImportModal, {
        isOpen: true,
        onClose: () => {},
        pastedData: '',
        onPastedChange: () => {},
        onFileUpload: () => {},
        onDownloadTemplate: () => {},
        parsedRows: parseExerciseImportRows(buildSampleExerciseCsv(METADATA), METADATA),
        importReport: null,
        submitting: false,
        error: '',
        onCommit: () => {},
      })
    );
    assert.ok(importHtml.includes('Taxonomy'));
    assert.ok(importHtml.includes('CH-001'));
    assert.ok(importHtml.includes('(+2)'));
  });
});
