'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle2, Clock, Save, Trash2 } from 'lucide-react';
import {
  IndicatorItem,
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
  STATUS_META,
  toDateInputValue,
} from '@/lib/status-engine';

export interface IndicatorMetaUpdate {
  code: string;
  name: string;
  sector: SectorName;
  unit: string;
  target2026Text: string;
  target2026Numeric: number;
  deadline: string;
  leadUnit: string;
  coordinatingUnits: string;
  reportingFrequency: string;
}

interface Props {
  indicator: IndicatorItem;
  existingCodes: string[];
  activePeriod: ReportPeriodKey;
  onClose: () => void;
  onSaveUpdate: (
    originalCode: string,
    period: ReportPeriodKey,
    entry: PeriodEntry,
    updatedMeta?: IndicatorMetaUpdate
  ) => void;
  onDelete?: (code: string) => void;
}

export function IndicatorDetailModal({
  indicator,
  existingCodes,
  activePeriod,
  onClose,
  onSaveUpdate,
  onDelete,
}: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [metaError, setMetaError] = useState('');
  const current = indicator.periodEntries[activePeriod];
  const [codeInput, setCodeInput] = useState<string>(indicator.code);
  const [indicatorName, setIndicatorName] = useState<string>(indicator.name);
  const [sectorInput, setSectorInput] = useState<SectorName>(indicator.sector);
  const [unitInput, setUnitInput] = useState<string>(indicator.unit);
  const [targetTextInput, setTargetTextInput] = useState<string>(
    indicator.target2026Text
  );
  const [targetNumericInput, setTargetNumericInput] = useState<string>(
    String(indicator.target2026Numeric)
  );
  const [deadlineInput, setDeadlineInput] = useState<string>(indicator.deadline);
  const [reportingFrequencyInput, setReportingFrequencyInput] = useState<string>(
    indicator.reportingFrequency
  );
  const [leadUnitInput, setLeadUnitInput] = useState<string>(indicator.leadUnit);
  const [coordinatingUnitsInput, setCoordinatingUnitsInput] = useState<string>(
    indicator.coordinatingUnits
  );
  const [numericInput, setNumericInput] = useState<string>(
    current.numericValue !== null ? String(current.numericValue) : ''
  );
  const [resultText, setResultText] = useState<string>(current.resultText);
  const [evidence, setEvidence] = useState<string>(
    current.evidence || indicator.defaultEvidence
  );
  const [difficulties, setDifficulties] = useState<string>(
    current.difficulties || 'Không'
  );
  const [directiveNeeded, setDirectiveNeeded] = useState<string>(
    current.directiveNeeded || ''
  );
  const [manualStatus, setManualStatus] = useState<IndicatorStatus | 'auto'>(
    current.status
  );
  const [updatedBy, setUpdatedBy] = useState<string>(
    current.updatedBy || indicator.focalPerson
  );

  const parsedNumeric =
    numericInput.trim() === '' ? null : Number(numericInput.replace(',', '.'));
  const parsedTargetNum = Number(targetNumericInput.replace(',', '.'));
  const effectiveTargetNumeric =
    Number.isFinite(parsedTargetNum) && parsedTargetNum > 0
      ? parsedTargetNum
      : indicator.target2026Numeric;

  const autoEval = evaluateIndicatorStatus({
    nature: indicator.nature,
    numericValue: Number.isNaN(parsedNumeric) ? null : parsedNumeric,
    target2026Numeric: effectiveTargetNumeric,
    period: activePeriod,
    qualitativePassed: manualStatus === 'dat_vuot',
  });

  const finalStatus = manualStatus === 'auto' ? autoEval.status : manualStatus;
  const meta = STATUS_META[finalStatus];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeInput.trim().toUpperCase();
    if (!cleanCode) {
      setMetaError('Mã chỉ tiêu không được để trống');
      return;
    }
    if (cleanCode !== indicator.code && existingCodes.includes(cleanCode)) {
      setMetaError(`Mã chỉ tiêu ${cleanCode} đã tồn tại`);
      return;
    }

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(
      now.getHours()
    ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    onSaveUpdate(
      indicator.code,
      activePeriod,
      {
        period: activePeriod,
        numericValue: Number.isNaN(parsedNumeric) ? null : parsedNumeric,
        resultText,
        completionRate: autoEval.completionRate,
        status: finalStatus,
        isUpdatedForPeriod: true,
        updatedAt: timestamp,
        updatedBy,
        evidence,
        difficulties,
        directiveNeeded,
      },
      {
        code: cleanCode,
        name: indicatorName.trim() || indicator.name,
        sector: sectorInput,
        unit: unitInput.trim() || indicator.unit,
        target2026Text: targetTextInput.trim() || indicator.target2026Text,
        target2026Numeric: effectiveTargetNumeric,
        deadline: deadlineInput.trim() || indicator.deadline,
        leadUnit: leadUnitInput.trim() || indicator.leadUnit,
        coordinatingUnits:
          coordinatingUnitsInput.trim() || indicator.coordinatingUnits,
        reportingFrequency:
          reportingFrequencyInput.trim() || indicator.reportingFrequency,
      }
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl max-w-4xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0f2942] text-white flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
              <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/30">
                {codeInput || indicator.code}
              </span>
              <span>{sectorInput}</span>
              <span>•</span>
              <span>Kỳ: {getPeriodLabel(activePeriod)}</span>
            </div>
            <h2 className="text-lg font-bold mt-1">
              {indicatorName || indicator.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6">
          {!current.isUpdatedForPeriod && (
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Cảnh báo: Đơn vị chưa nhập kết quả cho kỳ {getPeriodLabel(activePeriod)}
                </div>
                <div className="text-xs mt-0.5 text-amber-800">
                  Hệ thống đang tạm hiển thị dữ liệu kỳ trước để tránh trống bảng. Vui lòng cập nhật số liệu mới bên dưới.
                </div>
              </div>
            </div>
          )}

          {/* Form cập nhật toàn bộ thông tin & số liệu */}
          <form onSubmit={handleSave} className="space-y-4">
            {metaError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {metaError}
              </div>
            )}

            {/* Thông tin chung của chỉ tiêu (có thể chỉnh sửa) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Mã chỉ tiêu
                </label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    setMetaError('');
                  }}
                  required
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Nhóm lĩnh vực
                </label>
                <select
                  value={sectorInput}
                  onChange={(e) => setSectorInput(e.target.value as SectorName)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Đơn vị tính
                </label>
                <input
                  type="text"
                  value={unitInput}
                  onChange={(e) => setUnitInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Thời hạn hoàn thành
                </label>
                <input
                  type="date"
                  value={toDateInputValue(deadlineInput)}
                  onChange={(e) => setDeadlineInput(fromDateInputValue(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-500 font-medium mb-1">
                  Mục tiêu / Kế hoạch 2026
                </label>
                <input
                  type="text"
                  value={targetTextInput}
                  onChange={(e) => setTargetTextInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Mục tiêu số (tính %)
                </label>
                <input
                  type="text"
                  value={targetNumericInput}
                  onChange={(e) => setTargetNumericInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Tần suất báo cáo
                </label>
                <input
                  type="text"
                  value={reportingFrequencyInput}
                  onChange={(e) => setReportingFrequencyInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Đơn vị chủ trì
                </label>
                <input
                  type="text"
                  value={leadUnitInput}
                  onChange={(e) => setLeadUnitInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-slate-500 font-medium mb-1">
                  Đơn vị phối hợp
                </label>
                <input
                  type="text"
                  value={coordinatingUnitsInput}
                  onChange={(e) => setCoordinatingUnitsInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Cập nhật số liệu kỳ {getPeriodLabel(activePeriod)}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                {meta.label}
                {autoEval.completionRate !== null && ` (${autoEval.completionRate}%)`}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên chỉ tiêu
              </label>
              <input
                type="text"
                value={indicatorName}
                onChange={(e) => setIndicatorName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kết quả bằng số ({unitInput || indicator.unit})
                </label>
                <input
                  type="text"
                  value={numericInput}
                  onChange={(e) => {
                    setNumericInput(e.target.value);
                    setManualStatus('auto');
                  }}
                  placeholder={`Mục tiêu: ${effectiveTargetNumeric}`}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Diễn giải kết quả thực hiện
                </label>
                <input
                  type="text"
                  value={resultText}
                  onChange={(e) => setResultText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nguồn dữ liệu / Minh chứng
                </label>
                <input
                  type="text"
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đánh giá trạng thái
                  </label>
                  <select
                    value={manualStatus}
                    onChange={(e) =>
                      setManualStatus(e.target.value as IndicatorStatus | 'auto')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                  >
                    <option value="auto">Tự động theo công thức</option>
                    <option value="dat_vuot">Đạt/Vượt</option>
                    <option value="dung_tien_do">Đúng tiến độ</option>
                    <option value="nguy_co_cham">Nguy cơ chậm</option>
                    <option value="cham_chua_dat">Chậm/Chưa đạt</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đầu mối cập nhật
                  </label>
                  <input
                    type="text"
                    value={updatedBy}
                    onChange={(e) => setUpdatedBy(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khó khăn, vướng mắc
                </label>
                <textarea
                  rows={2}
                  value={difficulties}
                  onChange={(e) => setDifficulties(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nội dung cần chỉ đạo / Đề xuất
                </label>
                <textarea
                  rows={2}
                  value={directiveNeeded}
                  onChange={(e) => setDirectiveNeeded(e.target.value)}
                  placeholder="Nhập đề xuất trình lãnh đạo UBND phường chỉ đạo..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0 flex-1">
                {current.isUpdatedForPeriod ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      Cập nhật: {current.updatedAt} · {current.updatedBy}
                    </span>
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Chưa có lượt cập nhật cho kỳ này</span>
                  </>
                )}
              </div>
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                {onDelete && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    Xóa chỉ tiêu
                  </button>
                )}
                {onDelete && confirmDelete && (
                  <div className="flex items-center justify-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 whitespace-nowrap shrink-0">
                    <span className="text-xs font-medium text-red-800">
                      Xác nhận xóa?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(indicator.code);
                        onClose();
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0c3c66] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-4 h-4 shrink-0" />
                  Lưu cập nhật ({activePeriod})
                </button>
              </div>
            </div>
          </form>

          {/* Tiến độ qua các tháng/quý */}
          <div>
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
              Diễn biến tiến độ qua các kỳ báo cáo năm 2026
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {REPORT_PERIODS.map((p) => {
                const entry = indicator.periodEntries[p.key];
                const st = STATUS_META[entry.status];
                return (
                  <div
                    key={p.key}
                    className={`p-2.5 rounded-lg border text-xs ${
                      p.key === activePeriod
                        ? 'border-sky-500 bg-sky-50/50 ring-1 ring-sky-400'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-700">
                      <span>{p.shortLabel}</span>
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: st.colorHex }}
                        title={st.label}
                      />
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                      {entry.resultText}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
