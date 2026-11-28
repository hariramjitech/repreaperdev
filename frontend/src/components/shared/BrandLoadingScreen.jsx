import React from 'react';

export const BrandLoadingScreen = ({ statusMessage = 'Loading workspace...' }) => {
  return (
    <div className="min-h-screen w-full bg-[#0B0B0B] flex flex-col items-center justify-center relative overflow-hidden select-none px-4">
      <div className="absolute inset-0 rr-grid-bg opacity-40 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full bg-[radial-gradient(circle,rgba(225,6,0,0.12),transparent_70%)] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-6 p-4 rounded-[14px] bg-gradient-to-b from-[#1B1B20] to-[#121215] border border-[#2A2A32] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_40px_-12px_rgba(0,0,0,0.85)]">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper Emblem"
            width="64"
            height="64"
            className="w-14 h-14 object-contain"
          />
        </div>

        <h2 className="font-brand text-lg tracking-wider uppercase text-white font-bold mb-2">
          RepReaper
        </h2>

        <div className="flex items-center gap-2 text-xs text-neutral-400 font-medium">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E10600] animate-pulse" />
          <span>{statusMessage}</span>
        </div>
      </div>
    </div>
  );
};

export default BrandLoadingScreen;
