import React from 'react';

const TICKER_ITEMS = [
  'SQUAT',
  'BENCH',
  'DEADLIFT',
  'PROGRESSIVE OVERLOAD',
  'PR',
  'STRENGTH',
  'DISCIPLINE',
];

export function MarqueeSection() {
  const repeated = [...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <section
      aria-label="Training principles ticker"
      className="w-full bg-[#0B0B0D] border-b border-white/[0.08] py-4 overflow-hidden rr-ticker-wrap select-none"
    >
      <div className="rr-ticker-track flex items-center">
        {repeated.map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center shrink-0">
            <span className="font-editorial text-xl sm:text-3xl lg:text-4xl tracking-[0.05em] text-white/85 px-5 sm:px-7">
              {item}
            </span>
            <span className="font-editorial text-xl sm:text-3xl lg:text-4xl text-[#E10600]">
              /
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default MarqueeSection;
