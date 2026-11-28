import React from 'react';
import { Loader2 } from 'lucide-react';
import BrandLogo from './BrandLogo';

export const BrandLoadingScreen = ({ statusMessage = 'Loading...' }) => {
  return (
    <div className="min-h-screen w-full bg-app text-ink flex flex-col items-center justify-center select-none px-4">
      <div className="flex flex-col items-center gap-4">
        <BrandLogo showWordmark={false} iconSize={44} />
        <div className="flex items-center gap-2 text-sm text-ink-2">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{statusMessage}</span>
        </div>
      </div>
    </div>
  );
};

export default BrandLoadingScreen;
