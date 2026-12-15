const mongoose = require('mongoose');
const { CompetitionModel } = require('../models/competition.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { ProfileModel } = require('../models/profile.model');
const { UserModel, UserRoles } = require('../models/user.model');
const { calculateSubmissionScore } = require('./scoring.service');
const ApiError = require('../utils/ApiError');
const { hashPasscode, verifyPasscode } = require('../utils/passcode');
const { parsePagination } = require('../utils/pagination');

const BODYWEIGHT_DEPENDENT_SCORING_MODES = new Set(['RELATIVE_STRENGTH']);

async function assertCompetitionReviewAccess(competition, reviewerId, reviewerRole) {
  let effectiveRole = reviewerRole;
  if (!effectiveRole && reviewerId) {
    const reviewer = await UserModel.findById(reviewerId).select('role').lean();
    effectiveRole = reviewer?.role;
  }

  if (effectiveRole === UserRoles.ADMIN || effectiveRole === UserRoles.SUPER_ADMIN) {
    return;
  }

  if (!reviewerId || !competition.organizerId || String(competition.organizerId) !== String(reviewerId)) {
    throw ApiError.forbidden('Only the competition organizer or an admin can review this competition.');
  }
}

function resolveEffectiveCompetitionStatus(competition, now = new Date()) {
  if (!competition) return null;
  if (competition.status === 'COMPLETED' || competition.status === 'ARCHIVED') {
    return competition.status;
  }
  const startAt = competition.startAt ? new Date(competition.startAt) : null;
  const endAt = competition.endAt ? new Date(competition.endAt) : null;
  if (
    competition.status === 'UPCOMING' &&
    startAt &&
    !Number.isNaN(startAt.getTime()) &&
    now >= startAt &&
    (!endAt || Number.isNaN(endAt.getTime()) || now < endAt)
  ) {
    return 'ACTIVE';
  }
  return competition.status;
}

async function syncCompetitionTimeWindowStatuses(now = new Date()) {
  if (mongoose.connection.readyState !== 1 || typeof CompetitionModel.updateMany !== 'function') {
    return;
  }
  await Promise.all([
    CompetitionModel.updateMany(
      { status: 'UPCOMING', startAt: { $lte: now }, endAt: { $gt: now } },
      { $set: { status: 'ACTIVE' } }
    ).catch(() => {}),
    CompetitionModel.updateMany(
      { status: { $in: ['UPCOMING', 'ACTIVE', 'FINALIZING'] }, endAt: { $lte: now } },
      { $set: { status: 'COMPLETED' } }
    ).catch(() => {}),
  ]);
}

/**
 * Lists public competitions with filtering and pagination.
 */
async function listCompetitions(query = {}, options = {}) {
  await syncCompetitionTimeWindowStatuses();
  const { status, scoringMode, includePrivate } = query;
  const filter = options.allowPrivate && includePrivate === 'true' ? {} : { isPrivate: false };

  if (typeof status === 'string' && status) filter.status = status;
  if (typeof scoringMode === 'string' && scoringMode) filter.scoringMode = scoringMode;

  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const [competitions, total] = await Promise.all([
    CompetitionModel.find(filter)
      .select('-passcode')
      .populate('organizerId', 'firstName lastName')
      .populate('targetExerciseIds', 'canonicalName primaryMuscle equipmentRequired')
      .sort({ startAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    CompetitionModel.countDocuments(filter),
  ]);

  return {
    competitions,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + competitions.length < total,
    },
  };
}

/**
 * Gets competition details including caller registration state.
 */
async function getCompetitionById(competitionId, userId) {
  const competition = await CompetitionModel.findById(competitionId)
    .select('-passcode')
    .populate('organizerId', 'firstName lastName')
    .populate('targetExerciseIds', 'canonicalName primaryMuscle equipmentRequired')
    .lean();

  if (!competition) {
    throw ApiError.notFound('Competition not found');
  }

  const effectiveStatus = resolveEffectiveCompetitionStatus(competition);
  if (effectiveStatus && effectiveStatus !== competition.status) {
    competition.status = effectiveStatus;
    if (mongoose.connection.readyState === 1 && typeof CompetitionModel.updateOne === 'function') {
      await CompetitionModel.updateOne({ _id: competitionId }, { $set: { status: effectiveStatus } }).catch(() => {});
    }
  }

  let userParticipation = null;
  if (userId) {
    userParticipation = await CompetitionParticipantModel.findOne({
      competitionId,
      userId,
    }).lean();
  }

  return {
    ...competition,
    userRegistration: userParticipation
      ? {
          status: userParticipation.status,
          currentScore: userParticipation.currentScore,
          registeredAt: userParticipation.registeredAt,
        }
      : null,
  };
}

/**
 * Creates a new competition (Organizer / Admin role).
 */
async function createCompetition(organizerId, data) {
  const payload = { ...data };
  if (payload.passcode) {
    payload.passcode = await hashPasscode(payload.passcode);
  }
  const competition = await CompetitionModel.create({
    ...payload,
    organizerId,
    participantsCount: 0,
    status: new Date(data.startAt) > new Date() ? 'UPCOMING' : 'ACTIVE',
  });

  const safeComp = competition.toObject();
  delete safeComp.passcode;
  return safeComp;
}

/**
 * Enrolls an athlete into a competition.
 */
async function joinCompetition(competitionId, userId, passcode) {
  const competition = await CompetitionModel.findById(competitionId);
  if (!competition) {
    throw ApiError.notFound('Competition not found');
  }

  const effectiveStatus = resolveEffectiveCompetitionStatus(competition);
  if (effectiveStatus && effectiveStatus !== competition.status) {
    competition.status = effectiveStatus;
    if (mongoose.connection.readyState === 1 && typeof CompetitionModel.updateOne === 'function') {
      await CompetitionModel.updateOne({ _id: competitionId }, { $set: { status: effectiveStatus } }).catch(() => {});
    }
  }

  if (competition.status === 'COMPLETED' || competition.status === 'ARCHIVED') {
    throw ApiError.badRequest('This competition has already concluded.');
  }

  const now = new Date();
  if (now > new Date(competition.registrationDeadline)) {
    throw ApiError.badRequest('Registration deadline for this competition has passed.');
  }

  if (competition.participantsCount >= competition.participantLimit) {
    throw ApiError.badRequest('Competition has reached its maximum participant limit.');
  }

  if (competition.isPrivate) {
    if (!(await verifyPasscode(passcode, competition.passcode))) {
      throw ApiError.forbidden('Invalid passcode for this private competition.');
    }
  }

  // Upsert participation record
  const existing = await CompetitionParticipantModel.findOne({
    competitionId,
    userId,
  });

  if (existing) {
    if (existing.status === 'REGISTERED') {
      throw ApiError.badRequest('You are already registered for this competition.');
    }
    if (existing.status === 'DISQUALIFIED') {
      throw ApiError.forbidden('You have been disqualified from this competition.');
    }
  }

  const slotReserved = await CompetitionModel.findOneAndUpdate(
    { _id: competitionId, participantsCount: { $lt: competition.participantLimit } },
    { $inc: { participantsCount: 1 } },
    { returnDocument: 'after' }
  );
  if (!slotReserved) {
    throw ApiError.badRequest('Competition has reached its maximum participant limit.');
  }

  try {
    if (existing) {
      existing.status = 'REGISTERED';
      await existing.save();
      return existing;
    }

    const participant = await CompetitionParticipantModel.create({
      competitionId,
      userId,
      status: 'REGISTERED',
      currentScore: 0,
    });

    return participant;
  } catch (err) {
    await CompetitionModel.updateOne({ _id: competitionId, participantsCount: { $gt: 0 } }, { $inc: { participantsCount: -1 } }).catch(() => {});
    throw err;
  }
}

/**
 * Submits a completed workout to a competition for verification.
 */
async function submitEntry(competitionId, userId, data) {
  const [competition, participant, workout, athleteProfile] = await Promise.all([
    CompetitionModel.findById(competitionId),
    CompetitionParticipantModel.findOne({ competitionId, userId, status: 'REGISTERED' }),
    WorkoutSessionModel.findOne({ _id: data.workoutSessionId, userId, status: 'COMPLETED' }),
    ProfileModel.findOne({ userId }).select('weight gender').lean(),
  ]);

  if (!competition) throw ApiError.notFound('Competition not found');
  const effectiveStatus = resolveEffectiveCompetitionStatus(competition);
  if (effectiveStatus && effectiveStatus !== competition.status) {
    competition.status = effectiveStatus;
    if (typeof competition.save === 'function') {
      await competition.save().catch(() => {});
    }
  }
  if (competition.status !== 'ACTIVE') {
    throw ApiError.badRequest('Submissions are only accepted for active competitions.');
  }
  if (!participant) throw ApiError.badRequest('You must be a registered participant to submit entries');
  if (!workout) throw ApiError.notFound('Completed workout session not found or does not belong to you');

  const workoutTimestamp = new Date(
    workout.completedAt || workout.endedAt || workout.startedAt || workout.createdAt || Date.now()
  );
  if (competition.startAt && workoutTimestamp < new Date(competition.startAt)) {
    throw ApiError.badRequest('Workout session occurred before the competition start date.');
  }
  if (competition.endAt && workoutTimestamp > new Date(competition.endAt)) {
    throw ApiError.badRequest('Workout session occurred after the competition end date.');
  }

  // Prevent duplicate submission of the same workout unless previously REJECTED
  const existingSubmission = await CompetitionSubmissionModel.findOne({
    competitionId,
    workoutSessionId: data.workoutSessionId,
  });
  if (existingSubmission && existingSubmission.status !== 'REJECTED') {
    throw ApiError.conflict('This workout session has already been submitted to this competition.');
  }

  const athleteWeightKg = Number(athleteProfile?.weight);
  const hasValidBodyweight = Number.isFinite(athleteWeightKg) && athleteWeightKg > 0;
  if (BODYWEIGHT_DEPENDENT_SCORING_MODES.has(competition.scoringMode) && !hasValidBodyweight) {
    throw ApiError.badRequest(
      'Please add your bodyweight to your profile before submitting to a relative-strength competition.',
      [],
      'BODYWEIGHT_REQUIRED'
    );
  }

  // Calculate score using platform scoring engine
  const score = calculateSubmissionScore({
    scoringMode: competition.scoringMode,
    targetExerciseIds: competition.targetExerciseIds || [],
    workoutSets: workout.sets || [],
    athleteBodyweightKg: hasValidBodyweight ? athleteWeightKg : undefined,
    isFemale: athleteProfile?.gender === 'FEMALE',
  });

  if (existingSubmission && existingSubmission.status === 'REJECTED') {
    existingSubmission.scoreCalculated = score;
    existingSubmission.proofVideoUrl = data.proofVideoUrl || null;
    existingSubmission.proofNotes = data.proofNotes || '';
    existingSubmission.status = 'PENDING_VERIFICATION';
    existingSubmission.reviewedBy = null;
    existingSubmission.reviewNotes = '';
    existingSubmission.reviewedAt = null;
    existingSubmission.submittedAt = new Date();
    await existingSubmission.save();
    return existingSubmission;
  }

  try {
    const submission = await CompetitionSubmissionModel.create({
      competitionId,
      userId,
      workoutSessionId: data.workoutSessionId,
      scoreCalculated: score,
      proofVideoUrl: data.proofVideoUrl || null,
      proofNotes: data.proofNotes || '',
      status: 'PENDING_VERIFICATION',
    });

    return submission;
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict('This workout session has already been submitted to this competition.');
    }
    throw err;
  }
}

/**
 * Atomically adjusts a participant's score (rounded to 2 decimals) and approved count.
 */
async function adjustParticipantScore(competitionId, userId, scoreDelta, countDelta, session) {
  const roundedDelta = Math.round((Number(scoreDelta) || 0) * 100) / 100;
  await CompetitionParticipantModel.updateOne(
    { competitionId, userId },
    {
      $inc: {
        currentScore: roundedDelta,
        approvedSubmissionsCount: countDelta,
      },
    },
    { session }
  );
}

/**
 * Organizer / Admin reviews and verifies an entry submission.
 */
async function reviewSubmission(competitionId, submissionId, reviewerId, reviewData, options = {}) {
  const competition = await CompetitionModel.findById(competitionId);
  if (!competition) throw ApiError.notFound('Competition not found');

  await assertCompetitionReviewAccess(competition, reviewerId, options.reviewerRole);

  const session = await mongoose.startSession();
  let updatedSubmission;

  try {
    await session.withTransaction(async () => {
      const submissionQuery = CompetitionSubmissionModel.findOne({
        _id: submissionId,
        competitionId,
      });
      const submission = typeof submissionQuery.session === 'function'
        ? await submissionQuery.session(session)
        : await submissionQuery;
      if (!submission) throw ApiError.notFound('Submission entry not found');

      if (String(submission.userId) === String(reviewerId)) {
        throw ApiError.forbidden('You cannot review your own submission.');
      }

      const prevStatus = submission.status;
      const nextStatus = reviewData.status;

      submission.status = nextStatus;
      submission.reviewedBy = reviewerId;
      submission.reviewNotes = reviewData.reviewNotes || '';
      submission.reviewedAt = new Date();
      await submission.save({ session });

      if (nextStatus === 'APPROVED' && prevStatus !== 'APPROVED') {
        await adjustParticipantScore(
          competitionId,
          submission.userId,
          submission.scoreCalculated || 0,
          1,
          session
        );
      } else if (prevStatus === 'APPROVED' && nextStatus !== 'APPROVED') {
        await adjustParticipantScore(
          competitionId,
          submission.userId,
          -(submission.scoreCalculated || 0),
          -1,
          session
        );
      }

      updatedSubmission = submission;
    });
  } finally {
    await session.endSession();
  }

  return updatedSubmission;
}

/**
 * Retrieves the verification review queue for competition organizers.
 */
async function getReviewQueue(competitionId, query = {}, options = {}) {
  const competition = await CompetitionModel.findById(competitionId).lean();
  if (!competition) throw ApiError.notFound('Competition not found');

  await assertCompetitionReviewAccess(competition, options.reviewerId, options.reviewerRole);

  const { status = 'PENDING_VERIFICATION' } = query;
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const filter = { competitionId };
  if (typeof status === 'string' && status) filter.status = status;

  const [submissions, total] = await Promise.all([
    CompetitionSubmissionModel.find(filter)
      .populate('userId', 'firstName lastName email')
      .populate('workoutSessionId', 'title totalVolumeKg totalSetsCount durationSeconds')
      .sort({ submittedAt: 1 }) // FIFO queue
      .skip(skip)
      .limit(take)
      .lean(),
    CompetitionSubmissionModel.countDocuments(filter),
  ]);

  return {
    submissions,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + submissions.length < total,
    },
  };
}

