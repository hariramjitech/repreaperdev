import React from 'react';
import { ExternalLink, Terminal } from 'lucide-react';
import { SignIn } from '@clerk/react';
import { ATHLETE_APP_URL } from '../config/env';
import { getAdminClerkAppearance } from '../styles/themeTokens';

export const LoginPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian text-zinc-100 font-sans selection:bg-red-600/30">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 mb-2">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper"
              className="w-8 h-8 object-contain"
              style={{ clipPath: 'inset(0 0 11.2% 0)' }}
            />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-white">
            REPREAPER // COMMAND
          </h1>
          <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
            Autonomous Admin &amp; Governance Console
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-obsidian-auth border border-zinc-800 shadow-2xl shadow-black space-y-6">
          <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 space-y-1 font-mono">
            <div className="text-red-400 font-bold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> Admin Sign In
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Sign in with the configured administrator email. Other accounts need an ADMIN or SUPER_ADMIN role to enter this console.
            </p>
          </div>

          <SignIn
            routing="hash"
            fallbackRedirectUrl="/"
            withSignUp={false}
            appearance={getAdminClerkAppearance()}
          />

          <div className="pt-4 border-t border-zinc-800/80 text-center text-[11px] text-zinc-500">
            <span>RepReaper Platform Engine • </span>
            <a
              href={ATHLETE_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-zinc-400 hover:text-white inline-flex items-center gap-1"
            >
              Main App <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
