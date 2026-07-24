import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import JSZip from 'jszip';
import type { PageSize } from './types';
import { PAGE_DIMENSIONS } from './types';

// Pixel-perfect PDF: captures the exact editor DOM as image and places it on PDF pages
export async function exportPixelPerfectPDF(el: HTMLElement, name: string, pageSize: PageSize, orientation: 'portrait' | 'landscape') {
  const [pw, ph] = PAGE_DIMENSIONS[pageSize];
  const canvas = await html2canvas(el, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    windowWidth: el.scrollWidth,
    windowHeight: el.scrollHeight,
  });

  const imgW = orientation === 'landscape' ? ph : pw;
  const imgH = (canvas.height * imgW) / canvas.width;

  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [orientation === 'landscape' ? ph : pw, orientation === 'landscape' ? pw : ph],
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  // If content fits on one page, just add it
  if (imgH <= pageH) {
    pdf.addImage(canvas.toDataURL('image/png', 1.0), 'PNG', 0, 0, imgW, imgH, undefined, 'FAST');
  } else {
    // Multi-page: slice the canvas into page-height chunks
    const pxPerPx = canvas.width / imgW;
    const pageContentH = pageH * pxPerPx;
    let srcY = 0;
    let pageNum = 0;
    while (srcY < canvas.height) {
      const sliceH = Math.min(pageContentH, canvas.height - srcY);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceH;
      const sctx = sliceCanvas.getContext('2d')!;
      sctx.drawImage(canvas, 0, srcY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);

      if (pageNum > 0) pdf.addPage();
      const sliceImgH = (sliceH * imgW) / canvas.width;
      pdf.addImage(sliceCanvas.toDataURL('image/png', 1.0), 'PNG', 0, 0, imgW, sliceImgH, undefined, 'FAST');
      srcY += pageContentH;
      pageNum++;
    }
  }

  pdf.save(`${name}.pdf`);
}

export async function exportPNG(el: HTMLElement, name: string) {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
  canvas.toBlob((b) => b && saveAs(b, `${name}.png`));
}

export async function exportJPEG(el: HTMLElement, name: string) {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
  canvas.toBlob((b) => b && saveAs(b, `${name}.jpeg`), 'image/jpeg');
}

export async function exportSVG(el: HTMLElement, name: string) {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
  const dataUrl = canvas.toDataURL('image/png');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}"><image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}"/></svg>`;
  saveAs(new Blob([svg], { type: 'image/svg+xml' }), `${name}.svg`);
}

export function exportDocx(html: string, name: string) {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  const paras: Paragraph[] = [];
  for (const node of tempDiv.childNodes) {
    if (node.nodeType === 3) { const t = node.textContent?.trim(); if (t) paras.push(new Paragraph({ children: [new TextRun(t)] })); continue; }
    if (node.nodeType !== 1) continue;
    const el = node as HTMLElement;
    const text = el.textContent || '';
    if (!text.trim()) continue;
    let heading: any = undefined;
    if (el.tagName === 'H1') heading = HeadingLevel.HEADING_1;
    else if (el.tagName === 'H2') heading = HeadingLevel.HEADING_2;
    else if (el.tagName === 'H3') heading = HeadingLevel.HEADING_3;
    if (heading) paras.push(new Paragraph({ heading, children: [new TextRun(text)] }));
    else paras.push(new Paragraph({ children: [new TextRun({ text, bold: !!el.querySelector('strong'), italics: !!el.querySelector('em') })] }));
  }
  if (!paras.length) paras.push(new Paragraph({ children: [new TextRun('')] }));
  Packer.toBlob(new Document({ sections: [{ properties: {}, children: paras }] })).then((b) => saveAs(b, `${name}.docx`));
}

export function exportRtf(html: string, name: string) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const rtf = `{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Calibri;}}\\f0\\fs24 ${text.replace(/[{}\\]/g, '')}}`;
  saveAs(new Blob([rtf], { type: 'application/rtf' }), `${name}.rtf`);
}

export function exportOdt(html: string, name: string) {
  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text');
  zip.file('content.xml', `<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text><text:p>${html.replace(/<[^>]+>/g, ' ')}</text:p></office:text></office:body></office:document-content>`);
  zip.generateAsync({ type: 'blob' }).then((b) => saveAs(b, `${name}.odt`));
}

export function exportHtml(html: string, name: string) {
  saveAs(new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>${name}</title></head><body>${html}</body></html>`], { type: 'text/html' }), `${name}.html`);
}

export function exportMarkdown(html: string, name: string) {
  let md = html.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n').replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n').replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n').replace(/<strong>(.*?)<\/strong>/gi, '**$1**').replace(/<em>(.*?)<\/em>/gi, '*$1*').replace(/<li>(.*?)<\/li>/gi, '- $1\n').replace(/<ul[^>]*>/gi, '').replace(/<\/ul>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<p[^>]*>(.*?)<\/p>/gis, '$1\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
  saveAs(new Blob([md], { type: 'text/markdown' }), `${name}.md`);
}

export function exportTxt(html: string, name: string) {
  saveAs(new Blob([html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim()], { type: 'text/plain' }), `${name}.txt`);
}

export function exportJson(html: string, name: string) {
  saveAs(new Blob([JSON.stringify({ name, html, created: Date.now() }, null, 2)], { type: 'application/json' }), `${name}.json`);
}

export async function parseImportedFile(file: File): Promise<{ type: 'word'; content: string }> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'txt' || ext === 'md' || ext === 'html' || ext === 'htm') {
    const text = await file.text();
    return { type: 'word', content: ext === 'txt' || ext === 'md' ? `<p>${text.replace(/\n/g, '<br>')}</p>` : text };
  }
  if (ext === 'json') {
    try { const j = JSON.parse(await file.text()); return { type: 'word', content: j.html || '<p></p>' }; } catch {}
  }
  return { type: 'word', content: `<p>${file.name}</p>` };
}
