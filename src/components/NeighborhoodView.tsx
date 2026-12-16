'use client';

import React, { useMemo, useState } from 'react';
import {
  getNeighborhoodNotes,
  NEIGHBORHOOD_METRICS,
  NEIGHBORHOOD_ROWS,
} from '@/lib/neighborhood-data';

export function NeighborhoodView() {
  const [scopeId, setScopeId] = useState<number>(0); // 0 = Toàn phường, 1..18 = Khu phố
  const [metricIdx, setMetricIdx] = useState<number>(1); // Mặc định: Nhân khẩu thực tế cư trú
  const [expanded, setExpanded] = useState(false);

  const fmt = (n: number | null | undefined) =>
    n == null ? 'Chưa có số liệu' : n.toLocaleString('vi-VN');

  const scopedRows = useMemo(() => {
    return scopeId ? [NEIGHBORHOOD_ROWS[scopeId - 1]] : NEIGHBORHOOD_ROWS;
  }, [scopeId]);

  const sumMetric = (j: number) => {
    const vals = scopedRows
      .map((r) => r[j])
      .filter((x): x is number => x !== null && x !== undefined);
    return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  };

  const ranking = useMemo(() => {
    return NEIGHBORHOOD_ROWS.map((r, i) => ({
      id: i + 1,
      v: r[metricIdx],
    })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  }, [metricIdx]);

  const maxVal = Math.max(1, ranking[0]?.v ?? 1);
  const shownRanking = scopeId
    ? ranking.filter((a) => a.id === scopeId)
    : ranking.slice(0, expanded ? 18 : 6);

  const notes = useMemo(() => getNeighborhoodNotes(scopeId), [scopeId]);
  const activeMetric = NEIGHBORHOOD_METRICS[metricIdx];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl p-5 border border-slate-200/90 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Tình hình địa bàn 18 khu phố — Tháng 11/2026
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng hợp số liệu cư trú, ANTT và cơ sở kinh doanh có điều kiện từ 18 khu phố
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full sm:w-auto">
          <select
            value={scopeId}
            onChange={(e) => setScopeId(Number(e.target.value))}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800"
          >
            <option value={0}>Toàn phường (18 khu phố)</option>
            {NEIGHBORHOOD_ROWS.map((_, i) => (
              <option key={i + 1} value={i + 1}>
                Khu phố {i + 1}
              </option>
            ))}
          </select>

          <select
            value={metricIdx}
            onChange={(e) => setMetricIdx(Number(e.target.value))}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-800"
          >
            {NEIGHBORHOOD_METRICS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3 KPI nổi bật */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 9, 10].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-xl p-4 border border-slate-200/90"
          >
            <div className="text-xs font-medium text-slate-500">
              {NEIGHBORHOOD_METRICS[idx].name}
            </div>
            <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
              {fmt(sumMetric(idx))}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {scopeId ? `Khu phố ${scopeId}` : 'Toàn phường Phú Thọ'}
            </div>
          </div>
        ))}
      </div>

      {/* So sánh 18 khu phố + Bảng chi tiết */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bg-white rounded-xl p-5 border border-slate-200/90 space-y-4">
          <div>
            <div className="text-xs font-medium text-slate-500">
              So sánh khu phố
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
              {activeMetric.name} ({activeMetric.unit})
            </h3>
          </div>

          <div className="space-y-2.5">
            {shownRanking.map((item) => {
              const pct = ((item.v ?? 0) / maxVal) * 100;
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-[88px_1fr_auto] items-center gap-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setScopeId(item.id)}
                    className="text-left font-medium text-slate-700 hover:text-[#0f4c81] cursor-pointer"
                  >
                    Khu phố {item.id}
                  </button>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0f4c81] rounded-full transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {fmt(item.v)}
                  </span>
                </div>
              );
            })}
          </div>

          {!scopeId ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="px-3 py-1.5 text-xs font-medium text-[#0f4c81] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
            >
              {expanded ? 'Thu gọn còn 6 khu phố' : 'Xem đủ 18 khu phố'}
            </button>
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>
                Cao nhất toàn phường: {fmt(ranking[0]?.v)} {activeMetric.unit}
              </span>
              <button
                type="button"
                onClick={() => setScopeId(0)}
                className="text-[#0f4c81] font-medium hover:underline cursor-pointer"
              >
                Xem toàn phường
              </button>
            </div>
          )}
        </div>

        <div className="xl:col-span-6 bg-white rounded-xl border border-slate-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Số liệu chi tiết ({scopeId ? `Khu phố ${scopeId}` : 'Toàn phường'})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Chỉ tiêu</th>
                  <th className="px-4 py-2.5 font-medium text-right">Số liệu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {NEIGHBORHOOD_METRICS.map((m) => {
                  const val = sumMetric(m.id);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-slate-700">{m.name}</td>
                      <td className="px-4 py-2 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {fmt(val)}
                        {val != null ? ` ${m.unit}` : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Đối chiếu báo cáo gốc */}
      <details className="bg-white rounded-xl p-5 border border-slate-200/90">
        <summary className="text-sm font-semibold text-slate-900 cursor-pointer">
          Đối chiếu báo cáo gốc ({notes.length} ghi chú)
        </summary>
        <ul className="mt-3 space-y-1.5 text-xs text-slate-600 list-disc pl-5">
          {(notes.length
            ? notes
            : ['Không có ghi chú đối chiếu cho khu phố này.']
          ).map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
