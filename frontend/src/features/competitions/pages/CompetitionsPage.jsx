import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { competitionService } from '../../../services/api';
import CreateCompetitionModal from '../components/CreateCompetitionModal';
import { PageHeader, Tabs, Button, Card, EmptyState } from '../../../components/ui';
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
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);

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

  const tabItems = [
    { value: 'ACTIVE', label: 'Live Tournaments' },
    { value: 'ALL', label: 'All Arenas' },
    { value: 'UPCOMING', label: 'Upcoming' },
    { value: 'COMPLETED', label: 'Concluded' },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <PageHeader
          kicker="Gym & Open Competitions"
          icon={Trophy}
          title="Competition Arena"
          description="Join open strength challenges or private gym events. Compete by DOTS relative strength or total volume."
          actions={
            <>
              {isCoachOrOrganizer && (
                <Button onClick={() => setCreateModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Create competition</span>
                </Button>
              )}
              <Button variant="secondary" onClick={() => navigate('/leaderboards')}>
                <Shield className="w-4 h-4 text-[#E10600]" />
                <span>Leaderboards</span>
              </Button>
            </>
          }
        />

        <Tabs items={tabItems} value={activeTab} onChange={setActiveTab} />

        {error && (
          <div className="p-4 rounded-[10px] bg-red-950/30 border border-red-500/40 flex items-center justify-between text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="space-y-4 animate-pulse">
                <div className="h-6 bg-[#24242A] rounded w-2/3" />
                <div className="h-4 bg-[#24242A] rounded w-full" />
                <div className="h-10 bg-[#24242A] rounded-[8px] mt-4" />
              </Card>
            ))}
          </div>
        ) : filteredCompetitions.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No tournaments in this category"
            description="Switch to Live Tournaments to see active competitions currently accepting submissions."
            className="max-w-md mx-auto"
            action={
              <Button onClick={() => setActiveTab('ACTIVE')}>Show live tournaments</Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredCompetitions.map((comp) => {
              const isActive = comp.status === 'ACTIVE';
              const daysLeft = Math.max(
                0,
                Math.ceil((new Date(comp.endDate) - new Date()) / (1000 * 60 * 60 * 24))
              );

              return (
                <Card
                  key={comp._id}
                  interactive
                  accent={isActive}
                  className="flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-[5px] uppercase font-semibold tracking-wider border ${
                          isActive
                            ? 'bg-[#E10600]/15 border-[#E10600]/40 text-[#FF5752]'
                            : comp.status === 'UPCOMING'
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                            : 'bg-[#0D0D10] border-[#26262C] text-neutral-400'
                        }`}
                      >
                        {isActive ? `Live · ${daysLeft}d left` : comp.status}
                      </span>

                      {comp.isPrivate && (
                        <span className="flex items-center gap-1 text-[11px] font-medium text-neutral-300 bg-[#0D0D10] border border-[#26262C] px-2 py-0.5 rounded-[5px]">
                          <Lock className="w-3 h-3 text-amber-400" />
                          <span>Private</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-brand text-lg font-bold text-white group-hover:text-[#FF4D47] transition-colors leading-snug mb-2">
                      {comp.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-neutral-400 line-clamp-2 mb-4 leading-relaxed">
                      {comp.description}
                    </p>

                    <div className="space-y-2 bg-[#0C0C0E] border border-[#222228] rounded-[9px] p-3.5 mb-5 text-xs tabular-nums">
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Scoring</span>
                        <span className="text-white font-mono font-semibold">{comp.scoringType}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Combatants</span>
                        <span className="text-white font-mono font-semibold">{comp.participantCount || 0} Lifters</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-400">Prize</span>
                        <span className="font-semibold text-[#FF4D47] truncate max-w-[170px] text-right">
                          {comp.prizeDescription || 'Glory & XP Bounties'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 pt-2">
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/competitions/${comp._id}`)}
                      className="w-full xs:flex-1 text-xs"
                    >
                      Podium &amp; Rules
                    </Button>
                    {isActive && (
                      <Button
                        onClick={() => {
                          setJoinError(null);
                          setJoinSuccess(null);
                          setPasscode('');
                          setSelectedComp(comp);
                        }}
                        className="w-full xs:flex-1 text-xs"
                      >
                        <span>Enter arena</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Join Passcode Modal */}
      {selectedComp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleJoinCompetition}
            className="relative overflow-hidden bg-gradient-to-b from-[#1C1C21] to-[#121215] border border-[#2C2C34] rounded-[14px] w-full max-w-md p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch"
          >
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-transparent" />
            <div className="flex items-center justify-between border-b border-[#24242A] pb-3.5">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#E10600]" />
                <h3 className="font-brand text-base font-bold text-white uppercase">Enroll in Arena</h3>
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
                    className="w-full min-h-[44px] bg-[#0C0C0E] border border-[#28282E] rounded-[8px] px-4 text-sm text-white focus:outline-none focus:border-[#E10600]"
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

            <div className="flex gap-3 pt-3 border-t border-[#24242A]">
              <Button type="button" variant="secondary" onClick={() => setSelectedComp(null)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" loading={joining} className="flex-1">
                Confirm entry
              </Button>
            </div>
          </form>
        </div>
      )}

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
