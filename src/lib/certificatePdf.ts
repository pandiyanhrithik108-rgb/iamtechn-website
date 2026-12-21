import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import html2canvas from 'html2canvas';

async function waitForImagesAndFonts(element: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }

  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 4000);
        })
    )
  );
}

export async function downloadCertificatePdf(
  element: HTMLElement,
  certificateId: string,
  forcedOrientation?: 'portrait' | 'landscape'
): Promise<void> {
  await waitForImagesAndFonts(element);

  // Give browser one paint cycle after font/image readiness
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

  const rect = element.getBoundingClientRect();
  const width = Math.round(element.offsetWidth || rect.width || 1123);
  const height = Math.round(element.offsetHeight || rect.height || 794);
  const orientation: 'portrait' | 'landscape' =
    forcedOrientation ?? (width >= height ? 'landscape' : 'portrait');

  let imgDataUrl = '';

  try {
    imgDataUrl = await toPng(element, {
      cacheBust: true,
      pixelRatio: 2.5,
      width,
      height,
      backgroundColor: '#FFFFFF',
      style: {
        transform: 'none',
        transformOrigin: 'top left',
      },
    });
  } catch (err) {
    console.warn('[certificatePdf] html-to-image failed, falling back to html2canvas:', err);
  }

  if (!imgDataUrl || imgDataUrl === 'data:,') {
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#FFFFFF',
      width,
      height,
      logging: false,
    });
    imgDataUrl = canvas.toDataURL('image/png', 1.0);
  }

  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  pdf.addImage(imgDataUrl, 'PNG', 0, 0, width, height, undefined, 'FAST');

  const safeId = (certificateId || 'Certificate')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-');

  pdf.save(`IAMTECHNI-Certificate-${safeId}.pdf`);
}
