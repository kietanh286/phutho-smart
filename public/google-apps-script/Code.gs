/**
 * GOOGLE APPS SCRIPT - PHÚ THỌ SMART (QUẢN TRỊ ĐIỀU HÀNH CHỈ TIÊU KTXH 2026)
 * Dán mã này vào Tiện ích mở rộng -> Apps Script trong Google Sheets dùng chung.
 */

const SHEET_MAIN = '01_DanhMuc_CapNhat';
const SHEET_CONFIG = '00_CauHinh_Ky';
const SHEET_LOGS = '04_NhatKy_CapNhat';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Phú Thọ Smart')
    .addItem('Mở kỳ báo cáo mới...', 'openNewPeriodPrompt')
    .addItem('Kiểm tra đơn vị chưa nhập kỳ', 'highlightMissingPeriods')
    .addToUi();
}

/**
 * Tự động ghi nhận thời điểm cập nhật, người thực hiện và nhật ký khi đầu mối sửa số liệu
 */
function onEdit(e) {
  const sheet = e.source.getActiveSheet();
  if (sheet.getName() !== SHEET_MAIN) return;

  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();

  // Chỉ theo dõi phần 2 (Cột K=11 đến Q=17) từ dòng 3 trở đi
  if (row < 3 || col < 11 || col > 17) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfgSheet = ss.getSheetByName(SHEET_CONFIG);
  const activePeriod = cfgSheet ? cfgSheet.getRange('B4').getValue() : 'T6';
  const userEmail = Session.getActiveUser().getEmail() || 'Đầu mối đơn vị';
  const nowStr = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm');

  // Tự động điền kỳ hiện tại nếu đơn vị sửa kết quả mà quên đổi cột K
  if (col >= 12 && col <= 16) {
    sheet.getRange(row, 11).setValue(activePeriod);
  }
  // Cập nhật Người thực hiện (cột Q = 17) nếu chưa có & Thời điểm cập nhật (cột U = 21)
  if (!sheet.getRange(row, 17).getValue()) {
    sheet.getRange(row, 17).setValue(userEmail);
  }
  sheet.getRange(row, 21).setValue(nowStr);

  // Ghi nhật ký
  const logSheet = ss.getSheetByName(SHEET_LOGS);
  if (logSheet) {
    const code = sheet.getRange(row, 1).getValue();
    const fieldName = sheet.getRange(2, col).getValue();
    logSheet.appendRow([nowStr, userEmail, code, fieldName, e.value || '']);
  }
}

/**
 * Văn phòng mở kỳ báo cáo mới (không cần tạo lại file)
 */
function openNewPeriodPrompt() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Mở kỳ báo cáo mới',
    'Nhập mã kỳ mới (vd: T7, T8, Q3, 9T, T10, T11, NAM):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const newPeriod = res.getResponseText().trim().toUpperCase();
  if (!newPeriod) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.getSheetByName(SHEET_CONFIG).getRange('B4').setValue(newPeriod);
  ui.alert('Đã chuyển kỳ báo cáo đang mở sang: ' + newPeriod + '. Các đơn vị chưa nhập kỳ mới sẽ tự động hiển thị cảnh báo.');
}

function highlightMissingPeriods() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_MAIN);
  const activePeriod = ss.getSheetByName(SHEET_CONFIG).getRange('B4').getValue();
  const lastRow = sheet.getLastRow();
  let missingCount = 0;

  for (let r = 3; r <= lastRow; r++) {
    const periodVal = sheet.getRange(r, 11).getValue();
    const cellStatus = sheet.getRange(r, 20);
    if (periodVal !== activePeriod) {
      cellStatus.setBackground('#FEF2F2').setFontColor('#DC2626');
      missingCount++;
    } else {
      cellStatus.setBackground('#ECFDF5').setFontColor('#15803D');
    }
  }
  SpreadsheetApp.getUi().alert('Có ' + missingCount + ' chỉ tiêu chưa nhập kết quả cho kỳ ' + activePeriod + '.');
}

/**
 * Web App API (doGet) để Website Dashboard PHÚ THỌ SMART đọc dữ liệu trực tiếp
 * Triển khai: Deploy -> New deployment -> Web app -> Anyone
 */
function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfgSheet = ss.getSheetByName(SHEET_CONFIG);
  const mainSheet = ss.getSheetByName(SHEET_MAIN);

  const activePeriod = cfgSheet ? String(cfgSheet.getRange('B4').getValue()) : 'T6';
  const deadline = cfgSheet ? String(cfgSheet.getRange('B5').getValue()) : '';

  const values = mainSheet.getDataRange().getValues();
  const rows = [];
  for (let i = 2; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    rows.push({
      code: String(r[0]),
      name: String(r[1]),
      sector: String(r[2]),
      unit: String(r[3]),
      target2026Text: String(r[4]),
      target2026Numeric: Number(r[5]) || 0,
      deadline: String(r[6]),
      leadUnit: String(r[7]),
      coordinatingUnits: String(r[8]),
      nature: String(r[9]),
      reportedPeriod: String(r[10]),
      numericValue: r[11] === '' ? null : Number(r[11]),
      resultText: String(r[12]),
      evidence: String(r[13]),
      difficulties: String(r[14]),
      directiveNeeded: String(r[15]),
      updatedBy: String(r[16]),
      completionRate: r[17] === '' ? null : Number(r[17]),
      statusLabel: String(r[18]),
      isUpdatedForPeriod: String(r[10]) === activePeriod,
      updatedAt: String(r[20]),
    });
  }

  return ContentService.createTextOutput(
    JSON.stringify({
      activePeriod,
      deadline,
      syncedAt: new Date().toISOString(),
      rows,
    })
  ).setMimeType(ContentService.MimeType.JSON);
}
