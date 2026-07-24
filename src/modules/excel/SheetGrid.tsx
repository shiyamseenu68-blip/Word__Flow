import { colToLetter, computeSheet, computeCellDisplay } from '../../lib/formula';
import type { SheetData } from '../../lib/types';
import { useState, useRef, useMemo, useEffect } from 'react';

interface Props {
  sheet: SheetData; allSheets: SheetData[];
  selectedCell: { row: number; col: number }; selectionEnd: { row: number; col: number } | null;
  onSelect: (c: { row: number; col: number }, end?: { row: number; col: number }) => void;
  onEdit: (r: number, c: number, v: string) => void;
  onResizeCol: (col: number, w: number) => void; onResizeRow: (row: number, h: number) => void;
  registerRef: (el: HTMLDivElement | null) => void;
}

const CW = 100, RH = 28;

export function SheetGrid({ sheet, allSheets, selectedCell, selectionEnd, onSelect, onEdit, onResizeCol, onResizeRow, registerRef }: Props) {
  const [editing, setEditing] = useState<{ row: number; col: number; value: string } | null>(null);
  const [dragEnd, setDragEnd] = useState(false);
  const [resizing, setResizing] = useState<null | { type: 'col' | 'row'; idx: number; start: number; startSize: number }>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const computed = useMemo(() => computeSheet(sheet, allSheets), [sheet, allSheets]);

  useEffect(() => { registerRef(gridRef.current); }, [registerRef]);

  const cw = (c: number) => sheet.colWidths[c] || CW;
  const rh = (r: number) => sheet.rowHeights[r] || RH;
  const colOff = (c: number) => { let o = 0; for (let i = 1; i < c; i++) o += cw(i); return o; };
  const rowOff = (r: number) => { let o = 0; for (let i = 1; i < r; i++) o += rh(i); return o; };
  const totalW = useMemo(() => { let w = 40; for (let c = 1; c <= sheet.cols; c++) w += cw(c); return w; }, [sheet.cols, sheet.colWidths]);
  const totalH = useMemo(() => { let h = 28; for (let r = 1; r <= sheet.rows; r++) h += rh(r); return h; }, [sheet.rows, sheet.rowHeights]);

  const [scroll, setScroll] = useState({ top: 0, left: 0 });
  const startRow = Math.max(1, Math.floor(scroll.top / RH) - 2);
  const endRow = Math.min(sheet.rows, startRow + 60);
  const startCol = Math.max(1, Math.floor(scroll.left / CW) - 2);
  const endCol = Math.min(sheet.cols, startCol + 40);

  const startEdit = (r: number, c: number, init?: string) => { const cell = sheet.cells[`${r}_${c}`]; setEditing({ row: r, col: c, value: init ?? cell?.v ?? '' }); setTimeout(() => inputRef.current?.focus(), 0); };
  const commit = () => { if (editing) { onEdit(editing.row, editing.col, editing.value); setEditing(null); } };
  const move = (dr: number, dc: number) => { if (!selectedCell) return; const nr = Math.max(1, Math.min(sheet.rows, selectedCell.row + dr)); const nc = Math.max(1, Math.min(sheet.cols, selectedCell.col + dc)); onSelect({ row: nr, col: nc }); };

  const onKey = (e: React.KeyboardEvent) => {
    if (editing) { if (e.key === 'Enter') { e.preventDefault(); commit(); move(1, 0); } else if (e.key === 'Escape') setEditing(null); else if (e.key === 'Tab') { e.preventDefault(); commit(); move(0, e.shiftKey ? -1 : 1); } return; }
    if (!selectedCell) return;
    const { row, col } = selectedCell;
    if (e.key === 'Enter') { e.preventDefault(); move(1, 0); }
    else if (e.key === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(0, 1); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onEdit(row, col, ''); }
    else if (e.key === 'F2') { e.preventDefault(); startEdit(row, col); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { startEdit(row, col, e.key); }
  };

  const isInSel = (r: number, c: number) => { if (!selectionEnd) return r === selectedCell.row && c === selectedCell.col; return r >= Math.min(selectedCell.row, selectionEnd.row) && r <= Math.max(selectedCell.row, selectionEnd.row) && c >= Math.min(selectedCell.col, selectionEnd.col) && c <= Math.max(selectedCell.col, selectionEnd.col); };

  useEffect(() => {
    const up = () => setDragEnd(false);
    const mv = (e: MouseEvent) => { if (!resizing) return; if (resizing.type === 'col') onResizeCol(resizing.idx, Math.max(30, resizing.startSize + (e.clientX - resizing.start))); else onResizeRow(resizing.idx, Math.max(20, resizing.startSize + (e.clientY - resizing.start))); };
    window.addEventListener('mouseup', up); window.addEventListener('mousemove', mv);
    return () => { window.removeEventListener('mouseup', up); window.removeEventListener('mousemove', mv); };
  }, [resizing, onResizeCol, onResizeRow]);

  return (
    <div ref={gridRef} tabIndex={0} onKeyDown={onKey} onScroll={(e) => setScroll({ top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft })} className="relative h-full w-full overflow-auto outline-none" style={{ background: '#fff' }}>
      <div style={{ width: totalW + 40, height: totalH + 28, position: 'relative' }}>
        <div className="sticky left-0 top-0 z-20 h-7 w-10 border-b border-r" style={{ background: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }} />
        {Array.from({ length: endCol - startCol + 1 }, (_, i) => startCol + i).map((c) => (
          <div key={`c${c}`} className="sticky top-0 z-10 flex items-center justify-center border-b border-r text-xs font-semibold themed-text-sec" style={{ position: 'absolute', left: 40 + colOff(c), width: cw(c), height: 28, background: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}>{colToLetter(c)}<div className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-blue-400" onMouseDown={(e) => { e.stopPropagation(); setResizing({ type: 'col', idx: c, start: e.clientX, startSize: cw(c) }); }} /></div>
        ))}
        {Array.from({ length: endRow - startRow + 1 }, (_, i) => startRow + i).map((r) => (
          <div key={`r${r}`} className="sticky left-0 z-10 flex items-center justify-center border-b border-r text-xs font-semibold themed-text-sec" style={{ position: 'absolute', top: 28 + rowOff(r), width: 40, height: rh(r), background: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}>{r}<div className="absolute bottom-0 left-0 h-1.5 w-full cursor-row-resize hover:bg-blue-400" onMouseDown={(e) => { e.stopPropagation(); setResizing({ type: 'row', idx: r, start: e.clientY, startSize: rh(r) }); }} /></div>
        ))}
        {Array.from({ length: endRow - startRow + 1 }, (_, i) => startRow + i).map((r) => Array.from({ length: endCol - startCol + 1 }, (_, j) => startCol + j).map((c) => {
          const cell = sheet.cells[`${r}_${c}`];
          const val = computed[`${r}_${c}`];
          const disp = cell?.f || computeCellDisplay(val, cell?.style);
          const st = cell?.style;
          const isSel = r === selectedCell.row && c === selectedCell.col;
          const inSel = isInSel(r, c);
          return (
            <div key={`${r}_${c}`} onPointerDown={(e) => { if (e.button !== 0) return; onSelect({ row: r, col: c }, { row: r, col: c }); setDragEnd(true); }} onPointerEnter={() => { if (dragEnd) onSelect(selectedCell, { row: r, col: c }); }} onDoubleClick={() => startEdit(r, c)} className="absolute border-r border-b select-none overflow-hidden" style={{ left: 40 + colOff(c), top: 28 + rowOff(r), width: cw(c), height: rh(r), backgroundColor: st?.bg || (inSel ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : '#fff'), color: st?.color, fontFamily: st?.fontFamily, fontSize: `${st?.fontSize || 13}px`, fontWeight: st?.bold ? 'bold' : 'normal', fontStyle: st?.italic ? 'italic' : 'normal', textDecoration: st?.underline ? 'underline' : undefined, textAlign: st?.align || (typeof val === 'number' ? 'right' : 'left'), display: 'flex', alignItems: 'center', justifyContent: st?.align === 'center' ? 'center' : st?.align === 'right' ? 'flex-end' : 'flex-start', padding: '0 4px', whiteSpace: st?.wrap ? 'pre-wrap' : 'nowrap', borderBottomColor: st?.border?.bottom || 'var(--border)', borderRightColor: st?.border?.right || 'var(--border)', borderTop: st?.border?.top ? '2px solid ' + st.border.top : undefined, borderLeft: st?.border?.left ? '2px solid ' + st.border.left : undefined, ...(isSel ? { boxShadow: '0 0 0 2px var(--accent)', zIndex: 10 } : {}) }}>
              {editing?.row === r && editing.col === c ? <input ref={inputRef} value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })} onBlur={commit} onKeyDown={onKey} className="absolute inset-0 z-20 border-2 bg-white px-1 text-sm outline-none" style={{ borderColor: 'var(--accent)', minWidth: cw(c) }} /> : <span className="truncate w-full">{disp}</span>}
            </div>
          );
        }))}
      </div>
    </div>
  );
}
