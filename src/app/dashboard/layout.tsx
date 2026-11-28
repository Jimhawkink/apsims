'use client';

import { useState, useEffect, useRef } from 'react';
import { usePageIcon } from '@/lib/usePageIcon';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
    FiHome, FiUsers, FiDollarSign, FiFileText, FiUserCheck, FiUserPlus, FiCreditCard,
    FiTrendingDown, FiTrendingUp, FiBox, FiLogOut, FiMenu, FiX,
    FiChevronLeft, FiChevronRight, FiChevronDown, FiBell, FiSearch, 
    FiSettings, FiKey, FiCalendar, FiExternalLink, FiBookOpen, FiCopy, 
    FiShield, FiGrid, FiBriefcase, FiMessageSquare, FiPieChart, FiClock, FiAlertCircle, FiZap,
    FiHeart, FiGlobe, FiSend, FiSmartphone, FiLayers, FiBarChart2, FiHardDrive, FiCheckSquare, FiAlertTriangle,
    FiWifi, FiWifiOff, FiTruck, FiAward, FiFolder, FiCpu, FiTarget, FiActivity, FiBook, FiDownload,
    FiCheckCircle, FiUser, FiMail, FiSliders, FiStar, FiPlus
} from 'react-icons/fi';
import OfflineBanner from '@/components/pwa/OfflineBanner';
import CommandPalette from '@/components/CommandPalette';
import { ThemeProvider } from '@/contexts/ThemeContext';
import LayoutThemeExtras, { ThemeSwitcher } from '@/components/LayoutThemeExtras';
import PremierDashboard from '@/components/PremierDashboard';
import NotificationsDropdown from '@/components/NotificationsDropdown';
import QuickActionsButton from '@/components/QuickActionsButton';
import { useOffline } from '@/hooks/useOffline';
import RealtimeProvider from '@/components/RealtimeProvider';
import { SchoolModeProvider, useSchoolMode } from '@/contexts/SchoolModeContext';
import SingleRecordFocusGate from '@/components/exams/principal-report/SingleRecordFocusGate';
import { supabase, setSchoolSectionOverride } from '@/lib/supabase';
import { useSyncEngine } from '@/components/SyncEngine';
import { 
    Search as LucideSearch, 
    Wifi as LucideWifi, 
    WifiOff as LucideWifiOff, 
    Bell as LucideBell, 
    Settings as LucideSettings, 
    ChevronDown as LucideChevronDown, 
    Plus as LucidePlus, 
    User as LucideUser, 
    Menu as LucideMenu,
    LogOut as LucideLogOut,
    Key as LucideKey,
    Shield as LucideShield,
    CreditCard as LucideCreditCard,
    UserPlus as LucideUserPlus,
    FileText as LucideFileText,
    DollarSign as LucideDollarSign,
    MessageSquare as LucideMessageSquare
} from 'lucide-react';


interface UserSession {
    id: number;
    username: string;
    full_name: string;
    role: string;
    email: string;
}

