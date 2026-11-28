import React, { useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut, Layers } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Anatomical muscle regions: sub-muscles present, plain-English function,
 * zoom target on the 3D SVG, and backend API query parameters.
 */
export const MUSCLE_REGIONS = [
  {
    id: 'CHEST',
    label: 'Chest',
    aka: 'Pectorals',
    view: 'FRONT',
    zoom: { scale: 2.05, origin: '50% 24%' },
    query: { search: 'chest' },
    subMuscles: [
      { name: 'Clavicular Head (Upper Chest)', role: 'Lifts arm up & inward (incline presses)' },
      { name: 'Sternal Head (Mid & Lower Chest)', role: 'Pushes weight forward & together (flat bench, dips)' },
      { name: 'Pectoralis Minor', role: 'Stabilizes shoulder blade under the pecs' },
    ],
    simpleExplain: 'Drives every pushing movement away from your torso.',
    beginnerTip: 'Squeeze shoulder blades back into the bench so your chest takes the load, not your front shoulders.',
  },
  {
    id: 'SHOULDERS',
    label: 'Shoulders',
    aka: 'Deltoids',
    view: 'FRONT',
    zoom: { scale: 2.0, origin: '50% 20%' },
    query: { search: 'shoulder' },
    subMuscles: [
      { name: 'Anterior (Front) Delt', role: 'Raises arm forward & assists pressing' },
      { name: 'Lateral (Side) Delt', role: 'Lifts arm out to the side — builds shoulder width' },
      { name: 'Posterior (Rear) Delt', role: 'Pulls arm back & balances posture' },
    ],
    simpleExplain: 'Three-part cap wrapping the shoulder joint for overhead and lateral strength.',
    beginnerTip: 'Keep your neck relaxed and raise weights with control instead of shrugging.',
  },
  {
    id: 'BICEPS',
    label: 'Biceps',
    aka: 'Front Upper Arm',
    view: 'FRONT',
    zoom: { scale: 2.25, origin: '24% 28%' },
    query: { search: 'bicep' },
    subMuscles: [
      { name: 'Biceps Brachii (Long Head)', role: 'Outer sweep & arm peak; supinates forearm' },
      { name: 'Biceps Brachii (Short Head)', role: 'Inner thickness; flexes elbow' },
      { name: 'Brachialis', role: 'Sits underneath the bicep — pushes arm size up (hammer curls)' },
    ],
    simpleExplain: 'Bends your elbow and rotates your palm upward on curls and chin-ups.',
    beginnerTip: 'Pin your elbows to your ribs — swinging your back steals work from the biceps.',
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    aka: 'Grip & Wrists',
    view: 'FRONT',
    zoom: { scale: 2.1, origin: '20% 42%' },
    query: { search: 'forearm' },
    subMuscles: [
      { name: 'Brachioradialis', role: 'Thick upper forearm muscle; works hard on hammer curls' },
      { name: 'Wrist Flexors', role: 'Closes fingers around the bar for heavy grip' },
      { name: 'Wrist Extensors', role: 'Stabilizes wrist during presses and curls' },
    ],
    simpleExplain: 'Controls grip strength so you can hold heavy barbells and dumbbells.',
    beginnerTip: 'Skip lifting straps on warm-up sets so your grip builds naturally.',
  },
  {
    id: 'CORE',
    label: 'Abs & Core',
    aka: 'Abdominals & Obliques',
    view: 'FRONT',
    zoom: { scale: 2.05, origin: '50% 37%' },
    query: { search: 'abs' },
    subMuscles: [
      { name: 'Rectus Abdominis', role: 'Six-pack wall; flexes spine forward' },
      { name: 'External & Internal Obliques', role: 'Side torso; resists twisting and bends sideways' },
      { name: 'Transverse Abdominis', role: 'Deep belt that braces your spine on squats & deadlifts' },
    ],
    simpleExplain: 'Braces your spine and transfers force between lower and upper body.',
    beginnerTip: 'Tighten your stomach like bracing for a punch before every heavy rep.',
  },
  {
    id: 'QUADS',
    label: 'Quads',
    aka: 'Front Thighs',
    view: 'FRONT',
    zoom: { scale: 1.9, origin: '50% 62%' },
    query: { search: 'quad' },
    subMuscles: [
      { name: 'Rectus Femoris', role: 'Center thigh; straightens knee & flexes hip' },
      { name: 'Vastus Lateralis', role: 'Outer thigh sweep' },
      { name: 'Vastus Medialis (VMO)', role: 'Teardrop muscle above inner knee; locks knee out' },
      { name: 'Vastus Intermedius', role: 'Deep central quad power' },
    ],
    simpleExplain: 'Four muscles on the front thigh that drive you up out of squats and lunges.',
    beginnerTip: 'Push through your whole foot and keep knees tracking over your toes.',
  },
  {
    id: 'CALVES',
    label: 'Calves',
    aka: 'Lower Leg',
    view: 'BOTH',
    zoom: { scale: 2.1, origin: '50% 85%' },
    query: { search: 'calf' },
    subMuscles: [
      { name: 'Gastrocnemius (Medial & Lateral)', role: 'Upper diamond calf; works best with straight knees' },
      { name: 'Soleus', role: 'Deep flat calf underneath; works best on seated calf raises' },
      { name: 'Tibialis Anterior', role: 'Front shin stabilizer' },
    ],
    simpleExplain: 'Points your toes, stabilizes your ankles, and powers running and jumping.',
    beginnerTip: 'Pause 1–2 seconds at the bottom stretch of every rep instead of bouncing.',
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    aka: 'Trapezius',
    view: 'BACK',
    zoom: { scale: 2.15, origin: '50% 17%' },
    query: { search: 'traps' },
    subMuscles: [
      { name: 'Upper Traps', role: 'Elevates shoulders (shrugs, deadlift lockout)' },
      { name: 'Middle Traps', role: 'Pulls shoulder blades together (rows)' },
      { name: 'Lower Traps', role: 'Pulls shoulder blades down for healthy overhead pressing' },
    ],
    simpleExplain: 'Diamond-shaped muscle from neck to mid-back that stabilizes your shoulders.',
    beginnerTip: 'Pull shoulders straight up toward your ears on shrugs — never roll them.',
  },
  {
    id: 'BACK',
    label: 'Upper Back',
    aka: 'Rhomboids & Rear Delts',
    view: 'BACK',
    zoom: { scale: 2.05, origin: '50% 25%' },
    query: { search: 'back' },
    subMuscles: [
      { name: 'Rhomboids (Major & Minor)', role: 'Squeezes shoulder blades together' },
      { name: 'Rear Deltoids', role: 'Back of the shoulder; pulls elbows wide' },
      { name: 'Infraspinatus & Teres Major', role: 'Rotator cuff & upper back tie-in' },
    ],
    simpleExplain: 'Builds back thickness and keeps your shoulders pulled back into strong posture.',
    beginnerTip: 'Drive your elbows back and squeeze your shoulder blades together on every row.',
  },
  {
    id: 'LATS',
    label: 'Lats',
    aka: 'Latissimus Dorsi',
    view: 'BACK',
    zoom: { scale: 2.0, origin: '50% 34%' },
    query: { search: 'lats' },
    subMuscles: [
      { name: 'Upper / Outer Lats', role: 'Creates width; pulled on wide-grip pulldowns & pull-ups' },
      { name: 'Lower Lats', role: 'Ties into lower back; hit hard on close-grip rows & pullovers' },
      { name: 'Teres Major', role: 'Helper muscle above the lat that widens upper back' },
    ],
    simpleExplain: 'Widest back muscles — they pull your arms down and back toward your hips.',
    beginnerTip: 'Think of your hands as hooks and pull your elbows down toward your pockets.',
  },
  {
    id: 'TRICEPS',
    label: 'Triceps',
    aka: 'Back Upper Arm',
    view: 'BACK',
    zoom: { scale: 2.25, origin: '24% 28%' },
    query: { search: 'tricep' },
    subMuscles: [
      { name: 'Long Head', role: 'Largest head on the inner/back arm (overhead extensions)' },
      { name: 'Lateral Head', role: 'Outer horseshoe shape (pushdowns, dips)' },
      { name: 'Medial Head', role: 'Deep head near elbow; locks out heavy presses' },
    ],
    simpleExplain: 'Makes up ~2/3 of your upper arm size and straightens your elbow on every press.',
    beginnerTip: 'Keep your upper arms locked at your sides so only your elbows hinge.',
  },
  {
    id: 'LOWER_BACK',
    label: 'Lower Back',
    aka: 'Spinal Erectors',
    view: 'BACK',
    zoom: { scale: 2.1, origin: '50% 42%' },
    query: { search: 'deadlift' },
    subMuscles: [
      { name: 'Erector Spinae (Iliocostalis & Longissimus)', role: 'Twin columns that keep your spine upright under load' },
      { name: 'Multifidus', role: 'Deep stabilizers between each vertebra' },
    ],
    simpleExplain: 'Supports your spine and transfers leg drive on deadlifts and squats.',
    beginnerTip: 'Keep a flat, neutral back — never round your lower spine to reach the floor.',
  },
  {
    id: 'GLUTES',
    label: 'Glutes',
    aka: 'Gluteus Maximus & Medius',
    view: 'BACK',
    zoom: { scale: 2.0, origin: '50% 51%' },
    query: { search: 'glutes' },
    subMuscles: [
      { name: 'Gluteus Maximus', role: 'Largest muscle in the body; drives hip extension (hip thrusts, squats)' },
      { name: 'Gluteus Medius', role: 'Upper/outer glute; keeps knees from caving inward' },
      { name: 'Gluteus Minimus', role: 'Deep hip stabilizer for single-leg balance' },
    ],
    simpleExplain: 'Powerhouse hip extensors that drive squats, deadlifts, and sprinting.',
    beginnerTip: 'Squeeze your glutes at the top of thrusts and squats instead of arching your lower back.',
  },
  {
    id: 'HAMSTRINGS',
    label: 'Hamstrings',
    aka: 'Back Thighs',
    view: 'BACK',
    zoom: { scale: 1.9, origin: '50% 64%' },
    query: { search: 'hamstring' },
    subMuscles: [
      { name: 'Biceps Femoris', role: 'Outer back thigh; bends knee & extends hip' },
      { name: 'Semitendinosus', role: 'Inner-center back thigh' },
      { name: 'Semimembranosus', role: 'Deep inner hamstring stabilizer' },
    ],
    simpleExplain: 'Three muscles on the back thigh that hinge your hips and curl your knees.',
    beginnerTip: 'Push hips straight back with slightly soft knees on RDLs until you feel a stretch.',
  },
];

