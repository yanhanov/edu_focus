import * as XLSX from 'xlsx';

const MAX_ROWS = 500;
const MAX_COLS = 40;

export type ExcelSheetPreview = {
  name: string;
  html: string;
  notice: string;
  rows: number;
  cols: number;
};

function columnLabel(index: number): string {
  let n = index + 1;
  let label = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

export type ExcelPreview = {
  sheets: ExcelSheetPreview[];
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cellDisplay(sheet: XLSX.WorkSheet, row: number, col: number): string {
  const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })] as
    | { w?: string; v?: unknown }
    | undefined;
  if (!cell) {
    return '';
  }
  if (typeof cell.w === 'string' && cell.w.length > 0) {
    return cell.w;
  }
  if (cell.v == null) {
    return '';
  }
  return String(cell.v);
}

function sheetPreview(name: string, sheet: XLSX.WorkSheet | undefined): ExcelSheetPreview {
  if (!sheet || !sheet['!ref']) {
    return { name, html: '<table><tbody><tr><td></td></tr></tbody></table>', notice: '', rows: 0, cols: 0 };
  }
  const range = XLSX.utils.decode_range(sheet['!ref']);
  const totalRows = Math.max(0, range.e.r - range.s.r + 1);
  const totalCols = Math.max(0, range.e.c - range.s.c + 1);
  if (totalRows === 0 || totalCols === 0) {
    return { name, html: '<table><tbody><tr><td></td></tr></tbody></table>', notice: '', rows: 0, cols: 0 };
  }
  const rowCount = Math.min(totalRows, MAX_ROWS);
  const colCount = Math.min(totalCols, MAX_COLS);
  const truncated = totalRows > MAX_ROWS || totalCols > MAX_COLS;
  const notice = truncated
    ? `Показаны первые ${rowCount} строк и ${colCount} столбцов из ${totalRows} × ${totalCols}`
    : '';

  // Column letters row (A, B, C…) + frozen first data row as header,
  // row numbers on the left — like a real spreadsheet.
  const cells: string[] = ['<table><thead><tr><th class="corner"></th>'];
  for (let col = 0; col < colCount; col += 1) {
    cells.push(`<th class="col-letter">${columnLabel(range.s.c + col)}</th>`);
  }
  cells.push('</tr><tr><th class="row-num">1</th>');
  for (let col = 0; col < colCount; col += 1) {
    const text = escapeHtml(cellDisplay(sheet, range.s.r, range.s.c + col));
    cells.push(`<th>${text || '&nbsp;'}</th>`);
  }
  cells.push('</tr></thead><tbody>');
  for (let row = 1; row < rowCount; row += 1) {
    cells.push(`<tr><th class="row-num">${range.s.r + row + 1}</th>`);
    for (let col = 0; col < colCount; col += 1) {
      const text = escapeHtml(cellDisplay(sheet, range.s.r + row, range.s.c + col));
      cells.push(`<td>${text}</td>`);
    }
    cells.push('</tr>');
  }
  cells.push('</tbody></table>');
  return { name, html: cells.join(''), notice, rows: totalRows, cols: totalCols };
}

export function buildExcelPreview(bytes: Uint8Array): ExcelPreview {
  const workbook = XLSX.read(bytes.slice(), { type: 'array', cellDates: true });
  const names = workbook.SheetNames.map((name) => name.trim()).filter(Boolean);
  if (names.length === 0) {
    throw new Error('В файле нет листов');
  }
  return {
    sheets: names.map((name) => sheetPreview(name, workbook.Sheets[name])),
  };
}
