import ExcelJS from 'exceljs';
import {
    StaffMember,
    SchoolProfile,
    TYPE_CONFIG,
    calcKenyaPayrollEstimate,
    evaluateCompliance,
    getStaffHireDate,
    calcTenureLabel,
    fmtKES,
} from './staff-types';

const PALETTE = {
    navy: 'FF0F294A',
    royalBlue: 'FF1D4ED8',
    emerald: 'FF047857',
    teal: 'FF0D9488',
    indigo: 'FF3730A3',
    amber: 'FFB45309',
    rose: 'FFBE123C',
    slate: 'FF475569',
    headerText: 'FFFFFFFF',
    pearlRow: 'FFF8FBFF',
    white: 'FFFFFFFF',
    border: 'FFE2E8F0',
    subHeaderBg: 'FFE8F1FF',
};

function styleSchoolBanner(
    sheet: ExcelJS.Worksheet,
    school: SchoolProfile,
    title: string,
    subtitle: string,
    colSpan: number
) {
    sheet.mergeCells(1, 1, 1, colSpan);
    const r1 = sheet.getCell(1, 1);
    r1.value = (school.school_name || 'ALPHA PLUS SCHOOL INFORMATION MANAGEMENT SYSTEM').toUpperCase();
    r1.font = { name: 'Calibri', size: 16, bold: true, color: { argb: PALETTE.headerText } };
    r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.navy } };
    r1.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 30;

    sheet.mergeCells(2, 1, 2, colSpan);
    const r2 = sheet.getCell(2, 1);
    const meta = [
        school.motto ? `"${school.motto}"` : null,
        school.registration_number ? `MoE Reg: ${school.registration_number}` : null,
        school.knec_code ? `KNEC: ${school.knec_code}` : null,
        school.county ? `County: ${school.county}` : null,
        school.phone1 || school.phone ? `Tel: ${school.phone1 || school.phone}` : null,
    ]
        .filter(Boolean)
        .join('  |  ');
    r2.value = meta || 'Official Institutional HR & Payroll Registry';
    r2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE2E8F0' } };
    r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.emerald } };
    r2.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(2).height = 20;

    sheet.mergeCells(3, 1, 3, colSpan);
    const r3 = sheet.getCell(3, 1);
    r3.value = `${title}  —  ${subtitle}  |  Generated: ${new Date().toLocaleString('en-KE')}`;
    r3.font = { name: 'Calibri', size: 11, bold: true, color: { argb: PALETTE.navy } };
    r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.subHeaderBg } };
    r3.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(3).height = 22;
}

function downloadWorkbookBuffer(buffer: ArrayBuffer, filename: string) {
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Generates a 3-sheet executive Excel workbook with ExcelJS:
 *  1) Master Staff Directory Register
 *  2) KRA Statutory & Payroll Readiness
 *  3) Department & Compliance Summary
 */
