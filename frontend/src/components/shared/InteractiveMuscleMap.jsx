import React, { useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut, Layers, Tag, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MUSCLE_REGIONS, getMuscleRegionById } from './muscleRegions';
import anatomyFrontImg from '../../assets/anatomy-front.webp';
import anatomyBackImg from '../../assets/anatomy-back.webp';

const REGION_GROUPS = [
  {
    title: 'Head, Neck & Upper Front',
    ids: ['NECK', 'CHEST', 'SHOULDERS', 'BICEPS', 'FOREARMS'],
  },
  {
    title: 'Back & Pull',
    ids: ['TRAPS', 'BACK', 'LATS', 'TRICEPS', 'LOWER_BACK'],
  },
  {
    title: 'Core & Legs',
    ids: ['CORE', 'GLUTES', 'QUADS', 'HAMSTRINGS', 'CALVES'],
  },
];

const VIEWBOX_WIDTH = 400;

/**
 * Mirrors an absolute-command SVG path across the sagittal midline (x = 200)
 * so bilateral hit zones match the symmetrical 800x1200 anatomical renders.
 */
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

/* ============================================================================
   Precision Hit-Zone Coordinates Mapped 1:1 to anatomy-front.webp / anatomy-back.webp
   Coordinate Frame: 400 x 600 (sagittal axis x = 200)
   ============================================================================ */

const FRONT_HIT_ZONES = [
  {
    id: 'NECK',
    label: 'Neck and Jawline',
    symmetric: false,
    paths: [
      // Cranium, Jawline & Facial Musculature
      'M 200 20 C 181 20 174 34 174 52 C 174 68 181 83 190 92 L 200 94 L 210 92 C 219 83 226 68 226 52 C 226 34 219 20 200 20 Z',
      // Anterior Neck (SCM & Cervical Column)
      'M 181 82 C 181 95 177 104 170 110 L 200 114 L 230 110 C 223 104 219 95 219 82 C 212 90 206 94 200 94 C 194 94 188 90 181 82 Z',
    ],
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    symmetric: true,
    paths: [
      'M 180 91 C 174 100 162 106 149 111 L 171 112 C 176 107 179 100 180 91 Z',
    ],
  },
  {
    id: 'SHOULDERS',
    label: 'Shoulders',
    symmetric: true,
    paths: [
      'M 150 112 C 134 113 123 122 120 137 C 119 148 120 156 125 162 C 134 152 142 139 148 126 C 151 120 152 115 150 112 Z',
    ],
  },
  {
    id: 'CHEST',
    label: 'Chest',
    symmetric: true,
    paths: [
      'M 197 119 C 179 115 162 114 149 117 C 143 126 140 137 141 149 C 143 161 149 170 161 173 C 176 175 192 170 197 159 C 199 146 199 132 197 119 Z',
    ],
  },
  {
    id: 'BICEPS',
    label: 'Biceps',
    symmetric: true,
    paths: [
      'M 124 158 C 116 171 111 191 111 210 C 114 218 120 222 126 218 C 132 207 136 189 136 170 C 135 161 130 156 124 158 Z',
    ],
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    symmetric: true,
    paths: [
      'M 110 214 C 102 229 96 251 94 281 L 107 283 C 117 262 124 242 127 224 C 123 216 116 213 110 214 Z',
    ],
  },
  {
    id: 'CORE',
    label: 'Abs and Core',
    symmetric: true,
    paths: [
      'M 150 174 C 165 178 182 178 198 175 L 198 302 C 189 294 180 278 172 262 C 160 256 155 245 157 224 C 156 206 151 190 150 174 Z',
    ],
  },
  {
    id: 'QUADS',
    label: 'Quads',
    symmetric: true,
    paths: [
      'M 151 264 C 144 292 141 324 143 354 C 146 376 150 392 156 404 C 163 404 169 399 175 394 C 181 376 188 348 193 314 C 183 296 169 278 151 264 Z',
    ],
  },
  {
    id: 'CALVES',
    label: 'Calves',
    symmetric: true,
    paths: [
      'M 150 434 C 145 454 146 482 155 516 L 171 520 C 175 494 180 466 178 438 C 169 434 159 432 150 434 Z',
    ],
  },
];

