import {
  IndicatorNature,
  IndicatorStatus,
  ReportPeriodKey,
  SectorName,
} from '@/types/indicator';

export const SECTORS: SectorName[] = [
  'Kinh tế',
  'Văn hóa - xã hội',
  'Môi trường - đô thị',
  'Cải cách hành chính',
  'Quốc phòng - an ninh',
];

export const REPORT_PERIODS: {
  key: ReportPeriodKey;
  label: string;
  shortLabel: string;
  monthIndex: number; // 1..12 dùng để tính tiến độ kỳ vọng
}[] = [
  { key: 'T1', label: 'Tháng 1/2026', shortLabel: 'T1', monthIndex: 1 },
  { key: 'T2', label: 'Tháng 2/2026', shortLabel: 'T2', monthIndex: 2 },
  { key: 'T3', label: 'Tháng 3/2026', shortLabel: 'T3', monthIndex: 3 },
  { key: 'Q1', label: 'Quý I/2026', shortLabel: 'QI', monthIndex: 3 },
  { key: 'T4', label: 'Tháng 4/2026', shortLabel: 'T4', monthIndex: 4 },
  { key: 'T5', label: 'Tháng 5/2026', shortLabel: 'T5', monthIndex: 5 },
  { key: 'T6', label: 'Tháng 6/2026', shortLabel: 'T6', monthIndex: 6 },
  { key: '6T', label: '6 tháng đầu năm 2026', shortLabel: '6T', monthIndex: 6 },
  { key: 'T7', label: 'Tháng 7/2026', shortLabel: 'T7', monthIndex: 7 },
  { key: 'T8', label: 'Tháng 8/2026', shortLabel: 'T8', monthIndex: 8 },
  { key: 'T9', label: 'Tháng 9/2026', shortLabel: 'T9', monthIndex: 9 },
  { key: 'Q3', label: 'Quý III/2026', shortLabel: 'QIII', monthIndex: 9 },
  { key: '9T', label: '9 tháng đầu năm 2026', shortLabel: '9T', monthIndex: 9 },
  { key: 'T10', label: 'Tháng 10/2026', shortLabel: 'T10', monthIndex: 10 },
  { key: 'T11', label: 'Tháng 11/2026', shortLabel: 'T11', monthIndex: 11 },
  { key: 'NAM', label: 'Ước cả năm 2026', shortLabel: 'Năm', monthIndex: 12 },
];

export const MONTHLY_TREND_KEYS: ReportPeriodKey[] = [
  'T1',
  'T2',
  'T3',
  'T4',
  'T5',
  'T6',
  'T7',
  'T8',
  'T9',
  'T10',
  'T11',
  'NAM',
];

export const STATUS_META: Record<
  IndicatorStatus,
  {
    label: string;
    shortLabel: string;
    colorHex: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    dotClass: string;
  }
