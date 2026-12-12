const { ExerciseRequestModel } = require('../models/exerciseRequest.model');
const { ExerciseModel, inferExerciseLaterality } = require('../models/exercise.model');
const { AuditLogModel } = require('../models/auditLog.model');
const { invalidateExerciseCache } = require('./exercise.service');
const geminiService = require('./gemini.service');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');

async function submitExerciseRequest(userId, data) {
  const aiAnalysis = await geminiService.analyzeExerciseRequest({
    name: data.name,
    howItIsDone: data.howItIsDone,
    targetMuscle: data.targetMuscle,
    machineImageUrl: data.machineImageUrl,
  });

  const requestDoc = await ExerciseRequestModel.create({
    userId,
    name: data.name.trim(),
    howItIsDone: data.howItIsDone.trim(),
    targetMuscle: data.targetMuscle.trim(),
    machineImageUrl: data.machineImageUrl.trim(),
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
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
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

  const existing = await ExerciseModel.findOne({
    canonicalName: { $regex: new RegExp(`^${canonicalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  });
  if (existing) {
    throw ApiError.conflict(`An exercise named "${existing.canonicalName}" already exists in the catalogue.`);
  }

  const laterality =
    overrides.laterality ||
    (ai.laterality === 'UNILATERAL' ? 'UNILATERAL' : inferExerciseLaterality({ canonicalName }));

  const movementPattern = overrides.movementPattern || ai.movementPattern || 'ISOLATION';
  const mechanics =
    overrides.mechanics ||
    ai.mechanics ||
    (movementPattern === 'ISOLATION' ? 'ISOLATION' : 'COMPOUND');
  const force =
    overrides.force ||
    ai.force ||
    (/PUSH/.test(movementPattern) ? 'PUSH' : /PULL|HINGE/.test(movementPattern) ? 'PULL' : 'OTHER');
  const exerciseType = overrides.exerciseType || ai.exerciseType || 'STRENGTH';

  const exercise = await ExerciseModel.create({
    ...(overrides.exerciseCode ? { exerciseCode: String(overrides.exerciseCode).trim().toUpperCase() } : {}),
    canonicalName,
    aliases: Array.isArray(overrides.aliases) ? overrides.aliases : (ai.aliases || []),
    movementPattern,
    primaryMuscle,
    secondaryMuscles: Array.isArray(overrides.secondaryMuscles) ? overrides.secondaryMuscles : (ai.secondaryMuscles || []),
    equipmentRequired: overrides.equipmentRequired || ai.equipmentRequired || 'MACHINES',
    skillLevel: overrides.skillLevel || ai.skillLevel || 'BEGINNER',
    laterality,
    exerciseType,
    mechanics,
    force,
    instructions: Array.isArray(overrides.instructions) && overrides.instructions.length
      ? overrides.instructions
      : (ai.instructions?.length ? ai.instructions : [requestDoc.howItIsDone]),
    coachingCues: Array.isArray(overrides.coachingCues) ? overrides.coachingCues : (ai.coachingCues || []),
    contraindications: Array.isArray(overrides.contraindications) ? overrides.contraindications : (ai.contraindications || []),
    imageDemoUrl: requestDoc.machineImageUrl,
    isPublished: true,
    contentMeta: {
      reviewStatus: 'APPROVED',
      reviewedBy: String(adminUserId),
      reviewedAt: new Date(),
      evidenceSource: 'User Exercise Request + AI Vision Analysis',
      lastUpdatedBy: String(adminUserId),
    },
  });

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
