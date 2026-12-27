'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiMessageCircle,
  FiEye,
  FiEyeOff,
  FiCopy,
  FiSend,
  FiRefreshCw,
  FiSave,
  FiCheckCircle,
  FiSmartphone,
  FiInfo,
  FiShield,
} from 'react-icons/fi';
import RubricLevelBadge from '@/components/cbc/RubricLevelBadge';
import PathwayBadge from '@/components/cbc/PathwayBadge';
import { countElectivesForPathway } from '@/lib/cbc-utils';

export function CbcPathwaysTab({
  cbcPathways,
  cbcPathwaySubjects,
  subjects,
  selectedPathwayForEdit,
  pathwaySubjectDraft,
  savingPathway,
  onSelectPathway,
  onToggleElective,
  onSavePathway,
}: {
  cbcPathways: any[];
  cbcPathwaySubjects: any[];
  subjects: any[];
  selectedPathwayForEdit: number | null;
  pathwaySubjectDraft: number[];
  savingPathway: boolean;
  onSelectPathway: (id: number) => void;
  onToggleElective: (subjectId: number) => void;
  onSavePathway: () => void;
}) {
  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="rounded-2xl p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        style={{ background: 'linear-gradient(135deg, #312e81 0%, #4338ca 60%, #0ea5e9 100%)' }}>
        <div>
          <h3 className="text-sm sm:text-base font-black">CBC Senior School Pathways (STEM · Social Sciences · Arts &amp; Sports)</h3>
          <p className="text-xs text-indigo-100 mt-0.5">
            Each non-compulsory elective subject belongs exclusively to one senior career pathway.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/15 text-[10px] font-black uppercase shrink-0">
          {cbcPathways.length} Pathways Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {cbcPathways.map((pathway) => {
          const electiveCount = countElectivesForPathway(pathway.id, cbcPathwaySubjects);
          const isSelected = selectedPathwayForEdit === pathway.id;
          return (
            <button
              key={pathway.id}
              onClick={() => onSelectPathway(pathway.id)}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                isSelected ? 'border-indigo-500 bg-indigo-50/70 shadow-md' : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <PathwayBadge pathwayName={pathway.pathway_name} colorHex={pathway.color_hex} />
                <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${electiveCount >= 3 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {electiveCount} electives
                </span>
              </div>
              <p className="font-black text-slate-900 text-sm">{pathway.pathway_name}</p>
              {pathway.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{pathway.description}</p>}
              <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min((electiveCount / 6) * 100, 100)}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      {selectedPathwayForEdit !== null && (() => {
        const pathway = cbcPathways.find((p) => p.id === selectedPathwayForEdit);
        const compulsoryIds = cbcPathwaySubjects.filter((ps) => ps.is_compulsory).map((ps) => ps.subject_id);
        const compulsorySubjects = subjects.filter((s) => compulsoryIds.includes(s.id));
        const electiveCandidates = subjects.filter((s) => !compulsoryIds.includes(s.id));
        return (
          <div className="rounded-2xl border border-indigo-200 bg-white overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-indigo-950">Editing Electives: {pathway?.pathway_name}</p>
                <p className="text-[11px] text-indigo-700">Selected: {pathwaySubjectDraft.length} subject(s)</p>
              </div>
              <button
                onClick={onSavePathway}
                disabled={savingPathway}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                <FiSave size={13} /> {savingPathway ? 'Saving…' : 'Save Pathway'}
              </button>
            </div>
            <div className="p-4 space-y-4">
              {compulsorySubjects.length > 0 && (
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Compulsory Core Across All Pathways</p>
                  <div className="flex flex-wrap gap-1.5">
                    {compulsorySubjects.map((s) => (
                      <span key={s.id} className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {s.subject_name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {electiveCandidates.map((s) => {
                  const checked = pathwaySubjectDraft.includes(s.id);
                  const elsewhere = cbcPathwaySubjects.find(
                    (ps) => ps.subject_id === s.id && ps.pathway_id !== selectedPathwayForEdit && !ps.is_compulsory
                  );
                  const otherName = elsewhere ? cbcPathways.find((p) => p.id === elsewhere.pathway_id)?.pathway_name : null;
                  return (
                    <label
                      key={s.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        checked ? 'border-indigo-400 bg-indigo-50/70' : 'border-slate-200 bg-white hover:border-indigo-200'
                      } ${otherName && !checked ? 'opacity-50' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleElective(s.id)}
                        className="accent-indigo-600"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 truncate">{s.subject_name}</p>
                        {otherName && !checked && <p className="text-[9.5px] font-bold text-amber-600">Assigned: {otherName}</p>}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function CbcGradingTab({
  rubricDraft,
  savingRubric,
  onUpdateDraft,
  onSaveRubric,
}: {
  rubricDraft: any[];
  savingRubric: boolean;
  onUpdateDraft: (levelCode: string, field: string, value: string) => void;
  onSaveRubric: () => void;
}) {
  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="rounded-2xl p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        style={{ background: 'linear-gradient(135deg, #047857 0%, #0d9488 60%, #1d4ed8 100%)' }}>
        <div>
          <h3 className="text-sm sm:text-base font-black">CBC Competency Rubric Colors &amp; Labels</h3>
          <p className="text-xs text-emerald-100 mt-0.5">Live report cards &amp; parent APK use EE, ME, AE, BE badges styled here.</p>
        </div>
        <button
          onClick={onSaveRubric}
          disabled={savingRubric}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
        >
          <FiSave size={13} /> {savingRubric ? 'Saving…' : 'Save Rubric Config'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {rubricDraft.map((row) => (
            <div key={row.level_code} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-16 shrink-0">
                <RubricLevelBadge level={row.level_code} rubricConfig={rubricDraft} size="md" />
              </div>
              <div className="flex-1">
                <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Display Label</label>
                <input
                  value={row.level_label || ''}
                  onChange={(e) => onUpdateDraft(row.level_code, 'level_label', e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl"
                />
              </div>
              <div className="w-32">
                <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Text Hex</label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={row.color_hex || ''}
                    onChange={(e) => onUpdateDraft(row.level_code, 'color_hex', e.target.value)}
                    maxLength={7}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                  <span className="w-7 h-7 rounded-lg border border-slate-200 shrink-0" style={{ backgroundColor: row.color_hex || '#64748b' }} />
                </div>
              </div>
              <div className="w-32">
                <label className="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Bg Hex</label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={row.bg_hex || ''}
                    onChange={(e) => onUpdateDraft(row.level_code, 'bg_hex', e.target.value)}
                    maxLength={7}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-xl"
                  />
                  <span className="w-7 h-7 rounded-lg border border-slate-200 shrink-0" style={{ backgroundColor: row.bg_hex || '#f1f5f9' }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Live Report Card Snippet Preview */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Live Report Card Preview</p>
          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs overflow-hidden">
            {(
              [
                { subj: 'Integrated Science', code: 'EE' },
                { subj: 'Mathematics', code: 'ME' },
                { subj: 'Pre-Technical Studies', code: 'AE' },
                { subj: 'Creative Arts', code: 'BE' },
              ] as const
            ).map((sample) => (
              <div key={sample.subj} className="px-3 py-2 flex items-center justify-between bg-slate-50/50">
                <span className="font-bold text-slate-700">{sample.subj}</span>
                <RubricLevelBadge level={sample.code} rubricConfig={rubricDraft} size="sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SmsGatewayTab({
  schoolDetails,
  setSchoolDetails,
  showApiKey,
  setShowApiKey,
  testPhone,
  setTestPhone,
  testMessage,
  setTestMessage,
  sendingTest,
  setSendingTest,
  testResult,
  setTestResult,
  savingInfo,
  onSave,
}: any) {
  const segCount = Math.max(1, Math.ceil((testMessage?.length || 1) / 160));
  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <FiMessageCircle size={18} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Africa&apos;s Talking Bulk SMS Gateway</h3>
                <p className="text-[11px] text-slate-500">Powers fee reminders, leave passes &amp; parent broadcasts</p>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${schoolDetails.sms_is_sandbox ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              {schoolDetails.sms_is_sandbox ? 'SANDBOX' : 'PRODUCTION'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Gateway Status</label>
              <select
                value={schoolDetails.sms_enabled ? 'true' : 'false'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_enabled: e.target.value === 'true' })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="false">Disabled</option>
                <option value="true">Enabled (Active)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Provider</label>
              <input
                value={schoolDetails.sms_provider || 'AfricasTalking'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_provider: e.target.value })}
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">AT Username</label>
              <input
                value={schoolDetails.sms_username || ''}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_username: e.target.value })}
                placeholder="sandbox or live username"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">AT API Key</label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={schoolDetails.sms_api_key || ''}
                  onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_api_key: e.target.value })}
                  placeholder="API Key"
                  className="w-full pl-3 pr-16 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
                <div className="absolute right-2 top-1.5 flex items-center gap-1">
                  {schoolDetails.sms_api_key && (
                    <button type="button" onClick={() => { navigator.clipboard.writeText(schoolDetails.sms_api_key); toast.success('Copied!'); }} className="p-1 text-slate-400 hover:text-amber-600">
                      <FiCopy size={12} />
                    </button>
                  )}
                  <button type="button" onClick={() => setShowApiKey(!showApiKey)} className="p-1 text-slate-400 hover:text-amber-600">
                    {showApiKey ? <FiEyeOff size={12} /> : <FiEye size={12} />}
                  </button>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Alphanumeric Sender ID</label>
              <input
                value={schoolDetails.sms_sender_id || ''}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_sender_id: e.target.value })}
                placeholder="APSIMS"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Environment Mode</label>
              <select
                value={schoolDetails.sms_is_sandbox ? 'true' : 'false'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, sms_is_sandbox: e.target.value === 'true' })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="true">Sandbox Testing</option>
                <option value="false">Live Production</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              onClick={onSave}
              disabled={savingInfo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
            >
              <FiSave size={13} /> {savingInfo ? 'Saving…' : 'Save SMS Settings'}
            </button>
          </div>
        </div>

        {/* Live SMS Test Terminal */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
            <FiSmartphone className="text-emerald-600" /> Live Test Dispatch Console
          </p>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Recipient Phone</label>
            <input
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="0712345678"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] font-black uppercase text-slate-500 mb-1">
              <span>Message Body</span>
              <span>{testMessage.length}/160 · {segCount} SMS</span>
            </div>
            <textarea
              rows={3}
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              placeholder="Test SMS from APSIMS..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>
          <button
            disabled={sendingTest}
            onClick={async () => {
              if (!testPhone || !testMessage) return toast.error('Enter phone and message');
              setSendingTest(true);
              setTestResult(null);
              try {
                const res = await fetch('/api/send-sms', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ phone: testPhone, message: testMessage }),
                });
                const data = await res.json();
                setTestResult(data);
                if (data.success) toast.success('Test SMS dispatched!');
                else toast.error(data.error || 'Dispatch failed');
              } catch (e: any) {
                toast.error(e.message);
                setTestResult({ error: e.message });
              } finally {
                setSendingTest(false);
              }
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
          >
            {sendingTest ? <FiRefreshCw size={13} className="animate-spin" /> : <FiSend size={13} />}
            {sendingTest ? 'Dispatching…' : 'Send Test SMS'}
          </button>
          {testResult && (
            <pre className="p-2.5 rounded-xl bg-slate-950 text-emerald-300 text-[10px] font-mono overflow-x-auto max-h-36">
              {JSON.stringify(testResult, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}

export function MpesaGatewayTab({
  schoolDetails,
  setSchoolDetails,
  savingInfo,
  onSave,
}: any) {
  const [reveal, setReveal] = useState(false);
  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">Safaricom Daraja M-Pesa STK Push</h3>
              <p className="text-[11px] text-slate-500">Direct fee payment prompts on Parent APK &amp; Web Portal</p>
            </div>
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
            >
              {reveal ? <FiEyeOff size={12} /> : <FiEye size={12} />} {reveal ? 'Hide Secrets' : 'Reveal'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'mpesa_consumer_key', label: 'Daraja Consumer Key', placeholder: 'Consumer Key', secret: true },
              { key: 'mpesa_consumer_secret', label: 'Daraja Consumer Secret', placeholder: 'Consumer Secret', secret: true },
              { key: 'mpesa_shortcode', label: 'Business Shortcode / Paybill', placeholder: '174379' },
              { key: 'mpesa_passkey', label: 'Lipa Na M-Pesa Passkey', placeholder: 'STK Online Passkey', secret: true },
              { key: 'mpesa_callback_url', label: 'Callback HTTPS URL', placeholder: 'https://apsims.vercel.app/api/mpesa/callback' },
              { key: 'mpesa_environment', label: 'Environment (sandbox / production)', placeholder: 'production' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">{f.label}</label>
                <input
                  type={f.secret && !reveal ? 'password' : 'text'}
                  value={(schoolDetails as any)[f.key] || ''}
                  onChange={(e) => setSchoolDetails({ ...schoolDetails, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Account Reference Prefix</label>
              <input
                value={schoolDetails.mpesa_account_prefix || 'FEE'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, mpesa_account_prefix: e.target.value })}
                placeholder="FEE"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onSave}
              disabled={savingInfo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
            >
              <FiSave size={13} /> {savingInfo ? 'Saving…' : 'Save M-Pesa Config'}
            </button>
          </div>
        </div>

        {/* STK Payload Preview */}
        <div className="rounded-2xl bg-slate-950 text-white p-4 space-y-3 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-emerald-400">Live STK Reference Format</span>
            <FiShield className="text-emerald-400" />
          </div>
          <div className="rounded-xl bg-white/10 p-3 font-mono text-xs space-y-1">
            <p className="text-slate-400 text-[10px]">Paybill: <strong className="text-white">{schoolDetails.mpesa_shortcode || '174379'}</strong></p>
            <p className="text-slate-400 text-[10px]">Account: <strong className="text-emerald-300">{(schoolDetails.mpesa_account_prefix || 'FEE')}-2026001</strong></p>
            <p className="text-slate-400 text-[10px]">Mode: <strong className="text-amber-300">{(schoolDetails.mpesa_environment || 'production').toUpperCase()}</strong></p>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed flex items-start gap-2">
            <FiInfo size={14} className="shrink-0 mt-0.5 text-cyan-400" />
            STK confirmation callbacks auto-post fee receipts &amp; dispatch parent SMS alerts immediately.
          </p>
        </div>
      </div>
    </div>
  );
}

export function WhatsappGatewayTab({
  schoolDetails,
  setSchoolDetails,
  savingInfo,
  onSave,
}: any) {
  const [revealToken, setRevealToken] = useState(false);
  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">WhatsApp Parent Broadcast Gateway</h3>
              <p className="text-[11px] text-slate-500">Automates report card PDFs, fee receipts &amp; attendance notices</p>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${schoolDetails.whatsapp_enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
              {schoolDetails.whatsapp_enabled ? 'ENABLED ✓' : 'DISABLED'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Provider</label>
              <select
                value={schoolDetails.whatsapp_provider || 'ultramsg'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_provider: e.target.value })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="ultramsg">UltraMsg (Recommended)</option>
                <option value="whatsapp-business">Official WhatsApp Cloud API</option>
                <option value="twilio">Twilio WhatsApp</option>
                <option value="whatsmate">WhatsMate</option>
                <option value="africas-talking">Africa&apos;s Talking</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Status</label>
              <select
                value={schoolDetails.whatsapp_enabled ? 'true' : 'false'}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_enabled: e.target.value === 'true' })}
                className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="false">Disabled</option>
                <option value="true">Enabled</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">API Base URL</label>
              <input
                value={schoolDetails.whatsapp_api_url || ''}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_api_url: e.target.value })}
                placeholder="https://api.ultramsg.com/..."
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">API Token / Secret</label>
              <div className="relative">
                <input
                  type={revealToken ? 'text' : 'password'}
                  value={schoolDetails.whatsapp_token || ''}
                  onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_token: e.target.value })}
                  placeholder="API token"
                  className="w-full pl-3 pr-9 py-2 text-xs font-mono border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setRevealToken((v) => !v)}
                  className="absolute right-2.5 top-2 text-slate-400"
                >
                  {revealToken ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Instance ID</label>
              <input
                value={schoolDetails.whatsapp_instance_id || ''}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_instance_id: e.target.value })}
                placeholder="instance12345"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Verified Sender Phone</label>
              <input
                value={schoolDetails.whatsapp_phone_number || ''}
                onChange={(e) => setSchoolDetails({ ...schoolDetails, whatsapp_phone_number: e.target.value })}
                placeholder="+254700000000"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onSave}
              disabled={savingInfo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
            >
              <FiSave size={13} /> {savingInfo ? 'Saving…' : 'Save WhatsApp Config'}
            </button>
          </div>
        </div>

        {/* Live Parent Bubble Preview */}
        <div className="rounded-2xl bg-[#efeae2] p-4 border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-black text-emerald-800 uppercase">
            <span>Parent WhatsApp Preview</span>
            <FiCheckCircle />
          </div>
          <div className="bg-white rounded-2xl rounded-tl-xs p-3 shadow-xs text-[11px] text-slate-800 space-y-1">
            <p className="font-black text-emerald-700">{schoolDetails.school_name || 'APSIMS School'}</p>
            <p>
              Dear Parent, Term Report &amp; Fee Receipt for <strong>Student #2026001</strong> is ready. Open your{' '}
              <strong>APSIMS Parent App</strong> for PDF download.
            </p>
            <p className="text-[9.5px] text-slate-400 text-right">Sent via {schoolDetails.whatsapp_provider || 'ultramsg'} ✓✓</p>
          </div>
        </div>
      </div>
    </div>
  );
}
