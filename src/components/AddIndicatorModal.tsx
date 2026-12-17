'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  IndicatorItem,
  IndicatorNature,
  IndicatorStatus,
  PeriodEntry,
  ReportPeriodKey,
  SectorName,
} from '@/types/indicator';
import {
  evaluateIndicatorStatus,
  fromDateInputValue,
  getPeriodLabel,
  REPORT_PERIODS,
  SECTORS,
  toDateInputValue,
} from '@/lib/status-engine';

interface Props {
  existingCodes: string[];
  activePeriod: ReportPeriodKey;
  onClose: () => void;
  onAdd: (item: IndicatorItem) => void;
}

export function AddIndicatorModal({
  existingCodes,
  activePeriod,
  onClose,
  onAdd,
}: Props) {
  const suggestCode = () => {
    const nums = existingCodes
      .map((c) => Number(c.replace(/\D/g, '')))
      .filter((n) => Number.isFinite(n));
    const next = (nums.length ? Math.max(...nums) : 30) + 1;
    return `CT${String(next).padStart(2, '0')}`;
  };

  const [code, setCode] = useState<string>(suggestCode);
  const [name, setName] = useState('');
  const [sector, setSector] = useState<SectorName>('Kinh tế');
  const [unit, setUnit] = useState('%');
  const [targetText, setTargetText] = useState('100%');
  const [targetNumeric, setTargetNumeric] = useState('100');
  const [deadline, setDeadline] = useState('31/12/2026');
  const [leadUnit, setLeadUnit] = useState('Phòng KTHTĐT');
  const [coordinatingUnits, setCoordinatingUnits] = useState('');
  const [defaultEvidence, setDefaultEvidence] = useState('');
  const [nature, setNature] = useState<IndicatorNature>('cumulative_higher_better');
  const [reportingFrequency, setReportingFrequency] = useState(
    'Tháng, quý, 6 tháng, năm'
  );
  const [focalPerson, setFocalPerson] = useState('');
  const [initialNumeric, setInitialNumeric] = useState('');
  const [initialResultText, setInitialResultText] = useState('');
  const [initialStatus, setInitialStatus] = useState<IndicatorStatus | 'auto'>('auto');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setError('Vui lòng nhập mã chỉ tiêu');
      return;
    }
    if (existingCodes.includes(cleanCode)) {
      setError(`Mã chỉ tiêu ${cleanCode} đã tồn tại`);
      return;
    }
    if (!name.trim()) {
      setError('Vui lòng nhập tên chỉ tiêu');
      return;
    }

    const parsedTarget = Number(targetNumeric.replace(',', '.'));
    const targetNum = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 100;
    const parsedInitial =
      initialNumeric.trim() === ''
        ? null
        : Number(initialNumeric.replace(',', '.'));
    const validInitial =
      parsedInitial !== null && Number.isFinite(parsedInitial) ? parsedInitial : null;

    const evalRes = evaluateIndicatorStatus({
      nature,
      numericValue: validInitial,
      target2026Numeric: targetNum,
      period: activePeriod,
      qualitativePassed: initialStatus === 'dat_vuot',
    });

    const resolvedStatus: IndicatorStatus =
      initialStatus === 'auto' ? evalRes.status : initialStatus;

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(
      now.getHours()
    ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const periodEntries = {} as Record<ReportPeriodKey, PeriodEntry>;
    REPORT_PERIODS.forEach((p) => {
      const isActive = p.key === activePeriod;
      periodEntries[p.key] = {
        period: p.key,
        numericValue: isActive ? validInitial : null,
        resultText: isActive
          ? initialResultText.trim() ||
            (validInitial !== null ? `${validInitial} ${unit.trim()}` : 'Chưa có số liệu')
          : 'Chưa có số liệu',
        completionRate: isActive ? evalRes.completionRate : null,
        status: isActive ? resolvedStatus : 'dung_tien_do',
        isUpdatedForPeriod: isActive,
        updatedAt: isActive ? timestamp : undefined,
        updatedBy: isActive ? focalPerson.trim() || leadUnit.trim() : undefined,
        evidence: defaultEvidence.trim() || 'Báo cáo đơn vị chủ trì',
        difficulties: 'Không',
        directiveNeeded: '',
      };
    });

    onAdd({
      code: cleanCode,
      name: name.trim(),
      sector,
      unit: unit.trim() || '%',
      target2026Text: targetText.trim() || String(targetNum),
      target2026Numeric: targetNum,
      periodEntries,
      deadline: deadline.trim() || '31/12/2026',
      leadUnit: leadUnit.trim() || 'Văn phòng HĐND&UBND',
      coordinatingUnits: coordinatingUnits.trim() || 'Các đơn vị liên quan',
      defaultEvidence: defaultEvidence.trim() || 'Báo cáo đơn vị chủ trì',
      nature,
      reportingFrequency: reportingFrequency.trim() || 'Tháng, quý, 6 tháng, năm',
      focalPerson: focalPerson.trim() || leadUnit.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl max-w-3xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0f2438] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Thêm chỉ tiêu mới</h2>
            <p className="text-xs text-slate-300">
              Kỳ khởi tạo: {getPeriodLabel(activePeriod)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm"
        >
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mã chỉ tiêu
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tên chỉ tiêu
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên chỉ tiêu theo dõi"
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4c81]/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nhóm lĩnh vực
              </label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as SectorName)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Đơn vị tính
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="%, hộ, người..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Thời hạn hoàn thành
              </label>
              <input
                type="date"
                value={toDateInputValue(deadline)}
                onChange={(e) => setDeadline(fromDateInputValue(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mục tiêu / Kế hoạch 2026 (văn bản)
              </label>
              <input
                type="text"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                placeholder="vd: 100% hoặc 200 hộ"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mục tiêu 2026 (số)
              </label>
              <input
                type="text"
                value={targetNumeric}
                onChange={(e) => setTargetNumeric(e.target.value)}
                placeholder="100"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Đơn vị chủ trì
              </label>
              <input
                type="text"
                value={leadUnit}
                onChange={(e) => setLeadUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Đơn vị phối hợp
              </label>
              <input
                type="text"
                value={coordinatingUnits}
                onChange={(e) => setCoordinatingUnits(e.target.value)}
                placeholder="Các đơn vị liên quan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tính chất đánh giá
              </label>
              <select
                value={nature}
                onChange={(e) => setNature(e.target.value as IndicatorNature)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="cumulative_higher_better">Tích lũy theo năm</option>
                <option value="rate_higher_better">Tỷ lệ duy trì (%)</option>
                <option value="reduction_target">Chỉ tiêu kéo giảm</option>
                <option value="qualitative_milestone">Hoàn thành nhiệm vụ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tần suất báo cáo
              </label>
              <input
                type="text"
                value={reportingFrequency}
                onChange={(e) => setReportingFrequency(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Đầu mối phụ trách
              </label>
              <input
                type="text"
                value={focalPerson}
                onChange={(e) => setFocalPerson(e.target.value)}
                placeholder="Họ tên đầu mối"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nguồn dữ liệu / Minh chứng
            </label>
            <input
              type="text"
              value={defaultEvidence}
              onChange={(e) => setDefaultEvidence(e.target.value)}
              placeholder="Báo cáo, văn bản kiểm chứng"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {/* Kết quả ban đầu kỳ hiện tại */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-semibold text-slate-700">
              Kết quả ban đầu ({getPeriodLabel(activePeriod)})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Kết quả bằng số
                </label>
                <input
                  type="text"
                  value={initialNumeric}
                  onChange={(e) => setInitialNumeric(e.target.value)}
                  placeholder="Số thực hiện"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Diễn giải kết quả
                </label>
                <input
                  type="text"
                  value={initialResultText}
                  onChange={(e) => setInitialResultText(e.target.value)}
                  placeholder="Mô tả kết quả"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Trạng thái
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) =>
                    setInitialStatus(e.target.value as IndicatorStatus | 'auto')
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="auto">Tự động theo công thức</option>
                  <option value="dat_vuot">Đạt/Vượt</option>
                  <option value="dung_tien_do">Đúng tiến độ</option>
                  <option value="nguy_co_cham">Nguy cơ chậm</option>
                  <option value="cham_chua_dat">Chậm/Chưa đạt</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Thêm chỉ tiêu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