/**
 * Admin: delete competition and cascade participants/submissions.
 */
async function deleteCompetition(competitionId) {
  const comp = await CompetitionModel.findByIdAndDelete(competitionId);
  if (!comp) throw ApiError.notFound('Competition not found');
  await Promise.all([
    CompetitionParticipantModel.deleteMany({ competitionId }),
    CompetitionSubmissionModel.deleteMany({ competitionId }),
  ]);
  return comp;
}

/**
 * Gets ranked participants for a competition leaderboard.
 */
async function getCompetitionLeaderboard(competitionId, query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 100,
  });

  const filter = { competitionId, status: 'REGISTERED' };

  const [participants, total] = await Promise.all([
    CompetitionParticipantModel.find(filter)
      .populate('userId', 'firstName lastName imageUrl isMinor role')
      .sort({ currentScore: -1, approvedSubmissionsCount: -1, registeredAt: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    CompetitionParticipantModel.countDocuments(filter),
  ]);

  const userIds = participants.map((p) => p.userId?._id).filter(Boolean);
  const profiles = await ProfileModel.find({ userId: { $in: userIds } })
    .select('userId displayName avatarUrl')
    .lean();
  const profileMap = new Map(profiles.map((pr) => [String(pr.userId), pr]));

  const ranked = participants.map((p, idx) => {
    const user = p.userId;
    const isMinor = Boolean(user?.isMinor);
    const profile = user ? profileMap.get(String(user._id)) : null;

    return {
      rank: skip + idx + 1,
      ...p,
      isMinor,
      userId: isMinor
        ? { _id: null, firstName: 'Reaper Athlete', lastName: '(Minor)', imageUrl: null, isMinor: true }
        : user
          ? {
              _id: user._id,
              firstName: user.firstName,
              lastName: user.lastName,
              imageUrl: profile?.avatarUrl || user.imageUrl || null,
              role: user.role,
              displayName:
                profile?.displayName ||
                `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
                'Athlete',
            }
          : null,
    };
  });

  return {
    leaderboard: ranked,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + participants.length < total,
    },
  };
}

module.exports = {
  listCompetitions,
  getCompetitionById,
  createCompetition,
  joinCompetition,
  submitEntry,
  reviewSubmission,
  getReviewQueue,
  deleteCompetition,
  getCompetitionLeaderboard,
};
