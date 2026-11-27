import ExcelJS from 'exceljs';

export interface MarksExportStudent {
    rank?: number;
    admissionNo: string;
    fullName: string;
    gender: string;
    score: number | null;
    percentage?: number;
    grade?: string;
    points?: number;
    remarks?: string;
}

export interface MarksExportData {
    school: {
        name: string;
        motto?: string;
        registrationNumber?: string;
        knecCode?: string;
        tscCode?: string;
        county?: string;
        subCounty?: string;
        postalAddress?: string;
        phone?: string;
        email?: string;
        principalName?: string;
    };
    examInfo: {
        formName: string;
        streamName?: string;
        subjectName: string;
        subjectCode?: string;
        termName: string;
        examType: string;
        maxScore: number;
        academicYear?: string;
        teacherName?: string;
    };
    students: MarksExportStudent[];
    analytics?: {
        totalEnrolled: number;
        totalEntered: number;
        meanScore: number;
        meanPercentage: number;
        meanGrade: string;
        meanPoints: number;
        highestScore: number;
        lowestScore: number;
        passRate: number;
    };
    gradeDistribution?: Record<string, number>;
}

// ── Grade Color Helper ────────────────────────────────────────────────────────
function getGradeColors(grade: string): { fill: string; font: string } {
    switch (grade) {
        case 'A':
        case 'A-':
            return { fill: 'FFDCFCE7', font: 'FF166534' }; // Soft emerald
        case 'B+':
        case 'B':
        case 'B-':
            return { fill: 'FFDBEAFE', font: 'FF1E40AF' }; // Soft blue
        case 'C+':
        case 'C':
        case 'C-':
            return { fill: 'FFF3E8FF', font: 'FF6B21A8' }; // Soft purple
        case 'D+':
        case 'D':
        case 'D-':
            return { fill: 'FFFEF3C7', font: 'FF92400E' }; // Soft amber
        case 'E':
            return { fill: 'FFFEE2E2', font: 'FF991B1B' }; // Soft rose
        default:
            return { fill: 'FFF1F5F9', font: 'FF475569' };
    }
}

// ── Achievement Band Helper ───────────────────────────────────────────────────
function getAchievementBand(pct: number): string {
    if (pct >= 80) return 'Exceeding Expectations (Level 4)';
    if (pct >= 65) return 'Meeting Expectations (Level 3)';
    if (pct >= 50) return 'Approaching Expectations (Level 2)';
    return 'Below Expectations (Level 1)';
}

// ── Common Borders ────────────────────────────────────────────────────────────
const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

const entryCellBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF94A3B8' } },
    left: { style: 'thin', color: { argb: 'FF94A3B8' } },
    bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
    right: { style: 'thin', color: { argb: 'FF94A3B8' } },
};

const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'medium', color: { argb: 'FF0F172A' } },
    left: { style: 'thin', color: { argb: 'FF334155' } },
    bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
    right: { style: 'thin', color: { argb: 'FF334155' } },
};

