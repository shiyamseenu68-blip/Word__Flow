import { useMemo } from 'react';
import { X } from 'lucide-react';
import type { SheetData, ChartDef } from '../../lib/types';
import { computeSheet, computeCellDisplay } from '../../lib/formula';

interface Props {
  chart: ChartDef;
  sheet: SheetData;
  allSheets: SheetData[];
  onClose: () => void;
}

export function ChartView({ chart, sheet, allSheets, onClose }: Props) {
  const data = useMemo(() => {
    const computed = computeSheet(sheet, allSheets);
    // parse range like A1:C10
    const m = /^([A-Za-z]+)(\d+):([A-Za-z]+)(\d+)$/.exec(chart.range);
    if (!m) return { labels: [] as string[], series: [] as { name: string; values: number[] }[] };
    const c1 = letterToCol(m[1]);
    const r1 = parseInt(m[2], 10);
    const c2 = letterToCol(m[3]);
    const r2 = parseInt(m[4], 10);

    const labels: string[] = [];
    const series: { name: string; values: number[] }[] = [];

    // First row = headers, first col = labels (assume typical layout)
    for (let r = r1 + 1; r <= r2; r++) {
      const labelCell = sheet.cells[`${r}_${c1}`];
      const val = computed[`${r}_${c1}`];
      labels.push(labelCell?.f || computeCellDisplay(val));
    }
    for (let c = c1 + 1; c <= c2; c++) {
      const nameCell = sheet.cells[`${r1}_${c}`];
      const name = nameCell?.f || computeCellDisplay(computed[`${r1}_${c}`]) || `Series ${c}`;
      const values: number[] = [];
      for (let r = r1 + 1; r <= r2; r++) {
        const v = computed[`${r}_${c}`];
        values.push(typeof v === 'number' ? v : Number(v) || 0);
      }
      series.push({ name, values });
    }
    return { labels, series };
  }, [chart, sheet, allSheets]);

  const maxValue = Math.max(...data.series.flatMap((s) => s.values), 1);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

  const renderBar = () => (
    <div className="flex h-full items-end gap-2 p-4">
      {data.labels.map((label, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <div className="flex h-40 items-end gap-1">
            {data.series.map((s, si) => (
              <div
                key={si}
                className="w-6 rounded-t transition-all hover:opacity-80"
                style={{ height: `${(s.values[i] / maxValue) * 100}%`, backgroundColor: colors[si % colors.length], minHeight: '2px' }}
                title={`${s.name}: ${s.values[i]}`}
              />
            ))}
          </div>
          <span className="max-w-full truncate text-[10px] text-slate-500">{label}</span>
        </div>
      ))}
    </div>
  );

  const renderLine = () => {
    const w = 320;
    const h = 180;
    const pad = 20;
    const points = data.labels.map((_, i) => (i / Math.max(data.labels.length - 1, 1)) * (w - pad * 2) + pad);
    return (
      <svg viewBox={`0 0 ${w} ${h + 30}`} className="h-full w-full p-4">
        {data.series.map((s, si) => {
          const d = s.values.map((v, i) => `${points[i]},${h - pad - (v / maxValue) * (h - pad * 2)}`).join(' ');
          return (
            <g key={si}>
              <polyline points={d} fill="none" stroke={colors[si % colors.length]} strokeWidth="2" />
              {s.values.map((v, i) => <circle key={i} cx={points[i]} cy={h - pad - (v / maxValue) * (h - pad * 2)} r="3" fill={colors[si % colors.length]} />)}
            </g>
          );
        })}
        {data.labels.map((l, i) => <text key={i} x={points[i]} y={h + 15} textAnchor="middle" fontSize="9" fill="#64748b">{l}</text>)}
      </svg>
    );
  };

  const renderPie = () => {
    const total = data.series[0]?.values.reduce((s, v) => s + v, 0) || 1;
    let cumul = 0;
    const cx = 110, cy = 110, r = 90;
    return (
      <svg viewBox="0 0 220 220" className="h-full w-full p-4">
        {data.series[0]?.values.map((v, i) => {
          const startAngle = (cumul / total) * 2 * Math.PI - Math.PI / 2;
          cumul += v;
          const endAngle = (cumul / total) * 2 * Math.PI - Math.PI / 2;
          const x1 = cx + r * Math.cos(startAngle);
          const y1 = cy + r * Math.sin(startAngle);
          const x2 = cx + r * Math.cos(endAngle);
          const y2 = cy + r * Math.sin(endAngle);
          const large = endAngle - startAngle > Math.PI ? 1 : 0;
          return <path key={i} d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`} fill={colors[i % colors.length]} stroke="white" strokeWidth="2" />;
        })}
        {data.labels.map((l, i) => (
          <text key={i} x={160} y={20 + i * 14} fontSize="9" fill="#64748b">■ {l}</text>
        ))}
      </svg>
    );
  };

  const renderArea = () => {
    const w = 320, h = 180, pad = 20;
    const points = data.labels.map((_, i) => (i / Math.max(data.labels.length - 1, 1)) * (w - pad * 2) + pad);
    return (
      <svg viewBox={`0 0 ${w} ${h + 30}`} className="h-full w-full p-4">
        {data.series.map((s, si) => {
          const pts = s.values.map((v, i) => `${points[i]},${h - pad - (v / maxValue) * (h - pad * 2)}`).join(' ');
          return <polygon key={si} points={`${pad},${h - pad} ${pts} ${points[points.length - 1]},${h - pad}`} fill={colors[si % colors.length]} fillOpacity="0.3" stroke={colors[si % colors.length]} strokeWidth="2" />;
        })}
        {data.labels.map((l, i) => <text key={i} x={points[i]} y={h + 15} textAnchor="middle" fontSize="9" fill="#64748b">{l}</text>)}
      </svg>
    );
  };

  const renderScatter = () => {
    const w = 320, h = 200, pad = 20;
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full p-4">
        {data.series.map((s, si) =>
          s.values.map((v, i) => {
            const x = (i / Math.max(s.values.length - 1, 1)) * (w - pad * 2) + pad;
            const y = h - pad - (v / maxValue) * (h - pad * 2);
            return <circle key={`${si}-${i}`} cx={x} cy={y} r="4" fill={colors[si % colors.length]} fillOpacity="0.7" />;
          })
        )}
      </svg>
    );
  };

  const renderRadar = () => {
    const cx = 110, cy = 110, r = 80;
    const n = data.labels.length;
    const angles = data.labels.map((_, i) => (i / n) * 2 * Math.PI - Math.PI / 2);
    return (
      <svg viewBox="0 0 220 220" className="h-full w-full p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <polygon key={i} points={angles.map((a) => `${cx + (r * (i + 1) / 4) * Math.cos(a)},${cy + (r * (i + 1) / 4) * Math.sin(a)}`).join(' ')} fill="none" stroke="#e2e8f0" />
        ))}
        {data.series.map((s, si) => (
          <polygon key={si} points={s.values.map((v, i) => `${cx + (v / maxValue) * r * Math.cos(angles[i])},${cy + (v / maxValue) * r * Math.sin(angles[i])}`).join(' ')} fill={colors[si % colors.length]} fillOpacity="0.2" stroke={colors[si % colors.length]} strokeWidth="2" />
        ))}
        {data.labels.map((l, i) => <text key={i} x={cx + r * 1.15 * Math.cos(angles[i])} y={cy + r * 1.15 * Math.sin(angles[i])} textAnchor="middle" fontSize="9" fill="#64748b">{l}</text>)}
      </svg>
    );
  };

  return (
    <div className="absolute right-4 top-4 z-30 w-80 animate-scale rounded-xl border p-3 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold themed-text">{chart.title}</span>
        <button onClick={onClose} className="rounded p-0.5 themed-hover"><X className="h-4 w-4" /></button>
      </div>
      <div className="h-56 w-full">
        {chart.type === 'bar' && renderBar()}
        {chart.type === 'line' && renderLine()}
        {chart.type === 'pie' && renderPie()}
        {chart.type === 'area' && renderArea()}
        {chart.type === 'scatter' && renderScatter()}
        {chart.type === 'radar' && renderRadar()}
      </div>
      <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
        {data.series.map((s, i) => (
          <span key={i} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />{s.name}</span>
        ))}
      </div>
    </div>
  );
}

function letterToCol(s: string): number {
  let n = 0;
  for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
