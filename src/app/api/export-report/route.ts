import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { isServerAuthenticated } from '@/lib/server-auth';

interface ExportRow {
  code: string;
  name: string;
  sector: string;
  unit: string;
  target2026Text: string;
  resultText: string;
  completionRate: number | null;
  deadline: string;
  leadUnit: string;
  coordinatingUnits: string;
  evidence: string;
  statusLabel: string;
  difficulties: string;
  directiveNeeded: string;
}

export async function POST(req: NextRequest) {
  if (!(await isServerAuthenticated())) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      periodLabel: string;
      rows: ExportRow[];
    };

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'UBND Phường Phú Thọ';
    workbook.created = new Date();

    const ws = workbook.addWorksheet('BaoCao_ChiTieu_KTXH', {
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    // Quốc hiệu & Cơ quan ban hành (Nghị định 30/2020/NĐ-CP)
    ws.mergeCells('A1:E1');
    ws.getCell('A1').value = 'ỦY BAN NHÂN DÂN PHƯỜNG PHÚ THỌ';
    ws.getCell('A1').font = { name: 'Times New Roman', size: 11, bold: true };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('A2:E2');
    ws.getCell('A2').value = 'VĂN PHÒNG HĐND VÀ UBND';
    ws.getCell('A2').font = { name: 'Times New Roman', size: 11, bold: true, underline: true };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('F1:M1');
    ws.getCell('F1').value = 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM';
    ws.getCell('F1').font = { name: 'Times New Roman', size: 11, bold: true };
    ws.getCell('F1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('F2:M2');
    ws.getCell('F2').value = 'Độc lập - Tự do - Hạnh phúc';
    ws.getCell('F2').font = { name: 'Times New Roman', size: 12, bold: true, underline: true };
    ws.getCell('F2').alignment = { horizontal: 'center', vertical: 'middle' };

    // Tên báo cáo
    ws.mergeCells('A4:M4');
    ws.getCell('A4').value = 'BÁO CÁO KẾT QUẢ THỰC HIỆN CÁC CHỈ TIÊU KINH TẾ - XÃ HỘI NĂM 2026';
    ws.getCell('A4').font = { name: 'Times New Roman', size: 14, bold: true };
    ws.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('A5:M5');
    ws.getCell('A5').value = `Kỳ báo cáo: ${body.periodLabel}`;
    ws.getCell('A5').font = { name: 'Times New Roman', size: 12, italic: true };
    ws.getCell('A5').alignment = { horizontal: 'center', vertical: 'middle' };

    const headers = [
      'STT',
      'Mã CT',
      'Tên chỉ tiêu',
      'Nhóm lĩnh vực',
      'ĐVT',
      'Kế hoạch năm 2026',
      'Kết quả thực hiện',
      'Tỷ lệ (%)',
      'Đơn vị chủ trì',
      'Thời hạn',
      'Mức độ hoàn thành',
      'Khó khăn, vướng mắc',
      'Nội dung cần chỉ đạo',
    ];

    const headerRow = ws.getRow(7);
    headerRow.values = headers;
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2438' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF334155' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        bottom: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } },
      };
    });

    const widths = [6, 9, 36, 20, 10, 22, 34, 11, 18, 13, 18, 30, 30];
    widths.forEach((w, idx) => {
      ws.getColumn(idx + 1).width = w;
    });

    body.rows.forEach((r, idx) => {
      const row = ws.getRow(8 + idx);
      row.values = [
        idx + 1,
        r.code,
        r.name,
        r.sector,
        r.unit,
        r.target2026Text,
        r.resultText,
        r.completionRate !== null ? r.completionRate : '',
        r.leadUnit,
        r.deadline,
        r.statusLabel,
        r.difficulties,
        r.directiveNeeded,
      ];

      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Times New Roman', size: 11 };
        cell.alignment = {
          vertical: 'middle',
          wrapText: true,
          horizontal:
            colNumber === 1 || colNumber === 2 || colNumber === 5 || colNumber === 8 || colNumber === 10
              ? 'center'
              : 'left',
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };

        if (colNumber === 11) {
          if (r.statusLabel === 'Đạt/Vượt') {
            cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF15803D' } };
          } else if (r.statusLabel === 'Đúng tiến độ') {
            cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF1D4ED8' } };
          } else if (r.statusLabel === 'Nguy cơ chậm') {
            cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFD97706' } };
          } else if (r.statusLabel === 'Chậm/Chưa đạt') {
            cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFDC2626' } };
          }
        }
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename="BaoCao_ChiTieu_KTXH_PhuTho_2026.xlsx"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: `Lỗi xuất Excel: ${err instanceof Error ? err.message : 'Không xác định'}`,
      },
      { status: 500 }
    );
  }
}