const BACK_HIT_ZONES = [
  {
    id: 'NECK',
    label: 'Neck and Jawline',
    symmetric: false,
    paths: [
      'M 200 22 C 182 22 174 36 174 52 C 174 63 178 73 182 81 L 180 90 L 200 88 L 220 90 L 218 81 C 222 73 226 63 226 52 C 226 36 218 22 200 22 Z',
    ],
  },
  {
    id: 'TRAPS',
    label: 'Traps',
    symmetric: true,
    paths: [
      'M 181 86 C 174 96 160 104 142 111 C 155 124 169 140 181 164 C 189 180 195 194 199 206 L 200 86 Z',
    ],
  },
  {
    id: 'BACK',
    label: 'Upper Back',
    symmetric: true,
    paths: [
      'M 142 111 C 125 114 117 125 117 141 C 119 151 127 156 138 155 C 150 160 166 164 181 166 C 173 142 158 124 142 111 Z',
    ],
  },
  {
    id: 'LATS',
    label: 'Lats',
    symmetric: true,
    paths: [
      'M 140 156 C 152 162 166 165 181 166 C 189 181 195 195 198 206 C 184 214 171 222 156 232 C 152 214 146 188 140 156 Z',
    ],
  },
  {
    id: 'TRICEPS',
    label: 'Triceps',
    symmetric: true,
    paths: [
      'M 122 154 C 113 168 110 187 112 208 C 115 216 121 218 127 214 C 133 203 136 186 136 166 C 134 157 128 153 122 154 Z',
    ],
  },
  {
    id: 'FOREARMS',
    label: 'Forearms',
    symmetric: true,
    paths: [
      'M 111 214 C 102 230 96 252 94 281 L 107 283 C 117 262 124 242 127 223 C 123 215 116 213 111 214 Z',
    ],
  },
  {
    id: 'LOWER_BACK',
    label: 'Lower Back',
    symmetric: true,
    paths: [
      'M 156 232 C 171 222 184 214 198 206 L 199 264 C 184 266 168 262 153 254 C 153 246 154 238 156 232 Z',
    ],
  },
  {
    id: 'GLUTES',
    label: 'Glutes',
    symmetric: true,
    paths: [
      'M 153 254 C 168 262 184 266 199 264 L 199 318 C 186 325 163 326 149 314 C 145 298 147 272 153 254 Z',
    ],
  },
  {
    id: 'HAMSTRINGS',
    label: 'Hamstrings',
    symmetric: true,
    paths: [
      'M 149 314 C 163 326 184 326 197 320 C 194 354 188 388 180 412 L 159 412 C 151 388 144 350 149 314 Z',
    ],
  },
  {
    id: 'CALVES',
    label: 'Calves',
    symmetric: true,
    paths: [
      'M 152 432 C 147 452 148 476 158 502 L 173 505 C 181 484 184 458 180 436 C 171 430 161 429 152 432 Z',
    ],
  },
];

