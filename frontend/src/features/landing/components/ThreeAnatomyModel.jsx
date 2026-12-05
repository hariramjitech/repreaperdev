import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MUSCLE_REGIONS, getMuscleRegionById } from '../../../components/shared/muscleRegions';
import anatomyFrontImg from '../../../assets/anatomy-front.webp';
import anatomyBackImg from '../../../assets/anatomy-back.webp';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const VIEWBOX_WIDTH = 400;

function mirrorPathX(d, axisWidth = VIEWBOX_WIDTH) {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return d;

  const out = [];
  let cmd = '';
  let argIdx = 0;

  for (const token of tokens) {
    if (/^[A-Za-z]$/.test(token)) {
      cmd = token;
      argIdx = 0;
      out.push(token);
      continue;
    }

    const num = Number(token);
    const upper = cmd.toUpperCase();
    let mirrored = num;

    if (upper === 'H') {
      mirrored = axisWidth - num;
    } else if (upper !== 'V' && argIdx % 2 === 0) {
      mirrored = axisWidth - num;
    }

    out.push(Number.isInteger(mirrored) ? String(mirrored) : mirrored.toFixed(2).replace(/\.?0+$/, ''));
    argIdx += 1;
  }

  return out.join(' ');
}

function SymmetricPaths({ paths }) {
  return (
    <>
      {paths.map((d, idx) => (
        <React.Fragment key={idx}>
          <path d={d} />
          <path d={mirrorPathX(d)} />
        </React.Fragment>
      ))}
    </>
  );
}

const FRONT_ZONES = [
  {
    id: 'NECK',
    label: 'Neck & Jawline',
    symmetric: false,
    paths: [
      'M 200 20 C 181 20 174 34 174 52 C 174 68 181 83 190 92 L 200 94 L 210 92 C 219 83 226 68 226 52 C 226 34 219 20 200 20 Z',
      'M 181 82 C 181 95 177 104 170 110 L 200 114 L 230 110 C 223 104 219 95 219 82 C 212 90 206 94 200 94 C 194 94 188 90 181 82 Z',
    ],
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    symmetric: true,
    paths: ['M 180 91 C 174 100 162 106 149 111 L 171 112 C 176 107 179 100 180 91 Z'],
  },
  {
    id: 'SHOULDERS',
    label: 'Shoulders',
    symmetric: true,
    paths: ['M 150 112 C 134 113 123 122 120 137 C 119 148 120 156 125 162 C 134 152 142 139 148 126 C 151 120 152 115 150 112 Z'],
  },
  {
    id: 'CHEST',
    label: 'Chest',
    symmetric: true,
    paths: ['M 197 119 C 179 115 162 114 149 117 C 143 126 140 137 141 149 C 143 161 149 170 161 173 C 176 175 192 170 197 159 C 199 146 199 132 197 119 Z'],
  },
  {
    id: 'BICEPS',
    label: 'Biceps',
    symmetric: true,
    paths: ['M 124 158 C 116 171 111 191 111 210 C 114 218 120 222 126 218 C 132 207 136 189 136 170 C 135 161 130 156 124 158 Z'],
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    symmetric: true,
    paths: ['M 110 214 C 102 229 96 251 94 281 L 107 283 C 117 262 124 242 127 224 C 123 216 116 213 110 214 Z'],
  },
  {
    id: 'CORE',
    label: 'Abs & Core',
    symmetric: true,
    paths: ['M 150 174 C 165 178 182 178 198 175 L 198 302 C 189 294 180 278 172 262 C 160 256 155 245 157 224 C 156 206 151 190 150 174 Z'],
  },
  {
    id: 'QUADS',
    label: 'Quads',
    symmetric: true,
    paths: ['M 151 264 C 144 292 141 324 143 354 C 146 376 150 392 156 404 C 163 404 169 399 175 394 C 181 376 188 348 193 314 C 183 296 169 278 151 264 Z'],
  },
  {
    id: 'CALVES',
    label: 'Calves',
    symmetric: true,
    paths: ['M 150 434 C 145 454 146 482 155 516 L 171 520 C 175 494 180 466 178 438 C 169 434 159 432 150 434 Z'],
  },
];

