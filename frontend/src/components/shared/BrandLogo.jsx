import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

export function BrandLogo({ showWordmark = true, iconSize = 22, wordmarkClassName, className }) {
  const { isLight } = useTheme();

  return (
    <span className={cn('inline-flex items-center gap-2.5 shrink-0', className)}>
      <img
        src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
        alt="RepReaper"
        width={iconSize}
        height={iconSize}
        style={{ width: iconSize, height: iconSize }}
        className="object-contain shrink-0"
      />
      {showWordmark && (
        <img
          src={
            isLight
              ? '/brand/RepReaper_Wordmark_Black_600x150.png'
              : '/brand/RepReaper_Wordmark_White_600x150.png'
          }
          alt="RepReaper"
          width="104"
          height="26"
          className={cn('h-3.5 w-auto object-contain', wordmarkClassName)}
        />
      )}
    </span>
  );
}

export default BrandLogo;
