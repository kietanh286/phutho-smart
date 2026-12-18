'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Download,
  FileSpreadsheet,
  Flag,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  IndicatorItem,
  IndicatorStatus,
  PeriodEntry,
  ReportPeriodKey,
  SectorName,
  SyncConfig,
} from '@/types/indicator';
import { createInitialIndicators, WARD_INFO } from '@/lib/seed-indicators';
import {
  getDefaultPeriodForDate,
  getPeriodLabel,
  getPeriodMonthIndex,
  MONTHLY_TREND_KEYS,
  REPORT_PERIODS,
  SECTORS,
  STATUS_META,
} from '@/lib/status-engine';
import {
  SectorProgressBars,
  SectorStat,
  StatusDonutChart,
  TrendLineChart,
  TrendPoint,
} from './Charts';
import {
  IndicatorDetailModal,
  IndicatorMetaUpdate,
} from './IndicatorDetailModal';
import { LobbyTvView } from './LobbyTvView';
import { GoogleSheetModal } from './GoogleSheetModal';
import { NeighborhoodView } from './NeighborhoodView';
import { AddIndicatorModal } from './AddIndicatorModal';

type NavTab = 'overview' | 'directory' | 'directives' | 'updates' | 'neighborhoods';

export function DashboardApp({ onLogout }: { onLogout?: () => void } = {}) {
  const [indicators, setIndicators] = useState<IndicatorItem[]>(() =>
    createInitialIndicators()
  );
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [tvMode, setTvMode] = useState(false);
  const [showSheetModal, setShowSheetModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const [syncConfig, setSyncConfig] = useState<SyncConfig>({
    activePeriod: 'NAM',
    periodDeadline: '31/12/2026',
    googleSheetUrl: '',
    appsScriptUrl: '',
    lastSyncedAt: null,
    mode: 'simulation',
  });

  // Bộ lọc
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriodKey>('NAM');
  const [selectedSector, setSelectedSector] = useState<SectorName | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<IndicatorStatus | 'ALL'>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [remindedUnit, setRemindedUnit] = useState<string | null>(null);
  const [editingUnit, setEditingUnit] = useState<string | null>(null);
  const [editingFocalName, setEditingFocalName] = useState('');
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/indicators', { cache: 'no-store' });
        if (res.ok && active) {
          const data = (await res.json()) as {
            indicators?: IndicatorItem[];
            syncConfig?: SyncConfig;
            backend?: 'redis' | 'file' | 'seed';
          };
          if (
            (data.backend === 'redis' || data.backend === 'file') &&
            Array.isArray(data.indicators) &&
            data.indicators.length > 0
          ) {
            setIndicators(data.indicators);
            if (data.syncConfig) {
              setSyncConfig(data.syncConfig);
              if (data.syncConfig.activePeriod) {
                setSelectedPeriod(data.syncConfig.activePeriod);
              }
            }
            hydratedRef.current = true;
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }

      if (!active) return;
      try {
        const savedIndicators = localStorage.getItem('phutho_indicators_2026_v4');
        const savedConfig = localStorage.getItem('phutho_sync_config_2026_v4');
        if (savedIndicators) {
          const parsed = JSON.parse(savedIndicators);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setIndicators(parsed);
          }
        }
        if (savedConfig) {
          const parsedCfg = JSON.parse(savedConfig) as SyncConfig;
          setSyncConfig(parsedCfg);
          if (parsedCfg.activePeriod) {
            setSelectedPeriod(parsedCfg.activePeriod);
          }
        } else {
          const latestPeriod = getDefaultPeriodForDate(new Date());
          setSelectedPeriod(latestPeriod);
          setSyncConfig((prev) => ({ ...prev, activePeriod: latestPeriod }));
        }
      } catch {
        // Ignore invalid localStorage data
      } finally {
        hydratedRef.current = true;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem('phutho_indicators_2026_v4', JSON.stringify(indicators));
      localStorage.setItem('phutho_sync_config_2026_v4', JSON.stringify(syncConfig));
    } catch {
      // Ignore storage quota errors
    }
    fetch('/api/indicators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ indicators, syncConfig }),
    }).catch(() => {});
  }, [indicators, syncConfig]);

  const allUnits = useMemo(() => {
    return Array.from(new Set(indicators.map((i) => i.leadUnit)));
  }, [indicators]);

  // Lọc danh sách hiển thị
  const filteredIndicators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return indicators.filter((ind) => {
      if (selectedSector !== 'ALL' && ind.sector !== selectedSector) return false;
      if (selectedUnit !== 'ALL' && ind.leadUnit !== selectedUnit) return false;
      const entry = ind.periodEntries[selectedPeriod];
      if (selectedStatus !== 'ALL' && entry?.status !== selectedStatus) return false;
      if (q) {
        const hay = `${ind.code} ${ind.name} ${ind.leadUnit} ${ind.sector}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [indicators, selectedPeriod, selectedSector, selectedStatus, selectedUnit, searchQuery]);

  // Thống kê tổng quan (theo kỳ đã chọn & bộ lọc lĩnh vực nếu có)
  const scopedForStats = useMemo(() => {
    return indicators.filter((ind) => {
      if (selectedSector !== 'ALL' && ind.sector !== selectedSector) return false;
      if (selectedUnit !== 'ALL' && ind.leadUnit !== selectedUnit) return false;
      return true;
    });
  }, [indicators, selectedSector, selectedUnit]);

  const counts = useMemo(() => {
    const res = {
      total: scopedForStats.length,
      dat_vuot: 0,
      dung_tien_do: 0,
      nguy_co_cham: 0,
      cham_chua_dat: 0,
      missingUpdate: 0,
    };
    scopedForStats.forEach((ind) => {
      const e = ind.periodEntries[selectedPeriod];
      if (!e) return;
      res[e.status]++;
      if (!e.isUpdatedForPeriod) res.missingUpdate++;
    });
    return res;
  }, [scopedForStats, selectedPeriod]);

  const achievedPct =
    counts.total > 0
      ? ((counts.dat_vuot / counts.total) * 100).toFixed(2).replace('.', ',')
      : '0,00';

  const sectorStats: SectorStat[] = useMemo(() => {
    return SECTORS.map((sec) => {
      const items = indicators.filter((i) => i.sector === sec);
      const st: SectorStat = {
        sector: sec,
        total: items.length,
        dat_vuot: 0,
        dung_tien_do: 0,
        nguy_co_cham: 0,
        cham_chua_dat: 0,
      };
      items.forEach((i) => {
        const s = i.periodEntries[selectedPeriod]?.status;
        if (s) st[s]++;
      });
      return st;
    });
  }, [indicators, selectedPeriod]);

  // Xu hướng qua các tháng (T1..kỳ hiện tại hoặc tối thiểu 6 tháng đầu năm)
  const trendPoints: TrendPoint[] = useMemo(() => {
    const monthIdx = getPeriodMonthIndex(selectedPeriod);
    const sliceEnd = Math.max(monthIdx, 6);
    const keys = MONTHLY_TREND_KEYS.slice(0, sliceEnd);
    return keys.map((k) => {
      const pMeta = REPORT_PERIODS.find((r) => r.key === k);
      const total = indicators.length || 1;
      const passed = indicators.filter(
        (i) => i.periodEntries[k]?.status === 'dat_vuot'
      ).length;
      return {
        label: pMeta?.shortLabel ?? k,
        rate: Math.round((passed / total) * 10000) / 100,
      };
    });
  }, [indicators, selectedPeriod]);

  // Phân hệ d: Tiến độ cập nhật theo đơn vị
  const unitUpdateStats = useMemo(() => {
    return allUnits.map((unit) => {
      const unitItems = indicators.filter((i) => i.leadUnit === unit);
      const updatedItems = unitItems.filter(
        (i) => i.periodEntries[selectedPeriod]?.isUpdatedForPeriod
      );
      const missingItems = unitItems.filter(
        (i) => !i.periodEntries[selectedPeriod]?.isUpdatedForPeriod
      );
      const latestAt = updatedItems
        .map((i) => i.periodEntries[selectedPeriod]?.updatedAt || '')
        .sort()
        .pop();
      return {
        unit,
        focalPerson: unitItems[0]?.focalPerson || '',
        total: unitItems.length,
        updatedCount: updatedItems.length,
        missingCount: missingItems.length,
        missingCodes: missingItems.map((m) => m.code),
        latestAt: latestAt || 'Chưa cập nhật',
      };
    });
  }, [allUnits, indicators, selectedPeriod]);

  // Phân hệ c: Trọng tâm chỉ đạo
  const directiveIndicators = useMemo(() => {
    return filteredIndicators.filter((i) => {
      const s = i.periodEntries[selectedPeriod]?.status;
      return s === 'cham_chua_dat' || s === 'nguy_co_cham';
    });
  }, [filteredIndicators, selectedPeriod]);

  const selectedIndicator = useMemo(
    () => indicators.find((i) => i.code === selectedCode) ?? null,
    [indicators, selectedCode]
  );

  // Handlers
  const handleSaveIndicatorUpdate = (
    originalCode: string,
    period: ReportPeriodKey,
    entry: PeriodEntry,
    updatedMeta?: IndicatorMetaUpdate
  ) => {
    setIndicators((prev) =>
      prev.map((item) => {
        if (item.code !== originalCode) return item;
        return {
          ...item,
          ...(updatedMeta ?? {}),
          periodEntries: {
            ...item.periodEntries,
            [period]: entry,
          },
        };
      })
    );
  };

  const handleAddIndicator = (item: IndicatorItem) => {
    setIndicators((prev) => [...prev, item]);
  };

  const handleDeleteIndicator = (code: string) => {
    setIndicators((prev) => prev.filter((item) => item.code !== code));
    if (selectedCode === code) {
      setSelectedCode(null);
    }
  };

  const handleSaveUnitFocalPerson = (unit: string, newFocal: string) => {
    const clean = newFocal.trim();
    if (!clean) return;
    setIndicators((prev) =>
      prev.map((item) => {
        if (item.leadUnit !== unit) return item;
        return {
          ...item,
          focalPerson: clean,
          periodEntries: {
            ...item.periodEntries,
            [selectedPeriod]: {
              ...item.periodEntries[selectedPeriod],
              updatedBy: clean,
            },
          },
        };
      })
    );
    setEditingUnit(null);
  };

  const handleOpenNewPeriod = (period: ReportPeriodKey, deadline: string) => {
    setSyncConfig((prev) => ({
      ...prev,
      activePeriod: period,
      periodDeadline: deadline,
    }));
    setSelectedPeriod(period);
    setIndicators((prev) =>
      prev.map((item) => ({
        ...item,
        periodEntries: {
          ...item.periodEntries,
          [period]: {
            ...item.periodEntries[period],
            isUpdatedForPeriod: false,
          },
        },
      }))
    );
  };

  const applyImportedPayload = (data: {
    activePeriod?: string;
    rows?: {
      code?: string;
      numericValue?: number | null;
      resultText?: string;
      completionRate?: number | null;
      statusLabel?: string;
      isUpdatedForPeriod?: boolean;
      updatedAt?: string;
      updatedBy?: string;
      evidence?: string;
      difficulties?: string;
      directiveNeeded?: string;
    }[];
  }) => {
    const periodKey: ReportPeriodKey = REPORT_PERIODS.some(
      (p) => p.key === data.activePeriod
    )
      ? (data.activePeriod as ReportPeriodKey)
      : selectedPeriod;
    const rows = data.rows || [];
    setIndicators((prev) =>
      prev.map((item) => {
        const matched = rows.find((r) => r.code === item.code);
        if (!matched) return item;
        let mappedStatus = item.periodEntries[periodKey].status;
        if (matched.statusLabel === 'Đạt/Vượt') mappedStatus = 'dat_vuot';
        else if (matched.statusLabel === 'Đúng tiến độ') mappedStatus = 'dung_tien_do';
        else if (matched.statusLabel === 'Nguy cơ chậm') mappedStatus = 'nguy_co_cham';
        else if (matched.statusLabel === 'Chậm/Chưa đạt') mappedStatus = 'cham_chua_dat';

        return {
          ...item,
          periodEntries: {
            ...item.periodEntries,
            [periodKey]: {
              ...item.periodEntries[periodKey],
              numericValue: matched.numericValue ?? null,
              resultText: matched.resultText || item.periodEntries[periodKey].resultText,
              completionRate: matched.completionRate ?? null,
              status: mappedStatus,
              isUpdatedForPeriod: Boolean(matched.isUpdatedForPeriod),
              updatedAt: matched.updatedAt || undefined,
              updatedBy: matched.updatedBy || item.focalPerson,
              evidence: matched.evidence || item.defaultEvidence,
              difficulties: matched.difficulties || 'Không',
              directiveNeeded: matched.directiveNeeded || '',
            },
          },
        };
      })
    );
    setSelectedPeriod(periodKey);
    return { periodKey, count: rows.length };
  };

  const handleSyncFromSheetLink = async (
    sheetUrl: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch('/api/import-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleSheetUrl: sheetUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data.error || 'Không đọc được link Google Sheet' };
      }
      const { periodKey, count } = applyImportedPayload(data);
      return {
        ok: true,
        message: `Đã đồng bộ thành công ${count} chỉ tiêu từ Google Sheet (Kỳ ${periodKey})`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Lỗi kết nối: ${err instanceof Error ? err.message : 'Lỗi mạng'}`,
      };
    }
  };

  const handleImportExcelFile = async (
    file: File
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/import-sheet', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, message: data.error || 'Không đọc được file Excel' };
      }
      const { periodKey, count } = applyImportedPayload(data);
      return {
        ok: true,
        message: `Đã nhập thành công ${count} chỉ tiêu từ file ${file.name} (Kỳ ${periodKey})`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Lỗi đọc file: ${err instanceof Error ? err.message : 'Không xác định'}`,
      };
    }
  };

  const handleExportExcel = async () => {
    const rows = filteredIndicators.map((ind) => {
      const e = ind.periodEntries[selectedPeriod];
      return {
        code: ind.code,
        name: ind.name,
        sector: ind.sector,
        unit: ind.unit,
        target2026Text: ind.target2026Text,
        resultText: e.resultText,
        completionRate: e.completionRate,
        deadline: ind.deadline,
        leadUnit: ind.leadUnit,
        coordinatingUnits: ind.coordinatingUnits,
        evidence: e.evidence ?? ind.defaultEvidence,
        statusLabel: STATUS_META[e.status].label,
        difficulties: e.difficulties ?? 'Không',
        directiveNeeded: e.directiveNeeded ?? '',
      };
    });

    const res = await fetch('/api/export-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        periodLabel: getPeriodLabel(selectedPeriod),
        rows,
      }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BaoCao_ChiTieu_KTXH_PhuTho_${selectedPeriod}_2026.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (tvMode) {
    return (
      <LobbyTvView
        indicators={indicators}
        activePeriod={selectedPeriod}
        sectorStats={sectorStats}
        trendPoints={trendPoints}
        counts={counts}
        onExitTv={() => setTvMode(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f6f7f9]">
      {/* Left Sidebar */}
      <aside className="no-print w-64 bg-[#0f2438] text-slate-200 flex flex-col justify-between shrink-0 fixed inset-y-0 left-0 z-30 hidden lg:flex border-r border-slate-800">
        <div>
          <div className="px-5 py-5 border-b border-white/10">
            <div className="text-base font-semibold tracking-tight text-white">
              Phú Thọ Smart
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Quản trị điều hành 2026
            </div>
          </div>

          <nav className="p-3 space-y-1 text-sm">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full h-9 flex items-center gap-2.5 px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Tổng quan điều hành</span>
            </button>

            <button
              onClick={() => setActiveTab('directory')}
              className={`w-full h-9 flex items-center gap-2.5 px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'directory'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ListChecks className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Danh mục chỉ tiêu</span>
            </button>

            <button
              onClick={() => setActiveTab('directives')}
              className={`w-full h-9 flex items-center justify-between px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'directives'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Flag className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>Nội dung cần chỉ đạo</span>
              </span>
              {counts.cham_chua_dat + counts.nguy_co_cham > 0 && (
                <span className="text-xs tabular-nums font-medium text-amber-300">
                  {counts.cham_chua_dat + counts.nguy_co_cham}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('updates')}
              className={`w-full h-9 flex items-center justify-between px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'updates'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>Tiến độ cập nhật</span>
              </span>
              {counts.missingUpdate > 0 && (
                <span className="text-xs tabular-nums font-medium text-amber-300">
                  {counts.missingUpdate}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('neighborhoods')}
              className={`w-full h-9 flex items-center gap-2.5 px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'neighborhoods'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Địa bàn 18 khu phố</span>
            </button>

            <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
              <div className="px-3 pb-1 text-xs font-medium text-slate-400">
                Trình chiếu & Dữ liệu
              </div>
              <button
                onClick={() => setTvMode(true)}
                className="w-full h-9 flex items-center gap-2.5 px-3 rounded-lg font-medium text-slate-200 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                <Tv className="w-4 h-4 shrink-0 text-sky-400" strokeWidth={1.5} />
                <span>Màn hình sảnh (TV)</span>
              </button>

              <button
                onClick={() => setShowSheetModal(true)}
                className="w-full h-9 flex items-center gap-2.5 px-3 rounded-lg font-medium text-slate-200 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
              >
                <FileSpreadsheet
                  className="w-4 h-4 shrink-0 text-emerald-400"
                  strokeWidth={1.5}
                />
                <span>Google Sheet dùng chung</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="px-5 py-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
          <div>
            <div className="font-medium text-slate-200">UBND Phường Phú Thọ</div>
            <div>{WARD_INFO.officeName}</div>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-8 flex items-center justify-center gap-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Đăng xuất
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 print-full p-4 sm:p-6 pb-24 lg:pb-6 max-w-screen-2xl">
        <div className="print:hidden space-y-4 sm:space-y-5">
        {/* Mobile Sticky Top Bar */}
        <div className="no-print lg:hidden sticky top-0 z-20 -mx-4 px-4 py-2.5 bg-[#0f2438] text-white flex items-center justify-between gap-2 border-b border-slate-800">
          <div>
            <div className="font-semibold text-sm leading-tight">Phú Thọ Smart</div>
            <div className="text-[11px] text-slate-300">
              {getPeriodLabel(selectedPeriod)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTvMode(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20"
            >
              <Tv className="w-3.5 h-3.5 text-sky-300" strokeWidth={1.5} />
              TV Sảnh
            </button>
            <button
              onClick={() => setShowSheetModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 hover:bg-emerald-600"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.5} />
              Sheet
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {/* Top Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">
              UBND Phường Phú Thọ
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mt-0.5">
              Tổng quan kinh tế – xã hội 2026
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Theo dõi 30 chỉ tiêu và tiến độ cập nhật của các đơn vị
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {counts.missingUpdate > 0 && (
              <button
                onClick={() => setActiveTab('updates')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600" strokeWidth={1.5} />
                <span className="tabular-nums">
                  {counts.missingUpdate} chỉ tiêu chưa nhập kỳ {selectedPeriod}
                </span>
              </button>
            )}
            <button
              onClick={() => setShowSheetModal(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                syncConfig.mode === 'google_sheet'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Bấm để nạp dữ liệu từ Google Sheet / Excel hoặc mở kỳ mới"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.5} />
              {syncConfig.mode === 'google_sheet'
                ? 'Nguồn: Google Sheet'
                : 'Nguồn: Dữ liệu chính thức'}
            </button>
          </div>
        </header>

        {/* Filter & Action Toolbar */}
        <div className="no-print bg-white p-3 rounded-xl border border-slate-200/90 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as ReportPeriodKey)}
            className="w-full sm:w-auto px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
          >
            {REPORT_PERIODS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value as SectorName | 'ALL')}
            className="w-full sm:w-auto px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
          >
            <option value="ALL">Tất cả lĩnh vực</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) =>
              setSelectedStatus(e.target.value as IndicatorStatus | 'ALL')
            }
            className="w-full sm:w-auto px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="dat_vuot">Đạt/Vượt</option>
            <option value="dung_tien_do">Đúng tiến độ</option>
            <option value="nguy_co_cham">Nguy cơ chậm</option>
            <option value="cham_chua_dat">Chậm/Chưa đạt</option>
          </select>

          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
          >
            <option value="ALL">Tất cả đơn vị chủ trì</option>
            {allUnits.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <div className="relative col-span-2 sm:flex-1 sm:min-w-44">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm chỉ tiêu hoặc đơn vị"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
            />
          </div>

          <button
            onClick={handleExportExcel}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" strokeWidth={1.5} />
            Xuất Excel
          </button>

          <button
            onClick={() => window.print()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" strokeWidth={1.5} />
            In báo cáo
          </button>
        </div>

        {/* ==================== TAB: TỔNG QUAN ĐIỀU HÀNH ==================== */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* 6 Quiet KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="text-xs font-medium text-slate-500">Tổng chỉ tiêu</div>
                <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
                  {counts.total}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Đạt/Vượt
                </div>
                <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
                  {counts.dat_vuot}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  Đúng tiến độ
                </div>
                <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
                  {counts.dung_tien_do}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Nguy cơ chậm
                </div>
                <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
                  {counts.nguy_co_cham}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-red-600" />
                  Chậm/Chưa đạt
                </div>
                <div className="text-3xl font-semibold tabular-nums text-slate-900 mt-1.5">
                  {counts.cham_chua_dat}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <div className="text-xs font-medium text-slate-500">Tỷ lệ đã đạt</div>
                <div className="text-3xl font-semibold tabular-nums text-[#0f4c81] mt-1.5">
                  {achievedPct}%
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {getPeriodLabel(selectedPeriod)}
                </div>
              </div>
            </div>

            {/* 01 & 02 */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-7 bg-white rounded-xl p-5 border border-slate-200/90">
                <h2 className="text-sm font-semibold text-slate-900 mb-4">
                  01 / Tiến độ theo lĩnh vực
                </h2>
                <SectorProgressBars stats={sectorStats} />
              </div>

              <div className="xl:col-span-5 bg-white rounded-xl p-5 border border-slate-200/90 flex flex-col justify-between">
                <h2 className="text-sm font-semibold text-slate-900 mb-4">
                  02 / Cơ cấu trạng thái
                </h2>
                <div className="flex-1 flex items-center justify-center">
                  <StatusDonutChart counts={counts} total={counts.total} />
                </div>
              </div>
            </div>

            {/* 03 & 04 */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-7 bg-white rounded-xl p-5 border border-slate-200/90">
                <h2 className="text-sm font-semibold text-slate-900 mb-3">
                  03 / Xu hướng chỉ tiêu đạt mục tiêu
                </h2>
                <TrendLineChart points={trendPoints} />
              </div>

              <div className="xl:col-span-5 bg-white rounded-xl p-5 border border-slate-200/90">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-slate-900">
                    04 / Trọng tâm chỉ đạo
                  </h2>
                  <button
                    onClick={() => setActiveTab('directives')}
                    className="text-xs font-medium text-[#0f4c81] hover:underline cursor-pointer no-print"
                  >
                    Xem tất cả
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {directiveIndicators.slice(0, 5).map((ind) => {
                    const e = ind.periodEntries[selectedPeriod];
                    const isRed = e.status === 'cham_chua_dat';
                    return (
                      <div
                        key={ind.code}
                        onClick={() => setSelectedCode(ind.code)}
                        className="py-2.5 cursor-pointer hover:bg-slate-50 px-2 rounded-lg transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900 flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isRed ? 'bg-red-600' : 'bg-amber-500'
                              }`}
                            />
                            {ind.name}
                          </span>
                          {!e.isUpdatedForPeriod && (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 rounded-md">
                              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Chưa nhập kỳ
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 pl-4 tabular-nums">
                          {ind.leadUnit} · {e.completionRate ?? 0}% mục tiêu · {e.resultText}
                        </div>
                      </div>
                    );
                  })}
                  {directiveIndicators.length === 0 && (
                    <div className="py-8 text-center text-sm text-emerald-700">
                      Tất cả chỉ tiêu đang đạt hoặc đúng tiến độ
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 05 / Bảng danh mục chỉ tiêu */}
            <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    05 / Danh mục chỉ tiêu và trách nhiệm thực hiện
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bấm vào từng chỉ tiêu để xem chi tiết hoặc cập nhật số liệu
                  </p>
                </div>
                <span className="text-xs font-medium tabular-nums text-slate-500">
                  Hiển thị {filteredIndicators.length}/{indicators.length} chỉ tiêu
                </span>
              </div>
              <IndicatorTable
                items={filteredIndicators}
                period={selectedPeriod}
                onSelect={setSelectedCode}
              />
            </div>
          </div>
        )}

        {/* ==================== TAB: DANH MỤC CHỈ TIÊU (15 TRƯỜNG) ==================== */}
        {activeTab === 'directory' && (
          <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Danh mục {indicators.length} chỉ tiêu KTXH năm 2026
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bấm vào từng dòng để xem chi tiết, sửa tên hoặc xóa chỉ tiêu ({getPeriodLabel(selectedPeriod)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg transition-colors cursor-pointer no-print"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                Thêm chỉ tiêu
              </button>
            </div>
            <IndicatorTable
              items={filteredIndicators}
              period={selectedPeriod}
              onSelect={setSelectedCode}
              onDelete={handleDeleteIndicator}
              detailed
            />
          </div>
        )}

        {/* ==================== TAB: NỘI DUNG CẦN CHỈ ĐẠO ==================== */}
        {activeTab === 'directives' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 border border-slate-200/90">
              <h2 className="text-base font-semibold text-slate-900">
                Nội dung cần tập trung chỉ đạo ({directiveIndicators.length} chỉ tiêu)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Các chỉ tiêu chậm tiến độ và đề xuất chỉ đạo xử lý
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {directiveIndicators.map((ind) => {
                const e = ind.periodEntries[selectedPeriod];
                const meta = STATUS_META[e.status];
                return (
                  <div
                    key={ind.code}
                    onClick={() => setSelectedCode(ind.code)}
                    className="bg-white rounded-xl p-5 border border-slate-200/90 hover:border-slate-300 transition-colors cursor-pointer space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium tabular-nums px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {ind.code}
                          </span>
                          <span>{ind.sector}</span>
                          <span>·</span>
                          <span>Chủ trì: {ind.leadUnit}</span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mt-1">
                          {ind.name}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border tabular-nums ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                        {meta.label} ({e.completionRate ?? 0}%)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                        <div className="font-medium text-slate-600 mb-1">
                          Kết quả kỳ {getPeriodLabel(selectedPeriod)}
                        </div>
                        <div className="text-slate-900">{e.resultText}</div>
                        <div className="text-slate-500 mt-1">
                          Mục tiêu năm: {ind.target2026Text}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/80">
                        <div className="font-medium text-amber-900 mb-1">
                          Khó khăn, vướng mắc và nguyên nhân
                        </div>
                        <div className="text-amber-950">
                          {e.difficulties && e.difficulties !== 'Không'
                            ? e.difficulties
                            : 'Đang rà soát nguyên nhân chậm tiến độ'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-sky-50/70 border border-sky-200/80">
                        <div className="font-medium text-sky-900 mb-1">
                          Đề xuất nội dung chỉ đạo
                        </div>
                        <div className="text-sky-950">
                          {e.directiveNeeded ||
                            'Giao đơn vị chủ trì khẩn trương báo cáo giải pháp khắc phục'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB: TIẾN ĐỘ CẬP NHẬT ==================== */}
        {activeTab === 'updates' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 border border-slate-200/90 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tiến độ cập nhật dữ liệu — {getPeriodLabel(selectedPeriod)}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Theo dõi các đơn vị đã nhập hoặc chưa nhập số liệu kỳ hiện tại
                </p>
              </div>
              <button
                onClick={() => setShowSheetModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg transition-colors cursor-pointer no-print"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
                Mở kỳ mới / Kết nối Sheet
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
              {/* Mobile card list */}
              <div className="md:hidden divide-y divide-slate-100">
                {unitUpdateStats.map((u) => (
                  <div key={u.unit} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900">
                          {u.unit}
                        </div>
                        {editingUnit === u.unit ? (
                          <div className="flex items-center gap-1.5 mt-1">
                            <input
                              type="text"
                              value={editingFocalName}
                              onChange={(e) => setEditingFocalName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleSaveUnitFocalPerson(u.unit, editingFocalName);
                                } else if (e.key === 'Escape') {
                                  setEditingUnit(null);
                                }
                              }}
                              autoFocus
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveUnitFocalPerson(u.unit, editingFocalName)}
                              className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Lưu"
                            >
                              <Check className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUnit(null)}
                              className="p-1 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                              title="Hủy"
                            >
                              <X className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUnit(u.unit);
                              setEditingFocalName(u.focalPerson);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#0f4c81] mt-0.5 cursor-pointer"
                          >
                            <span>{u.focalPerson}</span>
                            <Pencil className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                      {u.missingCount > 0 ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium tabular-nums bg-amber-50 text-amber-900 border border-amber-200">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-amber-600"
                            strokeWidth={1.5}
                          />
                          Thiếu {u.missingCount}
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Đủ 100%
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums pt-1">
                      <span>
                        Đã cập nhật: <strong className="text-emerald-700">{u.updatedCount}/{u.total}</strong>
                      </span>
                      <span>Gần nhất: {u.latestAt}</span>
                    </div>
                    {u.missingCount > 0 && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-amber-800">
                          Chưa nhập: {u.missingCodes.join(', ')}
                        </span>
                        <button
                          onClick={() => {
                            setRemindedUnit(u.unit);
                            setTimeout(() => setRemindedUnit(null), 3000);
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {remindedUnit === u.unit ? 'Đã gửi nhắc' : 'Nhắc nộp'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">Cơ quan / Đơn vị</th>
                      <th className="px-4 py-3 font-medium">Đầu mối phụ trách</th>
                      <th className="px-4 py-3 font-medium text-center">Tổng chỉ tiêu</th>
                      <th className="px-4 py-3 font-medium text-center">Đã cập nhật</th>
                      <th className="px-4 py-3 font-medium text-center">Chưa nhập kỳ này</th>
                      <th className="px-4 py-3 font-medium">Cập nhật gần nhất</th>
                      <th className="px-4 py-3 font-medium text-right no-print">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {unitUpdateStats.map((u) => (
                      <tr key={u.unit} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {u.unit}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {editingUnit === u.unit ? (
                            <div className="flex items-center gap-1.5 max-w-xs">
                              <input
                                type="text"
                                value={editingFocalName}
                                onChange={(e) => setEditingFocalName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleSaveUnitFocalPerson(u.unit, editingFocalName);
                                  } else if (e.key === 'Escape') {
                                    setEditingUnit(null);
                                  }
                                }}
                                autoFocus
                                className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveUnitFocalPerson(u.unit, editingFocalName)}
                                className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                                title="Lưu"
                              >
                                <Check className="w-4 h-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUnit(null)}
                                className="p-1 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                                title="Hủy"
                              >
                                <X className="w-4 h-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUnit(u.unit);
                                setEditingFocalName(u.focalPerson);
                              }}
                              className="group inline-flex items-center gap-1.5 text-left hover:text-[#0f4c81] cursor-pointer"
                              title="Bấm để sửa tên đầu mối phụ trách"
                            >
                              <span>{u.focalPerson}</span>
                              <Pencil
                                className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0f4c81]"
                                strokeWidth={1.5}
                              />
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center font-medium tabular-nums">
                          {u.total}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold tabular-nums text-emerald-700">
                          {u.updatedCount}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {u.missingCount > 0 ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium tabular-nums bg-amber-50 text-amber-900 border border-amber-200">
                              <AlertTriangle
                                className="w-3.5 h-3.5 text-amber-600"
                                strokeWidth={1.5}
                              />
                              {u.missingCount} ({u.missingCodes.join(', ')})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              Đủ 100%
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                          {u.latestAt}
                        </td>
                        <td className="px-4 py-3 text-right no-print">
                          {u.missingCount > 0 ? (
                            <button
                              onClick={() => {
                                setRemindedUnit(u.unit);
                                setTimeout(() => setRemindedUnit(null), 3000);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {remindedUnit === u.unit ? 'Đã gửi nhắc' : 'Nhắc nộp'}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Hoàn tất</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: ĐỊA BÀN 18 KHU PHỐ ==================== */}
        {activeTab === 'neighborhoods' && <NeighborhoodView />}
        </div>

        {/* ==================== BẢN IN CHUẨN HÀNH CHÍNH (NGHỊ ĐỊNH 30/2020/NĐ-CP) ==================== */}
        <section className="hidden print:block admin-report-font text-black text-[13pt] leading-snug">
          {/* Quốc hiệu & Cơ quan ban hành */}
          <div className="grid grid-cols-12 gap-4 mb-5">
            <div className="col-span-5 text-center">
              <div className="font-bold uppercase text-[11.5pt]">
                ỦY BAN NHÂN DÂN PHƯỜNG PHÚ THỌ
              </div>
              <div className="font-bold uppercase text-[11.5pt]">
                VĂN PHÒNG HĐND VÀ UBND
              </div>
              <div className="w-36 h-[1px] bg-black mx-auto mt-1 mb-1.5" />
              <div className="text-[11.5pt]">Số: ……… /BC-VP</div>
            </div>

            <div className="col-span-7 text-center">
              <div className="font-bold uppercase text-[11.5pt]">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="font-bold text-[12pt]">
                Độc lập - Tự do - Hạnh phúc
              </div>
              <div className="w-48 h-[1px] bg-black mx-auto mt-1 mb-1.5" />
              <div className="italic text-[11.5pt]">
                Phú Thọ, ngày …… tháng …… năm 2026
              </div>
            </div>
          </div>

          {/* Tên báo cáo */}
          <div className="text-center mb-4">
            <div className="font-bold uppercase text-[14pt]">
              BÁO CÁO
            </div>
            <div className="font-bold text-[13pt] mt-0.5">
              Kết quả thực hiện các chỉ tiêu phát triển Kinh tế - Xã hội năm 2026
            </div>
            <div className="italic text-[12pt] mt-0.5">
              (Kỳ báo cáo: {getPeriodLabel(selectedPeriod)})
            </div>
            <div className="w-40 h-[1px] bg-black mx-auto mt-1.5" />
          </div>

          {/* Tóm tắt nhanh */}
          <div className="text-[11.5pt] mb-3">
            Tổng số chỉ tiêu theo dõi: <strong>{counts.total}</strong> chỉ tiêu; trong đó:
            Đạt/Vượt: <strong>{counts.dat_vuot}</strong> ({achievedPct}%);
            Đúng tiến độ: <strong>{counts.dung_tien_do}</strong>;
            Nguy cơ chậm: <strong>{counts.nguy_co_cham}</strong>;
            Chậm/Chưa đạt: <strong>{counts.cham_chua_dat}</strong>.
          </div>

          {/* Bảng tổng hợp chuẩn hành chính */}
          <table className="w-full border-collapse text-[10.5pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-2 py-1.5 text-center w-10">TT</th>
                <th className="border border-black px-2 py-1.5 text-center w-16">Mã</th>
                <th className="border border-black px-2 py-1.5 text-left">Tên chỉ tiêu</th>
                <th className="border border-black px-2 py-1.5 text-center w-16">ĐVT</th>
                <th className="border border-black px-2 py-1.5 text-left w-32">Kế hoạch 2026</th>
                <th className="border border-black px-2 py-1.5 text-left">Kết quả thực hiện</th>
                <th className="border border-black px-2 py-1.5 text-center w-16">Tỷ lệ</th>
                <th className="border border-black px-2 py-1.5 text-left w-28">Đơn vị chủ trì</th>
                <th className="border border-black px-2 py-1.5 text-left w-28">Đánh giá</th>
                <th className="border border-black px-2 py-1.5 text-left w-44">Khó khăn / Đề xuất chỉ đạo</th>
              </tr>
            </thead>
            <tbody>
              {filteredIndicators.map((ind, idx) => {
                const e = ind.periodEntries[selectedPeriod];
                const noteParts = [
                  e.difficulties && e.difficulties !== 'Không' ? `Khó khăn: ${e.difficulties}` : '',
                  e.directiveNeeded ? `Đề xuất: ${e.directiveNeeded}` : '',
                ].filter(Boolean);
                return (
                  <tr key={ind.code}>
                    <td className="border border-black px-2 py-1.5 text-center">{idx + 1}</td>
                    <td className="border border-black px-2 py-1.5 text-center">{ind.code}</td>
                    <td className="border border-black px-2 py-1.5 font-semibold">{ind.name}</td>
                    <td className="border border-black px-2 py-1.5 text-center">{ind.unit}</td>
                    <td className="border border-black px-2 py-1.5">{ind.target2026Text}</td>
                    <td className="border border-black px-2 py-1.5">{e.resultText}</td>
                    <td className="border border-black px-2 py-1.5 text-center">
                      {e.completionRate !== null ? `${e.completionRate}%` : '-'}
                    </td>
                    <td className="border border-black px-2 py-1.5">{ind.leadUnit}</td>
                    <td className="border border-black px-2 py-1.5">{STATUS_META[e.status].label}</td>
                    <td className="border border-black px-2 py-1.5 text-[10pt]">
                      {noteParts.join(' — ') || 'Không'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Nơi nhận & Chữ ký (Nghị định 30/2020/NĐ-CP) */}
          <div className="grid grid-cols-12 gap-4 mt-6 break-inside-avoid text-[11pt]">
            <div className="col-span-6">
              <div className="font-bold italic">Nơi nhận:</div>
              <div className="text-[10pt] leading-relaxed mt-1">
                - Thường trực Đảng ủy, HĐND phường;<br />
                - Chủ tịch, các Phó Chủ tịch UBND phường;<br />
                - Các phòng, ban, đơn vị thuộc phường;<br />
                - Lưu: VT, VP.
              </div>
            </div>
            <div className="col-span-6 text-center">
              <div className="font-bold uppercase">
                TM. ỦY BAN NHÂN DÂN
              </div>
              <div className="font-bold uppercase">
                KT. CHỦ TỊCH
              </div>
              <div className="font-bold uppercase">
                PHÓ CHỦ TỊCH
              </div>
              <div className="h-20" />
              <div className="font-bold">……………………………………</div>
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-slate-200 grid grid-cols-5 h-16">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'overview' ? 'text-[#0f4c81]' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
          <span>Tổng quan</span>
        </button>
        <button
          onClick={() => setActiveTab('directory')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'directory' ? 'text-[#0f4c81]' : 'text-slate-500'
          }`}
        >
          <ListChecks className="w-4 h-4" strokeWidth={1.75} />
          <span>Chỉ tiêu</span>
        </button>
        <button
          onClick={() => setActiveTab('directives')}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'directives' ? 'text-[#0f4c81]' : 'text-slate-500'
          }`}
        >
          <Flag className="w-4 h-4" strokeWidth={1.75} />
          <span>Chỉ đạo</span>
          {counts.cham_chua_dat + counts.nguy_co_cham > 0 && (
            <span className="absolute top-1.5 right-4 px-1.5 min-w-4 h-4 rounded-full bg-red-600 text-white text-[10px] tabular-nums flex items-center justify-center">
              {counts.cham_chua_dat + counts.nguy_co_cham}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('updates')}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'updates' ? 'text-[#0f4c81]' : 'text-slate-500'
          }`}
        >
          <Clock className="w-4 h-4" strokeWidth={1.75} />
          <span>Cập nhật</span>
          {counts.missingUpdate > 0 && (
            <span className="absolute top-1.5 right-3 px-1.5 min-w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-semibold tabular-nums flex items-center justify-center">
              {counts.missingUpdate}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('neighborhoods')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'neighborhoods' ? 'text-[#0f4c81]' : 'text-slate-500'
          }`}
        >
          <MapPin className="w-4 h-4" strokeWidth={1.75} />
          <span>18 KP</span>
        </button>
      </nav>

      {selectedIndicator && (
        <IndicatorDetailModal
          indicator={selectedIndicator}
          existingCodes={indicators.map((i) => i.code)}
          activePeriod={selectedPeriod}
          onClose={() => setSelectedCode(null)}
          onSaveUpdate={handleSaveIndicatorUpdate}
          onDelete={handleDeleteIndicator}
        />
      )}

      {showAddModal && (
        <AddIndicatorModal
          existingCodes={indicators.map((i) => i.code)}
          activePeriod={selectedPeriod}
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddIndicator}
        />
      )}

      {showSheetModal && (
        <GoogleSheetModal
          config={syncConfig}
          onClose={() => setShowSheetModal(false)}
          onUpdateConfig={setSyncConfig}
          onOpenNewPeriod={handleOpenNewPeriod}
          onSyncFromSheetLink={handleSyncFromSheetLink}
          onImportExcelFile={handleImportExcelFile}
        />
      )}
    </div>
  );
}

function IndicatorTable({
  items,
  period,
  onSelect,
  onDelete,
  detailed = false,
}: {
  items: IndicatorItem[];
  period: ReportPeriodKey;
  onSelect: (code: string) => void;
  onDelete?: (code: string) => void;
  detailed?: boolean;
}) {
  const [confirmCode, setConfirmCode] = useState<string | null>(null);
  return (
    <>
      {/* Mobile card list */}
      <div className="md:hidden divide-y divide-slate-100">
        {items.map((ind) => {
          const e = ind.periodEntries[period];
          const meta = STATUS_META[e.status];
          return (
            <div
              key={ind.code}
              onClick={() => onSelect(ind.code)}
              className="p-4 active:bg-slate-50 cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold tabular-nums text-slate-600">
                  {ind.code} · {ind.leadUnit}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${meta.textClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </div>
              <div className="font-medium text-sm text-slate-900">{ind.name}</div>
              <div className="text-xs text-slate-600 line-clamp-2">{e.resultText}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                <span>KH: {ind.target2026Text}</span>
                <span className="font-semibold tabular-nums text-slate-800">
                  {e.completionRate !== null ? `${e.completionRate}% mục tiêu` : '-'}
                </span>
              </div>
              {!e.isUpdatedForPeriod && (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Chưa nhập kỳ {period}
                  </span>
                </div>
              )}
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-500">
            Không tìm thấy chỉ tiêu phù hợp với bộ lọc
          </div>
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">Mã</th>
            <th className="px-4 py-3 font-medium">Chỉ tiêu</th>
            <th className="px-4 py-3 font-medium">Chủ trì</th>
            <th className="px-4 py-3 font-medium">Kế hoạch năm</th>
            <th className="px-4 py-3 font-medium">Kết quả</th>
            <th className="px-4 py-3 font-medium text-right">% mục tiêu</th>
            {detailed && <th className="px-4 py-3 font-medium">Thời hạn</th>}
            <th className="px-4 py-3 font-medium">Trạng thái</th>
            {onDelete && <th className="px-4 py-3 font-medium text-right no-print">Xóa</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((ind) => {
            const e = ind.periodEntries[period];
            const meta = STATUS_META[e.status];
            return (
              <tr
                key={ind.code}
                onClick={() => onSelect(ind.code)}
                className="hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3 font-medium tabular-nums text-slate-600 whitespace-nowrap">
                  {ind.code}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{ind.name}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{ind.sector}</span>
                    {!e.isUpdatedForPeriod && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Chưa nhập kỳ {period}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                  {ind.leadUnit}
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">
                  {ind.target2026Text}
                </td>
                <td className="px-4 py-3 text-xs text-slate-800 max-w-xs">
                  {e.resultText}
                </td>
                <td className="px-4 py-3 text-xs font-medium tabular-nums text-slate-800 text-right whitespace-nowrap">
                  {e.completionRate !== null ? `${e.completionRate}%` : '-'}
                </td>
                {detailed && (
                  <td className="px-4 py-3 text-xs tabular-nums text-slate-600 whitespace-nowrap">
                    {ind.deadline}
                  </td>
                )}
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                </td>
                {onDelete && (
                  <td
                    className="px-4 py-3 text-right whitespace-nowrap no-print"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    {confirmCode === ind.code ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(ind.code);
                            setConfirmCode(null);
                          }}
                          className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCode(null)}
                          className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCode(ind.code)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title={`Xóa chỉ tiêu ${ind.code}`}
                        aria-label={`Xóa chỉ tiêu ${ind.code}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr>
              <td
                colSpan={(detailed ? 8 : 7) + (onDelete ? 1 : 0)}
                className="px-4 py-10 text-center text-sm text-slate-500"
              >
                Không tìm thấy chỉ tiêu phù hợp với bộ lọc
              </td>
            </tr>
          )}
        </tbody>
      </table>
      </div>
    </>
  );
}
