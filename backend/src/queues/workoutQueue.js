const { Queue, Worker } = require('bullmq');
const config = require('../config/env');
const { logger } = require('../config/logger');
const { delByPrefix } = require('../utils/cache');

const QUEUE_NAME = 'workout-post-processing';

let workoutQueue = null;
let workoutWorker = null;

async function handleWorkoutJob(jobData) {
  const { eventType } = jobData || {};
  if (eventType === 'WORKOUT_COMPLETED' || eventType === 'WORKOUT_UPDATED' || eventType === 'WORKOUT_DELETED') {
    await delByPrefix('leaderboard:');
  }
}

function getWorkoutQueue() {
  if (!config.REDIS_URL || config.NODE_ENV === 'test' || process.env.VERCEL === '1') {
    return null;
  }
  if (!workoutQueue) {
    const connection = { url: config.REDIS_URL };
    workoutQueue = new Queue(QUEUE_NAME, { connection });
    workoutQueue.on('error', (err) => {
      logger.warn({ err: err?.message }, '[BullMQ] Workout queue error');
    });
    workoutWorker = new Worker(
      QUEUE_NAME,
      async (job) => {
        await handleWorkoutJob(job.data);
      },
      { connection, concurrency: 5 }
    );
    workoutWorker.on('error', (err) => {
      logger.warn({ err: err?.message }, '[BullMQ] Workout worker error');
    });
    workoutWorker.on('failed', (job, err) => {
      logger.warn({ jobId: job?.id, err: err?.message }, '[BullMQ] Workout post-process job failed');
    });
  }
  return workoutQueue;
}

async function enqueueWorkoutPostProcess(payload) {
  const queue = getWorkoutQueue();
  if (queue) {
    try {
      await queue.add(payload?.eventType || 'WORKOUT_EVENT', payload, {
        removeOnComplete: 100,
        removeOnFail: 200,
      });
      return { queued: true, driver: 'bullmq' };
    } catch (err) {
      logger.warn({ err: err.message }, '[BullMQ] Enqueue failed; running in-process fallback');
    }
  }

  setImmediate(() => {
    handleWorkoutJob(payload).catch((err) => {
      logger.warn({ err: err?.message }, '[WorkoutQueue] Fallback handler failed');
    });
  });
  return { queued: false, driver: 'in-process' };
}

async function closeWorkoutQueue() {
  if (workoutWorker) {
    await workoutWorker.close().catch(() => {});
    workoutWorker = null;
  }
  if (workoutQueue) {
    await workoutQueue.close().catch(() => {});
    workoutQueue = null;
  }
}

module.exports = {
  QUEUE_NAME,
  handleWorkoutJob,
  enqueueWorkoutPostProcess,
  closeWorkoutQueue,
};
