/**
 * Resolves exercise demonstration images (including Start/End pose frames, animated GIFs) and video links.
 */
export function getYoutubeEmbedUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const watchMatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
  if (watchMatch?.[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}?rel=0`;
  }
  if (/youtube\.com\/embed\//.test(trimmed)) return trimmed;
  return null;
}

export function getExerciseMedia(exercise = {}) {
  const name = exercise?.canonicalName || exercise?.name || 'Exercise';
  const primaryImage = exercise?.imageDemoUrl || null;
  let secondaryImage = null;

  if (primaryImage && /\/0\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(primaryImage)) {
    secondaryImage = primaryImage.replace(/\/0\.(jpg|jpeg|png|webp)(\?.*)?$/i, '/1.$1$2');
  }

  const isAnimatedGif = Boolean(primaryImage && /\.gif(\?.*)?$/i.test(primaryImage));
  const videoUrl = exercise?.videoDemoUrl || null;
  const youtubeEmbedUrl = getYoutubeEmbedUrl(videoUrl);
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${name} proper form exercise tutorial`
  )}`;

  return {
    name,
    primaryImage,
    secondaryImage,
    isAnimatedGif,
    videoUrl,
    youtubeEmbedUrl,
    youtubeSearchUrl,
    hasImages: Boolean(primaryImage),
  };
}
