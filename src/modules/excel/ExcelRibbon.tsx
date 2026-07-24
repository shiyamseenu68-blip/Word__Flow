import { useState } from 'react';
import { Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, PaintBucket, Palette, TableProperties as BorderIcon, Type, Minus, Plus, Scissors, Copy, Clipboard, ChartBar as BarChart3, ChartLine as LineChart, ChartPie as PieChart, ChartArea as AreaChart, TrendingUp, ArrowUpDown, Filter, Eraser, WrapText, Merge as MergeCells, Grid3x3, DollarSign, Percent, Hash, Sigma, SquareFunction as FunctionSquare, CircleHelp as HelpCircle } from 'lucide-react';
import { IconBtn, Divider, RibbonGroup, RibbonSelect, ColorPicker, RibbonButton } from '../../components/ui/Ribbon';
import { FONTS } from '../../lib/types';

interface Props { onCommand: (cmd: string, val?: any) => void; onChart: (type: string) => void; }

const SIZES = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 48, 72];
const FORMULAS = [
  { group: 'Math', items: ['SUM', 'AVERAGE', 'COUNT', 'MAX', 'MIN', 'ROUND', 'POWER', 'SQRT', 'ABS', 'MOD', 'INT', 'CEILING', 'FLOOR', 'PRODUCT', 'FACT', 'EXP', 'LN'] },
  { group: 'Logic', items: ['IF', 'IFERROR', 'AND', 'OR', 'NOT', 'TRUE', 'FALSE'] },
  { group: 'Text', items: ['LEFT', 'RIGHT', 'MID', 'LEN', 'TRIM', 'UPPER', 'LOWER', 'PROPER', 'CONCAT', 'SUBSTITUTE', 'REPT', 'FIND', 'TEXTJOIN'] },
  { group: 'Date', items: ['TODAY', 'NOW', 'DATE', 'YEAR', 'MONTH', 'DAY', 'WEEKDAY'] },
  { group: 'Lookup', items: ['VLOOKUP', 'INDEX', 'MATCH', 'OFFSET', 'INDIRECT'] },
  { group: 'Stats', items: ['COUNTA', 'MEDIAN', 'STDEV', 'LARGE', 'SMALL', 'RANK', 'COUNTIF', 'SUMIF'] },
];

