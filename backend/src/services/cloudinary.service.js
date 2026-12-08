const crypto = require('crypto');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const { ExerciseModel } = require('../models/exercise.model');
const cache = require('../utils/cache');

function getCloudinaryConfig() {
  let cloudName = config.CLOUDINARY_CLOUD_NAME;
  let apiKey = config.CLOUDINARY_API_KEY;
  let apiSecret = config.CLOUDINARY_API_SECRET;

  if ((!cloudName || !apiKey || !apiSecret) && config.CLOUDINARY_URL) {
    try {
      const parsed = new URL(config.CLOUDINARY_URL);
      cloudName = cloudName || parsed.hostname;
      apiKey = apiKey || decodeURIComponent(parsed.username);
      apiSecret = apiSecret || decodeURIComponent(parsed.password);
    } catch {
      // Ignore malformed CLOUDINARY_URL; handled below
    }
  }

  if (!cloudName || !apiKey || !apiSecret) {
    throw ApiError.serviceUnavailable(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function isConfigured() {
  try {
    getCloudinaryConfig();
    return true;
  } catch {
    return false;
  }
}

function signParams(params, apiSecret) {
  const serialized = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getUsage() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

  const res = await fetchWithTimeout(`https://api.cloudinary.com/v1_1/${cloudName}/usage`, {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    throw ApiError.badGateway(`Failed to fetch Cloudinary usage (HTTP ${res.status}).`);
  }

  const data = await res.json();
  return {
    connected: true,
    cloudName,
    plan: data.plan || 'Free',
    lastUpdated: data.last_updated || null,
    credits: data.credits || { usage: 0, limit: 25, used_percent: 0 },
    storage: {
      bytes: data.storage?.usage || 0,
      mb: Number((((data.storage?.usage || 0) / (1024 * 1024))).toFixed(2)),
      creditsUsed: data.storage?.credits_usage || 0,
    },
    bandwidth: {
      bytes: data.bandwidth?.usage || 0,
      mb: Number((((data.bandwidth?.usage || 0) / (1024 * 1024))).toFixed(2)),
      creditsUsed: data.bandwidth?.credits_usage || 0,
    },
    resources: data.resources || 0,
    derivedResources: data.derived_resources || 0,
  };
}

function createUploadSignature({ folder = 'repreaper/exercises', publicId } = {}) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    folder,
    overwrite: 'true',
    timestamp: String(timestamp),
    ...(publicId ? { public_id: publicId } : {}),
  };
  const signature = signParams(params, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    ...(publicId ? { publicId } : {}),
    overwrite: true,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
  };
}

async function uploadMedia({
  file,
  folder = 'repreaper/exercises',
  publicId,
  resourceType,
  exerciseId,
}) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const resolvedResourceType = resourceType || (/^data:video\//i.test(String(file || '')) ? 'video' : 'image');

  if (exerciseId) {
    const existingExercise = await ExerciseModel.findById(exerciseId).select('_id').lean();
    if (!existingExercise) {
      throw ApiError.notFound('Exercise not found for media attachment');
    }
  }

  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    folder,
    overwrite: 'true',
    timestamp: String(timestamp),
    ...(publicId ? { public_id: publicId } : {}),
  };
  const signature = signParams(paramsToSign, apiSecret);

  const form = new URLSearchParams({
    file,
    api_key: apiKey,
    timestamp: String(timestamp),
    folder,
    overwrite: 'true',
    signature,
    ...(publicId ? { public_id: publicId } : {}),
  });

  const res = await fetchWithTimeout(`https://api.cloudinary.com/v1_1/${cloudName}/${resolvedResourceType}/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  }, 30000);

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw ApiError.badRequest(data?.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  const optimizedUrl =
    resolvedResourceType === 'image' && typeof data.secure_url === 'string'
      ? data.secure_url.replace('/upload/', '/upload/f_auto,q_auto/')
      : data.secure_url;

  let updatedExercise = null;
  if (exerciseId) {
    const updateField = resolvedResourceType === 'video' ? { videoDemoUrl: optimizedUrl } : { imageDemoUrl: optimizedUrl };
    updatedExercise = await ExerciseModel.findByIdAndUpdate(
      exerciseId,
      { $set: updateField },
      { returnDocument: 'after' }
    ).lean();
    if (!updatedExercise) {
      throw ApiError.notFound('Exercise not found for media attachment');
    }
    await cache.delByPrefix('exercise:');
  }

  return {
    publicId: data.public_id,
    resourceType: data.resource_type,
    format: data.format,
    bytes: data.bytes,
    width: data.width,
    height: data.height,
    secureUrl: data.secure_url,
    optimizedUrl,
    exercise: updatedExercise,
  };
}

async function deleteMedia({ publicId, resourceType = 'image' }) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp: String(timestamp) }, apiSecret);

  const form = new URLSearchParams({
    public_id: publicId,
    api_key: apiKey,
    timestamp: String(timestamp),
    signature,
  });

  const res = await fetchWithTimeout(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 404 || data.result === 'not found') {
    throw ApiError.notFound(data?.error?.message || `Cloudinary asset "${publicId}" not found`);
  }
  if (!res.ok) {
    throw ApiError.badGateway(data?.error?.message || `Cloudinary delete failed (${res.status})`);
  }

  return { publicId, result: data.result };
}

module.exports = {
  getCloudinaryConfig,
  isConfigured,
  signParams,
  getUsage,
  createUploadSignature,
  uploadMedia,
  deleteMedia,
};
