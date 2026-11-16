import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import { Flame, Trophy, Shield, LogOut, User } from 'lucide-react';

export const Navbar = () => {
  const { isSignedIn, rank, level, xp, backendUser, signOut } = useAuthContext();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 w-full bg-[#090A0F]/85 backdrop-blur-md border-b border-[#23293B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper"
            className="w-9 h-9 object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_0_10px_rgba(230,57,70,0.5)]"
          />
          <span className="font-brand text-xl font-black tracking-widest text-[#F8FAFC]">
            REP<span className="text-[#E63946]">REAPER</span>
          </span>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
          {isSignedIn && (
            <Link to="/dashboard" className="hover:text-[#E63946] transition-colors flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#E63946]" />
              Dashboard
            </Link>
          )}
          <a href="#leaderboard" onClick={(e) => { e.preventDefault(); if (isSignedIn) navigate('/dashboard'); else navigate('/login'); }} className="hover:text-[#E63946] transition-colors flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#FFD166]" />
            Leaderboards
          </a>
          <a href="#competitions" onClick={(e) => { e.preventDefault(); if (isSignedIn) navigate('/dashboard'); else navigate('/login'); }} className="hover:text-[#E63946] transition-colors flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#00F5D4]" />
            Arena
          </a>
        </nav>

        {/* Right Section: Auth State */}
        <div className="flex items-center gap-4">
          {isSignedIn ? (
            <div className="flex items-center gap-3.5">
              {/* Reaper Rank Pill */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#12151F] border border-[#23293B]">
                <span className="w-2 h-2 rounded-full bg-[#00F5D4] animate-pulse" />
                <span className="text-xs font-brand tracking-wider font-bold text-[#FFD166]">
                  {rank}
                </span>
                <span className="text-[11px] font-mono text-[#94A3B8]">
                  LVL {level}
                </span>
              </div>

              {/* Clerk User Button */}
              <div className="flex items-center gap-2">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-9 h-9 border border-[#E63946]/50',
                    },
                  }}
                />
                <button
                  onClick={signOut}
                  title="Sign Out"
                  className="p-2 text-[#94A3B8] hover:text-[#E63946] hover:bg-[#12151F] rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F8FAFC] hover:text-[#E63946] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 bg-[#E63946] hover:bg-[#D12735] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-all shadow-md shadow-red-900/30"
              >
                Join Arena
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