// ══════════════════════════════════════════════════════════════════════════════
// BUILD SHEET 1: OFFICIAL MARKS REGISTER & BROADSHEET
// ══════════════════════════════════════════════════════════════════════════════
function buildOfficialRegisterSheet(workbook: ExcelJS.Workbook, data: MarksExportData) {
    const { school, examInfo, students, analytics, gradeDistribution } = data;

    const ws1 = workbook.addWorksheet('Official Marks Register', {
        views: [{ showGridLines: true }],
        pageSetup: {
            paperSize: 9, // A4
            orientation: 'landscape',
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
        },
    });

    ws1.columns = [
        { key: 'rank', width: 8 },
        { key: 'adm', width: 16 },
        { key: 'name', width: 34 },
        { key: 'gender', width: 10 },
        { key: 'score', width: 14 },
        { key: 'max', width: 12 },
        { key: 'pct', width: 15 },
        { key: 'grade', width: 13 },
        { key: 'points', width: 11 },
        { key: 'band', width: 32 },
        { key: 'remarks', width: 28 },
        { key: 'sig', width: 16 },
    ];

    // Row 1: School Header Banner
    ws1.mergeCells('A1:L1');
    const r1 = ws1.getCell('A1');
    r1.value = (school.name || "ST. CATHERINE GIRL'S SCHOOL TEGAT").toUpperCase();
    r1.font = { name: 'Calibri', size: 17, bold: true, color: { argb: 'FFFFFFFF' } };
    r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    r1.alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getRow(1).height = 36;

    // Row 2: Ministry Registration & Postal Info
    ws1.mergeCells('A2:L2');
    const r2 = ws1.getCell('A2');
    const regParts: string[] = [];
    if (school.motto) regParts.push(`MOTTO: "${school.motto.toUpperCase()}"`);
    if (school.registrationNumber) regParts.push(`MOE REG: ${school.registrationNumber}`);
    if (school.knecCode) regParts.push(`KNEC CODE: ${school.knecCode}`);
    if (school.county) regParts.push(`COUNTY: ${school.county.toUpperCase()}`);
    if (school.postalAddress) regParts.push(school.postalAddress.toUpperCase());
    r2.value = regParts.join('  |  ') || 'MINISTRY OF EDUCATION — OFFICIAL MARKS SHEET';
    r2.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFE0E7FF' } };
    r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    r2.alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getRow(2).height = 20;

    // Row 3: Official Document Title
    ws1.mergeCells('A3:L3');
    const r3 = ws1.getCell('A3');
    r3.value = `OFFICIAL ACADEMIC EVALUATION & MARKS ENTRY REGISTER (8-4-4) — ${examInfo.examType.toUpperCase()}`;
    r3.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    r3.alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getRow(3).height = 24;

    // Row 4: Spacer
    ws1.getRow(4).height = 6;

    // Rows 5 & 6: Executive Metadata Box
    const streamText = examInfo.streamName ? ` (${examInfo.streamName})` : '';
    const metaBoxValues = [
        ['CLASS / FORM:', `${examInfo.formName}${streamText} (8-4-4)`, 'EXAM SERIES:', examInfo.examType, 'ACADEMIC TERM:', examInfo.termName],
        ['SUBJECT:', `${examInfo.subjectName}${examInfo.subjectCode ? ` (${examInfo.subjectCode})` : ''}`, 'MAX SCORE:', `${examInfo.maxScore} Marks`, 'SUBJECT TEACHER:', examInfo.teacherName || 'Head of Department'],
    ];

    metaBoxValues.forEach((metaRow, rIdx) => {
        const rowNum = 5 + rIdx;
        ws1.getRow(rowNum).height = 20;

        ws1.mergeCells(`A${rowNum}:B${rowNum}`);
        const cA = ws1.getCell(`A${rowNum}`);
        cA.value = metaRow[0];
        cA.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        cA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cA.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cA.border = thinBorder;

        ws1.mergeCells(`C${rowNum}:D${rowNum}`);
        const cC = ws1.getCell(`C${rowNum}`);
        cC.value = metaRow[1];
        cC.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cC.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cC.alignment = { horizontal: 'left', vertical: 'middle' };
        cC.border = thinBorder;

        ws1.getCell(`E${rowNum}`).value = metaRow[2];
        ws1.getCell(`E${rowNum}`).font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        ws1.getCell(`E${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        ws1.getCell(`E${rowNum}`).alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        ws1.getCell(`E${rowNum}`).border = thinBorder;

        ws1.mergeCells(`F${rowNum}:G${rowNum}`);
        const cF = ws1.getCell(`F${rowNum}`);
        cF.value = metaRow[3];
        cF.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cF.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cF.alignment = { horizontal: 'left', vertical: 'middle' };
        cF.border = thinBorder;

        ws1.mergeCells(`H${rowNum}:I${rowNum}`);
        const cH = ws1.getCell(`H${rowNum}`);
        cH.value = metaRow[4];
        cH.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        cH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cH.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cH.border = thinBorder;

        ws1.mergeCells(`J${rowNum}:L${rowNum}`);
        const cJ = ws1.getCell(`J${rowNum}`);
        cJ.value = metaRow[5];
        cJ.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cJ.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cJ.alignment = { horizontal: 'left', vertical: 'middle' };
        cJ.border = thinBorder;
    });

    // Row 7: Spacer
    ws1.getRow(7).height = 8;

    // Row 8: Table Headers
    const headers = [
        'RANK', 'ADM NO', 'STUDENT FULL NAME', 'GENDER',
        `RAW (${examInfo.maxScore})`, 'MAX', 'PCT (%)', 'KNEC GRADE',
        'POINTS', 'ACHIEVEMENT BAND', 'TEACHER REMARKS', 'SIGNATURE'
    ];

    const hRow = ws1.getRow(8);
    hRow.height = 26;
    headers.forEach((h, idx) => {
        const cell = hRow.getCell(idx + 1);
        cell.value = h;
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
        cell.alignment = {
            horizontal: idx === 2 ? 'left' : (idx === 4 || idx === 5 || idx === 6) ? 'right' : 'center',
            vertical: 'middle',
            indent: idx === 2 ? 1 : 0,
        };
        cell.border = headerBorder;
    });

    // Rows 9+: Student Marks Data
    let currentRow = 9;
    students.forEach((s, idx) => {
        const row = ws1.getRow(currentRow);
        row.height = 21;
        const isOdd = idx % 2 === 1;
        const baseBg = isOdd ? 'FFF8FAFC' : 'FFFFFFFF';

        const pct = s.score !== null ? ((s.score / examInfo.maxScore) * 100) : null;
        const grade = s.grade || (pct !== null ? (pct >= 80 ? 'A' : pct >= 75 ? 'A-' : pct >= 70 ? 'B+' : pct >= 65 ? 'B' : pct >= 60 ? 'B-' : pct >= 55 ? 'C+' : pct >= 50 ? 'C' : pct >= 45 ? 'C-' : pct >= 40 ? 'D+' : pct >= 35 ? 'D' : pct >= 30 ? 'D-' : 'E') : '—');
        const band = pct !== null ? getAchievementBand(pct) : 'Absent / Pending';
        const remarks = s.remarks || (pct !== null ? (pct >= 70 ? 'Excellent Mastery' : pct >= 50 ? 'Satisfactory Progress' : 'Requires Remedial Support') : 'No Mark Recorded');

        // Col A: Rank
        const cRank = row.getCell(1);
        cRank.value = s.rank ? (s.rank === 1 ? '🥇 1' : s.rank === 2 ? '🥈 2' : s.rank === 3 ? '🥉 3' : `#${s.rank}`) : idx + 1;
        cRank.alignment = { horizontal: 'center', vertical: 'middle' };
        cRank.font = { name: 'Calibri', size: 9.5, bold: !!s.rank && s.rank <= 3, color: { argb: s.rank && s.rank <= 3 ? 'FFB45309' : 'FF64748B' } };
        cRank.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cRank.border = thinBorder;

        // Col B: Adm No
        const cAdm = row.getCell(2);
        cAdm.value = s.admissionNo || '—';
        cAdm.alignment = { horizontal: 'center', vertical: 'middle' };
        cAdm.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
        cAdm.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cAdm.border = thinBorder;

        // Col C: Full Name
        const cName = row.getCell(3);
        cName.value = s.fullName.toUpperCase();
        cName.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cName.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
        cName.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cName.border = thinBorder;

        // Col D: Gender
        const cGen = row.getCell(4);
        cGen.value = s.gender === 'Female' ? 'F' : 'M';
        cGen.alignment = { horizontal: 'center', vertical: 'middle' };
        cGen.font = { name: 'Calibri', size: 9, bold: true, color: { argb: s.gender === 'Female' ? 'FFDB2777' : 'FF2563EB' } };
        cGen.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cGen.border = thinBorder;

        // Col E: Score
        const cScore = row.getCell(5);
        cScore.value = s.score !== null ? s.score : 'ABS';
        cScore.alignment = { horizontal: 'right', vertical: 'middle' };
        cScore.font = { name: 'Calibri', size: 10, bold: true, color: { argb: s.score !== null ? 'FF0F172A' : 'FFEF4444' } };
        cScore.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cScore.border = thinBorder;

        // Col F: Max Score
        const cMax = row.getCell(6);
        cMax.value = examInfo.maxScore;
        cMax.alignment = { horizontal: 'right', vertical: 'middle' };
        cMax.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF64748B' } };
        cMax.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cMax.border = thinBorder;

        // Col G: Percentage
        const cPct = row.getCell(7);
        if (pct !== null) {
            cPct.value = pct / 100;
            cPct.numFmt = '0.0%';
            cPct.font = {
                name: 'Calibri',
                size: 9.5,
                bold: true,
                color: { argb: pct >= 60 ? 'FF16A34A' : pct >= 40 ? 'FFD97706' : 'FFDC2626' }
            };
        } else {
            cPct.value = '—';
            cPct.font = { name: 'Calibri', size: 9, color: { argb: 'FF94A3B8' } };
        }
        cPct.alignment = { horizontal: 'right', vertical: 'middle' };
        cPct.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cPct.border = thinBorder;

        // Col H: Grade
        const cGrade = row.getCell(8);
        cGrade.value = grade;
        cGrade.alignment = { horizontal: 'center', vertical: 'middle' };
        const gradeColor = getGradeColors(grade);
        cGrade.font = { name: 'Calibri', size: 10, bold: true, color: { argb: gradeColor.font } };
        cGrade.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: gradeColor.fill } };
        cGrade.border = thinBorder;

        // Col I: Points
        const cPoints = row.getCell(9);
        cPoints.value = s.points !== undefined && s.points !== null ? s.points : '—';
        cPoints.alignment = { horizontal: 'center', vertical: 'middle' };
        cPoints.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF7C3AED' } };
        cPoints.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cPoints.border = thinBorder;

        // Col J: Band
        const cBand = row.getCell(10);
        cBand.value = band;
        cBand.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cBand.font = { name: 'Calibri', size: 9, color: { argb: 'FF475569' } };
        cBand.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cBand.border = thinBorder;

        // Col K: Remarks
        const cRem = row.getCell(11);
        cRem.value = remarks;
        cRem.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cRem.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF334155' } };
        cRem.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cRem.border = thinBorder;

        // Col L: Signature line
        const cSig = row.getCell(12);
        cSig.value = '';
        cSig.alignment = { horizontal: 'center', vertical: 'middle' };
        cSig.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cSig.border = thinBorder;

        currentRow++;
    });

    // Row Spacer
    ws1.getRow(currentRow).height = 10;
    currentRow++;

    // Summary Section
    const summaryStartRow = currentRow;
    ws1.mergeCells(`A${summaryStartRow}:L${summaryStartRow}`);
    const rSumTitle = ws1.getCell(`A${summaryStartRow}`);
    rSumTitle.value = 'OFFICIAL CLASS ACADEMIC PERFORMANCE SUMMARY & KPI BENCHMARKS';
    rSumTitle.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    rSumTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    rSumTitle.alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getRow(summaryStartRow).height = 22;
    currentRow++;

    const entered = students.filter(s => s.score !== null);
    const meanScore = analytics?.meanScore ?? (entered.length ? Number((entered.reduce((a, b) => a + (b.score || 0), 0) / entered.length).toFixed(1)) : 0);
    const meanPct = analytics?.meanPercentage ?? (entered.length ? Number(((meanScore / examInfo.maxScore) * 100).toFixed(1)) : 0);
    const passCount = entered.filter(s => ((s.score || 0) / examInfo.maxScore) * 100 >= 50).length;
    const passRate = analytics?.passRate ?? (entered.length ? Math.round((passCount / entered.length) * 100) : 0);
    const highest = analytics?.highestScore ?? (entered.length ? Math.max(...entered.map(s => s.score || 0)) : 0);
    const lowest = analytics?.lowestScore ?? (entered.length ? Math.min(...entered.map(s => s.score || 0)) : 0);

    const kpiMetrics = [
        { label: 'TOTAL ENROLLED', val: `${students.length} Candidates`, colStart: 'A', colEnd: 'C' },
        { label: 'MARKS CAPTURED', val: `${entered.length} / ${students.length}`, colStart: 'D', colEnd: 'F' },
        { label: 'CLASS MEAN SCORE', val: `${meanScore} / ${examInfo.maxScore} (${meanPct}%)`, colStart: 'G', colEnd: 'I' },
        { label: 'OVERALL PASS RATE', val: `${passRate}% (${passCount} Passed)`, colStart: 'J', colEnd: 'L' },
    ];

    const kpiMetrics2 = [
        { label: 'MEAN GRADE & GPA', val: `${analytics?.meanGrade || '—'} (${analytics?.meanPoints ? analytics.meanPoints.toFixed(2) : '—'} Pts)`, colStart: 'A', colEnd: 'C' },
        { label: 'HIGHEST SCORE', val: `${highest} / ${examInfo.maxScore}`, colStart: 'D', colEnd: 'F' },
        { label: 'LOWEST SCORE', val: `${lowest} / ${examInfo.maxScore}`, colStart: 'G', colEnd: 'I' },
        { label: 'ABSENTEES / PENDING', val: `${students.length - entered.length} Candidates`, colStart: 'J', colEnd: 'L' },
    ];

    [kpiMetrics, kpiMetrics2].forEach(kRow => {
        const row1 = currentRow;
        ws1.getRow(row1).height = 16;
        const row2 = currentRow + 1;
        ws1.getRow(row2).height = 20;

        kRow.forEach(k => {
            ws1.mergeCells(`${k.colStart}${row1}:${k.colEnd}${row1}`);
            const cL = ws1.getCell(`${k.colStart}${row1}`);
            cL.value = k.label;
            cL.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FF64748B' } };
            cL.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
            cL.alignment = { horizontal: 'center', vertical: 'middle' };
            cL.border = thinBorder;

            ws1.mergeCells(`${k.colStart}${row2}:${k.colEnd}${row2}`);
            const cV = ws1.getCell(`${k.colStart}${row2}`);
            cV.value = k.val;
            cV.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
            cV.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
            cV.alignment = { horizontal: 'center', vertical: 'middle' };
            cV.border = thinBorder;
        });

        currentRow += 2;
    });

    ws1.getRow(currentRow).height = 10;
    currentRow++;

    // KNEC 12-Grade Frequency Row
    const distRow = currentRow;
    ws1.getRow(distRow).height = 20;
    const distGrades = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E'];

    const cDistH = ws1.getCell(`A${distRow}`);
    cDistH.value = 'GRADE';
    cDistH.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cDistH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cDistH.alignment = { horizontal: 'center', vertical: 'middle' };
    cDistH.border = thinBorder;

    distGrades.forEach((g, gIdx) => {
        const colLetter = String.fromCharCode(66 + gIdx);
        if (gIdx < 11) {
            const cell = ws1.getCell(`${colLetter}${distRow}`);
            cell.value = g;
            cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = thinBorder;
        }
    });
    const cLastG = ws1.getCell(`L${distRow}`);
    cLastG.value = 'E';
    cLastG.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cLastG.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cLastG.alignment = { horizontal: 'center', vertical: 'middle' };
    cLastG.border = thinBorder;

    currentRow++;

    const countRow = currentRow;
    ws1.getRow(countRow).height = 20;
    const cCountH = ws1.getCell(`A${countRow}`);
    cCountH.value = 'COUNT';
    cCountH.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
    cCountH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    cCountH.alignment = { horizontal: 'center', vertical: 'middle' };
    cCountH.border = thinBorder;

    distGrades.forEach((g, gIdx) => {
        const colLetter = String.fromCharCode(66 + gIdx);
        const cnt = gradeDistribution ? (gradeDistribution[g] || 0) : students.filter(s => s.grade === g).length;
        if (gIdx < 11) {
            const cell = ws1.getCell(`${colLetter}${countRow}`);
            cell.value = cnt;
            cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: cnt > 0 ? 'FF0F172A' : 'FF94A3B8' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.border = thinBorder;
        }
    });
    const cLastCount = ws1.getCell(`L${countRow}`);
    const lastCnt = gradeDistribution ? (gradeDistribution['E'] || 0) : students.filter(s => s.grade === 'E').length;
    cLastCount.value = lastCnt;
    cLastCount.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: lastCnt > 0 ? 'FF0F172A' : 'FF94A3B8' } };
    cLastCount.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    cLastCount.alignment = { horizontal: 'center', vertical: 'middle' };
    cLastCount.border = thinBorder;

    currentRow++;
    ws1.getRow(currentRow).height = 12;
    currentRow++;

    // Official Verification Block
    const sigStart = currentRow;
    ws1.getRow(sigStart).height = 18;
    const sigCells = [
        { label: 'SUBJECT TEACHER VERIFICATION', startCol: 'A', endCol: 'C' },
        { label: 'HEAD OF DEPARTMENT (HOD)', startCol: 'D', endCol: 'F' },
        { label: 'DIRECTOR OF STUDIES (D.O.S)', startCol: 'G', endCol: 'I' },
        { label: 'PRINCIPAL / OFFICIAL STAMP', startCol: 'J', endCol: 'L' },
    ];

    sigCells.forEach(sc => {
        ws1.mergeCells(`${sc.startCol}${sigStart}:${sc.endCol}${sigStart}`);
        const c = ws1.getCell(`${sc.startCol}${sigStart}`);
        c.value = sc.label;
        c.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FF475569' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.border = thinBorder;
    });

    const sigLineRow = sigStart + 1;
    ws1.getRow(sigLineRow).height = 42;
    sigCells.forEach(sc => {
        ws1.mergeCells(`${sc.startCol}${sigLineRow}:${sc.endCol}${sigLineRow}`);
        const c = ws1.getCell(`${sc.startCol}${sigLineRow}`);
        c.value = 'Sign: ____________________\nDate: ____________________';
        c.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF94A3B8' } };
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        c.border = thinBorder;
    });
}