export function ExcelRibbon({ onCommand, onChart }: Props) {
  const [tab, setTab] = useState<'home' | 'insert' | 'formulas' | 'data' | 'view'>('home');
  const [showColor, setShowColor] = useState<null | 'text' | 'fill' | 'border'>(null);
  const [showFunc, setShowFunc] = useState(false);
  const [showCond, setShowCond] = useState(false);
  const [font, setFont] = useState('Calibri');
  const [size, setSize] = useState('13');

  return (
    <div className="flex flex-col border-b flex-shrink-0" style={{ background: 'var(--ribbon-bg)', borderColor: 'var(--ribbon-border)' }}>
      <div className="flex items-center gap-0.5 overflow-x-auto px-2 pt-1">
        {(['home', 'insert', 'formulas', 'data', 'view'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-t-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all whitespace-nowrap ${tab === t ? 'themed-text shadow-sm-themed' : 'themed-text-muted themed-hover'}`} style={{ background: tab === t ? 'var(--bg-surface)' : 'transparent', color: tab === t ? 'var(--accent)' : undefined }}>{t}</button>
        ))}
      </div>
      <div className="flex items-start gap-1 overflow-x-auto px-2 py-2">
        {tab === 'home' && (<>
          <RibbonGroup label="Clipboard"><IconBtn icon={<Scissors className="h-4 w-4" />} hint="Cut" onClick={() => onCommand('cut')} /><IconBtn icon={<Copy className="h-4 w-4" />} hint="Copy" onClick={() => onCommand('copy')} /><IconBtn icon={<Clipboard className="h-4 w-4" />} hint="Paste" onClick={() => onCommand('paste')} /></RibbonGroup>
          <Divider />
          <RibbonGroup label="Font">
            <RibbonSelect value={font} onChange={(v) => { setFont(v); onCommand('fontFamily', v); }} options={FONTS.map(f => ({ value: f, label: f }))} className="w-28" />
            <RibbonSelect value={size} onChange={(v) => { setSize(v); onCommand('fontSize', parseInt(v)); }} options={SIZES.map(s => ({ value: String(s), label: String(s) }))} className="w-14" />
            <IconBtn icon={<Bold className="h-4 w-4" />} hint="Bold" onClick={() => onCommand('bold')} />
            <IconBtn icon={<Italic className="h-4 w-4" />} hint="Italic" onClick={() => onCommand('italic')} />
            <IconBtn icon={<Underline className="h-4 w-4" />} hint="Underline" onClick={() => onCommand('underline')} />
            <IconBtn icon={<Strikethrough className="h-4 w-4" />} hint="Strike" onClick={() => onCommand('strike')} />
            <div className="relative"><IconBtn icon={<Palette className="h-4 w-4" />} hint="Font Color" active={showColor === 'text'} onClick={() => setShowColor(showColor === 'text' ? null : 'text')} />{showColor === 'text' && <div className="absolute top-full z-50 mt-1"><ColorPicker onPick={(c) => { onCommand('color', c); setShowColor(null); }} /></div>}</div>
            <div className="relative"><IconBtn icon={<PaintBucket className="h-4 w-4" />} hint="Fill" active={showColor === 'fill'} onClick={() => setShowColor(showColor === 'fill' ? null : 'fill')} />{showColor === 'fill' && <div className="absolute top-full z-50 mt-1"><ColorPicker onPick={(c) => { onCommand('bg', c); setShowColor(null); }} /></div>}</div>
            <div className="relative"><IconBtn icon={<BorderIcon className="h-4 w-4" />} hint="Borders" active={showColor === 'border'} onClick={() => setShowColor(showColor === 'border' ? null : 'border')} />{showColor === 'border' && <div className="absolute top-full z-50 mt-1 flex flex-col gap-1 rounded-xl border p-2 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>{['all', 'outer', 'top', 'bottom', 'left', 'right', 'none'].map((b) => <button key={b} onClick={() => { onCommand('border', b); setShowColor(null); }} className="rounded-lg px-3 py-1.5 text-sm capitalize themed-text themed-hover">{b}</button>)}</div>}</div>
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Alignment">
            <IconBtn icon={<AlignLeft className="h-4 w-4" />} hint="Left" onClick={() => onCommand('align', 'left')} />
            <IconBtn icon={<AlignCenter className="h-4 w-4" />} hint="Center" onClick={() => onCommand('align', 'center')} />
            <IconBtn icon={<AlignRight className="h-4 w-4" />} hint="Right" onClick={() => onCommand('align', 'right')} />
            <IconBtn icon={<WrapText className="h-4 w-4" />} hint="Wrap" onClick={() => onCommand('wrap')} />
            <IconBtn icon={<MergeCells className="h-4 w-4" />} hint="Merge" onClick={() => onCommand('merge')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Number">
            <IconBtn icon={<Hash className="h-4 w-4" />} hint="General" onClick={() => onCommand('numberFormat', 'General')} />
            <IconBtn icon={<DollarSign className="h-4 w-4" />} hint="Currency" onClick={() => onCommand('numberFormat', '$#,##0.00')} />
            <IconBtn icon={<Percent className="h-4 w-4" />} hint="Percent" onClick={() => onCommand('numberFormat', '0%')} />
          </RibbonGroup>
        </>)}

        {tab === 'insert' && (<>
          <RibbonGroup label="Charts">
            <RibbonButton icon={<BarChart3 className="h-4 w-4" />} label="Bar" onClick={() => onChart('bar')} />
            <RibbonButton icon={<LineChart className="h-4 w-4" />} label="Line" onClick={() => onChart('line')} />
            <RibbonButton icon={<PieChart className="h-4 w-4" />} label="Pie" onClick={() => onChart('pie')} />
            <RibbonButton icon={<AreaChart className="h-4 w-4" />} label="Area" onClick={() => onChart('area')} />
            <RibbonButton icon={<TrendingUp className="h-4 w-4" />} label="Scatter" onClick={() => onChart('scatter')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Conditional">
            <div className="relative"><RibbonButton icon={<Percent className="h-4 w-4" />} label="Conditional" onClick={() => setShowCond(!showCond)} />{showCond && <div className="absolute top-full z-50 mt-1 w-52 rounded-xl border p-2 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}><button onClick={() => { onCommand('condFormat', 'colorScale'); setShowCond(false); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm themed-text themed-hover">Color Scale</button><button onClick={() => { onCommand('condFormat', 'dataBar'); setShowCond(false); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm themed-text themed-hover">Data Bars</button><button onClick={() => { onCommand('condFormat', 'duplicate'); setShowCond(false); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm themed-text themed-hover">Highlight Duplicates</button><button onClick={() => { onCommand('condFormat', 'clear'); setShowCond(false); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm themed-text themed-hover">Clear Rules</button></div>}</div>
          </RibbonGroup>
        </>)}

        {tab === 'formulas' && (<>
          <RibbonGroup label="Functions">
            <div className="relative"><button onClick={() => setShowFunc(!showFunc)} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium themed-accent-soft"><FunctionSquare className="h-4 w-4" /> Insert <Minus className="h-3 w-3 rotate-[-90deg]" /></button>{showFunc && <div className="absolute top-full z-50 mt-1 w-56 max-h-80 overflow-auto rounded-xl border p-1 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>{FORMULAS.map((g) => (<div key={g.group}><div className="px-2 py-1 text-xs font-bold uppercase themed-text-muted">{g.group}</div>{g.items.map((fn) => <button key={fn} onClick={() => { onCommand('insertFormula', fn); setShowFunc(false); }} className="block w-full rounded-lg px-2 py-1 text-left text-sm themed-text themed-hover">{fn}</button>)}</div>))}</div>}</div>
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Quick">
            <RibbonButton icon={<Sigma className="h-4 w-4" />} label="AutoSum" onClick={() => onCommand('insertFormula', 'SUM')} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="AVERAGE" onClick={() => onCommand('insertFormula', 'AVERAGE')} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="VLOOKUP" onClick={() => onCommand('insertFormula', 'VLOOKUP')} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="IF" onClick={() => onCommand('insertFormula', 'IF')} />
            <RibbonButton icon={<HelpCircle className="h-4 w-4" />} label="Help" onClick={() => window.open('https://support.microsoft.com/excel-functions', '_blank')} />
          </RibbonGroup>
        </>)}

        {tab === 'data' && (<>
          <RibbonGroup label="Sort">
            <RibbonButton icon={<ArrowUpDown className="h-4 w-4" />} label="Sort A-Z" onClick={() => onCommand('sortAsc')} />
            <RibbonButton icon={<ArrowUpDown className="h-4 w-4 rotate-180" />} label="Sort Z-A" onClick={() => onCommand('sortDesc')} />
            <RibbonButton icon={<Filter className="h-4 w-4" />} label="Filter" onClick={() => onCommand('filter')} />
            <RibbonButton icon={<Eraser className="h-4 w-4" />} label="Remove Dups" onClick={() => onCommand('removeDups')} />
          </RibbonGroup>
        </>)}

        {tab === 'view' && (<>
          <RibbonGroup label="Zoom">
            <RibbonButton icon={<Minus className="h-4 w-4" />} label="Out" onClick={() => onCommand('zoomOut')} />
            <RibbonButton icon={<Plus className="h-4 w-4" />} label="In" onClick={() => onCommand('zoomIn')} />
            <RibbonButton icon={<Type className="h-4 w-4" />} label="100%" onClick={() => onCommand('zoomReset')} />
          </RibbonGroup>
          <Divider />
          <RibbonGroup label="Freeze">
            <RibbonButton icon={<Grid3x3 className="h-4 w-4" />} label="Freeze Row" onClick={() => onCommand('freezeRow')} />
            <RibbonButton icon={<Grid3x3 className="h-4 w-4" />} label="Freeze Col" onClick={() => onCommand('freezeCol')} />
            <RibbonButton icon={<Eraser className="h-4 w-4" />} label="Unfreeze" onClick={() => onCommand('unfreeze')} />
          </RibbonGroup>
        </>)}
      </div>
    </div>
  );
}
