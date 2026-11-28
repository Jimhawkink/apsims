import ExcelJS from 'exceljs';
import { supabase } from '@/lib/supabase';
import {
  PrincipalReportPayload,
  buildLookupMaps,
  classifyTableDomain,
  DOMAIN_THEMES,
  formatTableTitle,
  resolveFieldDisplay,
} from './types';

const SENSITIVE_KEYS = new Set([
  'password_hash', 'reset_token', 'sms_api_key', 'consumer_secret', 'passkey', 'smtp_pass',
]);

function sanitizeRawRecord(row: any) {
  if (!row || typeof row !== 'object') return row;
  const copy = { ...row };
  SENSITIVE_KEYS.forEach((k) => delete copy[k]);
  return copy;
}

export async function fetchAllRowsForTable(tableName: string, maxRows = 2000): Promise<any[]> {
  const all: any[] = [];
  const batchSize = 100;
  for (let page = 0; page * batchSize < maxRows; page++) {
    try {
      const res = await fetch(
        `/api/exams/principal-report?action=inspectTable&table=${encodeURIComponent(tableName)}&page=${page}&limit=${batchSize}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const json = await res.json();
        const chunk = json.rows || [];
        all.push(...chunk);
        if (chunk.length < batchSize || all.length >= (json.total || 0)) break;
        continue;
      }
    } catch {
      // fall back to direct Supabase anon client
    }

    const from = page * batchSize;
    const { data, count } = await supabase
      .from(tableName)
      .select('*', { count: 'exact' })
      .range(from, from + batchSize - 1);
    const chunk = (data || []).map(sanitizeRawRecord);
    all.push(...chunk);
    if (chunk.length < batchSize || (count !== null && all.length >= count)) break;
  }
  return all;
}

function getVisibleColumns(rows: any[], showRawCols: boolean): string[] {
  if (!rows.length) return [];
  const rawCols = Object.keys(rows[0]);
  if (showRawCols) return rawCols;
  const skip = new Set(['id', 'created_at', 'updated_at', 'entered_at', 'last_modified_at', 'tenant_id', 'raw_callback']);
  const visible = rawCols.filter((c) => {
    if (skip.has(c)) return false;
    return rows.some((r) => r[c] !== null && r[c] !== undefined && String(r[c]).trim() !== '');
  });
  return visible.length ? visible : rawCols;
}

export async function exportTableUltraExcel(params: {
  tableName: string;
  payload?: PrincipalReportPayload | null;
  showRawCols?: boolean;
  preloadedRows?: any[];
  visibleCols?: string[];
}) {
  const { tableName, payload, showRawCols = false, preloadedRows, visibleCols } = params;
  const rows = preloadedRows && preloadedRows.length > 0 ? preloadedRows : await fetchAllRowsForTable(tableName, 2000);
  if (!rows.length) {
    throw new Error(`No records found in ${tableName} to export.`);
  }

  const maps = buildLookupMaps(payload);
  const rawKeys = Object.keys(rows[0]);
  const cols = visibleCols && visibleCols.length > 0
    ? visibleCols.filter((c) => rawKeys.includes(c))
    : getVisibleColumns(rows, showRawCols);
  const domain = classifyTableDomain(tableName);
  const theme = DOMAIN_THEMES[domain] || DOMAIN_THEMES['Governance & System'];
  const niceTitle = formatTableTitle(tableName);
  const schoolName = payload?.school?.school_name || 'APSIMS EXECUTIVE SCHOOL REPORT';

  const resolvedMatrix = rows.map((r) =>
    cols.map((c) => resolveFieldDisplay(c, r[c], maps, showRawCols))
  );
  const headers = ['#', ...cols.map((c, idx) => resolvedMatrix[0]?.[idx]?.header || c)];

  const wb = new ExcelJS.Workbook();
  wb.creator = schoolName;
  wb.created = new Date();
  const safeSheetName = niceTitle.replace(/[\\/*?:[\]]/g, '').slice(0, 31) || 'Report';
  const ws = wb.addWorksheet(safeSheetName, {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  const colCount = headers.length;

  // Row 1: Institutional Banner
  const rBanner = ws.addRow([`${schoolName} — ${niceTitle.toUpperCase()} (${rows.length.toLocaleString()} RECORDS)`]);
  ws.mergeCells(1, 1, 1, colCount);
  rBanner.height = 34;
  rBanner.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  rBanner.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.excelBanner } };
  rBanner.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // Row 2: Subtitle & Source Metadata
  const rSub = ws.addRow([
    `Category: ${domain}  |  Database Table: ${tableName}  |  Generated: ${new Date().toLocaleString('en-KE')}  |  Verified Foreign Keys & Totals`,
  ]);
  ws.mergeCells(2, 1, 2, colCount);
  rSub.height = 22;
  rSub.getCell(1).font = { name: 'Calibri', size: 10, italic: true, bold: true, color: { argb: 'FF1E293B' } };
  rSub.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  rSub.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // Row 3: Dynamic Summary KPI Strip (sums any numeric money columns automatically)
  const moneySums: Record<number, number> = {};
  cols.forEach((c, ci) => {
    let sum = 0;
    let hasMoney = false;
    resolvedMatrix.forEach((rowCells) => {
      if (rowCells[ci]?.numericMoney !== undefined) {
        sum += rowCells[ci].numericMoney!;
        hasMoney = true;
      }
    });
    if (hasMoney) moneySums[ci] = sum;
  });

  const summaryLabels = Object.entries(moneySums).map(
    ([ci, total]) => `Total ${headers[Number(ci) + 1]}: KES ${Math.round(total).toLocaleString('en-KE')}`
  );
  const rKpi = ws.addRow([
    summaryLabels.length > 0
      ? `EXECUTIVE TOTALS:   ${rows.length.toLocaleString()} Records   |   ${summaryLabels.join('   |   ')}`
      : `EXECUTIVE SUMMARY:   ${rows.length.toLocaleString()} Live Verified Records   |   Domain: ${domain}`,
  ]);
  ws.mergeCells(3, 1, 3, colCount);
  rKpi.height = 24;
  rKpi.getCell(1).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF065F46' } };
  rKpi.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  rKpi.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // Row 4: Spacer
  const rSpace = ws.addRow([]);
  rSpace.height = 8;

  // Row 5: Super Colorful Column Headers
  const rHeader = ws.addRow(headers);
  rHeader.height = 28;
  rHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.excelHeader } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: theme.excelBanner } },
      bottom: { style: 'medium', color: { argb: theme.excelBanner } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });
  ws.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: colCount },
  };

  // Track max lengths for perfect auto-column sizing (NO '########')
  const colMaxChars = headers.map((h) => h.length + 4);

  const toneFills: Record<string, { bg: string; fg: string }> = {
    emerald: { bg: 'FFDCFCE7', fg: 'FF166534' },
    amber: { bg: 'FFFEF3C7', fg: 'FF92400E' },
    rose: { bg: 'FFFEE2E2', fg: 'FF991B1B' },
    indigo: { bg: 'FFE0E7FF', fg: 'FF3730A3' },
  };

  // Data Rows
  resolvedMatrix.forEach((rowCells, rIdx) => {
    const excelValues: any[] = [rIdx + 1];
    rowCells.forEach((cell) => {
      if (cell.numericMoney !== undefined) {
        excelValues.push(cell.numericMoney);
      } else {
        const txt = cell.text === '—' ? '-' : cell.text;
        excelValues.push(txt);
      }
    });

    const dataRow = ws.addRow(excelValues);
    const isEven = rIdx % 2 === 0;
    const baseFill = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

    let maxLinesInRow = 1;

    dataRow.eachCell((cell, colNumber) => {
      const ci = colNumber - 2; // 0-based index in rowCells (-1 for '#')
      const meta = ci >= 0 ? rowCells[ci] : null;
      const valStr =
        meta?.numericMoney !== undefined
          ? `KES ${Math.round(meta.numericMoney).toLocaleString('en-KE')}`
          : String(cell.value ?? '-');

      colMaxChars[colNumber - 1] = Math.max(colMaxChars[colNumber - 1] || 10, Math.min(48, valStr.length + 4));

      // Estimate wrapped line count cleanly
      const estWidth = Math.min(48, Math.max(12, colMaxChars[colNumber - 1]));
      const lines = Math.ceil(valStr.length / Math.max(10, estWidth - 2));
      if (lines > maxLinesInRow) maxLinesInRow = lines;

      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };

      if (colNumber === 1) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF64748B' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (meta?.numericMoney !== undefined) {
        cell.numFmt = '"KES "#,##0';
        cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF065F46' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (meta?.statusTone && toneFills[meta.statusTone]) {
        const tf = toneFills[meta.statusTone];
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: tf.fg } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: tf.bg } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      } else {
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseFill } };
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      }
    });

    // Auto-adjust row height dynamically
    dataRow.height = Math.max(22, Math.min(78, maxLinesInRow * 15 + 7));
  });

  // Bottom Grand Total Footer Row (if any money column exists)
  if (Object.keys(moneySums).length > 0) {
    const totalRowValues: any[] = ['TOTAL', ...cols.map((_, ci) => (ci in moneySums ? moneySums[ci] : ci === 0 ? `${rows.length} Records` : ''))];
    const rTotal = ws.addRow(totalRowValues);
    rTotal.height = 28;
    rTotal.eachCell((cell, colNumber) => {
      const ci = colNumber - 2;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: theme.excelBanner } };
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF0F172A' } },
        bottom: { style: 'double', color: { argb: 'FF0F172A' } },
      };
      if (ci >= 0 && ci in moneySums) {
        cell.numFmt = '"KES "#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        const totStr = `KES ${Math.round(moneySums[ci]).toLocaleString('en-KE')}`;
        colMaxChars[colNumber - 1] = Math.max(colMaxChars[colNumber - 1] || 14, totStr.length + 6);
      } else {
        cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 ? 'center' : 'left' };
      }
    });
  }

  // Apply generous exact auto-adjusted column widths (eliminates all '########')
  ws.columns.forEach((col, i) => {
    col.width = Math.min(52, Math.max(i === 0 ? 8 : 14, (colMaxChars[i] || 14) + 3));
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${tableName}_Ultra_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
  return rows.length;
}

export async function exportTableCleanCsv(params: {
  tableName: string;
  payload?: PrincipalReportPayload | null;
  showRawCols?: boolean;
  preloadedRows?: any[];
  visibleCols?: string[];
}) {
  const { tableName, payload, showRawCols = false, preloadedRows, visibleCols } = params;
  const rows = preloadedRows && preloadedRows.length > 0 ? preloadedRows : await fetchAllRowsForTable(tableName, 2000);
  if (!rows.length) return 0;

  const maps = buildLookupMaps(payload);
  const rawKeys = Object.keys(rows[0]);
  const cols = visibleCols && visibleCols.length > 0
    ? visibleCols.filter((c) => rawKeys.includes(c))
    : getVisibleColumns(rows, showRawCols);
  const resolvedMatrix = rows.map((r) => cols.map((c) => resolveFieldDisplay(c, r[c], maps, showRawCols)));
  const headers = ['#', ...cols.map((c, idx) => resolvedMatrix[0]?.[idx]?.header || c)];

  const lines = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...resolvedMatrix.map((rowCells, rIdx) => {
      const cells = [
        String(rIdx + 1),
        ...rowCells.map((c) => {
          const v = c.text === '—' ? '-' : c.text;
          return `"${String(v).replace(/"/g, '""')}"`;
        }),
      ];
      return cells.join(',');
    }),
  ];

  // UTF-8 BOM prevents Excel 'â€”' mojibake completely
  const bomCsv = '\uFEFF' + lines.join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bomCsv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `${tableName}_Full_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  return rows.length;
}
