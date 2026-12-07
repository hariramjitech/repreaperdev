const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const cloudinaryService = require('../../src/services/cloudinary.service');
const {
  signatureSchema,
  uploadSchema,
  deleteMediaSchema,
} = require('../../src/validators/media.validator');

describe('Cloudinary Media Service & Validators', () => {
  test('signParams generates deterministic SHA-1 signature sorted by parameter key', () => {
    const sig = cloudinaryService.signParams(
      { timestamp: '1700000000', folder: 'repreaper/exercises', overwrite: 'true' },
      'test_secret'
    );
    const expected = crypto
      .createHash('sha1')
      .update('folder=repreaper/exercises&overwrite=true&timestamp=1700000000test_secret')
      .digest('hex');
    assert.equal(sig, expected);
  });

  test('createUploadSignature returns signed payload when Cloudinary is configured', () => {
    const sig = cloudinaryService.createUploadSignature({
      folder: 'repreaper/exercises',
      publicId: 'test-exercise',
    });
    assert.equal(sig.folder, 'repreaper/exercises');
    assert.equal(sig.publicId, 'test-exercise');
    assert.equal(sig.overwrite, true);
    assert.ok(/^[0-9a-f]{40}$/.test(sig.signature));
    assert.ok(sig.uploadUrl.includes('/auto/upload'));
  });

  test('media validators accept valid requests and reject invalid inputs', () => {
    assert.equal(
      signatureSchema.safeParse({ body: { folder: 'repreaper/exercises', publicId: 'squat-1' } }).success,
      true
    );
    assert.equal(
      uploadSchema.safeParse({
        body: {
          file: 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/videos/0001-2gPfomN.gif',
          exerciseId: '507f1f77bcf86cd799439011',
        },
      }).success,
      true
    );
    assert.equal(
      uploadSchema.safeParse({
        body: { file: 'not-a-valid-url' },
      }).success,
      false
    );
    assert.equal(
      deleteMediaSchema.safeParse({
        body: { publicId: 'repreaper/exercises/squat-1', resourceType: 'image' },
      }).success,
      true
    );
  });
});
