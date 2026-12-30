import { jsPDF } from 'jspdf';
import type { Locale } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import { MEASURES_PER_PAGE } from '../music/constants';
import type { ScoreDocument } from '../music/types';
import { PAGE_SVG_HEIGHT, PAGE_SVG_WIDTH, renderScorePageToSvg } from '../music/vexRenderer';

export interface ExportPdfOptions {
  score: ScoreDocument;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  locale: Locale;
}

/**
 * Converts an SVG element into a high-resolution PNG data URL via an offscreen canvas.
 */
async function svgToHighResPng(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  scale = 3
): Promise<string> {
  const cloned = svgEl.cloneNode(true) as SVGSVGElement;
  // Remove interactive overlay layer so PDF stays 100% pure print notation
  const overlay = cloned.querySelector('[data-layer="interactive-overlay"]');
  if (overlay) overlay.remove();

  cloned.removeAttribute('style');
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(width));
  cloned.setAttribute('height', String(height));
  cloned.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = `
    .vex-note-label {
      font-family: "Plus Jakarta Sans", Arial, Helvetica, sans-serif;
      font-weight: 800;
    }
  `;
  cloned.insertBefore(styleEl, cloned.firstChild);

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize canvas context for PDF export.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/png', 1.0);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sanitizePart(raw: string): string {
  return raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Exports all pages of the composition into a crisp, printable Letter-size PDF.
 * Filename format: "<title> by <composer> - <class>.pdf" (omits class suffix if empty).
 */
export async function exportScoreToPdf(options: ExportPdfOptions): Promise<string> {
  const { score, boomwhackerMode, showNoteNames, locale } = options;
  const tr = TRANSLATIONS[locale];
  const pageCount = Math.max(1, Math.ceil(score.measures.length / MEASURES_PER_PAGE));

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
    compress: true,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const marginX = 36;
  const usableWidth = pdfWidth - marginX * 2;

  const titleText = score.title.trim() || tr.defaultTitle;
  const composerText = score.composer.trim() || tr.defaultComposer;
  const classText = score.studentClass.trim();

  const offscreen = document.createElement('div');
  offscreen.style.position = 'fixed';
  offscreen.style.left = '-10000px';
  offscreen.style.top = '0';
  offscreen.style.width = `${PAGE_SVG_WIDTH}px`;
  offscreen.style.visibility = 'hidden';
  offscreen.style.pointerEvents = 'none';
  document.body.appendChild(offscreen);

  try {
    for (let pageIdx = 0; pageIdx < pageCount; pageIdx++) {
      if (pageIdx > 0) {
        pdf.addPage();
      }

      pdf.setTextColor(17, 24, 39);
      if (pageIdx === 0) {
        pdf.setFont('times', 'bold');
        pdf.setFontSize(26);
        pdf.text(titleText, pdfWidth / 2, 64, { align: 'center' });

        pdf.setFont('times', 'italic');
        pdf.setFontSize(13);
        pdf.setTextColor(71, 85, 105);
        const rightMeta = classText
          ? `${composerText}  ·  ${tr.classLabel}: ${classText}`
          : composerText;
        pdf.text(rightMeta, pdfWidth - marginX, 92, { align: 'right' });

        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.75);
        pdf.line(marginX, 104, pdfWidth - marginX, 104);
      } else {
        pdf.setFont('times', 'normal');
        pdf.setFontSize(11);
        pdf.setTextColor(100, 116, 139);
        const pageHeader = classText ? `${titleText} (${classText})` : titleText;
        pdf.text(pageHeader, marginX, 46, { align: 'left' });
        pdf.text(`${tr.page} ${pageIdx + 1} ${tr.of} ${pageCount}`, pdfWidth - marginX, 46, {
          align: 'right',
        });
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.5);
        pdf.line(marginX, 56, pdfWidth - marginX, 56);
      }

      const start = pageIdx * MEASURES_PER_PAGE;
      const pageMeasures = score.measures.slice(start, start + MEASURES_PER_PAGE);

      const { svg } = renderScorePageToSvg(offscreen, {
        measures: pageMeasures,
        pageIndex: pageIdx,
        totalMeasures: score.measures.length,
        boomwhackerMode,
        showNoteNames,
        includeMeasureNumbers: true,
        width: PAGE_SVG_WIDTH,
        height: PAGE_SVG_HEIGHT,
      });

      const imgData = await svgToHighResPng(svg, PAGE_SVG_WIDTH, PAGE_SVG_HEIGHT, 3);
      const topY = pageIdx === 0 ? 124 : 74;
      const maxImgHeight = pdfHeight - topY - 48;
      const aspect = PAGE_SVG_HEIGHT / PAGE_SVG_WIDTH;
      let renderW = usableWidth;
      let renderH = renderW * aspect;

      if (renderH > maxImgHeight) {
        renderH = maxImgHeight;
        renderW = renderH / aspect;
      }

      const renderX = (pdfWidth - renderW) / 2;
      pdf.addImage(imgData, 'PNG', renderX, topY, renderW, renderH, undefined, 'FAST');

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(148, 163, 184);
      const helpers = [
        `${tr.tempo}: ${score.bpm} BPM`,
        tr.trebleClefMeta,
        classText ? `${tr.classLabel}: ${classText}` : null,
        boomwhackerMode ? tr.boomwhackerColors : null,
        showNoteNames ? tr.noteNames : null,
      ]
        .filter(Boolean)
        .join('  ·  ');
      pdf.text(helpers, marginX, pdfHeight - 24, { align: 'left' });
      pdf.text(`${tr.page} ${pageIdx + 1} ${tr.of} ${pageCount}`, pdfWidth - marginX, pdfHeight - 24, {
        align: 'right',
      });
    }
  } finally {
    document.body.removeChild(offscreen);
  }

  const fileTitle = sanitizePart(score.title) || tr.defaultTitle;
  const fileComposer = sanitizePart(score.composer) || tr.defaultComposer;
  const fileClass = sanitizePart(score.studentClass);
  const filename = fileClass
    ? `${fileTitle} by ${fileComposer} - ${fileClass}.pdf`
    : `${fileTitle} by ${fileComposer}.pdf`;

  pdf.save(filename);
  return filename;
}