function AnatomicalCallout({ region, side, isSelected, onSelect }) {
  const anchor = region?.callout?.[side];
  if (!anchor) return null;

  const { ax, ay, lx, ly, align } = anchor;
  const labelWidth = Math.min(84, Math.max(48, region.label.length * 5.8 + 14));
  const rawPillX = align === 'left' ? lx - labelWidth : lx;
  const pillX = Math.max(4, Math.min(VIEWBOX_WIDTH - labelWidth - 4, rawPillX));
  const lineEndX = align === 'left' ? pillX + labelWidth : pillX;
  const elbowX = align === 'left' ? lineEndX + 10 : lineEndX - 10;

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(region.id);
      }}
      className="cursor-pointer"
      pointerEvents={onSelect ? 'auto' : 'none'}
    >
      <polyline
        points={`${ax},${ay} ${elbowX},${ly} ${lineEndX},${ly}`}
        fill="none"
        stroke={isSelected ? 'var(--accent)' : 'var(--text-muted)'}
        strokeWidth={isSelected ? '1.2' : '0.85'}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isSelected ? 0.95 : 0.82}
      />
      <circle
        cx={ax}
        cy={ay}
        r={isSelected ? '4.0' : '3.0'}
        fill={isSelected ? '#E10600' : '#FFFFFF'}
        stroke={isSelected ? '#FFFFFF' : '#18181D'}
        strokeWidth="1.0"
      />
      <rect
        x={pillX}
        y={ly - 9.5}
        width={labelWidth}
        height="19"
        rx="4"
        fill="var(--bg-surface)"
        stroke={isSelected ? 'var(--accent)' : 'var(--border-strong)'}
        strokeWidth={isSelected ? '1.0' : '0.85'}
        opacity="0.96"
      />
      <text
        x={pillX + labelWidth / 2}
        y={ly + 3.1}
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="8.2"
        fontWeight="600"
        letterSpacing="0.015em"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {region.label}
      </text>
    </g>
  );
}

function AnatomicalFigureSVG({
  side,
  selectedMuscleId,
  hoveredMuscleId,
  onSelect,
  onHover,
  zoomStyle,
  showLabels,
}) {
  const prefix = `rr-real-${side.toLowerCase()}`;
  const zones = side === 'FRONT' ? FRONT_HIT_ZONES : BACK_HIT_ZONES;
  const activeId = hoveredMuscleId || selectedMuscleId;
  const activeRegion = activeId ? getMuscleRegionById(activeId) : null;

  const focusedZone = activeId ? zones.find((z) => z.id === activeId) : null;
  const selectedZone = selectedMuscleId ? zones.find((z) => z.id === selectedMuscleId) : null;
  const hoveredZone = hoveredMuscleId ? zones.find((z) => z.id === hoveredMuscleId) : null;
  const hasSelection = Boolean(selectedMuscleId);
  const imgHref = side === 'FRONT' ? anatomyFrontImg : anatomyBackImg;

  const visibleLabelRegions = showLabels
    ? MUSCLE_REGIONS.filter((r) => Boolean(r.callout?.[side]) && (r.view === side || r.view === 'BOTH'))
    : [];

  return (
    <div
      className="w-full h-full flex items-center justify-center transition-transform duration-500 ease-out"
      style={zoomStyle}
    >
      <svg
        viewBox="0 0 400 600"
        className="h-full w-auto max-w-full max-h-full drop-shadow-[0_16px_30px_rgba(0,0,0,0.45)]"
        aria-label={side === 'FRONT' ? 'Front 3D anatomical muscle diagram' : 'Back 3D anatomical muscle diagram'}
      >
        <defs>
          <filter id={`${prefix}-glow-red`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#E10600" floodOpacity="0.95" />
          </filter>
          <filter id={`${prefix}-glow-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#FF5952" floodOpacity="0.7" />
          </filter>

          {/* ClipPath isolating the active/hovered muscle at full brightness */}
          {(selectedZone || hoveredZone) && (
            <clipPath id={`${prefix}-focus-clip`}>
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

        {/* Ground contact shadow */}
        <ellipse cx="200" cy="578" rx="74" ry="7" fill="rgba(0,0,0,0.4)" />

        {/* Hyper-realistic 3D transparent anatomical render (dims cleanly when another muscle is focused) */}
        <image
          href={imgHref}
          x="0"
          y="0"
          width="400"
          height="600"
          preserveAspectRatio="xMidYMid meet"
          opacity={hasSelection ? 0.36 : 1}
          style={{ transition: 'opacity 180ms ease' }}
        />

        {/* Full-brightness focus cutout over selected / hovered region without darkening background */}
        {(selectedZone || hoveredZone) && (
          <image
            href={imgHref}
            x="0"
            y="0"
            width="400"
            height="600"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#${prefix}-focus-clip)`}
            pointerEvents="none"
          />
        )}

        {/* Interactive Hit Zones + Translucent Crimson Highlight Overlays */}
        {zones.map((zone) => {
          const isSelected = selectedMuscleId === zone.id;
          const isHovered = hoveredMuscleId === zone.id;
          const fill = isSelected
            ? 'rgba(225, 6, 0, 0.30)'
            : isHovered
              ? 'rgba(255, 72, 64, 0.20)'
              : 'rgba(0, 0, 0, 0)';
          const stroke = isSelected
            ? 'rgba(255, 92, 84, 0.92)'
            : isHovered
              ? 'rgba(255, 168, 160, 0.72)'
              : 'none';

          return (
            <g
              key={zone.id}
              role="button"
              tabIndex={0}
              aria-label={`Select ${zone.label}`}
              aria-pressed={isSelected}
              onClick={() => onSelect(isSelected ? null : zone.id)}
              onMouseEnter={() => onHover(zone.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(zone.id)}
              onBlur={() => onHover(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(isSelected ? null : zone.id);
                }
              }}
              fill={fill}
              stroke={stroke}
              strokeWidth={isSelected ? '1.4' : isHovered ? '1.1' : '0'}
              strokeLinejoin="round"
              filter={isSelected ? `url(#${prefix}-glow-red)` : isHovered ? `url(#${prefix}-glow-soft)` : undefined}
              className="cursor-pointer outline-none transition-all duration-150"
              style={{ mixBlendMode: isSelected || isHovered ? 'screen' : 'normal' }}
            >
              {zone.symmetric ? (
                <SymmetricPaths paths={zone.paths} />
              ) : (
                zone.paths.map((d, idx) => <path key={idx} d={d} />)
              )}
            </g>
          );
        })}

        {/* Static Anatomical Labels Mode */}
        {visibleLabelRegions.map((region) => (
          <AnatomicalCallout
            key={region.id}
            region={region}
            side={side}
            isSelected={selectedMuscleId === region.id}
            onSelect={(id) => onSelect(selectedMuscleId === id ? null : id)}
          />
        ))}

        {/* Dynamic Leader-Line Callout on Hover or Selection */}
        {!showLabels && focusedZone && activeRegion?.callout?.[side] && (
          <AnatomicalCallout
            region={activeRegion}
            side={side}
            isSelected={selectedMuscleId === activeRegion.id}
          />
        )}
      </svg>
    </div>
  );
}

