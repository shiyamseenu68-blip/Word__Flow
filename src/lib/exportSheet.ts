import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import type { SheetDocData, SheetData } from './types';
import { addr } from './formula';

export function exportSheetXlsx(data: SheetDocData, name: string) {
  const wb = XLSX.utils.book_new();
  for (const sheet of data.sheets) {
    const aoa: any[][] = [];
    for (let r = 1; r <= sheet.rows; r++) {
      const row: any[] = [];
      for (let c = 1; c <= sheet.cols; c++) row.push(sheet.cells[`${r}_${c}`]?.v || '');
      aoa.push(row);
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, `${name}.xlsx`);
}

export function exportSheetCsv(sheet: SheetData, name: string) {
  const lines: string[] = [];
  for (let r = 1; r <= sheet.rows; r++) {
    const row: string[] = [];
    let hasData = false;
    for (let c = 1; c <= sheet.cols; c++) { const v = sheet.cells[`${r}_${c}`]?.v || ''; if (v) hasData = true; row.push(`"${v.replace(/"/g, '""')}"`); }
    if (hasData) lines.push(row.join(','));
  }
  saveAs(new Blob([lines.join('\n')], { type: 'text/csv' }), `${name}.csv`);
}

export function exportSheetOds(data: SheetDocData, name: string) {
  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.spreadsheet');
  let content = '<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:spreadsheet>';
  for (const sheet of data.sheets) {
    content += `<table:table table:name="${sheet.name}">`;
    for (let r = 1; r <= Math.min(sheet.rows, 100); r++) {
      content += '<table:table-row>';
      for (let c = 1; c <= Math.min(sheet.cols, 30); c++) content += `<table:table-cell><text:p>${sheet.cells[`${r}_${c}`]?.v || ''}</text:p></table:table-cell>`;
      content += '</table:table-row>';
    }
    content += '</table:table>';
  }
  content += '</office:spreadsheet></office:body></office:document-content>';
  zip.file('content.xml', content);
  zip.generateAsync({ type: 'blob' }).then((b) => saveAs(b, `${name}.ods`));
}

export async function exportSheetPDF(el: HTMLElement, name: string) {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false });
  const imgW = 210, imgH = (canvas.height * imgW) / canvas.width;
  const pdf = new jsPDF('p', 'mm', 'a4');
  let heightLeft = imgH, position = 0;
  const imgData = canvas.toDataURL('image/png', 1.0);
  pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
  heightLeft -= 297;
  while (heightLeft > 0) { position -= 297; pdf.addPage(); pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH); heightLeft -= 297; }
  pdf.save(`${name}.pdf`);
}

export function exportSheetHtml(data: SheetDocData, name: string) {
  let html = '<table border="1" style="border-collapse:collapse;font-family:Calibri">';
  for (const sheet of data.sheets) {
    html += `<caption>${sheet.name}</caption>`;
    for (let r = 1; r <= Math.min(sheet.rows, 100); r++) {
      let hasData = false;
      let row = '<tr>';
      for (let c = 1; c <= Math.min(sheet.cols, 30); c++) { const v = sheet.cells[`${r}_${c}`]?.v || ''; if (v) hasData = true; row += `<td style="padding:4px;border:1px solid #ccc">${v}</td>`; }
      if (hasData) html += row + '</tr>';
    }
  }
  html += '</table>';
  saveAs(new Blob([`<!doctype html><html><body>${html}</body></html>`], { type: 'text/html' }), `${name}.html`);
}

export function exportSheetJson(data: SheetDocData, name: string) {
  saveAs(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${name}.json`);
}

export function exportSheetXml(data: SheetDocData, name: string) {
  let xml = '<?xml version="1.0"?><workbook>';
  for (const sheet of data.sheets) {
    xml += `<sheet name="${sheet.name}">`;
    for (const key in sheet.cells) {
      const [r, c] = key.split('_').map(Number);
      xml += `<cell ref="${addr(r, c)}" value="${sheet.cells[key].v.replace(/"/g, '&quot;')}"/>`;
    }
    xml += '</sheet>';
  }
  xml += '</workbook>';
  saveAs(new Blob([xml], { type: 'application/xml' }), `${name}.xml`);
}

export async function exportSheetImage(el: HTMLElement, name: string, type: 'png' | 'jpeg' | 'svg') {
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false });
  if (type === 'svg') { const dataUrl = canvas.toDataURL('image/png'); const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}"><image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}"/></svg>`; saveAs(new Blob([svg], { type: 'image/svg+xml' }), `${name}.svg`); return; }
  canvas.toBlob((b) => b && saveAs(b, `${name}.${type}`), type === 'jpeg' ? 'image/jpeg' : 'image/png');
}

export async function parseSheetFile(file: File): Promise<SheetDocData> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'csv') {
    const text = await file.text();
    const rows = text.split('\n').map((r) => r.split(',').map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"')));
    const sheetId = crypto.randomUUID();
    const cells: Record<string, any> = {};
    rows.forEach((row, r) => row.forEach((v, c) => { if (v) cells[`${r + 1}_${c + 1}`] = { v }; }));
    return { sheets: [{ id: sheetId, name: file.name.replace(/\.[^.]+$/, ''), rows: Math.max(rows.length, 50), cols: Math.max(rows[0]?.length || 26, 26), cells, colWidths: {}, rowHeights: {}, frozenRows: 0, frozenCols: 0 }], activeSheet: sheetId };
  }
  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const sheets: SheetData[] = wb.SheetNames.map((n) => {
      const ws = wb.Sheets[n];
      const aoa: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
      const cells: Record<string, any> = {};
      aoa.forEach((row, r) => row.forEach((v, c) => { if (v !== '' && v !== null) cells[`${r + 1}_${c + 1}`] = { v: String(v) }; }));
      const id = crypto.randomUUID();
      return { id, name: n, rows: Math.max(aoa.length, 50), cols: 26, cells, colWidths: {}, rowHeights: {}, frozenRows: 0, frozenCols: 0 };
    });
    return { sheets, activeSheet: sheets[0].id };
  }
  const id = crypto.randomUUID();
  return { sheets: [{ id, name: 'Sheet1', rows: 100, cols: 26, cells: {}, colWidths: {}, rowHeights: {}, frozenRows: 0, frozenCols: 0 }], activeSheet: id };
}
