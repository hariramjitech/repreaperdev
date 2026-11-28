import React, { useState } from 'react';
import { RotateCw, Info, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Beginner-friendly anatomical guide + backend query mapping.
 * All exercises are fetched dynamically from the backend API using `query`.
 */
export const MUSCLE_REGIONS = [
  {
    id: 'CHEST',
    label: 'Chest',
    aka: 'Pectorals (Pecs)',
    view: 'FRONT',
    query: { search: 'chest' },
    simpleExplain: 'The fan-shaped muscles across your upper front torso. They power any pushing motion away from your body.',
    dailyUse: 'Push-ups, bench press, opening heavy doors.',
    beginnerTip: 'Keep your shoulder blades squeezed back on the bench so your chest does the work, not your front shoulders.',
  },
  {
    id: 'SHOULDERS',
    label: 'Shoulders',
    aka: 'Deltoids (Front, Side, Rear)',
    view: 'FRONT',
    query: { search: 'shoulder' },
    simpleExplain: 'Three-part cap muscles wrapping the top of your arms. They lift your arms forward, out to the side, and overhead.',
    dailyUse: 'Overhead press, lateral raises, lifting bags onto high shelves.',
    beginnerTip: 'Don’t shrug your ears up — keep your neck relaxed and raise weights with control.',
  },
  {
    id: 'BICEPS',
    label: 'Biceps',
    aka: 'Biceps Brachii (Front Arm)',
    view: 'FRONT',
    query: { search: 'bicep' },
    simpleExplain: 'The two-headed muscle on the front of your upper arm that bends your elbow and rotates your palm upward.',
    dailyUse: 'Curls, chin-ups, carrying groceries.',
    beginnerTip: 'Keep your elbows pinned to your sides instead of swinging your back to lift the weight.',
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    aka: 'Wrist Flexors & Grip',
    view: 'FRONT',
    query: { search: 'forearm' },
    simpleExplain: 'The lower-arm muscles that control wrist stability and grip strength for every bar and dumbbell you hold.',
    dailyUse: 'Deadlifts, rows, farmer carries, opening jars.',
    beginnerTip: 'Strong grip unlocks heavier back and leg lifts — avoid strapping up on light warm-up sets.',
  },
  {
    id: 'CORE',
    label: 'Abs & Core',
    aka: 'Abdominals & Obliques',
    view: 'FRONT',
    query: { search: 'abs' },
    simpleExplain: 'The deep trunk muscles wrapping your midsection. They brace your spine and protect your lower back under load.',
    dailyUse: 'Planks, leg raises, bracing during squats and deadlifts.',
    beginnerTip: 'Think about tightening your stomach as if bracing for a light punch before every heavy rep.',
  },
  {
    id: 'QUADS',
    label: 'Quads',
    aka: 'Quadriceps (Front Thigh)',
    view: 'FRONT',
    query: { search: 'quad' },
    simpleExplain: 'Four powerful muscles on the front of your thigh that straighten your knee and drive you up from a squat.',
    dailyUse: 'Squats, leg press, lunges, climbing stairs.',
    beginnerTip: 'Push through your whole foot and keep your knees tracking in line with your toes.',
  },
  {
    id: 'CALVES',
    label: 'Calves',
    aka: 'Gastrocnemius & Soleus',
    view: 'BOTH',
    query: { search: 'calf' },
    simpleExplain: 'The muscles on the back of your lower leg that point your toes, stabilize your ankles, and power sprints or jumps.',
    dailyUse: 'Standing/seated calf raises, running, jumping.',
    beginnerTip: 'Pause for 1–2 seconds at the bottom stretch of every calf raise instead of bouncing.',
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    aka: 'Trapezius (Upper Neck/Back)',
    view: 'BACK',
    query: { search: 'traps' },
    simpleExplain: 'A diamond-shaped muscle from the base of your skull down your upper spine that elevates and stabilizes your shoulders.',
    dailyUse: 'Shrugs, deadlifts, farmer walks, posture support.',
    beginnerTip: 'Pull your shoulders straight up toward your ears without rolling them in circles.',
  },
  {
    id: 'BACK',
    label: 'Upper Back',
    aka: 'Rhomboids & Rear Delts',
    view: 'BACK',
    query: { search: 'back' },
    simpleExplain: 'The mid-upper back muscles between your shoulder blades. They pull your shoulders back for strong posture.',
    dailyUse: 'Barbell rows, cable rows, face pulls.',
    beginnerTip: 'Lead every row by driving your elbows back and squeezing your shoulder blades together.',
  },
  {
    id: 'LATS',
    label: 'Lats',
    aka: 'Latissimus Dorsi ("Wings")',
    view: 'BACK',
    query: { search: 'lats' },
    simpleExplain: 'The widest muscles in your back, creating the V-taper. They pull your arms down and back toward your hips.',
    dailyUse: 'Lat pulldowns, pull-ups, single-arm rows.',
    beginnerTip: 'Think of your hands as hooks and pull with your elbows down toward your pockets.',
  },
  {
    id: 'TRICEPS',
    label: 'Triceps',
    aka: 'Triceps Brachii (Back Arm)',
    view: 'BACK',
    query: { search: 'tricep' },
    simpleExplain: 'A three-headed muscle on the back of your upper arm — it actually makes up ~2/3 of your upper arm size and straightens your elbow.',
    dailyUse: 'Cable pushdowns, dips, skull crushers, locking out bench press.',
    beginnerTip: 'Lock your upper arm in place and only move at the elbow joint.',
  },
  {
    id: 'LOWER_BACK',
    label: 'Lower Back',
    aka: 'Erector Spinae',
    view: 'BACK',
    query: { search: 'deadlift' },
    simpleExplain: 'Twin muscular columns running along your spine that keep your torso upright and transfer power from legs to upper body.',
    dailyUse: 'Deadlifts, Romanian deadlifts, back extensions.',
    beginnerTip: 'Keep a neutral, flat spine — never round your lower back to reach the floor.',
  },
  {
    id: 'GLUTES',
    label: 'Glutes',
    aka: 'Gluteus Maximus & Medius',
    view: 'BACK',
    query: { search: 'glutes' },
    simpleExplain: 'The largest, strongest muscle group in your body. They extend your hips and stabilize your pelvis and knees.',
    dailyUse: 'Hip thrusts, squats, deadlifts, lunges.',
    beginnerTip: 'Squeeze your glutes at the top of squats and hip thrusts instead of overarching your lower back.',
  },
  {
    id: 'HAMSTRINGS',
    label: 'Hamstrings',
    aka: 'Back Thigh',
    view: 'BACK',
    query: { search: 'hamstring' },
    simpleExplain: 'Three muscles along the back of your thigh that bend your knee and hinge your hips back.',
    dailyUse: 'Romanian deadlifts, lying/seated leg curls, sprinting.',
    beginnerTip: 'Push your hips straight back with a slight knee bend to feel a deep stretch on the back of your legs.',
  },
];

export function getMuscleRegionById(id) {
  return MUSCLE_REGIONS.find((m) => m.id === id) || null;
}

function MuscleZone({ id, selectedId, onSelect, label, children }) {
  const isSelected = selectedId === id;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`Select ${label}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(id);
        }
      }}
      className="cursor-pointer group outline-none"
    >
      <g
        className={cn(
          'transition-all duration-150',
          isSelected
            ? 'fill-[#E10600] stroke-[#FF6B66]'
            : 'fill-[#26262E] stroke-[#3C3C46] group-hover:fill-[#E10600]/45 group-hover:stroke-[#E10600]'
        )}
        strokeWidth="1.4"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </g>
  );
}

export function InteractiveMuscleMap({
  selectedMuscleId,
  onSelectMuscle,
  compact = false,
  className,
}) {
  const [view, setView] = useState('FRONT');
  const selectedRegion = getMuscleRegionById(selectedMuscleId);

  const visibleChips = MUSCLE_REGIONS.filter(
    (m) => m.view === view || m.view === 'BOTH'
  );

  return (
    <div
      className={cn(
        'rounded-[14px] bg-gradient-to-b from-[#17171C] to-[#111114] border border-[#26262D] overflow-hidden',
        className
      )}
    >
      {/* Top Bar: View Toggle & Reset */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#222228] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#E10600]" />
          <span className="font-brand text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
            Tap a Muscle to Learn &amp; Train
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-[8px] bg-[#0C0C0F] border border-[#26262C]">
            <button
              type="button"
              onClick={() => setView('FRONT')}
              className={cn(
                'px-3 py-1.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                view === 'FRONT'
                  ? 'bg-[#E10600] text-white'
                  : 'text-neutral-400 hover:text-white'
              )}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setView('BACK')}
              className={cn(
                'px-3 py-1.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                view === 'BACK'
                  ? 'bg-[#E10600] text-white'
                  : 'text-neutral-400 hover:text-white'
              )}
            >
              Back
            </button>
          </div>

          {selectedMuscleId && (
            <button
              type="button"
              onClick={() => onSelectMuscle(null)}
              className="px-2.5 py-1.5 rounded-[7px] bg-[#1C1C22] hover:bg-[#26262E] border border-[#2E2E36] text-[11px] font-medium text-neutral-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>All</span>
            </button>
          )}
        </div>
      </div>

      <div className={cn('grid grid-cols-1 gap-5 p-4 sm:p-5', !compact && 'lg:grid-cols-12 items-center')}>
        {/* Interactive SVG Silhouette */}
        <div className={cn('flex flex-col items-center justify-center', !compact && 'lg:col-span-5')}>
          <div className="relative w-full max-w-[230px] mx-auto select-none">
            {view === 'FRONT' ? (
              <svg
                viewBox="0 0 220 420"
                className="w-full h-auto drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
                aria-label="Front human muscle diagram"
              >
                {/* Head & Neck Silhouette */}
                <circle cx="110" cy="30" r="18" className="fill-[#1B1B21] stroke-[#32323A]" strokeWidth="1.4" />
                <path d="M99 48 L121 48 L124 62 L96 62 Z" className="fill-[#1B1B21] stroke-[#32323A]" strokeWidth="1.2" />

                {/* Shoulders (Deltoids) */}
                <MuscleZone id="SHOULDERS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Shoulders (Deltoids)">
                  <path d="M94 62 C76 62 62 72 58 90 L72 95 C77 83 86 78 96 76 Z" />
                  <path d="M126 62 C144 62 158 72 162 90 L148 95 C143 83 134 78 124 76 Z" />
                </MuscleZone>

                {/* Chest (Pectorals) */}
                <MuscleZone id="CHEST" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Chest (Pectorals)">
                  <path d="M74 78 C86 74 100 76 108 82 L108 114 C94 116 78 110 72 96 Z" />
                  <path d="M146 78 C134 74 120 76 112 82 L112 114 C126 116 142 110 148 96 Z" />
                </MuscleZone>

                {/* Biceps */}
                <MuscleZone id="BICEPS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Biceps">
                  <path d="M58 94 L71 98 L68 142 L53 138 Z" />
                  <path d="M162 94 L149 98 L152 142 L167 138 Z" />
                </MuscleZone>

                {/* Forearms */}
                <MuscleZone id="FOREARMS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Forearms">
                  <path d="M52 144 L67 147 L60 198 L45 194 Z" />
                  <path d="M168 144 L153 147 L160 198 L175 194 Z" />
                </MuscleZone>

                {/* Abs & Core */}
                <MuscleZone id="CORE" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Abs and Core">
                  <rect x="88" y="118" width="20" height="18" rx="4" />
                  <rect x="112" y="118" width="20" height="18" rx="4" />
                  <rect x="88" y="140" width="20" height="18" rx="4" />
                  <rect x="112" y="140" width="20" height="18" rx="4" />
                  <rect x="90" y="162" width="18" height="22" rx="4" />
                  <rect x="112" y="162" width="18" height="22" rx="4" />
                  {/* Obliques */}
                  <path d="M74 114 L84 120 L84 178 L75 170 Z" />
                  <path d="M146 114 L136 120 L136 178 L145 170 Z" />
                </MuscleZone>

                {/* Hip/Pelvis connector */}
                <path d="M76 186 L144 186 L150 212 L114 218 L110 206 L106 218 L70 212 Z" className="fill-[#19191F] stroke-[#2D2D35]" strokeWidth="1.2" />

                {/* Quads */}
                <MuscleZone id="QUADS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Quadriceps (Front Thighs)">
                  <path d="M70 216 L105 220 L102 302 L76 298 Z" />
                  <path d="M150 216 L115 220 L118 302 L144 298 Z" />
                </MuscleZone>

                {/* Knees */}
                <circle cx="89" cy="312" r="9" className="fill-[#19191F] stroke-[#2E2E36]" strokeWidth="1.2" />
                <circle cx="131" cy="312" r="9" className="fill-[#19191F] stroke-[#2E2E36]" strokeWidth="1.2" />

                {/* Calves (Front view shin/outer calf) */}
                <MuscleZone id="CALVES" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Calves">
                  <path d="M77 324 L100 326 L96 388 L81 388 Z" />
                  <path d="M143 324 L120 326 L124 388 L139 388 Z" />
                </MuscleZone>
              </svg>
            ) : (
              <svg
                viewBox="0 0 220 420"
                className="w-full h-auto drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
                aria-label="Back human muscle diagram"
              >
                {/* Head */}
                <circle cx="110" cy="30" r="18" className="fill-[#1B1B21] stroke-[#32323A]" strokeWidth="1.4" />

                {/* Traps */}
                <MuscleZone id="TRAPS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Traps (Trapezius)">
                  <path d="M98 48 L122 48 L142 74 L110 92 L78 74 Z" />
                </MuscleZone>

                {/* Upper Back (Rhomboids / Rear Delts) */}
                <MuscleZone id="BACK" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Upper Back">
                  <path d="M62 76 L80 76 L108 94 L108 118 L74 110 Z" />
                  <path d="M158 76 L140 76 L112 94 L112 118 L146 110 Z" />
                </MuscleZone>

                {/* Lats */}
                <MuscleZone id="LATS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Lats (Latissimus Dorsi)">
                  <path d="M73 114 L108 122 L106 164 L82 154 Z" />
                  <path d="M147 114 L112 122 L114 164 L138 154 Z" />
                </MuscleZone>

                {/* Triceps */}
                <MuscleZone id="TRICEPS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Triceps">
                  <path d="M58 92 L71 96 L68 142 L53 138 Z" />
                  <path d="M162 92 L149 96 L152 142 L167 138 Z" />
                </MuscleZone>

                {/* Forearms (Back) */}
                <MuscleZone id="FOREARMS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Forearms">
                  <path d="M52 144 L67 147 L60 198 L45 194 Z" />
                  <path d="M168 144 L153 147 L160 198 L175 194 Z" />
                </MuscleZone>

                {/* Lower Back */}
                <MuscleZone id="LOWER_BACK" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Lower Back">
                  <path d="M86 158 L108 166 L108 190 L82 186 Z" />
                  <path d="M134 158 L112 166 L112 190 L138 186 Z" />
                </MuscleZone>

                {/* Glutes */}
                <MuscleZone id="GLUTES" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Glutes">
                  <path d="M74 190 L108 194 L108 232 C90 236 74 226 70 212 Z" />
                  <path d="M146 190 L112 194 L112 232 C130 236 146 226 150 212 Z" />
                </MuscleZone>

                {/* Hamstrings */}
                <MuscleZone id="HAMSTRINGS" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Hamstrings (Back Thighs)">
                  <path d="M73 234 L106 238 L102 306 L77 302 Z" />
                  <path d="M147 234 L114 238 L118 306 L143 302 Z" />
                </MuscleZone>

                {/* Calves (Back) */}
                <MuscleZone id="CALVES" selectedId={selectedMuscleId} onSelect={onSelectMuscle} label="Calves">
                  <path d="M77 316 C73 340 76 364 82 388 L96 388 C100 364 103 340 101 316 Z" />
                  <path d="M143 316 C147 340 144 364 138 388 L124 388 C120 364 117 340 119 316 Z" />
                </MuscleZone>
              </svg>
            )}
          </div>
        </div>

        {/* Right Side: Quick Muscle Chips + Beginner Knowledge Panel */}
        <div className={cn('space-y-4', !compact && 'lg:col-span-7')}>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              {view === 'FRONT' ? 'Front Body Muscles' : 'Back Body Muscles'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {visibleChips.map((m) => {
                const active = selectedMuscleId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMuscle(active ? null : m.id)}
                    className={cn(
                      'min-h-[36px] px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer border',
                      active
                        ? 'bg-[#E10600] text-white border-[#FF4D47]/40 shadow-[0_4px_12px_-3px_rgba(225,6,0,0.5)]'
                        : 'bg-[#0C0C0F] border-[#26262D] text-neutral-300 hover:text-white hover:border-[#3F3F48]'
                    )}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Educational Knowledge Card */}
          {selectedRegion ? (
            <div className="p-4 sm:p-5 rounded-[11px] bg-[#0D0D10] border border-[#E10600]/35 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF5752]">
                    Muscle Guide · {selectedRegion.aka}
                  </span>
                  <h3 className="font-brand text-base sm:text-lg font-bold text-white mt-0.5 uppercase">
                    {selectedRegion.label}
                  </h3>
                </div>
                <Info className="w-4 h-4 text-[#E10600] shrink-0 mt-1" />
              </div>

              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {selectedRegion.simpleExplain}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-[8px] bg-[#141418] border border-[#23232A]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    What It Powers
                  </span>
                  <p className="text-xs text-neutral-200 leading-relaxed">{selectedRegion.dailyUse}</p>
                </div>
                <div className="p-3 rounded-[8px] bg-[#141418] border border-[#23232A]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1 mb-1">
                    <Sparkles className="w-3 h-3" />
                    Beginner Form Tip
                  </span>
                  <p className="text-xs text-neutral-200 leading-relaxed">{selectedRegion.beginnerTip}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-[11px] bg-[#0D0D10] border border-[#23232A] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Info className="w-4 h-4 text-[#E10600]" />
                <span>New to the gym? Learn every muscle in 1 tap.</span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Most beginners only know biceps and triceps. Tap any zone on the Front or Back body diagram to learn what that muscle does, get a quick form tip, and list all matching exercises from the live database.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default InteractiveMuscleMap;
