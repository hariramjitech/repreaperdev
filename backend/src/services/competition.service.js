const { CompetitionModel } = require('../models/competition.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { ProfileModel } = require('../models/profile.model');
const { calculateSubmissionScore } = require('./scoring.service');
const ApiError = require('../utils/ApiError');
const { hashPasscode, verifyPasscode } = require('../utils/passcode');
const { parsePagination } = require('../utils/pagination');

/**
 * Lists public competitions with filtering and pagination.
 */
async function listCompetitions(query = {}) {
  const { status, scoringMode } = query;
  const filter = { isPrivate: false };

  if (status) filter.status = status;
  if (scoringMode) filter.scoringMode = scoringMode;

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
    payload.passcode = hashPasscode(payload.passcode);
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
    if (!verifyPasscode(passcode, competition.passcode)) {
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
    existing.status = 'REGISTERED';
    await existing.save();
    await CompetitionModel.updateOne({ _id: competitionId }, { $inc: { participantsCount: 1 } });
    return existing;
  }

  const participant = await CompetitionParticipantModel.create({
    competitionId,
    userId,
    status: 'REGISTERED',
    currentScore: 0,
  });

  // Increment participant count atomically
  await CompetitionModel.updateOne({ _id: competitionId }, { $inc: { participantsCount: 1 } });

  return participant;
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
  if (!participant) throw ApiError.badRequest('You must be a registered participant to submit entries');
  if (!workout) throw ApiError.notFound('Completed workout session not found or does not belong to you');

  // Prevent duplicate submission of the same workout
  const duplicate = await CompetitionSubmissionModel.findOne({
    competitionId,
    workoutSessionId: data.workoutSessionId,
  });
  if (duplicate) {
    throw ApiError.conflict('This workout session has already been submitted to this competition.');
  }

  // Calculate score using platform scoring engine
  const score = calculateSubmissionScore({
    scoringMode: competition.scoringMode,
    targetExerciseIds: competition.targetExerciseIds || [],
    workoutSets: workout.sets || [],
    athleteBodyweightKg: Number(athleteProfile?.weight) > 0 ? Number(athleteProfile.weight) : 75,
    isFemale: athleteProfile?.gender === 'FEMALE',
  });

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
}

/**
 * Organizer / Admin reviews and verifies an entry submission.
 */
async function reviewSubmission(competitionId, submissionId, reviewerId, reviewData) {
  const competition = await CompetitionModel.findById(competitionId);
  if (!competition) throw ApiError.notFound('Competition not found');

  const submission = await CompetitionSubmissionModel.findOne({
    _id: submissionId,
    competitionId,
  });
  if (!submission) throw ApiError.notFound('Submission entry not found');

  const prevStatus = submission.status;
  submission.status = reviewData.status;
  submission.reviewedBy = reviewerId;
  submission.reviewNotes = reviewData.reviewNotes || '';
  submission.reviewedAt = new Date();
  await submission.save();

  // If newly approved, update participant cumulative score
  if (reviewData.status === 'APPROVED' && prevStatus !== 'APPROVED') {
    await CompetitionParticipantModel.updateOne(
      { competitionId, userId: submission.userId },
      {
        $inc: {
          currentScore: submission.scoreCalculated,
          approvedSubmissionsCount: 1,
        },
      }
    );
  }

  return submission;
}

/**
 * Retrieves the verification review queue for competition organizers.
 */
async function getReviewQueue(competitionId, query = {}) {
  const { status = 'PENDING_VERIFICATION', page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = { competitionId };
  if (status) filter.status = status;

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
      page: Number(page),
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
