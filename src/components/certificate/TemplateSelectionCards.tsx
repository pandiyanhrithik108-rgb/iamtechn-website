import React, { useMemo } from 'react';
import { Check, Eye, Layers } from 'lucide-react';
import {
  CertificateTemplate,
  type CertificateTemplateVersion,
} from './CertificateTemplate';
import { getTemplateThumbnailSample } from '../../lib/certificateRegistry';

export interface TemplateSelectionCardsProps {
  selectedTemplate: CertificateTemplateVersion;
  onSelectTemplate: (template: CertificateTemplateVersion) => void;
  onPreviewTemplate: (template: CertificateTemplateVersion) => void;
}

interface TemplateCardMeta {
  id: CertificateTemplateVersion;
  name: string;
  specs: string;
  summary: string;
  nativeWidth: number;
  nativeHeight: number;
  previewScale: number;
}

const TEMPLATE_OPTIONS: TemplateCardMeta[] = [
  {
    id: 'old',
    name: 'OLD IAMTECHNI Design',
    specs: 'A4 Portrait · Classic Heritage Layout · 794 × 1123',
    summary:
      'Preserves the original IAMTECHNI certificate geometry, soft #F5F9FF canvas, gradient rail framing, and verified QR footer.',
    nativeWidth: 794,
    nativeHeight: 1123,
    previewScale: 0.215,
  },
  {
    id: 'new',
    name: 'NEW IAMTECHNI Design',
    specs: 'A4 Portrait · Modern Executive Layout · 794 × 1123',
    summary:
      'Crisp modern executive certificate with architectural double borders, centered recipient typography, and structured credential footer.',
    nativeWidth: 794,
    nativeHeight: 1123,
    previewScale: 0.215,
  },
];

export const TemplateSelectionCards: React.FC<TemplateSelectionCardsProps> = ({
  selectedTemplate,
  onSelectTemplate,
  onPreviewTemplate,
}) => {
  const oldSample = useMemo(() => getTemplateThumbnailSample('old'), []);
  const newSample = useMemo(() => getTemplateThumbnailSample('new'), []);

  return (
    <section
      id="templates"
      aria-labelledby="template-selection-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1C35EA]">
            <Layers className="w-3.5 h-3.5" />
            <span>Step 1 · Certificate Layout</span>
          </div>
          <h2
            id="template-selection-heading"
            data-no-scroll-zoom
            className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight mt-0.5"
            style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
          >
            Select Certificate Template
          </h2>
        </div>
        <p className="text-sm text-slate-500">
          Switch templates anytime without losing your entered student or course details.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {TEMPLATE_OPTIONS.map((tpl) => {
          const isSelected = selectedTemplate === tpl.id;
          const sampleData = tpl.id === 'old' ? oldSample : newSample;
          const thumbW = Math.round(tpl.nativeWidth * tpl.previewScale);
          const thumbH = Math.round(tpl.nativeHeight * tpl.previewScale);

          return (
            <div
              key={tpl.id}
              onClick={() => onSelectTemplate(tpl.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTemplate(tpl.id);
                }
              }}
              aria-pressed={isSelected}
              className={`group rounded-xl bg-white transition-all duration-150 cursor-pointer overflow-hidden flex flex-col sm:flex-row ${
                isSelected
                  ? 'border-2 border-[#1C35EA] ring-4 ring-[#1C35EA]/10 shadow-sm'
                  : 'border border-slate-200 hover:border-slate-300 shadow-2xs'
              }`}
            >
              {/* Thumbnail stage */}
              <div className="sm:w-[320px] shrink-0 bg-[#F1F5F9] border-b sm:border-b-0 sm:border-r border-slate-200 p-4 flex items-center justify-center min-h-[240px]">
                <div
                  style={{
                    width: `${thumbW}px`,
                    height: `${thumbH}px`,
                  }}
                  className="relative bg-white shadow-md border border-slate-200/90 overflow-hidden shrink-0"
                >
                  <div
                    style={{
                      width: `${tpl.nativeWidth}px`,
                      height: `${tpl.nativeHeight}px`,
                      transform: `scale(${tpl.previewScale})`,
                      transformOrigin: 'top left',
                      pointerEvents: 'none',
                    }}
                  >
                    <CertificateTemplate data={sampleData} />
                  </div>
                </div>
              </div>

              {/* Card details & actions */}
              <div className="flex-1 p-5 flex flex-col justify-between gap-4 min-w-0">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      data-no-scroll-zoom
                      className="text-base font-bold text-[#0F172A] leading-snug"
                      style={{
                        fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif",
                      }}
                    >
                      {tpl.name}
                    </h3>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C35EA] shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-mono text-slate-500">
                    {tpl.specs}
                  </p>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {tpl.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTemplate(tpl.id);
                    }}
                    className={`h-9 px-4 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1C35EA] text-white'
                        : 'bg-slate-900 hover:bg-[#1C35EA] text-white'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <span>Select Template</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewTemplate(tpl.id);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default TemplateSelectionCards;
