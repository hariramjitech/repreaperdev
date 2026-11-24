import React from 'react';

export const BrandLoadingScreen = ({ statusMessage = 'Forging Iron...' }) => {
  return (
    <div className="min-h-screen w-full bg-[#090A0F] flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Background radial crimson aura */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] pointer-events-none bg-[radial-gradient(circle,rgba(230,57,70,0.08),transparent_70%)]" />

      {/* Brand Icon with Pulsing Effect */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-[#E63946]/30 rounded-2xl blur-xl animate-pulse" />
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper Emblem"
            width="80"
            height="80"
            className="w-20 h-20 relative z-10 animate-bounce duration-1000 object-contain drop-shadow-[0_0_20px_rgba(230,57,70,0.5)]"
          />
        </div>

        {/* Brand Display Word */}
        <h2 className="font-brand text-2xl tracking-[0.25em] text-[#F8FAFC] uppercase font-bold mb-2">
          RepReaper
        </h2>

        {/* Animated Status Message */}
        <div className="flex items-center gap-2 text-sm text-[#94A3B8] tracking-widest uppercase font-mono">
          <span className="inline-block w-2 h-2 rounded-full bg-[#E63946] animate-ping" />
          <span>{statusMessage}</span>
        </div>
      </div>
    </div>
  );
};

export default BrandLoadingScreen;
