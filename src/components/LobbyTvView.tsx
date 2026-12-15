'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  ShieldAlert,
  TrendingUp,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { IndicatorItem, ReportPeriodKey } from '@/types/indicator';
import { WARD_INFO } from '@/lib/seed-indicators';
import { getPeriodLabel } from '@/lib/status-engine';
import {
  SectorProgressBars,
  SectorStat,
  StatusDonutChart,
  TrendLineChart,
  TrendPoint,
} from './Charts';

interface Props {
  indicators: IndicatorItem[];
  activePeriod: ReportPeriodKey;
  sectorStats: SectorStat[];
  trendPoints: TrendPoint[];
  counts: {
    total: number;
    dat_vuot: number;
    dung_tien_do: number;
    nguy_co_cham: number;
    cham_chua_dat: number;
  };
  onExitTv: () => void;
}

export function LobbyTvView({
  indicators,
  activePeriod,
  sectorStats,
  trendPoints,
  counts,
  onExitTv,
}: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [clock, setClock] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const achievedPct =
    counts.total > 0 ? Math.round((counts.dat_vuot / counts.total) * 1000) / 10 : 0;
  const validRates = indicators
    .map((i) => i.periodEntries[activePeriod]?.completionRate)
    .filter((r): r is number => r !== null && !Number.isNaN(r));
  const avgCompletion =
    validRates.length > 0
      ? Math.round(
          (validRates.reduce((acc, v) => acc + Math.min(v, 100), 0) / validRates.length) *
            10
        ) / 10
      : achievedPct;

  const firstTrend = trendPoints[0]?.rate ?? 0;
  const lastTrend = trendPoints[trendPoints.length - 1]?.rate ?? achievedPct;
  const deltaStart = Math.round((lastTrend - firstTrend) * 10) / 10;
  const gapToAnnual = Math.max(
    0,
    Math.round((WARD_INFO.annualTargetRate - avgCompletion) * 10) / 10
  );

  const redIndicators = indicators.filter(
    (i) => i.periodEntries[activePeriod]?.status === 'cham_chua_dat'
  );
  const yellowIndicators = indicators.filter(
    (i) => i.periodEntries[activePeriod]?.status === 'nguy_co_cham'
  );
  const directives = indicators
    .map((i) => i.periodEntries[activePeriod]?.directiveNeeded)
    .filter((d): d is string => Boolean(d && d.trim()))
    .slice(0, 4);

  const pctOf = (val: number) =>
    ((val / Math.max(counts.total, 1)) * 100).toFixed(1).replace('.', ',');

  return (
    <div className="min-h-screen bg-[#071529] text-slate-100 p-5 lg:p-6 flex flex-col gap-5">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-4">
          <img
            src="/images/quoc-huy.png"
            alt="Quốc huy Việt Nam"
            className="w-11 h-11 object-contain shrink-0"
          />
          <div>
            <div className="text-xs font-medium text-amber-300">
              Ủy ban nhân dân Phường Phú Thọ
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white mt-0.5">
              Bảng điều hành chỉ tiêu Kinh tế – Xã hội năm 2026
            </h1>
            <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
              <span>Kỳ báo cáo: {getPeriodLabel(activePeriod)}</span>
              {clock && (
                <>
                  <span>·</span>
                  <span className="tabular-nums text-slate-300">{clock}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 border border-white/10 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" strokeWidth={1.5} /> Thu gọn
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" strokeWidth={1.5} /> Toàn màn hình TV
              </>
            )}
          </button>
          <button
            onClick={onExitTv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-xs font-medium border border-sky-400/25 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Về trang quản trị
          </button>
        </div>
      </header>

      {/* Main 12-col Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1">
        {/* Left Sidebar: Emblem + Title + Map + Ward Info */}
        <aside className="xl:col-span-2 flex flex-col gap-3">
          <div className="flex flex-col items-center text-center pt-1 pb-2 border-b border-white/10">
            <img
              src="/images/quoc-huy.png"
              alt="Quốc huy Việt Nam"
              className="w-16 h-16 object-contain mb-2"
            />
            <div className="text-xs font-semibold text-white leading-snug uppercase">
              Ủy ban nhân dân
            </div>
            <div className="text-sm font-semibold text-white leading-snug uppercase">
              Phường Phú Thọ
            </div>
          </div>

          <div className="relative flex-1 min-h-64 flex flex-col items-center justify-center p-1">
            {/* Compass & Zoom */}
            <div className="w-full flex items-center justify-between text-xs text-slate-300 mb-1 px-1">
              <span className="inline-flex items-center gap-1 font-semibold text-sky-200">
                <span className="w-5 h-5 rounded-full border border-sky-400/50 flex items-center justify-center text-[10px]">
                  N
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowFullMap(true)}
                className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
                title="Phóng to bản đồ"
              >
                <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                Phóng to
              </button>
            </div>

            {/* Transparent Ward Map floating directly on dark navy */}
            <button
              type="button"
              onClick={() => setShowFullMap(true)}
              className="relative w-full h-72 xl:h-80 flex items-center justify-center cursor-pointer group"
            >
              <img
                src="/images/ban-do-phuong-phu-tho-transparent.png"
                alt="Bản đồ hành chính Phường Phú Thọ"
                className="w-full h-full object-contain drop-shadow-[0_0_14px_rgba(56,189,248,0.35)] group-hover:scale-[1.02] transition-transform duration-200"
              />
              {/* Crisp white neighboring ward labels */}
              <span className="pointer-events-none absolute top-4 left-2 text-[11px] font-medium text-sky-100/90">
                P. Tân Hòa
              </span>
              <span className="pointer-events-none absolute top-14 right-1 text-[11px] font-medium text-sky-100/90">
                P. Diên Hồng
              </span>
              <span className="pointer-events-none absolute top-1/2 left-0 -translate-y-4 text-[11px] font-medium text-sky-100/90">
                P. Hòa Bình
              </span>
              <span className="pointer-events-none absolute bottom-12 left-1 text-[11px] font-medium text-sky-100/90">
                P. Bình Thới
              </span>
              <span className="pointer-events-none absolute bottom-4 right-1 text-[11px] font-medium text-sky-100/90">
                P. Minh Phụng
              </span>
            </button>
          </div>

          <div className="rounded-xl bg-[#0d213d] border border-white/10 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-medium text-slate-300 border-b border-white/10 pb-2.5 mb-3.5">
                Thông tin chung
              </h3>
              <div className="space-y-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-400 text-xs">
                    <Users className="w-4 h-4" strokeWidth={1.5} /> Dân số
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {WARD_INFO.population}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-400 text-xs">
                    <Home className="w-4 h-4" strokeWidth={1.5} /> Số hộ dân
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {WARD_INFO.households}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-400 text-xs">
                    <MapPin className="w-4 h-4" strokeWidth={1.5} /> Diện tích
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {WARD_INFO.area}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-400 text-xs">
                    <Layers className="w-4 h-4" strokeWidth={1.5} /> Tổ dân phố
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {WARD_INFO.neighborhoods}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Hiển thị tại sảnh UBND</span>
            </div>
          </div>
        </aside>

        {/* Center Main Charts */}
        <section className="xl:col-span-7 flex flex-col gap-5">
          {/* 6 Unified High-Contrast KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl bg-[#0d213d] border border-white/10 p-4">
              <div className="text-xs text-slate-400 font-medium">Tổng chỉ tiêu</div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {counts.total}
              </div>
              <div className="text-xs text-slate-400 mt-1">Năm 2026</div>
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 border-t-2 border-t-emerald-500 p-4">
              <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Đạt / Vượt
              </div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {counts.dat_vuot}
              </div>
              <div className="text-xs tabular-nums text-slate-400 mt-1">
                {pctOf(counts.dat_vuot)}% tổng số
              </div>
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 border-t-2 border-t-blue-500 p-4">
              <div className="flex items-center gap-1.5 text-xs text-sky-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Đúng tiến độ
              </div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {counts.dung_tien_do}
              </div>
              <div className="text-xs tabular-nums text-slate-400 mt-1">
                {pctOf(counts.dung_tien_do)}% tổng số
              </div>
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 border-t-2 border-t-amber-500 p-4">
              <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Nguy cơ chậm
              </div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {counts.nguy_co_cham}
              </div>
              <div className="text-xs tabular-nums text-slate-400 mt-1">
                {pctOf(counts.nguy_co_cham)}% tổng số
              </div>
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 border-t-2 border-t-red-500 p-4">
              <div className="flex items-center gap-1.5 text-xs text-red-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Chậm / Chưa đạt
              </div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {counts.cham_chua_dat}
              </div>
              <div className="text-xs tabular-nums text-slate-400 mt-1">
                {pctOf(counts.cham_chua_dat)}% tổng số
              </div>
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 border-t-2 border-t-sky-400 p-4">
              <div className="text-xs text-sky-200 font-medium">Đạt mục tiêu</div>
              <div className="text-3xl font-semibold tabular-nums text-white mt-1.5">
                {achievedPct.toFixed(1).replace('.', ',')}%
              </div>
              <div className="text-xs tabular-nums text-slate-400 flex items-center gap-1 mt-1">
                <TrendingUp className="w-3.5 h-3.5 text-sky-400" strokeWidth={1.5} />
                TB: {avgCompletion.toFixed(1).replace('.', ',')}%
              </div>
            </div>
          </div>

          {/* 2 Middle Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-[#0d213d] border border-white/10 p-5">
              <h3 className="text-sm font-semibold text-slate-100 mb-4">
                1. Cơ cấu thực hiện {counts.total} chỉ tiêu
              </h3>
              <StatusDonutChart counts={counts} total={counts.total} dark />
            </div>

            <div className="rounded-xl bg-[#0d213d] border border-white/10 p-5">
              <h3 className="text-sm font-semibold text-slate-100 mb-4">
                2. Kết quả thực hiện theo lĩnh vực
              </h3>
              <SectorProgressBars stats={sectorStats} dark />
            </div>
          </div>

          {/* Bottom Trend Chart */}
          <div className="rounded-xl bg-[#0d213d] border border-white/10 p-5 flex-1">
            <h3 className="text-sm font-semibold text-slate-100 mb-3">
              3. Xu hướng tỷ lệ chỉ tiêu đạt mục tiêu qua các tháng
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-9">
                <TrendLineChart points={trendPoints} dark showBars />
              </div>
              <div className="lg:col-span-3 space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                  <div className="text-slate-400">So với đầu năm</div>
                  <div className="text-emerald-400 font-semibold text-base tabular-nums mt-0.5">
                    {deltaStart >= 0 ? `+${deltaStart}` : deltaStart} điểm %
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                  <div className="text-slate-400">Mục tiêu cả năm</div>
                  <div className="text-white font-semibold text-base tabular-nums mt-0.5">
                    ≥ {WARD_INFO.annualTargetRate},0%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                  <div className="text-slate-400">Khoảng cách còn lại</div>
                  <div className="text-amber-300 font-semibold text-base tabular-nums mt-0.5">
                    {gapToAnnual.toFixed(1).replace('.', ',')}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Focus Directives */}
        <aside className="xl:col-span-3 flex flex-col">
          <div className="rounded-xl bg-[#0d213d] border border-white/10 p-5 flex-1 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <ShieldAlert className="w-4 h-4 text-red-400" strokeWidth={1.5} />
              <h3 className="text-sm font-semibold text-white">Trọng tâm chỉ đạo</h3>
            </div>

            {/* Red box */}
            <div className="rounded-lg bg-red-950/35 border border-red-500/25 p-3.5">
              <div className="text-xs font-semibold text-red-300 mb-2.5 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {redIndicators.length} chỉ tiêu chậm / chưa đạt
              </div>
              <ul className="space-y-2.5 text-xs">
                {redIndicators.slice(0, 4).map((ind) => {
                  const e = ind.periodEntries[activePeriod];
                  return (
                    <li
                      key={ind.code}
                      className="border-b border-red-500/15 pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="font-medium text-slate-100">
                        <span className="tabular-nums text-red-300 mr-1.5">
                          {ind.code}
                        </span>
                        {ind.name}
                      </div>
                      <div className="text-slate-400 tabular-nums mt-0.5">
                        {ind.leadUnit} · Đạt {e.completionRate ?? 0}% (KH: {ind.target2026Text})
                      </div>
                    </li>
                  );
                })}
                {redIndicators.length === 0 && (
                  <li className="text-emerald-300 text-xs">
                    Không có chỉ tiêu chậm tiến độ
                  </li>
                )}
              </ul>
            </div>

            {/* Yellow box */}
            <div className="rounded-lg bg-amber-950/30 border border-amber-500/25 p-3.5">
              <div className="text-xs font-semibold text-amber-300 mb-2.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" strokeWidth={1.5} />
                {yellowIndicators.length} chỉ tiêu nguy cơ chậm
              </div>
              <ul className="space-y-2 text-xs">
                {yellowIndicators.slice(0, 5).map((ind) => {
                  const e = ind.periodEntries[activePeriod];
                  return (
                    <li
                      key={ind.code}
                      className="flex items-start justify-between gap-2 text-slate-200"
                    >
                      <span className="line-clamp-1">
                        <span className="tabular-nums text-amber-300 font-medium mr-1">
                          {ind.code}
                        </span>
                        {ind.name}
                      </span>
                      <span className="shrink-0 font-medium tabular-nums text-amber-300">
                        {e.completionRate ?? '-'}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Key Directives */}
            <div className="rounded-lg bg-white/[0.04] border border-white/10 p-3.5 flex-1">
              <div className="text-xs font-semibold text-sky-200 mb-2.5">
                Nhiệm vụ, giải pháp trọng tâm
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                {directives.map((d, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {showFullMap && (
        <div
          onClick={() => setShowFullMap(false)}
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200"
          >
            <div className="px-4 py-3 bg-[#0d213d] text-white flex items-center justify-between">
              <span className="text-sm font-semibold">
                Bản đồ địa giới hành chính Phường Phú Thọ
              </span>
              <button
                type="button"
                onClick={() => setShowFullMap(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-white">
              <img
                src="/images/ban-do-phuong-phu-tho.png"
                alt="Bản đồ hành chính Phường Phú Thọ"
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
