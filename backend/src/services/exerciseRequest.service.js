const { ExerciseRequestModel, ExerciseRequestStatuses } = require('../models/exerciseRequest.model');
const {
  ExerciseModel,
  inferExerciseLaterality,
  inferMechanics,
  inferForce,
  inferExerciseType,
} = require('../models/exercise.model');
const { escapeRegex } = require('./exercise/exerciseSearch.helper');
const { AuditLogModel } = require('../models/auditLog.model');
const { invalidateExerciseCache } = require('./exercise.service');
const cloudinaryService = require('./cloudinary.service');
const geminiService = require('./gemini.service');
const { validateExerciseQuality } = require('../utils/exerciseQualityGate');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');

async function resolveStoredMachineImageUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^data:image\//i.test(trimmed) && cloudinaryService.isConfigured()) {
    try {
      const uploaded = await cloudinaryService.uploadMedia({
        file: trimmed,
        folder: 'repreaper/exercise-requests',
        resourceType: 'image',
      });
      if (uploaded?.optimizedUrl || uploaded?.secureUrl) {
        return uploaded.optimizedUrl || uploaded.secureUrl;
      }
    } catch (err) {
      console.warn('[ExerciseRequest] Cloudinary upload fallback to stored data URI:', err?.message);
    }
  }
  return trimmed;
}

async function submitExerciseRequest(userId, data) {
  const aiAnalysis = await geminiService.analyzeExerciseRequest({
    name: data.name,
    howItIsDone: data.howItIsDone,
    targetMuscle: data.targetMuscle,
    machineImageUrl: data.machineImageUrl,
  });

  const storedMachineImageUrl = await resolveStoredMachineImageUrl(data.machineImageUrl);

  const requestDoc = await ExerciseRequestModel.create({
    userId,
    name: data.name.trim(),
    howItIsDone: data.howItIsDone.trim(),
    targetMuscle: data.targetMuscle.trim(),
    machineImageUrl: storedMachineImageUrl,
    aiAnalysis,
    status: 'PENDING',
  });

  return requestDoc;
}

async function listUserExerciseRequests(userId) {
  return ExerciseRequestModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}

async function listAdminExerciseRequests(query = {}) {
  const { status } = query;
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 50 });
  const filter = {};
  if (status && ExerciseRequestStatuses.includes(status)) {
    filter.status = status;
  }

  const [requests, total] = await Promise.all([
    ExerciseRequestModel.find(filter)
      .populate('userId', 'firstName lastName email')
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ExerciseRequestModel.countDocuments(filter),
  ]);

  return {
    requests,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + requests.length < total,
    },
  };
}

