import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { X, Plus, Copy as CopyIcon, Check, ChevronDown, Sigma, FileSpreadsheet, FileType, FileCode, FileImage } from 'lucide-react';
import type { DocTab, SheetDocData, SheetData, CellData, CellStyle, ChartDef } from '../../lib/types';
import { SheetGrid } from './SheetGrid';
import { ExcelRibbon } from './ExcelRibbon';
import { addr, computeSheet, computeCellDisplay } from '../../lib/formula';
import { exportSheetXlsx, exportSheetCsv, exportSheetHtml, exportSheetJson, exportSheetXml, exportSheetOds, exportSheetPDF, exportSheetImage } from '../../lib/exportSheet';

interface Props { tab: DocTab; onDataChange: (data: SheetDocData) => void; }

const FORMATS = [
  { id: 'xlsx', label: 'Excel (.xlsx)', icon: FileSpreadsheet, color: 'text-emerald-500' },
  { id: 'csv', label: 'CSV', icon: FileCode, color: 'text-slate-500' },
  { id: 'ods', label: 'OpenDocument (.ods)', icon: FileSpreadsheet, color: 'text-cyan-500' },
  { id: 'pdf', label: 'PDF Document', icon: FileType, color: 'text-rose-500' },
  { id: 'html', label: 'HTML', icon: FileCode, color: 'text-orange-500' },
  { id: 'json', label: 'JSON', icon: FileCode, color: 'text-amber-500' },
  { id: 'xml', label: 'XML', icon: FileCode, color: 'text-blue-500' },
  { id: 'png', label: 'PNG Image', icon: FileImage, color: 'text-green-500' },
  { id: 'jpeg', label: 'JPEG Image', icon: FileImage, color: 'text-green-600' },
  { id: 'svg', label: 'SVG Image', icon: FileImage, color: 'text-purple-500' },
];

