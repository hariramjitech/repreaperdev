import React from 'react';

const PRIMARY_ITEMS = [
  'Squat',
  'Bench Press',
  'Deadlift',
  'Progressive Overload',
  'Personal Records',
  'Macro Tracking',
  'Barbell Math',
];

const SECONDARY_ITEMS = [
  '2,800+ Exercises',
  '1,800+ Foods',
  'Epley 1RM',
  'Offline Ready',
  '42 Badges',
  'Rest Timer',
];

export function MarqueeSection() {
  const primary = [...PRIMARY_ITEMS, ...PRIMARY_ITEMS, ...PRIMARY_ITEMS, ...PRIMARY_ITEMS];
  const secondary = [...SECONDARY_ITEMS, ...SECONDARY_ITEMS, ...SECONDARY_ITEMS, ...SECONDARY_ITEMS];

  return (
    <section
      aria-label="Training highlights"
      className="relative w-full bg-[#080808] border-b border-white/[0.08] py-10 sm:py-12 overflow-hidden select-none"
    >
      {/* Subtle counter-angled background ribbon for a clean crossed look */}
      <div
        aria-hidden="true"
        className="w-[106%] -ml-[3%] rotate-[1.4deg] bg-[#140708] border-y border-[#E10600]/25 py-2.5 opacity-80"
      >
        <div
          className="rr-ticker-track flex items-center"
          style={{ animationDirection: 'reverse', animationDuration: '34s' }}
        >
          {secondary.map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex items-center shrink-0">
              <span className="font-sans text-xs sm:text-sm font-medium tracking-wide text-white/45 px-5 sm:px-7">
                {item}
              </span>
              <span className="w-1 h-1 rounded-full bg-[#E10600]/60 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* Primary angled foreground ribbon */}
      <div
        className="relative -mt-7 sm:-mt-8 w-[106%] -ml-[3%] -rotate-[1.4deg] bg-[#0D0D10] border-y border-white/[0.12] py-3.5 sm:py-4 shadow-[0_12px_32px_rgba(0,0,0,0.65)] rr-ticker-wrap"
        style={{
          maskImage: 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)',
        }}
      >
        <div className="rr-ticker-track flex items-center">
          {primary.map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex items-center shrink-0">
              <span className="font-sans text-base sm:text-xl lg:text-2xl font-semibold tracking-[-0.02em] text-white px-5 sm:px-7">
                {item}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default MarqueeSection;
