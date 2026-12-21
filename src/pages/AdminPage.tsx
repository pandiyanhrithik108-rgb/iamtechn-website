import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  deleteDoc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import {
  AlertCircle,
  Award,
  Ban,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Maximize2,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { ADMIN_EMAILS } from '../config/admins';
import { IamtechniLogo } from '../components/common/IamtechniLogo';
import { COURSES } from '../data/internship';
import { coursesData } from '../data/coursesData';
import {
  CERTIFICATE_SKILLS,
  getDefaultSkillsForCourse,
} from '../data/certificateSkills';
import {
  CertificateTemplate,
  formatCertificateDate,
  type CertificateLogoOption,
  type CertificateTemplateData,
  type CertificateType,
} from '../components/certificate/CertificateTemplate';

type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'completed';
type AdminTab = 'applications' | 'certificates' | 'recycleBin';
type CertificateStatus = 'valid' | 'revoked';

interface InternshipApplicationRecord {
  id: string;
  applicationId: string;
  type: 'student' | 'professional';
  status: ApplicationStatus;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  course: string;
  durationMonths: number;
  durationDays?: number;
  startDate: string;
  endDate: string;
  college: string;
  degree: string;
  department: string;
  semester: string;
  qualification: string;
  currentlyWorking: boolean;
  company: string;
  designation: string;
  createdAt: Timestamp | Date | null;
  adminNote: string;
  reviewedAt: Timestamp | Date | null;
  reviewedBy: string;
  certificateId: string;
  isDeleted?: boolean;
  deletedAt?: Timestamp | Date | null;
}

interface CertificateRecord {
  id: string;
  certificateId: string;
  fullName: string;
  email?: string;
  type: CertificateType;
  course: string;
  durationMonths: number;
  durationDays?: number;
  startDate: string;
  endDate: string;
  issueDate: string;
  college: string;
  keyAreas: string[];
  logo: CertificateLogoOption;
  customLogoUrl: string;
  status: CertificateStatus;
  applicationId: string;
  createdAt: Timestamp | Date | null;
  createdBy: string;
  isDeleted?: boolean;
  deletedAt?: Timestamp | Date | null;
}

const CERTIFICATE_DURATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const CERT_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRandomCode(length = 5): string {
  let result = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * CERT_ID_ALPHABET.length);
    result += CERT_ID_ALPHABET[idx];
  }
  return result;
}

function buildAutoCertificateId(
  type: CertificateType,
  issueDateStr: string,
  code: string
): string {
  const prefix =
    type === 'course_completion'
      ? 'CRS'
      : type === 'student'
        ? 'STU'
        : 'PRO';
  const year = /^\d{4}/.test(issueDateStr)
    ? issueDateStr.slice(0, 4)
    : String(new Date().getFullYear());
  return `IAMT-${prefix}-${year}-${code}`;
}

function getTodayDateString(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  if (y && m && d) return `${y}-${m}-${d}`;
  return now.toISOString().slice(0, 10);
}

function toJsDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (typeof val === 'object' && val !== null) {
    const obj = val as { seconds?: unknown; _seconds?: unknown };
    const secs =
      typeof obj.seconds === 'number'
        ? obj.seconds
        : typeof obj._seconds === 'number'
          ? obj._seconds
          : null;
    if (secs !== null && Number.isFinite(secs)) {
      const parsed = new Date(secs * 1000);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof val === 'string' && val.trim()) {
    const parsed = new Date(val.trim());
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function formatIndiaDateTime(val: unknown): string {
  const date = toJsDate(val);
  if (!date || Number.isNaN(date.getTime())) return '-';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);

  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const dayPeriod = get('dayPeriod').toUpperCase();
  return `${get('day')} ${get('month')} ${get('year')}, ${get('hour')}:${get('minute')} ${dayPeriod}`;
}

function formatDateShort(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${d} ${months[m - 1]} ${y}`;
}

function isValidIsoDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function normalizeDateToIsoInput(raw: unknown): string {
  if (!raw) return '';
  if (
    raw instanceof Date ||
    typeof (raw as { toDate?: () => Date }).toDate === 'function' ||
    (typeof raw === 'object' &&
      raw !== null &&
      (typeof (raw as { seconds?: unknown }).seconds === 'number' ||
        typeof (raw as { _seconds?: unknown })._seconds === 'number'))
  ) {
    const d = toJsDate(raw);
    if (!d || Number.isNaN(d.getTime())) return '';
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (y && m && day) {
      const iso = `${y}-${m}-${day}`;
      return isValidIsoDateString(iso) ? iso : '';
    }
    return '';
  }

  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (isValidIsoDateString(trimmed)) return trimmed;

  // ISO datetime string (e.g. "2026-11-19T10:30:00.000Z")
  const isoDateTimeMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoDateTimeMatch && isValidIsoDateString(isoDateTimeMatch[1])) {
    return isoDateTimeMatch[1];
  }

  // YYYY/MM/DD
  const ymdSlash = trimmed.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (ymdSlash) {
    const candidate = `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
    if (isValidIsoDateString(candidate)) return candidate;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const candidate = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    if (isValidIsoDateString(candidate)) return candidate;
  }

  const monthNames = [
    'jan',
    'feb',
    'mar',
    'apr',
    'may',
    'jun',
    'jul',
    'aug',
    'sep',
    'oct',
    'nov',
    'dec',
  ];

  // D MMM YYYY / DD-MMM-YYYY (e.g. "15 Jan 2025" or "15-Jan-2025")
  const textDateMatch = trimmed.match(/^(\d{1,2})[\s-]+([A-Za-z]+),?[\s-]+(\d{4})$/);
  if (textDateMatch) {
    const mIdx = monthNames.indexOf(textDateMatch[2].slice(0, 3).toLowerCase());
    if (mIdx >= 0) {
      const candidate = `${textDateMatch[3]}-${String(mIdx + 1).padStart(2, '0')}-${textDateMatch[1].padStart(2, '0')}`;
      if (isValidIsoDateString(candidate)) return candidate;
    }
  }

  // MMM D, YYYY (e.g. "Nov 19, 2026")
  const monthFirstMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monthFirstMatch) {
    const mIdx = monthNames.indexOf(monthFirstMatch[1].slice(0, 3).toLowerCase());
    if (mIdx >= 0) {
      const candidate = `${monthFirstMatch[3]}-${String(mIdx + 1).padStart(2, '0')}-${monthFirstMatch[2].padStart(2, '0')}`;
      if (isValidIsoDateString(candidate)) return candidate;
    }
  }

  return '';
}

function normalizeRecordCertificateType(raw: unknown): CertificateType {
  const val = String(raw ?? '').trim().toLowerCase();
  if (
    val === 'course_completion' ||
    val === 'course' ||
    val === 'certification' ||
    val === 'course completion'
  ) {
    return 'course_completion';
  }
  if (val === 'professional') return 'professional';
  return 'student';
}

function formatDuration(months: number, days?: number): string {
  if (typeof days === 'number' && Number.isFinite(days) && days > 0) {
    const rounded = Math.round(days);
    return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
  }
  if (!months || Number.isNaN(months)) return '-';
  return `${months} ${months === 1 ? 'month' : 'months'}`;
}

function normalizeStatus(raw: unknown): ApplicationStatus {
  if (raw === 'approved' || raw === 'rejected' || raw === 'completed') {
    return raw;
  }
  return 'pending';
}

function getStatusBadgeClasses(status: ApplicationStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-blue-50 text-[#1C35EA] border-blue-200';
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200';
  }
}

