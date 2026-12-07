const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const cloudinaryService = require('../services/cloudinary.service');

const getMediaStatus = asyncHandler(async (req, res) => {
  const usage = await cloudinaryService.getUsage();
  return ApiResponse.success(res, usage, 'Cloudinary connection and usage retrieved');
});

const createUploadSignature = asyncHandler(async (req, res) => {
  const payload = req.validated?.body || req.body || {};
  const result = cloudinaryService.createUploadSignature(payload);
  return ApiResponse.success(res, result, 'Cloudinary upload signature generated');
});

const uploadMedia = asyncHandler(async (req, res) => {
  const payload = req.validated?.body || req.body;
  const result = await cloudinaryService.uploadMedia(payload);
  return ApiResponse.created(res, result, 'Media uploaded to Cloudinary successfully');
});

const deleteMedia = asyncHandler(async (req, res) => {
  const payload = req.validated?.body || req.body;
  const result = await cloudinaryService.deleteMedia(payload);
  return ApiResponse.success(res, result, 'Media deleted from Cloudinary');
});

module.exports = {
  getMediaStatus,
  createUploadSignature,
  uploadMedia,
  deleteMedia,
};
