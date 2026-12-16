'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { IndicatorItem, ReportPeriodKey, SyncConfig } from '@/types/indicator';
import { createInitialIndicators } from '@/lib/seed-indicators';
import {
  getDefaultPeriodForDate,
  getPeriodMonthIndex,
  MONTHLY_TREND_KEYS,
  REPORT_PERIODS,
  SECTORS,
} from '@/lib/status-engine';
import { SectorStat, TrendPoint } from './Charts';
import { LobbyTvView } from './LobbyTvView';

export function PublicTvPage() {
  const [indicators, setIndicators] = useState<IndicatorItem[]>(() =>
    createInitialIndicators()
  );
  const [activePeriod, setActivePeriod] = useState<ReportPeriodKey>('NAM');

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedIndicators = localStorage.getItem('phutho_indicators_2026');
        const savedConfig = localStorage.getItem('phutho_sync_config_2026_v2');
        if (savedIndicators) {
          const parsed = JSON.parse(savedIndicators);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setIndicators(parsed);
          }
        }
        if (savedConfig) {
          const parsedCfg = JSON.parse(savedConfig) as SyncConfig;
          if (parsedCfg.activePeriod) {
            setActivePeriod(parsedCfg.activePeriod);
            return;
          }
        }
        setActivePeriod(getDefaultPeriodForDate(new Date()));
      } catch {
        setActivePeriod(getDefaultPeriodForDate(new Date()));
      }
    });
  }, []);

  const counts = useMemo(() => {
    const res = {
      total: indicators.length,
      dat_vuot: 0,
      dung_tien_do: 0,
      nguy_co_cham: 0,
      cham_chua_dat: 0,
    };
    indicators.forEach((ind) => {
      const s = ind.periodEntries[activePeriod]?.status;
      if (s) res[s]++;
    });
    return res;
  }, [indicators, activePeriod]);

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
        const s = i.periodEntries[activePeriod]?.status;
        if (s) st[s]++;
      });
      return st;
    });
  }, [indicators, activePeriod]);

  const trendPoints: TrendPoint[] = useMemo(() => {
    const monthIdx = getPeriodMonthIndex(activePeriod);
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
  }, [indicators, activePeriod]);

  return (
    <LobbyTvView
      indicators={indicators}
      activePeriod={activePeriod}
      sectorStats={sectorStats}
      trendPoints={trendPoints}
      counts={counts}
    />
  );
}
