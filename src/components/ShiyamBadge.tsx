export function ShiyamBadge() {
  return (
    <div className="pointer-events-none absolute bottom-3 right-3 z-30 flex items-center gap-1.5 rounded-full border border-slate-300/50 bg-white/80 px-2.5 py-1 shadow-sm backdrop-blur-sm" style={{ opacity: 0.75 }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
        <circle cx="12" cy="12" r="10" fill="#3b82f6" opacity="0.15" />
        <path d="M8 12.5l2.5 2.5L16 9.5" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[10px] font-medium tracking-wide text-slate-600 select-none">Created by Shiyam S</span>
    </div>
  );
}
