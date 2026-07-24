import type { ReactNode, ButtonHTMLAttributes } from 'react';

export function IconBtn({ icon, hint, active, className, ...rest }: { icon: ReactNode; hint?: string; active?: boolean; size?: 'sm' | 'md' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button title={hint} className={`h-8 w-8 flex items-center justify-center rounded-lg transition-all ${active ? 'themed-accent-soft ring-1' : 'themed-text-sec themed-hover'} ${className || ''}`} style={active ? { '--tw-ring-color': 'var(--accent)' } as any : undefined} {...rest}>{icon}</button>;
}

export function RibbonButton({ icon, label, hint, active, className, ...rest }: { icon?: ReactNode; label: string; hint?: string; active?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button title={hint || label} className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-all ${active ? 'themed-accent-soft ring-1' : 'themed-text-sec themed-hover'} ${className || ''}`} style={active ? { '--tw-ring-color': 'var(--accent)' } as any : undefined} {...rest}>{icon}{label}</button>;
}

export function Divider() { return <div className="mx-1 h-8 w-px" style={{ background: 'var(--border)' }} />; }

export function RibbonGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-col items-center gap-1 px-1"><div className="flex items-center gap-0.5">{children}</div><span className="text-[9px] uppercase themed-text-muted">{label}</span></div>;
}

export function RibbonSelect({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} className={`h-8 rounded-lg border px-1.5 text-xs outline-none themed-text themed-border ${className || ''}`} style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}

export function ColorPicker({ onPick }: { onPick: (c: string) => void }) {
  const colors = ['#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#9900ff', '#ff00ff', '#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#5f27cd', '#222222', '#e74c3c', '#f39c12', '#2ecc71', '#3498db', '#9b59b6', '#e84393', '#fd79a8', '#fdcb6e', '#55efc4', '#74b9ff'];
  return <div className="grid grid-cols-10 gap-1 rounded-xl border p-2 shadow-lg-themed themed-border" style={{ background: 'var(--bg-surface)' }}>{colors.map((c) => <button key={c} onClick={() => onPick(c)} className="h-5 w-5 rounded border hover:scale-110 transition-transform" style={{ backgroundColor: c, borderColor: 'var(--border)' }} />)}</div>;
}