const BACK_ZONES = [
  {
    id: 'NECK',
    label: 'Neck & Jawline',
    symmetric: false,
    paths: ['M 200 22 C 182 22 174 36 174 52 C 174 63 178 73 182 81 L 180 90 L 200 88 L 220 90 L 218 81 C 222 73 226 63 226 52 C 226 36 218 22 200 22 Z'],
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    symmetric: true,
    paths: ['M 181 86 C 174 96 160 104 142 111 C 155 124 169 140 181 164 C 189 180 195 194 199 206 L 200 86 Z'],
  },
  {
    id: 'BACK',
    label: 'Upper Back',
    symmetric: true,
    paths: ['M 142 111 C 125 114 117 125 117 141 C 119 151 127 156 138 155 C 150 160 166 164 181 166 C 173 142 158 124 142 111 Z'],
  },
  {
    id: 'LATS',
    label: 'Lats',
    symmetric: true,
    paths: ['M 140 156 C 152 162 166 165 181 166 C 189 181 195 195 198 206 C 184 214 171 222 156 232 C 152 214 146 188 140 156 Z'],
  },
  {
    id: 'TRICEPS',
    label: 'Triceps',
    symmetric: true,
    paths: ['M 122 154 C 113 168 110 187 112 208 C 115 216 121 218 127 214 C 133 203 136 186 136 166 C 134 157 128 153 122 154 Z'],
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    symmetric: true,
    paths: ['M 111 214 C 102 230 96 252 94 281 L 107 283 C 117 262 124 242 127 223 C 123 215 116 213 111 214 Z'],
  },
  {
    id: 'LOWER_BACK',
    label: 'Lower Back',
    symmetric: true,
    paths: ['M 156 232 C 171 222 184 214 198 206 L 199 264 C 184 266 168 262 153 254 C 153 246 154 238 156 232 Z'],
  },
  {
    id: 'GLUTES',
    label: 'Glutes',
    symmetric: true,
    paths: ['M 153 254 C 168 262 184 266 199 264 L 199 318 C 186 325 163 326 149 314 C 145 298 147 272 153 254 Z'],
  },
  {
    id: 'HAMSTRINGS',
    label: 'Hamstrings',
    symmetric: true,
    paths: ['M 149 314 C 163 326 184 326 197 320 C 194 354 188 388 180 412 L 159 412 C 151 388 144 350 149 314 Z'],
  },
  {
    id: 'CALVES',
    label: 'Calves',
    symmetric: true,
    paths: ['M 152 432 C 147 452 148 476 158 502 L 173 505 C 181 484 184 458 180 436 C 171 430 161 429 152 432 Z'],
  },
];

/**
 * Three.js WebGL orbital telemetry rings & volumetric floor grid behind the anatomical figure
 */
