import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Download,
  ExternalLink,
  History,
  Loader2,
  Printer,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  CertificateTemplate,
  formatCertificateDate,
  type CertificateTemplateData,
  type CertificateTemplateVersion,
} from '../components/certificate/CertificateTemplate';
import { TemplateSelectionCards } from '../components/certificate/TemplateSelectionCards';
import { CertificateFormPanel } from '../components/certificate/CertificateFormPanel';
import { CertificatePreviewStage } from '../components/certificate/CertificatePreviewStage';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import {
  deleteSavedCertificateById,
  generateCertificateId,
  getDefaultCertificateFormData,
  getTemplateThumbnailSample,
  listSavedCertificates,
  saveCertificateToRegistry,
  type StoredCertificateRecord,
} from '../lib/certificateRegistry';

export const CertificateGeneratorPage: React.FC = () => {
  const [formData, setFormData] = useState<CertificateTemplateData>(() =>
    getDefaultCertificateFormData()
  );
  const [savedRecords, setSavedRecords] = useState<StoredCertificateRecord[]>(() =>
    listSavedCertificates()
  );
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [modalPreviewTemplate, setModalPreviewTemplate] =
    useState<CertificateTemplateVersion | null>(null);
  const [modalPreviewSampleMode, setModalPreviewSampleMode] = useState(false);

  const printableRef = useRef<HTMLDivElement | null>(null);
  const modalStageRef = useRef<HTMLDivElement | null>(null);
  const [modalScale, setModalScale] = useState(0.75);

  const nativeWidth = 794;
  const nativeHeight = 1123;

  const modalData: CertificateTemplateData = modalPreviewTemplate
    ? modalPreviewSampleMode
      ? getTemplateThumbnailSample(modalPreviewTemplate)
      : { ...formData, template: modalPreviewTemplate }
    : formData;
  const isModalNew = modalData.template === 'new';
  const modalNativeW = 794;
  const modalNativeH = 1123;

  useEffect(() => {
    if (!modalPreviewTemplate) return;
    const updateModalScale = () => {
      const containerW = modalStageRef.current?.clientWidth || window.innerWidth - 64;
      const maxH = window.innerHeight - 190;
      const scaleW = (containerW - 24) / modalNativeW;
      const scaleH = maxH / modalNativeH;
      setModalScale(Math.max(0.24, Math.min(1, scaleW, scaleH)));
    };
    updateModalScale();
    window.addEventListener('resize', updateModalScale);
    return () => window.removeEventListener('resize', updateModalScale);
  }, [modalPreviewTemplate, modalNativeW, modalNativeH]);

  const handleSelectTemplate = useCallback((template: CertificateTemplateVersion) => {
    setFormData((prev) => ({
      ...prev,
      template,
    }));
  }, []);

  const handleSwitchTemplate = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      template: prev.template === 'new' ? 'old' : 'new',
    }));
  }, []);

  const handleGenerateNewId = useCallback(() => {
    setFormData((prev) => {
      const nextId = generateCertificateId(prev.type);
      return {
        ...prev,
        certificateId: nextId,
        verificationUrl: `https://www.iamtechni.in/verify/${encodeURIComponent(nextId)}`,
      };
    });
  }, []);

  const handleResetForm = useCallback(() => {
    setFormData((prev) => ({
      ...getDefaultCertificateFormData(),
      template: prev.template ?? 'new',
    }));
    setPdfError(null);
  }, []);

  const persistCurrentRecord = useCallback((record: CertificateTemplateData) => {
    const updated = saveCertificateToRegistry(record);
    setSavedRecords(updated);
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    const targetEl = printableRef.current;
    if (!targetEl || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    setPdfError(null);
    try {
      persistCurrentRecord(formData);
      await downloadCertificatePdf(
        targetEl,
        formData.certificateId || 'IAMT-CERTIFICATE',
        'portrait'
      );
    } catch (err) {
      console.error('[CertificateGeneratorPage] PDF export error:', err);
      setPdfError('Unable to export PDF right now. Please try again or use Print.');
    } finally {
      setIsDownloadingPdf(false);
    }
  }, [formData, isDownloadingPdf, persistCurrentRecord]);

  const handlePrint = useCallback(() => {
    persistCurrentRecord(formData);
    window.print();
  }, [formData, persistCurrentRecord]);

  const handleSaveAndCopyVerifyLink = useCallback(async () => {
    persistCurrentRecord(formData);
    const certId = (formData.certificateId || 'IAMT-STU-2026-DEV01').trim().toUpperCase();
    const verifyPath = `${window.location.origin}/verify/${encodeURIComponent(certId)}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(verifyPath);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = verifyPath;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
    } catch {
      // Clipboard fallback silent ignore
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  }, [formData, persistCurrentRecord]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif" }}
    >
      {/* Print Stylesheet: A4 portrait */}
      <style>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }
        @media print {
          html, body {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          #iamtechni-printable-certificate,
          #iamtechni-printable-certificate * {
            visibility: visible !important;
          }
          #iamtechni-printable-certificate {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: ${nativeWidth}px !important;
            height: ${nativeHeight}px !important;
            transform: none !important;
            margin: 0 !important;
            padding: 0 !important;
            z-index: 999999 !important;
          }
        }
      `}</style>

      {/* Off-screen 1:1 unscaled render node for exact PDF & Print capture */}
      <div
        id="iamtechni-printable-certificate"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-12000px',
          top: 0,
          width: `${nativeWidth}px`,
          height: `${nativeHeight}px`,
          pointerEvents: 'none',
          zIndex: -1,
          overflow: 'hidden',
        }}
      >
        <CertificateTemplate containerRef={printableRef} data={formData} />
      </div>

      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <img
                src="/logo-on-white.png"
                alt="IAMTECHNI"
                className="h-7 sm:h-8 w-auto object-contain"
              />
            </Link>
            <span className="hidden sm:inline-block h-5 w-px bg-slate-200" />
            <span className="hidden sm:inline-block text-xs font-semibold tracking-tight text-slate-600 whitespace-nowrap">
              Certificate Studio
            </span>
          </div>

          {/* Center: Single-line Nav Links */}
          <nav
            aria-label="Studio navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('templates')}
              className="hover:text-[#1C35EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('editor-workspace')}
              className="hover:text-[#1C35EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Editor
            </button>
            <Link
              to={`/verify/${encodeURIComponent(formData.certificateId || '')}`}
              className="hover:text-[#1C35EA] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-[#1C35EA]" />
              <span>Verify Certificate</span>
            </Link>
            <Link
              to="/"
              className="hover:text-[#1C35EA] transition-colors whitespace-nowrap shrink-0"
            >
              Company Website
            </Link>
          </nav>

          {/* Right: Saved History + Primary Download CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistoryDrawer(true)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-slate-500" />
              <span>Saved ({savedRecords.length})</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="h-9 px-4 rounded-lg bg-[#1C35EA] hover:bg-[#152AC0] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Exporting…</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div id="main-content" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8">
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <h1
              className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight"
              style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
            >
              IAMTECHNI Certificate Generator
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              Generate, customize, preview, and export official IAMTECHNI internship and training certificates using either the classic or modern layout.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <Link
              to={`/verify/${encodeURIComponent(formData.certificateId || '')}`}
              onClick={() => persistCurrentRecord(formData)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Verify Page</span>
            </Link>
          </div>
        </div>

        {pdfError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center justify-between gap-3"
          >
            <span>{pdfError}</span>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              className="text-rose-600 hover:text-rose-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 1: Selectable Template Cards */}
        <TemplateSelectionCards
          selectedTemplate={formData.template ?? 'new'}
          onSelectTemplate={handleSelectTemplate}
          onPreviewTemplate={(tpl) => {
            setModalPreviewSampleMode(true);
            setModalPreviewTemplate(tpl);
          }}
        />

        {/* Step 2: Interactive 2-Column Editor & Live Preview */}
        <section
          id="editor-workspace"
          aria-label="Certificate editor workspace"
          className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
        >
          <div className="xl:col-span-5 min-w-0">
            <CertificateFormPanel
              data={formData}
              onChange={setFormData}
              onGenerateNewId={handleGenerateNewId}
              onResetForm={handleResetForm}
            />
          </div>

          <div className="xl:col-span-7 xl:sticky xl:top-22 min-w-0">
            <CertificatePreviewStage
              data={formData}
              isDownloadingPdf={isDownloadingPdf}
              onDownloadPdf={handleDownloadPdf}
              onPrint={handlePrint}
              onOpenModalPreview={() => {
                setModalPreviewSampleMode(false);
                setModalPreviewTemplate(formData.template ?? 'new');
              }}
              onSwitchTemplate={handleSwitchTemplate}
              onResetForm={handleResetForm}
              onSaveAndVerify={handleSaveAndCopyVerifyLink}
              savedNotice={savedNotice}
            />
          </div>
        </section>
      </div>

      {/* Full-Size Certificate Preview Modal */}
      {modalPreviewTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Certificate Full Preview"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex flex-col p-3 sm:p-6"
          onClick={() => setModalPreviewTemplate(null)}
        >
          <div
            className="max-w-[1220px] w-full mx-auto bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                  {isModalNew ? 'NEW IAMTECHNI Design Preview' : 'OLD IAMTECHNI Design Preview'}
                </h3>
                <p className="text-xs text-slate-500">
                  {modalPreviewSampleMode
                    ? 'Template preview with sample credential data'
                    : `Live preview for ${modalData.fullName || 'Student'} · ${modalData.certificateId}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {modalPreviewSampleMode && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectTemplate(modalPreviewTemplate);
                      setModalPreviewTemplate(null);
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#1C35EA] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Use This Template</span>
                  </button>
                )}

                {!modalPreviewSampleMode && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      disabled={isDownloadingPdf}
                      className="h-9 px-3.5 rounded-lg bg-[#1C35EA] hover:bg-[#152AC0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setModalPreviewTemplate(null)}
                  aria-label="Close preview"
                  className="h-9 w-9 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={modalStageRef}
              className="flex-1 overflow-auto bg-[#F1F5F9] p-4 sm:p-6 flex items-center justify-center"
            >
              <div
                style={{
                  width: `${Math.floor(modalNativeW * modalScale)}px`,
                  height: `${Math.ceil(modalNativeH * modalScale)}px`,
                  position: 'relative',
                }}
                className="bg-white shadow-2xl border border-slate-300 overflow-hidden shrink-0"
              >
                <div
                  style={{
                    width: `${modalNativeW}px`,
                    height: `${modalNativeH}px`,
                    transform: `scale(${modalScale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <CertificateTemplate data={modalData} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Certificates Drawer */}
      {showHistoryDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Saved Certificates"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
          onClick={() => setShowHistoryDrawer(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Saved Certificates
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Certificates exported or saved from this browser verify directly on /verify.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedRecords.length === 0 ? (
                <div className="text-center py-12 px-4 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-600">
                    No saved certificates yet.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Download a PDF, Print, or click Save &amp; Copy Verify Link to store a credential record here.
                  </p>
                </div>
              ) : (
                savedRecords.map((rec) => (
                  <div
                    key={rec.certificateId}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {rec.data.fullName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {rec.data.course} ·{' '}
                          {rec.data.template === 'new' ? 'NEW Layout' : 'OLD Layout'}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#1C35EA] shrink-0">
                        {rec.certificateId}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                      <span className="text-slate-400">
                        Issued {formatCertificateDate(rec.data.issueDate)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(rec.data);
                            setShowHistoryDrawer(false);
                          }}
                          className="font-semibold text-[#1C35EA] hover:underline cursor-pointer"
                        >
                          Load
                        </button>
                        <Link
                          to={`/verify/${encodeURIComponent(rec.certificateId)}`}
                          className="font-semibold text-slate-600 hover:text-[#1C35EA]"
                        >
                          Verify
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete ${rec.certificateId}`}
                          onClick={() =>
                            setSavedRecords(deleteSavedCertificateById(rec.certificateId))
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificateGeneratorPage;