export async function generateUltraStaffExcel(
    staffList: StaffMember[],
    school: SchoolProfile,
    filterSummary: string
) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'APSIMS Ultra HR Suite';
    wb.created = new Date();

    // ───────────────────────────────────────────────────────────────────────────
    // SHEET 1: MASTER STAFF REGISTER
    // ───────────────────────────────────────────────────────────────────────────
    const ws1 = wb.addWorksheet('Master Staff Register', {
        views: [{ state: 'frozen', ySplit: 5 }],
        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    const headers1 = [
        '#',
        'Staff No',
        'TSC Number',
        'Full Name',
        'Category',
        'Gender',
        'National ID',
        'Qualification',
        'Department',
        'Designation / Role',
        'Phone',
        'Email',
        'Hire Date',
        'Basic Salary (KES)',
        'Est. Net Pay (KES)',
        'Bank & Account',
        'KRA PIN',
        'SHIF / NHIF',
        'NSSF',
        'Compliance %',
        'Status',
    ];

    styleSchoolBanner(
        ws1,
        school,
        'MASTER STAFF DIRECTORY & HR REGISTER',
        `${staffList.length} Records (${filterSummary})`,
        headers1.length
    );

    ws1.getRow(4).height = 8;
    const hRow1 = ws1.getRow(5);
    headers1.forEach((h, i) => {
        const cell = hRow1.getCell(i + 1);
        cell.value = h;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.headerText } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.royalBlue } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
            top: { style: 'thin', color: { argb: PALETTE.navy } },
            bottom: { style: 'medium', color: { argb: PALETTE.navy } },
            left: { style: 'thin', color: { argb: PALETTE.border } },
            right: { style: 'thin', color: { argb: PALETTE.border } },
        };
    });
    hRow1.height = 24;

    let totalBasic = 0;
    let totalNet = 0;

    staffList.forEach((s, idx) => {
        const rowNum = 6 + idx;
        const row = ws1.getRow(rowNum);
        const est = calcKenyaPayrollEstimate(s.basic_salary);
        const comp = evaluateCompliance(s);
        const hireDate = getStaffHireDate(s);
        totalBasic += Number(s.basic_salary || 0);
        totalNet += est.netPay;

        const values = [
            idx + 1,
            s.staff_no || '—',
            s.tsc_number || '—',
            `${s.first_name}${s.middle_name ? ' ' + s.middle_name : ''} ${s.last_name}`,
            TYPE_CONFIG[s._type].label,
            s.gender || '—',
            s.id_number || '—',
            s.qualification || '—',
            s.department || '—',
            s.designation || s.role || '—',
            s.phone || '—',
            s.email || '—',
            hireDate || '—',
            Number(s.basic_salary || 0),
            est.netPay,
            s.bank_name ? `${s.bank_name} (${s.bank_account || 'No Acc'})` : '—',
            s.kra_pin || 'Missing',
            s.nhif_no || 'Missing',
            s.nssf_no || 'Missing',
            comp.score / 100,
            s.status,
        ];

        const bgArgb = idx % 2 === 0 ? PALETTE.white : PALETTE.pearlRow;
        values.forEach((val, ci) => {
            const c = row.getCell(ci + 1);
            c.value = val;
            c.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
            c.alignment = {
                vertical: 'middle',
                horizontal: ci === 0 || ci === 5 || ci === 19 || ci === 20 ? 'center' : ci === 13 || ci === 14 ? 'right' : 'left',
            };
            c.border = {
                top: { style: 'thin', color: { argb: PALETTE.border } },
                bottom: { style: 'thin', color: { argb: PALETTE.border } },
                left: { style: 'thin', color: { argb: PALETTE.border } },
                right: { style: 'thin', color: { argb: PALETTE.border } },
            };
            if (ci === 13 || ci === 14) {
                c.numFmt = '#,##0';
                c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.navy } };
            }
            if (ci === 19) {
                c.numFmt = '0%';
                c.font = {
                    name: 'Calibri',
                    size: 10,
                    bold: true,
                    color: { argb: comp.score >= 85 ? PALETTE.emerald : comp.score >= 60 ? PALETTE.amber : PALETTE.rose },
                };
            }
            if (ci === 20) {
                const stColor = s.status === 'Active' ? 'FFDCFCE7' : s.status === 'On Leave' ? 'FFFEF3C7' : 'FFFEE2E2';
                const stFont = s.status === 'Active' ? 'FF166534' : s.status === 'On Leave' ? 'FF92400E' : 'FF991B1B';
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: stColor } };
                c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: stFont } };
            }
        });
        row.height = 20;
    });

    // Totals row
    const totRowNum = 6 + staffList.length;
    const totRow = ws1.getRow(totRowNum);
    ws1.mergeCells(totRowNum, 1, totRowNum, 13);
    totRow.getCell(1).value = `TOTALS (${staffList.length} STAFF MEMBERS)`;
    totRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: PALETTE.headerText } };
    totRow.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' };
    totRow.getCell(14).value = totalBasic;
    totRow.getCell(14).numFmt = '"KES "#,##0';
    totRow.getCell(15).value = totalNet;
    totRow.getCell(15).numFmt = '"KES "#,##0';
    for (let i = 1; i <= headers1.length; i++) {
        const c = totRow.getCell(i);
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.navy } };
        if (i === 14 || i === 15) {
            c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF6EE7B7' } };
            c.alignment = { horizontal: 'right', vertical: 'middle' };
        }
    }
    totRow.height = 24;

    const widths1 = [5, 12, 13, 24, 16, 9, 13, 14, 18, 18, 15, 24, 13, 16, 16, 24, 14, 13, 13, 13, 12];
    widths1.forEach((w, idx) => (ws1.getColumn(idx + 1).width = w));

    // ───────────────────────────────────────────────────────────────────────────
    // SHEET 2: STATUTORY & KRA PAYROLL READINESS
    // ───────────────────────────────────────────────────────────────────────────
    const ws2 = wb.addWorksheet('KRA Statutory & Payroll', {
        views: [{ state: 'frozen', ySplit: 5 }],
        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    const headers2 = [
        '#',
        'Staff Name',
        'Category',
        'Basic Salary',
        'NSSF (Tier I+II)',
        'SHIF (2.75%)',
        'Housing Levy (1.5%)',
        'PAYE (After Relief)',
        'Total Statutory',
        'Est. Net Pay',
        'KRA PIN',
        'Bank Account',
        'Missing Compliance Fields',
    ];
    styleSchoolBanner(
        ws2,
        school,
        'KENYA KRA STATUTORY & PAYROLL ESTIMATION SCHEDULE',
        'PAYE (Personal Relief KSh 2,400) + NSSF Tier I/II + SHIF 2.75% + Housing Levy 1.5%',
        headers2.length
    );

    const hRow2 = ws2.getRow(5);
    headers2.forEach((h, i) => {
        const c = hRow2.getCell(i + 1);
        c.value = h;
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.headerText } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.emerald } };
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    });
    hRow2.height = 24;

    staffList.forEach((s, idx) => {
        const r = ws2.getRow(6 + idx);
        const est = calcKenyaPayrollEstimate(s.basic_salary);
        const comp = evaluateCompliance(s);
        const vals = [
            idx + 1,
            `${s.first_name} ${s.last_name}`,
            TYPE_CONFIG[s._type].label,
            est.grossPay,
            est.nssf,
            est.shif,
            est.housingLevy,
            est.paye,
            est.totalDeductions,
            est.netPay,
            s.kra_pin || 'MISSING',
            s.bank_name ? `${s.bank_name} · ${s.bank_account || '—'}` : 'MISSING',
            comp.missing.length ? comp.missing.join(', ') : '100% Compliant',
        ];
        vals.forEach((v, ci) => {
            const c = r.getCell(ci + 1);
            c.value = v;
            c.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.pearlRow } };
            c.border = { bottom: { style: 'thin', color: { argb: PALETTE.border } }, right: { style: 'thin', color: { argb: PALETTE.border } } };
            if (ci >= 3 && ci <= 9) {
                c.numFmt = '#,##0';
                c.alignment = { horizontal: 'right', vertical: 'middle' };
            }
            if (ci === 12 && comp.missing.length > 0) {
                c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: PALETTE.rose } };
            }
        });
        r.height = 19;
    });
    [5, 24, 16, 15, 14, 14, 15, 16, 15, 16, 14, 24, 34].forEach((w, i) => (ws2.getColumn(i + 1).width = w));

    // ───────────────────────────────────────────────────────────────────────────
    // SHEET 3: DEPARTMENT & ANALYTICS SUMMARY
    // ───────────────────────────────────────────────────────────────────────────
    const ws3 = wb.addWorksheet('Department Analytics');
    styleSchoolBanner(ws3, school, 'DEPARTMENT HEADCOUNT & WAGE BILL BREAKDOWN', filterSummary, 7);

    const deptHeaders = ['Department', 'Headcount', 'TSC Teachers', 'Support Teachers', 'Subordinate', 'Total Monthly Basic (KES)', 'Share %'];
    const dhRow = ws3.getRow(5);
    deptHeaders.forEach((h, i) => {
        const c = dhRow.getCell(i + 1);
        c.value = h;
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.headerText } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.indigo } };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    dhRow.height = 24;

    const deptMap = new Map<string, { total: number; t: number; s: number; sub: number; wage: number }>();
    staffList.forEach((st) => {
        const dName = (st.department || 'Unassigned').trim() || 'Unassigned';
        const cur = deptMap.get(dName) || { total: 0, t: 0, s: 0, sub: 0, wage: 0 };
        cur.total++;
        if (st._type === 'teacher') cur.t++;
        else if (st._type === 'support') cur.s++;
        else cur.sub++;
        cur.wage += Number(st.basic_salary || 0);
        deptMap.set(dName, cur);
    });

    const sortedDepts = Array.from(deptMap.entries()).sort((a, b) => b[1].wage - a[1].wage);
    sortedDepts.forEach(([dept, stats], idx) => {
        const r = ws3.getRow(6 + idx);
        const share = totalBasic > 0 ? stats.wage / totalBasic : 0;
        [dept, stats.total, stats.t, stats.s, stats.sub, stats.wage, share].forEach((val, ci) => {
            const c = r.getCell(ci + 1);
            c.value = val;
            c.border = { bottom: { style: 'thin', color: { argb: PALETTE.border } } };
            if (ci === 5) c.numFmt = '"KES "#,##0';
            if (ci === 6) c.numFmt = '0.0%';
        });
        r.height = 20;
    });
    [28, 12, 14, 16, 14, 24, 12].forEach((w, i) => (ws3.getColumn(i + 1).width = w));

    const buf = await wb.xlsx.writeBuffer();
    const safeSchool = (school.school_name || 'APSIMS').replace(/[^a-z0-9]/gi, '_').slice(0, 24);
    downloadWorkbookBuffer(buf, `${safeSchool}_Master_Staff_Register_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportStaffCSV(staffList: StaffMember[], school: SchoolProfile) {
    const headers = [
        'Staff No',
        'TSC No',
        'First Name',
        'Middle Name',
        'Last Name',
        'Category',
        'Gender',
        'National ID',
        'Qualification',
        'Department',
        'Designation / Role',
        'Phone',
        'Email',
        'Hire Date',
        'Basic Salary',
        'Bank Name',
        'Bank Account',
        'KRA PIN',
        'NHIF/SHIF No',
        'NSSF No',
        'Status',
    ];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = staffList.map((s) =>
        [
            s.staff_no || '',
            s.tsc_number || '',
            s.first_name,
            s.middle_name || '',
            s.last_name,
            TYPE_CONFIG[s._type].label,
            s.gender,
            s.id_number || '',
            s.qualification || '',
            s.department || '',
            s.designation || s.role || '',
            s.phone || '',
            s.email || '',
            getStaffHireDate(s),
            s.basic_salary || 0,
            s.bank_name || '',
            s.bank_account || '',
            s.kra_pin || '',
            s.nhif_no || '',
            s.nssf_no || '',
            s.status,
        ]
            .map(esc)
            .join(',')
    );
    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const prefix = (school.school_name || 'APSIMS').replace(/[^a-z0-9]/gi, '_').slice(0, 20);
    a.download = `${prefix}_Staff_Directory_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function downloadBlankStaffTemplateCSV() {
    const header =
        'staff_type,staff_no,tsc_number,first_name,last_name,gender,phone,email,id_number,qualification,department,designation,basic_salary,date_of_employment,bank_name,bank_account,kra_pin,nhif_no,nssf_no,status';
    const sample1 =
        'teacher,STF-101,TSC/482910,Grace,Chebet,Female,0712345678,grace@school.ac.ke,28491022,B.Ed Mathematics,Mathematics,HOD Mathematics,54000,2022-01-15,KCB,1192837465,A012938475B,654321,987654,Active';
    const sample2 =
        'support,STF-102,,Brian,Kiprotich,Male,0723456789,brian@school.ac.ke,31920441,Diploma ICT,ICT & Computer Studies,Lab Technician,28000,2024-05-01,Equity Bank,0182938475,A009182736C,445566,778899,Active';
    const sample3 =
        'subordinate,STF-103,,Mary,Wanjiku,Female,0734567890,,25910283,KCSE,Boarding & Catering,Head Cook,18500,2021-09-01,Co-op Bank,0119283746,,,Active';
    const blob = new Blob([[header, sample1, sample2, sample3].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `APSIMS_Staff_Import_Template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function printStaffDirectoryHTML(staffList: StaffMember[], school: SchoolProfile, filterSummary: string) {
    const win = window.open('', '_blank', 'width=1100,height=800');
    if (!win) return;
    const totalSalary = staffList.reduce((acc, s) => acc + Number(s.basic_salary || 0), 0);

    const rows = staffList
        .map((s, idx) => {
            const est = calcKenyaPayrollEstimate(s.basic_salary);
            const comp = evaluateCompliance(s);
            return `<tr>
                <td style="text-align:center">${idx + 1}</td>
                <td><b>${s.first_name} ${s.last_name}</b><br><span style="color:#64748b;font-size:10px">${s.tsc_number ? 'TSC ' + s.tsc_number : s.staff_no || '—'}</span></td>
                <td>${TYPE_CONFIG[s._type].label}</td>
                <td>${s.department || '—'}<br><span style="color:#64748b;font-size:10px">${s.designation || s.role || ''}</span></td>
                <td>${s.phone || '—'}<br><span style="color:#64748b;font-size:10px">${s.email || ''}</span></td>
                <td style="text-align:right;font-weight:700">${fmtKES(s.basic_salary)}</td>
                <td style="text-align:right;color:#047857;font-weight:700">${fmtKES(est.netPay)}</td>
                <td>${s.kra_pin || '—'}<br><span style="color:#64748b;font-size:10px">${s.bank_name || ''}</span></td>
                <td style="text-align:center;font-weight:700">${comp.score}%</td>
                <td style="text-align:center;font-weight:700">${s.status}</td>
            </tr>`;
        })
        .join('');

    win.document.write(`<!DOCTYPE html><html><head><title>Staff Directory — ${school.school_name || 'APSIMS'}</title>
        <style>
            * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
            body { margin: 20px; color: #0f172a; }
            @media print { @page { size: landscape; margin: 10mm; } }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px; }
            th { background: #0f294a; color: #fff; padding: 8px 6px; text-align: left; font-size: 10px; text-transform: uppercase; }
            td { padding: 6px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
            tr:nth-child(even) { background: #f8fbff; }
        </style>
    </head><body>
        <div style="border-bottom:3px solid #047857;padding-bottom:10px;text-align:center">
            <h1 style="margin:0;font-size:18px;color:#0f294a;font-weight:900">${(school.school_name || 'ALPHA PLUS SCHOOL MANAGEMENT').toUpperCase()}</h1>
            <div style="font-size:11px;color:#475569;margin-top:2px">${school.motto ? `"${school.motto}" | ` : ''}MoE Reg: ${school.registration_number || '—'} | KNEC: ${school.knec_code || '—'} | ${school.county || 'Kenya'}</div>
            <div style="font-size:13px;font-weight:800;color:#1d4ed8;margin-top:6px">OFFICIAL HUMAN RESOURCE &amp; STAFF DIRECTORY REGISTER</div>
            <div style="font-size:11px;color:#334155;margin-top:3px">Records: <b>${staffList.length}</b> &nbsp;|&nbsp; Scope: <b>${filterSummary}</b> &nbsp;|&nbsp; Monthly Basic Wage Bill: <b>${fmtKES(totalSalary)}</b> &nbsp;|&nbsp; Printed: ${new Date().toLocaleDateString('en-KE')}</div>
        </div>
        <table>
            <thead><tr>
                <th>#</th><th>Staff Member</th><th>Category</th><th>Dept &amp; Role</th><th>Contact</th><th style="text-align:right">Basic Pay</th><th style="text-align:right">Est. Net</th><th>KRA / Bank</th><th style="text-align:center">Comp.</th><th style="text-align:center">Status</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>
        <div style="margin-top:22px;display:flex;justify-content:space-between;font-size:11px;color:#475569">
            <div>Prepared By (HR / Bursar): ___________________________ Date: __________</div>
            <div>Principal Authorization &amp; Stamp: ___________________________ Date: __________</div>
        </div>
        <script>window.onload=function(){window.print()}</script>
    </body></html>`);
    win.document.close();
}

export function printIndividualStaffDossier(s: StaffMember, school: SchoolProfile, subjects: string[] = [], classes: string[] = []) {
    const win = window.open('', '_blank', 'width=840,height=920');
    if (!win) return;
    const est = calcKenyaPayrollEstimate(s.basic_salary);
    const comp = evaluateCompliance(s);
    const hireDate = getStaffHireDate(s);

    win.document.write(`<!DOCTYPE html><html><head><title>Staff Dossier — ${s.first_name} ${s.last_name}</title>
        <style>
            * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
            body { margin: 28px; color: #0f172a; }
            .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; font-size: 12px; }
            .lbl { color: #64748b; font-size: 10px; font-weight: 700; text-transform: uppercase; }
            .val { font-weight: 700; color: #0f172a; margin-top: 2px; }
            h3 { margin: 0 0 10px; font-size: 12px; text-transform: uppercase; color: #1d4ed8; letter-spacing: 0.6px; }
        </style>
    </head><body>
        <div style="background:linear-gradient(90deg,#047857,#0f294a,#1d4ed8);color:#fff;padding:18px 22px;border-radius:14px;margin-bottom:16px">
            <div style="font-size:11px;opacity:.85;font-weight:700">${(school.school_name || 'APSIMS SCHOOL').toUpperCase()} — OFFICIAL HR STAFF DOSSIER</div>
            <div style="font-size:22px;font-weight:900;margin-top:4px">${s.first_name} ${s.middle_name || ''} ${s.last_name}</div>
            <div style="font-size:12px;opacity:.92;margin-top:2px">${TYPE_CONFIG[s._type].label} · ${s.department || 'General'} · ${s.designation || s.role || 'Staff'} · Status: <b>${s.status}</b></div>
        </div>
        <div class="card">
            <h3>1. Identity &amp; Employment Profile</h3>
            <div class="grid">
                <div><div class="lbl">Staff / TSC Number</div><div class="val">${s.tsc_number || s.staff_no || '—'}</div></div>
                <div><div class="lbl">National ID / Gender</div><div class="val">${s.id_number || '—'} · ${s.gender}</div></div>
                <div><div class="lbl">Qualification</div><div class="val">${s.qualification || '—'}</div></div>
                <div><div class="lbl">Employment Date &amp; Tenure</div><div class="val">${hireDate || '—'} (${calcTenureLabel(hireDate)})</div></div>
                <div><div class="lbl">Phone &amp; Email</div><div class="val">${s.phone || '—'} | ${s.email || '—'}</div></div>
                <div><div class="lbl">Emergency Contact</div><div class="val">${s.emergency_contact_name || '—'} (${s.emergency_contact_phone || '—'})</div></div>
            </div>
        </div>
        <div class="card">
            <h3>2. KRA Statutory &amp; Compensation Estimate</h3>
            <div class="grid">
                <div><div class="lbl">Monthly Basic Salary</div><div class="val">${fmtKES(est.grossPay)}</div></div>
                <div><div class="lbl">Estimated Net Take-Home</div><div class="val" style="color:#047857">${fmtKES(est.netPay)}</div></div>
                <div><div class="lbl">PAYE / SHIF / NSSF / Housing</div><div class="val">${fmtKES(est.paye)} / ${fmtKES(est.shif)} / ${fmtKES(est.nssf)} / ${fmtKES(est.housingLevy)}</div></div>
                <div><div class="lbl">Bank &amp; Account</div><div class="val">${s.bank_name || '—'} · ${s.bank_account || '—'}</div></div>
                <div><div class="lbl">KRA PIN / SHIF / NSSF</div><div class="val">${s.kra_pin || '—'} · ${s.nhif_no || '—'} · ${s.nssf_no || '—'}</div></div>
                <div><div class="lbl">Compliance Score</div><div class="val">${comp.score}% ${comp.missing.length ? `(Missing: ${comp.missing.join(', ')})` : '(Complete)'}</div></div>
            </div>
        </div>
        ${(subjects.length || classes.length) ? `<div class="card"><h3>3. Teaching &amp; Responsibility Load</h3><div class="grid"><div><div class="lbl">Assigned Subjects</div><div class="val">${subjects.join(', ') || '—'}</div></div><div><div class="lbl">Assigned Classes</div><div class="val">${classes.join(', ') || '—'}</div></div></div></div>` : ''}
        <div style="margin-top:24px;display:flex;justify-content:space-between;font-size:11px;color:#475569">
            <div>Staff Signature: ________________________ Date: _______</div>
            <div>Principal / HR Stamp: ________________________ Date: _______</div>
        </div>
        <script>window.onload=function(){window.print()}</script>
    </body></html>`);
    win.document.close();
}
