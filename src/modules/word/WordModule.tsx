import { useState, useCallback, useEffect, useRef } from 'react';
import { X, FileText, FileType, FileCode, FileImage, Search, Replace, ChevronUp, ChevronDown, Check } from 'lucide-react';
import type { DocTab, WordDocData, DrawingStroke } from '../../lib/types';
import { WordEditor } from './WordEditor';
import { WordRibbon } from './WordRibbon';
import type { DrawState } from './WordRibbon';
import { DrawingCanvas } from '../../components/DrawingCanvas';
import { exportPixelPerfectPDF, exportPNG, exportJPEG, exportSVG, exportDocx, exportRtf, exportOdt, exportHtml, exportMarkdown, exportTxt, exportJson } from '../../lib/exportWord';

interface Props { tab: DocTab; onDataChange: (data: WordDocData) => void; }

const FORMATS = [
  { id: 'pdf', label: 'PDF (Pixel-Perfect)', icon: FileType, color: 'text-rose-500' },
  { id: 'docx', label: 'Word (.docx)', icon: FileText, color: 'text-blue-500' },
  { id: 'rtf', label: 'Rich Text (.rtf)', icon: FileText, color: 'text-indigo-500' },
  { id: 'odt', label: 'OpenDocument (.odt)', icon: FileText, color: 'text-cyan-500' },
  { id: 'html', label: 'HTML', icon: FileCode, color: 'text-orange-500' },
  { id: 'md', label: 'Markdown', icon: FileCode, color: 'text-slate-500' },
  { id: 'txt', label: 'Plain Text', icon: FileText, color: 'text-slate-400' },
  { id: 'json', label: 'JSON', icon: FileCode, color: 'text-amber-500' },
  { id: 'png', label: 'PNG Image', icon: FileImage, color: 'text-green-500' },
  { id: 'jpeg', label: 'JPEG Image', icon: FileImage, color: 'text-green-600' },
  { id: 'svg', label: 'SVG Image', icon: FileImage, color: 'text-purple-500' },
];

