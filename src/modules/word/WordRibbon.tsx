import { useState, useCallback } from 'react';
import { Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, IndentDecrease as Indent, Tent as Outdent, Type, Highlighter, Palette, Subscript, Superscript, Scissors, Copy, Clipboard, PaintRoller, Heading1, Heading2, Heading3, Minus, Plus, Search, Replace, Pilcrow, Link2, Table as TableIcon, Image as ImageIcon, Shapes, Square, Calendar, Sigma, Columns3, CaseUpper, CaseLower, Brush, Undo2, Redo2, Quote, Code, RotateCw, Bookmark, MessageSquare, Heading, SpellCheck, Volume2, Languages, FileText, Eraser, ZoomIn, ZoomOut, Frame, Palette as FillIcon, AlignJustify as LineSpacing, TextSelect, SquarePilcrow as PilcrowSquare, SquareFunction as FunctionSquare, BookOpen } from 'lucide-react';
import { IconBtn, Divider, RibbonGroup, RibbonSelect, ColorPicker, RibbonButton } from '../../components/ui/Ribbon';
import { FONTS, FONT_SIZES, PAGE_DIMENSIONS } from '../../lib/types';
import type { PageSize } from '../../lib/types';

export interface DrawState {
  active: boolean;
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  width: number;
}

interface Props {
  api: any;
  drawState: DrawState;
  setDrawState: (s: DrawState) => void;
  onClearDrawings: () => void;
  meta: WordDocMeta;
  setMeta: (m: Partial<WordDocMeta>) => void;
}

interface WordDocMeta { pageSize: PageSize; orientation: 'portrait' | 'landscape'; margin: number; columns: number; lineHeight: number; }

