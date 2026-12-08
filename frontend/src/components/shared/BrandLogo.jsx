import React from 'react';
import { useTheme } from '../../context/useTheme';
import { cn } from '../../lib/utils';

export function BrandLogo({
  showWordmark = true,
  iconSize = 26,
  wordmarkClassName,
  className,
  variant = 'auto',
}) {
  const { isLight } = useTheme();
  const useDarkWordmark = variant === 'light' || (variant === 'auto' && isLight);

  return (
    <span className={cn('inline-flex items-center gap-2 shrink-0 select-none', className)}>
      <img
        src={
          iconSize <= 64
            ? '/brand/RepReaper_Symbol_Icon_Reaper_Red_128x128.png'
            : '/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png'
        }
        alt="RepReaper"
        width={iconSize}
        height={iconSize}
        style={{
          width: iconSize,
          height: iconSize,
          clipPath: 'inset(0 0 11.2% 0)',
        }}
        className="object-contain shrink-0"
      />
      {showWordmark && (
        <span className="inline-flex items-center overflow-hidden">
          <img
            src={
              useDarkWordmark
                ? '/brand/RepReaper_Wordmark_Black_600x150.png'
                : '/brand/RepReaper_Wordmark_White_600x150.png'
            }
            alt="RepReaper"
            width="136"
            height="34"
            style={{ clipPath: 'inset(28% 0 27% 0)' }}
            className={cn('h-7 w-auto -my-1.5 object-contain', wordmarkClassName)}
          />
        </span>
      )}
    </span>
  );
}

export default BrandLogo;
