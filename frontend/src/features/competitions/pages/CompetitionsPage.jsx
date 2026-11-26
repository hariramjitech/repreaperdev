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
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Hero */}
        <div className="border-b border-[#2E2E2E] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-4 h-4 text-[#E10600]" />
              <span className="text-xs uppercase tracking-wider text-[#E10600] font-semibold">
                Gym &amp; Open Competitions
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-bold text-white tracking-tight uppercase">
              Competition Arena
            </h1>
            <p className="text-sm text-neutral-400 mt-1.5 max-w-xl leading-relaxed">
              Join open strength challenges or private gym events. Compete by DOTS relative strength or total volume.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isCoachOrOrganizer && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-[8px] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create competition</span>
              </button>
            )}

            <button
              onClick={() => navigate('/leaderboards')}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#1F1F1F] hover:bg-[#292929] text-white border border-[#2E2E2E] rounded-[8px] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#E10600]" />
              <span>Leaderboards</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex gap-2 border-b border-[#2E2E2E] overflow-x-auto no-scrollbar">
          {['ACTIVE', 'ALL', 'UPCOMING', 'COMPLETED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-px transition-colors shrink-0 cursor-pointer ${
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
          <div className="p-4 rounded-[8px] bg-red-950/30 border border-red-500/40 flex items-center justify-between text-sm text-red-200">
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
                className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-6 space-y-4 animate-pulse"
              >
                <div className="h-6 bg-[#262626] rounded w-2/3" />
                <div className="h-4 bg-[#262626] rounded w-full" />
                <div className="h-10 bg-[#262626] rounded-[8px] mt-4" />
              </div>
            ))}
          </div>
        ) : filteredCompetitions.length === 0 ? (
          <div className="text-center py-14 bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-8 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] mx-auto flex items-center justify-center text-neutral-400 mb-4">
              <Trophy className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">No tournaments in this category</h3>
            <p className="text-sm text-neutral-400 mt-1.5 mb-5 leading-relaxed">
              Switch to Live Tournaments to see active competitions currently accepting submissions.
            </p>
            <button
              onClick={() => setActiveTab('ACTIVE')}
              className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-sm font-semibold rounded-[8px] transition-colors cursor-pointer"
            >
              Show live tournaments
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
                  className="bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#424242] rounded-[12px] p-5 sm:p-6 flex flex-col justify-between transition-colors group"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-[4px] uppercase font-semibold tracking-wider border ${
                          isActive
                            ? 'bg-[#E10600]/15 border-[#E10600]/40 text-[#FF4D47]'
                            : comp.status === 'UPCOMING'
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                            : 'bg-[#0B0B0B] border-[#2E2E2E] text-neutral-400'
                        }`}
                      >
                        {isActive ? `Live · ${daysLeft}d left` : comp.status}
                      </span>

                      {comp.isPrivate && (
                        <span className="flex items-center gap-1 text-[11px] font-medium text-neutral-300 bg-[#0B0B0B] border border-[#2E2E2E] px-2 py-0.5 rounded-[4px]">
                          <Lock className="w-3 h-3 text-amber-400" />
                          <span>Private</span>
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold text-white group-hover:text-[#E10600] transition-colors leading-snug mb-2">
                      {comp.name}
                    </h3>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-neutral-400 line-clamp-2 mb-4 leading-relaxed">
                      {comp.description}
                    </p>

                    {/* Metrics Meta */}
                    <div className="space-y-2 bg-[#0B0B0B] border border-[#2E2E2E] rounded-[8px] p-3.5 mb-5 text-xs tabular-nums">
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Scoring</span>
                        <span className="text-white font-semibold">{comp.scoringType}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Combatants</span>
                        <span className="text-white font-semibold">{comp.participantCount || 0} Lifters</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Prize</span>
                        <span className="font-semibold text-[#FF4D47] truncate max-w-[170px] text-right">
                          {comp.prizeDescription || 'Glory & XP Bounties'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action CTAs */}
                  <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 pt-2">
                    <button
                      onClick={() => navigate(`/competitions/${comp._id}`)}
                      className="w-full xs:flex-1 min-h-[44px] px-3 py-2 bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] rounded-[8px] text-xs font-semibold text-white transition-colors text-center cursor-pointer"
                    >
                      Podium &amp; Rules
                    </button>
                    {isActive && (
                      <button
                        onClick={() => {
                          setJoinError(null);
                          setJoinSuccess(null);
                          setPasscode('');
                          setSelectedComp(comp);
                        }}
                        className="w-full xs:flex-1 min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C40500] text-white rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>Enter arena</span>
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleJoinCompetition} className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] w-full max-w-md p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-3.5">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white">Enroll in Arena</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComp(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-[8px] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-lg font-bold text-white">{selectedComp.name}</h4>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">{selectedComp.description}</p>

              {selectedComp.isPrivate && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300 block">
                    Tournament Passcode *
                  </label>
                  <input
                    type="password"
                    placeholder="Enter private gym passcode..."
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#2E2E2E] rounded-[8px] px-4 text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              )}

              {joinError && (
                <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-[8px] text-xs text-red-300 font-semibold text-center" role="alert">
                  {joinError}
                </div>
              )}

              {joinSuccess && (
                <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-[8px] text-xs text-emerald-300 font-semibold text-center">
                  {joinSuccess}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-3 border-t border-[#2E2E2E]">
              <button
                type="button"
                onClick={() => setSelectedComp(null)}
                className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] rounded-[8px] text-sm font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={joining}
                className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-[8px] text-sm font-semibold cursor-pointer"
              >
                {joining ? 'Joining...' : 'Confirm entry'}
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