export function WordRibbon({ api, drawState, setDrawState, onClearDrawings, meta, setMeta }: Props) {
  const [tab, setTab] = useState<'home' | 'insert' | 'layout' | 'references' | 'review' | 'view' | 'draw' | 'templates'>('home');
  const [showColor, setShowColor] = useState<null | 'text' | 'fill'>(null);
  const [font, setFont] = useState('Calibri');
  const [size, setSize] = useState('16');
  const [showShapes, setShowShapes] = useState(false);

  const exec = useCallback((cmd: string, val?: string) => { api?.exec(cmd, val); }, [api]);

  const insertTable = () => {
    const r = parseInt(window.prompt('Rows:', '3') || '3', 10);
    const c = parseInt(window.prompt('Columns:', '3') || '3', 10);
    if (!r || !c) return;
    let html = '<table style="border-collapse:collapse;width:100%;margin:8px 0">';
    for (let i = 0; i < r; i++) { html += '<tr>'; for (let j = 0; j < c; j++) html += '<td style="border:1px solid #999;padding:6px">&nbsp;</td>'; html += '</tr>'; }
    exec('insertHTML', html + '</table><p></p>');
  };
  const insertImage = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => { const f = inp.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => exec('insertImage', r.result as string); r.readAsDataURL(f); } };
    inp.click();
  };
  const insertShape = (s: string) => {
    const shapes: Record<string, string> = {
      rect: '<div style="display:inline-block;width:120px;height:70px;background:#3b82f6;border-radius:8px;margin:8px"></div>',
      circle: '<div style="display:inline-block;width:90px;height:90px;background:#10b981;border-radius:50%;margin:8px"></div>',
      hr: '<hr style="border:1px solid #ccc;margin:12px 0"/>',
      textbox: '<div style="display:inline-block;border:2px solid #3b82f6;padding:14px;margin:8px;border-radius:10px;background:#eff6ff">Text box - click to edit</div>',
      callout: '<div style="display:inline-block;background:#fef3c7;border-left:4px solid #f59e0b;padding:12px 16px;margin:8px;border-radius:6px">Callout text here</div>',
      sticker: '<div style="display:inline-block;background:#fef9c3;padding:12px 20px;margin:8px;border-radius:4px;box-shadow:2px 2px 6px rgba(0,0,0,0.15);transform:rotate(-2deg)">Sticky note</div>',
      arrow: '<div style="font-size:24px;margin:8px;display:inline-block">&rarr;</div>',
    };
    exec('insertHTML', `<p>${shapes[s] || ''}</p><p></p>`);
    setShowShapes(false);
  };
  const applyTemplate = (h: string) => { api?.setHTML(h); };
  const caseChange = (t: 'upper' | 'lower' | 'title') => {
    const sel = window.getSelection(); if (!sel) return;
    const text = sel.toString(); if (!text) return;
    let res = t === 'upper' ? text.toUpperCase() : t === 'lower' ? text.toLowerCase() : text.replace(/\b\w/g, (c) => c.toUpperCase());
    document.execCommand('insertText', false, res);
  };
  const setDraw = (patch: Partial<DrawState>) => setDrawState({ ...drawState, ...patch });

  const TEMPLATES = [
    { name: 'Blank', html: '<p></p>' },
    { name: 'Letter', html: '<p>Sender Name<br/>Street Address<br/>City, State ZIP</p><p>Date: ' + new Date().toLocaleDateString() + '</p><p>Dear Recipient,</p><p>Write your letter here...</p><p>Sincerely,<br/>Your Name</p>' },
    { name: 'Report', html: '<h1>Report Title</h1><h2>Executive Summary</h2><p>Summary text...</p><h2>Introduction</h2><p>Introduction text...</p><h2>Findings</h2><p>Findings text...</p>' },
    { name: 'Resume', html: '<h1>Your Name</h1><p>Email | Phone | Location</p><h2>Experience</h2><p><strong>Job Title</strong> - Company (Year-Year)</p><h2>Education</h2><p>Degree, University, Year</p><h2>Skills</h2><p>Skill 1, Skill 2, Skill 3</p>' },
    { name: 'Invoice', html: '<h1>INVOICE</h1><p>Invoice #: 001<br/>Date: ' + new Date().toLocaleDateString() + '</p><table><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr><tr><td>Item 1</td><td>1</td><td>$100</td><td>$100</td></tr></table><p><strong>Total: $100</strong></p>' },
    { name: 'Meeting', html: '<h1>Meeting Notes</h1><p><strong>Date:</strong> ' + new Date().toLocaleDateString() + '</p><h2>Agenda</h2><ol><li>Item 1</li><li>Item 2</li></ol><h2>Action Items</h2><ul><li>Task 1 - Owner</li></ul>' },
    { name: 'Essay', html: '<h1>Essay Title</h1><p><em>By Author</em></p><h2>Introduction</h2><p>Start with a hook...</p><h2>Body</h2><p>Main argument...</p><h2>Conclusion</h2><p>Summarize and reflect...</p>' },
    { name: 'Newsletter', html: '<h1>Newsletter</h1><h2>Featured Story</h2><p>Story content...</p><h2>Updates</h2><ul><li>Update 1</li><li>Update 2</li></ul>' },
  ];

  return (
    <div className="flex flex-col border-b flex-shrink-0" style={{ background: 'var(--ribbon-bg)', borderColor: 'var(--ribbon-border)' }}>
      <div className="flex items-center gap-0.5 overflow-x-auto px-2 pt-1">
        {(['home', 'insert', 'layout', 'references', 'review', 'view', 'draw', 'templates'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-t-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all whitespace-nowrap ${tab === t ? 'themed-text shadow-sm-themed' : 'themed-text-muted themed-hover'}`} style={{ background: tab === t ? 'var(--bg-surface)' : 'transparent', color: tab === t ? 'var(--accent)' : undefined }}>{t}</button>
        ))}
      </div>
      <div className="flex items-start gap-1 overflow-x-auto px-2 py-2">
        {tab === 'home' && (<>
          <RibbonGroup label="Clipboard"><IconBtn icon={<Scissors className="h-4 w-4" />} hint="Cut" onClick={() => exec('cut')} /><IconBtn icon={<Copy className="h-4 w-4" />} hint="Copy" onClick={() => exec('copy')} /><IconBtn icon={<Clipboard className="h-4 w-4" />} hint="Paste" onClick={() => exec('paste')} /><IconBtn icon={<PaintRoller className="h-4 w-4" />} hint="Format Painter" onClick={() => exec('formatPainter')} /></RibbonGroup>
          <Divider />
          <RibbonGroup label="Font">
            <RibbonSelect value={font} onChange={(v) => { setFont(v); exec('fontName', v); }} options={FONTS.map(f => ({ value: f, label: f }))} className="w-28" />
            <RibbonSelect value={size} onChange={(v) => { setSize(v); exec('fontSize', `${v}px`); }} options={FONT_SIZES.map(s => ({ value: String(s), label: String(s) }))} className="w-14" />
            <IconBtn icon={<Bold className="h-4 w-4" />} hint="Bold" onClick={() => exec('bold')} />
            <IconBtn icon={<Italic className="h-4 w-4" />} hint="Italic" onClick={() => exec('italic')} />
            <IconBtn icon={<Underline className="h-4 w-4" />} hint="Underline" onClick={() => exec('underline')} />
            <IconBtn icon={<Strikethrough className="h-4 w-4" />} hint="Strikethrough" onClick={() => exec('strikeThrough')} />
            <IconBtn icon={<Subscript className="h-4 w-4" />} hint="Subscript" onClick={() => exec('subscript')} />
            <IconBtn icon={<Superscript className="h-4 w-4" />} hint="Superscript" onClick={() => exec('superscript')} />
            <IconBtn icon={<Highlighter className="h-4 w-4" />} hint="Highlight" onClick={() => exec('hiliteColor', '#fef08a')} />
            <div className="relative"><IconBtn icon={<Palette className="h-4 w-4" />} hint="Text Color" active={showColor === 'text'} onClick={() => setShowColor(showColor === 'text' ? null : 'text')} />{showColor === 'text' && <div className="absolute top-full z-50 mt-1"><ColorPicker onPick={(c) => { exec('foreColor', c); setShowColor(null); }} /></div>}</div>
            <IconBtn icon={<CaseUpper className="h-4 w-4" />} hint="UPPERCASE" onClick={() => caseChange('upper')} />
            <IconBtn icon={<CaseLower className="h-4 w-4" />} hint="lowercase" onClick={() => caseChange('lower')} />
            <IconBtn icon={<Type className="h-4 w-4" />} hint="Title Case" onClick={() => caseChange('title')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Paragraph">
            <IconBtn icon={<AlignLeft className="h-4 w-4" />} hint="Left" onClick={() => exec('justifyLeft')} />
            <IconBtn icon={<AlignCenter className="h-4 w-4" />} hint="Center" onClick={() => exec('justifyCenter')} />
            <IconBtn icon={<AlignRight className="h-4 w-4" />} hint="Right" onClick={() => exec('justifyRight')} />
            <IconBtn icon={<AlignJustify className="h-4 w-4" />} hint="Justify" onClick={() => exec('justifyFull')} />
            <IconBtn icon={<List className="h-4 w-4" />} hint="Bullets" onClick={() => exec('insertUnorderedList')} />
            <IconBtn icon={<ListOrdered className="h-4 w-4" />} hint="Numbering" onClick={() => exec('insertOrderedList')} />
            <IconBtn icon={<Outdent className="h-4 w-4" />} hint="Decrease Indent" onClick={() => exec('outdent')} />
            <IconBtn icon={<Indent className="h-4 w-4" />} hint="Increase Indent" onClick={() => exec('indent')} />
            <IconBtn icon={<Quote className="h-4 w-4" />} hint="Quote" onClick={() => exec('formatBlock', 'blockquote')} />
            <IconBtn icon={<Code className="h-4 w-4" />} hint="Code Block" onClick={() => exec('formatBlock', 'pre')} />
            <IconBtn icon={<LineSpacing className="h-4 w-4" />} hint="Line Spacing 1.5" onClick={() => exec('insertHTML', '<div style="line-height:1.5">&nbsp;</div>')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Styles">
            <RibbonButton icon={<Heading1 className="h-4 w-4" />} label="Title" onClick={() => exec('formatBlock', 'h1')} />
            <RibbonButton icon={<Heading2 className="h-4 w-4" />} label="Heading" onClick={() => exec('formatBlock', 'h2')} />
            <RibbonButton icon={<Heading3 className="h-4 w-4" />} label="Subhead" onClick={() => exec('formatBlock', 'h3')} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="Normal" onClick={() => exec('formatBlock', 'p')} />
            <RibbonButton icon={<Quote className="h-4 w-4" />} label="Quote" onClick={() => exec('formatBlock', 'blockquote')} />
            <RibbonButton icon={<Code className="h-4 w-4" />} label="Code" onClick={() => exec('formatBlock', 'pre')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Editing">
            <IconBtn icon={<Search className="h-4 w-4" />} hint="Find" onClick={() => window.dispatchEvent(new CustomEvent('word-find'))} />
            <IconBtn icon={<Replace className="h-4 w-4" />} hint="Replace" onClick={() => window.dispatchEvent(new CustomEvent('word-replace'))} />
            <IconBtn icon={<Undo2 className="h-4 w-4" />} hint="Undo" onClick={() => exec('undo')} />
            <IconBtn icon={<Redo2 className="h-4 w-4" />} hint="Redo" onClick={() => exec('redo')} />
          </RibbonGroup>
        </>)}

        {tab === 'insert' && (<>
          <RibbonGroup label="Tables"><RibbonButton icon={<TableIcon className="h-4 w-4" />} label="Table" onClick={insertTable} /></RibbonGroup>
          <Divider />
          <RibbonGroup label="Images">
            <RibbonButton icon={<ImageIcon className="h-4 w-4" />} label="Upload" onClick={insertImage} />
            <RibbonButton icon={<ImageIcon className="h-4 w-4" />} label="URL" onClick={() => { const u = window.prompt('Image URL:'); if (u) exec('insertImage', u); }} />
            <div className="relative"><RibbonButton icon={<Shapes className="h-4 w-4" />} label="Shapes" onClick={() => setShowShapes(!showShapes)} />{showShapes && <div className="absolute top-full z-50 mt-1 w-40 rounded-xl border p-1 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>{['rect', 'circle', 'hr', 'textbox', 'callout', 'sticker', 'arrow'].map((s) => <button key={s} onClick={() => insertShape(s)} className="block w-full rounded-lg px-3 py-1.5 text-left text-sm capitalize themed-text themed-hover">{s}</button>)}</div>}</div>
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Links">
            <RibbonButton icon={<Link2 className="h-4 w-4" />} label="Link" onClick={() => exec('createLink')} />
            <RibbonButton icon={<Calendar className="h-4 w-4" />} label="Date" onClick={() => exec('insertHTML', new Date().toLocaleDateString())} />
            <RibbonButton icon={<Sigma className="h-4 w-4" />} label="Symbol" onClick={() => exec('insertHTML', '&sect;')} />
            <RibbonButton icon={<Minus className="h-4 w-4" />} label="Line" onClick={() => exec('insertHTML', '<hr/>')} />
            <RibbonButton icon={<Pilcrow className="h-4 w-4" />} label="Page Break" onClick={() => exec('insertHTML', '<div style="page-break-after:always"></div>')} />
            <RibbonButton icon={<Bookmark className="h-4 w-4" />} label="Bookmark" onClick={() => exec('insertHTML', '<a name="bookmark">&nbsp;</a>')} />
            <RibbonButton icon={<MessageSquare className="h-4 w-4" />} label="Comment" onClick={() => exec('insertHTML', '<span style="background:#fef3c7;padding:2px 6px;border-radius:4px">[Comment]</span>')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Header/Footer">
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Header" onClick={() => exec('insertHTML', '<div style="border-bottom:1px solid #ccc;padding:4px;text-align:center;margin-bottom:12px">Header text</div>')} />
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Footer" onClick={() => exec('insertHTML', '<div style="border-top:1px solid #ccc;padding:4px;text-align:center;margin-top:12px">Footer text</div>')} />
            <RibbonButton icon={<PilcrowSquare className="h-4 w-4" />} label="Page #" onClick={() => exec('insertHTML', '<span style="float:right">Page 1</span>')} />
          </RibbonGroup>
        </>)}

        {tab === 'layout' && (<>
          <RibbonGroup label="Page Size">
            <RibbonSelect value={meta.pageSize} onChange={(v) => setMeta({ pageSize: v as PageSize })} options={(Object.keys(PAGE_DIMENSIONS) as PageSize[]).map(p => ({ value: p, label: p }))} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Orientation">
            <RibbonButton icon={<Columns3 className="h-4 w-4" />} label="Portrait" active={meta.orientation === 'portrait'} onClick={() => setMeta({ orientation: 'portrait' })} />
            <RibbonButton icon={<Columns3 className="h-4 w-4 rotate-90" />} label="Landscape" active={meta.orientation === 'landscape'} onClick={() => setMeta({ orientation: 'landscape' })} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Margins">
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Normal" active={meta.margin === 96} onClick={() => setMeta({ margin: 96 })} />
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Narrow" active={meta.margin === 48} onClick={() => setMeta({ margin: 48 })} />
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Wide" active={meta.margin === 144} onClick={() => setMeta({ margin: 144 })} />
            <RibbonButton icon={<Frame className="h-4 w-4" />} label="Custom" onClick={() => { const v = window.prompt('Margin (px):', String(meta.margin)); if (v) setMeta({ margin: parseInt(v) || 96 }); }} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Columns">
            <RibbonButton icon={<Columns3 className="h-4 w-4" />} label="1 Col" active={meta.columns === 1} onClick={() => setMeta({ columns: 1 })} />
            <RibbonButton icon={<Columns3 className="h-4 w-4" />} label="2 Cols" active={meta.columns === 2} onClick={() => setMeta({ columns: 2 })} />
            <RibbonButton icon={<Columns3 className="h-4 w-4" />} label="3 Cols" active={meta.columns === 3} onClick={() => setMeta({ columns: 3 })} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Spacing">
            <RibbonButton icon={<LineSpacing className="h-4 w-4" />} label="1.0" active={meta.lineHeight === 1.0} onClick={() => setMeta({ lineHeight: 1.0 })} />
            <RibbonButton icon={<LineSpacing className="h-4 w-4" />} label="1.15" active={meta.lineHeight === 1.15} onClick={() => setMeta({ lineHeight: 1.15 })} />
            <RibbonButton icon={<LineSpacing className="h-4 w-4" />} label="1.5" active={meta.lineHeight === 1.5} onClick={() => setMeta({ lineHeight: 1.5 })} />
            <RibbonButton icon={<LineSpacing className="h-4 w-4" />} label="2.0" active={meta.lineHeight === 2.0} onClick={() => setMeta({ lineHeight: 2.0 })} />
          </RibbonGroup>
        </>)}

        {tab === 'references' && (<>
          <RibbonGroup label="References">
            <RibbonButton icon={<BookOpen className="h-4 w-4" />} label="Citation" onClick={() => exec('insertHTML', '<span style="font-style:italic;color:#6b7280">(Author, Year)</span>')} />
            <RibbonButton icon={<FileText className="h-4 w-4" />} label="Footnote" onClick={() => exec('insertHTML', '<sup style="font-size:0.7em">1</sup>')} />
            <RibbonButton icon={<Bookmark className="h-4 w-4" />} label="Bookmark" onClick={() => exec('insertHTML', '<a name="bm">&nbsp;</a>')} />
            <RibbonButton icon={<FunctionSquare className="h-4 w-4" />} label="Equation" onClick={() => exec('insertHTML', '<span style="font-family:serif;font-style:italic">E = mc<sup>2</sup></span>')} />
            <RibbonButton icon={<Sigma className="h-4 w-4" />} label="Symbol" onClick={() => exec('insertHTML', '&copy; &reg; &trade; &euro; &pound;')}/>
          </RibbonGroup>
        </>)}

        {tab === 'review' && (<>
          <RibbonGroup label="Proofing">
            <RibbonButton icon={<SpellCheck className="h-4 w-4" />} label="Spell Check" onClick={() => alert('Spell check is enabled in the editor. Misspelled words are underlined in red.')} />
            <RibbonButton icon={<FileText className="h-4 w-4" />} label="Word Count" onClick={() => { const t = (api?.getHTML() || '').replace(/<[^>]+>/g, ' '); const words = t.trim().split(/\s+/).filter(Boolean).length; const chars = t.replace(/\s/g, '').length; const paras = (api?.getHTML() || '').split(/<p[^>]*>/).length - 1; alert(`Words: ${words}\nCharacters: ${chars}\nParagraphs: ${Math.max(paras, 0)}`); }} />
            <RibbonButton icon={<Volume2 className="h-4 w-4" />} label="Read Aloud" onClick={() => { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance((api?.getHTML() || '').replace(/<[^>]+>/g, ' ')); speechSynthesis.cancel(); speechSynthesis.speak(u); } }} />
            <RibbonButton icon={<Volume2 className="h-4 w-4" />} label="Stop" onClick={() => speechSynthesis.cancel()} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Language"><RibbonButton icon={<Languages className="h-4 w-4" />} label="Translate" onClick={() => { const s = window.getSelection()?.toString(); if (s) window.open(`https://translate.google.com/?text=${encodeURIComponent(s)}`, '_blank'); else alert('Select text to translate'); }} /></RibbonGroup>
        </>)}

        {tab === 'view' && (<>
          <RibbonGroup label="Zoom">
            <RibbonButton icon={<ZoomOut className="h-4 w-4" />} label="Out" onClick={() => window.dispatchEvent(new CustomEvent('word-zoom', { detail: -0.1 }))} />
            <RibbonButton icon={<ZoomIn className="h-4 w-4" />} label="In" onClick={() => window.dispatchEvent(new CustomEvent('word-zoom', { detail: 0.1 }))} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="100%" onClick={() => window.dispatchEvent(new CustomEvent('word-zoom', { detail: 0 }))} />
          </RibbonGroup>
        </>)}

        {tab === 'draw' && (<>
          <RibbonGroup label="Tools">
            <IconBtn icon={<Brush className="h-4 w-4" />} hint="Pen" active={drawState.active && drawState.tool === 'pen'} onClick={() => setDraw({ active: true, tool: 'pen' })} />
            <IconBtn icon={<Highlighter className="h-4 w-4" />} hint="Highlighter" active={drawState.active && drawState.tool === 'highlighter'} onClick={() => setDraw({ active: true, tool: 'highlighter' })} />
            <IconBtn icon={<Eraser className="h-4 w-4" />} hint="Eraser" active={drawState.active && drawState.tool === 'eraser'} onClick={() => setDraw({ active: true, tool: 'eraser' })} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Color">
            <div className="flex items-center gap-1.5">
              {['#000000', '#ff0000', '#0066cc', '#00aa00', '#ff9900', '#9933cc'].map((c) => (
                <button key={c} onClick={() => setDraw({ color: c })} className={`h-7 w-7 rounded-lg border-2 transition-all ${drawState.color === c ? 'scale-110' : ''}`} style={{ backgroundColor: c, borderColor: drawState.color === c ? 'var(--accent)' : 'var(--border)' }} />
              ))}
              <div className="relative">
                <button onClick={() => setShowColor(showColor === 'fill' ? null : 'fill')} className="h-7 w-7 rounded-lg border-2 themed-border flex items-center justify-center" style={{ background: 'var(--bg-surface)' }}><Palette className="h-3.5 w-3.5" /></button>
                {showColor === 'fill' && <div className="absolute top-full z-50 mt-1"><ColorPicker onPick={(c) => { setDraw({ color: c }); setShowColor(null); }} /></div>}
              </div>
            </div>
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Stroke">
            <div className="flex items-center gap-1">
              {[2, 4, 6, 10].map((w) => (
                <button key={w} onClick={() => setDraw({ width: w })} className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-all ${drawState.width === w ? 'themed-accent-soft ring-1' : 'themed-hover themed-border'}`} style={{ '--tw-ring-color': 'var(--accent)' } as any}>
                  <div className="rounded-full" style={{ width: `${w + 1}px`, height: `${w + 1}px`, background: drawState.color }} />
                </button>
              ))}
            </div>
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Actions">
            <RibbonButton icon={<RotateCw className="h-4 w-4" />} label="Exit Draw" onClick={() => setDraw({ active: false })} />
            <RibbonButton icon={<Eraser className="h-4 w-4" />} label="Clear All" onClick={onClearDrawings} />
          </RibbonGroup>
        </>)}

        {tab === 'templates' && (<RibbonGroup label="Templates">{TEMPLATES.map((t) => <RibbonButton key={t.name} icon={<FileText className="h-4 w-4" />} label={t.name} onClick={() => applyTemplate(t.html)} />)}</RibbonGroup>)}
      </div>
    </div>
  );
}
