import React from 'react';

export const BrandLoadingScreen = ({ statusMessage = 'Loading workspace...' }) => {
  return (
    <div className="min-h-screen w-full bg-[#0B0B0B] flex flex-col items-center justify-center relative overflow-hidden select-none px-4">
      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-6 p-4 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E]">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper Emblem"
            width="64"
            height="64"
            className="w-16 h-16 object-contain"
          />
        </div>

        <h2 className="font-brand text-xl tracking-[0.2em] text-white uppercase font-bold mb-3">
          RepReaper
        </h2>

        <div className="flex items-center gap-2.5 text-xs text-neutral-400 font-medium tracking-wider uppercase">
          <span className="inline-block w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
          <span>{statusMessage}</span>
        </div>
      </div>
    </div>
  );
};

export default BrandLoadingScreen;
