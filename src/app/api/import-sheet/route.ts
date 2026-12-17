import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { isServerAuthenticated } from '@/lib/server-auth';

interface ParsedRow {
  code: string;
  reportedPeriod: string;
  numericValue: number | null;
  resultText: string;
  evidence: string;
  difficulties: string;
  directiveNeeded: string;
  updatedBy: string;
  completionRate: number | null;
  statusLabel: string;
  isUpdatedForPeriod: boolean;
  updatedAt: string;
}

function parseCsvLine(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function toNumberOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'object' && val !== null && 'result' in val) {
    return toNumberOrNull((val as { result: unknown }).result);
  }
  const n = Number(String(val).replace(',', '.').trim());
  return Number.isFinite(n) ? n : null;
}

function toCellText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && val !== null && 'result' in val) {
    return String((val as { result: unknown }).result ?? '');
  }
  return String(val).trim();
}

export async function POST(req: NextRequest) {
  if (!(await isServerAuthenticated())) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const contentType = req.headers.get('content-type') || '';

    // 1. Nhập từ file Excel (.xlsx) tải lên
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: 'Vui lòng chọn file Excel (.xlsx) hợp lệ.' },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);

      const wsConfig = workbook.getWorksheet('00_CauHinh_Ky');
      const activePeriod = wsConfig
        ? toCellText(wsConfig.getCell('B4').value) || 'T6'
        : 'T6';

      const wsMain =
        workbook.getWorksheet('01_DanhMuc_CapNhat') || workbook.worksheets[0];
      if (!wsMain) {
        return NextResponse.json(
          { error: 'Không tìm thấy sheet dữ liệu trong file Excel.' },
          { status: 400 }
        );
      }

      const rows: ParsedRow[] = [];
      wsMain.eachRow((row, rowNumber) => {
        if (rowNumber < 3) return;
        const code = toCellText(row.getCell(1).value);
        if (!code || !code.toUpperCase().startsWith('CT')) return;
        const reportedPeriod = toCellText(row.getCell(11).value);
        rows.push({
          code: code.toUpperCase(),
          reportedPeriod,
          numericValue: toNumberOrNull(row.getCell(12).value),
          resultText: toCellText(row.getCell(13).value),
          evidence: toCellText(row.getCell(14).value),
          difficulties: toCellText(row.getCell(15).value),
          directiveNeeded: toCellText(row.getCell(16).value),
          updatedBy: toCellText(row.getCell(17).value),
          completionRate: toNumberOrNull(row.getCell(18).value),
          statusLabel: toCellText(row.getCell(19).value),
          isUpdatedForPeriod: reportedPeriod === activePeriod,
          updatedAt: toCellText(row.getCell(21).value),
        });
      });

      return NextResponse.json({ activePeriod, rows });
    }

    // 2. Nhập trực tiếp từ link Google Sheets bình thường
    const body = (await req.json()) as { googleSheetUrl?: string };
    const sheetUrl = (body.googleSheetUrl || '').trim();
    const match = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
      return NextResponse.json(
        {
          error:
            'Link Google Sheets chưa đúng định dạng. Link chuẩn có dạng https://docs.google.com/spreadsheets/d/...',
        },
        { status: 400 }
      );
    }

    const spreadsheetId = match[1];
    const cfgUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(
      '00_CauHinh_Ky'
    )}`;
    const mainUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(
      '01_DanhMuc_CapNhat'
    )}`;

    const [cfgRes, mainRes] = await Promise.all([fetch(cfgUrl), fetch(mainUrl)]);
    if (!mainRes.ok) {
      return NextResponse.json(
        {
          error:
            'Không đọc được Google Sheet. Hãy kiểm tra Sheet đã bật "Bất kỳ ai có đường liên kết đều có thể xem" hoặc tải file .xlsx về để nhập.',
        },
        { status: 400 }
      );
    }

    const mainCsv = await mainRes.text();
    if (mainCsv.trim().startsWith('<!DOCTYPE html') || mainCsv.includes('accounts.google.com')) {
      return NextResponse.json(
        {
          error:
            'Google Sheet đang để chế độ Riêng tư. Hãy bật Chia sẻ → "Bất kỳ ai có đường liên kết" (quyền Xem), hoặc tải file .xlsx về rồi chọn nhập từ máy.',
        },
        { status: 400 }
      );
    }

    let activePeriod = 'T6';
    if (cfgRes.ok) {
      const cfgCsv = await cfgRes.text();
      const cfgRows = parseCsvLine(cfgCsv);
      if (cfgRows[3]?.[1]) {
        activePeriod = cfgRows[3][1].trim();
      }
    }

    const csvRows = parseCsvLine(mainCsv);
    const rows: ParsedRow[] = [];
    for (let i = 2; i < csvRows.length; i++) {
      const r = csvRows[i];
      const code = (r[0] || '').trim().toUpperCase();
      if (!code || !code.startsWith('CT')) continue;
      const reportedPeriod = (r[10] || '').trim();
      rows.push({
        code,
        reportedPeriod,
        numericValue: toNumberOrNull(r[11]),
        resultText: (r[12] || '').trim(),
        evidence: (r[13] || '').trim(),
        difficulties: (r[14] || '').trim(),
        directiveNeeded: (r[15] || '').trim(),
        updatedBy: (r[16] || '').trim(),
        completionRate: toNumberOrNull(r[17]),
        statusLabel: (r[18] || '').trim(),
        isUpdatedForPeriod: reportedPeriod === activePeriod,
        updatedAt: (r[20] || '').trim(),
      });
    }

    return NextResponse.json({ activePeriod, rows });
  } catch (err) {
    return NextResponse.json(
      {
        error: `Lỗi xử lý dữ liệu: ${
          err instanceof Error ? err.message : 'Không xác định'
        }`,
      },
      { status: 500 }
    );
  }
}
