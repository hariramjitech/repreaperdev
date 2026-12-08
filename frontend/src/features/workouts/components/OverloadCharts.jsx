import React, { useState, useMemo } from 'react';
import { TrendingUp, BarChart3, Activity } from 'lucide-react';
import { formatKg } from '../../../utils/formatters';

export function OverloadCharts({ history = [], nextTarget = null, weeklyTrends = [] }) {
  const [metric, setMetric] = useState('EST_1RM'); // 'EST_1RM' | 'TOP_WEIGHT'
  const [activePointIdx, setActivePointIdx] = useState(null);
  const [activeWeekIdx, setActiveWeekIdx] = useState(null);

  const points = useMemo(() => {
    if (!Array.isArray(history)) return [];
    return history.slice(-16);
  }, [history]);

  const seriesValues = points.map((p) =>
    metric === 'EST_1RM' ? Number(p.estimated1RM) || 0 : Number(p.topWeightKg) || 0
  );
  const goalValue =
    metric === 'EST_1RM'
      ? Number(nextTarget?.loadProgression?.targetWeightKg && nextTarget?.loadProgression?.targetReps
          ? Math.round(
              nextTarget.loadProgression.targetWeightKg *
                (1 + nextTarget.loadProgression.targetReps / 30) *
                10
            ) / 10
          : 0)
      : Number(nextTarget?.loadProgression?.targetWeightKg || 0);

  const allVals = [...seriesValues, ...(goalValue > 0 ? [goalValue] : [])];
  const minVal = allVals.length ? Math.max(0, Math.min(...allVals) * 0.85) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) * 1.08 : 100;
  const span = Math.max(1, maxVal - minVal);

  const W = 560;
  const H = 200;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padL + plotW / 2
        : padL + (idx / (points.length - 1)) * plotW;
    const val = seriesValues[idx];
    const y = padT + plotH - ((val - minVal) / span) * plotH;
    return { x, y, val, item: p, idx };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const goalY =
    goalValue > 0 ? padT + plotH - ((goalValue - minVal) / span) * plotH : null;

  const focusedIdx =
    activePointIdx !== null && coords[activePointIdx]
      ? activePointIdx
      : coords.length - 1;
  const focusedPoint = coords[focusedIdx] || null;

  const firstVal = seriesValues[0] || 0;
  const lastVal = seriesValues[seriesValues.length - 1] || 0;
  const netDelta = Math.round((lastVal - firstVal) * 10) / 10;
  const netPct = firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 1000) / 10 : 0;

  const maxSessionVol = Math.max(1, ...points.map((p) => Number(p.volumeKg) || 0));
  const maxWeeklyVol = Math.max(1, ...weeklyTrends.map((w) => Number(w.volumeKg) || 0));

  return (
    <div className="space-y-5">
      {/* 1. Strength Progression Line/Area Chart */}
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand" />
              <span>Strength Progression Curve</span>
              {points.length >= 2 && (
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded border tabular-nums ${
                    netDelta >= 0
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                      : 'bg-surface-2 border-line text-muted'
                  }`}
                >
                  {netDelta >= 0 ? '+' : ''}
                  {netDelta} kg ({netPct >= 0 ? '+' : ''}
                  {netPct}%)
                </span>
              )}
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Tap or hover any session point to inspect weight, reps, and overload delta
            </p>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-surface-2 border border-line self-start sm:self-auto">
            {[
              { id: 'EST_1RM', label: 'Est. 1RM' },
              { id: 'TOP_WEIGHT', label: 'Top Weight' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  metric === opt.id ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {points.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted">
            Log at least 1 session for this exercise to render its progression graph.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-full overflow-hidden">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none">
                <defs>
                  <linearGradient id="rrOverloadArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E10600" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#E10600" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const gy = padT + t * plotH;
                  const labelVal = Math.round(maxVal - t * span);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        y1={gy}
                        x2={W - padR}
                        y2={gy}
                        stroke="var(--border)"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={gy + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        fill="var(--text-muted)"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* Next Target Goal Reference Line */}
                {goalY !== null && goalY >= padT && goalY <= padT + plotH && (
                  <g>
                    <line
                      x1={padL}
                      y1={goalY}
                      x2={W - padR}
                      y2={goalY}
                      stroke="var(--accent)"
                      strokeDasharray="5 4"
                      strokeOpacity="0.55"
                      strokeWidth="1.2"
                    />
                    <text
                      x={W - padR}
                      y={goalY - 4}
                      textAnchor="end"
                      fontSize="9.5"
                      fill="var(--accent-ink)"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      Target {goalValue}kg
                    </text>
                  </g>
                )}

                {/* Area & Trend Line */}
                {areaPath && <path d={areaPath} fill="url(#rrOverloadArea)" />}
                {coords.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#E10600"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Interactive Session Nodes */}
                {coords.map((c) => {
                  const isFocused = focusedPoint?.idx === c.idx;
                  const isOverloaded = c.item.overloadStatus === 'OVERLOADED';
                  return (
                    <g
                      key={c.idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setActivePointIdx(c.idx)}
                      onClick={() => setActivePointIdx(c.idx)}
                    >
                      <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isFocused ? 5.5 : 4}
                        fill={isOverloaded || isFocused ? '#E10600' : 'var(--bg-surface)'}
                        stroke={isFocused ? '#FFFFFF' : '#E10600'}
                        strokeWidth="2"
                      />
                      {(c.idx === 0 || c.idx === coords.length - 1 || isFocused) && (
                        <text
                          x={c.x}
                          y={H - 8}
                          textAnchor={c.idx === 0 ? 'start' : c.idx === coords.length - 1 ? 'end' : 'middle'}
                          fontSize="9.5"
                          fill="var(--text-muted)"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {String(c.item.date || '').slice(5)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {focusedPoint && (
              <div className="p-3 rounded-lg bg-surface-2 border border-line flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <div>
                  <span className="font-semibold text-ink">{focusedPoint.item.date}</span>
                  <span className="text-muted"> · {focusedPoint.item.workoutTitle || 'Session'}</span>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-ink-2">
                    Top: <strong className="text-ink">{focusedPoint.item.topWeightKg}kg × {focusedPoint.item.topReps}</strong>
                  </span>
                  <span className="text-brand-ink font-bold">
                    1RM: {formatKg(focusedPoint.item.estimated1RM)}
                  </span>
                  <span className="text-ink-2 hidden sm:inline">
                    Vol: {formatKg(focusedPoint.item.volumeKg)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Per-Session Volume Bars & 8-Week Total Volume Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {points.length > 0 && (
          <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-semibold text-ink flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand" />
                <span>Session Volume Trend</span>
              </h3>
              <span className="text-[11px] font-mono text-muted">Last {points.length} sessions</span>
            </div>

            <div className="h-36 flex items-end gap-1.5 pt-4">
              {points.map((p, idx) => {
                const vol = Number(p.volumeKg) || 0;
                const heightPct = Math.max(10, Math.round((vol / maxSessionVol) * 100));
                const isOverloaded = p.overloadStatus === 'OVERLOADED';
                const isSelected = focusedPoint?.idx === idx;
                return (
                  <button
                    key={p.workoutId || idx}
                    type="button"
                    onClick={() => setActivePointIdx(idx)}
                    aria-label={`${p.date}: ${formatKg(vol)}`}
                    title={`${p.date}: ${formatKg(vol)}`}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1 group cursor-pointer"
                  >
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        isSelected
                          ? 'bg-brand ring-2 ring-white/40'
                          : isOverloaded
                            ? 'bg-brand/85 group-hover:bg-brand'
                            : 'bg-surface-3 group-hover:bg-ink-2/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted border-t border-line pt-2 tabular-nums">
              <span>Red = overload achieved</span>
              <span>Peak: {formatKg(maxSessionVol)}</span>
            </div>
          </div>
        )}

        {Array.isArray(weeklyTrends) && weeklyTrends.length > 0 && (
          <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-semibold text-ink flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-brand" />
                <span>Weekly Volume (8 Weeks)</span>
              </h3>
              <span className="text-[11px] font-mono text-muted tabular-nums">
                {activeWeekIdx !== null && weeklyTrends[activeWeekIdx]
                  ? `${weeklyTrends[activeWeekIdx].week}: ${formatKg(weeklyTrends[activeWeekIdx].volumeKg)}`
                  : `Peak: ${formatKg(maxWeeklyVol)}`}
              </span>
            </div>

            <div className="h-36 flex items-end gap-2 pt-4">
              {weeklyTrends.map((w, idx) => {
                const vol = Number(w.volumeKg) || 0;
                const heightPct = Math.max(10, Math.round((vol / maxWeeklyVol) * 100));
                const isPeak = vol === maxWeeklyVol;
                return (
                  <button
                    key={w.week}
                    type="button"
                    onMouseEnter={() => setActiveWeekIdx(idx)}
                    onClick={() => setActiveWeekIdx(idx)}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1 cursor-pointer group"
                  >
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        activeWeekIdx === idx || isPeak
                          ? 'bg-brand'
                          : 'bg-surface-3 group-hover:bg-brand/70'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[9px] font-mono text-muted truncate max-w-full">
                      {w.week.replace(/^\d{4}-/, '')}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted border-t border-line pt-2 tabular-nums">
              <span>Total tracked weeks: {weeklyTrends.length}</span>
              <span>Avg: {formatKg(Math.round(weeklyTrends.reduce((s, w) => s + w.volumeKg, 0) / weeklyTrends.length))}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default OverloadCharts;
