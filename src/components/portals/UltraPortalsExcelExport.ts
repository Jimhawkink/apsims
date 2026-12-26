import ExcelJS from 'exceljs';
import {
    PortalUser,
    PortalNotification,
    SchoolBrandInfo,
    PORTAL_ROLE_CONFIG,
    PortalUserType,
} from './portal-types';

const PAL = {
    navy: 'FF0F294A',
    blue: 'FF1D4ED8',
    emerald: 'FF047857',
    indigo: 'FF4338CA',
    white: 'FFFFFFFF',
    pearl: 'FFF5F9FF',
    border: 'FFE2E8F0',
    subBg: 'FFE8F1FF',
};

function applySchoolHeader(sheet: ExcelJS.Worksheet, school: SchoolBrandInfo, title: string, subtitle: string, span: number) {
    sheet.mergeCells(1, 1, 1, span);
    const c1 = sheet.getCell(1, 1);
    c1.value = (school.school_name || 'APSIMS SCHOOL PORTALS REGISTRY').toUpperCase();
    c1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: PAL.white } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.navy } };
    c1.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(2, 1, 2, span);
    const c2 = sheet.getCell(2, 1);
    const meta = [
        school.motto || school.school_motto ? `"${school.motto || school.school_motto}"` : null,
        school.registration_number ? `MoE Reg: ${school.registration_number}` : null,
        school.knec_code ? `KNEC: ${school.knec_code}` : null,
        school.county ? `County: ${school.county}` : null,
    ]
        .filter(Boolean)
        .join('  |  ');
    c2.value = meta || 'APSIMS Mobile & Web Portal Access Center';
    c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE2E8F0' } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.blue } };
    c2.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(2).height = 20;

    sheet.mergeCells(3, 1, 3, span);
    const c3 = sheet.getCell(3, 1);
    c3.value = `${title}  —  ${subtitle}  |  Generated: ${new Date().toLocaleString('en-KE')}`;
    c3.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: PAL.navy } };
    c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.subBg } };
    c3.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(3).height = 21;
}

function triggerDownload(buffer: ArrayBuffer, filename: string) {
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
 * Generates a 3-sheet executive Portal Access Workbook:
 *  1) Portal Users Registry
 *  2) Notification Dispatch Log
 *  3) Role Adoption Summary
 */