// Structured Menu configuration
// section: 'primary' = only shown in primary mode
// section: 'secondary' = only shown in secondary mode  
// section: 'both' = shown in both modes (omit = 'both')
const menuGroups = [
    {
        label: "", 
        collapsible: false,
        name: 'main',
        section: 'both',
        items: [
            { href: '/dashboard/notifications', label: '🔔 Notification Centre', icon: FiBell, perm: 'dashboard' },
            { href: '/dashboard', label: 'Dashboard', icon: FiHome, perm: 'dashboard' },
        ]
    },
    // ══════════════════════════════════════════════════════════════
    // 🏫 PRIMARY HUB — Only visible when school_mode = 'primary'
    // ══════════════════════════════════════════════════════════════
    {
        label: '🏫 Primary School Hub',
        icon: FiHome,
        name: 'primary-hub',
        section: 'primary',
        collapsible: true,
        items: [
            { href: '/dashboard/primary',              label: '🏫 Primary Dashboard',        icon: FiHome,       perm: 'dashboard' },
            { href: '/dashboard/primary/marks',        label: '✏️ Primary Marks Entry',       icon: FiFileText,   perm: 'exams' },
            { href: '/dashboard/primary/broadsheet',   label: '📊 Primary Broadsheet',        icon: FiGrid,       perm: 'exams' },
            { href: '/dashboard/primary/report-cards', label: '📄 Primary Report Cards',      icon: FiAward,      perm: 'exams' },
            { href: '/dashboard/primary/pp-activities',label: '👶 PP1 / PP2 Activities',      icon: FiActivity,   perm: 'exams' },
            { href: '/dashboard/primary/analytics',    label: '📈 Primary Analytics',         icon: FiBarChart2,  perm: 'exams' },
            { href: '/dashboard/exams/kpsea',          label: '🏆 KPSEA Hub (Grade 6)',       icon: FiShield,     perm: 'exams' },
            { href: '/dashboard/primary/nemis-export', label: '📤 Primary NEMIS Export',      icon: FiDownload,   perm: 'reports' },
            { href: '/dashboard/primary/timetable',    label: '📅 Primary Timetable',         icon: FiCalendar,   perm: 'timetable' },
        ]
    },
    {
        label: "Student Information",
        icon: FiUsers,
        name: 'students',
        collapsible: true,
        items: [
            { href: '/dashboard/students', label: 'Students List', icon: FiUsers, perm: 'students' },
            { href: '/dashboard/students/profile', label: 'Student Profiles', icon: FiFileText, perm: 'students' },
            { href: '/dashboard/students/admissions', label: 'Admissions', icon: FiUserCheck, perm: 'students' },
            { href: '/dashboard/admissions', label: '📋 Online Applications', icon: FiUserPlus, perm: 'students' },
            { href: '/dashboard/students/promotion', label: 'Promotion', icon: FiTrendingUp, perm: 'students' },
            { href: '/dashboard/students/id-cards', label: 'ID Cards', icon: FiCreditCard, perm: 'students' },
            { href: '/dashboard/discipline', label: '🎓 Student Discipline', icon: FiShield, perm: 'discipline' },
            { href: '/dashboard/guidance', label: '🫶 Guidance & Counselling', icon: FiHeart, perm: 'discipline' },
            { href: '/dashboard/leave-out', label: 'Leave Out', icon: FiExternalLink, perm: 'leave-out' },
            { href: '/dashboard/students/health', label: 'Health Records', icon: FiHeart, perm: 'students' },
        ]
    },
    {
        label: "Academics",
        icon: FiBookOpen,
        name: 'academics',
        collapsible: true,
        items: [
            { href: '/dashboard/curriculum', label: 'Ultra Academics Hub', icon: FiBookOpen, perm: 'curriculum' },
            { href: '/dashboard/curriculum/cbc-tracking', label: 'CBC Tracking', icon: FiTrendingUp, perm: 'curriculum' },
            { href: '/dashboard/curriculum/cbc-assessment', label: 'CBC Assessment', icon: FiFileText, perm: 'curriculum' },
            { href: '/dashboard/curriculum/kicd-alignment', label: '🏅 KICD Alignment & Badges', icon: FiAward, perm: 'curriculum' },
            { href: '/dashboard/schemes', label: 'Schemes of Work', icon: FiLayers, perm: 'curriculum' },
            { href: '/dashboard/subjects', label: 'Subjects', icon: FiFileText, perm: 'subjects' },
            { href: '/dashboard/timetable', label: 'Timetable', icon: FiGrid, perm: 'timetable' },
            { href: '/dashboard/exams', label: 'Exam Dashboard', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/marks', label: 'Mark Entry', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/broadsheet', label: 'Broadsheet', icon: FiGrid, perm: 'exams' },
            { href: '/dashboard/exams/merit-list', label: 'Merit List', icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/report-cards', label: 'Report Cards', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/digital-delivery', label: '📤 Digital Report Delivery', icon: FiSend, perm: 'exams' },
            { href: '/dashboard/exams/ai-insights', label: '🧠 Intelligent Performance Chatbot', icon: FiZap, perm: 'exams' },
            { href: '/dashboard/exams/analysis', label: 'Performance Analysis', icon: FiPieChart, perm: 'exams' },
            { href: '/dashboard/exams/manage', label: 'Exam Manager', icon: FiSettings, perm: 'exams' },
            { href: '/dashboard/exams/exam-integrity', label: '🛡️ Exam Integrity', icon: FiShield, perm: 'exams' },
            { href: '/dashboard/exams/detailed-analysis', label: '📊 Detailed Analysis', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/question-bank', label: 'Question Bank', icon: FiCopy, perm: 'exams' },
            { href: '/dashboard/exams/paper-generator', label: 'Paper Generator', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/ai-generate', label: '🧠 Intelligent Question Gen', icon: FiZap, perm: 'exams' },
            { href: '/dashboard/exams/weighted', label: 'Weighted Exam Config', icon: FiSettings, perm: 'exams' },
            { href: '/dashboard/exams/ultra-report-cards', label: 'Ultra Report Cards', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/detailed-analysis', label: 'Detailed Analysis', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/cbc-marks', label: 'CBC Mark Entry', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/cbc-report-cards', label: 'CBC Report Cards', icon: FiFileText, perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports', label: '📊 CBC Reports Hub', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/students/subject-combinations', label: 'CBC Subject Combos', icon: FiGrid, perm: 'students' },
            { href: '/dashboard/students/subject-registration', label: '📚 8-4-4 Subject Registration', icon: FiBook, perm: 'students' },
            { href: '/dashboard/remedial', label: 'Remedial Fees & Payments', icon: FiTrendingUp, perm: 'remedial' },
            { href: '/dashboard/remedial/academic', label: '🎯 Academic Remedial Programs', icon: FiBook, perm: 'remedial' },
            { href: '/dashboard/exams/kcse-prediction', label: '🎯 KCSE/KCPE Prediction', icon: FiBarChart2, perm: 'exams' },
        ]
    },
    {
        label: "🏫 JSS Hub (Grade 7–9)",
        icon: FiBookOpen,
        name: 'jss-hub',
        collapsible: true,
        items: [
            { href: '/dashboard/jss/setup',              label: '⚙️ JSS Setup & Config',          icon: FiGrid,       perm: 'curriculum' },
            { href: '/dashboard/jss/marks',              label: '✏️ JSS Marks Entry',              icon: FiFileText,   perm: 'exams' },
            { href: '/dashboard/jss/broadsheet',         label: '📊 JSS Broadsheet',               icon: FiGrid,       perm: 'exams' },
            { href: '/dashboard/jss/report-cards',       label: '🎓 JSS Report Cards',             icon: FiFileText,   perm: 'exams' },
            { href: '/dashboard/jss/sat-manager',        label: '📋 JSS SAT Manager',              icon: FiAward,      perm: 'exams' },
            { href: '/dashboard/jss/transition',         label: '🛤️ JSS Transition (G9→10)',       icon: FiTarget,     perm: 'curriculum' },
            { href: '/dashboard/jss/learner-profiles',   label: '🗂️ Learner Profiles',            icon: FiFolder,     perm: 'curriculum' },
            { href: '/dashboard/jss/parent-consent',      label: '✅ Parent Consent Portal',         icon: FiUserCheck,  perm: 'curriculum' },
            { href: '/dashboard/jss/pathways',           label: '🛤️ Pathway Selection',           icon: FiLayers,     perm: 'curriculum' },
            { href: '/dashboard/exams/sba-manager',      label: '📋 SBA Manager',                  icon: FiAward,      perm: 'exams' },
            { href: '/dashboard/cbc/portfolio',          label: '🗂️ Student Portfolio',           icon: FiFolder,     perm: 'curriculum' },
            { href: '/dashboard/exams/kpsea',            label: '🏆 KPSEA (Grade 6)',              icon: FiShield,     perm: 'exams' },
        ]
    },
    {
        label: "🎓 CBC Hub",
        icon: FiAward,
        name: 'cbc-hub',
        collapsible: true,
        items: [
            { href: '/dashboard/cbc/command-centre',                      label: '⚙️ CBC Command Centre',         icon: FiCpu,        perm: 'curriculum' },
            { href: '/dashboard/cbc/senior-school',                       label: '🎓 Senior School Hub (G10-12)', icon: FiStar,       perm: 'curriculum' },
            { href: '/dashboard/curriculum/schemes',                      label: '📗 KICD Schemes (8-4-4)',        icon: FiBook,       perm: 'curriculum' },
            { href: '/dashboard/curriculum/cbc-schemes',                  label: '🟢 CBC Schemes of Work',         icon: FiLayers,     perm: 'curriculum' },
            { href: '/dashboard/curriculum/kicd-lesson-plans',            label: '📝 KICD Lesson Plans (CBC)',     icon: FiFileText,   perm: 'curriculum' },
            { href: '/dashboard/curriculum/lesson-plans',                 label: '📝 Lesson Plans (8-4-4)',        icon: FiFileText,   perm: 'curriculum' },
            { href: '/dashboard/cbc/portfolio',                          label: '🗂️ Student Portfolio',          icon: FiFolder,     perm: 'curriculum' },
            { href: '/dashboard/exams/sba-manager',                      label: '📋 SBA Manager',                 icon: FiAward,      perm: 'exams' },
            { href: '/dashboard/exams/sba-evidence',                     label: '📎 SBA Evidence Upload',         icon: FiFolder,     perm: 'exams' },
            { href: '/dashboard/exams/cbc-formative',                    label: '🔥 Formative Daily Tracker',     icon: FiActivity,   perm: 'exams' },
            { href: '/dashboard/settings/cbc-config',                    label: '🔧 CBC Config Builder',          icon: FiSettings,   perm: 'settings' },
            { href: '/dashboard/communication/cbc-templates',            label: '📲 CBC SMS & WA Templates',      icon: FiMessageSquare, perm: 'fees' },
            { href: '/dashboard/staff/cbc-observation-log',              label: '👁️ Teacher Observation Log',    icon: FiActivity,   perm: 'staff' },
            { href: '/dashboard/staff/cbc-professional-dev',             label: '📈 CBC Prof Dev Log',            icon: FiTrendingUp, perm: 'staff' },
            { href: '/dashboard/cbc/parent-portal',                      label: '👨‍👩‍👧 Parent Portal',             icon: FiUsers,      perm: 'curriculum' },
            { href: '/dashboard/exams/cbc-marks',                        label: 'CBC Mark Entry',                icon: FiFileText,   perm: 'exams' },
            { href: '/dashboard/exams/cbc-marks/rubric-config',          label: 'Rubric Configuration',          icon: FiSettings,   perm: 'exams' },
            { href: '/dashboard/exams/cbc-marks/competency',             label: 'Competency Summary',            icon: FiLayers,     perm: 'exams' },
            { href: '/dashboard/exams/cbc-marks/history',                label: 'CBC Marks History',             icon: FiClock,      perm: 'exams' },
            { href: '/dashboard/exams/cbc-report-cards',                 label: 'CBC Report Cards',              icon: FiFileText,   perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports',                      label: '📊 CBC Reports Hub',             icon: FiBarChart2,  perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/at-risk',              label: 'At-Risk Students',              icon: FiAlertCircle,perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/sba-audit',            label: 'SBA Audit',                     icon: FiShield,     perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/pathway-readiness',    label: 'Pathway Readiness',             icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/intervention-tracker', label: 'Intervention Tracker',          icon: FiZap,        perm: 'exams' },
            { href: '/dashboard/curriculum/cbc-tracking',                label: 'CBC Progress Tracking',         icon: FiTrendingUp, perm: 'curriculum' },
            { href: '/dashboard/curriculum/cbc-assessment',              label: 'CBC Assessment Config',         icon: FiFileText,   perm: 'curriculum' },
            { href: '/dashboard/curriculum/kicd-alignment',              label: '🏅 KICD Alignment & Badges',    icon: FiAward,      perm: 'curriculum' },
            { href: '/dashboard/cbc-analytics',                          label: 'CBC Analytics Dashboard',       icon: FiPieChart,   perm: 'curriculum' },
            { href: '/dashboard/students/subject-combinations',          label: 'CBC Subject Combinations',      icon: FiGrid,       perm: 'students' },
            { href: '/dashboard/students/subject-registration',          label: '📚 8-4-4 Subject Registration', icon: FiBook,       perm: 'students' },
            { href: '/dashboard/knec-compliance',                        label: '🛡️ KNEC Compliance',            icon: FiShield,     perm: 'reports' },
            { href: '/dashboard/knec-compliance/cba-export',             label: '📥 KNEC CBA Official Export',   icon: FiDownload,   perm: 'reports' },
        ]
    },

    {
        label: "🏆 Exam Analytics",
        icon: FiBarChart2,
        name: 'exam-analytics',
        collapsible: true,
        items: [
            { href: '/dashboard/exams/analytics-hub',        label: '📊 Analytics Command Center', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/executive-dashboard',  label: '🏛️ Executive Dashboard',      icon: FiPieChart,  perm: 'exams' },
            { href: '/dashboard/exams/principal-report',     label: '📋 Principal\'s Report',       icon: FiFileText,    perm: 'exams' },
            { href: '/dashboard/exams/marks-completion',     label: '✅ Marks Completion',          icon: FiCheckCircle, perm: 'exams' },
            { href: '/dashboard/exams/student-passport',     label: '🎓 Student Passport',          icon: FiUser,        perm: 'exams' },
            { href: '/dashboard/exams/class-teacher',        label: '👩‍🏫 Class Teacher Dashboard',  icon: FiUsers,       perm: 'exams' },
            { href: '/dashboard/exams/cohort-tracker',       label: '📡 Cohort Tracker (8-4-4 & CBC)', icon: FiTrendingUp,  perm: 'exams' },
            { href: '/dashboard/exams/digital-delivery',     label: '📬 Digital Report Delivery',     icon: FiMail,        perm: 'exams' },
            { href: '/dashboard/exams/release-results',      label: '📱 Release Results to Mobile',   icon: FiSmartphone,  perm: 'exams' },
            { href: '/dashboard/exams/subject-grading',      label: '⚙️ Subject Grading Config',      icon: FiSliders,     perm: 'exams' },
            { href: '/dashboard/exams/ai-insights',          label: '🧠 Intelligent Insights Engine',     icon: FiZap,         perm: 'exams' },
            { href: '/dashboard/exams/grade-heatmap',        label: '🌡️ Grade Heatmap',            icon: FiGrid,      perm: 'exams' },
            { href: '/dashboard/exams/student-trajectory',   label: '📈 Student Trajectory',       icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/national-readiness',   label: '🇰🇪 KCSE Readiness',          icon: FiAward,     perm: 'exams' },
            { href: '/dashboard/exams/value-added',          label: '➕ Value-Added Analysis',     icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/teacher-correlation',  label: '👩‍🏫 Teacher Analytics',       icon: FiUsers,     perm: 'exams' },
            { href: '/dashboard/exams/stream-battle',        label: '⚡ Stream Battle',            icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/grade-distribution',   label: '🔔 Grade Distribution',       icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/intervention-engine',  label: '🚨 Intervention Engine',      icon: FiAlertCircle, perm: 'exams' },
            { href: '/dashboard/exams/exam-integrity',       label: '🛡️ Exam Integrity',           icon: FiShield,    perm: 'exams' },
            { href: '/dashboard/exams/term-trend',           label: '📆 Multi-Term Trend',         icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/subject-difficulty',   label: '📊 Subject Difficulty',       icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/peer-comparison',      label: '👥 Peer Comparison',          icon: FiUsers,     perm: 'exams' },
            { href: '/dashboard/exams/school-ranking',       label: '🎖️ School Rankings',          icon: FiAward,     perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/competency-wheel', label: '☯️ CBC Competency Wheel', icon: FiGrid, perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/pathway-engine',   label: '🛤️ CBC Pathway Engine',  icon: FiTrendingUp, perm: 'exams' },
            { href: '/dashboard/exams/cbc-reports/rubric-analytics', label: '📏 CBC Rubric Analytics', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/university-predictor',         label: '🎓 University Predictor', icon: FiAward,     perm: 'exams' },
            { href: '/dashboard/exams/departmental',                 label: '🏛️ Departmental HOD View', icon: FiUsers,     perm: 'exams' },
            { href: '/dashboard/exams/five-year-trend',              label: '📈 5-Year Trend Analysis', icon: FiTrendingUp,perm: 'exams' },
            { href: '/dashboard/exams/study-hub',                    label: '📚 Student Study Hub',     icon: FiBook,      perm: 'exams' },
            { href: '/dashboard/exams/online-exam',                  label: '🖥️ Online Timed Exam',    icon: FiCpu,       perm: 'exams' },
        ]
    },
    {
        label: "Attendance & Leave",
        icon: FiCalendar,
        name: 'attendance',
        collapsible: true,
        items: [
            { href: '/dashboard/attendance', label: 'Student Attendance', icon: FiCalendar, perm: 'attendance' },
            { href: '/dashboard/attendance/staff', label: 'Staff Attendance', icon: FiUserCheck, perm: 'attendance' },
            { href: '/dashboard/attendance/student-scanner', label: '☝️ Student USB Scanner', icon: FiZap, perm: 'attendance' },
            { href: '/dashboard/attendance/scanner-bridge', label: '🔌 Scanner Bridge Setup', icon: FiDownload, perm: 'attendance' },
            { href: '/dashboard/attendance/biometric', label: '🔬 Biometric Enrollment', icon: FiShield, perm: 'attendance' },
            { href: '/dashboard/attendance/biometric-live', label: '📡 Biometric Live Display', icon: FiActivity, perm: 'attendance' },
            { href: '/dashboard/attendance/zkteco', label: '🔴 ZKTeco Control Panel', icon: FiCpu, perm: 'attendance', superAdminOnly: true },
            { href: '/dashboard/teachers/leave', label: '🏖️ Teacher Leave Management', icon: FiCalendar, perm: 'attendance' },
        ]
    },
    {
        label: "HR & Payroll",
        icon: FiBriefcase,
        name: 'hr',
        collapsible: true,
        items: [
            { href: '/dashboard/hr-payroll', label: 'Overview', icon: FiBriefcase, perm: 'payroll' },
            { href: '/dashboard/hr-payroll/staff', label: 'Staff Directory', icon: FiUserCheck, perm: 'staff' },
            { href: '/dashboard/hr-payroll/payroll', label: 'Run Payroll', icon: FiCreditCard, perm: 'payroll' },
            { href: '/dashboard/teacher-subjects', label: '📚 Teacher Subject Assignment', icon: FiLayers, perm: 'staff' },
            { href: '/dashboard/staff/salary-slips', label: '💰 Salary Slips / Payslips', icon: FiCreditCard, perm: 'payroll' },
            { href: '/dashboard/teachers/leave', label: '🏖️ Teacher Leave Management', icon: FiCalendar, perm: 'staff' },
            { href: '/dashboard/teachers/appraisal', label: '📋 TSC Appraisal (P1/P2)', icon: FiAward, perm: 'staff' },
            { href: '/dashboard/teachers/cpd', label: '📈 CPD Tracker (40h TSC)', icon: FiTrendingUp, perm: 'staff' },
            { href: '/dashboard/teachers/performance', label: '🏆 Teacher Performance', icon: FiBarChart2, perm: 'staff' },
            { href: '/dashboard/staff/cbc-observation-log', label: '👁️ Teacher Observation Log', icon: FiActivity, perm: 'staff' },
            { href: '/dashboard/staff/cbc-professional-dev', label: '📈 CBC Prof Dev Log', icon: FiTrendingUp, perm: 'staff' },
            { href: '/dashboard/hr-payroll/leave', label: '🏖️ Staff Leave Manager', icon: FiCalendar, perm: 'staff' },
            { href: '/dashboard/hr-payroll/appraisal', label: '⭐ Staff Appraisal (TSC P1/P2)', icon: FiAward, perm: 'staff' },
            { href: '/dashboard/hr-payroll/recruitment', label: '👔 Recruitment & Onboarding', icon: FiUserCheck, perm: 'staff' },
            { href: '/dashboard/hr-payroll/discipline', label: '⚖️ Staff Disciplinary Cases', icon: FiShield, perm: 'staff' },
            { href: '/dashboard/hr-payroll/welfare', label: '🤝 Staff Welfare & Benefits', icon: FiHeart, perm: 'staff' },
        ]
    },

    // ── 💰 FEE COLLECTIONS ──────────────────────────────────────
    {
        label: "💰 Fee Collections",
        icon: FiCreditCard,
        name: 'fee-collections',
        collapsible: true,
        items: [
            { href: '/dashboard/fees', label: 'Fee Dashboard', icon: FiPieChart, perm: 'fees' },
            { href: '/dashboard/fees/collect', label: '💳 Collect Fee', icon: FiCreditCard, perm: 'fees' },
            { href: '/dashboard/fees/outstanding', label: '⚠️ Outstanding Fees', icon: FiUsers, perm: 'fees' },
            { href: '/dashboard/fees/defaulters', label: '🚨 Fee Defaulters List', icon: FiAlertCircle, perm: 'fees' },
            { href: '/dashboard/fees/arrears', label: '⚠️ Arrears & Opening Balances', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/payments', label: '📋 Payment History', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/receipt', label: '🧾 Pro Receipts & PDF', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/receipts', label: '🧾 Receipts Manager', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/mpesa-push', label: '🏦 KCB Buni STK Push', icon: FiSmartphone, perm: 'fees' },
            { href: '/dashboard/fees/mpesa-reconciliation', label: '🏦 KCB Buni Reconciliation', icon: FiCreditCard, perm: 'fees' },
            { href: '/dashboard/payments/integration', label: '🔗 Payment Integration', icon: FiSmartphone, perm: 'fees' },
        ]
    },
    // ── 📐 FEE STRUCTURE & MANAGEMENT ───────────────────────────
    {
        label: "📐 Fee Structure & Management",
        icon: FiGrid,
        name: 'fee-structure',
        collapsible: true,
        items: [
            { href: '/dashboard/fees/structure', label: '📐 Fee Structure', icon: FiGrid, perm: 'fees' },
            { href: '/dashboard/fees/structure-improvements', label: '🎓 Fee Structure & Waivers', icon: FiDollarSign, perm: 'fees' },
            { href: '/dashboard/fees/fee-waiver', label: '🎓 Fee Waiver Management', icon: FiShield, perm: 'fees' },
            { href: '/dashboard/fees/vote-heads', label: '⚡ Vote Heads', icon: FiLayers, perm: 'fees' },
            { href: '/dashboard/fees/vote-heads/ledger', label: '📋 Vote Head Ledger', icon: FiLayers, perm: 'fees' },
            { href: '/dashboard/fees/payment-plans', label: '📅 Payment Plans & Pledges', icon: FiCalendar, perm: 'fees' },
            { href: '/dashboard/fees/plans-scholarships', label: '💰 Plans & Scholarships', icon: FiCalendar, perm: 'fees' },
            { href: '/dashboard/fees/statements', label: '📄 Fee Statements', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/invoices-demand', label: '📨 Invoices & Demand Letters', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/approval-workflow', label: '✅ Finance Approvals', icon: FiLayers, perm: 'fees' },
        ]
    },
    // ── 📊 FINANCIAL REPORTING ───────────────────────────────────
    {
        label: "📊 Financial Reporting",
        icon: FiBarChart2,
        name: 'finance-reporting',
        collapsible: true,
        items: [
            { href: '/dashboard/fees/analytics', label: '📊 Financial Analytics', icon: FiBarChart2, perm: 'fees' },
            { href: '/dashboard/finance/analytics', label: '💹 Finance Deep Analytics', icon: FiPieChart, perm: 'fees' },
            { href: '/dashboard/fees/reports/pl', label: '📊 P&L Report', icon: FiBarChart2, perm: 'fees' },
            { href: '/dashboard/fees/reports/vote-heads', label: '⚡ Vote Head Reports', icon: FiLayers, perm: 'fees' },
            { href: '/dashboard/fees/reports/board', label: '👔 Board Financial Report', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/fees/trial-balance', label: '⚖️ Trial Balance', icon: FiBarChart2, perm: 'fees' },
            { href: '/dashboard/fees/balance-sheet', label: '📋 Balance Sheet', icon: FiBarChart2, perm: 'fees' },
            { href: '/dashboard/fees/pl-statement', label: '📈 P&L Statement', icon: FiTrendingUp, perm: 'fees' },
            { href: '/dashboard/fees/projections', label: '🔮 Fee Projections', icon: FiTrendingUp, perm: 'fees' },
            { href: '/dashboard/fees/exports', label: '📤 Export Centre', icon: FiDownload, perm: 'fees' },
            { href: '/dashboard/fees/annual-report', label: '📊 Annual Financial Report', icon: FiBarChart2, perm: 'fees' },
        ]
    },
    // ── 🏦 ACCOUNTING & BANKING ──────────────────────────────────
    {
        label: "🏦 Accounting & Banking",
        icon: FiDollarSign,
        name: 'accounting',
        collapsible: true,
        items: [
            { href: '/dashboard/budget', label: '📊 Budget vs Actual', icon: FiBarChart2, perm: 'fees' },
            { href: '/dashboard/fees/cashbook', label: '📒 Cash Book (Full)', icon: FiBookOpen, perm: 'fees' },
            { href: '/dashboard/fees/petty-cash', label: '💵 Petty Cash / Cash Book', icon: FiDollarSign, perm: 'fees' },
            { href: '/dashboard/bank-reconciliation', label: '🏦 Bank Reconciliation', icon: FiCreditCard, perm: 'fees' },
            { href: '/dashboard/fees/cheques', label: '📄 Cheque Management', icon: FiFileText, perm: 'fees' },
            { href: '/dashboard/expenses', label: '📉 Expenses (Ultra)', icon: FiTrendingDown, perm: 'expenses' },
            { href: '/dashboard/income', label: '📈 Income (Ultra)', icon: FiTrendingUp, perm: 'income' },
            { href: '/dashboard/fees/audit', label: '🔒 Fee Audit Trail', icon: FiShield, perm: 'fees' },
            { href: '/dashboard/etims', label: '🏛️ KRA eTIMS', icon: FiShield, perm: 'fees' },
            { href: '/dashboard/fees/government-returns', label: '🏛️ Government Returns', icon: FiShield, perm: 'fees' },
        ]
    },
    // ── 🎓 GRANTS & BURSARIES ────────────────────────────────────
    {
        label: "🎓 Grants & Bursaries",
        icon: FiLayers,
        name: 'grants-bursaries',
        collapsible: true,
        items: [
            { href: '/dashboard/bursary', label: '🎓 HELB & Bursary', icon: FiUsers, perm: 'fees' },
            { href: '/dashboard/capitation', label: '🏫 Capitation Grants', icon: FiLayers, perm: 'fees' },
            { href: '/dashboard/fees/capitation', label: '🏫 Capitation Tracking', icon: FiDollarSign, perm: 'fees' },
            { href: '/dashboard/fees/grants', label: '🏦 Grant Management', icon: FiTrendingUp, perm: 'fees' },
            { href: '/dashboard/fees/insurance', label: '🛡️ Insurance Tracker', icon: FiShield, perm: 'fees' },
        ]
    },
    // ── 📣 DEFAULTERS & REMINDERS ────────────────────────────────
    {
        label: "📣 Defaulters & Reminders",
        icon: FiAlertCircle,
        name: 'defaulters',
        collapsible: true,
        items: [
            { href: '/dashboard/fees/defaulter-automation', label: '🤖 Defaulter Automation', icon: FiAlertCircle, perm: 'fees' },
            { href: '/dashboard/fees/demand-letters', label: '📨 Auto Demand Letters', icon: FiSend, perm: 'fees' },
            { href: '/dashboard/fees/reminder-scheduler', label: '⏰ Reminder Scheduler', icon: FiClock, perm: 'fees' },
            { href: '/dashboard/fees/bulk-reminders', label: '📱 Bulk SMS/WA Reminders', icon: FiSend, perm: 'fees' },
            { href: '/dashboard/fees/combined-sms', label: '💬 Fee+Results SMS', icon: FiMessageSquare, perm: 'fees' },
        ]
    },
    {
        label: "Stores & Library",
        icon: FiBox,
        name: 'stores',
        collapsible: true,
        items: [
            { href: '/dashboard/library-inventory', label: 'Library Dashboard', icon: FiBookOpen, perm: 'library' },
            { href: '/dashboard/library-inventory/catalog', label: 'Book Catalog', icon: FiBookOpen, perm: 'library' },
            { href: '/dashboard/library-inventory/checkout', label: 'Issue & Return', icon: FiClock, perm: 'library' },
            { href: '/dashboard/library-inventory/overdue', label: 'Overdue Books', icon: FiAlertCircle, perm: 'library' },
            { href: '/dashboard/library-inventory/ultra', label: '📚 Ultra Library', icon: FiBookOpen, perm: 'library' },
            { href: '/dashboard/library-inventory/reading-stats', label: '📊 Reading Statistics', icon: FiBarChart2, perm: 'library' },
            { href: '/dashboard/assets', label: 'Assets Register', icon: FiBox, perm: 'assets' },
            { href: '/dashboard/assets/ultra', label: '🏗️ Ultra Asset Manager', icon: FiBox, perm: 'assets' },
            { href: '/dashboard/stores', label: 'Store Items', icon: FiCopy, perm: 'settings' },
            { href: '/dashboard/stores/ultra', label: '📦 Ultra Stores & Kitchen', icon: FiBox, perm: 'stores' },
            { href: '/dashboard/procurement', label: '🏢 Procurement & Suppliers', icon: FiTruck, perm: 'expenses' },
            { href: '/dashboard/stores/vouchers', label: '💳 Payment Vouchers', icon: FiFileText, perm: 'expenses' },
            { href: '/dashboard/stores/income', label: '💰 Income Tracking', icon: FiTrendingUp, perm: 'income' },
            { href: '/dashboard/stores/reports', label: '📊 Stores Reports', icon: FiBarChart2, perm: 'reports' },
            { href: '/dashboard/stores/consumption-analytics', label: '📈 Consumption Analytics', icon: FiTrendingUp, perm: 'reports' },
            { href: '/dashboard/rim-paper', label: 'Rim Paper', icon: FiCopy, perm: 'rim-paper' },
        ]
    },
    {
        label: "Cutting-Edge Features",
        icon: FiZap,
        name: 'cutting-edge',
        collapsible: true,
        items: [
            { href: '/dashboard/awards', label: '🏆 Awards & Certificates', icon: FiAward, perm: 'dashboard' },
            { href: '/dashboard/chat', label: '💬 Real-time Chat', icon: FiMessageSquare, perm: 'dashboard' },
            { href: '/dashboard/messaging', label: '📝 Staff Messaging', icon: FiMessageSquare, perm: 'dashboard' },
            { href: '/dashboard/emergency', label: '🆘 Emergency Alerts', icon: FiAlertTriangle, perm: 'dashboard' },
            { href: '/dashboard/bog', label: '🏛️ Board of Governors', icon: FiUsers, perm: 'dashboard' },
            { href: '/dashboard/inspection', label: '🏫 Inspection Readiness', icon: FiCheckSquare, perm: 'dashboard' },
            { href: '/dashboard/analytics', label: '🧠 Predictive Analytics', icon: FiActivity, perm: 'dashboard' },
            { href: '/dashboard/nemis', label: '📡 NEMIS Sync', icon: FiGlobe, perm: 'dashboard' },
            { href: '/dashboard/parent-portal', label: '👨‍👩‍👧 Parent Portal', icon: FiUsers, perm: 'dashboard' },
            { href: '/dashboard/circulars', label: '📰 Circulars & Notices', icon: FiFileText, perm: 'dashboard' },
            { href: '/dashboard/duty-roster', label: 'Duty Roster', icon: FiCalendar, perm: 'dashboard' },
            { href: '/dashboard/clubs', label: 'Clubs & Societies', icon: FiAward, perm: 'dashboard' },
            { href: '/dashboard/students/clinic', label: 'Clinic / Sick Bay', icon: FiHeart, perm: 'students' },
            { href: '/dashboard/visitors', label: 'Visitor Management', icon: FiUsers, perm: 'students' },
            { href: '/dashboard/students/bus-passes', label: 'Bus Pass Cards', icon: FiSmartphone, perm: 'students' },
            { href: '/dashboard/students/alumni', label: 'Alumni Tracking', icon: FiUsers, perm: 'students' },
            { href: '/dashboard/academic-calendar', label: 'Academic Calendar', icon: FiCalendar, perm: 'students' },
            { href: '/dashboard/hostel', label: 'Hostel / Boarding', icon: FiHome, perm: 'students' },
            { href: '/dashboard/transport', label: 'Transport Management', icon: FiSmartphone, perm: 'students' },
            { href: '/dashboard/analytics', label: 'Advanced Analytics', icon: FiBarChart2, perm: 'reports' },
            { href: '/dashboard/admissions/applications', label: 'Online Admissions', icon: FiUserCheck, perm: 'students' },
            { href: '/dashboard/lms', label: 'LMS / E-Learning', icon: FiBookOpen, perm: 'curriculum' },
            { href: '/dashboard/ptm', label: 'PTM Scheduler', icon: FiCalendar, perm: 'students' },
            { href: '/dashboard/fees/defaulter-automation', label: 'Fee Defaulter Automation', icon: FiAlertCircle, perm: 'fees' },
            { href: '/dashboard/knec-compliance', label: 'KNEC / NEMIS Compliance', icon: FiShield, perm: 'reports' },
            { href: '/dashboard/tutorials', label: '🎬 Video Tutorials', icon: FiBookOpen, perm: 'settings' },
            { href: '/dashboard/exams/kcse-prediction', label: '🎯 KCSE/KCPE Prediction AI', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/exams/digital-delivery', label: '📲 Digital Report Delivery', icon: FiSend, perm: 'exams' },
        ]
    },
    {
        label: "Parent & Portals",
        icon: FiMessageSquare,
        name: 'comms',
        collapsible: true,
        items: [
            { href: '/dashboard/communication', label: '📡 SMS & Broadcasting', icon: FiMessageSquare, perm: 'fees' },
            { href: '/dashboard/communication/hub', label: '📬 Communication Hub', icon: FiSend, perm: 'fees' },
            { href: '/dashboard/communication/whatsapp-reports', label: '💬 WhatsApp Reports', icon: FiSend, perm: 'fees' },
            { href: '/dashboard/communication/cbc-templates', label: '📲 CBC SMS & WA Templates', icon: FiMessageSquare, perm: 'fees' },
            { href: '/dashboard/portals', label: 'Parent & Student Portal Admin', icon: FiUsers, perm: 'students' },
            { href: '/portal', label: '🌐 Open Parent Portal', icon: FiExternalLink, perm: 'students' },
            { href: '/portal/student', label: '🎓 Open Student Portal', icon: FiExternalLink, perm: 'students' },
        ]
    },
    {
        label: "Administration",
        icon: FiSettings,
        name: 'admin',
        collapsible: true,
        items: [
            { href: '/dashboard/multi-campus', label: '🏫 Multi-Campus Dashboard', icon: FiGlobe, perm: 'reports' },
            { href: '/dashboard/reports', label: 'Reports & NEMIS Export', icon: FiPieChart, perm: 'reports' },
            { href: '/dashboard/reports/government', label: '🏛️ Government Returns', icon: FiFileText, perm: 'reports' },
            { href: '/dashboard/nemis', label: '🛡️ NEMIS Overview', icon: FiShield, perm: 'reports' },
            { href: '/dashboard/nemis/validation', label: '✅ NEMIS Validation Engine', icon: FiShield, perm: 'reports' },
            { href: '/dashboard/users', label: 'User Roles', icon: FiKey, perm: 'users' },
            { href: '/dashboard/super-admin', label: '👑 Super Admin — User Management', icon: FiShield, perm: 'super-admin' },
            { href: '/dashboard/settings', label: 'System Settings', icon: FiSettings, perm: 'settings' },
            { href: '/dashboard/settings/cbc-config', label: '🔧 CBC Subject/Strand Config', icon: FiSettings, perm: 'settings' },
            { href: '/dashboard/website-builder', label: '🌐 School Website Builder', icon: FiGlobe, perm: 'settings' },
            { href: '/dashboard/cbc-analytics', label: 'CBC Analytics', icon: FiBarChart2, perm: 'exams' },
            { href: '/dashboard/backup', label: 'Ultra Database Backup', icon: FiHardDrive, perm: 'settings' },
        ]
    }
];

const filterMenuGroups = (
    groups: typeof menuGroups,
    isAdmin: boolean,
    permissions: Record<string, boolean>,
    isSuperAdmin?: boolean,
    userSection: 'primary' | 'secondary' | 'both' = 'secondary'
) => {
    return groups.map(group => {
        const filteredItems = group.items.filter((item: any) => {
            if (item.superAdminOnly && !isSuperAdmin) return false;
            if (isAdmin) return true;
            return permissions[item.perm] === true;
        });
        return { ...group, items: filteredItems };
    }).filter(group => {
        if (group.items.length === 0) return false;
        // 'both' = Admin/Principal — sees ALL groups, no filtering
        if (userSection === 'both') return true;
        // 'primary' → show primary + shared(both) groups only
        // 'secondary' → show secondary + shared(both) groups only
        const groupSection = (group as any).section || 'both';
        if (userSection === 'primary')   return groupSection === 'primary'   || groupSection === 'both';
        if (userSection === 'secondary') return groupSection === 'secondary' || groupSection === 'both';
        return true;
    });
};

// All permission keys — super-admin gets all of these set to true
const ALL_PERMISSIONS: Record<string, boolean> = [
    'dashboard','students','fees','exams','curriculum','timetable','subjects',
    'attendance','discipline','leave-out','reports','users','settings','income',
    'remedial','super-admin','staff','stores','library','transport','visitors',
    'hostel','health','assets','communication','payroll','analytics','audit',
].reduce((acc, k) => ({ ...acc, [k]: true }), {});

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    usePageIcon(pathname);
    const [user, setUser] = useState<UserSession | null>(null);
    const [userPermissions, setUserPermissions] = useState<Record<string, boolean>>({});
    const [userRole, setUserRole] = useState('admin');
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [pageLoading, setPageLoading] = useState(false);
    const prevPathRef = useRef(pathname);

    // Track which groups are expanded
    const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
    const { isOffline } = useOffline();
    const { SyncUI } = useSyncEngine();
    const [dashTheme, setDashTheme] = useState<'sidebar' | 'premier'>('sidebar');
    const [showNewActionMenu, setShowNewActionMenu] = useState(false);


    // ── School Section — set from DB on login, NEVER manually toggled ──
    // 'primary'   → user only sees Primary Hub + shared modules
    // 'secondary' → user only sees Secondary/JSS/CBC + shared modules
    // 'both'      → user sees ALL modules (Admin / Principal)
    const [userSection, setUserSection] = useState<'primary' | 'secondary' | 'both'>('secondary');
    const [schoolName, setSchoolName] = useState<string>('');

    useEffect(() => {
        setMounted(true);
        // Load theme preference
        const savedTheme = localStorage.getItem('apsims_theme') as 'sidebar' | 'premier' | null;
        if (savedTheme) setDashTheme(savedTheme);

        // Verify session server-side (httpOnly cookie) before trusting localStorage
        const verifySession = async () => {
            try {
                const res = await fetch('/api/auth/session');
                if (!res.ok) {
                    localStorage.removeItem('school_user');
                    router.push('/');
                    return;
                }
                const { user: serverUser } = await res.json();
                const stored = localStorage.getItem('school_user');
                const localUser = stored ? JSON.parse(stored) : null;
                const userData = serverUser || localUser;
                if (!userData) { router.push('/'); return; }

                // ══════════════════════════════════════════════════════════
                // ALWAYS fetch school_section fresh from DB
                // The cookie/session was baked before school_section existed
                // so we NEVER trust serverUser.school_section or
                // localUser.school_section — always go to DB
                // ══════════════════════════════════════════════════════════
                let freshSection: 'primary' | 'secondary' | 'both' = 'both';
                try {
                    const { data: freshUser } = await supabase
                        .from('school_users')
                        .select('school_section, permissions, page_permissions')
                        .eq('id', userData.id)
                        .single();
                    if (freshUser?.school_section) {
                        freshSection = freshUser.school_section as 'primary' | 'secondary' | 'both';
                        // Merge fresh data into userData
                        userData.school_section = freshSection;
                        if (freshUser.permissions) userData.permissions = freshUser.permissions;
                    } else {
                        // Column exists but value is null → default 'secondary' (existing users are secondary)
                        freshSection = 'secondary';
                        userData.school_section = 'secondary';
                    }
                } catch {
                    // DB unreachable — fall back to stored value or 'both'
                    freshSection = (userData.school_section || 'secondary') as 'primary' | 'secondary' | 'both';
                }

                // ── CRITICAL: Push section into interceptor IMMEDIATELY ──
                // This runs BEFORE setUserSection (React state) and BEFORE
                // components re-render, so every subsequent supabase.from()
                // call uses the correct section. Eliminates race condition.
                setSchoolSectionOverride(freshSection);

                setUser(userData);
                const role = (userData.role || 'admin').toLowerCase();
                setUserRole(role);
                const perms: Record<string, boolean> = userData.permissions || {};
                setUserPermissions(perms);

                // Set section from FRESH DB value — 100% reliable
                setUserSection(freshSection);

                // ── Fetch school name from school_details ──
                // Primary user  → section='primary' row (SUNSHINE ACADEMY etc.)
                // Secondary user → section='secondary' row, OR any non-primary row as fallback
                try {
                    if (freshSection === 'primary') {
                        const { data: schoolData } = await supabase
                            .from('school_details')
                            .select('school_name')
                            .eq('section', 'primary')
                            .limit(1)
                            .single();
                        if (schoolData?.school_name) setSchoolName(schoolData.school_name);
                    } else {
                        // Try section='secondary' first
                        const { data: secData } = await supabase
                            .from('school_details')
                            .select('school_name')
                            .eq('section', 'secondary')
                            .limit(1)
                            .single();
                        if (secData?.school_name) {
                            setSchoolName(secData.school_name);
                        } else {
                            // Fall back to any non-primary row (old rows without section tag)
                            const { data: anyData } = await supabase
                                .from('school_details')
                                .select('school_name')
                                .neq('section', 'primary')
                                .limit(1)
                                .single();
                            if (anyData?.school_name) setSchoolName(anyData.school_name);
                        }
                    }
                } catch { /* school_details may not exist yet */ }


                // Sync localStorage with fresh data including school_section
                localStorage.setItem('school_user', JSON.stringify(userData));

                // ── Redirect on login ──
                // Primary users → always go to /dashboard/primary
                // regardless of admin/teacher/role
                const currentPath = window.location.pathname;
                if (freshSection === 'primary' && (currentPath === '/dashboard' || currentPath === '/dashboard/')) {
                    router.replace('/dashboard/primary');
                    return;
                }

                const isAdminRole = ['admin','principal','super-admin','superadmin','super_admin'].includes(role);
                const hasDashboardPerm = isAdminRole || perms['dashboard'] === true;
                if (!hasDashboardPerm && currentPath === '/dashboard') {
                    if (perms['stores'] === true) { router.replace('/dashboard/stores/ultra'); return; }
                    if (perms['library'] === true) { router.replace('/dashboard/library-inventory/ultra'); return; }
                    if (perms['fees'] === true) { router.replace('/dashboard/fees'); return; }
                    if (perms['students'] === true) { router.replace('/dashboard/students'); return; }
                    if (perms['attendance'] === true) { router.replace('/dashboard/attendance'); return; }
                    if (perms['hostel'] === true) { router.replace('/dashboard/hostel'); return; }
                    if (perms['students_health'] === true) { router.replace('/dashboard/students/health'); return; }
                    router.replace('/');
                }
            } catch {
                // Network error — fall back to localStorage but flag as unverified
                const stored = localStorage.getItem('school_user');
                if (!stored) { router.push('/'); return; }
                try {
                    const parsed = JSON.parse(stored);
                    setUser(parsed);
                    const role = (parsed.role || 'admin').toLowerCase();
                    setUserRole(role);
                    const perms: Record<string, boolean> = parsed.permissions || {};
                    setUserPermissions(perms);
                    const isAdminRole = ['admin','principal','super-admin','superadmin','super_admin'].includes(role);
                    const hasDashboardPerm = isAdminRole || perms['dashboard'] === true;
                    if (!hasDashboardPerm && window.location.pathname === '/dashboard') {
                        if (perms['stores'] === true) { router.replace('/dashboard/stores/ultra'); return; }
                        if (perms['library'] === true) { router.replace('/dashboard/library-inventory/ultra'); return; }
                        if (perms['fees'] === true) { router.replace('/dashboard/fees'); return; }
                        router.replace('/');
                    }
                } catch { router.push('/'); }
            }
        };
        verifySession();
    }, [router]);

    // Setup initial expanded groups based on current path
    useEffect(() => {
        if (!mounted) return;
        
        const newExpandedState: Record<string, boolean> = { ...expandedGroups };
        let stateChanged = false;
        
        menuGroups.forEach(group => {
            const isGroupActive = group.items.some(item => 
                item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)
            );
            if (isGroupActive && !expandedGroups[group.name]) {
                newExpandedState[group.name] = true;
                stateChanged = true;
            }
        });
        
        if (stateChanged) {
            setExpandedGroups(newExpandedState);
        }
    }, [pathname, mounted]);

    // SHA-style loading bar on route change
    useEffect(() => {
        if (prevPathRef.current !== pathname) {
            setPageLoading(true);
            prevPathRef.current = pathname;
            const timer = setTimeout(() => setPageLoading(false), 800);
            return () => clearTimeout(timer);
        }
    }, [pathname]);

    const isSuperAdmin = userRole === 'super-admin' || userRole === 'superadmin' || userRole === 'super_admin';
    const isAdmin = isSuperAdmin || userRole === 'admin' || userRole === 'principal';
    // Super-admin gets ALL permissions — no page or function is ever blocked
    const effectivePermissions = isSuperAdmin ? ALL_PERMISSIONS : userPermissions;
    const filteredGroups = filterMenuGroups(menuGroups, isAdmin, effectivePermissions, isSuperAdmin, userSection);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        localStorage.removeItem('school_user');
        router.push('/');
    };

    const isActive = (href: string) => {
        if (href === '/dashboard') return pathname === '/dashboard';
        return pathname.startsWith(href);
    };

    const toggleGroup = (groupName: string) => {
        if (sidebarCollapsed) {
            setSidebarCollapsed(false);
            setExpandedGroups({ [groupName]: true });
        } else {
            setExpandedGroups(prev => ({
                ...prev,
                [groupName]: !prev[groupName]
            }));
        }
    };

    if (!mounted || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="spinner mx-auto mb-3" style={{ borderTopColor: '#3b82f6', borderColor: '#e2e8f0', width: 36, height: 36, borderWidth: 3 }} />
                    <p className="text-gray-500 text-sm">Loading Dashboard...</p>
                </div>
            </div>
        );
    }

    // ═══ PREMIER THEME ═══
    if (dashTheme === 'premier') {
        return (
            <SchoolModeProvider userSection={userSection}>
            <ThemeProvider>
                <LayoutThemeExtras>
                    <CommandPalette />
                    <QuickActionsButton />
                    <PremierDashboard user={user} onLogout={handleLogout}>
                        {children}
                    </PremierDashboard>
                </LayoutThemeExtras>
            </ThemeProvider>
            </SchoolModeProvider>
        );
    }

    // ═══ SIDEBAR THEME (default) ═══
    return (
        <SchoolModeProvider userSection={userSection}>
        <ThemeProvider>
        <LayoutThemeExtras>
        <div className="min-h-screen flex text-slate-800 max-w-full overflow-x-hidden" style={{ background: 'linear-gradient(180deg, #edf3fb 0%, #e9f0f9 50%, #edf3fb 100%)', fontFamily: "'Inter', 'Outfit', system-ui, -apple-system, sans-serif" }}>
            <CommandPalette />
            <QuickActionsButton />
            {pageLoading && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, height: 3, zIndex: 9999,
                    background: 'linear-gradient(90deg, transparent 0%, #3b82f6 40%, #60a5fa 60%, transparent 100%)',
                    animation: 'loadbar 0.8s ease-in-out',
                }}>
                    <div style={{
                        position: 'absolute', right: 0, top: 0, width: '30%', height: '100%',
                        background: 'linear-gradient(90deg, transparent, rgba(96,165,250,0.6))',
                        animation: 'loadglow 0.8s ease-in-out',
                    }} />
                </div>
            )}
            <style jsx>{`
                @keyframes loadbar { 0% { transform: translateX(-100%); } 100% { transform: translateX(0); } }
                @keyframes loadglow { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
                .sidebar-scroll::-webkit-scrollbar { width: 4px; }
                .sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
                .sidebar-scroll::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
                .sidebar-scroll::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
            `}</style>
            
            {mobileMenuOpen && (
                <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
            )}

            {/* ═══ LIGHT THEME SIDEBAR ═══ */}
            <aside className={`
                fixed top-0 left-0 h-full z-50 bg-white border-r border-gray-200 shadow-sm
                transition-all duration-300 ease-in-out flex flex-col
                ${sidebarCollapsed ? 'w-[68px]' : 'w-[260px]'}
                ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
                {/* Logo Header */}
                <div className={`relative flex items-center min-h-[64px] py-2 border-b border-gray-100 ${sidebarCollapsed ? 'justify-center px-2' : 'px-3'}`}>

                    {/* School icon */}
                    <div className={`flex-shrink-0 ${sidebarCollapsed ? 'w-9 h-9' : 'w-9 h-9'} rounded-xl overflow-hidden shadow-md`}>
                        <img src="/school-icon.jpg" alt="School" className="w-full h-full object-cover" />
                    </div>

                    {/* School name — hidden when collapsed */}
                    {!sidebarCollapsed && (
                        <div className="ml-2.5 flex-1 min-w-0">
                            <h1
                                className="font-black tracking-tight leading-tight break-words"
                                style={{
                                    fontFamily: 'Outfit, sans-serif',
                                    fontSize: 'clamp(9px, 2.2vw, 13px)',
                                    background: 'linear-gradient(135deg, #1d4ed8 0%, #7c3aed 50%, #0ea5e9 100%)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text',
                                    wordBreak: 'break-word',
                                    whiteSpace: 'normal',
                                    lineHeight: 1.25,
                                }}
                                title={schoolName || 'AlphaSchool'}
                            >
                                {schoolName || <>Alpha<span style={{ background: 'linear-gradient(135deg,#3b82f6,#7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>School</span></>}
                            </h1>
                            <p className="text-[8px] text-gray-400 font-semibold tracking-widest uppercase mt-0.5">Management System</p>
                        </div>
                    )}

                    {/* Round pill chevron — like reference image */}
                    {!sidebarCollapsed && (
                        <button
                            onClick={() => setSidebarCollapsed(true)}
                            title="Collapse sidebar"
                            className="hidden lg:flex flex-shrink-0 ml-1 items-center justify-center w-6 h-6 rounded-full bg-gray-100 hover:bg-blue-100 border border-gray-200 hover:border-blue-300 transition-all text-gray-400 hover:text-blue-600 shadow-sm"
                        >
                            <FiChevronLeft size={13} />
                        </button>
                    )}
                    {sidebarCollapsed && (
                        <button
                            onClick={() => setSidebarCollapsed(false)}
                            title="Expand sidebar"
                            className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 items-center justify-center w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-blue-400 hover:bg-blue-50 shadow-md transition-all text-gray-400 hover:text-blue-600 z-10"
                        >
                            <FiChevronRight size={14} />
                        </button>
                    )}

                    {/* Premier layout toggle — hidden */}
                    {/* {!sidebarCollapsed && (
                        <button onClick={() => { localStorage.setItem('apsims_theme', 'premier'); setDashTheme('premier'); }} title="Switch to Premier Layout" className="hidden lg:flex flex-shrink-0 ml-1 items-center justify-center w-6 h-6 rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 transition-all text-blue-500 hover:text-blue-700">
                            <FiGrid size={11} />
                        </button>
                    )} */}

                    <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden ml-auto text-gray-400 hover:text-gray-600">
                        <FiX size={20} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto overflow-x-hidden sidebar-scroll py-3 px-3 space-y-0.5" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {filteredGroups.map((group) => {
                        const isExpanded = expandedGroups[group.name];
                        const GroupIcon = group.icon;
                        const isGroupActive = group.items.some(item => isActive(item.href));

                        // Dashboard link (non-collapsible)
                        if (!group.label || !group.collapsible) {
                            return group.items.map(item => {
                                const ItemIcon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all mb-2
                                            ${active
                                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}
                                            ${sidebarCollapsed ? 'justify-center' : ''}`}
                                        title={sidebarCollapsed ? item.label : undefined}
                                    >
                                        <ItemIcon size={18} className={active ? 'text-blue-600' : 'text-gray-400'} />
                                        {!sidebarCollapsed && <span>{item.label}</span>}
                                        {active && !sidebarCollapsed && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600" />}
                                    </Link>
                                );
                            });
                        }

                        // Collapsible Group
                        return (
                            <div key={group.name} className="mb-0.5">
                                {/* Group Header */}
                                <button
                                    onClick={() => toggleGroup(group.name)}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all
                                        ${isGroupActive
                                            ? 'text-blue-700 bg-blue-50/50'
                                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}
                                        ${sidebarCollapsed ? 'justify-center' : ''}`}
                                    title={sidebarCollapsed ? group.label : undefined}
                                >
                                    {GroupIcon && <GroupIcon size={17} className={isGroupActive ? 'text-blue-600' : 'text-gray-400'} />}
                                    {!sidebarCollapsed && (
                                        <>
                                            <span className="flex-1 text-left">{group.label}</span>
                                            <FiChevronDown size={14} className={`text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                        </>
                                    )}
                                </button>
                                
                                {/* Sub Items */}
                                <div className={`overflow-y-auto overflow-x-hidden transition-all duration-200 ease-in-out
                                    ${isExpanded && !sidebarCollapsed ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}
                                `}>
                                    <div className="ml-[22px] pl-3 mt-0.5 space-y-0.5 border-l-2 border-gray-100">
                                        {group.items.map(item => {
                                            const ItemIcon = item.icon;
                                            const active = isActive(item.href);
                                            return (
                                                <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}
                                                    className={`flex items-center gap-2 px-2.5 py-[7px] rounded-md text-[12.5px] transition-all
                                                        ${active
                                                            ? 'text-blue-700 bg-blue-50 font-semibold border-l-2 border-blue-500 -ml-[3px] pl-[11px]'
                                                            : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'}
                                                    `}
                                                >
                                                    <ItemIcon size={14} className={active ? 'text-blue-600' : 'text-gray-400'} />
                                                    <span>{item.label}</span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </nav>

                {/* User Panel */}
                <div className={`border-t border-gray-100 ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
                    {!sidebarCollapsed ? (
                        <div className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm" style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
                                {user.full_name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[12.5px] font-semibold text-gray-800 truncate">{user.full_name}</p>
                                <p className="text-[10.5px] text-blue-600 capitalize font-medium">{user.role}</p>
                            </div>
                            <button onClick={handleLogout} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Logout">
                                <FiLogOut size={15} />
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
                                {user.full_name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <button onClick={handleLogout} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Logout">
                                <FiLogOut size={15} />
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* ═══ MAIN CONTENT ═══ */}
            <main className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-[260px]'} min-w-0 max-w-full overflow-x-hidden`}>
                {/* ── Offline banner + premium sync overlay ── */}
                {SyncUI}

                {/* ── Top Floating Glass Island Header (Exact Match to Premium UI Kit) ── */}
                <div className="sticky top-0 z-30 px-4 lg:px-6 pt-2.5 pb-2.5 bg-[#edf3fb]/90 backdrop-blur-md transition-all">
                    <header className="bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_20px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] rounded-2xl px-4 lg:px-5 py-2 flex items-center justify-between transition-all">
                        {/* Left: Mobile Menu + Soft Ice-Blue Pill Search Bar */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setMobileMenuOpen(true)}
                                className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                            >
                                <LucideMenu size={20} strokeWidth={2.2} />
                            </button>
                            <div
                                className="hidden sm:flex items-center gap-3 bg-[#f0f5fc] hover:bg-white hover:border-blue-400 border border-[#e2ecf8] rounded-full px-4 py-2 w-72 sm:w-80 md:w-96 cursor-pointer shadow-[inset_0_1px_3px_rgba(0,30,80,0.04)] transition-all duration-200 group"
                                onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
                                title="Search (Ctrl+K)"
                            >
                                <LucideSearch className="text-[#8a9bb5] group-hover:text-blue-500 transition-colors" size={16} strokeWidth={2.4} />
                                <span className="text-xs text-[#7a8da8] group-hover:text-slate-600 select-none flex-1 font-medium">Search students, staff, reports...</span>
                                <span className="text-[10px] text-slate-500 font-mono font-bold bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">Ctrl + K</span>
                            </div>
                        </div>

                        {/* Right Controls: Glowing Wifi, Bell (3), Settings, Divider, User Pill, + New Action */}
                        <div className="flex items-center gap-2.5">
                            {/* Glowing Mint Wifi Orb */}
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center border shadow-[0_2px_8px_rgba(16,185,129,0.15)] transition-all hover:scale-105 ${
                                    isOffline
                                        ? 'bg-amber-50 text-amber-600 border-amber-200'
                                        : 'bg-[#e8faf3] text-[#10b981] border-[#c6f6e5]'
                                }`}
                                title={isOffline ? 'Offline' : 'Online & Connected'}
                            >
                                {isOffline ? <LucideWifiOff size={17} strokeWidth={2.4} /> : <LucideWifi size={17} strokeWidth={2.4} />}
                            </div>

                            {/* White Glossy Notification Bell */}
                            <Link
                                href="/dashboard/notifications"
                                className="relative w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:scale-105 transition-all"
                                title="Notifications"
                            >
                                <LucideBell size={17} strokeWidth={2.2} />
                                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-tr from-rose-500 to-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(239,68,68,0.4)]">
                                    3
                                </span>
                            </Link>

                            {/* White Glossy Settings Button */}
                            <Link
                                href="/dashboard/settings"
                                className="w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:scale-105 transition-all"
                                title="Settings"
                            >
                                <LucideSettings size={17} strokeWidth={2.2} />
                            </Link>

                            {/* Clean Vertical Divider */}
                            <div className="h-6 w-[1.5px] bg-slate-200/80 mx-1" />

                            {/* Premium User Profile Pill */}
                            {user && (
                                <div className="relative group">
                                    <button
                                        className="flex items-center gap-2.5 bg-white border border-slate-200/80 rounded-full pl-1.5 pr-3.5 py-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                                        title={`${user.full_name} — ${user.role}`}
                                    >
                                        <div
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-[0_2px_8px_rgba(37,99,235,0.35)] flex-shrink-0"
                                            style={{ background: 'linear-gradient(135deg,#2563eb 0%,#1e40af 100%)' }}
                                        >
                                            <LucideUser size={15} strokeWidth={2.5} />
                                        </div>
                                        <div className="hidden md:block text-left leading-tight">
                                            <p className="text-[12px] font-black text-slate-800 tracking-tight leading-none uppercase">{user.full_name}</p>
                                            <p className="text-[10px] text-slate-400 font-semibold capitalize leading-none mt-1">{user.role || 'Admin'}</p>
                                        </div>
                                        <LucideChevronDown size={14} strokeWidth={2.4} className="text-slate-400 hidden md:block" />
                                    </button>

                                    {/* Dropdown Menu */}
                                    <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50 overflow-hidden">
                                        <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-black text-base shadow-sm">
                                                    <LucideUser size={18} strokeWidth={2.5} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-bold text-sm truncate">{user.full_name}</p>
                                                    <p className="text-blue-100 text-xs truncate">@{user.username}</p>
                                                    <span className="inline-block mt-0.5 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-white/20 rounded-full">{user.role}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-2 space-y-0.5">
                                            <Link href="/dashboard/settings" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors text-xs font-semibold">
                                                <LucideUser size={14} strokeWidth={2} /> My Profile
                                            </Link>
                                            <Link href="/dashboard/settings" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors text-xs font-semibold">
                                                <LucideKey size={14} strokeWidth={2} /> Change Password
                                            </Link>
                                            <Link href="/dashboard/audit" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors text-xs font-semibold">
                                                <LucideShield size={14} strokeWidth={2} /> Audit Log
                                            </Link>
                                            <hr className="my-1 border-slate-100" />
                                            <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 transition-colors text-xs font-bold">
                                                <LucideLogOut size={14} strokeWidth={2} /> Sign Out
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Royal Electric Blue Glowing + New Action Button */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowNewActionMenu(!showNewActionMenu)}
                                    className="flex items-center gap-2 text-white font-bold text-xs px-5 py-2.5 rounded-2xl shadow-[0_6px_20px_rgba(29,99,237,0.35)] hover:shadow-[0_8px_25px_rgba(29,99,237,0.45)] hover:scale-[1.02] active:scale-95 transition-all duration-200"
                                    style={{ background: 'linear-gradient(135deg, #1d63ed 0%, #1e40af 100%)' }}
                                >
                                    <LucidePlus size={16} strokeWidth={2.8} />
                                    <span className="font-bold tracking-wide">New Action</span>
                                    <LucideChevronDown size={14} strokeWidth={2.4} className={`transition-transform duration-200 ${showNewActionMenu ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Dropdown Menu */}
                                {showNewActionMenu && (
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-3 py-1.5">Quick Shortcuts</p>
                                        <Link href="/dashboard/fees/collect" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                                            <LucideCreditCard size={15} strokeWidth={2} className="text-emerald-600" /> Collect Fee Payment
                                        </Link>
                                        <Link href="/dashboard/students/admissions" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                                            <LucideUserPlus size={15} strokeWidth={2} className="text-blue-600" /> Register New Student
                                        </Link>
                                        <Link href="/dashboard/exams/marks" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                                            <LucideFileText size={15} strokeWidth={2} className="text-amber-600" /> Enter Exam Marks
                                        </Link>
                                        <Link href="/dashboard/expenses" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                                            <LucideDollarSign size={15} strokeWidth={2} className="text-red-500" /> Add School Expense
                                        </Link>
                                        <Link href="/dashboard/fees/bulk-reminders" onClick={() => setShowNewActionMenu(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                                            <LucideMessageSquare size={15} strokeWidth={2} className="text-purple-600" /> Broadcast Bulk SMS
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>
                </div>

                {/* 🔴 LIVE: Supabase Realtime — fee payments, attendance, discipline */}
                <RealtimeProvider />
                {/* Page Content */}
                <div className="px-3 sm:px-4 lg:px-6 pb-6 flex-1 min-w-0 max-w-full overflow-x-hidden">
                    <SingleRecordFocusGate>{children}</SingleRecordFocusGate>
                </div>
            </main>
        </div>
        </LayoutThemeExtras>
        </ThemeProvider>
        </SchoolModeProvider>
    );
}