export function ExcelModule({ tab, onDataChange }: Props) {
  const data = tab.data as SheetDocData;
  const sheet = data.sheets.find((s) => s.id === data.activeSheet) || data.sheets[0];
  const [selected, setSelected] = useState({ row: 1, col: 1 });
  const [selEnd, setSelEnd] = useState<{ row: number; col: number } | null>(null);
  const [formulaBar, setFormulaBar] = useState('');
  const [showExport, setShowExport] = useState(false);
  const [showSheetMenu, setShowSheetMenu] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);
  const [editingSheet, setEditingSheet] = useState<string | null>(null);
  const [editSheetName, setEditSheetName] = useState('');
  const computed = useMemo(() => computeSheet(sheet, data.sheets), [sheet, data.sheets]);

  useEffect(() => { setFormulaBar(sheet.cells[`${selected.row}_${selected.col}`]?.v || ''); }, [selected, sheet.cells]);

  const updateSheet = useCallback((patch: Partial<SheetData>) => { onDataChange({ ...data, sheets: data.sheets.map((s) => s.id === sheet.id ? { ...s, ...patch } : s) }); }, [data, sheet.id, onDataChange]);
  const setCell = (r: number, c: number, v: string) => { const k = `${r}_${c}`; const cells = { ...sheet.cells }; if (v === '') delete cells[k]; else cells[k] = { ...cells[k], v }; updateSheet({ cells }); };

  const applyStyle = (patch: Partial<CellStyle>) => { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const cells = { ...sheet.cells }; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const k = `${r}_${c}`; const cell = cells[k] || { v: '' }; cells[k] = { ...cell, style: { ...cell.style, ...patch } }; } updateSheet({ cells }); };
  const applyBorder = (type: string) => { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const cells = { ...sheet.cells }; const bd = '#333'; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const k = `${r}_${c}`; const cell = cells[k] || { v: '' }; const b = { ...cell.style?.border }; if (type === 'all') b.top = b.bottom = b.left = b.right = bd; else if (type === 'outer') { if (r === r1) b.top = bd; if (r === r2) b.bottom = bd; if (c === c1) b.left = bd; if (c === c2) b.right = bd; } else if (type === 'top') b.top = bd; else if (type === 'bottom') b.bottom = bd; else if (type === 'left') b.left = bd; else if (type === 'right') b.right = bd; else if (type === 'none') b.top = b.bottom = b.left = b.right = undefined; cells[k] = { ...cell, style: { ...cell.style, border: b } }; } updateSheet({ cells }); };
  const applyCond = (type: string) => { if (type === 'clear') return; const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const cells = { ...sheet.cells }; if (type === 'duplicate') { const seen: Record<string, boolean> = {}; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const k = `${r}_${c}`; const v = sheet.cells[k]?.v || ''; if (seen[v]) { const cell = cells[k] || { v: '' }; cells[k] = { ...cell, style: { ...cell.style, bg: '#fecaca' } }; } else seen[v] = true; } } else if (type === 'colorScale' || type === 'dataBar') { const vals: number[] = []; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const v = computed[`${r}_${c}`]; if (typeof v === 'number') vals.push(v); } const min = Math.min(...vals), max = Math.max(...vals), range = max - min || 1; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const v = computed[`${r}_${c}`]; if (typeof v === 'number') { const k = `${r}_${c}`; const cell = cells[k] || { v: '' }; const ratio = (v - min) / range; cells[k] = { ...cell, style: { ...cell.style, bg: type === 'colorScale' ? `hsl(${120 - ratio * 120}, 70%, 75%)` : `rgba(59,130,246,${ratio * 0.6})` } }; } } } updateSheet({ cells }); };

  const handleCmd = (cmd: string, val?: any) => {
    switch (cmd) {
      case 'bold': applyStyle({ bold: !sheet.cells[`${selected.row}_${selected.col}`]?.style?.bold }); break;
      case 'italic': applyStyle({ italic: !sheet.cells[`${selected.row}_${selected.col}`]?.style?.italic }); break;
      case 'underline': applyStyle({ underline: !sheet.cells[`${selected.row}_${selected.col}`]?.style?.underline }); break;
      case 'strike': applyStyle({ strike: !sheet.cells[`${selected.row}_${selected.col}`]?.style?.strike }); break;
      case 'fontFamily': applyStyle({ fontFamily: val }); break;
      case 'fontSize': applyStyle({ fontSize: val }); break;
      case 'color': applyStyle({ color: val }); break;
      case 'bg': applyStyle({ bg: val }); break;
      case 'align': applyStyle({ align: val }); break;
      case 'wrap': applyStyle({ wrap: !sheet.cells[`${selected.row}_${selected.col}`]?.style?.wrap }); break;
      case 'numberFormat': applyStyle({ numberFormat: val }); break;
      case 'border': applyBorder(val); break;
      case 'condFormat': applyCond(val); break;
      case 'merge': { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const cells = { ...sheet.cells }; const tl = cells[`${r1}_${c1}`] || { v: '' }; cells[`${r1}_${c1}`] = { ...tl, style: { ...tl.style, align: 'center', valign: 'middle' } }; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { if (r !== r1 || c !== c1) delete cells[`${r}_${c}`]; } updateSheet({ cells }); break; }
      case 'insertFormula': setCell(selected.row, selected.col, `=${val}(`); setFormulaBar(`=${val}(`); break;
      case 'sortAsc': case 'sortDesc': { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const rows: CellData[][] = []; for (let r = r1; r <= r2; r++) { const row: CellData[] = []; for (let c = c1; c <= c2; c++) row.push(sheet.cells[`${r}_${c}`] || { v: '' }); rows.push(row); } rows.sort((a, b) => { const av = a[0]?.v || '', bv = b[0]?.v || ''; const an = Number(av), bn = Number(bv); if (!isNaN(an) && !isNaN(bn)) return cmd === 'sortAsc' ? an - bn : bn - an; return cmd === 'sortAsc' ? av.localeCompare(bv) : bv.localeCompare(av); }); const cells = { ...sheet.cells }; rows.forEach((row, i) => row.forEach((cell, j) => { if (cell.v) cells[`${r1 + i}_${c1 + j}`] = cell; else delete cells[`${r1 + i}_${c1 + j}`]; })); updateSheet({ cells }); break; }
      case 'removeDups': { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); const seen = new Set<string>(); const cells = { ...sheet.cells }; for (let r = r1; r <= r2; r++) { const rk = Array.from({ length: c2 - c1 + 1 }, (_, i) => sheet.cells[`${r}_${c1 + i}`]?.v || '').join('|'); if (seen.has(rk)) for (let c = c1; c <= c2; c++) delete cells[`${r}_${c}`]; else seen.add(rk); } updateSheet({ cells }); break; }
      case 'zoomIn': setZoom((z) => Math.min(2, z + 0.1)); break;
      case 'zoomOut': setZoom((z) => Math.max(0.5, z - 0.1)); break;
      case 'zoomReset': setZoom(1); break;
      case 'freezeRow': updateSheet({ frozenRows: selected.row }); break;
      case 'freezeCol': updateSheet({ frozenCols: selected.col }); break;
      case 'unfreeze': updateSheet({ frozenRows: 0, frozenCols: 0 }); break;
      case 'cut': navigator.clipboard.writeText(sheet.cells[`${selected.row}_${selected.col}`]?.v || ''); setCell(selected.row, selected.col, ''); break;
      case 'copy': navigator.clipboard.writeText(sheet.cells[`${selected.row}_${selected.col}`]?.v || ''); break;
      case 'paste': navigator.clipboard.readText().then((t) => setCell(selected.row, selected.col, t)); break;
    }
  };

  const handleChart = (type: string) => { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row) + 1, c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col) + 1; window.dispatchEvent(new CustomEvent('excel-chart', { detail: { type, range: `${addr(r1, c1)}:${addr(r2, c2)}` } })); };

  const selStats = useMemo(() => { const r1 = Math.min(selected.row, selEnd?.row || selected.row), r2 = Math.max(selected.row, selEnd?.row || selected.row), c1 = Math.min(selected.col, selEnd?.col || selected.col), c2 = Math.max(selected.col, selEnd?.col || selected.col); let count = 0, sum = 0; for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const v = computed[`${r}_${c}`]; if (v !== '' && v != null) { count++; if (typeof v === 'number') sum += v; } } return { count, sum, avg: count ? sum / count : 0, cells: (r2 - r1 + 1) * (c2 - c1 + 1) }; }, [selected, selEnd, computed]);

  useEffect(() => { const onExport = () => setShowExport(true); const onPrint = () => { if (gridRef.current) { const w = window.open('', '_blank'); if (w) { w.document.write(`<html><head><title>${tab.name}</title></head><body style="font-family:sans-serif">${gridRef.current.innerHTML}</body></html>`); w.document.close(); w.print(); } } }; window.addEventListener('export-trigger', onExport); window.addEventListener('print-trigger', onPrint); return () => { window.removeEventListener('export-trigger', onExport); window.removeEventListener('print-trigger', onPrint); }; }, [tab.name]);

  const handleExport = (id: string) => { const n = tab.name.replace(/[^a-zA-Z0-9-_]/g, '_'); const m: Record<string, () => void> = { xlsx: () => exportSheetXlsx(data, n), csv: () => exportSheetCsv(sheet, n), ods: () => exportSheetOds(data, n), pdf: () => gridRef.current && exportSheetPDF(gridRef.current, n), html: () => exportSheetHtml(data, n), json: () => exportSheetJson(data, n), xml: () => exportSheetXml(data, n), png: () => gridRef.current && exportSheetImage(gridRef.current, n, 'png'), jpeg: () => gridRef.current && exportSheetImage(gridRef.current, n, 'jpeg'), svg: () => gridRef.current && exportSheetImage(gridRef.current, n, 'svg') }; m[id]?.(); setShowExport(false); };

  const selVal = computed[`${selected.row}_${selected.col}`];
  const selDisp = sheet.cells[`${selected.row}_${selected.col}`]?.f || computeCellDisplay(selVal, sheet.cells[`${selected.row}_${selected.col}`]?.style);

  return (
    <div className="flex h-full flex-col">
      <ExcelRibbon onCommand={handleCmd} onChart={handleChart} />
      <div className="flex h-9 flex-shrink-0 items-center gap-2 border-b px-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <div className="flex w-16 items-center justify-center rounded-md px-2 py-1 text-sm font-semibold themed-text" style={{ background: 'var(--bg-muted)' }}>{addr(selected.row, selected.col)}</div>
        <span className="themed-text-muted text-sm">fx</span>
        <input value={formulaBar} onChange={(e) => setFormulaBar(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setCell(selected.row, selected.col, formulaBar); } }} onBlur={() => setCell(selected.row, selected.col, formulaBar)} className="flex-1 rounded-md border px-2 py-1 text-sm outline-none themed-text themed-border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }} placeholder="Enter value or =formula" />
        <button onClick={() => setCell(selected.row, selected.col, formulaBar)} className="rounded-md p-1.5 text-white" style={{ background: 'var(--accent)' }}><Check className="h-4 w-4" /></button>
      </div>
      <div className="relative flex-1 overflow-auto" style={{ zoom }}>
        <SheetGrid sheet={sheet} allSheets={data.sheets} selectedCell={selected} selectionEnd={selEnd} onSelect={(c, end) => { setSelected(c); setSelEnd(end || null); }} onEdit={setCell} onResizeCol={(col, w) => updateSheet({ colWidths: { ...sheet.colWidths, [col]: w } })} onResizeRow={(row, h) => updateSheet({ rowHeights: { ...sheet.rowHeights, [row]: h } })} registerRef={(el) => { if (el) (gridRef as any).current = el; }} />
      </div>
      <div className="flex h-8 flex-shrink-0 items-center gap-1 border-t px-2" style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}>
        <button onClick={() => { const id = crypto.randomUUID(); onDataChange({ ...data, sheets: [...data.sheets, { id, name: `Sheet${data.sheets.length + 1}`, rows: 100, cols: 26, cells: {}, colWidths: {}, rowHeights: {}, frozenRows: 0, frozenCols: 0 }], activeSheet: id }); }} className="flex h-6 w-6 items-center justify-center rounded themed-text-muted themed-hover"><Plus className="h-4 w-4" /></button>
        <div className="h-4 w-px" style={{ background: 'var(--border)' }} />
        {data.sheets.map((s) => (
          <div key={s.id} className="relative flex items-center">
            {editingSheet === s.id ? <input autoFocus value={editSheetName} onChange={(e) => setEditSheetName(e.target.value)} onBlur={() => { if (editSheetName.trim()) onDataChange({ ...data, sheets: data.sheets.map((x) => x.id === s.id ? { ...x, name: editSheetName.trim() } : x) }); setEditingSheet(null); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingSheet(null); }} className="h-6 w-24 rounded border px-1 text-xs outline-none themed-text" style={{ borderColor: 'var(--accent)', background: 'var(--bg-surface)' }} /> : <button onClick={() => onDataChange({ ...data, activeSheet: s.id })} onDoubleClick={() => { setEditingSheet(s.id); setEditSheetName(s.name); }} onContextMenu={(e) => { e.preventDefault(); setShowSheetMenu(showSheetMenu === s.id ? null : s.id); }} className={`flex h-6 items-center gap-1 rounded-md px-3 text-xs font-medium transition-all ${s.id === sheet.id ? 'themed-text shadow-sm-themed' : 'themed-text-muted themed-hover'}`} style={{ background: s.id === sheet.id ? 'var(--tab-active)' : 'transparent', borderBottom: s.tabColor ? `2px solid ${s.tabColor}` : undefined }}>{s.name}<ChevronDown className="h-3 w-3 opacity-50" /></button>}
            {showSheetMenu === s.id && <div className="absolute bottom-7 left-0 z-50 w-44 animate-slide rounded-xl border p-1 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}><button onClick={() => { setEditingSheet(s.id); setEditSheetName(s.name); setShowSheetMenu(null); }} className="block w-full rounded-lg px-3 py-1.5 text-left text-sm themed-text themed-hover">Rename</button><button onClick={() => { const copy = { ...JSON.parse(JSON.stringify(s)), id: crypto.randomUUID(), name: `${s.name} copy` }; const idx = data.sheets.findIndex((x) => x.id === s.id); const ns = [...data.sheets]; ns.splice(idx + 1, 0, copy); onDataChange({ ...data, sheets: ns, activeSheet: copy.id }); setShowSheetMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm themed-text themed-hover"><CopyIcon className="h-3.5 w-3.5" />Duplicate</button><button onClick={() => { if (data.sheets.length > 1) { const ns = data.sheets.filter((x) => x.id !== s.id); onDataChange({ ...data, sheets: ns, activeSheet: s.id === data.activeSheet ? ns[0].id : data.activeSheet }); } setShowSheetMenu(null); }} className="block w-full rounded-lg px-3 py-1.5 text-left text-sm text-rose-500 themed-hover">Delete</button><div className="my-1 h-px" style={{ background: 'var(--border)' }} /><div className="px-3 py-1 text-[10px] font-bold uppercase themed-text-muted">Tab Color</div><div className="flex gap-1 px-2 pb-2">{['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'].map((c) => <button key={c} onClick={() => { onDataChange({ ...data, sheets: data.sheets.map((x) => x.id === s.id ? { ...x, tabColor: c } : x) }); setShowSheetMenu(null); }} className="h-4 w-4 rounded" style={{ backgroundColor: c }} />)}</div></div>}
          </div>
        ))}
      </div>
      <div className="flex h-7 flex-shrink-0 items-center gap-4 border-t px-3 text-[11px] themed-text-muted" style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}>
        <span className="flex items-center gap-1"><Sigma className="h-3 w-3" />Sum: {selStats.sum.toFixed(2)}</span><span>Avg: {selStats.avg.toFixed(2)}</span><span>Count: {selStats.count}</span><span className="ml-auto">{addr(selected.row, selected.col)} = {selDisp}</span><span>Zoom: {Math.round(zoom * 100)}%</span>
      </div>
      {showExport && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setShowExport(false)}><div className="w-full max-w-lg animate-scale rounded-2xl border p-6 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }} onClick={(e) => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold themed-text">Export Spreadsheet</h2><button onClick={() => setShowExport(false)} className="rounded-lg p-1 themed-hover"><X className="h-5 w-5" /></button></div><div className="grid grid-cols-2 gap-2">{FORMATS.map((f) => <button key={f.id} onClick={() => handleExport(f.id)} className="flex items-center gap-3 rounded-xl border p-3 text-left transition-all themed-border themed-hover"><f.icon className={`h-6 w-6 ${f.color}`} /><span className="text-sm font-medium themed-text">{f.label}</span></button>)}</div></div></div>}
    </div>
  );
}
