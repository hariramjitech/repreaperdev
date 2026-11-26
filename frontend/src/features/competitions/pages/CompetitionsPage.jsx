import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { competitionService } from '../../../services/api';
import CreateCompetitionModal from '../components/CreateCompetitionModal';
import {
  Trophy,
  Shield,
  ArrowRight,
  AlertCircle,
  Lock,
  X,
  Plus,
} from 'lucide-react';

export const CompetitionsPage = () => {
  const navigate = useNavigate();
  const { role, profile } = useAuthContext();
  const [competitions, setCompetitions] = useState([]);
  const [activeTab, setActiveTab] = useState('ACTIVE'); // 'ALL' | 'ACTIVE' | 'UPCOMING' | 'COMPLETED'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create Modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Join Modal state
  const [selectedComp, setSelectedComp] = useState(null);
  const [passcode, setPasscode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinSuccess, setJoinSuccess] = useState(null);
  const [joinError, setJoinError] = useState(null);

  const isCoachOrOrganizer =
    role === 'COACH' ||
    profile?.isCoach ||
    role === 'ORGANIZER' ||
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN';

  useEffect(() => {
    async function fetchCompetitions() {
      try {
        setLoading(true);
        setError(null);
        const res = await competitionService.list();
        const compList = res?.data?.competitions || res?.competitions || res?.data;
        if (!Array.isArray(compList)) {
          throw new Error('Tournament data was not returned in the expected format.');
        }
        setCompetitions(compList);
      } catch (err) {
        setCompetitions([]);
        setError(err?.message || 'Failed to load tournament arena.');
      } finally {
        setLoading(false);
      }
    }
    fetchCompetitions();
  }, []);

  const filteredCompetitions = competitions.filter((comp) => {
    if (activeTab === 'ALL') return true;
    return comp.status === activeTab;
  });

  const handleJoinCompetition = async (e) => {
    e.preventDefault();
    if (!selectedComp) return;

    try {
      setJoining(true);
      setJoinError(null);
      await competitionService.join(selectedComp._id, passcode);
      setJoinSuccess('Successfully enrolled in tournament arena!');
      setTimeout(() => {
        setJoinSuccess(null);
        setSelectedComp(null);
        setPasscode('');
        navigate(`/competitions/${selectedComp._id}`);
      }, 1000);
    } catch (err) {
      setJoinError(err?.message || 'Unable to join this tournament.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Trophy className="w-5 h-5 text-[#E10600]" />
              <span className="text-xs uppercase tracking-wider text-[#E10600] font-semibold">
                Gym &amp; Open Competitions
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
              COMPETITION ARENA
            </h1>
            <p className="text-sm text-neutral-400 mt-1.5 max-w-xl leading-relaxed">
              Join open strength challenges or private gym events. Compete by DOTS relative strength or total volume.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {isCoachOrOrganizer && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-red-950/40 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Create Competition</span>
              </button>
            )}

            <button
              onClick={() => navigate('/leaderboards')}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Shield className="w-4 h-4 text-[#E10600]" />
              <span>Leaderboards</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex gap-2 sm:gap-3 border-b border-white/[0.08] overflow-x-auto scrollbar-none scroll-touch pb-0.5">
          {['ACTIVE', 'ALL', 'UPCOMING', 'COMPLETED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
                activeTab === tab
                  ? 'border-[#E10600] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              {tab === 'ACTIVE'
                ? 'Live Tournaments'
                : tab === 'ALL'
                ? 'All Arenas'
                : tab === 'UPCOMING'
                ? 'Upcoming'
                : 'Concluded'}
            </button>
          ))}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between text-xs sm:text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Competitions Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-[#141414] border border-white/[0.08] rounded-3xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-6 bg-white/10 rounded w-2/3" />
                <div className="h-4 bg-white/5 rounded w-full" />
                <div className="h-10 bg-white/5 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : filteredCompetitions.length === 0 ? (
          <div className="text-center py-16 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-md mx-auto shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-neutral-400 mb-4 shadow-lg">
              <Trophy className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold font-brand text-white">No Tournaments in this Category</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5 leading-relaxed">
              Switch to Live Tournaments to see active competitions currently accepting submissions.
            </p>
            <button
              onClick={() => setActiveTab('ACTIVE')}
              className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-red-950/50 active:scale-95"
            >
              Show Live Battles
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredCompetitions.map((comp) => {
              const isActive = comp.status === 'ACTIVE';
              const daysLeft = Math.max(
                0,
                Math.ceil((new Date(comp.endDate) - new Date()) / (1000 * 60 * 60 * 24))
              );

              return (
                <div
                  key={comp._id}
                  className="bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-all group shadow-xl"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-mono px-2.5 py-1 rounded-full uppercase font-bold tracking-wider ${
                          isActive
                            ? 'bg-red-950/60 border border-[#E10600] text-[#E10600]'
                            : comp.status === 'UPCOMING'
                            ? 'bg-amber-950/60 border border-amber-500 text-amber-400'
                            : 'bg-neutral-800 border border-white/10 text-neutral-400'
                        }`}
                      >
                        {isActive ? `• LIVE (${daysLeft}d left)` : comp.status}
                      </span>

                      {comp.isPrivate && (
                        <span className="flex items-center gap-1 text-[10px] font-mono text-neutral-400 bg-[#0B0B0B] border border-white/10 px-2 py-0.5 rounded-lg">
                          <Lock className="w-3 h-3 text-amber-400" />
                          <span>Private</span>
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg sm:text-xl font-bold font-brand text-white group-hover:text-[#E10600] transition-colors leading-snug mb-2">
                      {comp.name}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-neutral-400 line-clamp-2 mb-4 leading-relaxed">
                      {comp.description}
                    </p>

                    {/* Metrics Meta */}
                    <div className="space-y-2 bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5 mb-5 text-xs font-mono">
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Scoring:</span>
                        <span className="text-white font-bold">{comp.scoringType}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Combatants:</span>
                        <span className="text-white font-bold">{comp.participantCount || 0} Lifters</span>
                      </div>
                      <div className="flex justify-between items-center text-[#E10600]">
                        <span className="text-neutral-400">Prize Bounty:</span>
                        <span className="font-bold truncate max-w-[170px] text-right">
                          {comp.prizeDescription || 'Glory & XP Bounties'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action CTAs */}
                  <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 pt-2">
                    <button
                      onClick={() => navigate(`/competitions/${comp._id}`)}
                      className="w-full xs:flex-1 min-h-[44px] px-3 py-2 bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white transition-colors text-center cursor-pointer active:scale-95"
                    >
                      Podium & Rules
                    </button>
                    {isActive && (
                      <button
                        onClick={() => {
                          setJoinError(null);
                          setJoinSuccess(null);
                          setPasscode('');
                          setSelectedComp(comp);
                        }}
                        className="w-full xs:flex-1 min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 border border-red-500/30"
                      >
                        <span>Enter Arena</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Join Passcode Modal */}
      {selectedComp && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <form onSubmit={handleJoinCompetition} className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Enroll in Arena</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComp(null)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-base sm:text-lg font-bold text-white font-brand">{selectedComp.name}</h4>
              <p className="text-xs text-neutral-400 leading-relaxed">{selectedComp.description}</p>

              {selectedComp.isPrivate && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                    Tournament Passcode *
                  </label>
                  <input
                    type="password"
                    placeholder="Enter private gym passcode..."
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              )}

              {joinError && (
                <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-300 font-semibold text-center" role="alert">
                  {joinError}
                </div>
              )}

              {joinSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold text-center">
                  {joinSuccess}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setSelectedComp(null)}
                className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={joining}
                className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95"
              >
                {joining ? 'Signing Roster...' : 'Confirm Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Coach Forge Battle Arena Modal */}
      <CreateCompetitionModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultGym={profile?.gymAffiliation || ''}
        onSuccess={(newArena) => {
          if (newArena) {
            setCompetitions((prev) => [newArena, ...prev]);
            navigate(`/competitions/${newArena._id}`);
          }
        }}
      />
    </div>
  );
};

export default CompetitionsPage;
