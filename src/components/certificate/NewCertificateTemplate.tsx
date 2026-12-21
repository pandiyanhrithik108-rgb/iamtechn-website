import React from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  SIGNATURE_URL,
  getCertificateSkillConfig,
} from '../../data/certificateSkills';
import {
  formatCertificateDate,
  type CertificateTemplateProps,
} from './CertificateTemplate';

const BRAND_CYAN_TO_NAVY =
  'linear-gradient(90deg, #00B0F0 0%, #1C35EA 52%, #0B1E5B 100%)';
const ACCENT_RULE_GRADIENT =
  'linear-gradient(90deg, #00B0F0 0%, #1C35EA 100%)';

const FONT_SERIF = "'DM Serif Display', Georgia, 'Times New Roman', serif";
const FONT_DISPLAY =
  "'Outfit', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_SANS =
  "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

const RECIPIENT_MAX_WIDTH = 640;
const RECIPIENT_MAX_FONT_SIZE = 50;
const RECIPIENT_MIN_FONT_SIZE = 28;

export const NewCertificateTemplate: React.FC<CertificateTemplateProps> = ({
  data,
  containerRef,
}) => {
  const [signatureLoadFailed, setSignatureLoadFailed] = React.useState(false);
  const recipientNameRef = React.useRef<HTMLDivElement | null>(null);
  const [nameFontSize, setNameFontSize] = React.useState<number>(
    RECIPIENT_MAX_FONT_SIZE
  );

  const isStudent = data.type === 'student';
  const isCourseCompletion = data.type === 'course_completion';
  const showAwsLogo = data.logo === 'aws';
  const customLogoSrc = (data.customLogoUrl ?? '').trim();
  const showCustomLogo = data.logo === 'custom' && customLogoSrc.length > 0;

  const displayName = data.fullName.trim() || 'Student Full Name';
  const displayCourse = data.course.trim() || 'Course Name';
  const displayCollege = (data.college ?? '').trim() || 'College / University';
  const durationNum =
    typeof data.durationMonths === 'number' &&
    Number.isFinite(data.durationMonths) &&
    data.durationMonths > 0
      ? data.durationMonths
      : 1;
  const durationDaysNum =
    typeof data.durationDays === 'number' &&
    Number.isFinite(data.durationDays) &&
    data.durationDays > 0
      ? Math.round(data.durationDays)
      : 0;
  const durationLabel =
    durationDaysNum > 0 ? `${durationDaysNum}-day` : `${durationNum}-month`;

  const formattedStart = formatCertificateDate(data.startDate ?? '');
  const formattedEnd = formatCertificateDate(data.endDate ?? '');
  const formattedIssue = formatCertificateDate(data.issueDate);

  const displayCertId =
    data.certificateId.trim() ||
    (isCourseCompletion
      ? 'IAMT-CRS-2026-XXXXX'
      : isStudent
        ? 'IAMT-STU-2026-XXXXX'
        : 'IAMT-PRO-2026-XXXXX');

  const verifyUrl =
    (data.verificationUrl ?? '').trim() ||
    `https://www.iamtechni.in/verify/${encodeURIComponent(displayCertId)}`;

  const resolvedManagerName =
    (data.managerName ?? '').trim() || 'Hari Prasanna.R';
  const resolvedManagerDesignation =
    (data.managerDesignation ?? '').trim() ||
    (isCourseCompletion ? 'Manager' : 'Founder & CEO');
  const rawSignatureUrl =
    data.signatureUrl === undefined ? SIGNATURE_URL : data.signatureUrl.trim();
  const resolvedSignatureUrl =
    rawSignatureUrl === '/assets/aistudio/hari-signature_b44f28b8.png'
      ? SIGNATURE_URL
      : rawSignatureUrl;

  React.useEffect(() => {
    setSignatureLoadFailed(false);
  }, [resolvedSignatureUrl]);

  const adjustRecipientNameSize = React.useCallback(() => {
    const el = recipientNameRef.current;
    if (!el) return;

    const prevFontSize = el.style.fontSize;
    let nextSize = RECIPIENT_MAX_FONT_SIZE;
    el.style.fontSize = `${nextSize}px`;

    while (
      nextSize > RECIPIENT_MIN_FONT_SIZE &&
      el.scrollWidth > RECIPIENT_MAX_WIDTH
    ) {
      nextSize -= 1;
      el.style.fontSize = `${nextSize}px`;
    }

    el.style.fontSize = prevFontSize;
    setNameFontSize((current) => (current === nextSize ? current : nextSize));
  }, []);

  React.useLayoutEffect(() => {
    let active = true;
    adjustRecipientNameSize();

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) {
          adjustRecipientNameSize();
        }
      });
    }

    return () => {
      active = false;
    };
  }, [displayName, adjustRecipientNameSize]);

  const visibleSkills = (data.keyAreas ?? []).slice(0, 12);
  const isTwoRowSkills = visibleSkills.length > 5;
  const skillRows: string[][] = isTwoRowSkills
    ? [
        visibleSkills.slice(0, Math.ceil(visibleSkills.length / 2)),
        visibleSkills.slice(Math.ceil(visibleSkills.length / 2)),
      ]
    : [visibleSkills];

  const isRevoked = data.status === 'revoked';
  const customDescription = (data.description ?? '').trim();

  return (
    <div
      ref={containerRef}
      data-cert-template="new"
      style={{
        width: '794px',
        height: '1123px',
        minWidth: '794px',
        minHeight: '1123px',
        maxWidth: '794px',
        maxHeight: '1123px',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        color: '#0B1E5B',
        fontFamily: FONT_SANS,
        boxSizing: 'border-box',
        userSelect: 'none',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      {/* Subtle porcelain backdrop inside inner frame */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '22px',
          background:
            'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #F7FAFF 78%, #F0F6FF 100%)',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle geometric tech circuit SVG decoration inside borders */}
      <svg
        aria-hidden="true"
        width="794"
        height="1123"
        viewBox="0 0 794 1123"
        fill="none"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        {/* Top-left subtle geometric traces */}
        <path
          d="M28 118 H88 L112 94 H180"
          stroke="#00B0F0"
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <circle cx="182" cy="94" r="3" fill="#00B0F0" fillOpacity="0.24" />
        <path
          d="M28 138 H70 L90 118 H138"
          stroke="#1C35EA"
          strokeOpacity="0.14"
          strokeWidth="1.25"
        />
        <circle cx="140" cy="118" r="2.5" fill="#1C35EA" fillOpacity="0.2" />

        {/* Right-side subtle architectural lines (below header) */}
        <path
          d="M766 196 H708 L684 220 H626"
          stroke="#00B0F0"
          strokeOpacity="0.14"
          strokeWidth="1.25"
        />
        <circle cx="624" cy="220" r="2.5" fill="#00B0F0" fillOpacity="0.22" />

        {/* Corner precision brackets inside inner border */}
        <path d="M34 56 V34 H56" stroke="#1C35EA" strokeOpacity="0.38" strokeWidth="2" />
        <path d="M34 868 V890 H56" stroke="#00B0F0" strokeOpacity="0.35" strokeWidth="2" />
        <path d="M760 868 V890 H738" stroke="#1C35EA" strokeOpacity="0.38" strokeWidth="2" />
      </svg>

      {/* Top & bottom cyan-to-navy accent bars */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '6px',
          background: BRAND_CYAN_TO_NAVY,
          zIndex: 6,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '6px',
          background: BRAND_CYAN_TO_NAVY,
          zIndex: 6,
        }}
      />

      {/* Double architectural outer & inner borders */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '14px',
          border: '1.5px solid #CBD5E1',
          borderRadius: '4px',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '22px',
          border: '1px solid #DBEAFE',
          borderRadius: '2px',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />

      {/* Main Content Layout inside inner border: Upper Body + Pinned Footer */}
      <div
        style={{
          position: 'absolute',
          top: '22px',
          left: '22px',
          right: '22px',
          bottom: '22px',
          zIndex: 4,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {/* Upper Body Section */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isTwoRowSkills ? '70px 44px 20px 44px' : '78px 48px 24px 48px',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          {/* 1. Header Title & Course Block */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
            }}
          >
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: '#0284C7',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              IAMTECHNI · OFFICIAL TRAINING CREDENTIAL
            </div>

            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: '36px',
                fontWeight: 800,
                color: '#0B1E5B',
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
              }}
            >
              {isCourseCompletion
                ? 'Certificate of Completion'
                : 'Certificate of Internship'}
            </div>

            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: '17px',
                fontWeight: 600,
                color: '#1C35EA',
                lineHeight: 1.35,
                marginTop: '8px',
                maxWidth: '580px',
              }}
            >
              {isCourseCompletion
                ? displayCourse
                : isStudent
                  ? `Student Internship Program · ${displayCourse}`
                  : `Professional Internship Program · ${displayCourse}`}
            </div>

            <div
              style={{
                width: '84px',
                height: '3px',
                borderRadius: '999px',
                background: ACCENT_RULE_GRADIENT,
                marginTop: '14px',
              }}
            />
          </div>

          {/* 2. Center Student Name Focal Zone + Description */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
            }}
          >
            {/* Faint IAMTECHNI symbol behind focal name */}
            <img
              src="/iamtechni-symbol.png"
              alt=""
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '150px',
                height: 'auto',
                opacity: 0.045,
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            <div
              style={{
                position: 'relative',
                zIndex: 1,
                fontFamily: FONT_SANS,
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: '#64748B',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              This is to certify that
            </div>

            <div
              ref={recipientNameRef}
              data-cert-recipient-name="true"
              style={{
                position: 'relative',
                zIndex: 1,
                fontFamily: FONT_SERIF,
                fontSize: `${nameFontSize}px`,
                fontWeight: 400,
                color: '#0B1E5B',
                lineHeight: 1.12,
                letterSpacing: '-0.01em',
                maxWidth: `${RECIPIENT_MAX_WIDTH}px`,
                whiteSpace: 'nowrap',
              }}
            >
              {displayName}
            </div>

            {/* Subtle name underline divider */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                width: '280px',
                height: '1.5px',
                background:
                  'linear-gradient(90deg, rgba(0,176,240,0) 0%, rgba(28,53,234,0.45) 50%, rgba(0,176,240,0) 100%)',
                marginTop: '10px',
                marginBottom: '16px',
              }}
            />

            <div
              style={{
                position: 'relative',
                zIndex: 1,
                fontFamily: FONT_SANS,
                fontSize: '15px',
                fontWeight: 400,
                lineHeight: 1.6,
                color: '#334155',
                maxWidth: '580px',
                margin: '0 auto',
              }}
            >
              {customDescription ? (
                customDescription
              ) : isCourseCompletion ? (
                <>
                  Has successfully completed all coursework, practical labs, and
                  project requirements for the{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {displayCourse}
                  </strong>{' '}
                  program as prescribed by{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    IAMTECHNI
                  </strong>
                  .
                </>
              ) : isStudent ? (
                <>
                  a student of{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {displayCollege}
                  </strong>
                  , has successfully completed a{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {durationLabel}
                  </strong>{' '}
                  internship in{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {displayCourse}
                  </strong>{' '}
                  at{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    IAMTECHNI
                  </strong>{' '}
                  from{' '}
                  <strong style={{ fontWeight: 600, color: '#0B1E5B' }}>
                    {formattedStart}
                  </strong>{' '}
                  to{' '}
                  <strong style={{ fontWeight: 600, color: '#0B1E5B' }}>
                    {formattedEnd}
                  </strong>
                  , demonstrating dedication and applied engineering skills in real-world{' '}
                  {displayCourse} projects.
                </>
              ) : (
                <>
                  has successfully completed a{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {durationLabel}
                  </strong>{' '}
                  Professional Internship in{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    {displayCourse}
                  </strong>{' '}
                  at{' '}
                  <strong style={{ fontWeight: 700, color: '#0B1E5B' }}>
                    IAMTECHNI
                  </strong>{' '}
                  from{' '}
                  <strong style={{ fontWeight: 600, color: '#0B1E5B' }}>
                    {formattedStart}
                  </strong>{' '}
                  to{' '}
                  <strong style={{ fontWeight: 600, color: '#0B1E5B' }}>
                    {formattedEnd}
                  </strong>
                  , demonstrating dedication and applied engineering skills in real-world{' '}
                  {displayCourse} projects.
                </>
              )}
            </div>
          </div>

          {/* 3. Key Areas of Work / Technologies + Optional Partner Logo */}
          {(visibleSkills.length > 0 || showAwsLogo || showCustomLogo) && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                gap: isTwoRowSkills ? '10px' : '12px',
              }}
            >
              {visibleSkills.length > 0 && (
                <>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.16em',
                      color: '#0369A1',
                      textTransform: 'uppercase',
                    }}
                  >
                    KEY AREAS OF WORK &amp; TECHNOLOGIES
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: isTwoRowSkills ? '10px' : '12px',
                      width: '100%',
                    }}
                  >
                    {skillRows.map((rowItems, rowIndex) => (
                      <div
                        key={rowIndex}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'center',
                          gap: isTwoRowSkills ? '14px' : '18px',
                          flexWrap: 'nowrap',
                        }}
                      >
                        {rowItems.map((toolName) => {
                          const skill = getCertificateSkillConfig(toolName);
                          const IconComponent = skill.icon;
                          const circleSize = isTwoRowSkills ? 48 : 54;
                          const iconSize = isTwoRowSkills ? 21 : 24;

                          return (
                            <div
                              key={toolName}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                width: isTwoRowSkills ? '90px' : '98px',
                                minWidth: 0,
                              }}
                            >
                              <div
                                style={{
                                  width: `${circleSize}px`,
                                  height: `${circleSize}px`,
                                  borderRadius: '9999px',
                                  background: skill.useBrandGradient
                                    ? 'linear-gradient(135deg, #00B0F0 0%, #1C35EA 100%)'
                                    : skill.bgColor,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  boxShadow: '0 4px 10px rgba(11, 30, 91, 0.12)',
                                  marginBottom: '6px',
                                  flexShrink: 0,
                                }}
                              >
                                <IconComponent
                                  size={iconSize}
                                  color={skill.iconColor}
                                  strokeWidth={2.1}
                                />
                              </div>
                              <span
                                style={{
                                  fontFamily: FONT_SANS,
                                  fontSize: isTwoRowSkills ? '11px' : '12px',
                                  fontWeight: 600,
                                  color: '#0F172A',
                                  lineHeight: 1.25,
                                  textAlign: 'center',
                                  width: '100%',
                                  wordBreak: 'break-word',
                                  overflowWrap: 'anywhere',
                                }}
                              >
                                {toolName}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {showAwsLogo && (
                <div
                  data-cert-aws-logo="true"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '4px',
                  }}
                >
                  <svg
                    width={84}
                    height={50}
                    viewBox="0 55 640 400"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label="AWS"
                  >
                    <path
                      fill="#252F3E"
                      d="M180.41 203.01c-.72 22.65 10.6 32.68 10.88 39.05a8.164 8.164 0 0 1-4.1 6.27l-12.8 8.96a10.66 10.66 0 0 1-5.63 1.92c-.43-.02-8.19 1.83-20.48-25.61a78.608 78.608 0 0 1-62.61 29.45c-16.28.89-60.4-9.24-58.13-56.21-1.59-38.28 34.06-62.06 70.93-60.05 7.1.02 21.6.37 46.99 6.27v-15.62c2.69-26.46-14.7-46.99-44.81-43.91-2.4.01-19.4-.5-45.84 10.11-7.36 3.38-8.3 2.82-10.75 2.82-7.41 0-4.36-21.48-2.94-24.2 5.21-6.4 35.86-18.35 65.94-18.18a76.857 76.857 0 0 1 55.69 17.28 70.285 70.285 0 0 1 17.67 52.36l-.01 69.29zM93.99 235.4c32.43-.47 46.16-19.97 49.29-30.47 2.46-10.05 2.05-16.41 2.05-27.4-9.67-2.32-23.59-4.85-39.56-4.87-15.15-1.14-42.82 5.63-41.74 32.26-1.24 16.79 11.12 31.4 29.96 30.48zm170.92 23.05c-7.86.72-11.52-4.86-12.68-10.37l-49.8-164.65c-.97-2.78-1.61-5.65-1.92-8.58a4.61 4.61 0 0 1 3.86-5.25c.24-.04-2.13 0 22.25 0 8.78-.88 11.64 6.03 12.55 10.37l35.72 140.83 33.16-140.83c.53-3.22 2.94-11.07 12.8-10.24h17.16c2.17-.18 11.11-.5 12.68 10.37l33.42 142.63L420.98 80.1c.48-2.18 2.72-11.37 12.68-10.37h19.72c.85-.13 6.15-.81 5.25 8.58-.43 1.85 3.41-10.66-52.75 169.9-1.15 5.51-4.82 11.09-12.68 10.37h-18.69c-10.94 1.15-12.51-9.66-12.68-10.75L328.67 110.7l-32.78 136.99c-.16 1.09-1.73 11.9-12.68 10.75h-18.3zm273.48 5.63c-5.88.01-33.92-.3-57.36-12.29a12.802 12.802 0 0 1-7.81-11.91v-10.75c0-8.45 6.2-6.9 8.83-5.89 10.04 4.06 16.48 7.14 28.81 9.6 36.65 7.53 52.77-2.3 56.72-4.48 13.15-7.81 14.19-25.68 5.25-34.95-10.48-8.79-15.48-9.12-53.13-21-4.64-1.29-43.7-13.61-43.79-52.36-.61-28.24 25.05-56.18 69.52-55.95 12.67-.01 46.43 4.13 55.57 15.62 1.35 2.09 2.02 4.55 1.92 7.04v10.11c0 4.44-1.62 6.66-4.87 6.66-7.71-.86-21.39-11.17-49.16-10.75-6.89-.36-39.89.91-38.41 24.97-.43 18.96 26.61 26.07 29.7 26.89 36.46 10.97 48.65 12.79 63.12 29.58 17.14 22.25 7.9 48.3 4.35 55.44-19.08 37.49-68.42 34.44-69.26 34.42z"
                    />
                    <path
                      fill="#FF9900"
                      d="M578.59 368.94c-70.03 51.72-171.69 79.25-258.49 79.25A469.127 469.127 0 0 1 2.83 327.46c-6.53-5.89-.77-13.96 7.17-9.47a637.37 637.37 0 0 0 316.88 84.12 630.22 630.22 0 0 0 241.59-49.55c11.78-5 21.77 7.8 10.12 16.38zM607.78 335.65c-8.96-11.52-59.28-5.38-81.81-2.69-6.79.77-7.94-5.12-1.79-9.47 40.07-28.17 105.88-20.1 113.44-10.63 7.55 9.47-2.05 75.41-39.56 106.91-5.76 4.87-11.27 2.3-8.71-4.1 8.44-21.25 27.39-68.49 18.43-80.02z"
                    />
                  </svg>
                </div>
              )}

              {showCustomLogo && (
                <div
                  data-cert-custom-logo="true"
                  style={{
                    width: '90px',
                    height: '50px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={customLogoSrc}
                    alt="Partner Logo"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      width: 'auto',
                      height: 'auto',
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* 4. Issuing Date & Certificate ID Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              width: '100%',
              maxWidth: '580px',
              paddingTop: '8px',
            }}
          >
            <div style={{ textAlign: 'left' }}>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  color: '#64748B',
                  textTransform: 'uppercase',
                  marginBottom: '4px',
                }}
              >
                Issuing Date
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#0B1E5B',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formattedIssue}
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  color: '#64748B',
                  textTransform: 'uppercase',
                  marginBottom: '4px',
                }}
              >
                Certificate ID
              </div>
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#1C35EA',
                  letterSpacing: '0.02em',
                }}
              >
                {displayCertId}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer Band: Bottom-Left (IAMTECHNI), Bottom-Center (QR), Bottom-Right (Signature + Name + Designation) */}
        <div
          style={{
            height: '204px',
            flexShrink: 0,
            backgroundColor: '#F8FBFF',
            borderTop: '1px solid #DBEAFE',
            padding: '0 44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          {/* Bottom-Left: IAMTECHNI logo */}
          <div
            style={{
              width: '215px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}
          >
            <img
              src="/logo-on-white.png"
              alt="IAMTECHNI"
              style={{
                width: '165px',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
          </div>

          {/* Bottom-Center: QR Verification Code */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                padding: '6px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QRCodeCanvas
                value={verifyUrl}
                size={70}
                bgColor="#FFFFFF"
                fgColor="#0B1E5B"
                level="M"
              />
            </div>
            <span
              style={{
                marginTop: '6px',
                fontFamily: FONT_SANS,
                fontSize: '11px',
                fontWeight: 500,
                color: '#64748B',
                lineHeight: 1.2,
              }}
            >
              Scan to verify
            </span>
          </div>

          {/* Bottom-Right: Authorized Signature + Manager Name + Designation */}
          <div
            style={{
              width: '210px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              justifyContent: 'center',
              textAlign: 'right',
            }}
          >
            <div
              style={{
                height: '64px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'flex-end',
                marginBottom: '6px',
                boxSizing: 'border-box',
              }}
            >
              {resolvedSignatureUrl && !signatureLoadFailed ? (
                <img
                  src={resolvedSignatureUrl}
                  alt={`Signature of ${resolvedManagerName}`}
                  onError={() => setSignatureLoadFailed(true)}
                  style={{
                    maxWidth: '185px',
                    maxHeight: '64px',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    mixBlendMode: 'multiply',
                    display: 'block',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    fontFamily: FONT_SERIF,
                    fontStyle: 'italic',
                    fontSize: '30px',
                    fontWeight: 400,
                    color: '#0B1E5B',
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {resolvedManagerName}
                </div>
              )}
            </div>

            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: '14px',
                fontWeight: 700,
                color: '#0B1E5B',
                lineHeight: 1.25,
              }}
            >
              {resolvedManagerName}
            </div>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: '12px',
                fontWeight: 600,
                color: '#0284C7',
                lineHeight: 1.25,
                marginTop: '2px',
              }}
            >
              {resolvedManagerDesignation}
            </div>
          </div>
        </div>
      </div>

      {/* REVOKED Watermark if status === 'revoked' */}
      {isRevoked && (
        <div
          aria-label="Certificate Revoked"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              transform: 'rotate(-35deg)',
              fontFamily: FONT_DISPLAY,
              fontSize: '116px',
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#DC2626',
              opacity: 0.2,
              border: '10px solid #DC2626',
              padding: '12px 44px',
              borderRadius: '16px',
              textTransform: 'uppercase',
              lineHeight: 1,
            }}
          >
            REVOKED
          </div>
        </div>
      )}
    </div>
  );
};

export default NewCertificateTemplate;