export function getMuscleRegionById(id) {
  return MUSCLE_REGIONS.find((m) => m.id === id) || null;
}

function MuscleZone({ id, selectedId, hasSelection, onSelect, label, children }) {
  const isSelected = selectedId === id;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`Select ${label}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(isSelected ? null : id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(isSelected ? null : id);
        }
      }}
      className="cursor-pointer group outline-none"
      style={{
        opacity: hasSelection && !isSelected ? 0.38 : 1,
        transition: 'opacity 250ms ease',
      }}
    >
      <g
        fill={isSelected ? 'url(#rr-muscle-active-3d)' : 'url(#rr-muscle-3d)'}
        stroke={isSelected ? '#FF6B66' : '#3E3E4A'}
        strokeWidth={isSelected ? '1.6' : '1.15'}
        strokeLinejoin="round"
        filter={isSelected ? 'url(#rr-glow-red)' : 'url(#rr-depth-shadow)'}
        className="transition-all duration-150 group-hover:stroke-[#E10600] group-hover:brightness-125"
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
  const [zoomEnabled, setZoomEnabled] = useState(true);
  const selectedRegion = getMuscleRegionById(selectedMuscleId);

  const handleSelect = (id) => {
    if (id) {
      const region = getMuscleRegionById(id);
      if (region && region.view !== 'BOTH' && region.view !== view) {
        setView(region.view);
      }
    }
    onSelectMuscle(id);
  };

  const visibleChips = MUSCLE_REGIONS.filter(
    (m) => m.view === view || m.view === 'BOTH'
  );

  const activeZoom =
    zoomEnabled && selectedRegion
      ? {
          transform: `scale(${selectedRegion.zoom.scale})`,
          transformOrigin: selectedRegion.zoom.origin,
        }
      : {
          transform: 'scale(1)',
          transformOrigin: '50% 50%',
        };

  return (
    <div
      className={cn(
        'rounded-[14px] bg-gradient-to-b from-[#17171C] to-[#101013] border border-[#26262D] overflow-hidden',
        className
      )}
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#222228] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#E10600]" />
          <span className="font-brand text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
            Body Map
          </span>
          {selectedRegion && (
            <span className="text-[11px] font-mono text-[#FF5752] px-2 py-0.5 rounded bg-[#E10600]/12 border border-[#E10600]/30">
              {selectedRegion.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedRegion && (
            <button
              type="button"
              onClick={() => setZoomEnabled((z) => !z)}
              className="px-2.5 py-1.5 rounded-[7px] bg-[#16161B] hover:bg-[#22222A] border border-[#2A2A32] text-[11px] font-semibold text-neutral-300 hover:text-white flex items-center gap-1 cursor-pointer"
              title={zoomEnabled ? 'Show full body' : 'Zoom to muscle'}
            >
              {zoomEnabled ? <ZoomOut className="w-3.5 h-3.5 text-[#E10600]" /> : <ZoomIn className="w-3.5 h-3.5 text-[#E10600]" />}
              <span>{zoomEnabled ? 'Full Body' : 'Zoom In'}</span>
            </button>
          )}

          <div className="inline-flex p-0.5 rounded-[8px] bg-[#0C0C0F] border border-[#26262C]">
            <button
              type="button"
              onClick={() => setView('FRONT')}
              className={cn(
                'px-3 py-1.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                view === 'FRONT' ? 'bg-[#E10600] text-white' : 'text-neutral-400 hover:text-white'
              )}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setView('BACK')}
              className={cn(
                'px-3 py-1.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer',
                view === 'BACK' ? 'bg-[#E10600] text-white' : 'text-neutral-400 hover:text-white'
              )}
            >
              Back
            </button>
          </div>

          {selectedMuscleId && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="px-2.5 py-1.5 rounded-[7px] bg-[#1C1C22] hover:bg-[#26262E] border border-[#2E2E36] text-[11px] font-medium text-neutral-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className={cn('grid grid-cols-1 gap-5 p-4 sm:p-5', !compact && 'lg:grid-cols-12 items-start')}>
        {/* 3D-Shaded Interactive Anatomical Viewport */}
        <div className={cn('flex flex-col items-center justify-center', !compact && 'lg:col-span-5')}>
          <div className="relative w-full max-w-[270px] h-[360px] sm:h-[400px] mx-auto rounded-[12px] bg-[radial-gradient(ellipse_at_center,#1C1C24_0%,#0B0B0E_75%)] border border-[#24242C] overflow-hidden select-none flex items-center justify-center">
            {/* Subtle 3D Studio Floor Ring */}
            <div className="absolute bottom-3 w-36 h-4 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(225,6,0,0.22),transparent_70%)] pointer-events-none" />

            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-500 ease-out"
              style={activeZoom}
            >
              <svg
                viewBox="0 0 240 440"
                className="h-[94%] w-auto"
                aria-label={view === 'FRONT' ? 'Front 3D muscle diagram' : 'Back 3D muscle diagram'}
              >
                <defs>
                  {/* 3D Body Shell Shading */}
                  <linearGradient id="rr-skin-3d" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#141418" />
                    <stop offset="35%" stopColor="#26262F" />
                    <stop offset="65%" stopColor="#1D1D24" />
                    <stop offset="100%" stopColor="#101014" />
                  </linearGradient>

                  {/* 3D Sculpted Muscle Gradient */}
                  <linearGradient id="rr-muscle-3d" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stopColor="#3B3B46" />
                    <stop offset="45%" stopColor="#272730" />
                    <stop offset="100%" stopColor="#15151A" />
                  </linearGradient>

                  {/* 3D Active Reaper Red Muscle Gradient */}
                  <linearGradient id="rr-muscle-active-3d" x1="10%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stopColor="#FF524D" />
                    <stop offset="45%" stopColor="#E10600" />
                    <stop offset="100%" stopColor="#7A0300" />
                  </linearGradient>

                  {/* Depth Shadow & Red Glow */}
                  <filter id="rr-depth-shadow" x="-15%" y="-15%" width="130%" height="130%">
                    <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.65" />
                  </filter>
                  <filter id="rr-glow-red" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="0" stdDeviation="4.5" floodColor="#E10600" floodOpacity="0.75" />
                  </filter>
                </defs>

                {view === 'FRONT' ? (
                  <g>
                    {/* Base Sculpted Head, Neck & Joint Frame */}
                    <path
                      d="M120 14 C108 14 101 23 102 36 C103 46 109 53 120 53 C131 53 137 46 138 36 C139 23 132 14 120 14 Z"
                      fill="url(#rr-skin-3d)"
                      stroke="#34343F"
                      strokeWidth="1.2"
                    />
                    {/* Neck & Sternocleidomastoid V */}
                    <path
                      d="M107 51 L133 51 L140 68 L100 68 Z"
                      fill="url(#rr-skin-3d)"
                      stroke="#2E2E38"
                      strokeWidth="1"
                    />
                    <path d="M110 53 L120 69 L130 53" fill="none" stroke="#3A3A46" strokeWidth="1" />

                    {/* Pelvis / Hip Frame */}
                    <path
                      d="M84 196 L156 196 L162 224 L126 232 L120 218 L114 232 L78 224 Z"
                      fill="url(#rr-skin-3d)"
                      stroke="#2E2E38"
                      strokeWidth="1.1"
                    />

                    {/* Knees & Ankles */}
                    <ellipse cx="97" cy="322" rx="11" ry="10" fill="url(#rr-skin-3d)" stroke="#2F2F39" strokeWidth="1" />
                    <ellipse cx="143" cy="322" rx="11" ry="10" fill="url(#rr-skin-3d)" stroke="#2F2F39" strokeWidth="1" />
                    <path d="M90 398 L104 398 L106 416 L84 416 Z" fill="url(#rr-skin-3d)" stroke="#2D2D36" strokeWidth="1" />
                    <path d="M136 398 L150 398 L156 416 L134 416 Z" fill="url(#rr-skin-3d)" stroke="#2D2D36" strokeWidth="1" />

                    {/* Shoulders (Anterior + Lateral Deltoids) */}
                    <MuscleZone id="SHOULDERS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Shoulders">
                      <path d="M99 66 C80 66 64 78 60 98 L77 104 C82 90 91 83 102 81 Z" />
                      <path d="M141 66 C160 66 176 78 180 98 L163 104 C158 90 149 83 138 81 Z" />
                      {/* Deltoid head separation lines */}
                      <path d="M74 75 C71 86 71 95 73 102" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                      <path d="M166 75 C169 86 169 95 167 102" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Chest (Clavicular + Sternal Pectorals) */}
                    <MuscleZone id="CHEST" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Chest">
                      <path d="M80 82 C94 78 109 80 118 88 L118 122 C102 125 84 118 78 102 Z" />
                      <path d="M160 82 C146 78 131 80 122 88 L122 122 C138 125 156 118 162 102 Z" />
                      {/* Upper/Lower pec fiber line */}
                      <path d="M83 96 Q100 94 117 97" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                      <path d="M157 96 Q140 94 123 97" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Biceps (Long & Short Head) */}
                    <MuscleZone id="BICEPS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Biceps">
                      <path d="M60 103 L76 107 L73 150 C66 153 58 150 55 144 Z" />
                      <path d="M180 103 L164 107 L167 150 C174 153 182 150 185 144 Z" />
                      {/* Long/Short head split */}
                      <path d="M66 110 Q64 130 65 147" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                      <path d="M174 110 Q176 130 175 147" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Forearms */}
                    <MuscleZone id="FOREARMS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Forearms">
                      <path d="M54 150 L72 154 L64 208 L47 204 Z" />
                      <path d="M186 150 L168 154 L176 208 L193 204 Z" />
                      <path d="M62 157 L57 195" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                      <path d="M178 157 L183 195" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Abs & Core (Rectus Abdominis + Obliques) */}
                    <MuscleZone id="CORE" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Abs and Core">
                      <rect x="97" y="126" width="21" height="19" rx="5" />
                      <rect x="122" y="126" width="21" height="19" rx="5" />
                      <rect x="97" y="148" width="21" height="19" rx="5" />
                      <rect x="122" y="148" width="21" height="19" rx="5" />
                      <rect x="99" y="170" width="19" height="23" rx="5" />
                      <rect x="122" y="170" width="19" height="23" rx="5" />
                      <path d="M81 122 L93 128 L93 188 L83 180 Z" />
                      <path d="M159 122 L147 128 L147 188 L157 180 Z" />
                    </MuscleZone>

                    {/* Quads (Rectus Femoris + Vastus Lateralis + VMO Teardrop) */}
                    <MuscleZone id="QUADS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Quads">
                      <path d="M77 228 L113 233 L110 310 L82 306 Z" />
                      <path d="M163 228 L127 233 L130 310 L158 306 Z" />
                      {/* Sculpted quad sweep & teardrop lines */}
                      <path d="M93 234 Q90 272 95 304" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                      <path d="M104 275 Q107 294 103 308" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                      <path d="M147 234 Q150 272 145 304" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                      <path d="M136 275 Q133 294 137 308" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                    </MuscleZone>

                    {/* Calves */}
                    <MuscleZone id="CALVES" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Calves">
                      <path d="M84 334 L108 336 L104 396 L88 396 Z" />
                      <path d="M156 334 L132 336 L136 396 L152 396 Z" />
                    </MuscleZone>
                  </g>
                ) : (
                  <g>
                    {/* Back Head & Joint Frame */}
                    <path
                      d="M120 14 C108 14 101 23 102 36 C103 46 109 53 120 53 C131 53 137 46 138 36 C139 23 132 14 120 14 Z"
                      fill="url(#rr-skin-3d)"
                      stroke="#34343F"
                      strokeWidth="1.2"
                    />
                    <ellipse cx="96" cy="322" rx="10" ry="8" fill="url(#rr-skin-3d)" stroke="#2E2E38" strokeWidth="1" />
                    <ellipse cx="144" cy="322" rx="10" ry="8" fill="url(#rr-skin-3d)" stroke="#2E2E38" strokeWidth="1" />
                    <path d="M90 398 L104 398 L106 416 L84 416 Z" fill="url(#rr-skin-3d)" stroke="#2D2D36" strokeWidth="1" />
                    <path d="M136 398 L150 398 L156 416 L134 416 Z" fill="url(#rr-skin-3d)" stroke="#2D2D36" strokeWidth="1" />

                    {/* Traps (Upper/Mid/Lower Diamond) */}
                    <MuscleZone id="TRAPS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Traps">
                      <path d="M106 50 L134 50 L154 78 L120 106 L86 78 Z" />
                      <path d="M120 52 L120 102" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                    </MuscleZone>

                    {/* Upper Back (Rhomboids & Rear Delts) */}
                    <MuscleZone id="BACK" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Upper Back">
                      <path d="M64 80 L84 80 L118 106 L118 128 L78 118 Z" />
                      <path d="M176 80 L156 80 L122 106 L122 128 L162 118 Z" />
                      <path d="M84 88 Q96 105 92 120" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                      <path d="M156 88 Q144 105 148 120" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Lats (Wide V-Taper) */}
                    <MuscleZone id="LATS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Lats">
                      <path d="M77 121 L118 130 L116 174 L89 162 Z" />
                      <path d="M163 121 L122 130 L124 174 L151 162 Z" />
                      <path d="M86 132 L112 152" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                      <path d="M154 132 L128 152" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Triceps (Horseshoe) */}
                    <MuscleZone id="TRICEPS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Triceps">
                      <path d="M60 98 L75 103 L72 150 L55 144 Z" />
                      <path d="M180 98 L165 103 L168 150 L185 144 Z" />
                      <path d="M66 108 L64 134 M64 134 L70 144 M64 134 L59 142" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                      <path d="M174 108 L176 134 M176 134 L170 144 M176 134 L181 142" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Forearms (Back) */}
                    <MuscleZone id="FOREARMS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Forearms">
                      <path d="M54 150 L72 154 L64 208 L47 204 Z" />
                      <path d="M186 150 L168 154 L176 208 L193 204 Z" />
                    </MuscleZone>

                    {/* Lower Back (Erectors) */}
                    <MuscleZone id="LOWER_BACK" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Lower Back">
                      <path d="M93 166 L118 175 L118 200 L89 195 Z" />
                      <path d="M147 166 L122 175 L122 200 L151 195 Z" />
                    </MuscleZone>

                    {/* Glutes */}
                    <MuscleZone id="GLUTES" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Glutes">
                      <path d="M80 198 L118 203 L118 244 C98 248 80 238 76 222 Z" />
                      <path d="M160 198 L122 203 L122 244 C142 248 160 238 164 222 Z" />
                      <path d="M84 210 Q100 208 114 216" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                      <path d="M156 210 Q140 208 126 216" fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
                    </MuscleZone>

                    {/* Hamstrings */}
                    <MuscleZone id="HAMSTRINGS" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Hamstrings">
                      <path d="M80 246 L116 250 L111 316 L84 312 Z" />
                      <path d="M160 246 L124 250 L129 316 L156 312 Z" />
                      <path d="M98 252 L97 308" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                      <path d="M142 252 L143 308" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                    </MuscleZone>

                    {/* Calves (Back Gastrocnemius Heads) */}
                    <MuscleZone id="CALVES" selectedId={selectedMuscleId} hasSelection={Boolean(selectedMuscleId)} onSelect={handleSelect} label="Calves">
                      <path d="M84 328 C79 354 83 376 89 396 L104 396 C109 376 112 354 109 328 Z" />
                      <path d="M156 328 C161 354 157 376 151 396 L136 396 C131 376 128 354 131 328 Z" />
                      <path d="M96 332 L96 368" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                      <path d="M144 332 L144 368" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                    </MuscleZone>
                  </g>
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* Right Side: Muscle List + Zoomed Sub-Muscles Breakdown */}
        <div className={cn('space-y-4', !compact && 'lg:col-span-7')}>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              {view === 'FRONT' ? 'Front Muscles' : 'Back Muscles'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {visibleChips.map((m) => {
                const active = selectedMuscleId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(active ? null : m.id)}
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

          {selectedRegion ? (
            <div className="p-4 sm:p-5 rounded-[12px] bg-[#0D0D10] border border-[#E10600]/35 space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF5752]">
                  {selectedRegion.aka}
                </span>
                <h3 className="font-brand text-lg font-bold text-white mt-0.5 uppercase">
                  {selectedRegion.label}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 mt-1 leading-relaxed">
                  {selectedRegion.simpleExplain}
                </p>
              </div>

              {/* All Muscles Present in This Part */}
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
                  <Layers className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>Muscles Present</span>
                </div>
                <div className="space-y-2">
                  {selectedRegion.subMuscles.map((sub) => (
                    <div
                      key={sub.name}
                      className="px-3.5 py-2.5 rounded-[8px] bg-[#141418] border border-[#23232A] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="text-xs font-semibold text-white">{sub.name}</span>
                      <span className="text-xs text-neutral-400">{sub.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Tip */}
              <div className="px-3.5 py-2.5 rounded-[8px] bg-[#141418] border border-emerald-500/25">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-0.5">
                  Form Cue
                </span>
                <p className="text-xs text-neutral-200 leading-relaxed">{selectedRegion.beginnerTip}</p>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-[12px] bg-[#0D0D10] border border-[#23232A]">
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Tap any muscle on the body to zoom in, see every muscle inside that area, and load the exact exercises for it below.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default InteractiveMuscleMap;