// ══════════════════════════════════════════════════════════════════════════════
// BUILD SHEET 2: SUPER PREMIUM BLANK RAW MARKS ENTRY SHEET (TEACHER ROSTER)
// ══════════════════════════════════════════════════════════════════════════════
function buildBlankRawMarksSheet(workbook: ExcelJS.Workbook, data: MarksExportData) {
    const { school, examInfo, students } = data;

    const ws = workbook.addWorksheet('Blank Raw Marks Entry Sheet', {
        views: [{ showGridLines: true }],
        pageSetup: {
            paperSize: 9, // A4
            orientation: 'landscape',
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
        },
    });

    // Column Definitions
    ws.columns = [
        { key: 'rank', width: 6 },        // A: #
        { key: 'adm', width: 14 },        // B: Adm No
        { key: 'name', width: 34 },       // C: Student Full Name
        { key: 'gender', width: 8 },      // D: Gender
        { key: 'rawScore', width: 18 },   // E: Raw Score (/ Max)
        { key: 'pct', width: 14 },        // F: Calc %
        { key: 'grade', width: 12 },      // G: Est Grade
        { key: 'paper1', width: 14 },     // H: Paper 1 / Sec A
        { key: 'paper2', width: 14 },     // I: Paper 2 / Sec B
        { key: 'status', width: 22 },     // J: Attendance [ ] Pres [ ] Abs
        { key: 'remarks', width: 28 },    // K: Teacher Observations
        { key: 'initials', width: 12 },   // L: Initials
    ];

    // Row 1: School Header Banner
    ws.mergeCells('A1:L1');
    const r1 = ws.getCell('A1');
    r1.value = (school.name || "ST. CATHERINE GIRL'S SCHOOL TEGAT").toUpperCase();
    r1.font = { name: 'Calibri', size: 17, bold: true, color: { argb: 'FFFFFFFF' } };
    r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    r1.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 36;

    // Row 2: Official Document Title
    ws.mergeCells('A2:L2');
    const r2 = ws.getCell('A2');
    r2.value = `OFFICIAL BLANK RAW MARKS SCORE SHEET & TEACHER ENTRY ROSTER — 8-4-4 SECONDARY`;
    r2.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    r2.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 22;

    // Row 3: MoE Details
    ws.mergeCells('A3:L3');
    const r3 = ws.getCell('A3');
    r3.value = `MOE REG: ${school.registrationNumber || '2566'}  |  KNEC CODE: ${school.knecCode || '1462125'}  |  COUNTY: ${(school.county || 'BOMET').toUpperCase()}  |  MOTTO: "${(school.motto || 'EXCELLENCE IN EDUCATION').toUpperCase()}"`;
    r3.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    r3.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(3).height = 20;

    // Row 4: Spacer
    ws.getRow(4).height = 6;

    // Rows 5 & 6: Executive Metadata Box
    const streamText = examInfo.streamName ? ` (${examInfo.streamName})` : '';
    const metaBoxValues = [
        ['CLASS / FORM:', `${examInfo.formName}${streamText} (8-4-4)`, 'EXAM SERIES:', examInfo.examType, 'ACADEMIC TERM:', examInfo.termName],
        ['SUBJECT / LEARNING AREA:', `${examInfo.subjectName}${examInfo.subjectCode ? ` (${examInfo.subjectCode})` : ''}`, 'MAX RAW SCORE:', `${examInfo.maxScore} Marks`, 'SUBJECT TEACHER:', examInfo.teacherName || 'Examiner In-Charge'],
    ];

    metaBoxValues.forEach((metaRow, rIdx) => {
        const rowNum = 5 + rIdx;
        ws.getRow(rowNum).height = 20;

        ws.mergeCells(`A${rowNum}:B${rowNum}`);
        const cA = ws.getCell(`A${rowNum}`);
        cA.value = metaRow[0];
        cA.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        cA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cA.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cA.border = thinBorder;

        ws.mergeCells(`C${rowNum}:D${rowNum}`);
        const cC = ws.getCell(`C${rowNum}`);
        cC.value = metaRow[1];
        cC.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cC.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cC.alignment = { horizontal: 'left', vertical: 'middle' };
        cC.border = thinBorder;

        ws.getCell(`E${rowNum}`).value = metaRow[2];
        ws.getCell(`E${rowNum}`).font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        ws.getCell(`E${rowNum}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        ws.getCell(`E${rowNum}`).alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        ws.getCell(`E${rowNum}`).border = thinBorder;

        ws.mergeCells(`F${rowNum}:G${rowNum}`);
        const cF = ws.getCell(`F${rowNum}`);
        cF.value = metaRow[3];
        cF.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cF.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cF.alignment = { horizontal: 'left', vertical: 'middle' };
        cF.border = thinBorder;

        ws.mergeCells(`H${rowNum}:I${rowNum}`);
        const cH = ws.getCell(`H${rowNum}`);
        cH.value = metaRow[4];
        cH.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
        cH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cH.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cH.border = thinBorder;

        ws.mergeCells(`J${rowNum}:L${rowNum}`);
        const cJ = ws.getCell(`J${rowNum}`);
        cJ.value = metaRow[5];
        cJ.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
        cJ.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cJ.alignment = { horizontal: 'left', vertical: 'middle' };
        cJ.border = thinBorder;
    });

    // Row 7: Teacher Marking Guidelines Bar
    ws.mergeCells('A7:L7');
    const r7 = ws.getCell('A7');
    r7.value = `📝 INSTRUCTIONS FOR TEACHER: 1. Record raw marks out of ${examInfo.maxScore} in Column E. 2. Write 'ABS' for candidates absent with valid cause. 3. Use columns H & I for multi-paper breakdown if needed. 4. Return physical sheet to Exams Office upon completion.`;
    r7.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF92400E' } };
    r7.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }; // Soft Amber
    r7.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    r7.border = thinBorder;
    ws.getRow(7).height = 20;

    // Row 8: Table Headers
    const headers = [
        '#', 'ADM NO', 'CANDIDATE FULL NAME', 'GEN',
        `RAW SCORE (/${examInfo.maxScore})`, 'CALC %', 'GRADE', 'PAPER 1 / SEC A',
        'PAPER 2 / SEC B', 'ATTENDANCE STATUS', 'TEACHER REMARKS / OBSERVATIONS', 'INITIALS'
    ];

    const hRow = ws.getRow(8);
    hRow.height = 26;
    headers.forEach((h, idx) => {
        const cell = hRow.getCell(idx + 1);
        cell.value = h;
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
        cell.alignment = {
            horizontal: idx === 2 ? 'left' : (idx === 4 || idx === 5) ? 'right' : 'center',
            vertical: 'middle',
            indent: idx === 2 ? 1 : 0,
        };
        cell.border = headerBorder;
    });

    // Rows 9+: Student Rows with Blank Entry Cells
    let currentRow = 9;
    students.forEach((s, idx) => {
        const row = ws.getRow(currentRow);
        row.height = 24; // Generous height for physical handwriting
        const isOdd = idx % 2 === 1;
        const baseBg = isOdd ? 'FFF8FAFC' : 'FFFFFFFF';

        // Col A: #
        const cIdx = row.getCell(1);
        cIdx.value = idx + 1;
        cIdx.alignment = { horizontal: 'center', vertical: 'middle' };
        cIdx.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF64748B' } };
        cIdx.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cIdx.border = thinBorder;

        // Col B: Admission Number
        const cAdm = row.getCell(2);
        cAdm.value = s.admissionNo || '—';
        cAdm.alignment = { horizontal: 'center', vertical: 'middle' };
        cAdm.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
        cAdm.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cAdm.border = thinBorder;

        // Col C: Candidate Full Name
        const cName = row.getCell(3);
        cName.value = s.fullName.toUpperCase();
        cName.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
        cName.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
        cName.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cName.border = thinBorder;

        // Col D: Gender
        const cGen = row.getCell(4);
        cGen.value = s.gender === 'Female' ? 'F' : 'M';
        cGen.alignment = { horizontal: 'center', vertical: 'middle' };
        cGen.font = { name: 'Calibri', size: 9, bold: true, color: { argb: s.gender === 'Female' ? 'FFDB2777' : 'FF2563EB' } };
        cGen.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cGen.border = thinBorder;

        // Col E: RAW SCORE (BLANK - Highlighted Entry Box with subtle yellow tint)
        const cScore = row.getCell(5);
        cScore.value = '';
        cScore.alignment = { horizontal: 'center', vertical: 'middle' };
        cScore.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
        cScore.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEFCE8' } }; // Light entry highlight
        cScore.border = entryCellBorder;

        // Col F: Calculated Percentage (Formula)
        const cPct = row.getCell(6);
        cPct.value = { formula: `IF(ISBLANK(E${currentRow}), "", (E${currentRow}/${examInfo.maxScore}))` };
        cPct.numFmt = '0.0%';
        cPct.alignment = { horizontal: 'right', vertical: 'middle' };
        cPct.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF2563EB' } };
        cPct.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cPct.border = thinBorder;

        // Col G: Estimated Grade (Blank)
        const cGrade = row.getCell(7);
        cGrade.value = '';
        cGrade.alignment = { horizontal: 'center', vertical: 'middle' };
        cGrade.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cGrade.border = thinBorder;

        // Col H: Paper 1 / Section A (Blank)
        const cP1 = row.getCell(8);
        cP1.value = '';
        cP1.alignment = { horizontal: 'center', vertical: 'middle' };
        cP1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cP1.border = thinBorder;

        // Col I: Paper 2 / Section B (Blank)
        const cP2 = row.getCell(9);
        cP2.value = '';
        cP2.alignment = { horizontal: 'center', vertical: 'middle' };
        cP2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cP2.border = thinBorder;

        // Col J: Attendance Status
        const cStat = row.getCell(10);
        cStat.value = '[  ] Present   [  ] Absent';
        cStat.alignment = { horizontal: 'center', vertical: 'middle' };
        cStat.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF64748B' } };
        cStat.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cStat.border = thinBorder;

        // Col K: Teacher Remarks (Blank)
        const cRem = row.getCell(11);
        cRem.value = '';
        cRem.alignment = { horizontal: 'left', vertical: 'middle' };
        cRem.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cRem.border = thinBorder;

        // Col L: Initials (Blank)
        const cInit = row.getCell(12);
        cInit.value = '';
        cInit.alignment = { horizontal: 'center', vertical: 'middle' };
        cInit.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseBg } };
        cInit.border = thinBorder;

        currentRow++;
    });

    // Row Spacer
    ws.getRow(currentRow).height = 12;
    currentRow++;

    // Bottom Teacher Summary & Sign-off Block
    const signHeaderRow = currentRow;
    ws.getRow(signHeaderRow).height = 18;
    const signBoxes = [
        { label: '1. EXAMINER / SUBJECT TEACHER', startCol: 'A', endCol: 'C' },
        { label: '2. HEAD OF DEPARTMENT (HOD)', startCol: 'D', endCol: 'F' },
        { label: '3. DIRECTOR OF STUDIES (D.O.S)', startCol: 'G', endCol: 'I' },
        { label: '4. PRINCIPAL / OFFICIAL EXAM STAMP', startCol: 'J', endCol: 'L' },
    ];

    signBoxes.forEach(sb => {
        ws.mergeCells(`${sb.startCol}${signHeaderRow}:${sb.endCol}${signHeaderRow}`);
        const c = ws.getCell(`${sb.startCol}${signHeaderRow}`);
        c.value = sb.label;
        c.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FF475569' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.border = thinBorder;
    });

    const signContentRow = signHeaderRow + 1;
    ws.getRow(signContentRow).height = 46;
    signBoxes.forEach((sb, idx) => {
        ws.mergeCells(`${sb.startCol}${signContentRow}:${sb.endCol}${signContentRow}`);
        const c = ws.getCell(`${sb.startCol}${signContentRow}`);
        c.value = idx === 0
            ? 'Teacher: _____________________\nSignature: __________________  Date: _____'
            : idx === 1
            ? 'HOD Name: ____________________\nSignature: __________________  Date: _____'
            : idx === 2
            ? 'D.O.S Name: ___________________\nSignature: __________________  Date: _____'
            : 'Official School Stamp & Seal:\n[                                                ]';
        c.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF94A3B8' } };
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        c.border = thinBorder;
    });
}

// ══════════════════════════════════════════════════════════════════════════════
// BUILD SHEET 3: IN-DEPTH ANALYTICS & GENDER BENCHMARKS
// ══════════════════════════════════════════════════════════════════════════════
function buildAnalyticsSheet(workbook: ExcelJS.Workbook, data: MarksExportData) {
    const { school, examInfo, students } = data;

    const ws2 = workbook.addWorksheet('Analytics & Demographics', {
        views: [{ showGridLines: true }],
        pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
    });

    ws2.columns = [
        { width: 20 }, { width: 16 }, { width: 16 }, { width: 16 },
        { width: 16 }, { width: 16 }, { width: 22 }, { width: 22 }
    ];

    // Banner
    ws2.mergeCells('A1:H1');
    const ws2Banner = ws2.getCell('A1');
    ws2Banner.value = `${(school.name || "ST. CATHERINE GIRL'S SCHOOL TEGAT").toUpperCase()} — EXAMS INTELLIGENCE REPORT`;
    ws2Banner.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    ws2Banner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    ws2Banner.alignment = { horizontal: 'center', vertical: 'middle' };
    ws2.getRow(1).height = 32;

    // Subtitle
    ws2.mergeCells('A2:H2');
    const ws2Sub = ws2.getCell('A2');
    ws2Sub.value = `${examInfo.formName} | ${examInfo.subjectName} | ${examInfo.examType} (${examInfo.termName}) — Gender & Competency Breakdown`;
    ws2Sub.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFE0E7FF' } };
    ws2Sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    ws2Sub.alignment = { horizontal: 'center', vertical: 'middle' };
    ws2.getRow(2).height = 20;

    // Gender Breakdown Header
    ws2.getRow(4).height = 22;
    ws2.mergeCells('A4:H4');
    const gHead = ws2.getCell('A4');
    gHead.value = '1. GENDER PERFORMANCE COMPARISON MATRIX';
    gHead.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    gHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    gHead.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

    const gCols = ['GENDER GROUP', 'ENROLLED', 'SAT FOR EXAM', 'MEAN SCORE', 'MEAN %', 'PASS COUNT', 'PASS RATE (%)', 'BENCHMARK'];
    ws2.getRow(5).height = 22;
    gCols.forEach((col, cIdx) => {
        const c = ws2.getRow(5).getCell(cIdx + 1);
        c.value = col;
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
        c.alignment = { horizontal: cIdx === 0 ? 'left' : 'center', vertical: 'middle', indent: cIdx === 0 ? 1 : 0 };
        c.border = thinBorder;
    });

    const maleStudents = students.filter(s => s.gender !== 'Female');
    const femaleStudents = students.filter(s => s.gender === 'Female');

    const getDemographicStats = (arr: MarksExportStudent[], label: string) => {
        const sat = arr.filter(s => s.score !== null);
        const avgScore = sat.length ? Number((sat.reduce((a, b) => a + (b.score || 0), 0) / sat.length).toFixed(1)) : 0;
        const avgPct = sat.length ? Number(((avgScore / examInfo.maxScore) * 100).toFixed(1)) : 0;
        const pass = sat.filter(s => ((s.score || 0) / examInfo.maxScore) * 100 >= 50).length;
        const pRate = sat.length ? Math.round((pass / sat.length) * 100) : 0;
        return [
            label,
            arr.length,
            sat.length,
            avgScore,
            `${avgPct}%`,
            pass,
            `${pRate}%`,
            pRate >= 70 ? 'High Competency' : pRate >= 50 ? 'Average' : 'Intervention Needed'
        ];
    };

    [
        getDemographicStats(femaleStudents, 'Female Candidates (♀)'),
        getDemographicStats(maleStudents, 'Male Candidates (♂)'),
        getDemographicStats(students, 'Combined Cohort (Total)'),
    ].forEach((rowVals, rIdx) => {
        const row = ws2.getRow(6 + rIdx);
        row.height = 20;
        rowVals.forEach((val, cIdx) => {
            const cell = row.getCell(cIdx + 1);
            cell.value = val;
            cell.font = { name: 'Calibri', size: 9.5, bold: rIdx === 2 || cIdx === 0, color: { argb: 'FF1E293B' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rIdx === 2 ? 'FFF1F5F9' : 'FFFFFFFF' } };
            cell.alignment = { horizontal: cIdx === 0 ? 'left' : 'center', vertical: 'middle', indent: cIdx === 0 ? 1 : 0 };
            cell.border = thinBorder;
        });
    });

    // Score Bands Header
    ws2.getRow(10).height = 22;
    ws2.mergeCells('A10:H10');
    const bHead = ws2.getCell('A10');
    bHead.value = '2. SCORE DISTRIBUTION BANDS & MASTERY TIERS';
    bHead.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    bHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    bHead.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

    const bandCols = ['SCORE RANGE', 'MASTERY LEVEL', 'STUDENT COUNT', 'PROPORTION (%)', 'STATUS / ACTION', '', '', ''];
    ws2.getRow(11).height = 22;
    bandCols.slice(0, 5).forEach((col, cIdx) => {
        const c = ws2.getRow(11).getCell(cIdx + 1);
        c.value = col;
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
        c.alignment = { horizontal: cIdx === 0 ? 'left' : 'center', vertical: 'middle', indent: cIdx === 0 ? 1 : 0 };
        c.border = thinBorder;
    });

    const entered = students.filter(s => s.score !== null);
    const ranges = [
        { label: '80% – 100%', level: 'Level 4: Exceeding Expectations', min: 80, max: 100, action: 'Talent Nurturing / Honors' },
        { label: '65% – 79%', level: 'Level 3: Meeting Expectations', min: 65, max: 79.9, action: 'Sustain Performance' },
        { label: '50% – 64%', level: 'Level 2: Approaching Expectations', min: 50, max: 64.9, action: 'Targeted Revision' },
        { label: 'Below 50%', level: 'Level 1: Below Expectations', min: 0, max: 49.9, action: 'Mandatory Remedial Classes' },
    ];

    ranges.forEach((rng, rIdx) => {
        const matching = entered.filter(s => {
            const pct = ((s.score || 0) / examInfo.maxScore) * 100;
            return pct >= rng.min && pct <= rng.max;
        });
        const proportion = entered.length ? ((matching.length / entered.length) * 100).toFixed(1) : '0';

        const row = ws2.getRow(12 + rIdx);
        row.height = 20;

        [rng.label, rng.level, matching.length, `${proportion}%`, rng.action].forEach((val, cIdx) => {
            const cell = row.getCell(cIdx + 1);
            cell.value = val;
            cell.font = { name: 'Calibri', size: 9.5, bold: cIdx === 2, color: { argb: 'FF1E293B' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rIdx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' } };
            cell.alignment = { horizontal: cIdx <= 1 ? 'left' : 'center', vertical: 'middle', indent: cIdx <= 1 ? 1 : 0 };
            cell.border = thinBorder;
        });
    });
}

// ══════════════════════════════════════════════════════════════════════════════
// EXPORT 1: FULL 3-SHEET WORKBOOK (REGISTER + BLANK SHEET + ANALYTICS)
// ══════════════════════════════════════════════════════════════════════════════
export async function generateUltraMarksExcel(data: MarksExportData): Promise<void> {
    const { examInfo } = data;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'APSIMS Kenya Ultra Exam Engine';
    workbook.lastModifiedBy = examInfo.teacherName || 'Examinations Department';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Sheet 1: Official Broadsheet Register
    buildOfficialRegisterSheet(workbook, data);

    // Sheet 2: Blank Raw Marks Entry Sheet (Printable/Fillable Field Template)
    buildBlankRawMarksSheet(workbook, data);

    // Sheet 3: Demographics & Grade Breakdown Analytics
    buildAnalyticsSheet(workbook, data);

    // Generate buffer & trigger browser download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanSub = examInfo.subjectName.replace(/[^a-zA-Z0-9]/g, '_');
    const cleanForm = examInfo.formName.replace(/[^a-zA-Z0-9]/g, '_');
    const cleanExam = examInfo.examType.replace(/[^a-zA-Z0-9]/g, '_');
    link.download = `APSIMS_Marks_3Sheet_${cleanForm}_${cleanSub}_${cleanExam}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
}

// ══════════════════════════════════════════════════════════════════════════════
// EXPORT 2: DEDICATED BLANK RAW MARKS ENTRY SHEET ONLY
// ══════════════════════════════════════════════════════════════════════════════
export async function generateBlankRawMarksExcel(data: MarksExportData): Promise<void> {
    const { examInfo } = data;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'APSIMS Kenya Ultra Exam Engine';
    workbook.lastModifiedBy = examInfo.teacherName || 'Examinations Department';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Single Sheet: Blank Raw Marks Entry Sheet
    buildBlankRawMarksSheet(workbook, data);

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanSub = examInfo.subjectName.replace(/[^a-zA-Z0-9]/g, '_');
    const cleanForm = examInfo.formName.replace(/[^a-zA-Z0-9]/g, '_');
    link.download = `APSIMS_Blank_Raw_Marks_Sheet_${cleanForm}_${cleanSub}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
}
