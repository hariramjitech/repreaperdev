import React, { useState, useEffect } from 'react';
import { Play, Pause, Video, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { getExerciseMedia } from '../../../utils/exerciseMedia';

export function ExerciseDemoMedia({ exercise, compact = false }) {
  const media = getExerciseMedia(exercise);
  return (
    <ExerciseDemoMediaContent
      key={media.primaryImage || media.name}
      media={media}
      compact={compact}
    />
  );
}

function ExerciseDemoMediaContent({ media, compact }) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [secondFailed, setSecondFailed] = useState(false);

  const hasDualFrames = Boolean(media.primaryImage && media.secondaryImage && !secondFailed);
  const activeSrc =
    frameIndex === 1 && hasDualFrames ? media.secondaryImage : media.primaryImage;

  useEffect(() => {
    if (!hasDualFrames || !isPlaying) return undefined;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1100);
    return () => clearInterval(timer);
  }, [hasDualFrames, isPlaying]);

  return (
    <div className="space-y-3">
      {media.hasImages && !imgFailed ? (
        <div className="rounded-xl border border-line bg-surface-2 overflow-hidden">
          <div className={`relative w-full bg-app/70 flex items-center justify-center ${compact ? 'h-44' : 'h-56 sm:h-64'}`}>
            <img
              src={activeSrc}
              alt={`${media.name} form demonstration (${frameIndex === 0 ? 'Start' : 'End'} position)`}
              className="w-full h-full object-contain"
              onError={() => {
                if (frameIndex === 1) {
                  setSecondFailed(true);
                  setFrameIndex(0);
                } else {
                  setImgFailed(true);
                }
              }}
            />

            {/* Preload frame 2 quietly if available */}
            {media.secondaryImage && !secondFailed && (
              <img
                src={media.secondaryImage}
                alt=""
                className="hidden"
                onError={() => setSecondFailed(true)}
              />
            )}

            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-surface/90 border border-line text-[10px] font-semibold uppercase tracking-wider text-ink">
              {hasDualFrames ? (frameIndex === 0 ? 'Start position' : 'End position') : 'Form reference'}
            </span>

            {hasDualFrames && (
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="min-h-[30px] px-2.5 py-1 rounded-md bg-surface/95 border border-line text-[11px] font-semibold text-ink flex items-center gap-1 cursor-pointer hover:border-line-strong"
                >
                  {isPlaying ? <Pause className="w-3 h-3 text-brand" /> : <Play className="w-3 h-3 text-brand fill-current" />}
                  <span>{isPlaying ? 'Pause' : 'Animate'}</span>
                </button>
              </div>
            )}
          </div>

          {hasDualFrames && (
            <div className="px-3 py-2 border-t border-line flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                {[0, 1].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setFrameIndex(idx);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                      frameIndex === idx
                        ? 'bg-brand border-brand text-white'
                        : 'bg-surface border-line text-ink-2 hover:text-ink'
                    }`}
                  >
                    {idx === 0 ? '1. Start' : '2. Finish'}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-muted hidden sm:inline">2-phase movement loop</span>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface-2 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-surface border border-line flex items-center justify-center text-muted shrink-0">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-ink truncate">{media.name}</div>
              <div className="text-[11px] text-muted">Watch guided video form tutorial</div>
            </div>
          </div>
          <a
            href={media.youtubeSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Video</span>
          </a>
        </div>
      )}

      {media.youtubeEmbedUrl ? (
        <div className="rounded-xl border border-line overflow-hidden bg-black aspect-video">
          <iframe
            src={media.youtubeEmbedUrl}
            title={`${media.name} video demo`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : media.videoUrl ? (
        <div className="rounded-xl border border-line overflow-hidden bg-surface-2">
          <video
            src={media.videoUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-64 bg-black"
          />
        </div>
      ) : media.hasImages && !imgFailed ? (
        <a
          href={media.youtubeSearchUrl}
          target="_blank"
          rel="noreferrer"
          className="w-full min-h-[38px] px-3.5 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-semibold text-ink flex items-center justify-between gap-2 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Video className="w-4 h-4 text-brand" />
            <span>Watch video form tutorial for {media.name}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-muted shrink-0" />
        </a>
      ) : null}
    </div>
  );
}

export default ExerciseDemoMedia;
