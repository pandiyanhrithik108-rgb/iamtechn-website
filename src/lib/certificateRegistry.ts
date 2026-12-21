import type {
  CertificateTemplateData,
  CertificateType,
} from '../components/certificate/CertificateTemplate';
import { SIGNATURE_URL, getDefaultSkillsForCourse } from '../data/certificateSkills';

const LOCAL_CERTIFICATES_KEY = 'iamtechni_generated_certificates_v1';

export interface StoredCertificateRecord {
  certificateId: string;
  updatedAt: string;
  data: CertificateTemplateData;
}

export function generateCertificateId(type: CertificateType = 'student'): string {
  const year = new Date().getFullYear();
  const prefix =
    type === 'course_completion'
      ? 'IAMT-CRS'
      : type === 'professional'
        ? 'IAMT-PRO'
        : 'IAMT-STU';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${year}-${suffix}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultCertificateFormData(): CertificateTemplateData {
  const certId = 'IAMT-STU-2026-DEV01';
  return {
    template: 'new',
    certificateId: certId,
    fullName: 'Arjun Subramanian',
    type: 'student',
    course: 'DevOps & Cloud Engineering',
    durationMonths: 3,
    startDate: '2026-01-12',
    endDate: '2026-04-12',
    issueDate: getTodayIsoDate(),
    college: 'Pondicherry Engineering College',
    keyAreas: getDefaultSkillsForCourse('DevOps & Cloud Engineering'),
    logo: 'none',
    customLogoUrl: '',
    description: '',
    managerName: 'Hari Prasanna.R',
    managerDesignation: 'Founder & CEO',
    signatureUrl: SIGNATURE_URL,
    verificationUrl: `https://www.iamtechni.in/verify/${certId}`,
    status: 'valid',
  };
}

export function getTemplateThumbnailSample(
  template: 'old' | 'new'
): CertificateTemplateData {
  return {
    template,
    certificateId: template === 'new' ? 'IAMT-PRO-2026-ZN84K' : 'IAMT-STU-2026-CL92M',
    fullName: 'Karthik Venkataraman',
    type: 'student',
    course: 'DevOps & Cloud Engineering',
    durationMonths: 3,
    startDate: '2026-01-15',
    endDate: '2026-04-15',
    issueDate: '2026-04-20',
    college: 'Puducherry Technological University',
    keyAreas: ['Kubernetes', 'Linux', 'Docker', 'MySQL', 'Jenkins', 'Ansible', 'Puppet'],
    logo: 'none',
    managerName: 'Hari Prasanna.R',
    managerDesignation: 'Founder & CEO',
    signatureUrl: SIGNATURE_URL,
    verificationUrl: `https://www.iamtechni.in/verify/${
      template === 'new' ? 'IAMT-PRO-2026-ZN84K' : 'IAMT-STU-2026-CL92M'
    }`,
    status: 'valid',
  };
}

export function listSavedCertificates(): StoredCertificateRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CERTIFICATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredCertificateRecord =>
        Boolean(item) &&
        typeof (item as StoredCertificateRecord).certificateId === 'string' &&
        Boolean((item as StoredCertificateRecord).data)
    );
  } catch {
    return [];
  }
}

export function saveCertificateToRegistry(
  data: CertificateTemplateData
): StoredCertificateRecord[] {
  if (typeof window === 'undefined') return [];
  const normalizedId = (data.certificateId ?? '').trim().toUpperCase();
  if (!normalizedId) return listSavedCertificates();

  const recordData: CertificateTemplateData = {
    ...data,
    certificateId: normalizedId,
    status: data.status ?? 'valid',
  };

  const nextRecord: StoredCertificateRecord = {
    certificateId: normalizedId,
    updatedAt: new Date().toISOString(),
    data: recordData,
  };

  try {
    const existing = listSavedCertificates().filter(
      (item) => item.certificateId.toUpperCase() !== normalizedId
    );
    const updated = [nextRecord, ...existing].slice(0, 30);
    window.localStorage.setItem(LOCAL_CERTIFICATES_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return listSavedCertificates();
  }
}

export function findSavedCertificateById(
  rawId: string
): CertificateTemplateData | null {
  const target = rawId.trim().toUpperCase();
  if (!target) return null;
  const records = listSavedCertificates();
  const match = records.find(
    (item) => item.certificateId.toUpperCase() === target
  );
  return match ? match.data : null;
}

export function deleteSavedCertificateById(
  rawId: string
): StoredCertificateRecord[] {
  if (typeof window === 'undefined') return [];
  const target = rawId.trim().toUpperCase();
  try {
    const next = listSavedCertificates().filter(
      (item) => item.certificateId.toUpperCase() !== target
    );
    window.localStorage.setItem(LOCAL_CERTIFICATES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return listSavedCertificates();
  }
}
