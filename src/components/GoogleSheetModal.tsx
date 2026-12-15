'use client';

import React, { useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  CalendarPlus,
  Code2,
} from 'lucide-react';
import { ReportPeriodKey, SyncConfig } from '@/types/indicator';
import { REPORT_PERIODS } from '@/lib/status-engine';

interface Props {
  config: SyncConfig;
  onClose: () => void;
  onUpdateConfig: (next: SyncConfig) => void;
  onOpenNewPeriod: (period: ReportPeriodKey, deadline: string) => void;
  onSyncFromAppsScript: (url: string) => Promise<{ ok: boolean; message: string }>;
}

export function GoogleSheetModal({
  config,
  onClose,
  onUpdateConfig,
  onOpenNewPeriod,
  onSyncFromAppsScript,
}: Props) {
  const [sheetUrl, setSheetUrl] = useState(config.googleSheetUrl);
  const [appsScriptUrl, setAppsScriptUrl] = useState(config.appsScriptUrl);
  const [newPeriod, setNewPeriod] = useState<ReportPeriodKey>(config.activePeriod);
  const [deadline, setDeadline] = useState(config.periodDeadline);
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleSync = async () => {
    if (!appsScriptUrl.trim()) {
      setSyncFeedback({
        ok: false,
        message: 'Vui lòng nhập URL Web App của Google Apps Script trước khi đồng bộ.',
      });
      return;
    }
    setSyncing(true);
    setSyncFeedback(null);
    const res = await onSyncFromAppsScript(appsScriptUrl.trim());
    setSyncFeedback(res);
    setSyncing(false);
    if (res.ok) {
      onUpdateConfig({
        ...config,
        googleSheetUrl: sheetUrl.trim(),
        appsScriptUrl: appsScriptUrl.trim(),
        lastSyncedAt: new Date().toLocaleString('vi-VN'),
        mode: 'google_sheet',
      });
    }
  };

  const handleResetSimulation = () => {
    onUpdateConfig({
      ...config,
      googleSheetUrl: sheetUrl.trim(),
      appsScriptUrl: appsScriptUrl.trim(),
      mode: 'simulation',
    });
    setSyncFeedback({
      ok: true,
      message: 'Đã chuyển về chế độ Dữ liệu mô phỏng đầy đủ 30 chỉ tiêu.',
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl max-w-3xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0f2942] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">
                Biểu mẫu Google Sheets dùng chung & Mở kỳ báo cáo
              </h2>
              <p className="text-xs text-sky-200">
                Văn phòng quản trị phân quyền • Đầu mối cập nhật trực tiếp • Đồng bộ Dashboard
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 text-sm">
          {/* Bước 1: Tải biểu mẫu */}
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-emerald-900">
                  1. Tải biểu mẫu Google Sheets dùng chung (.xlsx)
                </h3>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Gồm 5 sheet: Cấu hình kỳ, Danh mục 15 trường (phân vùng Văn phòng / Đơn vị), Tiến độ tháng/quý, Đầu mối phân quyền & Nhật ký cập nhật.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/template-sheet"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Tải file mẫu (.xlsx)
                </a>
                <a
                  href="/google-apps-script/Code.gs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold"
                >
                  <Code2 className="w-4 h-4" />
                  Xem Apps Script
                </a>
              </div>
            </div>
            <div className="text-xs text-emerald-900 bg-white/70 p-3 rounded-lg border border-emerald-200/80 space-y-1">
              <div>• <strong>Bước A:</strong> Tải file <code>BieuMau_ChiTieu_KTXH_PhuTho_2026.xlsx</code> lên Google Drive → Mở bằng <strong>Google Trang tính (Google Sheets)</strong>.</div>
              <div>• <strong>Bước B:</strong> Vào <em>Dữ liệu → Bảo vệ trang tính và dải ô</em> để khóa cột A–J (Phần Văn phòng quản trị), chỉ mở quyền sửa cột K–Q cho các đầu mối trong sheet <code>03_DauMoi_PhanQuyen</code>.</div>
              <div>• <strong>Bước C:</strong> Vào <em>Tiện ích mở rộng → Apps Script</em>, dán mã <code>Code.gs</code> và chọn <em>Triển khai → Ứng dụng web (Web app)</em> để lấy link đồng bộ tự động.</div>
            </div>
          </div>

          {/* Bước 2: Mở kỳ cập nhật dữ liệu mới */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-sky-700" />
              2. Mở kỳ cập nhật dữ liệu (Không cần tạo lại biểu mẫu)
            </h3>
            <p className="text-xs text-slate-600">
              Khi mở kỳ mới, hệ thống tự động đánh dấu các chỉ tiêu chưa nhập kết quả của kỳ đó để Văn phòng theo dõi, nhắc nhở và tránh dùng nhầm số liệu cũ.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chọn kỳ báo cáo mở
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thời hạn hoàn thành nhập liệu
                </label>
                <input
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="vd: 28/07/2026"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenNewPeriod(newPeriod, deadline);
                  setSyncFeedback({
                    ok: true,
                    message: `Đã mở kỳ báo cáo ${newPeriod} (Hạn: ${deadline}). Các đơn vị chưa nhập kỳ này sẽ hiển thị cảnh báo.`,
                  });
                }}
                className="px-4 py-2 bg-[#0f4c81] hover:bg-[#0c3c66] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Kích hoạt kỳ báo cáo
              </button>
            </div>
          </div>

          {/* Bước 3: Kết nối link Google Sheet thực tế */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-sky-700" />
              3. Kết nối Google Sheets trực tuyến (Tùy chọn)
            </h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link Google Sheets dùng chung (để mở nhanh cho đầu mối)
                </label>
                <input
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Apps Script Web App (JSON API từ Code.gs)
                </label>
                <input
                  type="url"
                  value={appsScriptUrl}
                  onChange={(e) => setAppsScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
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
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{syncFeedback.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetSimulation}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Dùng dữ liệu mô phỏng
              </button>
              <div className="flex items-center gap-2">
                {sheetUrl && (
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg"
                  >
                    Mở Google Sheet
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Đang đồng bộ...' : 'Đồng bộ từ Google Sheet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
