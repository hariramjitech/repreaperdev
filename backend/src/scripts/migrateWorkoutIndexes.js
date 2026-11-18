const config = require('../config/env');
const mongoose = require('mongoose');

async function assertNoDuplicates(collection, pipeline, description) {
  const duplicates = await collection.aggregate(pipeline).toArray();
  if (duplicates.length > 0) {
    const sample = duplicates.slice(0, 5).map((entry) => ({
      userId: entry._id.userId,
      ...(entry._id.idempotencyKey ? { idempotencyKey: entry._id.idempotencyKey } : {}),
      count: entry.count,
    }));
    throw new Error(
      `Cannot migrate workout indexes: ${description} exist. Resolve them before retrying. ` +
      `Sample conflicts: ${JSON.stringify(sample)}`
    );
  }
}

async function migrateWorkoutIndexes() {
  if (!config.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  await mongoose.connect(config.MONGODB_URI);
  try {
    await mongoose.connection.createCollection('workoutsessions');
  } catch (error) {
    if (error.code !== 48) throw error;
  }
  const collection = mongoose.connection.collection('workoutsessions');

  await assertNoDuplicates(
    collection,
    [
      { $match: { idempotencyKey: { $type: 'string' } } },
      { $group: { _id: { userId: '$userId', idempotencyKey: '$idempotencyKey' }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ],
    'duplicate per-user idempotency keys'
  );
  await assertNoDuplicates(
    collection,
    [
      { $match: { status: 'IN_PROGRESS' } },
      { $group: { _id: { userId: '$userId' }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ],
    'multiple active sessions per user'
  );

  await collection.updateMany(
    { revision: { $exists: false } },
    { $set: { revision: 1 } }
  );
  await collection.createIndex(
    { userId: 1, idempotencyKey: 1 },
    {
      name: 'uniq_workout_user_idempotency',
      unique: true,
      partialFilterExpression: { idempotencyKey: { $type: 'string' } },
    }
  );
  await collection.createIndex(
    { userId: 1 },
    {
      name: 'uniq_active_workout_per_user',
      unique: true,
      partialFilterExpression: { status: 'IN_PROGRESS' },
    }
  );

  const indexes = await collection.indexes();
  const globalIdempotencyIndex = indexes.find(
    (index) => index.name === 'idempotencyKey_1' ||
      (index.unique && Object.keys(index.key || {}).length === 1 && index.key.idempotencyKey === 1)
  );
  if (globalIdempotencyIndex) {
    await collection.dropIndex(globalIdempotencyIndex.name);
  }

  console.log('Workout indexes migrated successfully.');
}

migrateWorkoutIndexes()
  .catch((error) => {
    console.error('Workout index migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
