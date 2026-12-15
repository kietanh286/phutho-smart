'use client';

import React from 'react';
import { IndicatorStatus, SectorName } from '@/types/indicator';
import { STATUS_META } from '@/lib/status-engine';

interface StatusCount {
  dat_vuot: number;
  dung_tien_do: number;
  nguy_co_cham: number;
  cham_chua_dat: number;
}

export function StatusDonutChart({
  counts,
  total,
  dark = false,
}: {
  counts: StatusCount;
  total: number;
  dark?: boolean;
}) {
  const segments: { key: IndicatorStatus; value: number; color: string }[] = [
    { key: 'dat_vuot', value: counts.dat_vuot, color: '#15803d' },
    { key: 'dung_tien_do', value: counts.dung_tien_do, color: '#1d4ed8' },
    { key: 'nguy_co_cham', value: counts.nguy_co_cham, color: '#d97706' },
    { key: 'cham_chua_dat', value: counts.cham_chua_dat, color: '#dc2626' },
  ];

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-6">
      <div className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}
            strokeWidth="24"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value <= 0) return null;
              const segLen = (seg.value / total) * circumference;
              const dashArray = `${segLen} ${circumference - segLen}`;
              const dashOffset = -accumulated;
              accumulated += segLen;
              return (
                <circle
                  key={seg.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="24"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`text-3xl font-semibold tabular-nums leading-none ${
              dark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {total}
          </span>
          <span
            className={`text-xs font-medium mt-1 ${
              dark ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            chỉ tiêu
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-1 gap-x-5 gap-y-2.5 text-sm w-full sm:w-auto">
        {segments.map((seg) => {
          const pct =
            total > 0
              ? ((seg.value / total) * 100).toFixed(1).replace('.', ',')
              : '0,0';
          return (
            <div key={seg.key} className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <div>
                <div
                  className={`font-medium leading-tight ${
                    dark ? 'text-slate-100' : 'text-slate-800'
                  }`}
                >
                  {STATUS_META[seg.key].label}
                </div>
                <div
                  className={`text-xs tabular-nums ${
                    dark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {seg.value} chỉ tiêu · {pct}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface SectorStat {
  sector: SectorName;
  total: number;
  dat_vuot: number;
  dung_tien_do: number;
  nguy_co_cham: number;
  cham_chua_dat: number;
}

export function SectorProgressBars({
  stats,
  dark = false,
}: {
  stats: SectorStat[];
  dark?: boolean;
}) {
  return (
    <div className="space-y-3.5">
      {stats.map((item) => {
        const total = item.total || 1;
        const bars: { key: IndicatorStatus; count: number; color: string }[] = [
          { key: 'dat_vuot', count: item.dat_vuot, color: '#15803d' },
          { key: 'dung_tien_do', count: item.dung_tien_do, color: '#1d4ed8' },
          { key: 'nguy_co_cham', count: item.nguy_co_cham, color: '#d97706' },
          { key: 'cham_chua_dat', count: item.cham_chua_dat, color: '#dc2626' },
        ];
        return (
          <div key={item.sector}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span
                className={`font-medium ${
                  dark ? 'text-slate-100' : 'text-slate-700'
                }`}
              >
                {item.sector}
              </span>
              <span
                className={`tabular-nums ${
                  dark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {item.total} chỉ tiêu
              </span>
            </div>
            <div
              className={`h-6 w-full rounded-md overflow-hidden flex ${
                dark ? 'bg-white/5' : 'bg-slate-100'
              }`}
            >
              {bars.map((b) => {
                if (b.count === 0) return null;
                const widthPct = (b.count / total) * 100;
                return (
                  <div
                    key={b.key}
                    style={{ width: `${widthPct}%`, backgroundColor: b.color }}
                    className="h-full flex items-center justify-center text-xs font-medium tabular-nums text-white border-r border-white/15 last:border-r-0 transition-[width] duration-300 ease-out"
                    title={`${STATUS_META[b.key].label}: ${b.count} chỉ tiêu`}
                  >
                    {b.count}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
        {(
          [
            'dat_vuot',
            'dung_tien_do',
            'nguy_co_cham',
            'cham_chua_dat',
          ] as IndicatorStatus[]
        ).map((k) => (
          <div key={k} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: STATUS_META[k].colorHex }}
            />
            <span className={dark ? 'text-slate-300' : 'text-slate-600'}>
              {STATUS_META[k].label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface TrendPoint {
  label: string;
  rate: number;
}

export function TrendLineChart({
  points,
  dark = false,
  showBars = false,
}: {
  points: TrendPoint[];
  dark?: boolean;
  showBars?: boolean;
}) {
  const width = 620;
  const height = 210;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const coords = points.map((p, i) => {
    const x =
      points.length > 1
        ? padLeft + (i / (points.length - 1)) * chartW
        : padLeft + chartW / 2;
    const y =
      padTop + chartH - (Math.min(100, Math.max(0, p.rate)) / 100) * chartH;
    return { ...p, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x},${padTop + chartH} ${polylinePoints} ${
          coords[coords.length - 1].x
        },${padTop + chartH}`
      : '';
  const gridTicks = [0, 25, 50, 75, 100];

  return (
    <div className="w-full overflow-x-auto pb-1">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-auto">
        {gridTicks.map((tick) => {
          const y = padTop + chartH - (tick / 100) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill={dark ? '#94a3b8' : '#64748b'}
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {showBars &&
          coords.map((c) => {
            const barW = Math.min(32, chartW / Math.max(points.length * 1.8, 1));
            const barH = padTop + chartH - c.y;
            return (
              <rect
                key={`bar-${c.label}`}
                x={c.x - barW / 2}
                y={c.y}
                width={barW}
                height={barH}
                rx="4"
                fill={dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(21, 128, 61, 0.12)'}
              />
            );
          })}

        {!showBars && areaPoints && (
          <polygon
            points={areaPoints}
            fill={dark ? 'rgba(74, 222, 128, 0.08)' : 'rgba(21, 128, 61, 0.07)'}
          />
        )}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke={dark ? '#38bdf8' : '#15803d'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c) => (
          <g key={c.label}>
            <circle
              cx={c.x}
              cy={c.y}
              r="4"
              fill={dark ? '#38bdf8' : '#15803d'}
              stroke={dark ? '#0d213d' : '#ffffff'}
              strokeWidth="2"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={dark ? '#e2e8f0' : '#1e293b'}
            >
              {c.rate.toFixed(1).replace('.0', '').replace('.', ',')}%
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="11"
              fontWeight="500"
              fill={dark ? '#94a3b8' : '#475569'}
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
