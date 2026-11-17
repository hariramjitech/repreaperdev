import React from 'react';
import { ShieldCheck, Lock, Terminal, ArrowRight, ExternalLink } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export const LoginPage = () => {
  const { openSignIn } = useAdminAuth();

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
              This terminal is strictly isolated for system administrators holding ADMIN or SUPER_ADMIN authorization tokens.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={openSignIn}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-extrabold text-xs uppercase tracking-wider transition-all shadow-xl shadow-red-600/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Sign In to Command Console
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>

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