async function approveExerciseRequest(requestId, adminUserId, overrides = {}, ipAddress = '') {
  const requestDoc = await ExerciseRequestModel.findById(requestId);
  if (!requestDoc) throw ApiError.notFound('Exercise request not found');
  if (requestDoc.status !== 'PENDING') {
    throw ApiError.badRequest(`Only pending exercise requests can be approved (current status: ${requestDoc.status})`);
  }

  const ai = requestDoc.aiAnalysis || {};
  const canonicalName = String(overrides.canonicalName || ai.canonicalName || requestDoc.name).trim();
  const primaryMuscle = String(overrides.primaryMuscle || ai.primaryMuscle || requestDoc.targetMuscle).trim();
  const normalizedCode = overrides.exerciseCode
    ? String(overrides.exerciseCode).trim().toUpperCase()
    : '';

  const existing = await ExerciseModel.findOne({
    canonicalName: { $regex: new RegExp(`^${escapeRegex(canonicalName)}$`, 'i') },
  });
  if (existing) {
    throw ApiError.conflict(`An exercise named "${existing.canonicalName}" already exists in the catalogue.`);
  }

  if (normalizedCode) {
    const existingCode = await ExerciseModel.findOne({ exerciseCode: normalizedCode });
    if (existingCode) {
      throw ApiError.conflict(`An exercise with code "${normalizedCode}" already exists in the catalogue.`);
    }
  }

  const sanitizeList = (overrideVal, aiVal, fallback = []) => {
    const src = Array.isArray(overrideVal) ? overrideVal : Array.isArray(aiVal) ? aiVal : fallback;
    return src.map((s) => String(s || '').trim()).filter(Boolean);
  };

  const canonicalLower = canonicalName.toLowerCase();
  const seenAliases = new Set([canonicalLower]);
  const aliases = sanitizeList(overrides.aliases, ai.aliases).filter((a) => {
    const lower = a.toLowerCase();
    if (seenAliases.has(lower)) return false;
    seenAliases.add(lower);
    return true;
  });

  const laterality =
    overrides.laterality ||
    (ai.laterality === 'UNILATERAL' ? 'UNILATERAL' : inferExerciseLaterality({ canonicalName, aliases }));

  const movementPattern = overrides.movementPattern || ai.movementPattern || 'ISOLATION';
  const equipmentRequired = overrides.equipmentRequired || ai.equipmentRequired || 'MACHINES';
  const mechanics =
    overrides.mechanics ||
    ai.mechanics ||
    inferMechanics({ canonicalName, aliases, movementPattern });
  const force =
    overrides.force ||
    ai.force ||
    inferForce({ canonicalName, movementPattern });
  const exerciseType =
    overrides.exerciseType ||
    ai.exerciseType ||
    inferExerciseType({ canonicalName, aliases, equipmentRequired, movementPattern, force });

  const instructionsList = sanitizeList(
    overrides.instructions?.length ? overrides.instructions : undefined,
    ai.instructions,
    [requestDoc.howItIsDone]
  );

  let resolvedImageDemoUrl = null;
  if (overrides.imageDemoUrl !== undefined) {
    resolvedImageDemoUrl = overrides.imageDemoUrl ? String(overrides.imageDemoUrl).trim() : null;
  } else {
    const candidateImage = await resolveStoredMachineImageUrl(requestDoc.machineImageUrl);
    resolvedImageDemoUrl = /^https?:\/\/.+/i.test(candidateImage) ? candidateImage : null;
  }

  const resolvedVideoDemoUrl =
    overrides.videoDemoUrl !== undefined && overrides.videoDemoUrl !== ''
      ? String(overrides.videoDemoUrl).trim()
      : null;

  const exercisePayload = {
    ...(normalizedCode ? { exerciseCode: normalizedCode } : {}),
    canonicalName,
    aliases,
    movementPattern,
    primaryMuscle,
    secondaryMuscles: sanitizeList(overrides.secondaryMuscles, ai.secondaryMuscles),
    equipmentRequired,
    skillLevel: overrides.skillLevel || ai.skillLevel || 'BEGINNER',
    laterality,
    exerciseType,
    mechanics,
    force,
    instructions: instructionsList.length > 0 ? instructionsList : [requestDoc.howItIsDone],
    coachingCues: sanitizeList(overrides.coachingCues, ai.coachingCues),
    contraindications: sanitizeList(overrides.contraindications, ai.contraindications),
    imageDemoUrl: resolvedImageDemoUrl,
    videoDemoUrl: resolvedVideoDemoUrl,
    isPublished: true,
    contentMeta: {
      reviewStatus: 'APPROVED',
      reviewedBy: String(adminUserId),
      reviewedAt: new Date(),
      evidenceSource: 'User Exercise Request + AI Vision Analysis',
      lastUpdatedBy: String(adminUserId),
    },
  };

  const qg = validateExerciseQuality(exercisePayload);
  if (!qg.valid) {
    throw ApiError.badRequest('Exercise quality gate failed: ' + qg.errors.join('; '));
  }

  const exercise = await ExerciseModel.create(exercisePayload);

  const adminNotes = String(overrides.adminNotes || '').trim();
  const updatedRequest = await ExerciseRequestModel.findOneAndUpdate(
    { _id: requestId, status: 'PENDING' },
    {
      $set: {
        status: 'APPROVED',
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
        adminNotes,
        createdExerciseId: exercise._id,
      },
    },
    { new: true }
  );

  if (!updatedRequest) {
    await ExerciseModel.deleteOne({ _id: exercise._id }).catch(() => {});
    throw ApiError.conflict('This exercise request was already reviewed by another admin');
  }

  await invalidateExerciseCache().catch(() => {});

  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'EXERCISE_REQUEST_APPROVED',
    targetType: 'EXERCISE_REQUEST',
    targetId: updatedRequest._id,
    reason: updatedRequest.adminNotes || 'Approved user exercise request',
    afterState: { exerciseId: exercise._id, canonicalName: exercise.canonicalName },
    ipAddress,
  }).catch(() => {});

  return { request: updatedRequest, exercise };
}

async function rejectExerciseRequest(requestId, adminUserId, adminNotes = '', ipAddress = '') {
  const requestDoc = await ExerciseRequestModel.findById(requestId);
  if (!requestDoc) throw ApiError.notFound('Exercise request not found');
  if (requestDoc.status !== 'PENDING') {
    throw ApiError.badRequest('Only pending exercise requests can be rejected');
  }

  requestDoc.status = 'REJECTED';
  requestDoc.reviewedBy = adminUserId;
  requestDoc.reviewedAt = new Date();
  requestDoc.adminNotes = String(adminNotes || '').trim();
  await requestDoc.save();

  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'EXERCISE_REQUEST_REJECTED',
    targetType: 'EXERCISE_REQUEST',
    targetId: requestDoc._id,
    reason: requestDoc.adminNotes || 'Rejected user exercise request',
    ipAddress,
  }).catch(() => {});

  return { request: requestDoc };
}

module.exports = {
  submitExerciseRequest,
  listUserExerciseRequests,
  listAdminExerciseRequests,
  approveExerciseRequest,
  rejectExerciseRequest,
};