export function InteractiveMuscleMap({
  selectedMuscleId,
  onSelectMuscle,
  compact = false,
  className,
}) {
  const [view, setView] = useState(() => {
    if (compact) return 'FRONT';
    if (typeof window !== 'undefined' && window.innerWidth < 640) return 'FRONT';
    return 'BOTH';
  });
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [hoveredMuscleId, setHoveredMuscleId] = useState(null);

  const selectedRegion = getMuscleRegionById(selectedMuscleId);

  const handleSelect = (id) => {
    if (id && view !== 'BOTH') {
      const region = getMuscleRegionById(id);
      if (region && region.view !== 'BOTH' && region.view !== view) {
        setView(region.view);
      }
    }
    onSelectMuscle(id);
  };

  const handleModeSwitch = (nextView) => {
    setView(nextView);
    if (nextView === 'BOTH') {
      setZoomEnabled(false);
    }
  };

  const getZoomStyle = (figureSide) => {
    if (!zoomEnabled || !selectedRegion || view === 'BOTH') {
      return { transform: 'scale(1)', transformOrigin: '50% 50%' };
    }
    if (selectedRegion.view !== 'BOTH' && selectedRegion.view !== figureSide) {
      return { transform: 'scale(1)', transformOrigin: '50% 50%' };
    }
    return {
      transform: `scale(${selectedRegion.zoom.scale})`,
      transformOrigin: selectedRegion.zoom.origin,
    };
  };

  const compactChips = MUSCLE_REGIONS.filter(
    (m) => m.view === view || m.view === 'BOTH'
  );

  return (
    <div
      className={cn(
        'rounded-xl bg-surface border border-line overflow-hidden shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-line flex items-center justify-between gap-2.5 bg-surface-2/30">
        <span className="text-sm font-semibold text-ink">
          Anatomy map
        </span>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {!compact && (
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              aria-pressed={showLabels}
              className={cn(
                'min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors',
                showLabels
                  ? 'bg-surface-3 border-line-strong text-ink'
                  : 'bg-surface-2 hover:bg-surface-3 border-line text-ink-2 hover:text-ink'
              )}
              title="Toggle anatomical callout labels"
            >
              <Tag className={cn('w-3.5 h-3.5', showLabels ? 'text-brand' : 'text-muted')} />
              <span>Labels</span>
            </button>
          )}

          {selectedRegion && view !== 'BOTH' && (
            <button
              type="button"
              onClick={() => setZoomEnabled((z) => !z)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer transition-colors"
              title={zoomEnabled ? 'Show full body' : 'Zoom to muscle'}
            >
              {zoomEnabled ? (
                <ZoomOut className="w-3.5 h-3.5 text-brand" />
              ) : (
                <ZoomIn className="w-3.5 h-3.5 text-brand" />
              )}
              <span>{zoomEnabled ? 'Full body' : 'Zoom'}</span>
            </button>
          )}

          <div className="inline-flex p-0.5 rounded-lg bg-surface-2 border border-line">
            {!compact && (
              <button
                type="button"
                onClick={() => handleModeSwitch('BOTH')}
                className={cn(
                  'hidden sm:inline-flex px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                  view === 'BOTH' ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
                )}
              >
                Both
              </button>
            )}
            <button
              type="button"
              onClick={() => handleModeSwitch('FRONT')}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                view === 'FRONT' ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
              )}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('BACK')}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                view === 'BACK' ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
              )}
            >
              Back
            </button>
          </div>

          {selectedMuscleId && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className={cn('grid grid-cols-1 gap-4 sm:gap-5 p-3.5 sm:p-5', !compact && 'lg:grid-cols-12 items-start')}>
        {/* Realistic 3D Anatomy Stage */}
        <div className={cn(!compact ? 'lg:col-span-7' : '')}>
          <div
            className={cn(
              'relative w-full rounded-xl bg-surface-2 border border-line overflow-hidden select-none',
              view === 'BOTH' && !compact
                ? 'grid grid-cols-1 sm:grid-cols-2 sm:divide-x divide-y sm:divide-y-0 divide-line h-[430px] sm:h-[500px]'
                : compact
                  ? 'h-[320px] sm:h-[360px] flex items-center justify-center'
                  : 'h-[430px] sm:h-[500px] flex items-center justify-center'
            )}
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.05), transparent 70%)',
            }}
          >
            {view === 'BOTH' && !compact ? (
              <>
                <div className="relative h-full p-2 sm:p-3 flex flex-col items-center justify-center overflow-hidden">
                  <span className="absolute top-2.5 left-3 text-[10px] font-semibold uppercase tracking-wider text-ink-2 px-2 py-0.5 rounded bg-surface/90 border border-line z-10">
                    Front view
                  </span>
                  <div className="h-full w-full pt-4">
                    <AnatomicalFigureSVG
                      side="FRONT"
                      selectedMuscleId={selectedMuscleId}
                      hoveredMuscleId={hoveredMuscleId}
                      onSelect={handleSelect}
                      onHover={setHoveredMuscleId}
                      zoomStyle={getZoomStyle('FRONT')}
                      showLabels={showLabels}
                    />
                  </div>
                </div>
                <div className="relative hidden sm:flex h-full p-2 sm:p-3 flex-col items-center justify-center overflow-hidden">
                  <span className="absolute top-2.5 left-3 text-[10px] font-semibold uppercase tracking-wider text-ink-2 px-2 py-0.5 rounded bg-surface/90 border border-line z-10">
                    Back view
                  </span>
                  <div className="h-full w-full pt-4">
                    <AnatomicalFigureSVG
                      side="BACK"
                      selectedMuscleId={selectedMuscleId}
                      hoveredMuscleId={hoveredMuscleId}
                      onSelect={handleSelect}
                      onHover={setHoveredMuscleId}
                      zoomStyle={getZoomStyle('BACK')}
                      showLabels={showLabels}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="relative h-full w-full p-2 sm:p-3 flex items-center justify-center">
                <span className="absolute top-2.5 left-3 text-[10px] font-semibold uppercase tracking-wider text-ink-2 px-2 py-0.5 rounded bg-surface/90 border border-line z-10">
                  {view === 'BACK' ? 'Back view' : 'Front view'}
                </span>
                <AnatomicalFigureSVG
                  side={view === 'BACK' ? 'BACK' : 'FRONT'}
                  selectedMuscleId={selectedMuscleId}
                  hoveredMuscleId={hoveredMuscleId}
                  onSelect={handleSelect}
                  onHover={setHoveredMuscleId}
                  zoomStyle={getZoomStyle(view === 'BACK' ? 'BACK' : 'FRONT')}
                  showLabels={showLabels && !zoomEnabled}
                />
              </div>
            )}
          </div>
        </div>

        {/* Muscle Quick-Select & Anatomical Guide */}
        <div className={cn('space-y-4', !compact && 'lg:col-span-5')}>
          {compact ? (
            <div>
              <p className="text-xs font-semibold text-muted mb-2">
                {view === 'FRONT' ? 'Front muscles' : 'Back muscles'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {compactChips.map((m) => {
                  const active = selectedMuscleId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelect(active ? null : m.id)}
                      onMouseEnter={() => setHoveredMuscleId(m.id)}
                      onMouseLeave={() => setHoveredMuscleId(null)}
                      className={cn(
                        'min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border',
                        active
                          ? 'bg-brand text-white border-brand'
                          : 'bg-surface-2 border-line text-ink-2 hover:text-ink hover:border-line-strong'
                      )}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {REGION_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                    {group.title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.ids.map((id) => {
                      const m = getMuscleRegionById(id);
                      if (!m) return null;
                      const active = selectedMuscleId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelect(active ? null : m.id)}
                          onMouseEnter={() => setHoveredMuscleId(m.id)}
                          onMouseLeave={() => setHoveredMuscleId(null)}
                          className={cn(
                            'min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border',
                            active
                              ? 'bg-brand text-white border-brand shadow-[var(--shadow-brand)]'
                              : 'bg-surface-2 border-line text-ink-2 hover:text-ink hover:border-line-strong'
                          )}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedRegion ? (
            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink">
                    {selectedRegion.aka}
                  </span>
                  <h3 className="text-base font-semibold text-ink mt-0.5">
                    {selectedRegion.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelect(null)}
                  className="text-xs text-muted hover:text-ink underline underline-offset-2 cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                {selectedRegion.simpleExplain}
              </p>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-2">
                  <Layers className="w-3.5 h-3.5 text-ink-2" />
                  <span>Anatomy breakdown</span>
                </div>
                <div className="space-y-1.5">
                  {selectedRegion.subMuscles.map((sub) => (
                    <div
                      key={sub.name}
                      className="px-3 py-2 rounded-lg bg-surface border border-line"
                    >
                      <div className="text-xs font-semibold text-ink">{sub.name}</div>
                      <div className="text-[11px] text-ink-2 mt-0.5">{sub.role}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-surface border border-l-2 border-l-brand border-line">
                <span className="text-xs font-semibold text-ink block mb-0.5">
                  Form cue
                </span>
                <p className="text-xs text-ink-2 leading-relaxed">{selectedRegion.beginnerTip}</p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="w-3.5 h-3.5 text-brand" />
                <span>Interactive muscle guide</span>
              </div>
              <p className="text-xs text-ink-2 leading-relaxed">
                Tap any muscle on the diagram—including face, jawline &amp; neck—or pick a muscle group above to inspect its anatomy and list targeted exercises.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default InteractiveMuscleMap;