> = {
  dat_vuot: {
    label: 'Đạt/Vượt',
    shortLabel: 'Đạt/Vượt',
    colorHex: '#15803d',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  dung_tien_do: {
    label: 'Đúng tiến độ',
    shortLabel: 'Đúng tiến độ',
    colorHex: '#1d4ed8',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
    dotClass: 'bg-blue-600',
  },
  nguy_co_cham: {
    label: 'Nguy cơ chậm',
    shortLabel: 'Nguy cơ chậm',
    colorHex: '#d97706',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    dotClass: 'bg-amber-500',
  },
  cham_chua_dat: {
    label: 'Chậm/Chưa đạt',
    shortLabel: 'Chậm/Chưa đạt',
    colorHex: '#dc2626',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
    dotClass: 'bg-red-600',
  },
};

export function getPeriodLabel(period: ReportPeriodKey): string {
  return REPORT_PERIODS.find((p) => p.key === period)?.label ?? period;
}

export function getPeriodMonthIndex(period: ReportPeriodKey): number {
  return REPORT_PERIODS.find((p) => p.key === period)?.monthIndex ?? 6;
}

/**
 * Tự động chọn kỳ báo cáo gần nhất theo tháng hiện tại
 * (Tháng 12 -> Ước cả năm 2026; Tháng 1..11 -> T1..T11)
 */
export function getDefaultPeriodForDate(date = new Date()): ReportPeriodKey {
  const month = date.getMonth() + 1;
  if (month >= 12) return 'NAM';
  const map: Record<number, ReportPeriodKey> = {
    1: 'T1',
    2: 'T2',
    3: 'T3',
    4: 'T4',
    5: 'T5',
    6: 'T6',
    7: 'T7',
    8: 'T8',
    9: 'T9',
    10: 'T10',
    11: 'T11',
  };
  return map[month] ?? 'NAM';
}

/** Chuyển 'DD/MM/YYYY' sang 'YYYY-MM-DD' cho input type="date" */
export function toDateInputValue(ddmmyyyy: string): string {
  const m = ddmmyyyy.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return '2026-12-31';
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/** Chuyển 'YYYY-MM-DD' từ input type="date" về 'DD/MM/YYYY' */
export function fromDateInputValue(yyyymmdd: string): string {
  const m = yyyymmdd.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return yyyymmdd;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Đánh giá trạng thái thực hiện theo tính chất từng chỉ tiêu (không áp dụng máy móc 1 tỷ lệ chung)
 */
export function evaluateIndicatorStatus(params: {
  nature: IndicatorNature;
  numericValue: number | null;
  target2026Numeric: number;
  period: ReportPeriodKey;
  qualitativePassed?: boolean;
}): { completionRate: number | null; status: IndicatorStatus } {
  const { nature, numericValue, target2026Numeric, period, qualitativePassed } = params;
  const monthIdx = getPeriodMonthIndex(period);
  const expectedPace = (monthIdx / 12) * 100; // % kỳ vọng theo thời gian

  if (nature === 'qualitative_milestone') {
    if (qualitativePassed) {
      return { completionRate: 100, status: 'dat_vuot' };
    }
    if (numericValue !== null && target2026Numeric > 0) {
      const rate = Math.round((numericValue / target2026Numeric) * 10000) / 100;
      if (rate >= 100) return { completionRate: rate, status: 'dat_vuot' };
      if (rate >= expectedPace * 0.9) return { completionRate: rate, status: 'dung_tien_do' };
      if (rate >= expectedPace * 0.65) return { completionRate: rate, status: 'nguy_co_cham' };
      return { completionRate: rate, status: 'cham_chua_dat' };
    }
    return {
      completionRate: numericValue,
      status: monthIdx >= 11 ? 'cham_chua_dat' : 'dung_tien_do',
    };
  }

  if (numericValue === null || target2026Numeric <= 0) {
    return { completionRate: null, status: 'nguy_co_cham' };
  }

  const rate = Math.round((numericValue / target2026Numeric) * 10000) / 100;

  if (nature === 'rate_higher_better') {
    // Chỉ tiêu tỷ lệ duy trì (BHYT, TTHC đúng hạn, nước sạch...)
    if (numericValue >= target2026Numeric) {
      return { completionRate: rate, status: 'dat_vuot' };
    }
    if (rate >= 95) {
      return { completionRate: rate, status: 'dung_tien_do' };
    }
    if (rate >= 85) {
      return { completionRate: rate, status: 'nguy_co_cham' };
    }
    return { completionRate: rate, status: 'cham_chua_dat' };
  }

  if (nature === 'reduction_target') {
    // Chỉ tiêu kéo giảm (tội phạm, TNGT): numericValue là % giảm đạt được so với năm trước (hoặc 100 = đạt)
    if (numericValue >= target2026Numeric) {
      return { completionRate: rate, status: 'dat_vuot' };
    }
    if (rate >= 75) {
      return { completionRate: rate, status: 'dung_tien_do' };
    }
    if (rate >= 40) {
      return { completionRate: rate, status: 'nguy_co_cham' };
    }
    return { completionRate: rate, status: 'cham_chua_dat' };
  }

  // cumulative_higher_better (Thu ngân sách, giải ngân đầu tư công, việc làm...)
  if (rate >= 100) {
    return { completionRate: rate, status: 'dat_vuot' };
  }
  if (rate >= expectedPace * 0.9) {
    return { completionRate: rate, status: 'dung_tien_do' };
  }
  if (rate >= expectedPace * 0.65) {
    return { completionRate: rate, status: 'nguy_co_cham' };
  }
  return { completionRate: rate, status: 'cham_chua_dat' };
}