function formatStatusLabel(status: ApplicationStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function extractFirebaseErrorCode(err: unknown): string {
  const code = (err as { code?: string })?.code;
  if (code) return code;
  const msg = (err as { message?: string })?.message;
  return msg || 'unknown-error';
}

const AdminPage: React.FC = () => {
  // Auth state
  const [authResolved, setAuthResolved] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  // Active top-level tab
  const [activeTab, setActiveTab] = useState<AdminTab>('applications');

  // Applications data state
  const [applications, setApplications] = useState<InternshipApplicationRecord[]>([]);
  const [deletedApplications, setDeletedApplications] = useState<InternshipApplicationRecord[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [dataErrorCode, setDataErrorCode] = useState<string | null>(null);

  // Applications Filters
  const [typeFilter, setTypeFilter] = useState<'all' | 'student' | 'professional'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Side panel & actions state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [isRejectingPrompt, setIsRejectingPrompt] = useState(false);
  const [rejectNoteDraft, setRejectNoteDraft] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionErrorCode, setActionErrorCode] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isTouchOrMobileDevice, setIsTouchOrMobileDevice] = useState(false);

  // Certificates data state
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [deletedCertificates, setDeletedCertificates] = useState<CertificateRecord[]>([]);
  const [isCertificatesLoading, setIsCertificatesLoading] = useState(false);
  const [certificatesErrorCode, setCertificatesErrorCode] = useState<string | null>(null);
  const [certificateSearchQuery, setCertificateSearchQuery] = useState('');

  // Certificate Generator Form state
  const [certType, setCertType] = useState<CertificateType>('student');
  const [certFullName, setCertFullName] = useState('');
  const [certCandidateEmail, setCertCandidateEmail] = useState('');
  const [certCourseName, setCertCourseName] = useState('');
  const [certLogo, setCertLogo] = useState<CertificateLogoOption>('none');
  const [customLogoPreviewUrl, setCustomLogoPreviewUrl] = useState<string>('');
  const [customLogoDataUrl, setCustomLogoDataUrl] = useState<string>('');
  const [customLogoFileName, setCustomLogoFileName] = useState<string>('');
  const [customLogoDimensions, setCustomLogoDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [customLogoError, setCustomLogoError] = useState<string | null>(null);
  const customLogoObjectUrlRef = useRef<string | null>(null);
  const customLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [certCourseSelect, setCertCourseSelect] = useState<string>('Data Analytics');
  const [certCourseOther, setCertCourseOther] = useState('');
  const [certDurationMonths, setCertDurationMonths] = useState<number>(3);
  const [certDurationDays, setCertDurationDays] = useState<number>(0);
  const [certStartDate, setCertStartDate] = useState('');
  const [certEndDate, setCertEndDate] = useState('');
  const [certIssueDate, setCertIssueDate] = useState<string>(() => getTodayDateString());
  const [certCollege, setCertCollege] = useState('');
  const [certKeyAreas, setCertKeyAreas] = useState<string[]>(() =>
    getDefaultSkillsForCourse('Data Analytics')
  );
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [certCourseKeyAreas, setCertCourseKeyAreas] = useState<string[]>([]);
  const [courseCustomSkillInput, setCourseCustomSkillInput] = useState('');
  const [certCustomId, setCertCustomId] = useState('');
  const [previewRandomCode, setPreviewRandomCode] = useState<string>(() =>
    generateRandomCode(5)
  );

  // Linked application when pre-filled from Applications tab
  const [linkedAppDocId, setLinkedAppDocId] = useState<string | null>(null);
  const [linkedAppPublicId, setLinkedAppPublicId] = useState<string>('');
  const [linkedAppEmail, setLinkedAppEmail] = useState<string>('');
  const [linkedAppPhone, setLinkedAppPhone] = useState<string>('');

  // Certificate Generation / Actions status
  const [isGeneratingCert, setIsGeneratingCert] = useState(false);
  const [certFormError, setCertFormError] = useState<string | null>(null);
  const [certFirebaseErrorCode, setCertFirebaseErrorCode] = useState<string | null>(null);
  const [generatedCert, setGeneratedCert] = useState<CertificateTemplateData | null>(null);
  const [updatingCertId, setUpdatingCertId] = useState<string | null>(null);

  // Edit Certificate / Internship record modal state
  const [editingCert, setEditingCert] = useState<CertificateRecord | null>(null);
  const [editCertificateId, setEditCertificateId] = useState('');
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editType, setEditType] = useState<CertificateType>('student');
  const [editCourse, setEditCourse] = useState('');
  const [editDurationMonths, setEditDurationMonths] = useState<number>(3);
  const [editDurationDays, setEditDurationDays] = useState<number>(0);
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editIssueDate, setEditIssueDate] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [editStatus, setEditStatus] = useState<CertificateStatus>('valid');
  const [editKeyAreas, setEditKeyAreas] = useState<string[]>([]);
  const [editCustomSkillInput, setEditCustomSkillInput] = useState('');
  const [editFormError, setEditFormError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Preview Modal & PDF Capture state
  const [fullPreviewCert, setFullPreviewCert] = useState<CertificateTemplateData | null>(
    null
  );
  const [downloadingCertId, setDownloadingCertId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfRenderData, setPdfRenderData] = useState<CertificateTemplateData | null>(null);
  const pdfCaptureRef = useRef<HTMLDivElement | null>(null);
  const previewWrapperRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 820) {
      return Math.min(1, Math.max(0.25, (window.innerWidth - 68) / 794));
    }
    return 0.65;
  });
  const modalPreviewWrapperRef = useRef<HTMLDivElement | null>(null);
  const [modalPreviewScale, setModalPreviewScale] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 820) {
      return Math.min(1, Math.max(0.25, (window.innerWidth - 48) / 794));
    }
    return 1;
  });

  const isAdmin = useMemo(() => {
    const userEmail = (user?.email ?? '').trim().toLowerCase();
    if (!userEmail) return false;
    return ADMIN_EMAILS.some((allowed) => allowed.trim().toLowerCase() === userEmail);
  }, [user]);

  const selectedApp = useMemo(
    () => applications.find((item) => item.id === selectedId) ?? null,
    [applications, selectedId]
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    if (!auth) {
      setAuthResolved(true);
      setAuthErrorCode('firebase/not-configured');
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthResolved(true);
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore snapshot listener for internshipApplications ONLY when authenticated admin is verified
  useEffect(() => {
    if (!authResolved || !user || !isAdmin || !db) {
      setApplications([]);
      setIsDataLoading(false);
      return;
    }

    setIsDataLoading(true);
    setDataErrorCode(null);

    const q = query(
      collection(db, 'internshipApplications'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: InternshipApplicationRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            applicationId: String(d.applicationId ?? ''),
            type: d.type === 'professional' ? 'professional' : 'student',
            status: normalizeStatus(d.status),
            fullName: String(d.fullName ?? ''),
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            address: String(d.address ?? ''),
            area: String(d.area ?? ''),
            city: String(d.city ?? ''),
            state: String(d.state ?? ''),
            pincode: String(d.pincode ?? ''),
            course: String(d.course ?? ''),
            durationMonths: Number(d.durationMonths ?? 0),
            durationDays: Number(d.durationDays ?? 0),
            startDate: String(d.startDate ?? ''),
            endDate: String(d.endDate ?? ''),
            college: String(d.college ?? ''),
            degree: String(d.degree ?? ''),
            department: String(d.department ?? ''),
            semester: String(d.semester ?? ''),
            qualification: String(d.qualification ?? ''),
            currentlyWorking: Boolean(d.currentlyWorking),
            company: String(d.company ?? ''),
            designation: String(d.designation ?? ''),
            createdAt: (d.createdAt as Timestamp | Date | null) ?? null,
            adminNote: String(d.adminNote ?? ''),
            reviewedAt: (d.reviewedAt as Timestamp | Date | null) ?? null,
            reviewedBy: String(d.reviewedBy ?? ''),
            certificateId: String(d.certificateId ?? ''),
            isDeleted: Boolean(d.isDeleted),
            deletedAt: (d.deletedAt as Timestamp | Date | null) ?? null,
          };
        });
        setApplications(rows.filter((row) => !row.isDeleted));
        setDeletedApplications(rows.filter((row) => row.isDeleted));
        setIsDataLoading(false);
      },
      (err) => {
        setDataErrorCode(extractFirebaseErrorCode(err));
        setIsDataLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authResolved, user, isAdmin]);

  // Attach Firestore snapshot listener for certificates ONLY when authenticated admin is verified
  useEffect(() => {
    if (!authResolved || !user || !isAdmin || !db) {
      setCertificates([]);
      setIsCertificatesLoading(false);
      return;
    }

    setIsCertificatesLoading(true);
    setCertificatesErrorCode(null);

    // Query all certificates without orderBy('createdAt') so older records lacking createdAt are also returned
    const q = query(collection(db, 'certificates'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: CertificateRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const normalizedType = normalizeRecordCertificateType(d.type);
          const parsedDuration = Number(d.durationMonths ?? 1);
          const parsedDays = Number(d.durationDays ?? 0);
          const validDays =
            normalizedType === 'course_completion'
              ? 0
              : Number.isFinite(parsedDays) && parsedDays > 0
                ? Math.round(parsedDays)
                : 0;
          const normalizedIssueDate =
            normalizeDateToIsoInput(d.issueDate) ||
            (typeof d.issueDate === 'string' ? d.issueDate.trim() : '');
          const normalizedStartDate =
            normalizeDateToIsoInput(d.startDate) ||
            (typeof d.startDate === 'string' ? d.startDate.trim() : '');
          const normalizedEndDate =
            normalizeDateToIsoInput(d.endDate) ||
            (typeof d.endDate === 'string' ? d.endDate.trim() : '');
          return {
            id: docSnap.id,
            certificateId: String(d.certificateId ?? docSnap.id).trim() || docSnap.id,
            fullName: String(d.fullName ?? ''),
            email: String(d.email ?? '').trim().toLowerCase(),
            type: normalizedType,
            course: String(d.course ?? ''),
            durationMonths:
              normalizedType === 'course_completion' || validDays > 0
                ? 0
                : Number.isFinite(parsedDuration) && parsedDuration > 0
                  ? parsedDuration
                  : 1,
            durationDays: validDays,
            startDate: normalizedStartDate,
            endDate: normalizedEndDate,
            issueDate: normalizedIssueDate,
            college: String(d.college ?? ''),
            keyAreas: Array.isArray(d.keyAreas)
              ? d.keyAreas.map((item) => String(item)).slice(0, 12)
              : [],
            logo:
              d.logo === 'aws' ? 'aws' : d.logo === 'custom' ? 'custom' : 'none',
            customLogoUrl:
              typeof d.customLogoUrl === 'string' ? d.customLogoUrl : '',
            status:
              String(d.status ?? '').trim().toLowerCase() === 'revoked'
                ? 'revoked'
                : 'valid',
            applicationId: String(d.applicationId ?? ''),
            createdAt: (d.createdAt as Timestamp | Date | null) ?? null,
            createdBy: String(d.createdBy ?? ''),
            isDeleted: Boolean(d.isDeleted),
            deletedAt: (d.deletedAt as Timestamp | Date | null) ?? null,
          };
        });
        rows.sort((a, b) => {
          const aTime = toJsDate(a.createdAt)?.getTime() ?? 0;
          const bTime = toJsDate(b.createdAt)?.getTime() ?? 0;
          if (aTime !== bTime) return bTime - aTime;
          const aIssue = normalizeDateToIsoInput(a.issueDate);
          const bIssue = normalizeDateToIsoInput(b.issueDate);
          if (aIssue !== bIssue) return bIssue.localeCompare(aIssue);
          return b.certificateId.localeCompare(a.certificateId);
        });
        setCertificates(rows.filter((row) => !row.isDeleted));
        setDeletedCertificates(rows.filter((row) => row.isDeleted));
        setIsCertificatesLoading(false);
      },
      (err) => {
        setCertificatesErrorCode(extractFirebaseErrorCode(err));
        setIsCertificatesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authResolved, user, isAdmin]);

  // Responsive scale calculation for live certificate preview via ResizeObserver
  useEffect(() => {
    if (activeTab !== 'certificates') return;
    const el = previewWrapperRef.current;
    if (!el) return;

    const updateFromWidth = (width: number) => {
      if (width > 0) {
        const available =
          typeof window !== 'undefined' && window.innerWidth < 820
            ? Math.min(width, window.innerWidth - 64)
            : width;
        const nextScale =
          available >= 794 ? 1 : Math.max(0.25, (available - 2) / 794);
        setPreviewScale(nextScale);
      }
    };

    updateFromWidth(el.getBoundingClientRect().width || el.clientWidth);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width =
            entry.contentRect?.width ||
            el.getBoundingClientRect().width ||
            el.clientWidth;
          updateFromWidth(width);
        }
      });
      observer.observe(el);
    }

    const handleResize = () => {
      updateFromWidth(el.getBoundingClientRect().width || el.clientWidth);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [activeTab]);

  // Responsive scale calculation for full-size preview modal via ResizeObserver
  useEffect(() => {
    if (!fullPreviewCert) return;
    const el = modalPreviewWrapperRef.current;
    if (!el) return;

    const updateFromWidth = (width: number) => {
      if (width > 0) {
        const available =
          typeof window !== 'undefined' && window.innerWidth < 820
            ? Math.min(width, window.innerWidth - 40)
            : width;
        const nextScale =
          available >= 794 ? 1 : Math.max(0.25, (available - 2) / 794);
        setModalPreviewScale(nextScale);
      }
    };

    updateFromWidth(el.getBoundingClientRect().width || el.clientWidth);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width =
            entry.contentRect?.width ||
            el.getBoundingClientRect().width ||
            el.clientWidth;
          updateFromWidth(width);
        }
      });
      observer.observe(el);
    }

    const handleResize = () => {
      updateFromWidth(el.getBoundingClientRect().width || el.clientWidth);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [fullPreviewCert]);

  // Sync draft note whenever a different application is opened
  useEffect(() => {
    if (selectedApp) {
      setNoteDraft(selectedApp.adminNote ?? '');
      setIsRejectingPrompt(false);
      setRejectNoteDraft(selectedApp.adminNote ?? '');
      setActionErrorCode(null);
    }
  }, [selectedApp?.id]);

  // Close side panel, edit modal, or full preview modal on Escape key
  useEffect(() => {
    if (!selectedId && !fullPreviewCert && !editingCert) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingCert && !isSavingEdit) {
          setEditingCert(null);
          setEditFormError(null);
        } else if (fullPreviewCert) {
          setFullPreviewCert(null);
        } else if (selectedId) {
          setSelectedId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, fullPreviewCert, editingCert, isSavingEdit]);

  // Auto-hide toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!pdfError) return;
    const timer = setTimeout(() => setPdfError(null), 6000);
    return () => clearTimeout(timer);
  }, [pdfError]);

  // Detect phone/tablet (touch devices or viewport < 768px) for Call action behavior
  useEffect(() => {
    const checkDevice = () => {
      if (typeof window === 'undefined') return;
      const isNarrow = window.innerWidth < 768;
      const isCoarsePointer =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchOrMobileDevice(isNarrow || isCoarsePointer);
    };
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  const copyToClipboard = async (text: string, successToast: string) => {
    if (!text) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setToastMessage(successToast);
  };

  const handleGoogleSignIn = async () => {
    setAuthErrorCode(null);
    if (!auth) {
      setAuthErrorCode('firebase/not-configured');
      return;
    }
    setIsSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthErrorCode(extractFirebaseErrorCode(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthErrorCode(null);
    setSelectedId(null);
    setFullPreviewCert(null);
    if (!auth) {
      setUser(null);
      return;
    }
    try {
      await signOut(auth);
    } catch (err) {
      setAuthErrorCode(extractFirebaseErrorCode(err));
    }
  };

  // Stats
  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let completed = 0;
    for (const app of applications) {
      if (app.status === 'pending') pending += 1;
      else if (app.status === 'approved') approved += 1;
      else if (app.status === 'rejected') rejected += 1;
      else if (app.status === 'completed') completed += 1;
    }
    return {
      total: applications.length,
      pending,
      approved,
      rejected,
      completed,
    };
  }, [applications]);

  // Dynamic Course options built from Firestore data
  const courseOptions = useMemo(() => {
    const set = new Set<string>();
    for (const app of applications) {
      if (app.course.trim()) set.add(app.course.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [applications]);

  // Client-side filtered applications list
  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\s+/g, '');

    return applications.filter((app) => {
      if (typeFilter !== 'all' && app.type !== typeFilter) return false;
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (courseFilter !== 'all' && app.course !== courseFilter) return false;

      if (q) {
        const matchesName = app.fullName.toLowerCase().includes(q);
        const matchesEmail = app.email.toLowerCase().includes(q);
        const matchesPhone = app.phone.replace(/\s+/g, '').toLowerCase().includes(qDigits);
        const matchesId = app.applicationId.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesPhone && !matchesId) {
          return false;
        }
      }
      return true;
    });
  }, [applications, typeFilter, statusFilter, courseFilter, searchQuery]);

  // Client-side filtered certificates list
  const filteredCertificates = useMemo(() => {
    const q = certificateSearchQuery.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (cert) =>
        cert.fullName.toLowerCase().includes(q) ||
        cert.certificateId.toLowerCase().includes(q)
    );
  }, [certificates, certificateSearchQuery]);

  const isCourseCompletionCert = certType === 'course_completion';

  const resolvedCertCourse = isCourseCompletionCert
    ? certCourseName.trim()
    : certCourseSelect === 'Other'
      ? certCourseOther.trim()
      : certCourseSelect.trim();

  const previewCertificateId = useMemo(() => {
    if (!isCourseCompletionCert && certCustomId.trim()) return certCustomId.trim();
    if (generatedCert?.certificateId) return generatedCert.certificateId;
    return buildAutoCertificateId(certType, certIssueDate, previewRandomCode);
  }, [
    isCourseCompletionCert,
    certCustomId,
    generatedCert?.certificateId,
    certType,
    certIssueDate,
    previewRandomCode,
  ]);

  const livePreviewData: CertificateTemplateData = useMemo(
    () => ({
      certificateId: previewCertificateId,
      fullName: certFullName,
      type: certType,
      course: resolvedCertCourse,
      durationMonths: isCourseCompletionCert || certDurationDays > 0 ? 0 : certDurationMonths,
      durationDays: isCourseCompletionCert ? 0 : certDurationDays,
      startDate: isCourseCompletionCert ? '' : certStartDate,
      endDate: isCourseCompletionCert ? '' : certEndDate,
      issueDate: certIssueDate,
      college: certType === 'student' ? certCollege : '',
      keyAreas: isCourseCompletionCert ? certCourseKeyAreas : certKeyAreas,
      logo: certLogo,
      customLogoUrl:
        certLogo === 'custom'
          ? customLogoDataUrl || customLogoPreviewUrl
          : '',
      status: 'valid',
    }),
    [
      previewCertificateId,
      certFullName,
      certType,
      resolvedCertCourse,
      isCourseCompletionCert,
      certDurationMonths,
      certDurationDays,
      certStartDate,
      certEndDate,
      certIssueDate,
      certCollege,
      certKeyAreas,
      certCourseKeyAreas,
      certLogo,
      customLogoDataUrl,
      customLogoPreviewUrl,
    ]
  );

  const handleExportCsv = () => {
    const headers = [
      'Application ID',
      'Type',
      'Status',
      'Full Name',
      'Email',
      'Phone',
      'Address',
      'Area',
      'City',
      'State',
      'PIN Code',
      'Course',
      'Duration',
      'Start Date',
      'End Date',
      'College',
      'Degree',
      'Department',
      'Semester',
      'Qualification',
      'Currently Working',
      'Company',
      'Designation',
      'Submitted At',
      'Admin Note',
      'Reviewed By',
      'Reviewed At',
    ];

    const rows = filteredApplications.map((app) => [
      app.applicationId,
      app.type === 'student' ? 'Student' : 'Professional',
      formatStatusLabel(app.status),
      app.fullName,
      app.email,
      app.phone,
      app.address,
      app.area,
      app.city,
      app.state,
      app.pincode,
      app.course,
      formatDuration(app.durationMonths, app.durationDays),
      app.startDate,
      app.endDate,
      app.type === 'student' ? app.college : '',
      app.type === 'student' ? app.degree : '',
      app.type === 'student' ? app.department : '',
      app.type === 'student' ? app.semester : '',
      app.type === 'professional' ? app.qualification : '',
      app.type === 'professional' ? (app.currentlyWorking ? 'Yes' : 'No') : '',
      app.type === 'professional' ? app.company : '',
      app.type === 'professional' ? app.designation : '',
      formatIndiaDateTime(app.createdAt),
      app.adminNote,
      app.reviewedBy,
      formatIndiaDateTime(app.reviewedAt),
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `internship-applications-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUpdateApplication = async (
    nextStatus: ApplicationStatus,
    nextNote: string,
    successLabel: string
  ) => {
    if (!selectedApp || !user || !db) return;
    setActionErrorCode(null);
    setIsUpdating(true);
    try {
      await updateDoc(doc(db, 'internshipApplications', selectedApp.id), {
        status: nextStatus,
        adminNote: nextNote.trim(),
        reviewedAt: serverTimestamp(),
        reviewedBy: user.email || '',
      });
      setNoteDraft(nextNote.trim());
      setIsRejectingPrompt(false);
      setToastMessage(successLabel);
    } catch (err) {
      setActionErrorCode(extractFirebaseErrorCode(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const resetFilters = () => {
    setTypeFilter('all');
    setStatusFilter('all');
    setCourseFilter('all');
    setSearchQuery('');
  };

  const moveToRecycleBin = async (recordType: 'application' | 'certificate', recordId: string) => {
    if (!db || !user) return;
    if (!window.confirm('Move this record to the Recycle Bin?')) return;
    try {
      const collectionName = recordType === 'application' ? 'internshipApplications' : 'certificates';
      await updateDoc(doc(db, collectionName, recordId), { isDeleted: true, deletedAt: serverTimestamp(), deletedBy: user.email || '' });
      if (selectedId === recordId) setSelectedId(null);
      setToastMessage('Record moved to the Recycle Bin.');
    } catch (err) { setActionErrorCode(extractFirebaseErrorCode(err)); }
  };

  const restoreFromRecycleBin = async (recordType: 'application' | 'certificate', recordId: string) => {
    if (!db) return;
    try {
      const collectionName = recordType === 'application' ? 'internshipApplications' : 'certificates';
      await updateDoc(doc(db, collectionName, recordId), { isDeleted: false, deletedAt: null, deletedBy: '' });
      setToastMessage('Record restored.');
    } catch (err) { setActionErrorCode(extractFirebaseErrorCode(err)); }
  };

  const deleteForever = async (recordType: 'application' | 'certificate', recordId: string) => {
    if (!db) return;
    if (!window.confirm('This cannot be undone. Delete permanently?')) return;
    try {
      const collectionName = recordType === 'application' ? 'internshipApplications' : 'certificates';
      await deleteDoc(doc(db, collectionName, recordId));
      setToastMessage('Record permanently deleted.');
    } catch (err) { setActionErrorCode(extractFirebaseErrorCode(err)); }
  };

  // Pre-fill Certificates tab from a completed application
  const handlePrefillCertificateFromApplication = (app: InternshipApplicationRecord) => {
    setCertFormError(null);
    setCertFirebaseErrorCode(null);
    setGeneratedCert(null);

    setCertType(app.type);
    setCertFullName(app.fullName);
    setCertCandidateEmail(app.email || '');

    const matchedStandardCourse = COURSES.find(
      (c) => c !== 'Other' && c.toLowerCase() === app.course.trim().toLowerCase()
    );
    if (matchedStandardCourse) {
      setCertCourseSelect(matchedStandardCourse);
      setCertCourseOther('');
      setCertKeyAreas(getDefaultSkillsForCourse(matchedStandardCourse));
    } else if (app.course.trim()) {
      setCertCourseSelect('Other');
      setCertCourseOther(app.course.trim());
      setCertKeyAreas(getDefaultSkillsForCourse(app.course.trim()));
    } else {
      setCertCourseSelect('Data Analytics');
      setCertCourseOther('');
      setCertKeyAreas(getDefaultSkillsForCourse('Data Analytics'));
    }

    const validDays =
      app.durationDays && Number.isFinite(app.durationDays) && app.durationDays > 0
        ? Math.round(app.durationDays)
        : 0;
    const validDuration =
      validDays > 0
        ? 0
        : app.durationMonths >= 1 && app.durationMonths <= 12
          ? app.durationMonths
          : 3;
    setCertDurationDays(validDays);
    setCertDurationMonths(validDuration);
    setCertStartDate(app.startDate || '');
    setCertEndDate(app.endDate || '');
    setCertIssueDate(getTodayDateString());
    setCertCollege(app.type === 'student' ? app.college : '');
    setCertCustomId(app.certificateId || '');
    setPreviewRandomCode(generateRandomCode(5));

    setLinkedAppDocId(app.id);
    setLinkedAppPublicId(app.applicationId || '');
    setLinkedAppEmail(app.email || '');
    setLinkedAppPhone(app.phone || '');

    setSelectedId(null);
    setActiveTab('certificates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearLinkedApplication = () => {
    setLinkedAppDocId(null);
    setLinkedAppPublicId('');
    setLinkedAppEmail('');
    setLinkedAppPhone('');
  };

  const handleCourseSelectChange = (nextCourse: string) => {
    setCertCourseSelect(nextCourse);
    setGeneratedCert(null);
    setCertKeyAreas(getDefaultSkillsForCourse(nextCourse));
  };

  const handleToggleSkill = (skillName: string) => {
    setGeneratedCert(null);
    setCertKeyAreas((prev) => {
      if (prev.includes(skillName)) {
        return prev.filter((s) => s !== skillName);
      }
      if (prev.length >= 12) {
        setToastMessage('Maximum 12 key areas allowed.');
        return prev;
      }
      return [...prev, skillName];
    });
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkillInput.trim();
    if (!trimmed) return;
    if (certKeyAreas.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setCustomSkillInput('');
      return;
    }
    if (certKeyAreas.length >= 12) {
      setToastMessage('Maximum 12 key areas allowed.');
      return;
    }
    setGeneratedCert(null);
    setCertKeyAreas((prev) => [...prev, trimmed]);
    setCustomSkillInput('');
  };

  const handleToggleCourseSkill = (skillName: string) => {
    setGeneratedCert(null);
    setCertCourseKeyAreas((prev) => {
      if (prev.includes(skillName)) {
        return prev.filter((s) => s !== skillName);
      }
      if (prev.length >= 12) {
        setToastMessage('Maximum 12 key areas allowed.');
        return prev;
      }
      return [...prev, skillName];
    });
  };

  const handleAddCourseCustomSkill = () => {
    const trimmed = courseCustomSkillInput.trim();
    if (!trimmed) return;
    if (certCourseKeyAreas.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setCourseCustomSkillInput('');
      return;
    }
    if (certCourseKeyAreas.length >= 12) {
      setToastMessage('Maximum 12 key areas allowed.');
      return;
    }
    setGeneratedCert(null);
    setCertCourseKeyAreas((prev) => [...prev, trimmed]);
    setCourseCustomSkillInput('');
  };

  useEffect(() => {
    return () => {
      if (customLogoObjectUrlRef.current) {
        URL.revokeObjectURL(customLogoObjectUrlRef.current);
        customLogoObjectUrlRef.current = null;
      }
    };
  }, []);

  const handleRemoveCustomLogo = () => {
    if (customLogoObjectUrlRef.current) {
      URL.revokeObjectURL(customLogoObjectUrlRef.current);
      customLogoObjectUrlRef.current = null;
    }
    setCustomLogoPreviewUrl('');
    setCustomLogoDataUrl('');
    setCustomLogoFileName('');
    setCustomLogoDimensions(null);
    setCustomLogoError(null);
    setGeneratedCert(null);
    if (customLogoFileInputRef.current) {
      customLogoFileInputRef.current.value = '';
    }
  };

  const handleCustomLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCustomLogoError(null);
    setCertFormError(null);

    const allowedMimeTypes = new Set([
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/svg+xml',
      'image/webp',
    ]);
    const hasAllowedExt = /\.(png|jpe?g|svg|webp)$/i.test(file.name);

    if (!allowedMimeTypes.has(file.type.toLowerCase()) && !hasAllowedExt) {
      setCustomLogoError(
        'Invalid file type. Please upload a PNG, JPG, JPEG, SVG, or WebP image.'
      );
      e.target.value = '';
      return;
    }

    const MAX_LOGO_FILE_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_LOGO_FILE_BYTES) {
      setCustomLogoError('File is too large. Maximum allowed file size is 5 MB.');
      e.target.value = '';
      return;
    }

    const tempObjectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const naturalW = img.naturalWidth || img.width || 94;
      const naturalH = img.naturalHeight || img.height || 58;

      if (naturalW <= 0 || naturalH <= 0) {
        URL.revokeObjectURL(tempObjectUrl);
        setCustomLogoError('Could not detect image dimensions. Please choose a valid logo file.');
        return;
      }

      // Clean up any previous object URL before storing the new one
      if (customLogoObjectUrlRef.current) {
        URL.revokeObjectURL(customLogoObjectUrlRef.current);
      }
      customLogoObjectUrlRef.current = tempObjectUrl;

      setCustomLogoDimensions({ width: naturalW, height: naturalH });
      setCustomLogoFileName(file.name);
      setCustomLogoPreviewUrl(tempObjectUrl);
      setGeneratedCert(null);

      const isSvg =
        file.type.toLowerCase() === 'image/svg+xml' || /\.svg$/i.test(file.name);

      if (isSvg && file.size <= 150 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
            setCustomLogoDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
        return;
      }

      // Automatically resize within 3x of the 94x58 display box (282x174) while preserving aspect ratio & transparency
      const TARGET_MAX_W = 94 * 3;
      const TARGET_MAX_H = 58 * 3;
      const scale = Math.min(1, TARGET_MAX_W / naturalW, TARGET_MAX_H / naturalH);
      const outW = Math.max(1, Math.round(naturalW * scale));
      const outH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, outW, outH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, outW, outH);
        const isJpeg =
          file.type.toLowerCase() === 'image/jpeg' ||
          file.type.toLowerCase() === 'image/jpg' ||
          /\.jpe?g$/i.test(file.name);
        const normalizedDataUrl = isJpeg
          ? canvas.toDataURL('image/jpeg', 0.92)
          : canvas.toDataURL('image/png');
        setCustomLogoDataUrl(normalizedDataUrl);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setCustomLogoDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(tempObjectUrl);
      setCustomLogoError('Could not read the selected image file. Please try another logo.');
      if (customLogoFileInputRef.current) {
        customLogoFileInputRef.current.value = '';
      }
    };

    img.src = tempObjectUrl;
  };

  const handleGenerateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db || isGeneratingCert) return;

    setCertFormError(null);
    setCertFirebaseErrorCode(null);

    const isCourseCert = certType === 'course_completion';

    if (!certFullName.trim()) {
      setCertFormError('Please enter the recipient full name.');
      return;
    }
    const trimmedCandidateEmail = certCandidateEmail.trim().toLowerCase();
    if (
      !trimmedCandidateEmail ||
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmedCandidateEmail)
    ) {
      setCertFormError('Please enter a valid candidate email address.');
      return;
    }
    if (!resolvedCertCourse) {
      setCertFormError(
        isCourseCert
          ? 'Please enter the course name.'
          : 'Please select or enter a course name.'
      );
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(certIssueDate)) {
      setCertFormError('Please select a valid issue date.');
      return;
    }

    if (isCourseCert) {
      if (certCourseKeyAreas.length > 12) {
        setCertFormError('Maximum 12 key areas of work allowed.');
        return;
      }
      if (certLogo === 'custom' && !customLogoDataUrl && !customLogoPreviewUrl) {
        setCertFormError(
          'Please upload a custom logo image, or select None or AWS.'
        );
        return;
      }
    } else {
      const hasValidDays =
        Number.isFinite(certDurationDays) &&
        certDurationDays >= 1 &&
        certDurationDays <= 365;
      const hasValidMonths =
        Number.isFinite(certDurationMonths) &&
        certDurationMonths >= 1 &&
        certDurationMonths <= 12;
      if (!hasValidDays && !hasValidMonths) {
        setCertFormError('Please select a valid internship duration.');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(certStartDate)) {
        setCertFormError('Please select a valid start date.');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(certEndDate)) {
        setCertFormError('Please select a valid end date.');
        return;
      }
      if (certType === 'student' && !certCollege.trim()) {
        setCertFormError('Please enter the college name for Student Internship.');
        return;
      }
      if (certKeyAreas.length === 0 || certKeyAreas.length > 12) {
        setCertFormError('Please select between 1 and 12 key areas of work.');
        return;
      }
    }

    setIsGeneratingCert(true);

    try {
      let finalCertificateId = '';
      const trimmedCustom = isCourseCert ? '' : certCustomId.trim();

      if (trimmedCustom) {
        const existingSnap = await getDoc(doc(db, 'certificates', trimmedCustom));
        if (existingSnap.exists()) {
          setCertFormError(
            `Certificate number "${trimmedCustom}" already exists. Please enter a different custom number or leave it blank.`
          );
          setIsGeneratingCert(false);
          return;
        }
        finalCertificateId = trimmedCustom;
      } else {
        let candidateCode = previewRandomCode;
        for (let attempt = 0; attempt < 12; attempt += 1) {
          const candidateId = buildAutoCertificateId(
            certType,
            certIssueDate,
            candidateCode
          );
          const snap = await getDoc(doc(db, 'certificates', candidateId));
          if (!snap.exists()) {
            finalCertificateId = candidateId;
            break;
          }
          candidateCode = generateRandomCode(5);
        }
        if (!finalCertificateId) {
          throw new Error('Could not generate a unique certificate number. Please try again.');
        }
      }

      const resolvedCustomLogoUrl =
        certLogo === 'custom'
          ? customLogoDataUrl || customLogoPreviewUrl
          : '';

      const publicCertificatePayload = isCourseCert
        ? {
            certificateId: finalCertificateId,
            fullName: certFullName.trim(),
            email: trimmedCandidateEmail,
            type: 'course_completion' as const,
            course: resolvedCertCourse,
            durationMonths: 0,
            durationDays: 0,
            startDate: '',
            endDate: '',
            issueDate: certIssueDate,
            college: '',
            keyAreas: certCourseKeyAreas.slice(0, 12),
            logo: certLogo,
            customLogoUrl: resolvedCustomLogoUrl,
            status: 'valid' as const,
            applicationId: '',
            createdAt: serverTimestamp(),
            createdBy: user.email || '',
          }
        : {
            certificateId: finalCertificateId,
            fullName: certFullName.trim(),
            email: trimmedCandidateEmail,
            type: certType,
            course: resolvedCertCourse,
            durationMonths: certDurationDays > 0 ? 0 : Number(certDurationMonths),
            durationDays: certDurationDays > 0 ? Number(certDurationDays) : 0,
            startDate: certStartDate,
            endDate: certEndDate,
            issueDate: certIssueDate,
            college: certType === 'student' ? certCollege.trim() : '',
            keyAreas: certKeyAreas.slice(0, 12),
            logo: certLogo,
            customLogoUrl: resolvedCustomLogoUrl,
            status: 'valid' as const,
            applicationId: linkedAppPublicId || '',
            createdAt: serverTimestamp(),
            createdBy: user.email || '',
          };

      await setDoc(doc(db, 'certificates', finalCertificateId), publicCertificatePayload);

      // If generated from an existing internship application, update ONLY certificateId, reviewedAt, reviewedBy
      if (!isCourseCert && linkedAppDocId) {
        await updateDoc(doc(db, 'internshipApplications', linkedAppDocId), {
          certificateId: finalCertificateId,
          reviewedAt: serverTimestamp(),
          reviewedBy: user.email || '',
        });
      }

      const savedTemplateData: CertificateTemplateData = {
        certificateId: finalCertificateId,
        fullName: publicCertificatePayload.fullName,
        type: publicCertificatePayload.type,
        course: publicCertificatePayload.course,
        durationMonths: publicCertificatePayload.durationMonths,
        durationDays: publicCertificatePayload.durationDays,
        startDate: publicCertificatePayload.startDate,
        endDate: publicCertificatePayload.endDate,
        issueDate: publicCertificatePayload.issueDate,
        college: publicCertificatePayload.college,
        keyAreas: publicCertificatePayload.keyAreas,
        logo: publicCertificatePayload.logo,
        customLogoUrl: publicCertificatePayload.customLogoUrl,
        status: 'valid',
      };

      setGeneratedCert(savedTemplateData);
      setPreviewRandomCode(generateRandomCode(5));
      setToastMessage(`Certificate ${finalCertificateId} generated!`);
    } catch (err) {
      setCertFirebaseErrorCode(extractFirebaseErrorCode(err));
    } finally {
      setIsGeneratingCert(false);
    }
  };

  const handleToggleCertificateStatus = async (cert: CertificateRecord) => {
    if (!db || updatingCertId) return;
    const nextStatus: CertificateStatus = cert.status === 'revoked' ? 'valid' : 'revoked';
    setUpdatingCertId(cert.id);
    setCertificatesErrorCode(null);
    try {
      await updateDoc(doc(db, 'certificates', cert.id), {
        status: nextStatus,
      });
      if (generatedCert?.certificateId === cert.certificateId) {
        setGeneratedCert({ ...generatedCert, status: nextStatus });
      }
      if (fullPreviewCert?.certificateId === cert.certificateId) {
        setFullPreviewCert({ ...fullPreviewCert, status: nextStatus });
      }
      setToastMessage(
        nextStatus === 'revoked'
          ? `Certificate ${cert.certificateId} revoked.`
          : `Certificate ${cert.certificateId} restored.`
      );
    } catch (err) {
      setCertificatesErrorCode(extractFirebaseErrorCode(err));
    } finally {
      setUpdatingCertId(null);
    }
  };

  const handleOpenEditCertificate = (cert: CertificateRecord) => {
    setEditingCert(cert);
    setEditCertificateId(cert.certificateId);
    setEditFullName(cert.fullName);
    setEditEmail(cert.email || '');
    setEditType(cert.type);
    setEditCourse(cert.course);
    const validDays =
      cert.durationDays && Number.isFinite(cert.durationDays) && cert.durationDays > 0
        ? Math.round(cert.durationDays)
        : 0;
    setEditDurationDays(validDays);
    setEditDurationMonths(
      validDays > 0
        ? 0
        : Number.isInteger(cert.durationMonths) && cert.durationMonths >= 1
          ? cert.durationMonths
          : 3
    );
    setEditStartDate(normalizeDateToIsoInput(cert.startDate));
    setEditEndDate(normalizeDateToIsoInput(cert.endDate));
    setEditIssueDate(normalizeDateToIsoInput(cert.issueDate));
    setEditCollege(cert.college || '');
    setEditStatus(cert.status === 'revoked' ? 'revoked' : 'valid');
    setEditKeyAreas(Array.isArray(cert.keyAreas) ? [...cert.keyAreas] : []);
    setEditCustomSkillInput('');
    setEditFormError(null);
    setIsSavingEdit(false);
  };

  const handleCloseEditCertificate = () => {
    if (isSavingEdit) return;
    setEditingCert(null);
    setEditFormError(null);
  };

  const handleToggleEditSkill = (skillName: string) => {
    setEditKeyAreas((prev) => {
      if (prev.includes(skillName)) {
        return prev.filter((s) => s !== skillName);
      }
      if (prev.length >= 12) {
        setToastMessage('Maximum 12 key areas allowed.');
        return prev;
      }
      return [...prev, skillName];
    });
  };

  const handleAddEditCustomSkill = () => {
    const trimmed = editCustomSkillInput.trim();
    if (!trimmed) return;
    if (editKeyAreas.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setEditCustomSkillInput('');
      return;
    }
    if (editKeyAreas.length >= 12) {
      setToastMessage('Maximum 12 key areas allowed.');
      return;
    }
    setEditKeyAreas((prev) => [...prev, trimmed]);
    setEditCustomSkillInput('');
  };

  const handleSaveEditCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCert || !db || isSavingEdit) return;

    setEditFormError(null);

    const trimmedCertId = editCertificateId.trim();
    const trimmedFullName = editFullName.trim();
    const trimmedEmail = editEmail.trim().toLowerCase();
    const trimmedCourse = editCourse.trim();
    const trimmedCollege = editCollege.trim();
    const isCourseCert = editType === 'course_completion';

    if (!trimmedCertId) {
      setEditFormError('Certificate ID is required.');
      return;
    }
    if (trimmedCertId.includes('/')) {
      setEditFormError('Certificate ID cannot contain "/".');
      return;
    }
    if (!trimmedFullName) {
      setEditFormError('Full name is required.');
      return;
    }
    if (
      isCourseCert &&
      trimmedEmail &&
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmedEmail)
    ) {
      setEditFormError('Please enter a valid email address.');
      return;
    }
    if (!trimmedCourse) {
      setEditFormError('Course or internship title is required.');
      return;
    }
    if (!isValidIsoDateString(editIssueDate)) {
      setEditFormError('Please enter a valid issue date.');
      return;
    }

    if (!isCourseCert) {
      const hasValidEditDays =
        Number.isInteger(editDurationDays) && editDurationDays >= 1;
      const hasValidEditMonths =
        Number.isInteger(editDurationMonths) && editDurationMonths >= 1;
      if (!hasValidEditDays && !hasValidEditMonths) {
        setEditFormError('Duration must be at least 1 day or 1 month.');
        return;
      }
      if (!isValidIsoDateString(editStartDate)) {
        setEditFormError('Please enter a valid start date.');
        return;
      }
      if (!isValidIsoDateString(editEndDate)) {
        setEditFormError('Please enter a valid end date.');
        return;
      }
      if (editEndDate < editStartDate) {
        setEditFormError('End date cannot be before start date.');
        return;
      }
      if (editType === 'student' && !trimmedCollege) {
        setEditFormError('College name is required for Student Internship records.');
        return;
      }
    }

    if (editKeyAreas.length > 12) {
      setEditFormError('Maximum 12 key areas of work allowed.');
      return;
    }

    const normalizedTargetId = trimmedCertId.toLowerCase();
    const duplicateInList = certificates.some(
      (item) =>
        item.id !== editingCert.id &&
        (item.certificateId.trim().toLowerCase() === normalizedTargetId ||
          item.id.trim().toLowerCase() === normalizedTargetId)
    );
    if (duplicateInList) {
      setEditFormError(
        `Certificate ID "${trimmedCertId}" already exists. Please use a unique certificate ID.`
      );
      return;
    }

    setIsSavingEdit(true);

    try {
      if (trimmedCertId !== editingCert.id) {
        const directSnap = await getDoc(doc(db, 'certificates', trimmedCertId));
        if (directSnap.exists() && directSnap.id !== editingCert.id) {
          setEditFormError(
            `Certificate ID "${trimmedCertId}" already exists. Please use a unique certificate ID.`
          );
          setIsSavingEdit(false);
          return;
        }
        const upperCertId = trimmedCertId.toUpperCase();
        if (upperCertId !== trimmedCertId && upperCertId !== editingCert.id) {
          const upperSnap = await getDoc(doc(db, 'certificates', upperCertId));
          if (upperSnap.exists() && upperSnap.id !== editingCert.id) {
            setEditFormError(
              `Certificate ID "${trimmedCertId}" already exists. Please use a unique certificate ID.`
            );
            setIsSavingEdit(false);
            return;
          }
        }
      }

      const nextDurationDays =
        isCourseCert || !(Number.isInteger(editDurationDays) && editDurationDays >= 1)
          ? 0
          : Number(editDurationDays);
      const nextDuration =
        isCourseCert || nextDurationDays > 0 ? 0 : Number(editDurationMonths);
      const nextStartDate = isCourseCert ? '' : editStartDate;
      const nextEndDate = isCourseCert ? '' : editEndDate;
      const nextCollege = editType === 'student' ? trimmedCollege : '';
      const nextKeyAreas = editKeyAreas.slice(0, 12);

      // Update the existing document using its original Firestore ID; keep createdAt unchanged
      await updateDoc(doc(db, 'certificates', editingCert.id), {
        certificateId: trimmedCertId,
        fullName: trimmedFullName,
        ...(isCourseCert ? { email: trimmedEmail } : {}),
        type: editType,
        course: trimmedCourse,
        durationMonths: nextDuration,
        durationDays: nextDurationDays,
        startDate: nextStartDate,
        endDate: nextEndDate,
        issueDate: editIssueDate,
        college: nextCollege,
        keyAreas: nextKeyAreas,
        status: editStatus,
      });

      setCertificates((prev) =>
        prev.map((item) =>
          item.id === editingCert.id
            ? {
                ...item,
                certificateId: trimmedCertId,
                fullName: trimmedFullName,
                ...(isCourseCert ? { email: trimmedEmail } : {}),
                type: editType,
                course: trimmedCourse,
                durationMonths: nextDuration,
                durationDays: nextDurationDays,
                startDate: nextStartDate,
                endDate: nextEndDate,
                issueDate: editIssueDate,
                college: nextCollege,
                keyAreas: nextKeyAreas,
                status: editStatus,
              }
            : item
        )
      );

      if (generatedCert?.certificateId === editingCert.certificateId) {
        setGeneratedCert({
          ...generatedCert,
          certificateId: trimmedCertId,
          fullName: trimmedFullName,
          type: editType,
          course: trimmedCourse,
          durationMonths: nextDuration,
          durationDays: nextDurationDays,
          startDate: nextStartDate,
          endDate: nextEndDate,
          issueDate: editIssueDate,
          college: nextCollege,
          keyAreas: nextKeyAreas,
          status: editStatus,
        });
      }

      if (fullPreviewCert?.certificateId === editingCert.certificateId) {
        setFullPreviewCert({
          ...fullPreviewCert,
          certificateId: trimmedCertId,
          fullName: trimmedFullName,
          type: editType,
          course: trimmedCourse,
          durationMonths: nextDuration,
          durationDays: nextDurationDays,
          startDate: nextStartDate,
          endDate: nextEndDate,
          issueDate: editIssueDate,
          college: nextCollege,
          keyAreas: nextKeyAreas,
          status: editStatus,
        });
      }

      setEditingCert(null);
      setToastMessage(`Record ${trimmedCertId} updated.`);
    } catch (err) {
      setEditFormError(
        `Could not save changes: ${extractFirebaseErrorCode(err)}`
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDownloadCertificatePdf = async (certData: CertificateTemplateData) => {
    if (downloadingCertId) return;
    const targetId = certData.certificateId || 'Preview';
    setDownloadingCertId(targetId);
    setPdfError(null);

    try {
      setPdfRenderData(certData);

      // Allow React to flush the off-screen CertificateTemplate and QRCodeCanvas
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setTimeout(resolve, 120);
          });
        });
      });

      const captureElement = pdfCaptureRef.current;
      if (!captureElement) {
        throw new Error('Certificate capture element not ready.');
      }

      await downloadCertificatePdf(captureElement, targetId);
      setToastMessage(`Downloaded IAMTECHNI-Certificate-${targetId}.pdf`);
    } catch (err) {
      console.error('[AdminPage] Certificate PDF download failed:', err);
      setPdfError('Could not create the PDF. Please try again.');
    } finally {
      setDownloadingCertId(null);
    }
  };

  const buildShareMessage = (certData: CertificateTemplateData): string => {
    const verifyLink = `https://www.iamtechni.in/verify/${encodeURIComponent(
      certData.certificateId
    )}`;
    if (certData.type === 'course_completion') {
      return `Hi ${certData.fullName}, congratulations on completing the ${certData.course} program at IAMTECHNI! Your Certificate ID is ${certData.certificateId}. Verify your certificate here: ${verifyLink}`;
    }
    return `Hi ${certData.fullName}, congratulations on completing your ${certData.course} internship at IAMTECHNI! Your Certificate ID is ${certData.certificateId}. Verify your certificate here: ${verifyLink}`;
  };

  const buildWhatsAppShareUrl = (certData: CertificateTemplateData): string => {
    const message = buildShareMessage(certData);
    const rawDigits = linkedAppPhone.replace(/\D/g, '');
    if (rawDigits.length >= 10) {
      const normalized =
        rawDigits.startsWith('91') && rawDigits.length >= 12
          ? rawDigits
          : `91${rawDigits.replace(/^0+/, '').slice(-10)}`;
      return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  const buildGmailShareUrl = (certData: CertificateTemplateData): string => {
    const subject =
      certData.type === 'course_completion'
        ? `IAMTECHNI Course Completion Certificate – ${certData.certificateId}`
        : `IAMTECHNI Internship Certificate – ${certData.certificateId}`;
    const body = buildShareMessage(certData);
    const toParam = linkedAppEmail
      ? `&to=${encodeURIComponent(linkedAppEmail)}`
      : '';
    return `https://mail.google.com/mail/?view=cm&fs=1${toParam}&su=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  // Loading auth state
  if (!authResolved) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FC] px-4 py-12">
        <Helmet>
          <title>Admin | IAMTECHNI</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-8 h-8 text-[#1C35EA] animate-spin" />
          <p className="text-sm font-medium">Checking session…</p>
        </div>
      </div>
    );
  }

  // Login screen (not signed in)
  if (!user) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-gradient-to-b from-[#F0F5FF] via-[#F4F7FC] to-white px-4 py-12">
        <Helmet>
          <title>Admin Login | IAMTECHNI</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-[0_16px_40px_-12px_rgba(28,53,234,0.16)] overflow-hidden">
          <div
            className="h-1.5 w-full"
            style={{
              background: 'linear-gradient(90deg, #00B0F0 0%, #1C35EA 50%, #4D19EA 100%)',
            }}
          />
          <div className="p-6 sm:p-10 text-center space-y-6">
            <div className="flex justify-center">
              <IamtechniLogo size="lg" />
            </div>

            <div className="space-y-1.5">
              <h1
                data-no-scroll-zoom
                className="!font-['Outfit','Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-[#1E3A8A]"
              >
                Admin Login
              </h1>
              <p className="text-sm text-slate-600">
                Sign in with your authorized Google account to manage internship applications.
              </p>
            </div>

            {authErrorCode && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-left flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Sign-in failed:</span>{' '}
                  <code className="font-mono text-xs bg-rose-100 px-1.5 py-0.5 rounded">
                    {authErrorCode}
                  </code>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-white font-semibold text-sm sm:text-base shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-4px_rgba(28,53,234,0.38)] active:scale-[0.98] inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background:
                  'linear-gradient(135deg, #00B0F0 0%, #1C35EA 35%, #4D19EA 100%)',
              }}
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#ffffff"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>Sign in with Google</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Signed in, but NOT an admin
  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-[#F4F7FC] px-4 py-12">
        <Helmet>
          <title>Access Denied | IAMTECHNI</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div className="w-full max-w-md bg-white rounded-2xl border border-rose-200 shadow-lg overflow-hidden">
          <div className="h-1.5 w-full bg-rose-500" />
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1
                data-no-scroll-zoom
                className="!font-['Outfit','Space_Grotesk',sans-serif] text-xl sm:text-2xl font-bold text-slate-900"
              >
                Access denied. This account is not an admin.
              </h1>
              {user.email && (
                <p className="text-sm text-slate-600 break-all">
                  Signed in as <span className="font-semibold text-slate-800">{user.email}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl border-2 border-[#1C35EA] bg-white hover:bg-[#EEF4FF] text-[#1C35EA] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const rawPhoneDigits = selectedApp
    ? selectedApp.phone.replace(/\D/g, '')
    : '';
  const whatsappDigits = rawPhoneDigits
    ? rawPhoneDigits.startsWith('91') && rawPhoneDigits.length >= 12
      ? rawPhoneDigits
      : `91${rawPhoneDigits.replace(/^0+/, '').slice(-10)}`
    : '';
  const gmailComposeUrl = selectedApp
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
        selectedApp.email
      )}&su=${encodeURIComponent(
        `IAMTECHNI Internship – ${selectedApp.applicationId}`
      )}`
    : '#';
  const whatsappUrl =
    selectedApp && whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
          `Hi ${selectedApp.fullName}, this is IAMTECHNI regarding your internship application ${selectedApp.applicationId}.`
        )}`
      : '#';

  // Verified Admin Dashboard
  return (
    <div
      className="min-h-[80vh] w-full min-w-0 overflow-x-hidden bg-[#F4F7FC] py-6 sm:py-10"
      style={{
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'calc(2.5rem + env(safe-area-inset-bottom))',
      }}
    >
      <Helmet>
        <title>Internship Applications Admin | IAMTECHNI</title>
        <meta name="robots" content="noindex, nofollow" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Manrope:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&display=swap"
        />
      </Helmet>

      {/* Off-screen 1:1 unscaled render target (794 × 1123 px) for html2canvas + jsPDF */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: '794px',
          height: '1123px',
          transform: 'none',
          pointerEvents: 'none',
          zIndex: -1,
          overflow: 'hidden',
        }}
      >
        <CertificateTemplate
          containerRef={pdfCaptureRef}
          data={pdfRenderData ?? livePreviewData}
        />
      </div>

      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <header className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                style={{
                  background:
                    'linear-gradient(135deg, #00B0F0 0%, #1C35EA 45%, #4D19EA 100%)',
                }}
              >
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h1
                  data-no-scroll-zoom
                  className="!font-['Outfit','Space_Grotesk',sans-serif] text-xl sm:text-2xl font-bold text-[#1E3A8A] truncate"
                >
                  Internship Admin Dashboard
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 truncate">
                  Signed in as <span className="font-semibold text-slate-800">{user.email}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign out</span>
            </button>
          </div>

          {/* Top Navigation Tabs: Applications | Certificates */}
          <div
            role="tablist"
            aria-label="Admin sections"
            className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'applications'}
              onClick={() => setActiveTab('applications')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-semibold text-sm transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === 'applications'
                  ? 'text-white shadow-sm'
                  : 'bg-[#F4F7FC] hover:bg-[#EEF4FF] text-slate-700 hover:text-[#1C35EA]'
              }`}
              style={
                activeTab === 'applications'
                  ? {
                      background:
                        'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)',
                    }
                  : undefined
              }
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Applications</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                  activeTab === 'applications'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {applications.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'certificates'}
              onClick={() => setActiveTab('certificates')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-semibold text-sm transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === 'certificates'
                  ? 'text-white shadow-sm'
                  : 'bg-[#F4F7FC] hover:bg-[#EEF4FF] text-slate-700 hover:text-[#1C35EA]'
              }`}
              style={
                activeTab === 'certificates'
                  ? {
                      background:
                        'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)',
                    }
                  : undefined
              }
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>Certificates</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                  activeTab === 'certificates'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {certificates.length}
              </span>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'recycleBin'} onClick={() => setActiveTab('recycleBin')}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-semibold text-sm transition-all inline-flex items-center gap-2 cursor-pointer ${activeTab === 'recycleBin' ? 'text-white shadow-sm' : 'bg-[#F4F7FC] hover:bg-[#EEF4FF] text-slate-700 hover:text-[#1C35EA]'}`}
              style={activeTab === 'recycleBin' ? { background: 'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)' } : undefined}>
              <Trash2 className="w-4 h-4 shrink-0" /><span>Recycle Bin</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-white text-slate-600 border border-slate-200">{deletedApplications.length + deletedCertificates.length}</span>
            </button>
          </div>
        </header>

        {activeTab === 'applications' ? (
          <>
            {/* 4 Stat Cards */}
            <section
              aria-label="Application statistics"
              className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-500">
                    Total
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-[#1C35EA]/10 text-[#1C35EA] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                </div>
                <div className="!font-['Outfit','Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-[#1E3A8A] mt-2">
                  {stats.total}
                </div>
                <p className="text-xs text-slate-500 mt-1">Rejected: {stats.rejected}</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-500">
                    Pending
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                </div>
                <div className="!font-['Outfit','Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-amber-700 mt-2">
                  {stats.pending}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-500">
                    Approved
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1C35EA] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                </div>
                <div className="!font-['Outfit','Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-[#1C35EA] mt-2">
                  {stats.approved}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-500">
                    Completed
                  </span>
                  <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </span>
                </div>
                <div className="!font-['Outfit','Space_Grotesk',sans-serif] text-2xl sm:text-3xl font-bold text-emerald-700 mt-2">
                  {stats.completed}
                </div>
              </div>
            </section>

            {/* Filters + Export CSV */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                {/* Search */}
                <div className="sm:col-span-2 lg:col-span-4 relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, phone or ID…"
                    aria-label="Search applications"
                    className="w-full h-11 min-h-[44px] pl-10 pr-3.5 text-base rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] focus:ring-3 focus:ring-[#1C35EA]/15"
                  />
                </div>

                {/* Type filter */}
                <div className="lg:col-span-2">
                  <select
                    aria-label="Filter by type"
                    value={typeFilter}
                    onChange={(e) =>
                      setTypeFilter(e.target.value as 'all' | 'student' | 'professional')
                    }
                    className="w-full h-11 min-h-[44px] px-3.5 text-base rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                  >
                    <option value="all">All Types</option>
                    <option value="student">Student</option>
                    <option value="professional">Professional</option>
                  </select>
                </div>

                {/* Status filter */}
                <div className="lg:col-span-2">
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'all' | ApplicationStatus)
                    }
                    className="w-full h-11 min-h-[44px] px-3.5 text-base rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                {/* Course filter */}
                <div className="lg:col-span-2">
                  <select
                    aria-label="Filter by course"
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="w-full h-11 min-h-[44px] px-3.5 text-base rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                  >
                    <option value="all">All Courses</option>
                    {courseOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Export CSV */}
                <div className="sm:col-span-2 lg:col-span-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={filteredApplications.length === 0}
                    className="w-full h-11 min-h-[44px] px-4 rounded-xl text-white font-semibold text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                    style={{
                      background:
                        'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)',
                    }}
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Firestore Read Error */}
            {dataErrorCode && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Could not load applications:</span>{' '}
                  <code className="font-mono text-xs bg-rose-100 px-1.5 py-0.5 rounded">
                    {dataErrorCode}
                  </code>
                </div>
              </div>
            )}

            {/* Applications List / Table */}
            {isDataLoading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600 shadow-xs">
                <Loader2 className="w-8 h-8 text-[#1C35EA] animate-spin" />
                <p className="text-sm font-medium">Loading applications…</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2 shadow-xs">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-base font-semibold text-slate-700">
                  No applications yet.
                </p>
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3 shadow-xs">
                <p className="text-base font-semibold text-slate-700">
                  No applications match the selected filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1C35EA] text-[#1C35EA] hover:bg-[#EEF4FF] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFF] border-b border-slate-200 text-xs font-mono uppercase tracking-wider text-slate-600">
                          <th className="py-3.5 px-4 font-bold">Application ID</th>
                          <th className="py-3.5 px-4 font-bold">Name</th>
                          <th className="py-3.5 px-4 font-bold">Type</th>
                          <th className="py-3.5 px-4 font-bold">Course</th>
                          <th className="py-3.5 px-4 font-bold">Duration</th>
                          <th className="py-3.5 px-4 font-bold">Start–End dates</th>
                          <th className="py-3.5 px-4 font-bold">Submitted</th>
                          <th className="py-3.5 px-4 font-bold">Status</th>
                          <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredApplications.map((app) => (
                          <tr
                            key={app.id}
                            onClick={() => setSelectedId(app.id)}
                            className={`transition-colors cursor-pointer ${
                              selectedId === app.id
                                ? 'bg-[#EEF4FF]'
                                : 'hover:bg-[#F8FAFF]'
                            }`}
                          >
                            <td className="py-3.5 px-4 font-mono font-bold text-[#1E3A8A] whitespace-nowrap">
                              {app.applicationId || '-'}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-900">
                                {app.fullName}
                              </div>
                              <div className="text-xs text-slate-500">{app.email}</div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                              {app.type === 'student' ? 'Student' : 'Professional'}
                            </td>
                            <td className="py-3.5 px-4 text-slate-800">
                              {app.course || '-'}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                              {formatDuration(app.durationMonths, app.durationDays)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                              {formatDateShort(app.startDate)} –{' '}
                              {formatDateShort(app.endDate)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-xs">
                              {formatIndiaDateTime(app.createdAt)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClasses(
                                  app.status
                                )}`}
                              >
                                {formatStatusLabel(app.status)}
                              </span>
                            </td>
                          <td className="py-3.5 px-4 text-right"><button type="button" onClick={(event) => { event.stopPropagation(); moveToRecycleBin('application', app.id); }} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 shadow-sm transition hover:border-rose-600 hover:bg-rose-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-rose-300"><Trash2 className="w-3.5 h-3.5" /><span>Delete</span></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              
                                {/* Mobile Stacked Cards */}
                <div className="md:hidden space-y-3">
                  {filteredApplications.map((app) => (
                    <div key={app.id} className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(app.id)}
                        className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-[#1C35EA]/40 transition-colors space-y-2.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#1C35EA]">
                            {app.applicationId || '-'}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClasses(
                              app.status
                            )}`}
                          >
                            {formatStatusLabel(app.status)}
                          </span>
                        </div>

                        <div>
                          <div className="font-bold text-base text-slate-900">
                            {app.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {app.type === 'student' ? 'Student' : 'Professional'} ·{' '}
                            {app.course}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 border-t border-slate-100">
                          <div>
                            <span className="text-slate-400 block">Duration</span>
                            <span className="font-medium text-slate-800">
                              {formatDuration(app.durationMonths, app.durationDays)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Dates</span>
                            <span className="font-medium text-slate-800">
                              {formatDateShort(app.startDate)} –{' '}
                              {formatDateShort(app.endDate)}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-slate-400 block">Submitted</span>
                            <span className="font-medium text-slate-800">
                              {formatIndiaDateTime(app.createdAt)}
                            </span>
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveToRecycleBin('application', app.id)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : activeTab === 'certificates' ? (
          /* ================================================================= */
          /* CERTIFICATES TAB                                                  */
          /* ================================================================= */
          <div className="space-y-8">
            {/* Top Section: Form on Left, Sticky Live Preview on Right (lg: 1024px+), Stacked below 1024px */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Generate Certificate Form */}
              <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden min-w-0">
                <div
                  className="h-1.5 w-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #00B0F0 0%, #1C35EA 50%, #4D19EA 100%)',
                  }}
                />

                <div className="p-4 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2
                        data-no-scroll-zoom
                        className="!font-['Outfit','Space_Grotesk',sans-serif] text-xl font-bold text-[#1E3A8A]"
                      >
                        Generate Certificate
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {isCourseCompletionCert
                          ? 'Create a verifiable A4 course completion certificate with QR code.'
                          : 'Create a verifiable A4 internship certificate with QR code.'}
                      </p>
                    </div>
                  </div>

                  {linkedAppDocId && (
                    <div className="p-3.5 rounded-xl bg-[#EEF4FF] border border-[#1C35EA]/25 flex items-center justify-between gap-3">
                      <div className="text-xs sm:text-sm text-[#1E3A8A] min-w-0 break-all">
                        <span className="font-semibold">Pre-filled from application:</span>{' '}
                        <span className="font-mono font-bold text-[#1C35EA]">
                          {linkedAppPublicId || linkedAppDocId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearLinkedApplication}
                        className="text-xs font-semibold text-slate-600 hover:text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-white/80 transition-colors cursor-pointer shrink-0"
                      >
                        Unlink
                      </button>
                    </div>
                  )}

                  {certFormError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{certFormError}</span>
                    </div>
                  )}

                  {certFirebaseErrorCode && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 break-all">
                        <span className="font-semibold">
                          Could not save or export certificate:
                        </span>{' '}
                        <code className="font-mono text-xs bg-rose-100 px-1.5 py-0.5 rounded">
                          {certFirebaseErrorCode}
                        </code>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleGenerateCertificate} className="space-y-4">
                    {/* Certificate Type */}
                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Certificate type
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCertType('student');
                            setCertFormError(null);
                            setGeneratedCert(null);
                          }}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                            certType === 'student'
                              ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                              : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <GraduationCap className="w-4 h-4 shrink-0" />
                          <span>Student</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCertType('professional');
                            setCertFormError(null);
                            setGeneratedCert(null);
                          }}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                            certType === 'professional'
                              ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                              : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Briefcase className="w-4 h-4 shrink-0" />
                          <span>Professional</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCertType('course_completion');
                            setCertFormError(null);
                            setGeneratedCert(null);
                            handleClearLinkedApplication();
                          }}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                            certType === 'course_completion'
                              ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                              : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Award className="w-4 h-4 shrink-0" />
                          <span>Course Completion</span>
                        </button>
                      </div>
                    </div>

                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="cert-full-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Full name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="cert-full-name"
                        type="text"
                        required
                        value={certFullName}
                        onChange={(e) => {
                          setCertFullName(e.target.value);
                          setGeneratedCert(null);
                        }}
                        placeholder="e.g. Hari Prasanna"
                        className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                      />
                    </div>

                    {/* Candidate Email */}
                    <div>
                      <label
                        htmlFor="cert-candidate-email"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Candidate email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="cert-candidate-email"
                        type="email"
                        required
                        value={certCandidateEmail}
                        onChange={(e) => {
                          setCertCandidateEmail(e.target.value);
                          setGeneratedCert(null);
                        }}
                        placeholder="e.g. student@example.com"
                        className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                      />
                    </div>

                    {isCourseCompletionCert ? (
                      <>
                        {/* Course Name (Course Completion) */}
                        <div>
                          <label
                            htmlFor="cert-course-name"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Course name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="cert-course-name"
                            type="text"
                            required
                            list="course-completion-suggestions"
                            value={certCourseName}
                            onChange={(e) => {
                              setCertCourseName(e.target.value);
                              setGeneratedCert(null);
                            }}
                            placeholder="e.g. Amazon Web Services (AWS)"
                            className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                          />
                          <datalist id="course-completion-suggestions">
                            {coursesData.map((courseItem) => (
                              <option key={courseItem.id} value={courseItem.title} />
                            ))}
                          </datalist>
                        </div>

                        {/* Key Areas of Work (Course Completion, optional, max 12) */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-semibold text-slate-700">
                              Key areas of work (max 12){' '}
                              <span className="text-slate-400 font-normal">(optional)</span>
                            </span>
                            <span className="text-xs font-mono font-semibold text-[#1C35EA]">
                              {certCourseKeyAreas.length} / 12 selected
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-slate-200 bg-[#F8FAFF] max-h-[260px] overflow-y-auto">
                            {CERTIFICATE_SKILLS.map((skill) => {
                              const isSelected = certCourseKeyAreas.includes(skill.name);
                              return (
                                <button
                                  key={skill.name}
                                  type="button"
                                  onClick={() => handleToggleCourseSkill(skill.name)}
                                  className={`min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border ${
                                    isSelected
                                      ? 'bg-[#1C35EA] text-white border-[#1C35EA] shadow-2xs'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#1C35EA]/40'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                  <span>{skill.name}</span>
                                </button>
                              );
                            })}

                            {certCourseKeyAreas
                              .filter(
                                (name) =>
                                  !CERTIFICATE_SKILLS.some(
                                    (s) => s.name.toLowerCase() === name.toLowerCase()
                                  )
                              )
                              .map((customName) => (
                                <button
                                  key={customName}
                                  type="button"
                                  onClick={() => handleToggleCourseSkill(customName)}
                                  aria-label={`Remove ${customName}`}
                                  className="min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border bg-[#4D19EA] text-white border-[#4D19EA] shadow-2xs hover:bg-[#3b11bd]"
                                >
                                  <span>{customName}</span>
                                  <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-white/90 hover:text-white font-bold leading-none"
                                  >
                                    ✕
                                  </span>
                                </button>
                              ))}
                          </div>

                          <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2 mt-2">
                            <input
                              type="text"
                              value={courseCustomSkillInput}
                              onChange={(e) => setCourseCustomSkillInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCourseCustomSkill();
                                }
                              }}
                              placeholder="Add another tool/skill (optional)…"
                              className="flex-1 h-11 min-h-[44px] px-3.5 text-[16px] sm:text-xs rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                            <button
                              type="button"
                              onClick={handleAddCourseCustomSkill}
                              disabled={
                                !courseCustomSkillInput.trim() ||
                                certCourseKeyAreas.length >= 12
                              }
                              className="h-11 min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                            >
                              <Plus className="w-4 h-4 shrink-0" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>

                        {/* Issue Date (Course Completion) */}
                        <div>
                          <label
                            htmlFor="cert-issue-date"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Issue date <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="cert-issue-date"
                            type="date"
                            required
                            value={certIssueDate}
                            onChange={(e) => {
                              setCertIssueDate(e.target.value);
                              setGeneratedCert(null);
                            }}
                            className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                          />
                        </div>

                        {/* Optional Logo Choice (None, AWS, or Upload Custom Logo) */}
                        <div>
                          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Logo{' '}
                            <span className="text-slate-400 font-normal">(optional)</span>
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('none');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'none'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>None</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('aws');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'aws'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>AWS</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('custom');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'custom'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>Upload Custom Logo</span>
                            </button>
                          </div>

                          {certLogo === 'custom' && (
                            <div className="mt-2.5 p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFF] space-y-3">
                              <input
                                ref={customLogoFileInputRef}
                                id="cert-custom-logo-input"
                                type="file"
                                accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
                                onChange={handleCustomLogoFileChange}
                                className="sr-only"
                              />

                              {!customLogoPreviewUrl && !customLogoDataUrl ? (
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-slate-700">
                                      Upload organization or company logo
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      PNG, JPG, JPEG, SVG, or WebP (max 5 MB) · Auto-resized to 94×58 px
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => customLogoFileInputRef.current?.click()}
                                    className="min-h-[44px] lg:min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                                  >
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Choose Logo File</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      style={{
                                        width: '94px',
                                        height: '58px',
                                        padding: '2px',
                                        boxSizing: 'border-box',
                                      }}
                                      className="rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden"
                                    >
                                      <img
                                        src={customLogoPreviewUrl || customLogoDataUrl}
                                        alt="Uploaded custom logo preview"
                                        style={{
                                          maxWidth: '100%',
                                          maxHeight: '100%',
                                          width: 'auto',
                                          height: 'auto',
                                          objectFit: 'contain',
                                          objectPosition: 'center',
                                          display: 'block',
                                        }}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-slate-800 truncate">
                                        {customLogoFileName || 'Custom logo uploaded'}
                                      </p>
                                      <p className="text-[11px] text-slate-500 mt-0.5">
                                        {customLogoDimensions
                                          ? `Original ${customLogoDimensions.width}×${customLogoDimensions.height} px · Auto-fitted to 94×58 px`
                                          : 'Auto-fitted to 94×58 px'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => customLogoFileInputRef.current?.click()}
                                      className="min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Upload className="w-3.5 h-3.5 shrink-0" />
                                      <span>Replace</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleRemoveCustomLogo}
                                      className="min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                      <span>Remove</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {customLogoError && (
                                <div
                                  role="alert"
                                  className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
                                >
                                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                  <span>{customLogoError}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Course + Duration */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor="cert-course-select"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Course <span className="text-rose-500">*</span>
                            </label>
                            <select
                              id="cert-course-select"
                              value={certCourseSelect}
                              onChange={(e) => handleCourseSelectChange(e.target.value)}
                              className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                            >
                              {COURSES.map((courseName) => (
                                <option key={courseName} value={courseName}>
                                  {courseName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor="cert-duration-select"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Duration <span className="text-rose-500">*</span>
                            </label>
                            <select
                              id="cert-duration-select"
                              value={
                                certDurationDays > 0
                                  ? `days:${certDurationDays}`
                                  : `months:${certDurationMonths}`
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val.startsWith('days:')) {
                                  setCertDurationDays(Number(val.slice(5)) || 10);
                                  setCertDurationMonths(0);
                                } else {
                                  setCertDurationDays(0);
                                  setCertDurationMonths(Number(val.slice(7)) || 3);
                                }
                                setGeneratedCert(null);
                              }}
                              className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                            >
                              <option value="days:10">10 days</option>
                              {certDurationDays > 0 && certDurationDays !== 10 && (
                                <option value={`days:${certDurationDays}`}>
                                  {certDurationDays} {certDurationDays === 1 ? 'day' : 'days'}
                                </option>
                              )}
                              {CERTIFICATE_DURATIONS.map((m) => (
                                <option key={m} value={`months:${m}`}>
                                  {m} {m === 1 ? 'month' : 'months'}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Custom Course Input if "Other" is selected */}
                        {certCourseSelect === 'Other' && (
                          <div>
                            <label
                              htmlFor="cert-course-other"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Custom course name <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="cert-course-other"
                              type="text"
                              required
                              value={certCourseOther}
                              onChange={(e) => {
                                setCertCourseOther(e.target.value);
                                setGeneratedCert(null);
                              }}
                              placeholder="Enter custom course title…"
                              className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                          </div>
                        )}

                        {/* Dates: 3 in a row on desktop/tablet, stacked on phones */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label
                              htmlFor="cert-start-date"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Start date <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="cert-start-date"
                              type="date"
                              required
                              value={certStartDate}
                              onChange={(e) => {
                                setCertStartDate(e.target.value);
                                setGeneratedCert(null);
                              }}
                              className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="cert-end-date"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              End date <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="cert-end-date"
                              type="date"
                              required
                              value={certEndDate}
                              onChange={(e) => {
                                setCertEndDate(e.target.value);
                                setGeneratedCert(null);
                              }}
                              className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="cert-issue-date"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Issue date <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="cert-issue-date"
                              type="date"
                              required
                              value={certIssueDate}
                              onChange={(e) => {
                                setCertIssueDate(e.target.value);
                                setGeneratedCert(null);
                              }}
                              className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                          </div>
                        </div>

                        {/* College (only for Student) */}
                        {certType === 'student' && (
                          <div>
                            <label
                              htmlFor="cert-college"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              College <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id="cert-college"
                              type="text"
                              required
                              value={certCollege}
                              onChange={(e) => {
                                setCertCollege(e.target.value);
                                setGeneratedCert(null);
                              }}
                              placeholder="e.g. Pondicherry Engineering College"
                              className="w-full h-11 min-h-[44px] px-3.5 text-[16px] rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                          </div>
                        )}

                        {/* Key Areas of Work (Multi-select chips, max 12) */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-semibold text-slate-700">
                              Key areas of work (max 12) <span className="text-rose-500">*</span>
                            </span>
                            <span className="text-xs font-mono font-semibold text-[#1C35EA]">
                              {certKeyAreas.length} / 12 selected
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-slate-200 bg-[#F8FAFF] max-h-[260px] overflow-y-auto">
                            {CERTIFICATE_SKILLS.map((skill) => {
                              const isSelected = certKeyAreas.includes(skill.name);
                              return (
                                <button
                                  key={skill.name}
                                  type="button"
                                  onClick={() => handleToggleSkill(skill.name)}
                                  className={`min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border ${
                                    isSelected
                                      ? 'bg-[#1C35EA] text-white border-[#1C35EA] shadow-2xs'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#1C35EA]/40'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                  <span>{skill.name}</span>
                                </button>
                              );
                            })}

                            {/* Custom skills typed by the admin: added as chips and removable with ✕ */}
                            {certKeyAreas
                              .filter(
                                (name) =>
                                  !CERTIFICATE_SKILLS.some(
                                    (s) => s.name.toLowerCase() === name.toLowerCase()
                                  )
                              )
                              .map((customName) => (
                                <button
                                  key={customName}
                                  type="button"
                                  onClick={() => handleToggleSkill(customName)}
                                  aria-label={`Remove ${customName}`}
                                  className="min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border bg-[#4D19EA] text-white border-[#4D19EA] shadow-2xs hover:bg-[#3b11bd]"
                                >
                                  <span>{customName}</span>
                                  <span
                                    aria-hidden="true"
                                    className="ml-0.5 text-white/90 hover:text-white font-bold leading-none"
                                  >
                                    ✕
                                  </span>
                                </button>
                              ))}
                          </div>

                          {/* Optional custom tool chip input */}
                          <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2 mt-2">
                            <input
                              type="text"
                              value={customSkillInput}
                              onChange={(e) => setCustomSkillInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCustomSkill();
                                }
                              }}
                              placeholder="Add another tool/skill (optional)…"
                              className="flex-1 h-11 min-h-[44px] px-3.5 text-[16px] sm:text-xs rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                            />
                            <button
                              type="button"
                              onClick={handleAddCustomSkill}
                              disabled={!customSkillInput.trim() || certKeyAreas.length >= 12}
                              className="h-11 min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                            >
                              <Plus className="w-4 h-4 shrink-0" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>

                        {/* Custom Certificate Number (optional) */}
                        <div>
                          <label
                            htmlFor="cert-custom-id"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Custom certificate number{' '}
                            <span className="text-slate-400 font-normal">(optional)</span>
                          </label>
                          <input
                            id="cert-custom-id"
                            type="text"
                            value={certCustomId}
                            onChange={(e) => {
                              setCertCustomId(e.target.value);
                              setGeneratedCert(null);
                            }}
                            placeholder="Leave blank to auto-generate (e.g. IAMT-INT-DA-2026-0041)"
                            className="w-full h-11 min-h-[44px] px-3.5 font-mono text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                          />
                        </div>
                      </>
                    )}

                    {/* Optional Logo Choice (None, AWS, or Upload Custom Logo) */}
                    {!isCourseCompletionCert && (
                        <div>
                          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Logo{' '}
                            <span className="text-slate-400 font-normal">(optional)</span>
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('none');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'none'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>None</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('aws');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'aws'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>AWS</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCertLogo('custom');
                                setCustomLogoError(null);
                                setGeneratedCert(null);
                              }}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                                certLogo === 'custom'
                                  ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                                  : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>Upload Custom Logo</span>
                            </button>
                          </div>

                          {certLogo === 'custom' && (
                            <div className="mt-2.5 p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFF] space-y-3">
                              <input
                                ref={customLogoFileInputRef}
                                id="cert-custom-logo-input"
                                type="file"
                                accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
                                onChange={handleCustomLogoFileChange}
                                className="sr-only"
                              />

                              {!customLogoPreviewUrl && !customLogoDataUrl ? (
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-slate-700">
                                      Upload organization or company logo
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      PNG, JPG, JPEG, SVG, or WebP (max 5 MB) · Auto-resized to 94×58 px
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => customLogoFileInputRef.current?.click()}
                                    className="min-h-[44px] lg:min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                                  >
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Choose Logo File</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      style={{
                                        width: '94px',
                                        height: '58px',
                                        padding: '2px',
                                        boxSizing: 'border-box',
                                      }}
                                      className="rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden"
                                    >
                                      <img
                                        src={customLogoPreviewUrl || customLogoDataUrl}
                                        alt="Uploaded custom logo preview"
                                        style={{
                                          maxWidth: '100%',
                                          maxHeight: '100%',
                                          width: 'auto',
                                          height: 'auto',
                                          objectFit: 'contain',
                                          objectPosition: 'center',
                                          display: 'block',
                                        }}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-slate-800 truncate">
                                        {customLogoFileName || 'Custom logo uploaded'}
                                      </p>
                                      <p className="text-[11px] text-slate-500 mt-0.5">
                                        {customLogoDimensions
                                          ? `Original ${customLogoDimensions.width}×${customLogoDimensions.height} px · Auto-fitted to 94×58 px`
                                          : 'Auto-fitted to 94×58 px'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => customLogoFileInputRef.current?.click()}
                                      className="min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Upload className="w-3.5 h-3.5 shrink-0" />
                                      <span>Replace</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleRemoveCustomLogo}
                                      className="min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                      <span>Remove</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {customLogoError && (
                                <div
                                  role="alert"
                                  className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
                                >
                                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                  <span>{customLogoError}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                    )}

                    {/* Generate Submit Button (Full width on phones and desktop) */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isGeneratingCert}
                        className="w-full min-h-[48px] px-6 py-3 rounded-xl text-white font-semibold text-sm sm:text-base shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-4px_rgba(28,53,234,0.38)] active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        style={{
                          background:
                            'linear-gradient(135deg, #00B0F0 0%, #1C35EA 35%, #4D19EA 100%)',
                        }}
                      >
                        {isGeneratingCert ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                            <span>Generating certificate…</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-5 h-5 shrink-0" />
                            <span>Generate</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Generated Certificate Success Banner & Quick Actions */}
                  {generatedCert && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-emerald-950">
                            Certificate generated successfully!
                          </div>
                          <div className="mt-1 font-mono text-sm sm:text-base font-bold text-[#1E3A8A] break-all">
                            {generatedCert.certificateId}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={Boolean(downloadingCertId)}
                          onClick={() => handleDownloadCertificatePdf(generatedCert)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1C35EA] hover:bg-[#172bc2] text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          {downloadingCertId === generatedCert.certificateId ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                              <span>Preparing PDF…</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4 shrink-0" />
                              <span>Download PDF</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              `https://www.iamtechni.in/verify/${generatedCert.certificateId}`,
                              'Verification link copied!'
                            )
                          }
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Link2 className="w-4 h-4 shrink-0" />
                          <span>Copy link</span>
                        </button>

                        <a
                          href={buildWhatsAppShareUrl(generatedCert)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>Share on WhatsApp</span>
                        </a>

                        <a
                          href={buildGmailShareUrl(generatedCert)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
                        >
                          <Mail className="w-4 h-4 shrink-0" />
                          <span>Email</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Scaled Live Preview (sticky on desktop lg:sticky lg:top-6, full width below form on <1024px) */}
              <div className="lg:col-span-6 lg:sticky lg:top-6 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col items-center space-y-3 min-w-0">
                <div className="w-full flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="!font-['Outfit','Space_Grotesk',sans-serif] text-base font-bold text-[#1E3A8A]">
                      Live Certificate Preview
                    </h3>
                    <p className="text-xs text-slate-500">
                      Click the certificate to inspect at full A4 resolution (794 × 1123 px)
                    </p>
                    {certCandidateEmail.trim() && (
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        Candidate email:{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {certCandidateEmail.trim().toLowerCase()}
                        </span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFullPreviewCert(generatedCert ?? livePreviewData)}
                    className="min-h-[44px] lg:min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Full size</span>
                  </button>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Open full-size certificate preview"
                  onClick={() => setFullPreviewCert(generatedCert ?? livePreviewData)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFullPreviewCert(generatedCert ?? livePreviewData);
                    }
                  }}
                  className="w-full bg-slate-100/80 rounded-xl border border-slate-200/90 p-2 sm:p-4 flex items-center justify-center overflow-hidden cursor-zoom-in group"
                >
                  <div
                    ref={previewWrapperRef}
                    className="w-full max-w-[794px] mx-auto flex justify-center overflow-hidden"
                  >
                    <div
                      style={{
                        width: `${Math.floor(794 * previewScale)}px`,
                        height: `${Math.ceil(1123 * previewScale)}px`,
                        position: 'relative',
                      }}
                      className="shadow-lg bg-white shrink-0"
                    >
                      <div
                        style={{
                          width: '794px',
                          height: '1123px',
                          transform: `scale(${previewScale})`,
                          transformOrigin: 'top left',
                        }}
                      >
                        <CertificateTemplate data={generatedCert ?? livePreviewData} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Section: All Certificates List */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2
                    data-no-scroll-zoom
                    className="!font-['Outfit','Space_Grotesk',sans-serif] text-lg sm:text-xl font-bold text-[#1E3A8A]"
                  >
                    Issued Certificates ({certificates.length})
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Newest first · Search by recipient name or certificate number
                  </p>
                </div>

                <div className="w-full sm:w-80 relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={certificateSearchQuery}
                    onChange={(e) => setCertificateSearchQuery(e.target.value)}
                    placeholder="Search by name or certificate ID…"
                    aria-label="Search certificates"
                    className="w-full h-11 min-h-[44px] pl-10 pr-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                </div>
              </div>

              {certificatesErrorCode && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="min-w-0 break-all">
                    <span className="font-semibold">Certificate operation error:</span>{' '}
                    <code className="font-mono text-xs bg-rose-100 px-1.5 py-0.5 rounded">
                      {certificatesErrorCode}
                    </code>
                  </div>
                </div>
              )}

              {isCertificatesLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-600">
                  <Loader2 className="w-8 h-8 text-[#1C35EA] animate-spin" />
                  <p className="text-sm font-medium">Loading certificates…</p>
                </div>
              ) : filteredCertificates.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-slate-500">
                  <Award className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    {certificates.length === 0
                      ? 'No certificates generated yet.'
                      : 'No certificates match your search.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table (1024px and up) */}
                  <div className="hidden lg:block overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFF] border-b border-slate-200 text-xs font-mono uppercase tracking-wider text-slate-600">
                          <th className="py-3 px-4 font-bold">Certificate ID</th>
                          <th className="py-3 px-4 font-bold">Name</th>
                          <th className="py-3 px-4 font-bold">Course &amp; Type</th>
                          <th className="py-3 px-4 font-bold">Issue Date</th>
                          <th className="py-3 px-4 font-bold">Status</th>
                          <th className="py-3 px-4 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredCertificates.map((cert) => {
                          const certTemplateObj: CertificateTemplateData = {
                            certificateId: cert.certificateId,
                            fullName: cert.fullName,
                            type: cert.type,
                            course: cert.course,
                            durationMonths: cert.durationMonths,
                            durationDays: cert.durationDays,
                            startDate: cert.startDate,
                            endDate: cert.endDate,
                            issueDate: cert.issueDate,
                            college: cert.college,
                            keyAreas: cert.keyAreas,
                            logo: cert.logo,
                            customLogoUrl: cert.customLogoUrl,
                            status: cert.status,
                          };
                          return (
                            <tr key={cert.id} className="hover:bg-[#F8FAFF]">
                              <td className="py-3.5 px-4 font-mono font-bold text-[#1E3A8A] break-all max-w-[220px]">
                                {cert.certificateId}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-900">
                                  {cert.fullName}
                                </div>
                                {cert.college && (
                                  <div className="text-xs text-slate-500 truncate max-w-xs">
                                    {cert.college}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="text-slate-800 font-medium">
                                  {cert.course}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {cert.type === 'course_completion'
                                    ? 'Course Completion'
                                    : `${cert.type === 'student' ? 'Student' : 'Professional'} · ${formatDuration(cert.durationMonths, cert.durationDays)}`}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                                {formatCertificateDate(cert.issueDate)}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                    cert.status === 'revoked'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}
                                >
                                  {cert.status === 'revoked' ? 'Revoked' : 'Valid'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setFullPreviewCert(certTemplateObj)}
                                    className="min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditCertificate(cert)}
                                    className="min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={Boolean(downloadingCertId)}
                                    onClick={() =>
                                      handleDownloadCertificatePdf(certTemplateObj)
                                    }
                                    className="min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    {downloadingCertId === cert.certificateId ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                    <span>Download PDF</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(
                                        `https://www.iamtechni.in/verify/${cert.certificateId}`,
                                        'Verification link copied!'
                                      )
                                    }
                                    className="min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-slate-700 hover:text-[#1C35EA] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy link</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={updatingCertId === cert.id}
                                    onClick={() => handleToggleCertificateStatus(cert)}
                                    className={`min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                      cert.status === 'revoked'
                                        ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                        : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                                    }`}
                                  >
                                    {cert.status === 'revoked' ? (
                                      <>
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Restore</span>
                                      </>
                                    ) : (
                                      <>
                                        <Ban className="w-3.5 h-3.5" />
                                        <span>Revoke</span>
                                      </>
                                    )}
                                  </button>
                                  <button type="button" onClick={() => moveToRecycleBin('certificate', cert.id)} className="min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /><span>Delete</span></button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Stacked Cards on Phones and Small Tablets (below 1024px) */}
                  <div className="lg:hidden space-y-3">
                    {filteredCertificates.map((cert) => {
                      const certTemplateObj: CertificateTemplateData = {
                        certificateId: cert.certificateId,
                        fullName: cert.fullName,
                        type: cert.type,
                        course: cert.course,
                        durationMonths: cert.durationMonths,
                        durationDays: cert.durationDays,
                        startDate: cert.startDate,
                        endDate: cert.endDate,
                        issueDate: cert.issueDate,
                        college: cert.college,
                        keyAreas: cert.keyAreas,
                        logo: cert.logo,
                        customLogoUrl: cert.customLogoUrl,
                        status: cert.status,
                      };
                      return (
                        <div
                          key={cert.id}
                          className="rounded-xl border border-slate-200 p-4 space-y-3 bg-[#F8FAFF] min-w-0"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-slate-900 break-words">
                                {cert.fullName}
                              </div>
                              <div className="font-mono text-xs font-bold text-[#1C35EA] break-all mt-0.5">
                                {cert.certificateId}
                              </div>
                            </div>
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${
                                cert.status === 'revoked'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {cert.status === 'revoked' ? 'Revoked' : 'Valid'}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <div className="text-xs text-slate-600 break-words">
                              {cert.course} ·{' '}
                              {cert.type === 'course_completion'
                                ? 'Course Completion'
                                : `${cert.type === 'student' ? 'Student' : 'Professional'} (${formatDuration(cert.durationMonths, cert.durationDays)})`}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Issued: {formatCertificateDate(cert.issueDate)}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80">
                            <button
                              type="button"
                              onClick={() => setFullPreviewCert(certTemplateObj)}
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditCertificate(cert)}
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(downloadingCertId)}
                              onClick={() => handleDownloadCertificatePdf(certTemplateObj)}
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {downloadingCertId === cert.certificateId ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <Download className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>Download PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                copyToClipboard(
                                  `https://www.iamtechni.in/verify/${cert.certificateId}`,
                                  'Verification link copied!'
                                )
                              }
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5 shrink-0" />
                              <span>Copy link</span>
                            </button>

                            <button
                              type="button"
                              disabled={updatingCertId === cert.id}
                              onClick={() => handleToggleCertificateStatus(cert)}
                              className={`col-span-2 w-full min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                cert.status === 'revoked'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-rose-200 bg-rose-50 text-rose-700'
                              }`}
                            >
                              {cert.status === 'revoked' ? (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                  <span>Restore</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5 shrink-0" />
                                  <span>Revoke</span>
                                </>
                              )}
                            </button>
                            <button type="button" onClick={() => moveToRecycleBin('certificate', cert.id)} className="col-span-2 w-full min-h-[44px] px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /><span>Delete</span></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </div>
        ) : (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200"><h2 className="text-lg font-bold text-[#1E3A8A]">Recycle Bin</h2><p className="text-sm text-slate-500 mt-1">Deleted certificates and internship applications can be restored or permanently removed.</p></div>
            <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
              <thead><tr className="bg-[#F8FAFF] border-b border-slate-200 text-xs font-mono uppercase tracking-wider text-slate-600"><th className="py-3 px-4">Type</th><th className="py-3 px-4">Name</th><th className="py-3 px-4">ID</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Deleted date</th><th className="py-3 px-4">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {[...deletedCertificates.map((r) => ({ type: 'certificate' as const, id: r.id, name: r.fullName, publicId: r.certificateId, course: r.course, deletedAt: r.deletedAt })), ...deletedApplications.map((r) => ({ type: 'application' as const, id: r.id, name: r.fullName, publicId: r.applicationId, course: r.course, deletedAt: r.deletedAt }))].map((r) => (
                  <tr key={r.type + r.id}><td className="py-3 px-4">{r.type === 'certificate' ? 'Certificate' : 'Application'}</td><td className="py-3 px-4 font-semibold">{r.name}</td><td className="py-3 px-4 font-mono">{r.publicId || r.id}</td><td className="py-3 px-4">{r.course || '-'}</td><td className="py-3 px-4 whitespace-nowrap">{formatIndiaDateTime(r.deletedAt)}</td>
                    <td className="py-3 px-4"><div className="flex flex-wrap gap-2"><button type="button" onClick={() => restoreFromRecycleBin(r.type, r.id)} className="min-h-[38px] px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer">Restore</button><button type="button" onClick={() => deleteForever(r.type, r.id)} className="min-h-[38px] px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer">Delete Forever</button></div></td>
                  </tr>
                ))}
                {deletedApplications.length + deletedCertificates.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-slate-500">The Recycle Bin is empty.</td></tr>}
              </tbody></table></div>
          </section>
        )}
      </div>

      {/* Details Slide-over Panel (Full-screen on mobile, right drawer on desktop) */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Application details"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={() => setSelectedId(null)}
          />

          {/* Panel Container */}
          <div className="relative z-10 w-full md:max-w-xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            {/* Panel Header */}
            <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#1C35EA]">
                    {selectedApp.applicationId || '-'}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClasses(
                      selectedApp.status
                    )}`}
                  >
                    {formatStatusLabel(selectedApp.status)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submitted: {formatIndiaDateTime(selectedApp.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close details panel"
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="p-4 sm:p-6 space-y-6 flex-1">
              {/* Quick Contact Links */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex items-stretch gap-1.5">
                  <a
                    href={gmailComposeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(selectedApp.email, 'Email copied')}
                    aria-label="Copy email address"
                    title="Copy email"
                    className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Copy className="w-4 h-4 shrink-0" />
                  </button>
                </div>

                {isTouchOrMobileDevice ? (
                  <a
                    href={`tel:${selectedApp.phone}`}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Call</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        selectedApp.phone,
                        `Phone number copied: ${selectedApp.phone}`
                      )
                    }
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Call</span>
                  </button>
                )}

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Action Error Banner */}
              {actionErrorCode && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Update failed:</span>{' '}
                    <code className="font-mono text-xs bg-rose-100 px-1.5 py-0.5 rounded">
                      {actionErrorCode}
                    </code>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFF] p-4 space-y-4">
                <div className="text-xs font-mono uppercase tracking-wider font-bold text-[#1C35EA]">
                  Actions
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={isUpdating || selectedApp.status === 'approved'}
                    onClick={() =>
                      handleUpdateApplication(
                        'approved',
                        noteDraft,
                        'Application approved.'
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1C35EA] hover:bg-[#172bc2] text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Approve</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating || selectedApp.status === 'rejected'}
                    onClick={() => setIsRejectingPrompt(true)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Reject</span>
                  </button>

                  {selectedApp.status === 'approved' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleUpdateApplication(
                          'completed',
                          noteDraft,
                          'Marked as completed.'
                        )
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Award className="w-4 h-4 shrink-0" />
                      <span>Mark as Completed</span>
                    </button>
                  )}

                  {selectedApp.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => handlePrefillCertificateFromApplication(selectedApp)}
                      className="min-h-[44px] px-4 py-2 rounded-xl text-white text-sm font-semibold shadow-xs transition-all hover:opacity-95 inline-flex items-center gap-2 cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)',
                      }}
                    >
                      <Award className="w-4 h-4 shrink-0" />
                      <span>Generate Certificate</span>
                    </button>
                  )}
                </div>

                {selectedApp.certificateId && (
                  <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                    <span>
                      Certificate ID:{' '}
                      <strong className="font-mono">{selectedApp.certificateId}</strong>
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      {(() => {
                        const linkedRecord = certificates.find(
                          (c) =>
                            c.id === selectedApp.certificateId ||
                            c.certificateId.trim().toLowerCase() ===
                              selectedApp.certificateId.trim().toLowerCase()
                        );
                        return linkedRecord ? (
                          <button
                            type="button"
                            onClick={() => handleOpenEditCertificate(linkedRecord)}
                            className="font-semibold text-[#1C35EA] hover:underline cursor-pointer inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        ) : null;
                      })()}
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            `https://www.iamtechni.in/verify/${selectedApp.certificateId}`,
                            'Certificate link copied!'
                          )
                        }
                        className="font-semibold text-[#1C35EA] hover:underline cursor-pointer"
                      >
                        Copy verify link
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional Reject Confirmation Note */}
                {isRejectingPrompt && (
                  <div className="rounded-xl bg-white border border-rose-200 p-3.5 space-y-3">
                    <label
                      htmlFor="admin-reject-note"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Optional rejection note
                    </label>
                    <textarea
                      id="admin-reject-note"
                      rows={2}
                      value={rejectNoteDraft}
                      onChange={(e) => setRejectNoteDraft(e.target.value)}
                      placeholder="Enter reason or note (optional)…"
                      className="w-full p-2.5 text-base rounded-lg border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-rose-500"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() =>
                          handleUpdateApplication(
                            'rejected',
                            rejectNoteDraft,
                            'Application rejected.'
                          )
                        }
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Confirm Reject
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => setIsRejectingPrompt(false)}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Admin Note Box + Save Note */}
                <div className="space-y-2 pt-1 border-t border-slate-200/80">
                  <label
                    htmlFor="admin-note-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Admin note
                  </label>
                  <textarea
                    id="admin-note-input"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add internal review notes…"
                    className="w-full p-3 text-base rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1C35EA] focus:ring-3 focus:ring-[#1C35EA]/15"
                  />
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      handleUpdateApplication(
                        selectedApp.status,
                        noteDraft,
                        'Admin note saved.'
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1C35EA] bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Save note
                  </button>
                </div>
              </div>

              {/* Group 1: Personal */}
              <div className="space-y-2.5">
                <h2
                  data-no-scroll-zoom
                  className="!font-['Outfit','Space_Grotesk',sans-serif] text-base font-bold text-[#1E3A8A] flex items-center gap-2 border-b border-slate-200 pb-2"
                >
                  <User className="w-4 h-4 text-[#1C35EA]" />
                  <span>Personal</span>
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80 sm:col-span-2">
                    <dt className="text-xs font-semibold text-slate-500">Full name</dt>
                    <dd className="text-slate-900 font-semibold mt-0.5">
                      {selectedApp.fullName || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Email</dt>
                    <dd className="text-slate-900 font-medium mt-0.5 break-all">
                      {selectedApp.email || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Phone</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.phone || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80 sm:col-span-2">
                    <dt className="text-xs font-semibold text-slate-500">Address</dt>
                    <dd className="text-slate-900 font-medium mt-0.5 whitespace-pre-line break-words">
                      {selectedApp.address || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Area / Locality</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.area || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">City / District</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.city || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">State</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.state || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">PIN code</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.pincode || '-'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Group 2: Internship */}
              <div className="space-y-2.5">
                <h2
                  data-no-scroll-zoom
                  className="!font-['Outfit','Space_Grotesk',sans-serif] text-base font-bold text-[#1E3A8A] flex items-center gap-2 border-b border-slate-200 pb-2"
                >
                  <FileText className="w-4 h-4 text-[#1C35EA]" />
                  <span>Internship</span>
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Type</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.type === 'student'
                        ? 'Student Internship'
                        : 'Professional Internship'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Course</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selectedApp.course || '-'}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Duration</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {formatDuration(selectedApp.durationMonths, selectedApp.durationDays)}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Start – End dates</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {formatDateShort(selectedApp.startDate)} –{' '}
                      {formatDateShort(selectedApp.endDate)}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Submitted</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {formatIndiaDateTime(selectedApp.createdAt)}
                    </dd>
                  </div>
                  <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                    <dt className="text-xs font-semibold text-slate-500">Status</dt>
                    <dd className="mt-1">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClasses(
                          selectedApp.status
                        )}`}
                      >
                        {formatStatusLabel(selectedApp.status)}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Group 3: College (student) or Work (professional) */}
              {selectedApp.type === 'student' ? (
                <div className="space-y-2.5">
                  <h2
                    data-no-scroll-zoom
                    className="!font-['Outfit','Space_Grotesk',sans-serif] text-base font-bold text-[#1E3A8A] flex items-center gap-2 border-b border-slate-200 pb-2"
                  >
                    <GraduationCap className="w-4 h-4 text-[#1C35EA]" />
                    <span>College</span>
                  </h2>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80 sm:col-span-2">
                      <dt className="text-xs font-semibold text-slate-500">College name</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.college || '-'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">Degree</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.degree || '-'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">Department</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.department || '-'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">Semester</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.semester || '-'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <h2
                    data-no-scroll-zoom
                    className="!font-['Outfit','Space_Grotesk',sans-serif] text-base font-bold text-[#1E3A8A] flex items-center gap-2 border-b border-slate-200 pb-2"
                  >
                    <Briefcase className="w-4 h-4 text-[#1C35EA]" />
                    <span>Work</span>
                  </h2>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">
                        Highest qualification
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.qualification || '-'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">
                        Currently working
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.currentlyWorking ? 'Yes' : 'No'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">Company</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.company || '-'}
                      </dd>
                    </div>
                    <div className="bg-[#F4F7FC] rounded-xl p-3 border border-slate-200/80">
                      <dt className="text-xs font-semibold text-slate-500">Designation</dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {selectedApp.designation || '-'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {/* Review Audit Info (if reviewed) */}
              {(selectedApp.reviewedBy || selectedApp.reviewedAt) && (
                <div className="text-xs text-slate-500 pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2">
                  <span>Reviewed by: {selectedApp.reviewedBy || '-'}</span>
                  <span>Reviewed at: {formatIndiaDateTime(selectedApp.reviewedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-Size Certificate Preview Modal */}
      {fullPreviewCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-900/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Full-size certificate preview"
        >
          <div className="relative w-full max-w-[860px] max-h-[94vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
              <div className="min-w-0">
                <div className="font-mono text-sm font-bold text-[#1C35EA] break-all">
                  {fullPreviewCert.certificateId}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {fullPreviewCert.fullName || 'Applicant'} ·{' '}
                  {fullPreviewCert.course || 'Course'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(downloadingCertId)}
                  onClick={() => handleDownloadCertificatePdf(fullPreviewCert)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#1C35EA] hover:bg-[#172bc2] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {downloadingCertId === fullPreviewCert.certificateId ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(
                      `https://www.iamtechni.in/verify/${fullPreviewCert.certificateId}`,
                      'Verification link copied!'
                    )
                  }
                  className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFF] hover:bg-[#EEF4FF] text-[#1C35EA] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Copy link</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFullPreviewCert(null)}
                  aria-label="Close preview"
                  className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 bg-slate-100">
              <div
                ref={modalPreviewWrapperRef}
                className="w-full max-w-[794px] mx-auto flex justify-center overflow-hidden"
              >
                <div
                  style={{
                    width: `${Math.floor(794 * modalPreviewScale)}px`,
                    height: `${Math.ceil(1123 * modalPreviewScale)}px`,
                    position: 'relative',
                  }}
                  className="shadow-xl bg-white shrink-0"
                >
                  <div
                    style={{
                      width: '794px',
                      height: '1123px',
                      transform: `scale(${modalPreviewScale})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    <CertificateTemplate data={fullPreviewCert} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Certificate / Internship Record Modal */}
      {editingCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-900/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Edit certification or internship record"
        >
          <div className="relative w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div
              className="h-1.5 w-full shrink-0"
              style={{
                background:
                  'linear-gradient(90deg, #00B0F0 0%, #1C35EA 50%, #4D19EA 100%)',
              }}
            />

            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-white shrink-0">
              <div className="min-w-0">
                <h2
                  data-no-scroll-zoom
                  className="!font-['Outfit','Space_Grotesk',sans-serif] text-lg sm:text-xl font-bold text-[#14205A]"
                >
                  Edit Record
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 break-all">
                  Original ID:{' '}
                  <span className="font-mono font-semibold text-slate-700">
                    {editingCert.id}
                  </span>
                  {' · '}Created: {formatIndiaDateTime(editingCert.createdAt)}
                </p>
              </div>

              <button
                type="button"
                disabled={isSavingEdit}
                onClick={handleCloseEditCertificate}
                aria-label="Close edit modal"
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditCertificate}
              noValidate
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
            >
              {editFormError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <span>{editFormError}</span>
                </div>
              )}

              {/* Record Type */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Record type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditType('student');
                      setEditFormError(null);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                      editType === 'student'
                        ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                        : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Student</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditType('professional');
                      setEditFormError(null);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                      editType === 'professional'
                        ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                        : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Briefcase className="w-4 h-4 shrink-0" />
                    <span>Professional</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditType('course_completion');
                      setEditFormError(null);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                      editType === 'course_completion'
                        ? 'border-[#1C35EA] bg-[#EEF4FF] text-[#1C35EA]'
                        : 'border-slate-200 bg-[#F4F7FC] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Award className="w-4 h-4 shrink-0" />
                    <span>Course Completion</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Certificate ID */}
                <div>
                  <label
                    htmlFor="edit-cert-id"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Certificate ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cert-id"
                    type="text"
                    required
                    value={editCertificateId}
                    onChange={(e) => {
                      setEditCertificateId(e.target.value);
                      setEditFormError(null);
                    }}
                    className="w-full h-11 min-h-[44px] px-3.5 font-mono text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                </div>

                {/* Status */}
                <div>
                  <label
                    htmlFor="edit-cert-status"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="edit-cert-status"
                    value={editStatus}
                    onChange={(e) => {
                      setEditStatus(
                        e.target.value === 'revoked' ? 'revoked' : 'valid'
                      );
                      setEditFormError(null);
                    }}
                    className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                  >
                    <option value="valid">Valid</option>
                    <option value="revoked">Revoked</option>
                  </select>
                </div>
              </div>

              {/* Recipient Full Name */}
              <div>
                <label
                  htmlFor="edit-cert-full-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Full name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-cert-full-name"
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => {
                    setEditFullName(e.target.value);
                    setEditFormError(null);
                  }}
                  className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                />
              </div>

              {/* Email (for Course Completion records) */}
              {editType === 'course_completion' && (
                <div>
                  <label
                    htmlFor="edit-cert-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="edit-cert-email"
                    type="email"
                    value={editEmail}
                    onChange={(e) => {
                      setEditEmail(e.target.value);
                      setEditFormError(null);
                    }}
                    placeholder="e.g. student@example.com"
                    className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                </div>
              )}

              {/* Course / Internship Title + Duration */}
              <div
                className={
                  editType === 'course_completion'
                    ? ''
                    : 'grid grid-cols-1 sm:grid-cols-3 gap-3'
                }
              >
                <div className={editType === 'course_completion' ? '' : 'sm:col-span-2'}>
                  <label
                    htmlFor="edit-cert-course"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Course or internship title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cert-course"
                    type="text"
                    required
                    list="edit-cert-course-suggestions"
                    value={editCourse}
                    onChange={(e) => {
                      setEditCourse(e.target.value);
                      setEditFormError(null);
                    }}
                    className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                  <datalist id="edit-cert-course-suggestions">
                    {COURSES.filter((c) => c !== 'Other').map((courseName) => (
                      <option key={`intern-${courseName}`} value={courseName} />
                    ))}
                    {coursesData.map((courseItem) => (
                      <option key={`course-${courseItem.id}`} value={courseItem.title} />
                    ))}
                  </datalist>
                </div>

                {editType !== 'course_completion' && (
                  <div>
                    <label
                      htmlFor="edit-cert-duration"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Duration <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="edit-cert-duration"
                      value={
                        editDurationDays > 0
                          ? `days:${editDurationDays}`
                          : `months:${editDurationMonths}`
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith('days:')) {
                          setEditDurationDays(Number(val.slice(5)) || 10);
                          setEditDurationMonths(0);
                        } else {
                          setEditDurationDays(0);
                          setEditDurationMonths(Number(val.slice(7)) || 3);
                        }
                        setEditFormError(null);
                      }}
                      className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA] cursor-pointer"
                    >
                      <option value="days:10">10 days</option>
                      {editDurationDays > 0 && editDurationDays !== 10 && (
                        <option value={`days:${editDurationDays}`}>
                          {editDurationDays} {editDurationDays === 1 ? 'day' : 'days'}
                        </option>
                      )}
                      {CERTIFICATE_DURATIONS.map((m) => (
                        <option key={m} value={`months:${m}`}>
                          {m} {m === 1 ? 'month' : 'months'}
                        </option>
                      ))}
                      {editDurationDays === 0 && editDurationMonths > 12 && (
                        <option value={`months:${editDurationMonths}`}>
                          {editDurationMonths} months
                        </option>
                      )}
                    </select>
                  </div>
                )}
              </div>

              {/* Dates */}
              {editType === 'course_completion' ? (
                <div>
                  <label
                    htmlFor="edit-cert-issue-date"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Issue date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cert-issue-date"
                    type="date"
                    required
                    value={editIssueDate}
                    onChange={(e) => {
                      setEditIssueDate(e.target.value);
                      setEditFormError(null);
                    }}
                    className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="edit-cert-start-date"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Start date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="edit-cert-start-date"
                      type="date"
                      required
                      value={editStartDate}
                      onChange={(e) => {
                        setEditStartDate(e.target.value);
                        setEditFormError(null);
                      }}
                      className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-cert-end-date"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      End date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="edit-cert-end-date"
                      type="date"
                      required
                      value={editEndDate}
                      onChange={(e) => {
                        setEditEndDate(e.target.value);
                        setEditFormError(null);
                      }}
                      className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-cert-issue-date"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Issue date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="edit-cert-issue-date"
                      type="date"
                      required
                      value={editIssueDate}
                      onChange={(e) => {
                        setEditIssueDate(e.target.value);
                        setEditFormError(null);
                      }}
                      className="w-full h-11 min-h-[44px] px-3 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                    />
                  </div>
                </div>
              )}

              {/* College (for Student records) */}
              {editType === 'student' && (
                <div>
                  <label
                    htmlFor="edit-cert-college"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    College <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cert-college"
                    type="text"
                    required
                    value={editCollege}
                    onChange={(e) => {
                      setEditCollege(e.target.value);
                      setEditFormError(null);
                    }}
                    className="w-full h-11 min-h-[44px] px-3.5 text-[16px] sm:text-sm rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                </div>
              )}

              {/* Key Areas of Work */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Key areas of work (max 12)
                  </span>
                  <span className="text-xs font-mono font-semibold text-[#1C35EA]">
                    {editKeyAreas.length} / 12 selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-slate-200 bg-[#F8FAFF] max-h-[180px] overflow-y-auto">
                  {CERTIFICATE_SKILLS.map((skill) => {
                    const isSelected = editKeyAreas.includes(skill.name);
                    return (
                      <button
                        key={`edit-${skill.name}`}
                        type="button"
                        onClick={() => handleToggleEditSkill(skill.name)}
                        className={`min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border ${
                          isSelected
                            ? 'bg-[#1C35EA] text-white border-[#1C35EA] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#1C35EA]/40'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{skill.name}</span>
                      </button>
                    );
                  })}

                  {editKeyAreas
                    .filter(
                      (name) =>
                        !CERTIFICATE_SKILLS.some(
                          (s) => s.name.toLowerCase() === name.toLowerCase()
                        )
                    )
                    .map((customName) => (
                      <button
                        key={`edit-custom-${customName}`}
                        type="button"
                        onClick={() => handleToggleEditSkill(customName)}
                        aria-label={`Remove ${customName}`}
                        className="min-h-[44px] lg:min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer border bg-[#4D19EA] text-white border-[#4D19EA] shadow-2xs hover:bg-[#3b11bd]"
                      >
                        <span>{customName}</span>
                        <span
                          aria-hidden="true"
                          className="ml-0.5 text-white/90 hover:text-white font-bold leading-none"
                        >
                          ✕
                        </span>
                      </button>
                    ))}
                </div>

                <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2 mt-2">
                  <input
                    type="text"
                    value={editCustomSkillInput}
                    onChange={(e) => setEditCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditCustomSkill();
                      }
                    }}
                    placeholder="Add another tool/skill (optional)…"
                    className="flex-1 h-11 min-h-[44px] px-3.5 text-[16px] sm:text-xs rounded-xl border border-slate-200 bg-[#F4F7FC] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-[#1C35EA]"
                  />
                  <button
                    type="button"
                    onClick={handleAddEditCustomSkill}
                    disabled={!editCustomSkillInput.trim() || editKeyAreas.length >= 12}
                    className="h-11 min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={handleCloseEditCertificate}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="min-h-[44px] px-5 py-2 rounded-xl text-white text-sm font-semibold shadow-sm transition-all hover:opacity-95 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{
                    background:
                      'linear-gradient(135deg, #00B0F0 0%, #1C35EA 40%, #4D19EA 100%)',
                  }}
                >
                  {isSavingEdit ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Save</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Error Toast */}
      {pdfError && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-[60] bg-rose-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{pdfError}</span>
        </div>
      )}

      {/* Success Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
