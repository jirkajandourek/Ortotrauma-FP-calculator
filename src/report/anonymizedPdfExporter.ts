import {
  ReportSemanticColor,
  ReportSemanticKind,
  StructuredClinicalReport,
} from '../models/clinical';

export interface PdfJpegPageInput {
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

/**
 * Sestaví validní vícestránkový A4 binární PDF dokument (%PDF-1.4) z JPEG stránek.
 * Umožňuje plnou podporu české diakritiky bez externích písem a bez popup oken.
 */
export function buildPdfFromJpegPages(pages: PdfJpegPageInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Nelze vytvořit PDF bez stránek.');
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0 is always free
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Object 1: Catalog
  // Object 2: Pages
  // Each page uses 3 objects: Page (3 + i*3), Contents (4 + i*3), Image XObject (5 + i*3)
  const pageObjIds = pages.map((_, idx) => 3 + idx * 3);

  const startObj = (objNum: number) => {
    offsets[objNum] = byteLength;
    pushStr(`${objNum} 0 obj\n`);
  };
  const endObj = () => {
    pushStr('\nendobj\n');
  };

  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  endObj();

  // A4 portrait dimensions in points (72 pt/in): 595.28 x 841.89
  const pagePtW = 595.28;
  const pagePtH = 841.89;

  pages.forEach((page, idx) => {
    const pageId = 3 + idx * 3;
    const contentsId = 4 + idx * 3;
    const imgId = 5 + idx * 3;
    const imgName = `Im${idx + 1}`;
    const contentStream = `q\n${pagePtW.toFixed(2)} 0 0 ${pagePtH.toFixed(2)} 0 0 cm\n/${imgName} Do\nQ\n`;

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pagePtW.toFixed(2)} ${pagePtH.toFixed(
        2
      )}] /Resources << /XObject << /${imgName} ${imgId} 0 R >> >> /Contents ${contentsId} 0 R >>`
    );
    endObj();

    startObj(contentsId);
    pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`);
    endObj();

