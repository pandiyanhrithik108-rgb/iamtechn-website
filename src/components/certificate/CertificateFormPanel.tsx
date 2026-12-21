import React, { useState } from 'react';
import {
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  CertificateLogoOption,
  CertificateTemplateData,
  CertificateType,
} from './CertificateTemplate';
import { COURSES } from '../../data/internship';
import {
  SIGNATURE_URL,
  getDefaultSkillsForCourse,
} from '../../data/certificateSkills';

export interface CertificateFormPanelProps {
  data: CertificateTemplateData;
  onChange: (updater: (prev: CertificateTemplateData) => CertificateTemplateData) => void;
  onGenerateNewId: () => void;
  onResetForm: () => void;
}

const PRESET_SKILLS = [
  'Kubernetes',
  'Linux',
  'Docker',
  'MySQL',
  'Jenkins',
  'Ansible',
  'Puppet',
  'AWS',
  'Terraform',
  'React',
  'TypeScript',
  'Python',
  'Node.js',
  'Git',
];

const DEVOPS_STACK = [
  'Kubernetes',
  'Linux',
  'Docker',
  'MySQL',
  'Jenkins',
  'Ansible',
  'Puppet',
];

export const CertificateFormPanel: React.FC<CertificateFormPanelProps> = ({
  data,
  onChange,
  onGenerateNewId,
  onResetForm,
}) => {
  const [skillInput, setSkillInput] = useState('');

  const updateField = <K extends keyof CertificateTemplateData>(
    field: K,
    value: CertificateTemplateData[K]
  ) => {
    onChange((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTypeChange = (nextType: CertificateType) => {
    onChange((prev) => ({
      ...prev,
      type: nextType,
      managerDesignation:
        prev.managerDesignation === 'Manager' || prev.managerDesignation === 'Founder & CEO'
          ? nextType === 'course_completion'
            ? 'Manager'
            : 'Founder & CEO'
          : prev.managerDesignation,
    }));
  };

  const handleCertificateIdChange = (nextIdRaw: string) => {
    const cleanId = nextIdRaw.toUpperCase();
    onChange((prev) => {
      const prevExpectedUrl = `https://www.iamtechni.in/verify/${encodeURIComponent(
        prev.certificateId.trim()
      )}`;
      const isSynced =
        !prev.verificationUrl || prev.verificationUrl === prevExpectedUrl;
      return {
        ...prev,
        certificateId: cleanId,
        verificationUrl: cleanId.trim()
          ? isSynced
            ? `https://www.iamtechni.in/verify/${encodeURIComponent(cleanId.trim())}`
            : prev.verificationUrl
          : prev.verificationUrl,
      };
    });
  };

  const handleAddSkill = (rawSkill: string) => {
    const cleaned = rawSkill.trim();
    if (!cleaned) return;
    onChange((prev) => {
      const current = prev.keyAreas ?? [];
      if (
        current.some((item) => item.toLowerCase() === cleaned.toLowerCase()) ||
        current.length >= 12
      ) {
        return prev;
      }
      return {
        ...prev,
        keyAreas: [...current, cleaned],
      };
    });
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    onChange((prev) => ({
      ...prev,
      keyAreas: (prev.keyAreas ?? []).filter((item) => item !== skillToRemove),
    }));
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'signatureUrl' | 'customLogoUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange((prev) => ({
          ...prev,
          [target]: reader.result as string,
          ...(target === 'customLogoUrl' ? { logo: 'custom' as CertificateLogoOption } : {}),
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const selectedSkills = data.keyAreas ?? [];
  const inputCls =
    'w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1C35EA] focus:ring-3 focus:ring-[#1C35EA]/12 transition-colors';
  const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
        <div>
          <h2
            data-no-scroll-zoom
            className="text-base font-bold text-[#0F172A]"
            style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
          >
            Certificate Details
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every edit updates the live certificate preview immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetForm}
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 cursor-pointer"
          title="Reset form to default values"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="p-5 space-y-6">
        {/* Section 1: Program & Recipient */}
        <div className="space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recipient &amp; Program
          </div>

          <div>
            <label className={labelCls}>Certificate Type</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200/80">
              {(
                [
                  { value: 'student', label: 'Student' },
                  { value: 'professional', label: 'Professional' },
                  { value: 'course_completion', label: 'Course' },
                ] as const
              ).map((opt) => {
                const active = data.type === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleTypeChange(opt.value)}
                    className={`h-8 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#1C35EA] shadow-2xs border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="cert-student-name" className={labelCls}>
              Student Name
            </label>
            <input
              id="cert-student-name"
              type="text"
              value={data.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="e.g. Arjun Subramanian"
              className={inputCls}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="cert-course-name" className="text-xs font-semibold text-slate-700">
                Course Name
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    keyAreas: getDefaultSkillsForCourse(prev.course),
                  }))
                }
                className="text-[11px] font-semibold text-[#1C35EA] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Match Tech Stack</span>
              </button>
            </div>
            <input
              id="cert-course-name"
              type="text"
              list="iamtechni-course-options"
              value={data.course}
              onChange={(e) => updateField('course', e.target.value)}
              placeholder="e.g. DevOps & Cloud Engineering"
              className={inputCls}
            />
            <datalist id="iamtechni-course-options">
              {COURSES.map((courseName) => (
                <option key={courseName} value={courseName} />
              ))}
            </datalist>
          </div>

          {data.type === 'student' && (
            <div>
              <label htmlFor="cert-college" className={labelCls}>
                College / University
              </label>
              <input
                id="cert-college"
                type="text"
                value={data.college ?? ''}
                onChange={(e) => updateField('college', e.target.value)}
                placeholder="e.g. Pondicherry Engineering College"
                className={inputCls}
              />
            </div>
          )}

          {data.type !== 'course_completion' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cert-duration" className={labelCls}>
                  Duration
                </label>
                <select
                  id="cert-duration"
                  value={
                    data.durationDays && data.durationDays > 0
                      ? `days:${Math.round(data.durationDays)}`
                      : `months:${data.durationMonths && data.durationMonths > 0 ? data.durationMonths : 1}`
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.startsWith('days:')) {
                      const days = Math.max(1, Number(val.slice(5)) || 10);
                      onChange((prev) => ({
                        ...prev,
                        durationDays: days,
                        durationMonths: 0,
                      }));
                    } else {
                      const months = Math.max(1, Number(val.slice(7)) || 1);
                      onChange((prev) => ({
                        ...prev,
                        durationDays: 0,
                        durationMonths: months,
                      }));
                    }
                  }}
                  className={inputCls}
                >
                  <option value="days:10">10 days</option>
                  {data.durationDays &&
                    data.durationDays > 0 &&
                    Math.round(data.durationDays) !== 10 && (
                      <option value={`days:${Math.round(data.durationDays)}`}>
                        {Math.round(data.durationDays)} days
                      </option>
                    )}
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                    <option key={m} value={`months:${m}`}>
                      {m} {m === 1 ? 'month' : 'months'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cert-start-date" className={labelCls}>
                  Start Date
                </label>
                <input
                  id="cert-start-date"
                  type="date"
                  value={data.startDate ?? ''}
                  onChange={(e) => updateField('startDate', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cert-end-date" className={labelCls}>
                  End Date
                </label>
                <input
                  id="cert-end-date"
                  type="date"
                  value={data.endDate ?? ''}
                  onChange={(e) => updateField('endDate', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Description & Technologies */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Description &amp; Technologies
            </span>
            {Boolean((data.description ?? '').trim()) && (
              <button
                type="button"
                onClick={() => updateField('description', '')}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#1C35EA] cursor-pointer"
              >
                Use Auto Wording
              </button>
            )}
          </div>

          <div>
            <label htmlFor="cert-description" className={labelCls}>
              Certificate Description (Optional override)
            </label>
            <textarea
              id="cert-description"
              rows={3}
              value={data.description ?? ''}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Leave blank to use tailored IAMTECHNI wording with bold course, duration, and date highlights..."
              className="w-full p-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1C35EA] focus:ring-3 focus:ring-[#1C35EA]/12 transition-colors resize-y"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="cert-skill-input" className="text-xs font-semibold text-slate-700">
                Key Areas of Work / Technologies ({selectedSkills.length}/12)
              </label>
              <button
                type="button"
                onClick={() => updateField('keyAreas', DEVOPS_STACK)}
                className="text-[11px] font-semibold text-[#1C35EA] hover:underline cursor-pointer"
              >
                Load DevOps Stack
              </button>
            </div>

            <div className="flex gap-2">
              <input
                id="cert-skill-input"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill(skillInput);
                  }
                }}
                placeholder="Add technology (e.g. Kubernetes, Docker)"
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => handleAddSkill(skillInput)}
                disabled={!skillInput.trim() || selectedSkills.length >= 12}
                className="h-10 px-3.5 rounded-lg bg-slate-900 hover:bg-[#1C35EA] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-45 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {selectedSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEF4FF] border border-[#DBEAFE] text-xs font-semibold text-[#14205A]"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {PRESET_SKILLS.filter(
                (item) =>
                  !selectedSkills.some(
                    (s) => s.toLowerCase() === item.toLowerCase()
                  )
              )
                .slice(0, 8)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddSkill(preset)}
                    disabled={selectedSkills.length >= 12}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-600 cursor-pointer disabled:opacity-40"
                  >
                    + {preset}
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Section 3: Credential & Verification */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Issuance &amp; Verification
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cert-issue-date" className={labelCls}>
                Issuing Date
              </label>
              <input
                id="cert-issue-date"
                type="date"
                value={data.issueDate}
                onChange={(e) => updateField('issueDate', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="cert-id" className="text-xs font-semibold text-slate-700">
                  Certificate ID
                </label>
                <button
                  type="button"
                  onClick={onGenerateNewId}
                  className="text-[11px] font-semibold text-[#1C35EA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate ID</span>
                </button>
              </div>
              <input
                id="cert-id"
                type="text"
                value={data.certificateId}
                onChange={(e) => handleCertificateIdChange(e.target.value)}
                placeholder="IAMT-STU-2026-XXXXX"
                className={`${inputCls} font-mono uppercase`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="cert-verify-url" className="text-xs font-semibold text-slate-700">
                QR Code / Verification URL
              </label>
              <button
                type="button"
                onClick={() =>
                  updateField(
                    'verificationUrl',
                    `https://www.iamtechni.in/verify/${encodeURIComponent(
                      data.certificateId.trim() || 'IAMT-STU-2026-XXXXX'
                    )}`
                  )
                }
                className="text-[11px] font-semibold text-slate-500 hover:text-[#1C35EA] cursor-pointer"
              >
                Sync with ID
              </button>
            </div>
            <input
              id="cert-verify-url"
              type="url"
              value={data.verificationUrl ?? ''}
              onChange={(e) => updateField('verificationUrl', e.target.value)}
              placeholder="https://www.iamtechni.in/verify/..."
              className={`${inputCls} font-mono text-xs`}
            />
          </div>
        </div>

        {/* Section 4: Authorized Signatory & Optional Partner Badge */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Authorized Signatory &amp; Partner Badge
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cert-manager-name" className={labelCls}>
                Manager Name
              </label>
              <input
                id="cert-manager-name"
                type="text"
                value={data.managerName ?? ''}
                onChange={(e) => updateField('managerName', e.target.value)}
                placeholder="Hari Prasanna.R"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cert-manager-designation" className={labelCls}>
                Manager Designation
              </label>
              <input
                id="cert-manager-designation"
                type="text"
                value={data.managerDesignation ?? ''}
                onChange={(e) => updateField('managerDesignation', e.target.value)}
                placeholder="Founder & CEO"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Signature Image (Optional)</label>
            <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="w-24 h-11 rounded border border-slate-200 bg-white flex items-center justify-center px-2 overflow-hidden shrink-0">
                {data.signatureUrl ? (
                  <img
                    src={data.signatureUrl}
                    alt="Signature preview"
                    className="max-h-9 w-auto object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400 italic">Text Sign</span>
                )}
              </div>

              <label className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e, 'signatureUrl')}
                />
              </label>

              <button
                type="button"
                onClick={() => updateField('signatureUrl', SIGNATURE_URL)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 cursor-pointer"
              >
                Default
              </button>

              {Boolean(data.signatureUrl) && (
                <button
                  type="button"
                  onClick={() => updateField('signatureUrl', '')}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:text-rose-600 text-xs font-medium text-slate-500 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div>
            <label className={labelCls}>Optional Technology Badge</label>
            <div className="flex flex-wrap items-center gap-2">
              {(['none', 'aws', 'custom'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => updateField('logo', opt)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    (data.logo ?? 'none') === opt
                      ? 'bg-[#EEF4FF] border-[#1C35EA] text-[#1C35EA]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt === 'none' ? 'None' : opt === 'aws' ? 'AWS' : 'Custom Upload'}
                </button>
              ))}

              {data.logo === 'custom' && (
                <label className="h-8 px-3 rounded-lg border border-dashed border-[#1C35EA]/50 bg-[#EEF4FF]/50 text-xs font-semibold text-[#1C35EA] inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{data.customLogoUrl ? 'Change File' : 'Choose Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'customLogoUrl')}
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertificateFormPanel;