export async function generateUltraPortalsExcel(
    users: PortalUser[],
    notifications: PortalNotification[],
    school: SchoolBrandInfo,
    scopeLabel: string
) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'APSIMS Portal Command';
    wb.created = new Date();

    // ── Sheet 1: Portal Users ──
    const ws1 = wb.addWorksheet('Portal Users Register', {
        views: [{ state: 'frozen', ySplit: 5 }],
        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    const h1 = ['#', 'Username', 'Full Name', 'Portal Role', 'Linked Student / Teacher', 'Adm / TSC No', 'Phone', 'Email', 'Login Hits', 'Last Login', 'Status', 'Created Date'];
    applySchoolHeader(ws1, school, 'PORTAL USER ACCESS REGISTRY (APK & WEB)', `${users.length} Accounts (${scopeLabel})`, h1.length);

    const hr1 = ws1.getRow(5);
    h1.forEach((txt, i) => {
        const cell = hr1.getCell(i + 1);
        cell.value = txt;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.white } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.emerald } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    hr1.height = 24;

    users.forEach((u, idx) => {
        const r = ws1.getRow(6 + idx);
        const linkedName =
            u.user_type === 'principal' || u.user_type === 'bursar'
                ? 'School Administration'
                : u.user_type === 'teacher'
                  ? u.school_teachers
                      ? `${u.school_teachers.last_name}, ${u.school_teachers.first_name}`
                      : '—'
                  : u.school_students
                    ? `${u.school_students.last_name}, ${u.school_students.first_name}`
                    : '—';
        const linkedCode =
            u.user_type === 'teacher'
                ? u.school_teachers?.tsc_number || '—'
                : u.school_students?.admission_number || '—';

        const vals = [
            idx + 1,
            u.username,
            u.full_name || u.username,
            PORTAL_ROLE_CONFIG[u.user_type]?.label || u.user_type,
            linkedName,
            linkedCode,
            u.phone || '—',
            u.email || '—',
            Number(u.login_count || 0),
            u.last_login ? new Date(u.last_login).toLocaleString('en-KE') : 'Never',
            u.is_active ? 'Active' : 'Suspended',
            u.created_at ? new Date(u.created_at).toLocaleDateString('en-KE') : '—',
        ];
        vals.forEach((v, ci) => {
            const c = r.getCell(ci + 1);
            c.value = v;
            c.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PAL.white : PAL.pearl } };
            c.border = { bottom: { style: 'thin', color: { argb: PAL.border } }, right: { style: 'thin', color: { argb: PAL.border } } };
            if (ci === 10) {
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: u.is_active ? 'FFDCFCE7' : 'FFFEE2E2' } };
                c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: u.is_active ? 'FF166534' : 'FF991B1B' } };
                c.alignment = { horizontal: 'center', vertical: 'middle' };
            }
        });
        r.height = 20;
    });
    [5, 20, 24, 13, 24, 15, 16, 26, 12, 20, 12, 15].forEach((w, i) => (ws1.getColumn(i + 1).width = w));

    // ── Sheet 2: Notifications ──
    const ws2 = wb.addWorksheet('Notifications Log', { views: [{ state: 'frozen', ySplit: 5 }] });
    const h2 = ['#', 'Date', 'Title', 'Type', 'Message', 'Target User ID', 'Read Status'];
    applySchoolHeader(ws2, school, 'PORTAL NOTIFICATION DISPATCH LOG', `${notifications.length} Recent Notices`, h2.length);
    const hr2 = ws2.getRow(5);
    h2.forEach((t, i) => {
        const c = hr2.getCell(i + 1);
        c.value = t;
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.white } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.blue } };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    hr2.height = 24;

    notifications.forEach((n, idx) => {
        const r = ws2.getRow(6 + idx);
        [
            idx + 1,
            new Date(n.created_at).toLocaleString('en-KE'),
            n.title,
            n.type.toUpperCase(),
            n.message || '—',
            n.portal_user_id ? `User #${n.portal_user_id}` : 'All Users (Broadcast)',
            n.is_read ? 'Read' : 'Unread',
        ].forEach((v, ci) => {
            const c = r.getCell(ci + 1);
            c.value = v;
            c.border = { bottom: { style: 'thin', color: { argb: PAL.border } } };
        });
        r.height = 20;
    });
    [5, 22, 28, 13, 46, 20, 14].forEach((w, i) => (ws2.getColumn(i + 1).width = w));

    // ── Sheet 3: Role Adoption Summary ──
    const ws3 = wb.addWorksheet('Role Adoption Summary');
    applySchoolHeader(ws3, school, 'PORTAL ROLE ADOPTION & SECURITY AUDIT', scopeLabel, 5);
    const h3 = ['Role', 'Total Accounts', 'Active', 'Suspended / Off', 'Logged In At Least Once'];
    const hr3 = ws3.getRow(5);
    h3.forEach((t, i) => {
        const c = hr3.getCell(i + 1);
        c.value = t;
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.white } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.indigo } };
    });
    hr3.height = 24;

    (['parent', 'student', 'teacher', 'bursar', 'principal'] as PortalUserType[]).forEach((role, idx) => {
        const group = users.filter((u) => u.user_type === role);
        const r = ws3.getRow(6 + idx);
        [
            PORTAL_ROLE_CONFIG[role].label,
            group.length,
            group.filter((u) => u.is_active).length,
            group.filter((u) => !u.is_active).length,
            group.filter((u) => Boolean(u.last_login) || Number(u.login_count || 0) > 0).length,
        ].forEach((v, ci) => {
            const c = r.getCell(ci + 1);
            c.value = v;
            c.border = { bottom: { style: 'thin', color: { argb: PAL.border } } };
        });
        r.height = 20;
    });
    [18, 16, 14, 16, 24].forEach((w, i) => (ws3.getColumn(i + 1).width = w));

    const buf = await wb.xlsx.writeBuffer();
    const safeName = (school.school_name || 'APSIMS').replace(/[^a-z0-9]/gi, '_').slice(0, 22);
    triggerDownload(buf, `${safeName}_Portal_Users_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportPortalUsersCSV(users: PortalUser[], school: SchoolBrandInfo) {
    const headers = ['ID', 'Username', 'Full Name', 'Role', 'Linked Entity', 'Adm/TSC No', 'Phone', 'Email', 'Active', 'Login Hits', 'Last Login'];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = users.map((u) => {
        const linked =
            u.user_type === 'teacher'
                ? u.school_teachers
                    ? `${u.school_teachers.last_name}, ${u.school_teachers.first_name}`
                    : ''
                : u.school_students
                  ? `${u.school_students.last_name}, ${u.school_students.first_name}`
                  : u.user_type;
        const code = u.user_type === 'teacher' ? u.school_teachers?.tsc_number || '' : u.school_students?.admission_number || '';
        return [
            u.id,
            u.username,
            u.full_name || '',
            u.user_type,
            linked,
            code,
            u.phone || '',
            u.email || '',
            u.is_active ? 'Active' : 'Disabled',
            u.login_count || 0,
            u.last_login || 'Never',
        ]
            .map(esc)
            .join(',');
    });
    const blob = new Blob([[headers.map(esc).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const prefix = (school.school_name || 'APSIMS').replace(/[^a-z0-9]/gi, '_').slice(0, 20);
    a.download = `${prefix}_Portal_Accounts_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Print branded Portal Access & APK Instruction Slips (with campus image & crest)
 */
export function printPortalAccessCards(users: PortalUser[], school: SchoolBrandInfo) {
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) return;
    const origin = window.location.origin;
    const schoolName = (school.school_name || 'ALPHA PLUS SCHOOL MANAGEMENT').toUpperCase();
    const logoSrc = school.logo_url || `${origin}/school_logo.png`;
    const canopySrc = `${origin}/alphaschool-campus-canopy.png`;

    const cardsHtml = users
        .map((u) => {
            const roleCfg = PORTAL_ROLE_CONFIG[u.user_type] || PORTAL_ROLE_CONFIG.parent;
            const linked =
                u.user_type === 'teacher' && u.school_teachers
                    ? `${u.school_teachers.last_name}, ${u.school_teachers.first_name} (TSC ${u.school_teachers.tsc_number || '—'})`
                    : u.school_students
                      ? `${u.school_students.last_name}, ${u.school_students.first_name} (${u.school_students.admission_number})`
                      : roleCfg.label;
            return `<div class="slip">
                <div class="slip-top">
                    <img src="${canopySrc}" class="canopy" alt="Campus" />
                    <div class="brand-row">
                        <img src="${logoSrc}" class="crest" alt="Crest" />
                        <div>
                            <div class="school">${schoolName}</div>
                            <div class="sub">APSIMS Mobile APK &amp; Web Portal Access Pass</div>
                        </div>
                    </div>
                </div>
                <div class="slip-body">
                    <div class="row"><span>Account Holder</span><b>${u.full_name || u.username}</b></div>
                    <div class="row"><span>Portal Role</span><b>${roleCfg.label.toUpperCase()}</b></div>
                    <div class="row"><span>Linked Profile</span><b>${linked}</b></div>
                    <div class="cred-box">
                        <div><span>USERNAME:</span> <code>${u.username}</code></div>
                        <div><span>WEB PORTAL:</span> <code>${origin}/portal/login</code></div>
                    </div>
                    <div class="note">Use your issued password in the <b>APSIMS Android APK</b> or Web Portal. Contact the school admin if you need a password reset.</div>
                </div>
            </div>`;
        })
        .join('');

    win.document.write(`<!DOCTYPE html><html><head><title>Portal Access Passes — ${schoolName}</title>
        <style>
            * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
            body { margin: 16px; background: #f8fafc; color: #0f172a; }
            .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
            .slip { background: #fff; border: 1.5px solid #cbd5e1; border-radius: 16px; overflow: hidden; break-inside: avoid; }
            .slip-top { position: relative; padding: 12px 14px; background: linear-gradient(110deg, #071e4e 0%, #1d4ed8 65%, #047857 100%); color: #fff; overflow: hidden; }
            .canopy { position: absolute; right: -10px; bottom: -4px; height: 58px; opacity: 0.28; pointer-events: none; }
            .brand-row { position: relative; z-index: 2; display: flex; align-items: center; gap: 10px; }
            .crest { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1.5px solid rgba(255,255,255,0.65); background: #fff; }
            .school { font-size: 11px; font-weight: 900; letter-spacing: 0.4px; }
            .sub { font-size: 9.5px; color: #bfdbfe; font-weight: 600; }
            .slip-body { padding: 12px 14px; font-size: 11px; }
            .row { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
            .row span { color: #64748b; }
            .cred-box { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: #eff6ff; border: 1px solid #bfdbfe; font-size: 11px; }
            .cred-box code { font-weight: 800; color: #1e3a8a; }
            .note { margin-top: 7px; font-size: 9.5px; color: #64748b; }
            @media print { body { margin: 8mm; background: #fff; } }
        </style>
    </head><body>
        <div class="grid">${cardsHtml}</div>
        <script>window.onload=function(){window.print()}</script>
    </body></html>`);
    win.document.close();
}