    startObj(imgId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushStr('\nendstream');
    endObj();
  });

  const xrefOffset = byteLength;
  const totalObjects = 2 + pages.length * 3 + 1;
  pushStr(`xref\n0 ${totalObjects}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjects; i++) {
    const off = offsets[i] ?? 0;
    pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const result = new Uint8Array(byteLength);
  let cursor = 0;
  for (const c of chunks) {
    result.set(c, cursor);
    cursor += c.length;
  }
  return result;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function getPdfSemanticColors(
  color: ReportSemanticColor,
  kind: ReportSemanticKind
): { border: string; fill: string; text: string; tagBg: string; tagText: string } {
  if (kind === 'procedure_contraindicated') {
    return {
      border: '#991b1b',
      fill: '#fef2f2',
      text: '#7f1d1d',
      tagBg: '#991b1b',
      tagText: '#ffffff',
    };
  }
  switch (color) {
    case 'green':
      return {
        border: '#bbf7d0',
        fill: '#f0fdf4',
        text: '#166534',
        tagBg: '#dcfce7',
        tagText: '#166534',
      };
    case 'orange':
      return {
        border: '#fde68a',
        fill: '#fffbeb',
        text: '#92400e',
        tagBg: '#fef3c7',
        tagText: '#92400e',
      };
    case 'red':
      return {
        border: '#fecdd3',
        fill: '#fff1f2',
        text: '#9f1239',
        tagBg: '#ffe4e6',
        tagText: '#9f1239',
      };
    case 'gray':
      return {
        border: '#cbd5e1',
        fill: '#f8fafc',
        text: '#475569',
        tagBg: '#e2e8f0',
        tagText: '#334155',
      };
  }
}

export async function renderReportToAnonymizedPdfBytes(
  report: StructuredClinicalReport
): Promise<Uint8Array> {
  // High-DPI A4 canvas (1240 x 1754 px ≈ 150 DPI A4)
  const W = 1240;
  const H = 1754;
  const marginX = 68;
  const marginTop = 64;
  const marginBottom = 74;
  const contentW = W - marginX * 2;

  const canvases: HTMLCanvasElement[] = [];
  let currentCanvas = document.createElement('canvas');
  currentCanvas.width = W;
  currentCanvas.height = H;
  let ctx = currentCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D kontext plátna není v prohlížeči dostupný.');
  }

  const initPage = (pageNum: number) => {
    ctx!.fillStyle = '#ffffff';
    ctx!.fillRect(0, 0, W, H);
    ctx!.fillStyle = '#64748b';
    ctx!.font = '500 16px "Public Sans", system-ui, sans-serif';
    ctx!.fillText(
      `Orthotrauma AI Lab · Patellofemoral Treatment Planner (PFTP) · Anonymizovaný klinický report`,
      marginX,
      H - 34
    );
    ctx!.textAlign = 'right';
    ctx!.fillText(`Strana ${pageNum}`, W - marginX, H - 34);
    ctx!.textAlign = 'left';
  };

  initPage(1);
  canvases.push(currentCanvas);
  let y = marginTop;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > H - marginBottom) {
      currentCanvas = document.createElement('canvas');
      currentCanvas.width = W;
      currentCanvas.height = H;
      ctx = currentCanvas.getContext('2d')!;
      initPage(canvases.length + 1);
      canvases.push(currentCanvas);
      y = marginTop;
    }
  };

  // Header block
  ctx.fillStyle = '#0369a1';
  ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(report.headerBannerCs, marginX, y);
  y += 28;

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(report.titleCs, marginX, y);
  y += 28;

  ctx.fillStyle = '#334155';
  ctx.font = '500 18px "Public Sans", system-ui, sans-serif';
  const ctxLines = wrapTextLines(ctx, report.patientContextLineCs, contentW);
  for (const line of ctxLines) {
    ctx.fillText(line, marginX, y);
    y += 23;
  }

  if (report.redactedFieldsNoticeCs) {
    ctx.fillStyle = '#0f766e';
    ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
    ctx.fillText(report.redactedFieldsNoticeCs, marginX, y);
    y += 22;
  }

  // Semantic Legend bar
  y += 6;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(W - marginX, y);
  ctx.stroke();
  y += 22;

  ctx.font = '600 15px "Public Sans", system-ui, sans-serif';
  ctx.fillStyle = '#166534';
  ctx.fillText('● Zelená: Norma / podporováno', marginX, y);
  ctx.fillStyle = '#92400e';
  ctx.fillText('● Oranžová: Hraniční / podmíněně', marginX + 265, y);
  ctx.fillStyle = '#9f1239';
  ctx.fillText('● Červená: Patologický parametr', marginX + 565, y);
  ctx.fillStyle = '#991b1b';
  ctx.fillText('✖ Kontraindikovaný výkon', marginX + 835, y);
  y += 22;
  ctx.fillStyle = '#475569';
  ctx.fillText('● Šedá: Nedostatek údajů', marginX, y);
  y += 26;

  // Render all 9 sections in exact order
  for (const section of report.sections) {
    ensureSpace(88);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(section.headingCs, marginX, y);
    y += 22;

    ctx.fillStyle = '#475569';
    ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
    ctx.fillText(section.conciseSummaryCs, marginX, y);
    y += 14;

    for (const item of section.items) {
      ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
      const summaryLines = wrapTextLines(ctx, item.summaryCs, contentW - 36);
      const citeText =
        item.evidenceDetails.citations.length > 0
          ? `Zdroje: ${item.evidenceDetails.citations
              .slice(0, 3)
              .map((c) => `${c.shortLabelCs} [${c.identifierLabel}]`)
              .join(' · ')}`
          : '';
      const citeLines = citeText ? wrapTextLines(ctx, citeText, contentW - 36) : [];
      const boxH = 54 + summaryLines.length * 20 + citeLines.length * 18 + 14;

      ensureSpace(boxH + 10);

      const colors = getPdfSemanticColors(item.semanticColor, item.semanticKind);
      ctx.fillStyle = colors.fill;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = item.semanticKind === 'procedure_contraindicated' ? 2 : 1.25;
      ctx.fillRect(marginX, y, contentW, boxH);
      ctx.strokeRect(marginX, y, contentW, boxH);

      // Title + Status label
      ctx.fillStyle = colors.text;
      ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
      const prefix = item.semanticKind === 'procedure_contraindicated' ? '✖ ' : '';
      ctx.fillText(`${prefix}${item.titleCs}`, marginX + 16, y + 24);

      ctx.font = '600 14px "Public Sans", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.semanticLabelCs, W - marginX - 16, y + 24);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 16px "IBM Plex Mono", monospace';
      ctx.fillText(item.valueOrStatusCs, marginX + 16, y + 46);

      let lineY = y + 68;
      ctx.fillStyle = '#334155';
      ctx.font = '400 16px "Public Sans", system-ui, sans-serif';
      for (const sl of summaryLines) {
        ctx.fillText(sl, marginX + 16, lineY);
        lineY += 20;
      }

      if (citeLines.length > 0) {
        ctx.fillStyle = '#0369a1';
        ctx.font = '400 14px "Public Sans", system-ui, sans-serif';
        for (const cl of citeLines) {
          ctx.fillText(cl, marginX + 16, lineY);
          lineY += 18;
        }
      }

      y += boxH + 10;
    }

    y += 12;
  }

  ensureSpace(70);
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(W - marginX, y);
  ctx.stroke();
  y += 22;

  ctx.fillStyle = '#475569';
  ctx.font = '400 15px "Public Sans", system-ui, sans-serif';
  const discLines = wrapTextLines(ctx, report.surgeonDisclaimerCs, contentW);
  for (const dl of discLines) {
    ctx.fillText(dl, marginX, y);
    y += 19;
  }

  const pageInputs: PdfJpegPageInput[] = [];
  for (const c of canvases) {
    const blob = await new Promise<Blob>((resolve, reject) => {
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Selhala konverze stránky do JPEG.'))),
        'image/jpeg',
        0.92
      );
    });
    const buffer = await blob.arrayBuffer();
    pageInputs.push({
      jpegBytes: new Uint8Array(buffer),
      widthPx: c.width,
      heightPx: c.height,
    });
  }

  return buildPdfFromJpegPages(pageInputs);
}