function WebGLOrbitalBackdrop() {
  const canvasWrapRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const w = container.clientWidth || 480;
    const h = container.clientHeight || 580;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    camera.position.set(0, 0.4, 5.2);

    // Orbital telemetry rings
    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.57, 96),
      new THREE.MeshBasicMaterial({ color: 0xe10600, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    ring1.rotation.x = Math.PI * 0.44;
    ring1.position.y = -1.15;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(1.92, 1.935, 96),
      new THREE.MeshBasicMaterial({ color: 0x52525b, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    ring2.rotation.x = Math.PI * 0.44;
    ring2.position.y = -1.15;
    scene.add(ring2);

    // Subtle vertical scanner ring
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.008, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xe10600, transparent: true, opacity: 0.22 })
    );
    haloRing.rotation.x = 0.22;
    haloRing.rotation.y = 0.35;
    scene.add(haloRing);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 480;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const render = () => {
      const t = clock.getElapsedTime();
      if (!reduced) {
        ring1.rotation.z = t * 0.22;
        ring2.rotation.z = -t * 0.14;
        haloRing.rotation.y = 0.35 + Math.sin(t * 0.4) * 0.18;
      }
      renderer.render(scene, camera);
      if (!reduced) rafId = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <div
      ref={canvasWrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
}

const HERO_DEFAULT_SET = new Set(['CHEST', 'SHOULDERS', 'QUADS', 'CORE']);

export function ThreeAnatomyModel({
  selectedMuscleId = null,
  hoveredMuscleId = null,
  onSelectMuscle,
  onHoverMuscle,
  view = 'HERO',
  heroMode = false,
  className = '',
  showHint = true,
}) {
  const stageRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, active: false });
  const [internalHover, setInternalHover] = useState(null);
  const reduced = usePrefersReducedMotion();

  const side = view === 'BACK' ? 'BACK' : 'FRONT';
  const zones = side === 'BACK' ? BACK_ZONES : FRONT_ZONES;
  const imgSrc = side === 'BACK' ? anatomyBackImg : anatomyFrontImg;

  const activeHover = hoveredMuscleId ?? internalHover;
  const focusedId = activeHover || selectedMuscleId;
  const focusedRegion = focusedId ? getMuscleRegionById(focusedId) : null;

  const handleMouseMove = (e) => {
    if (reduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ x: nx, y: ny, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0, active: false });
    setInternalHover(null);
    onHoverMuscle?.(null);
  };

  const handleHover = (id) => {
    setInternalHover(id);
    onHoverMuscle?.(id);
  };

  const transform3D = reduced
    ? undefined
    : `perspective(1200px) rotateY(${tilt.x * 9}deg) rotateX(${-tilt.y * 6}deg) scale(${tilt.active ? 1.02 : 1})`;

  const selectedZone = selectedMuscleId ? zones.find((z) => z.id === selectedMuscleId) : null;
  const hoveredZone = activeHover ? zones.find((z) => z.id === activeHover) : null;

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full h-full flex items-center justify-center select-none ${className}`}
    >
      {/* WebGL 3D Orbital Rings */}
      <WebGLOrbitalBackdrop />

      {/* Crimson Rim Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-transform duration-300"
        style={{
          transform: reduced ? undefined : `translate3d(${tilt.x * 22}px, ${tilt.y * 14}px, 0)`,
          background:
            'radial-gradient(circle at 50% 42%, rgba(225, 6, 0, 0.22) 0%, rgba(225, 6, 0, 0.04) 44%, transparent 70%)',
        }}
      />

      {/* 3D Tilting Hyper-Realistic Anatomical Figure */}
      <div
        className="relative z-10 h-full w-full flex items-center justify-center transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: transform3D }}
      >
        <svg
          viewBox="0 0 400 600"
          className="h-full max-h-[580px] w-auto max-w-full drop-shadow-[0_28px_48px_rgba(0,0,0,0.85)]"
          aria-label={side === 'BACK' ? 'Back 3D anatomical physique' : 'Front 3D anatomical physique'}
        >
          <defs>
            <filter id="rr-anatomy-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#E10600" floodOpacity="0.95" />
            </filter>

            {(selectedZone || hoveredZone) && (
              <clipPath id="rr-anatomy-focus">
                {selectedZone &&
                  (selectedZone.symmetric ? (
                    <SymmetricPaths paths={selectedZone.paths} />
                  ) : (
                    selectedZone.paths.map((d, i) => <path key={`s-${i}`} d={d} />)
                  ))}
                {hoveredZone &&
                  hoveredZone.id !== selectedZone?.id &&
                  (hoveredZone.symmetric ? (
                    <SymmetricPaths paths={hoveredZone.paths} />
                  ) : (
                    hoveredZone.paths.map((d, i) => <path key={`h-${i}`} d={d} />)
                  ))}
              </clipPath>
            )}
          </defs>

          <image
            href={imgSrc}
            x="0"
            y="0"
            width="400"
            height="600"
            preserveAspectRatio="xMidYMid meet"
            opacity={selectedMuscleId ? 0.34 : 0.96}
            style={{ transition: 'opacity 200ms ease' }}
          />

          {(selectedZone || hoveredZone) && (
            <image
              href={imgSrc}
              x="0"
              y="0"
              width="400"
              height="600"
              preserveAspectRatio="xMidYMid meet"
              clipPath="url(#rr-anatomy-focus)"
              pointerEvents="none"
            />
          )}

          {zones.map((zone) => {
            const isSelected = selectedMuscleId === zone.id;
            const isHovered = activeHover === zone.id;
            const isHeroLit = heroMode && !selectedMuscleId && !activeHover && HERO_DEFAULT_SET.has(zone.id);

            const fill = isSelected
              ? 'rgba(225, 6, 0, 0.36)'
              : isHovered
                ? 'rgba(255, 68, 60, 0.28)'
                : isHeroLit
                  ? 'rgba(225, 6, 0, 0.14)'
                  : 'rgba(0, 0, 0, 0)';

            const stroke = isSelected
              ? 'rgba(255, 92, 84, 0.95)'
              : isHovered
                ? 'rgba(255, 140, 134, 0.8)'
                : 'none';

            return (
              <g
                key={zone.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${zone.label}`}
                aria-pressed={isSelected}
                onClick={() => onSelectMuscle?.(isSelected ? null : zone.id)}
                onMouseEnter={() => handleHover(zone.id)}
                onMouseLeave={() => handleHover(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMuscle?.(isSelected ? null : zone.id);
                  }
                }}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected ? '1.5' : isHovered ? '1.1' : '0'}
                filter={isSelected || isHovered ? 'url(#rr-anatomy-glow)' : undefined}
                className="cursor-pointer outline-none transition-all duration-150"
                style={{ mixBlendMode: isSelected || isHovered || isHeroLit ? 'screen' : 'normal' }}
              >
                {zone.symmetric ? (
                  <SymmetricPaths paths={zone.paths} />
                ) : (
                  zone.paths.map((d, idx) => <path key={idx} d={d} />)
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Anatomical Callout */}
      {focusedRegion && (
        <div className="pointer-events-none absolute top-4 left-4 z-20 px-3.5 py-2.5 bg-[#080808]/92 border-l-2 border-l-[#E10600] border border-[#292929] backdrop-blur-md">
          <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#E10600]">
            MUSCLE TARGET
          </div>
          <div className="font-editorial text-xl text-white leading-tight mt-0.5">
            {focusedRegion.label}
          </div>
          <div className="text-[11px] font-mono text-[#929292]">
            {focusedRegion.anatomicalName}
          </div>
        </div>
      )}

      {showHint && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap text-[10px] font-mono uppercase tracking-[0.2em] text-[#929292]">
          HOVER OR CLICK ANY MUSCLE GROUP ({MUSCLE_REGIONS.length} REGIONS)
        </div>
      )}
    </div>
  );
}

export default ThreeAnatomyModel;
