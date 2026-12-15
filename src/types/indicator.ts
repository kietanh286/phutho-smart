export type SectorName =
  | 'Kinh tế'
  | 'Văn hóa - xã hội'
  | 'Môi trường - đô thị'
  | 'Cải cách hành chính'
  | 'Quốc phòng - an ninh';

export type IndicatorStatus =
  | 'dat_vuot'
  | 'dung_tien_do'
  | 'nguy_co_cham'
  | 'cham_chua_dat';

export type IndicatorNature =
  | 'cumulative_higher_better' // Tích lũy theo tiến độ năm (vd: Giải ngân, Thu ngân sách)
  | 'rate_higher_better'       // Tỷ lệ duy trì/đạt ngưỡng (vd: BHYT, TTHC đúng hạn)
  | 'reduction_target'         // Chỉ tiêu kéo giảm (vd: Tội phạm, Tai nạn giao thông)
  | 'qualitative_milestone';   // Chỉ tiêu định tính / hoàn thành nhiệm vụ (vd: Tuyển quân, Cháy nổ, Ma túy)

export type ReportPeriodKey =
  | 'T1'
  | 'T2'
  | 'T3'
  | 'Q1'
  | 'T4'
  | 'T5'
  | 'T6'
  | '6T'
  | 'T7'
  | 'T8'
  | 'T9'
  | 'Q3'
  | '9T'
  | 'T10'
  | 'T11'
  | 'NAM';

export interface PeriodEntry {
  period: ReportPeriodKey;
  /** Giá trị số đã thực hiện (dùng để tính tỷ lệ/biểu đồ) */
  numericValue: number | null;
  /** Chuỗi hiển thị kết quả thực hiện */
  resultText: string;
  /** Tỷ lệ hoàn thành (%) so với mục tiêu năm hoặc mục tiêu kỳ */
  completionRate: number | null;
  /** Trạng thái đánh giá tại kỳ này */
  status: IndicatorStatus;
  /** Đánh dấu đơn vị đã nhập số liệu cho kỳ này chưa (false = chưa nhập, đang hiển thị số liệu cũ hoặc trống) */
  isUpdatedForPeriod: boolean;
  /** Thời điểm cập nhật */
  updatedAt?: string;
  /** Người thực hiện cập nhật */
  updatedBy?: string;
  /** Nguồn dữ liệu / minh chứng tại kỳ */
  evidence?: string;
  /** Khó khăn, vướng mắc */
  difficulties?: string;
  /** Nội dung cần chỉ đạo / đề xuất */
  directiveNeeded?: string;
}

/**
 * 15 trường thông tin cơ bản theo chuẩn danh mục dữ liệu thống nhất
 */
export interface IndicatorItem {
  // 1. Mã chỉ tiêu
  code: string;
  // 2. Tên chỉ tiêu
  name: string;
  // 3. Nhóm lĩnh vực
  sector: SectorName;
  // 4. Đơn vị tính
  unit: string;
  // 5. Mục tiêu / kế hoạch năm 2026
  target2026Text: string;
  target2026Numeric: number;
  // 6. Kết quả thực hiện (kỳ hiện tại) -> lấy từ periodEntries[currentPeriod]
  // 7. Tỷ lệ hoàn thành -> lấy từ periodEntries[currentPeriod]
  // 8. Tiến độ theo tháng/quý
  periodEntries: Record<ReportPeriodKey, PeriodEntry>;
  // 9. Thời hạn hoàn thành
  deadline: string;
  // 10. Đơn vị / bộ phận chủ trì
  leadUnit: string;
  // 11. Đơn vị phối hợp
  coordinatingUnits: string;
  // 12. Nguồn dữ liệu / minh chứng (mặc định)
  defaultEvidence: string;
  // 13. Mức độ hoàn thành -> status trong periodEntries
  // 14. Khó khăn, vướng mắc (mặc định/mới nhất)
  // 15. Nội dung cần chỉ đạo (mặc định/mới nhất)

  // Metadata tính chất đánh giá
  nature: IndicatorNature;
  reportingFrequency: string; // "Tháng, quý, 6 tháng, năm" | "6 tháng, năm" | "Năm"
  focalPerson: string;        // Đầu mối cập nhật
  focalEmail?: string;
}

export interface WardGeneralInfo {
  wardName: string;
  officeName: string;
  population: string;
  households: string;
  area: string;
  neighborhoods: string;
  annualTargetRate: number;
}

export interface SyncConfig {
  activePeriod: ReportPeriodKey;
  periodDeadline: string;
  googleSheetUrl: string;
  appsScriptUrl: string;
  lastSyncedAt: string | null;
  mode: 'simulation' | 'google_sheet';
}
