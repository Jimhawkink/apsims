'use client';

import React, { useState } from 'react';
import { TimetableProvider, useTimetable } from './TimetableProvider';
import type { TTab } from './timetable-types';
import {
  FiGrid,
  FiList,
  FiCalendar,
  FiMapPin,
  FiZap,
  FiEdit3,
  FiEye,
  FiUser,
  FiColumns,
  FiCheckCircle,
  FiRepeat,
  FiBarChart2,
  FiPrinter,
  FiSettings,
  FiX,
  FiHome,
  FiCamera,
  FiSend,
  FiAward,
} from 'react-icons/fi';
import { FileSpreadsheet, Flame, Compass } from 'lucide-react';

import DashboardTab from './DashboardTab';
import CardsTab from './CardsTab';
import GenerateTab from './GenerateTab';
import EditorTab from './EditorTab';
import RemedialsTab from './RemedialsTab';
import { ClassViewTab, TeacherViewTab, RoomViewTab, MasterViewTab } from './ViewTabs';
import { VerifyTab, StatsTab, PrintTab } from './ToolsTabs1';
import { SetupTab, AvailabilityTab } from './SetupAvailTab';
import { ClassroomsTab, SubstitutionsTab } from './SubsClassroomTab';
import { SnapshotsTab, DistributeTab } from './SnapshotsDistributeTab';
import CBCTimetableTab from './CBCTimetableTab';
import { StudentTimetableTab } from './StudentTimetableTab';

