'use client';

import React, { useRef, useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  CalendarPlus,
  Upload,
} from 'lucide-react';
import { ReportPeriodKey, SyncConfig } from '@/types/indicator';
import { REPORT_PERIODS } from '@/lib/status-engine';

interface Props {
  config: SyncConfig;
  onClose: () => void;
  onUpdateConfig: (next: SyncConfig) => void;
  onOpenNewPeriod: (period: ReportPeriodKey, deadline: string) => void;
  onSyncFromSheetLink: (sheetUrl: string) => Promise<{ ok: boolean; message: string }>;
  onImportExcelFile: (file: File) => Promise<{ ok: boolean; message: string }>;
}

export function GoogleSheetModal({
  config,
  onClose,
  onUpdateConfig,
  onOpenNewPeriod,
  onSyncFromSheetLink,
  onImportExcelFile,
}: Props) {
  const [sheetUrl, setSheetUrl] = useState(config.googleSheetUrl);
  const [newPeriod, setNewPeriod] = useState<ReportPeriodKey>(config.activePeriod);
  const [deadline, setDeadline] = useState(config.periodDeadline);
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSyncLink = async () => {
    if (!sheetUrl.trim()) {
      setSyncFeedback({
        ok: false,
        message: 'Vui lòng dán đường link Google Sheets trước khi đồng bộ',
      });
      return;
    }
    setSyncing(true);
    setSyncFeedback(null);
    const res = await onSyncFromSheetLink(sheetUrl.trim());
    setSyncFeedback(res);
    setSyncing(false);
    if (res.ok) {
      onUpdateConfig({
        ...config,
        googleSheetUrl: sheetUrl.trim(),
        lastSyncedAt: new Date().toLocaleString('vi-VN'),
        mode: 'google_sheet',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncing(true);
    setSyncFeedback(null);
    const res = await onImportExcelFile(file);
    setSyncFeedback(res);
    setSyncing(false);
    e.target.value = '';
    if (res.ok) {
      onUpdateConfig({
        ...config,
        lastSyncedAt: new Date().toLocaleString('vi-VN'),
        mode: 'google_sheet',
      });
    }
  };

  const handleResetSimulation = () => {
    onUpdateConfig({
      ...config,
      googleSheetUrl: sheetUrl.trim(),
      mode: 'simulation',
    });
    setSyncFeedback({
      ok: true,
      message: 'Đã chuyển về chế độ Dữ liệu mô phỏng đầy đủ 30 chỉ tiêu',
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0f2438] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" strokeWidth={1.5} />
            <div>
              <h2 className="text-base font-semibold">
                Biểu mẫu Google Sheets & Mở kỳ báo cáo
              </h2>
              <p className="text-xs text-slate-300">
                Tải biểu mẫu cho đơn vị nhập liệu · Đọc dữ liệu trực tiếp lên Dashboard
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {/* Bước 1: Tải biểu mẫu */}
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-emerald-950">
                  1. Tải biểu mẫu dùng chung (.xlsx)
                </h3>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Tải file về rồi đưa lên Google Drive → Mở bằng Google Trang tính để chia sẻ cho các đơn vị nhập số liệu
                </p>
              </div>
              <a
                href="/api/template-sheet"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                Tải file mẫu (.xlsx)
              </a>
            </div>
          </div>

          {/* Bước 2: Mở kỳ cập nhật dữ liệu mới */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-[#0f4c81]" strokeWidth={1.5} />
              2. Mở kỳ báo cáo mới (Không cần tạo lại file)
            </h3>
            <p className="text-xs text-slate-600">
              Hệ thống tự động gắn nhãn nhắc nhở các chỉ tiêu chưa nhập kết quả của kỳ mới để tránh dùng nhầm số liệu tháng cũ
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kỳ báo cáo mở
                </label>
                <select
                  value={newPeriod}
                  onChange={(e) => setNewPeriod(e.target.value as ReportPeriodKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {REPORT_PERIODS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hạn hoàn thành
                </label>
                <input
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="vd: 28/07/2026"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenNewPeriod(newPeriod, deadline);
                  setSyncFeedback({
                    ok: true,
                    message: `Đã mở kỳ báo cáo ${newPeriod} (Hạn: ${deadline})`,
                  });
                }}
                className="px-4 py-2 bg-[#0f4c81] hover:bg-[#0c3c66] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Kích hoạt kỳ báo cáo
              </button>
            </div>
          </div>

          {/* Bước 3: Lấy dữ liệu từ Google Sheet hoặc File Excel */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#0f4c81]" strokeWidth={1.5} />
              3. Đọc dữ liệu từ Google Sheet hoặc file Excel
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cách A: Dán đường link Google Sheets (bật Chia sẻ → Ai có liên kết đều xem được)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={handleSyncLink}
                  disabled={syncing}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`}
                    strokeWidth={1.5}
                  />
                  {syncing ? 'Đang đọc...' : 'Đồng bộ từ link'}
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs text-slate-600">
                Cách B: Hoặc tải file <strong>.xlsx</strong> từ Google Sheet về máy rồi chọn lên đây
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={syncing}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0f4c81] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
              >
                <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                Chọn file Excel (.xlsx)
              </button>
            </div>

            {syncFeedback && (
              <div
                className={`flex items-start gap-2 p-3 rounded-lg text-xs border ${
                  syncFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {syncFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                )}
                <span>{syncFeedback.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetSimulation}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Dùng dữ liệu mô phỏng
              </button>
              {sheetUrl && (
                <a
                  href={sheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 text-xs font-medium text-[#0f4c81] hover:underline"
                >
                  Mở Google Sheet gốc
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
