const { Queue, Worker } = require('bullmq');
const config = require('../config/env');
const { logger } = require('../config/logger');
const { delByPrefix } = require('../utils/cache');

const QUEUE_NAME = 'workout-post-processing';

let workoutQueue = null;
let workoutWorker = null;
let failedQueueUrl = null;
let failedWorkerUrl = null;

async function handleWorkoutJob(jobData) {
  const { eventType } = jobData || {};
  if (eventType === 'WORKOUT_COMPLETED' || eventType === 'WORKOUT_UPDATED' || eventType === 'WORKOUT_DELETED') {
    await delByPrefix('leaderboard:');
  }
}

function buildRedisConnectionOptions(redisUrl) {
  const parsed = new URL(redisUrl);
  const options = {
    host: parsed.hostname || '127.0.0.1',
    port: parsed.port ? Number(parsed.port) : 6379,
    maxRetriesPerRequest: null,
  };
  if (parsed.username) options.username = decodeURIComponent(parsed.username);
  if (parsed.password) options.password = decodeURIComponent(parsed.password);
  if (parsed.pathname && parsed.pathname.length > 1) {
    const db = Number(parsed.pathname.slice(1));
    if (Number.isInteger(db) && db >= 0) options.db = db;
  }
  if (parsed.protocol === 'rediss:') {
    options.tls = {};
  }
  return options;
}

function startWorkoutWorker() {
  if (!config.REDIS_URL || config.NODE_ENV === 'test' || process.env.VERCEL === '1') {
    return null;
  }
  if (failedWorkerUrl === config.REDIS_URL) {
    return null;
  }
  if (!workoutWorker) {
    try {
      const connection = buildRedisConnectionOptions(config.REDIS_URL);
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
      failedWorkerUrl = null;
    } catch (err) {
      logger.warn({ err: err?.message }, '[BullMQ] Failed to start workout worker');
      failedWorkerUrl = config.REDIS_URL;
      workoutWorker = null;
      return null;
    }
  }
  return workoutWorker;
}

function getWorkoutQueue() {
  if (!config.REDIS_URL || config.NODE_ENV === 'test' || process.env.VERCEL === '1') {
    return null;
  }
  if (failedQueueUrl === config.REDIS_URL) {
    return null;
  }
  if (!workoutQueue) {
    try {
      const connection = buildRedisConnectionOptions(config.REDIS_URL);
      workoutQueue = new Queue(QUEUE_NAME, { connection });
      workoutQueue.on('error', (err) => {
        logger.warn({ err: err?.message }, '[BullMQ] Workout queue error');
      });
      failedQueueUrl = null;
      if (config.ENABLE_EMBEDDED_WORKERS) {
        startWorkoutWorker();
      }
    } catch (err) {
      logger.warn({ err: err?.message }, '[BullMQ] Failed to initialize workout queue; falling back');
      failedQueueUrl = config.REDIS_URL;
      workoutQueue = null;
      return null;
    }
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

  if (process.env.VERCEL === '1') {
    try {
      await handleWorkoutJob(payload);
      return { queued: false, driver: 'serverless-inline' };
    } catch (err) {
      logger.warn({ err: err?.message }, '[WorkoutQueue] Serverless inline handler failed');
      return { queued: false, driver: 'serverless-inline-failed' };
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
  buildRedisConnectionOptions,
  handleWorkoutJob,
  startWorkoutWorker,
  enqueueWorkoutPostProcess,
  closeWorkoutQueue,
};