function TimetableShell() {
  const {
    tab,
    setTab,
    loading,
    bTerm,
    setBTerm,
    bYear,
    setBYear,
    includeSaturday,
    setIncludeSaturday,
    qualityBreakdown,
    exportMasterExcel,
  } = useTimetable();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const NAV_GROUPS = [
    {
      label: '',
      items: [{ key: 'dashboard' as TTab, label: 'Command Center', icon: FiHome, emoji: '📊' }],
    },
    {
      label: 'DUAL CURRICULUM',
      items: [
        { key: 'cbc' as TTab, label: 'CBC & 8-4-4 Dual', icon: FiGrid, emoji: '🧭' },
        { key: 'remedials' as TTab, label: 'Remedials & Prep', icon: FiAward, emoji: '🔥' },
      ],
    },
    {
      label: 'SETUP & INPUT',
      items: [
        { key: 'setup' as TTab, label: 'Bell Setup', icon: FiSettings, emoji: '🔔' },
        { key: 'cards' as TTab, label: 'Lesson Cards', icon: FiList, emoji: '📋' },
        { key: 'availability' as TTab, label: 'Availability', icon: FiCalendar, emoji: '👨‍🏫' },
        { key: 'classrooms' as TTab, label: 'Rooms & Labs', icon: FiMapPin, emoji: '🏫' },
      ],
    },
    {
      label: 'ENGINE & EDITOR',
      items: [
        { key: 'generate' as TTab, label: 'Auto Generate', icon: FiZap, emoji: '⚡' },
        { key: 'editor' as TTab, label: 'Drag-Drop Editor', icon: FiEdit3, emoji: '✏️' },
      ],
    },
    {
      label: 'VIEWS',
      items: [
        { key: 'class' as TTab, label: 'Class View', icon: FiEye, emoji: '📅' },
        { key: 'teacher' as TTab, label: 'Teacher View', icon: FiUser, emoji: '👤' },
        { key: 'student' as TTab, label: 'Student Mobile', icon: FiUser, emoji: '🎒' },
        { key: 'room' as TTab, label: 'Room Matrix', icon: FiMapPin, emoji: '🚪' },
        { key: 'master' as TTab, label: 'Master Broadsheet', icon: FiColumns, emoji: '🗂️' },
      ],
    },
    {
      label: 'INTEL & PUBLISH',
      items: [
        { key: 'verify' as TTab, label: 'Verification', icon: FiCheckCircle, emoji: '✅' },
        { key: 'substitutions' as TTab, label: 'Substitutions', icon: FiRepeat, emoji: '🔄' },
        { key: 'stats' as TTab, label: 'Analytics', icon: FiBarChart2, emoji: '📈' },
        { key: 'print' as TTab, label: 'Print & Excel', icon: FiPrinter, emoji: '🖨️' },
        { key: 'snapshots' as TTab, label: 'Snapshots', icon: FiCamera, emoji: '📸' },
        { key: 'distribute' as TTab, label: 'Distribute', icon: FiSend, emoji: '📱' },
      ],
    },
  ];

  const baseYear = new Date().getFullYear();
  const yearChoices = Array.from(new Set([baseYear - 1, baseYear, baseYear + 1, bYear])).sort();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-5">
            <div className="w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <FiGrid className="text-blue-600" size={20} />
            </div>
          </div>
          <p className="text-slate-700 font-black text-sm">Loading APSIMS Ultra Timetable...</p>
          <p className="text-slate-400 text-xs mt-1">
            Syncing CBC Pathways, 8-4-4 Forms, Remedials & Bell Slots
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-0 -m-4 lg:-m-6 min-h-[calc(100vh-80px)]">
      {/* ═══ ULTRA SIDEBAR ═══ */}
      <aside
        className={`${
          sidebarCollapsed ? 'w-[60px]' : 'w-[228px]'
        } flex-shrink-0 bg-gradient-to-b from-[#071426] via-[#0b1f3a] to-[#0f294a] transition-all duration-300 overflow-y-auto hidden lg:flex flex-col border-r border-slate-800`}
      >
        <div
          className={`px-3 py-4 border-b border-slate-700/50 flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'gap-2.5'
          }`}
        >
          {!sidebarCollapsed && (
            <>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/30 text-white font-black">
                <FiGrid size={17} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-white leading-tight truncate">
                  APSIMS Ultra TT
                </h2>
                <p className="text-[9.5px] text-emerald-300 font-bold truncate">
                  CBC + 8-4-4 + Remedials
                </p>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`${
              sidebarCollapsed ? '' : 'ml-auto'
            } text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-700/50 cursor-pointer`}
          >
            {sidebarCollapsed ? <FiGrid size={18} /> : <FiX size={14} />}
          </button>
        </div>

        <nav className="flex-1 py-2.5 px-2 space-y-0.5">
          {NAV_GROUPS.map((group, gi) => (
            <div key={gi}>
              {group.label && !sidebarCollapsed && (
                <p className="px-2.5 pt-3.5 pb-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                  {group.label}
                </p>
              )}
              {group.label && sidebarCollapsed && (
                <div className="border-t border-slate-700/50 my-2 mx-1" />
              )}
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12px] transition-all duration-150 cursor-pointer ${
                    tab === item.key
                      ? 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-md shadow-blue-900/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <span className="text-sm flex-shrink-0">{item.emoji}</span>
                  {!sidebarCollapsed && <span className="truncate font-bold">{item.label}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3 border-t border-slate-700/50 space-y-2">
            <div className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-[11px] text-slate-200">
              <span className="font-bold">Quality Index</span>
              <span className="font-black text-emerald-300">{qualityBreakdown.overallScore}%</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={bTerm}
                onChange={(e) => setBTerm(e.target.value)}
                className="px-2 py-2 bg-slate-800 border border-slate-600 rounded-xl text-[11px] text-white font-bold outline-none"
              >
                {['Term 1', 'Term 2', 'Term 3'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select
                value={bYear}
                onChange={(e) => setBYear(Number(e.target.value))}
                className="px-2 py-2 bg-slate-800 border border-slate-600 rounded-xl text-[11px] text-white font-bold outline-none"
              >
                {yearChoices.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </aside>

      {/* ═══ MOBILE BOTTOM NAV ═══ */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-slate-200 shadow-2xl flex overflow-x-auto px-1 py-1.5">
        {[
          { key: 'dashboard' as TTab, label: 'Hub', emoji: '📊' },
          { key: 'remedials' as TTab, label: 'Remedial', emoji: '🔥' },
          { key: 'cbc' as TTab, label: 'Dual', emoji: '🧭' },
          { key: 'editor' as TTab, label: 'Editor', emoji: '✏️' },
          { key: 'generate' as TTab, label: 'Solver', emoji: '⚡' },
          { key: 'class' as TTab, label: 'Classes', emoji: '📅' },
          { key: 'teacher' as TTab, label: 'Teachers', emoji: '👤' },
          { key: 'print' as TTab, label: 'Export', emoji: '🖨️' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] font-bold min-w-[60px] ${
              tab === item.key ? 'text-blue-700 bg-blue-50' : 'text-slate-500'
            }`}
          >
            <span className="text-base">{item.emoji}</span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      {/* ═══ PEARL CANVAS MAIN WORKSPACE ═══ */}
      <main
        className="flex-1 overflow-y-auto p-4 lg:p-6 pb-20 lg:pb-8"
        style={{
          background:
            'linear-gradient(165deg, #ffffff 0%, #f3f8ff 45%, #eaf3fe 100%)',
        }}
      >
        {/* Top Utility Strip (Mobile + Desktop Quick Bar) */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-white/85 backdrop-blur-sm border border-slate-200/80 rounded-2xl px-3.5 py-2 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('remedials')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                tab === 'remedials'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> Remedials Hub
            </button>
            <button
              type="button"
              onClick={() => setTab('cbc')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                tab === 'cbc'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Dual CBC & 8-4-4
            </button>
            <button
              type="button"
              onClick={() => setIncludeSaturday(!includeSaturday)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
                includeSaturday
                  ? 'bg-teal-600 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {includeSaturday ? '✓ Sat Clinics On' : '+ Sat'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="lg:hidden flex gap-1.5">
              <select
                value={bTerm}
                onChange={(e) => setBTerm(e.target.value)}
                className="px-2 py-1 border rounded-xl text-xs bg-white font-bold"
              >
                {['Term 1', 'Term 2', 'Term 3'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select
                value={bYear}
                onChange={(e) => setBYear(Number(e.target.value))}
                className="px-2 py-1 border rounded-xl text-xs bg-white font-bold"
              >
                {yearChoices.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={exportMasterExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">5-Sheet Excel</span>
            </button>
          </div>
        </div>

        {/* Active Tab Viewport */}
        {tab === 'dashboard' && <DashboardTab />}
        {tab === 'remedials' && <RemedialsTab />}
        {tab === 'cards' && <CardsTab />}
        {tab === 'availability' && <AvailabilityTab />}
        {tab === 'classrooms' && <ClassroomsTab />}
        {tab === 'generate' && <GenerateTab />}
        {tab === 'editor' && <EditorTab />}
        {tab === 'class' && <ClassViewTab />}
        {tab === 'teacher' && <TeacherViewTab />}
        {tab === 'student' && <StudentTimetableTab />}
        {tab === 'room' && <RoomViewTab />}
        {tab === 'master' && <MasterViewTab />}
        {tab === 'verify' && <VerifyTab />}
        {tab === 'substitutions' && <SubstitutionsTab />}
        {tab === 'stats' && <StatsTab />}
        {tab === 'print' && <PrintTab />}
        {tab === 'setup' && <SetupTab />}
        {tab === 'snapshots' && <SnapshotsTab />}
        {tab === 'distribute' && <DistributeTab />}
        {tab === 'cbc' && <CBCTimetableTab />}
      </main>
    </div>
  );
}

export default function TimetablePage() {
  return (
    <TimetableProvider>
      <TimetableShell />
    </TimetableProvider>
  );
}
