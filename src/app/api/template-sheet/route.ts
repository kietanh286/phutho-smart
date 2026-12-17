import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { createInitialIndicators } from '@/lib/seed-indicators';
import { REPORT_PERIODS, STATUS_META } from '@/lib/status-engine';
import { isServerAuthenticated } from '@/lib/server-auth';

export async function GET() {
  if (!(await isServerAuthenticated())) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'UBND Phường Phú Thọ - Văn phòng HĐND và UBND';
  workbook.created = new Date();

  const indicators = createInitialIndicators();
  const activePeriod = 'T6';

  // ================= SHEET 00: CẤU HÌNH KỲ BÁO CÁO =================
  const wsConfig = workbook.addWorksheet('00_CauHinh_Ky');
  wsConfig.columns = [
    { header: 'Tham số', key: 'param', width: 32 },
    { header: 'Giá trị', key: 'val', width: 32 },
    { header: 'Ghi chú hướng dẫn', key: 'note', width: 65 },
  ];
  wsConfig.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsConfig.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F2942' },
  };
  wsConfig.addRows([
    {
      param: 'Đơn vị chủ quản',
      val: 'UBND PHƯỜNG PHÚ THỌ',
      note: 'Văn phòng HĐND và UBND quản trị chung',
    },
    {
      param: 'Năm kế hoạch',
      val: 2026,
      note: 'Năm thực hiện chỉ tiêu KTXH',
    },
    {
      param: 'Kỳ báo cáo đang mở',
      val: activePeriod,
      note: 'Văn phòng đổi mã kỳ (T1..T11, Q1, 6T, Q3, 9T, NAM) khi mở kỳ mới; không cần tạo lại file.',
    },
    {
      param: 'Hạn chót cập nhật',
      val: '28/06/2026',
      note: 'Hệ thống sẽ cảnh báo các chỉ tiêu chưa cập nhật đúng kỳ đang mở.',
    },
  ]);

  // ================= SHEET 01: DANH MỤC & CẬP NHẬT (15 TRƯỜNG) =================
  const wsMain = workbook.addWorksheet('01_DanhMuc_CapNhat');

  // Row 1: Phân vùng trách nhiệm
  wsMain.mergeCells('A1:J1');
  wsMain.getCell('A1').value = 'PHẦN 1: VĂN PHÒNG QUẢN TRỊ (KHÓA CHỈNH SỬA ĐỐI VỚI ĐƠN VỊ)';
  wsMain.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2942' } };
  wsMain.getCell('A1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  wsMain.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  wsMain.mergeCells('K1:Q1');
  wsMain.getCell('K1').value = 'PHẦN 2: CƠ QUAN, ĐƠN VỊ TRỰC TIẾP CẬP NHẬT THEO KỲ';
  wsMain.getCell('K1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  wsMain.getCell('K1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  wsMain.getCell('K1').alignment = { horizontal: 'center', vertical: 'middle' };

  wsMain.mergeCells('R1:U1');
  wsMain.getCell('R1').value = 'PHẦN 3: TỰ ĐỘNG TÍNH TOÁN & CẢNH BÁO TIẾN ĐỘ';
  wsMain.getCell('R1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4338CA' } };
  wsMain.getCell('R1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  wsMain.getCell('R1').alignment = { horizontal: 'center', vertical: 'middle' };
  wsMain.getRow(1).height = 26;

  // Row 2: Tên 15+ trường thông tin
  const headers = [
    'Mã chỉ tiêu',
    'Tên chỉ tiêu',
    'Nhóm lĩnh vực',
    'Đơn vị tính',
    'Mục tiêu năm 2026 (Văn bản)',
    'Mục tiêu 2026 (Số)',
    'Thời hạn hoàn thành',
    'Đơn vị chủ trì',
    'Đơn vị phối hợp',
    'Tính chất đánh giá',
    'Kỳ đã nhập',
    'Kết quả thực hiện (Số)',
    'Kết quả thực hiện (Diễn giải)',
    'Nguồn dữ liệu / Minh chứng',
    'Khó khăn, vướng mắc',
    'Nội dung cần chỉ đạo',
    'Người thực hiện',
    'Tỷ lệ hoàn thành (%)',
    'Mức độ hoàn thành',
    'Nhắc nộp kỳ hiện tại',
    'Thời điểm cập nhật',
  ];
  const headerRow = wsMain.getRow(2);
  headerRow.values = headers;
  headerRow.height = 30;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    const color = colNumber <= 10 ? 'FF1E3A5F' : colNumber <= 17 ? 'FF115E59' : 'FF3730A3';
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  const widths = [12, 42, 22, 12, 24, 14, 15, 20, 26, 20, 13, 15, 36, 32, 32, 32, 24, 15, 18, 26, 20];
  widths.forEach((w, idx) => {
    wsMain.getColumn(idx + 1).width = w;
  });

  indicators.forEach((ind, index) => {
    const rowIdx = index + 3;
    const entry = ind.periodEntries[activePeriod];
    const row = wsMain.getRow(rowIdx);
    row.values = [
      ind.code,
      ind.name,
      ind.sector,
      ind.unit,
      ind.target2026Text,
      ind.target2026Numeric,
      ind.deadline,
      ind.leadUnit,
      ind.coordinatingUnits,
      ind.nature,
      entry.isUpdatedForPeriod ? activePeriod : 'T5',
      entry.numericValue ?? '',
      entry.resultText,
      entry.evidence ?? ind.defaultEvidence,
      entry.difficulties ?? 'Không',
      entry.directiveNeeded ?? '',
      entry.updatedBy ?? ind.focalPerson,
      { formula: `IFERROR(IF(L${rowIdx}="","",ROUND(L${rowIdx}/F${rowIdx}*100,2)),"")` },
      STATUS_META[entry.status].label,
      {
        formula: `IF(K${rowIdx}='00_CauHinh_Ky'!$B$4,"Đã nhập kỳ hiện tại","⚠ CHƯA NHẬP KỲ BÁO CÁO")`,
      },
      entry.updatedAt ?? 'Chưa cập nhật kỳ mới',
    ];
    row.alignment = { vertical: 'middle', wrapText: true };
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  wsMain.views = [{ state: 'frozen', xSplit: 2, ySplit: 2 }];

  // ================= SHEET 02: TIẾN ĐỘ THEO THÁNG / QUÝ =================
  const wsTimeline = workbook.addWorksheet('02_TienDo_ThangQuy');
  const tlHeaders = ['Mã chỉ tiêu', 'Tên chỉ tiêu', 'Đơn vị chủ trì', ...REPORT_PERIODS.map((p) => p.label)];
  wsTimeline.getRow(1).values = tlHeaders;
  wsTimeline.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsTimeline.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2942' } };
  wsTimeline.getColumn(1).width = 12;
  wsTimeline.getColumn(2).width = 40;
  wsTimeline.getColumn(3).width = 20;
  for (let i = 4; i <= tlHeaders.length; i++) {
    wsTimeline.getColumn(i).width = 24;
  }
  indicators.forEach((ind, idx) => {
    const row = wsTimeline.getRow(idx + 2);
    row.values = [
      ind.code,
      ind.name,
      ind.leadUnit,
      ...REPORT_PERIODS.map((p) => ind.periodEntries[p.key]?.resultText ?? ''),
    ];
    row.alignment = { vertical: 'middle', wrapText: true };
  });

  // ================= SHEET 03: ĐẦU MỐI & PHÂN QUYỀN =================
  const wsUsers = workbook.addWorksheet('03_DauMoi_PhanQuyen');
  wsUsers.columns = [
    { header: 'Đơn vị / Bộ phận', key: 'unit', width: 25 },
    { header: 'Họ và tên đầu mối', key: 'name', width: 28 },
    { header: 'Email Google (cấp quyền sửa)', key: 'email', width: 32 },
    { header: 'Phạm vi chỉ tiêu phụ trách', key: 'scope', width: 30 },
    { header: 'Vai trò trên Google Sheet', key: 'role', width: 28 },
  ];
  wsUsers.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsUsers.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2942' } };
  wsUsers.addRows([
    { unit: 'Văn phòng HĐND&UBND', name: 'Huỳnh Thanh Thảo', email: 'vanphong.phutho@gmail.com', scope: 'Toàn bộ (Quản trị & CT26)', role: 'Chủ sở hữu (Owner)' },
    { unit: 'Phòng KTHTĐT', name: 'Nguyễn Minh Tuấn', email: 'kthtdt.phutho@gmail.com', scope: 'CT01-CT06, CT18-CT22', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'Phòng VHXH', name: 'Lê Thị Lan Anh', email: 'vhxh.phutho@gmail.com', scope: 'CT07-CT09, CT12-CT15', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'Trạm Y tế', name: 'BS. Phạm Quốc Huy', email: 'tramytes.phutho@gmail.com', scope: 'CT10, CT11, CT16', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'TT.CƯDVC', name: 'Đặng Hoàng Nam', email: 'ttcudvc.phutho@gmail.com', scope: 'CT17', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'TT.PVHCC', name: 'Trần Minh Quang', email: 'ttpvhcc.phutho@gmail.com', scope: 'CT23-CT25', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'Công an phường', name: 'Thiếu tá Trần Văn Bình', email: 'congan.phutho@gmail.com', scope: 'CT27-CT29', role: 'Chỉnh sửa vùng Phần 2' },
    { unit: 'BCH.QS phường', name: 'Chỉ huy trưởng BCH.QS', email: 'bchqs.phutho@gmail.com', scope: 'CT30', role: 'Chỉnh sửa vùng Phần 2' },
  ]);

  // ================= SHEET 04: NHẬT KÝ CẬP NHẬT =================
  const wsLogs = workbook.addWorksheet('04_NhatKy_CapNhat');
  wsLogs.columns = [
    { header: 'Thời gian', key: 'time', width: 22 },
    { header: 'Người thực hiện', key: 'user', width: 28 },
    { header: 'Mã chỉ tiêu', key: 'code', width: 14 },
    { header: 'Trường thay đổi', key: 'field', width: 24 },
    { header: 'Giá trị mới', key: 'newVal', width: 45 },
  ];
  wsLogs.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsLogs.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2942' } };

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="BieuMau_ChiTieu_KTXH_PhuTho_2026.xlsx"',
    },
  });
}
