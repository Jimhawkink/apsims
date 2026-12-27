'use client';

import React, { useMemo } from 'react';
import {
  FiCheckCircle,
  FiEdit2,
  FiTrash2,
  FiSave,
  FiCalendar,
  FiMapPin,
  FiPhone,
  FiMail,
  FiGlobe,
  FiCreditCard,
  FiAward,
  FiClock,
} from 'react-icons/fi';
import { counties, getSubCounties } from '@/lib/kenyan-data';

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">
      {children}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
  );
}

function StyledInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all placeholder:text-slate-300 ${
        props.className || ''
      }`}
    />
  );
}

function StyledSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all cursor-pointer ${
        props.className || ''
      }`}
    />
  );
}

function PremiumPanelCard({
  title,
  subtitle,
  badge,
  accentGrad,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  accentGrad: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="h-1 w-full" style={{ background: accentGrad }} />
      <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">{title}</h4>
          {subtitle && <p className="text-[10.5px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {badge && (
          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
            {badge}
          </span>
        )}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function SchoolProfileEditorTab({
  mode,
  data,
  setData,
  saving,
  onSave,
}: {
  mode: 'secondary' | 'primary';
  data: any;
  setData: (next: any) => void;
  saving: boolean;
  onSave: () => void;
}) {
  const isPrimary = mode === 'primary';
  const completionFields = [
    'school_name',
    'motto',
    'registration_number',
    'knec_code',
    'county',
    'phone1',
    'email',
    'principal_name',
    'bank_name',
    'mpesa_paybill',
  ];
  const filledCount = completionFields.filter((k) => Boolean(data?.[k])).length;
  const pct = Math.round((filledCount / completionFields.length) * 100);

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* Left 2 Columns: Structured Multi-Section Editor */}
        <div className="xl:col-span-2 space-y-4">
          <PremiumPanelCard
            title={isPrimary ? 'Primary & Junior School Identity' : 'Secondary School Official Identity'}
            subtitle={isPrimary ? 'PP1 – Grade 6 / CBC & KPSEA Registry Details' : 'Forms 1–4 & Senior School Institutional Codes'}
            badge={`${pct}% Complete`}
            accentGrad={isPrimary ? 'linear-gradient(90deg, #7c3aed, #0ea5e9)' : 'linear-gradient(90deg, #059669, #1d4ed8)'}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: isPrimary ? 'Primary School Name' : 'School Name', key: 'school_name', required: true, placeholder: 'Enter official name' },
                { label: 'Motto', key: 'motto', placeholder: 'e.g. Strive to Excel' },
                { label: 'MoE Registration No.', key: 'registration_number', placeholder: 'SCH/2026/001' },
                { label: 'TSC Code', key: 'tsc_code', placeholder: 'TSC institution code' },
                { label: isPrimary ? 'KNEC / KPSEA Code' : 'KNEC Code', key: 'knec_code', placeholder: 'KNEC center code' },
                { label: 'Sub-County Code', key: 'sub_county_code', placeholder: 'Sub-county code' },
              ].map((f) => (
                <div key={f.key}>
                  <FieldLabel required={f.required}>{f.label}</FieldLabel>
                  <StyledInput
                    value={data?.[f.key] || ''}
                    onChange={(e) => setData({ ...data, [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                  />
                </div>
              ))}
            </div>
          </PremiumPanelCard>

          <PremiumPanelCard
            title="Classification & Governance"
            accentGrad="linear-gradient(90deg, #4f46e5, #0891b2)"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <FieldLabel>School Type</FieldLabel>
                <StyledSelect value={data?.school_type || ''} onChange={(e) => setData({ ...data, school_type: e.target.value })}>
                  <option value="">— Select Type —</option>
                  {['Public', 'Private', 'National', 'Extra-County', 'County', 'Sub-County'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </StyledSelect>
              </div>
              <div>
                <FieldLabel>Boarding / Category</FieldLabel>
                <StyledSelect value={data?.school_category || ''} onChange={(e) => setData({ ...data, school_category: e.target.value })}>
                  <option value="">— Select Category —</option>
                  <optgroup label="Day Schools">
                    {['Mixed Day', 'Boys Day', 'Girls Day'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                  <optgroup label="Boarding Schools">
                    {['Mixed Boarding', 'Boys Boarding', 'Girls Boarding'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                  <optgroup label="Day & Boarding">
                    {['Mixed Day & Boarding', 'Boys Day & Boarding', 'Girls Day & Boarding'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                </StyledSelect>
              </div>
              {!isPrimary && (
                <div>
                  <FieldLabel>Education Level</FieldLabel>
                  <StyledSelect value={data?.education_level || ''} onChange={(e) => setData({ ...data, education_level: e.target.value })}>
                    <option value="">— Select Level —</option>
                    {['Primary', 'Secondary', 'Combined (Primary & Secondary)'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </StyledSelect>
                </div>
              )}
              <div>
                <FieldLabel>Curriculum Engine</FieldLabel>
                <StyledSelect
                  value={data?.curriculum || (isPrimary ? 'Primary CBC' : '')}
                  onChange={(e) => setData({ ...data, curriculum: e.target.value })}
                >
                  {!isPrimary && <option value="">— Select Curriculum —</option>}
                  {(isPrimary
                    ? ['Primary CBC', '8-4-4 Primary', 'Both']
                    : ['8-4-4', 'CBC', 'Both 8-4-4 and CBC', 'IGCSE', 'IB']
                  ).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </StyledSelect>
              </div>
              <div>
                <FieldLabel>Established Year</FieldLabel>
                <StyledInput
                  type="number"
                  value={data?.established_year || ''}
                  onChange={(e) => setData({ ...data, established_year: e.target.value })}
                  placeholder="1985"
                />
              </div>
              <div>
                <FieldLabel>{isPrimary ? 'Total Capacity (Pupils)' : 'Total Student Capacity'}</FieldLabel>
                <StyledInput
                  type="number"
                  value={data?.total_capacity || ''}
                  onChange={(e) => setData({ ...data, total_capacity: e.target.value })}
                  placeholder="1200"
                />
              </div>
            </div>
          </PremiumPanelCard>

          <PremiumPanelCard
            title="Location, Contacts & Official Banking"
            accentGrad="linear-gradient(90deg, #10b981, #059669)"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <FieldLabel>Postal Address</FieldLabel>
                <StyledInput value={data?.postal_address || ''} onChange={(e) => setData({ ...data, postal_address: e.target.value })} placeholder="P.O. Box 123" />
              </div>
              <div>
                <FieldLabel>Physical Location</FieldLabel>
                <StyledInput value={data?.physical_address || ''} onChange={(e) => setData({ ...data, physical_address: e.target.value })} placeholder="Town / Road" />
              </div>
              <div>
                <FieldLabel>County</FieldLabel>
                <StyledSelect value={data?.county || ''} onChange={(e) => setData({ ...data, county: e.target.value, sub_county: '' })}>
                  <option value="">— Select County —</option>
                  {counties.map((c) => <option key={c} value={c}>{c}</option>)}
                </StyledSelect>
              </div>
              <div>
                <FieldLabel>Sub-County</FieldLabel>
                <StyledSelect value={data?.sub_county || ''} onChange={(e) => setData({ ...data, sub_county: e.target.value })}>
                  <option value="">— Select Sub-County —</option>
                  {data?.county && getSubCounties(data.county).map((sc: string) => <option key={sc} value={sc}>{sc}</option>)}
                </StyledSelect>
              </div>
              <div>
                <FieldLabel>Official Phone 1</FieldLabel>
                <StyledInput type="tel" value={data?.phone1 || ''} onChange={(e) => setData({ ...data, phone1: e.target.value })} placeholder="0712 345 678" />
              </div>
              <div>
                <FieldLabel>Official Email</FieldLabel>
                <StyledInput type="email" value={data?.email || ''} onChange={(e) => setData({ ...data, email: e.target.value })} placeholder="info@school.ac.ke" />
              </div>
              <div>
                <FieldLabel>Website</FieldLabel>
                <StyledInput type="url" value={data?.website || ''} onChange={(e) => setData({ ...data, website: e.target.value })} placeholder="https://..." />
              </div>
              <div>
                <FieldLabel>{isPrimary ? 'Head Teacher Name' : 'Principal Name'}</FieldLabel>
                <StyledInput value={data?.principal_name || ''} onChange={(e) => setData({ ...data, principal_name: e.target.value })} placeholder="Full Name" />
              </div>
              <div>
                <FieldLabel>{isPrimary ? 'Head Teacher Phone' : 'Principal Phone'}</FieldLabel>
                <StyledInput type="tel" value={data?.principal_phone || ''} onChange={(e) => setData({ ...data, principal_phone: e.target.value })} placeholder="0700 000 000" />
              </div>
              <div>
                <FieldLabel>Bank Name</FieldLabel>
                <StyledInput value={data?.bank_name || ''} onChange={(e) => setData({ ...data, bank_name: e.target.value })} placeholder="KCB / Equity / Co-op" />
              </div>
              <div>
                <FieldLabel>Bank Account Number</FieldLabel>
                <StyledInput value={data?.bank_account_number || ''} onChange={(e) => setData({ ...data, bank_account_number: e.target.value })} placeholder="110xxxxxxx" />
              </div>
              <div>
                <FieldLabel>M-Pesa Paybill / Account</FieldLabel>
                <StyledInput value={data?.mpesa_paybill || ''} onChange={(e) => setData({ ...data, mpesa_paybill: e.target.value })} placeholder="Paybill No." />
              </div>
            </div>
          </PremiumPanelCard>
        </div>

        {/* Right Column: Live Institutional Letterhead & Receipt Preview */}
        <div className="space-y-4 xl:sticky xl:top-20">
          <div className="rounded-2xl border border-blue-200/80 bg-white shadow-sm overflow-hidden">
            <div
              className="p-4 text-white space-y-2"
              style={{
                background: isPrimary
                  ? 'linear-gradient(135deg, #4c1d95 0%, #6d28d9 55%, #0284c7 100%)'
                  : 'linear-gradient(135deg, #059669 0%, #071e4e 55%, #1d4ed8 100%)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20">
                  Live Letterhead Preview
                </span>
                <span className="text-[10px] font-black text-emerald-200">{pct}% Ready</span>
              </div>
              <h3 className="text-base font-black leading-snug">
                {data?.school_name || (isPrimary ? 'Primary School Name' : 'Secondary School Name')}
              </h3>
              <p className="text-[11px] italic text-white/85">
                &ldquo;{data?.motto || 'Excellence in Education'}&rdquo;
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                {data?.registration_number && (
                  <span className="px-2 py-0.5 rounded-md bg-white/15">MoE: {data.registration_number}</span>
                )}
                {data?.knec_code && (
                  <span className="px-2 py-0.5 rounded-md bg-white/15">KNEC: {data.knec_code}</span>
                )}
                {data?.tsc_code && (
                  <span className="px-2 py-0.5 rounded-md bg-white/15">TSC: {data.tsc_code}</span>
                )}
              </div>
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <FiMapPin size={13} className="text-blue-600 shrink-0" />
                <span className="truncate">
                  {data?.postal_address || 'P.O. Box —'} · {data?.county || 'County Unset'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <FiPhone size={13} className="text-emerald-600 shrink-0" />
                <span>{data?.phone1 || 'Phone not set'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <FiMail size={13} className="text-indigo-600 shrink-0" />
                <span className="truncate">{data?.email || 'Email not set'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <FiGlobe size={13} className="text-cyan-600 shrink-0" />
                <span className="truncate">{data?.website || 'No website linked'}</span>
              </div>
              <div className="border-t border-slate-100 pt-2.5 mt-2.5 space-y-1">
                <p className="text-[10px] font-black uppercase text-slate-400">Fee &amp; Report Slip Stamp</p>
                <div className="flex items-center gap-2 text-slate-800 font-bold">
                  <FiCreditCard size={13} className="text-amber-600 shrink-0" />
                  <span>{data?.bank_name || 'Bank Unset'} · {data?.bank_account_number || '—'}</span>
                </div>
                {data?.mpesa_paybill && (
                  <p className="text-[11px] font-mono font-black text-emerald-700">
                    Paybill: {data.mpesa_paybill}
                  </p>
                )}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onSave}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-black text-xs shadow-md hover:shadow-lg disabled:opacity-60 transition-all cursor-pointer"
                  style={{
                    background: isPrimary
                      ? 'linear-gradient(135deg, #7c3aed, #2563eb)'
                      : 'linear-gradient(135deg, #059669, #1d4ed8)',
                  }}
                >
                  <FiSave size={14} />
                  {saving ? 'Saving Details…' : isPrimary ? 'Save Primary Profile' : 'Save Secondary Profile'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsManagerTab({
  terms,
  settingCurrent,
  onSetCurrent,
  onEditTerm,
  onDeleteTerm,
}: {
  terms: any[];
  settingCurrent: number | null;
  onSetCurrent: (term: any) => Promise<void>;
  onEditTerm: (term: any) => void;
  onDeleteTerm: (term: any) => Promise<void>;
}) {
  const activeTerm = useMemo(() => terms.find((t) => Boolean(t.is_current)), [terms]);

  const activeProgress = useMemo(() => {
    if (!activeTerm?.start_date || !activeTerm?.end_date) return null;
    const start = new Date(activeTerm.start_date).getTime();
    const end = new Date(activeTerm.end_date).getTime();
    const now = Date.now();
    if (end <= start) return null;
    const elapsedPct = Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
    const daysLeft = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
    return { elapsedPct, daysLeft };
  }, [activeTerm]);

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {activeTerm && (
        <div
          className="rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
          style={{ background: 'linear-gradient(135deg, #059669 0%, #071e4e 55%, #1d4ed8 100%)' }}
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
              <FiAward size={11} /> Active System Term Spotlight
            </span>
            <h3 className="text-lg font-black">
              {activeTerm.term_name} — Academic Year {activeTerm.academic_year}
            </h3>
            <p className="text-xs text-emerald-100">
              {activeTerm.start_date ? new Date(activeTerm.start_date).toLocaleDateString('en-KE', { dateStyle: 'medium' }) : '—'}{' '}
              →{' '}
              {activeTerm.end_date ? new Date(activeTerm.end_date).toLocaleDateString('en-KE', { dateStyle: 'medium' }) : '—'}
            </p>
          </div>
          {activeProgress && (
            <div className="w-full md:w-64 bg-white/10 rounded-xl p-3 border border-white/20 space-y-1.5">
              <div className="flex justify-between text-[11px] font-black">
                <span className="inline-flex items-center gap-1"><FiClock size={11} /> Term Progress</span>
                <span>{activeProgress.elapsedPct}% ({activeProgress.daysLeft}d left)</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
                <div className="h-full bg-emerald-300 rounded-full" style={{ width: `${activeProgress.elapsedPct}%` }} />
              </div>
            </div>
          )}
        </div>
      )}

      {terms.length === 0 ? (
        <div className="bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center space-y-2">
          <FiCalendar size={32} className="mx-auto text-slate-300" />
          <p className="font-black text-slate-700 text-sm">No academic terms configured yet</p>
          <p className="text-xs text-slate-400">Click Add Term in the canopy bar above to create Term 1, 2, or 3.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {terms.map((term: any) => {
            const isCurrent = Boolean(term.is_current);
            const today = new Date();
            const start = term.start_date ? new Date(term.start_date) : null;
            const end = term.end_date ? new Date(term.end_date) : null;
            const isRunning = Boolean(start && end && today >= start && today <= end);
            const isPast = Boolean(end && today > end);
            return (
              <div
                key={term.id}
                className={`rounded-2xl border p-4 transition-all space-y-3 bg-white ${
                  isCurrent ? 'border-emerald-400 ring-2 ring-emerald-100 shadow-sm' : 'border-slate-200 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">{term.term_name}</h4>
                    <p className="text-[11px] font-bold text-slate-500">Academic Year {term.academic_year || '—'}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase ${
                      isCurrent
                        ? 'bg-emerald-600 text-white'
                        : isPast
                        ? 'bg-rose-50 text-rose-600'
                        : isRunning
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isCurrent ? 'Active' : isPast ? 'Past' : isRunning ? 'Running' : 'Upcoming'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                  {term.start_date ? new Date(term.start_date).toLocaleDateString('en-KE', { dateStyle: 'medium' }) : 'No start'} →{' '}
                  {term.end_date ? new Date(term.end_date).toLocaleDateString('en-KE', { dateStyle: 'medium' }) : 'No end'}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {!isCurrent ? (
                    <button
                      disabled={settingCurrent === term.id}
                      onClick={() => onSetCurrent(term)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 text-[11px] font-black cursor-pointer disabled:opacity-50"
                    >
                      <FiCheckCircle size={12} /> {settingCurrent === term.id ? 'Activating…' : 'Set Active'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                      <FiCheckCircle /> Live System Default
                    </span>
                  )}

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => onEditTerm(term)}
                      className="p-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                    >
                      <FiEdit2 size={13} />
                    </button>
                    {!isCurrent && (
                      <button
                        onClick={() => onDeleteTerm(term)}
                        className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100 cursor-pointer"
                      >
                        <FiTrash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