export function WordModule({ tab, onDataChange }: Props) {
  const [api, setApi] = useState<any>(null);
  const [showExport, setShowExport] = useState(false);
  const [showFind, setShowFind] = useState<null | 'find' | 'replace'>(null);
  const [findVal, setFindVal] = useState('');
  const [replaceVal, setReplaceVal] = useState('');
  const [findCount, setFindCount] = useState(0);
  const [replaceCount, setReplaceCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [status, setStatus] = useState({ words: 0, chars: 0 });
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const data = tab.data as WordDocData;
  const [drawState, setDrawState] = useState<DrawState>({ active: false, tool: 'pen', color: '#000000', width: 4 });

  const registerApi = useCallback((a: any) => { setApi(a); }, []);

  useEffect(() => {
    const onExport = () => setShowExport(true);
    const onPrint = () => {
      const html = api?.getHTML() || '';
      const w = window.open('', '_blank');
      if (w) {
        w.document.write(`<html><head><title>${tab.name}</title><style>body{font-family:Calibri,sans-serif;max-width:816px;margin:40px auto;line-height:1.5}table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px}</style></head><body>${html}</body></html>`);
        w.document.close();
        setTimeout(() => w.print(), 200);
      }
    };
    const onFind = () => { setShowFind('find'); setFindCount(0); };
    const onReplace = () => { setShowFind('replace'); setFindCount(0); setReplaceCount(0); };
    const onZoom = (e: Event) => setZoom((z) => (e as CustomEvent).detail === 0 ? 1 : Math.max(0.3, Math.min(3, z + (e as CustomEvent).detail)));
    window.addEventListener('export-trigger', onExport);
    window.addEventListener('print-trigger', onPrint);
    window.addEventListener('word-find', onFind);
    window.addEventListener('word-replace', onReplace);
    window.addEventListener('word-zoom', onZoom);
    return () => {
      window.removeEventListener('export-trigger', onExport);
      window.removeEventListener('print-trigger', onPrint);
      window.removeEventListener('word-find', onFind);
      window.removeEventListener('word-replace', onReplace);
      window.removeEventListener('word-zoom', onZoom);
    };
  }, [api, tab.name]);

  useEffect(() => {
    const t = data.html.replace(/<[^>]+>/g, ' ');
    setStatus({ words: t.trim().split(/\s+/).filter(Boolean).length, chars: t.replace(/\s/g, '').length });
  }, [data.html]);

  // Working find: highlights all matches and counts them
  const doFind = useCallback(() => {
    if (!api) return;
    const count = api.find(findVal);
    setFindCount(count);
  }, [api, findVal]);

  // Working replace: replaces first match, then re-finds
  const doReplaceOne = useCallback(() => {
    if (!api || !findVal) return;
    const count = api.replace(findVal, replaceVal, false);
    setReplaceCount((c) => c + count);
    if (count > 0) {
      // Re-find to update highlights
      const newCount = api.find(findVal);
      setFindCount(newCount);
    }
  }, [api, findVal, replaceVal]);

  // Working replace all
  const doReplaceAll = useCallback(() => {
    if (!api || !findVal) return;
    const count = api.replace(findVal, replaceVal, true);
    setReplaceCount(count);
    setFindCount(0);
  }, [api, findVal, replaceVal]);

  // Clear highlights when find panel closes
  useEffect(() => {
    if (!showFind && api) { api.clearFind(); }
  }, [showFind, api]);

  // Auto-find as user types
  useEffect(() => {
    if (showFind && findVal && api) {
      const timer = setTimeout(() => doFind(), 200);
      return () => clearTimeout(timer);
    }
  }, [findVal, showFind, api, doFind]);

  const handleExport = async (id: string) => {
    const n = tab.name.replace(/[^a-zA-Z0-9-_]/g, '_');
    const html = api?.getHTML() || data.html;
    const pageEl = editorContainerRef.current?.querySelector('[data-page]') as HTMLElement || editorContainerRef.current?.querySelector('.word-editor')?.parentElement as HTMLElement;
    switch (id) {
      case 'pdf':
        if (pageEl) await exportPixelPerfectPDF(pageEl, n, data.meta.pageSize, data.meta.orientation);
        break;
      case 'docx': exportDocx(html, n); break;
      case 'rtf': exportRtf(html, n); break;
      case 'odt': exportOdt(html, n); break;
      case 'html': exportHtml(html, n); break;
      case 'md': exportMarkdown(html, n); break;
      case 'txt': exportTxt(html, n); break;
      case 'json': exportJson(html, n); break;
      case 'png': if (pageEl) await exportPNG(pageEl, n); break;
      case 'jpeg': if (pageEl) await exportJPEG(pageEl, n); break;
      case 'svg': if (pageEl) await exportSVG(pageEl, n); break;
    }
    setShowExport(false);
  };

  const setDrawings = (strokes: DrawingStroke[]) => onDataChange({ ...data, drawings: strokes });
  const clearDrawings = () => onDataChange({ ...data, drawings: [] });
  const setMeta = (m: Partial<WordDocData['meta']>) => onDataChange({ ...data, meta: { ...data.meta, ...m } });

  return (
    <div className="flex h-full flex-col">
      <WordRibbon api={api} drawState={drawState} setDrawState={setDrawState} onClearDrawings={clearDrawings} meta={data.meta} setMeta={setMeta} />
      <div ref={editorContainerRef} className="relative flex-1 overflow-auto" style={{ zoom, background: 'var(--editor-bg)' }}>
        <WordEditor data={data} onChange={onDataChange} registerApi={registerApi} />
        <DrawingCanvas strokes={data.drawings || []} onStrokesChange={setDrawings} active={drawState.active} tool={drawState.tool} color={drawState.color} width={drawState.width} />
      </div>
      <div className="flex h-7 flex-shrink-0 items-center gap-4 border-t px-3 text-[11px] themed-text-muted" style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}>
        <span>Words: {status.words}</span><span>Chars: {status.chars}</span><span className="ml-auto">Page: {data.meta.pageSize}</span><span>Zoom: {Math.round(zoom * 100)}%</span>{drawState.active && <span className="text-rose-500 font-medium">Drawing: {drawState.tool}</span>}
      </div>

      {showExport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" onClick={() => setShowExport(false)}>
          <div className="w-full max-w-lg animate-scale rounded-2xl border p-6 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold themed-text">Export Document</h2>
              <button onClick={() => setShowExport(false)} className="rounded-lg p-1 themed-hover"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {FORMATS.map((f) => (
                <button key={f.id} onClick={() => handleExport(f.id)} className="flex items-center gap-3 rounded-xl border p-3 text-left transition-all themed-border themed-hover">
                  <f.icon className={`h-6 w-6 ${f.color}`} /><span className="text-sm font-medium themed-text">{f.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showFind && (
        <div className="absolute right-4 top-2 z-40 w-80 animate-slide rounded-xl border p-3 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold themed-text flex items-center gap-1.5">
              {showFind === 'replace' ? <><Replace className="h-4 w-4" /> Find &amp; Replace</> : <><Search className="h-4 w-4" /> Find</>}
            </span>
            <button onClick={() => setShowFind(null)} className="rounded p-0.5 themed-hover"><X className="h-4 w-4" /></button>
          </div>
          <div className="relative mb-2">
            <input value={findVal} onChange={(e) => setFindVal(e.target.value)} placeholder="Find..." className="w-full rounded-lg border px-3 py-2 pr-20 text-sm themed-text themed-border outline-none focus:ring-2" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }} onKeyDown={(e) => { if (e.key === 'Enter') doFind(); }} />
            {findCount > 0 && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs themed-text-muted">{findCount} found</span>}
          </div>
          {showFind === 'replace' && (
            <>
              <input value={replaceVal} onChange={(e) => setReplaceVal(e.target.value)} placeholder="Replace with..." className="mb-2 w-full rounded-lg border px-3 py-2 text-sm themed-text themed-border outline-none" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }} onKeyDown={(e) => { if (e.key === 'Enter') doReplaceOne(); }} />
              <div className="flex gap-2">
                <button onClick={doReplaceOne} className="flex-1 rounded-lg border py-1.5 text-sm font-medium themed-text themed-border themed-hover">Replace</button>
                <button onClick={doReplaceAll} className="flex-1 rounded-lg py-1.5 text-sm font-medium text-white" style={{ background: 'var(--accent)' }}>Replace All</button>
              </div>
              {replaceCount > 0 && <div className="mt-1.5 text-xs text-emerald-500 flex items-center gap-1"><Check className="h-3 w-3" />{replaceCount} replacement(s) made</div>}
            </>
          )}
          {showFind === 'find' && findVal && (
            <div className="text-xs themed-text-muted">{findCount > 0 ? `${findCount} match(es) found` : 'No matches'}</div>
          )}
        </div>
      )}
    </div>
  );
}
