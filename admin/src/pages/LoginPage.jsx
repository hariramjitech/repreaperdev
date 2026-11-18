import React from 'react';
import { ExternalLink, Terminal } from 'lucide-react';
import { SignIn } from '@clerk/react';

export const LoginPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#08090a] text-zinc-100 font-sans selection:bg-red-600/30">
      <div className="w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-950 border border-red-500/40 shadow-2xl shadow-red-600/30 mb-2">
            <span className="font-brand font-black text-white text-2xl tracking-tighter">RR</span>
          </div>
          <h1 className="text-2xl font-black font-brand tracking-wider text-white">
            REPREAPER // COMMAND
          </h1>
          <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
            Autonomous Admin & Governance Console
          </p>
        </div>

        {/* Login Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#11141a] border border-zinc-800 shadow-2xl shadow-black space-y-6">
          <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 space-y-1 font-mono">
            <div className="text-red-400 font-bold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> SECURE_CLEARANCE_REQUIRED
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Sign in with the configured administrator email. Other accounts need an ADMIN or SUPER_ADMIN role to enter this console.
            </p>
          </div>

          <SignIn
            routing="hash"
            fallbackRedirectUrl="/"
            withSignUp={false}
            appearance={{
              variables: {
                colorPrimary: '#e10600',
                colorBackground: '#11141a',
                colorText: '#f4f4f5',
                colorInputBackground: '#08090a',
                colorInputText: '#f4f4f5',
                borderRadius: '0.75rem',
              },
            }}
          />

          <div className="pt-4 border-t border-zinc-800/80 text-center text-[11px] text-zinc-500">
            <span>RepReaper Platform Engine • </span>
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="text-zinc-400 hover:text-white inline-flex items-center gap-1"
            >
              Main App (:5173) <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
