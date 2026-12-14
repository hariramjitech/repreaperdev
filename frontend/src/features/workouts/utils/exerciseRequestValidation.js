export const MAX_REQUEST_IMAGE_DATA_URL_CHARS = 480000;
export const MAX_REQUEST_IMAGE_PAYLOAD_CHARS = 1500000;

export function estimateDataUrlKb(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const b64Len = dataUrl.length - commaIdx - 1;
  return Math.max(1, Math.round((b64Len * 3) / 4 / 1024));
}

export function validateExerciseRequestInput({
  name = '',
  targetMuscle = '',
  howItIsDone = '',
  machineImageUrl = '',
} = {}) {
  const trimmedName = String(name).trim();
  const trimmedMuscle = String(targetMuscle).trim();
  const trimmedHow = String(howItIsDone).trim();
  const trimmedUrl = String(machineImageUrl).trim();

  if (trimmedName.length < 2) {
    return 'Please provide an exercise name (at least 2 characters).';
  }
  if (trimmedMuscle.length < 2) {
    return 'Please specify the target muscle group.';
  }
  if (trimmedHow.length < 10) {
    return 'Please describe how the exercise is performed (at least 10 characters).';
  }
  if (!trimmedUrl) {
    return 'Please upload a photo or provide a machine/equipment image URL.';
  }
  if (!/^(https?:\/\/|data:image\/)/i.test(trimmedUrl)) {
    return 'Please upload a photo or provide a valid http(s) image URL.';
  }
  if (trimmedUrl.length > MAX_REQUEST_IMAGE_PAYLOAD_CHARS) {
    return 'Image data is too large. Please upload a smaller image or paste an http(s) URL.';
  }
  return null;
}

export function compressImageToDataUrl(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const attempts = [
          { dim: maxDim, quality: 0.82 },
          { dim: maxDim, quality: 0.65 },
          { dim: Math.min(maxDim, 720), quality: 0.55 },
          { dim: Math.min(maxDim, 540), quality: 0.48 },
        ];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        let result = '';

        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.dim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          result = canvas.toDataURL('image/jpeg', attempt.quality);
          if (result.length <= MAX_REQUEST_IMAGE_DATA_URL_CHARS) break;
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
