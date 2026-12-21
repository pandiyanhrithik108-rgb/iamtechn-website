import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Printer,
  RotateCcw,
} from 'lucide-react';
import {
  CertificateTemplate,
  type CertificateTemplateData,
} from './CertificateTemplate';

export interface CertificatePreviewStageProps {
  data: CertificateTemplateData;
  isDownloadingPdf: boolean;
  onDownloadPdf: () => void;
  onPrint: () => void;
  onOpenModalPreview: () => void;
  onSwitchTemplate: () => void;
  onResetForm: () => void;
  onSaveAndVerify: () => void;
  savedNotice: boolean;
}

export const CertificatePreviewStage: React.FC<CertificatePreviewStageProps> = ({
  data,
  isDownloadingPdf,
  onDownloadPdf,
  onPrint,
  onOpenModalPreview,
  onSwitchTemplate,
  onResetForm,
  onSaveAndVerify,
  savedNotice,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isNewTemplate = data.template === 'new';
  const nativeWidth = 794;
  const nativeHeight = 1123;

  const [scale, setScale] = useState<number>(0.62);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const recalc = (width: number) => {
      if (width <= 0) return;
      const maxFit = (width - 8) / nativeWidth;
      const cap = 0.72;
      setScale(Math.max(0.24, Math.min(cap, maxFit)));
    };

    recalc(el.getBoundingClientRect().width || el.clientWidth);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          recalc(
            entry.contentRect?.width || el.getBoundingClientRect().width || el.clientWidth
          );
        }
      });
      observer.observe(el);
    }

    const onResize = () => {
      recalc(el.getBoundingClientRect().width || el.clientWidth);
    };
    window.addEventListener('resize', onResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [nativeWidth, isNewTemplate]);

  const scaledW = Math.floor(nativeWidth * scale);
  const scaledH = Math.ceil(nativeHeight * scale);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
      {/* Toolbar Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <span>Live Certificate Preview</span>
            <span className="text-xs font-mono font-medium text-slate-500">
              {isNewTemplate ? 'NEW · 794×1123' : 'OLD · 794×1123'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSwitchTemplate}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#1C35EA]" />
            <span>Switch to {isNewTemplate ? 'OLD' : 'NEW'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenModalPreview}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <span>Preview Certificate</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print Certificate</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf}
            className="h-9 px-4 rounded-lg bg-[#1C35EA] hover:bg-[#152AC0] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {isDownloadingPdf ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating PDF…</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Scaled Canvas Stage */}
      <div className="p-4 sm:p-6 bg-[#F1F5F9] flex flex-col items-center justify-center min-h-[420px]">
        <div
          ref={wrapperRef}
          className="w-full flex items-center justify-center overflow-hidden"
        >
          <div
            style={{
              width: `${scaledW}px`,
              height: `${scaledH}px`,
              position: 'relative',
            }}
            className="bg-white shadow-xl border border-slate-300/80 overflow-hidden shrink-0"
          >
            <div
              style={{
                width: `${nativeWidth}px`,
                height: `${nativeHeight}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <CertificateTemplate data={data} />
            </div>
          </div>
        </div>
      </div>

      {/* Stage Footer Controls */}
      <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-500 min-w-0">
          <span className="font-mono font-semibold text-slate-700 truncate">
            {data.certificateId || 'IAMT-STU-2026-XXXXX'}
          </span>
          <span>·</span>
          <span>Live 1:1 export parity</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onResetForm}
            className="h-8 px-2.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>

          <button
            type="button"
            onClick={onSaveAndVerify}
            className="h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-[#EEF4FF] text-[#1C35EA] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Saved &amp; Link Copied</span>
              </>
            ) : (
              <>
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Save &amp; Copy Verify Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CertificatePreviewStage;
