import { useState, useCallback, useEffect, useRef } from 'react';
import { FileText, Table as TableIcon, Plus, X, Copy, Pin, Moon, Sun, Download, Upload, Printer, Save, FolderOpen, FilePlus2, Circle, Sparkles, Settings, Search, Folder, Trash2, RotateCcw, Star, Clock, Palette, Chrome as Home, FileStack, PanelLeft, Circle as XCircle, Cloud, CloudOff, Check, Menu } from 'lucide-react';
import type { DocTab, AppModule, WordDocData, SheetDocData, FileFolder, AppSettings, ThemeId } from './lib/types';
import { loadTabs, saveTabs, addRecent, loadRecent, loadFolders, saveFolders, loadSettings, saveSettings, moveToRecycle, loadRecycle, restoreFromRecycle, emptyRecycle, deleteFromRecycle, clearRecent } from './lib/storage';
import { useTheme, THEMES } from './lib/theme';
import { WordModule } from './modules/word/WordModule';
import { ExcelModule } from './modules/excel/ExcelModule';
import { parseImportedFile } from './lib/exportWord';
import { parseSheetFile } from './lib/exportSheet';

function newWordDoc(name?: string): DocTab {
  return {
    id: crypto.randomUUID(), name: name || 'Untitled Document', module: 'word',
    created: Date.now(), modified: Date.now(), pinned: false, folderId: null,
    data: { html: '<h1>Untitled Document</h1><p>Start writing here...</p>', meta: { pageSize: 'A4', orientation: 'portrait', margin: 96, columns: 1, lineHeight: 1.5 }, drawings: [] } as WordDocData,
  };
}
function newSheetDoc(name?: string): DocTab {
  const id = crypto.randomUUID();
  return {
    id: crypto.randomUUID(), name: name || 'Untitled Spreadsheet', module: 'excel',
    created: Date.now(), modified: Date.now(), pinned: false, folderId: null,
    data: { sheets: [{ id, name: 'Sheet1', rows: 100, cols: 26, cells: {}, colWidths: {}, rowHeights: {}, frozenRows: 0, frozenCols: 0 }], activeSheet: id } as SheetDocData,
  };
}

type Panel = 'file' | 'home' | 'recent' | 'recycle' | 'settings' | 'themes' | null;
type Filter = { type: 'all' } | { type: 'pinned' } | { type: 'folder'; id: string } | { type: 'search'; query: string };

export default function App() {
  const [themeId, setThemeId] = useTheme();
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [tabs, setTabs] = useState<DocTab[]>(() => { const l = loadTabs(); return l.length ? l : [newWordDoc()]; });
  const [activeId, setActiveId] = useState(() => tabs[0]?.id || '');
  const [panel, setPanel] = useState<Panel>(null);
  const [recent, setRecent] = useState(() => loadRecent());
  const [folders, setFolders] = useState<FileFolder[]>(() => loadFolders());
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [splash, setSplash] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [filter, setFilter] = useState<Filter>({ type: 'all' });
  const [recycle, setRecycle] = useState(() => loadRecycle());
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768);
  const [updateReady, setUpdateReady] = useState(false);
  const [notif, setNotif] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 2800);
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => { clearTimeout(t); window.removeEventListener('resize', onResize); };
  }, []);

  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setUpdateReady(true); };
    window.addEventListener('beforeinstallprompt', h);
    const on = () => setIsOnline(true), off = () => setIsOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('beforeinstallprompt', h); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    const id = setInterval(() => { if (settings.autoSave) saveTabs(tabs); }, settings.autoSaveInterval * 1000);
    return () => clearInterval(id);
  }, [tabs, settings.autoSave, settings.autoSaveInterval]);

  useEffect(() => { saveTabs(tabs); }, [tabs]);
  useEffect(() => { saveFolders(folders); }, [folders]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => { setSettings((s) => ({ ...s, theme: themeId })); }, [themeId]);

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];
  const showNotif = (m: string) => { setNotif(m); setTimeout(() => setNotif(null), 2500); };

  const updateTab = useCallback((id: string, patch: Partial<DocTab>) => setTabs((p) => p.map((t) => t.id === id ? { ...t, ...patch, modified: Date.now() } : t)), []);
  const updateData = useCallback((id: string, data: WordDocData | SheetDocData) => {
    setTabs((p) => p.map((t) => t.id === id ? { ...t, data, modified: Date.now() } : t));
    setSaving('saving'); setTimeout(() => setSaving('saved'), 300); setTimeout(() => setSaving('idle'), 1800);
  }, []);

  const addTab = (m: AppModule) => {
    const t = m === 'word' ? newWordDoc() : newSheetDoc();
    setTabs((p) => [...p, t]); setActiveId(t.id); setPanel(null); setMobileMenuOpen(false);
    addRecent(t.name, t.id); setRecent(loadRecent());
  };
  const closeTab = (id: string) => {
    const t = tabs.find((x) => x.id === id); if (t) moveToRecycle(t);
    setTabs((p) => { const n = p.filter((x) => x.id !== id); if (!n.length) { const f = newWordDoc(); setActiveId(f.id); return [f]; } if (id === activeId) setActiveId(n[n.length - 1].id); return n; });
    setRecycle(loadRecycle());
  };
  const duplicateTab = (id: string) => {
    const t = tabs.find((x) => x.id === id); if (!t) return;
    const c = { ...t, id: crypto.randomUUID(), name: `${t.name} copy`, pinned: false, created: Date.now(), modified: Date.now(), data: JSON.parse(JSON.stringify(t.data)) };
    setTabs((p) => { const i = p.findIndex((x) => x.id === id); const n = [...p]; n.splice(i + 1, 0, c); return n; });
    setActiveId(c.id); showNotif('Duplicated');
  };
  const togglePin = (id: string) => updateTab(id, { pinned: !tabs.find((x) => x.id === id)?.pinned });
  const startRename = (id: string) => { setRenaming(id); setRenameVal(tabs.find((x) => x.id === id)?.name || ''); };
  const commitRename = () => { if (renaming && renameVal.trim()) updateTab(renaming, { name: renameVal.trim() }); setRenaming(null); };
  const handleImport = () => { fileInputRef.current?.click(); setPanel(null); };
  const onFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try {
        if (f.name.match(/\.(xlsx|xls|csv)$/i)) {
          const sd = await parseSheetFile(f);
          const t = newSheetDoc(f.name.replace(/\.[^.]+$/, '')); t.data = sd;
          setTabs((p) => [...p, t]); setActiveId(t.id);
        } else {
          const r = await parseImportedFile(f);
          if (r.type === 'word') {
            const t = newWordDoc(f.name.replace(/\.[^.]+$/, ''));
            t.data = { html: r.content, meta: { pageSize: 'A4', orientation: 'portrait', margin: 96, columns: 1, lineHeight: 1.5 }, drawings: [] } as WordDocData;
            setTabs((p) => [...p, t]); setActiveId(t.id);
          }
        }
      } catch {}
    }
    showNotif(`Imported ${files.length} file(s)`); setRecent(loadRecent()); e.target.value = '';
  };
  const addFolder = () => { const n = window.prompt('Folder name:', 'New Folder'); if (n) { setFolders((p) => [...p, { id: crypto.randomUUID(), name: n, parentId: null, created: Date.now() }]); showNotif('Folder created'); } };
  const restoreTab = (id: string) => { const item = restoreFromRecycle(id); if (item) { const { deletedAt, ...t } = item; setTabs((p) => [...p, t]); setActiveId(t.id); setRecycle(loadRecycle()); showNotif('Restored'); } };
  const selectTab = (id: string) => { if (tabs.find((t) => t.id === id)) { setActiveId(id); setPanel(null); setMobileMenuOpen(false); } };

  const sortedTabs = [...tabs].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const sidebarProps = { tabs, recent, folders, recycle, filter, setFilter, setPanel, panel, onAddTab: addTab, onAddFolder: addFolder, onSelect: selectTab, onClearRecent: () => { clearRecent(); setRecent([]); }, onRestore: restoreTab, onEmptyRecycle: () => { emptyRecycle(); setRecycle([]); }, onDeleteRecycle: (id: string) => { deleteFromRecycle(id); setRecycle(loadRecycle()); }, isOnline };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden font-sans" style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      <style>{`*{-webkit-font-smoothing:antialiased}.glass{backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@keyframes slideDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}@keyframes slideLeft{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}@keyframes scaleIn{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}@keyframes glow{0%,100%{box-shadow:0 0 20px rgba(59,130,246,.4)}50%{box-shadow:0 0 40px rgba(59,130,246,.7)}}.animate-fade{animation:fadeIn .25s ease-out}.animate-slide{animation:slideDown .2s ease-out}.animate-slideLeft{animation:slideLeft .2s ease-out}.animate-scale{animation:scaleIn .15s ease-out}.animate-float{animation:float 3s ease-in-out infinite}.animate-glow{animation:glow 2s ease-in-out infinite}::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:var(--scrollbar);border-radius:5px}::selection{background:color-mix(in srgb,var(--accent) 25%,transparent)}.themed-surface{background:var(--bg-surface);border-color:var(--border)}.themed-raised{background:var(--bg-raised);border-color:var(--border)}.themed-text{color:var(--text-primary)}.themed-text-sec{color:var(--text-secondary)}.themed-text-muted{color:var(--text-muted)}.themed-border{border-color:var(--border)}.themed-accent{background:var(--accent);color:var(--accent-text)}.themed-accent-soft{background:var(--bg-accent);color:var(--accent)}.themed-hover:hover{background:var(--bg-muted)}.shadow-sm-themed{box-shadow:var(--shadow)}.shadow-lg-themed{box-shadow:var(--shadow-lg)}`}</style>

      {splash && <SplashScreen />}

      <header className="glass flex h-12 flex-shrink-0 items-center gap-1.5 border-b px-2 sm:px-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <button onClick={() => isMobile ? setMobileMenuOpen(!mobileMenuOpen) : setSidebarOpen(!sidebarOpen)} className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover">
          {isMobile ? <Menu className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
        </button>
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg text-white shadow-md" style={{ background: 'var(--accent)' }}><Sparkles className="h-4 w-4" /></div>
          <span className="hidden text-sm font-semibold tracking-tight themed-text sm:inline">Office Suite</span>
        </div>
        <button onClick={() => setPanel(panel === 'file' ? null : 'file')} className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all ${panel === 'file' ? 'themed-accent-soft' : 'themed-text-sec themed-hover'}`}>File</button>
        <button onClick={() => setPanel(panel === 'home' ? null : 'home')} className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all ${panel === 'home' ? 'themed-accent-soft' : 'themed-text-sec themed-hover'}`}>Home</button>
        <div className="ml-auto flex items-center gap-0.5">
          {updateReady && <button onClick={() => window.location.reload()} className="hidden sm:flex items-center gap-1 rounded-lg bg-emerald-500 px-2 py-1 text-xs font-medium text-white animate-pulse"><Download className="h-3 w-3" />Update</button>}
          <button onClick={() => addTab('word')} title="New Doc" className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover"><FileText className="h-4 w-4" /></button>
          <button onClick={() => addTab('excel')} title="New Sheet" className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover"><TableIcon className="h-4 w-4" /></button>
          <div className="hidden sm:block mx-1 h-5 w-px" style={{ background: 'var(--border)' }} />
          <span className="hidden sm:flex items-center gap-1 text-xs themed-text-muted">{saving === 'saving' ? <><Circle className="h-2 w-2 animate-pulse" style={{ fill: 'var(--accent)', color: 'var(--accent)' }} />Saving</> : saving === 'saved' ? <><Check className="h-3 w-3 text-emerald-500" />Saved</> : null}</span>
          <span className="flex sm:hidden items-center gap-1 text-xs themed-text-muted">{saving === 'saving' ? <Circle className="h-2 w-2 animate-pulse" style={{ fill: 'var(--accent)', color: 'var(--accent)' }} /> : saving === 'saved' ? <Check className="h-3 w-3 text-emerald-500" /> : null}</span>
          <button onClick={() => setIsOnline(!isOnline)} title={isOnline ? 'Online' : 'Offline'} className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover">{isOnline ? <Cloud className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}</button>
          <button onClick={() => setPanel(panel === 'themes' ? null : 'themes')} title="Themes" className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover"><Palette className="h-4 w-4" /></button>
          <button onClick={() => setThemeId(themeId === 'dark' ? 'light' : 'dark')} title="Dark" className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover">{themeId === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <button onClick={() => setPanel(panel === 'settings' ? null : 'settings')} title="Settings" className="flex h-8 w-8 items-center justify-center rounded-lg themed-text-muted themed-hover"><Settings className="h-4 w-4" /></button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {mobileMenuOpen && isMobile && (
          <div className="fixed inset-0 z-50 flex md:hidden" onClick={() => setMobileMenuOpen(false)}>
            <div className="w-72 flex-shrink-0 overflow-y-auto border-r animate-slideLeft" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
              <SidebarContent {...sidebarProps} />
            </div>
            <div className="flex-1 bg-black/30" />
          </div>
        )}

        {sidebarOpen && !isMobile && (
          <aside className="flex w-56 flex-shrink-0 flex-col border-r overflow-y-auto" style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}>
            <SidebarContent {...sidebarProps} />
          </aside>
        )}

        {panel && !isMobile && (
          <div className="flex w-64 flex-shrink-0 flex-col border-r overflow-hidden animate-slideLeft" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between border-b px-4 py-3 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
              <h2 className="text-base font-semibold themed-text">{panelTitle(panel)}</h2>
              <button onClick={() => setPanel(null)} className="rounded-lg p-1 themed-hover"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <PanelContent panel={panel} activeTab={activeTab} addTab={addTab} handleImport={handleImport} saveTabs={saveTabs} tabs={tabs} showNotif={showNotif} duplicateTab={duplicateTab} startRename={startRename} closeTab={closeTab} setPanel={setPanel} recent={recent} selectTab={selectTab} setRecent={setRecent} recycle={recycle} restoreTab={restoreTab} setRecycle={setRecycle} settings={settings} setSettings={setSettings} themeId={themeId} setThemeId={setThemeId} />
            </div>
          </div>
        )}

        {panel && isMobile && (
          <div className="fixed inset-0 z-40 md:hidden" onClick={() => setPanel(null)}>
            <div className="absolute inset-0 bg-black/30" />
            <div className="absolute left-0 top-0 h-full w-72 overflow-y-auto border-r animate-slideLeft" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                <h2 className="text-base font-semibold themed-text">{panelTitle(panel)}</h2>
                <button onClick={() => setPanel(null)} className="rounded-lg p-1 themed-hover"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-3">
                <PanelContent panel={panel} activeTab={activeTab} addTab={addTab} handleImport={handleImport} saveTabs={saveTabs} tabs={tabs} showNotif={showNotif} duplicateTab={duplicateTab} startRename={startRename} closeTab={closeTab} setPanel={setPanel} recent={recent} selectTab={selectTab} setRecent={setRecent} recycle={recycle} restoreTab={restoreTab} setRecycle={setRecycle} settings={settings} setSettings={setSettings} themeId={themeId} setThemeId={setThemeId} />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="glass flex h-9 flex-shrink-0 items-center gap-1 overflow-x-auto border-b px-2" style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}>
            {sortedTabs.map((tab) => (
              <div key={tab.id} onClick={() => setActiveId(tab.id)} className={`group flex h-7 cursor-pointer flex-shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all ${tab.id === activeId ? 'themed-text shadow-sm-themed' : 'themed-text-muted themed-hover'}`} style={{ background: tab.id === activeId ? 'var(--tab-active)' : 'transparent' }}>
                {tab.module === 'word' ? <FileText className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} /> : <TableIcon className="h-3.5 w-3.5 text-emerald-500" />}
                {renaming === tab.id ? <input autoFocus value={renameVal} onChange={(e) => setRenameVal(e.target.value)} onBlur={commitRename} onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenaming(null); }} className="w-20 rounded border px-1 text-xs outline-none themed-text" style={{ borderColor: 'var(--accent)', background: 'var(--bg-surface)' }} onClick={(e) => e.stopPropagation()} /> : <span onDoubleClick={(e) => { e.stopPropagation(); startRename(tab.id); }} className="max-w-[80px] sm:max-w-[140px] truncate">{tab.pinned && <Pin className="mr-1 inline h-3 w-3" style={{ color: 'var(--accent)' }} />}{tab.name}</span>}
                <div className="flex items-center opacity-0 transition-opacity group-hover:opacity-100">
                  <button onClick={(e) => { e.stopPropagation(); duplicateTab(tab.id); }} title="Duplicate" className="rounded p-0.5 themed-hover"><Copy className="h-3 w-3" /></button>
                  <button onClick={(e) => { e.stopPropagation(); togglePin(tab.id); }} title="Pin" className="rounded p-0.5 themed-hover"><Pin className="h-3 w-3" /></button>
                  <button onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }} title="Close" className="rounded p-0.5 hover:bg-rose-200/60 hover:text-rose-600"><X className="h-3 w-3" /></button>
                </div>
              </div>
            ))}
            <button onClick={() => addTab(activeTab?.module || 'word')} className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg themed-text-muted themed-hover"><Plus className="h-4 w-4" /></button>
          </div>
          <div className="relative flex-1 overflow-hidden">
            {activeTab && (activeTab.module === 'word' ? <WordModule tab={activeTab} onDataChange={(d) => updateData(activeTab.id, d)} /> : <ExcelModule tab={activeTab} onDataChange={(d) => updateData(activeTab.id, d)} />)}
          </div>
        </div>
      </div>

      <input ref={fileInputRef} type="file" className="hidden" onChange={onFileSelected} accept=".txt,.html,.htm,.md,.json,.csv,.xlsx,.xls" multiple />
      {notif && <div className="fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 animate-fade rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg" style={{ background: 'var(--accent)' }}>{notif}</div>}
    </div>
  );
}

function SplashScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden" style={{ background: 'linear-gradient(135deg,#0a0e27,#1a1a3e 40%,#0d1b2a)' }}>
      <div className="absolute left-1/4 top-1/4 h-96 w-96 rounded-full opacity-20 blur-3xl animate-float" style={{ background: 'radial-gradient(circle,#3b82f6,transparent)' }} />
      <div className="absolute right-1/4 bottom-1/4 h-96 w-96 rounded-full opacity-20 blur-3xl animate-float" style={{ background: 'radial-gradient(circle,#10b981,transparent)', animationDelay: '1s' }} />
      <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="relative flex flex-col items-center gap-8 px-4">
        <div className="flex gap-4 animate-scale">
          <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-2xl animate-glow"><FileText className="h-8 w-8 sm:h-10 sm:w-10 text-white" /><div className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-slate-900" /></div>
          <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-2xl animate-glow" style={{ animationDelay: '.5s' }}><TableIcon className="h-8 w-8 sm:h-10 sm:w-10 text-white" /></div>
        </div>
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-light tracking-wider text-white">Office Suite</h1>
          <p className="mt-2 text-xs sm:text-sm font-light tracking-wide text-blue-300/70">Professional Document & Spreadsheet Editor</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 text-xs text-slate-400">{['Word', 'Excel', 'PDF', 'Charts', 'Draw', 'PWA'].map((f, i) => <span key={f} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-sm animate-fade" style={{ animationDelay: `${.3 + i * .1}s`, animationFillMode: 'backwards' }}>{f}</span>)}</div>
        <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-500 to-emerald-500" style={{ animation: 'shimmer 1.8s ease-in-out infinite', backgroundSize: '200% 100%' }} /></div>
      </div>
      <div className="absolute bottom-8 text-[10px] tracking-widest text-slate-600">PREMIUM EDITION</div>
    </div>
  );
}

function panelTitle(p: Panel) { return ({ file: 'File', home: 'Home', recent: 'Recent', recycle: 'Recycle Bin', settings: 'Settings', themes: 'Themes' } as any)[p as string] || ''; }

function PanelContent(props: any) {
  const { panel, activeTab, addTab, handleImport, saveTabs, tabs, showNotif, duplicateTab, startRename, closeTab, setPanel, recent, selectTab, setRecent, recycle, restoreTab, setRecycle, settings, setSettings, themeId, setThemeId } = props;
  if (panel === 'file') return <FilePanel tab={activeTab} onNew={addTab} onImport={handleImport} onSave={() => { saveTabs(tabs); showNotif('Saved'); }} onExport={() => { window.dispatchEvent(new CustomEvent('export-trigger')); setPanel(null); }} onPrint={() => { window.dispatchEvent(new CustomEvent('print-trigger')); setPanel(null); }} onDuplicate={() => duplicateTab(activeTab.id)} onRename={() => { startRename(activeTab.id); setPanel(null); }} onClose={() => { closeTab(activeTab.id); setPanel(null); }} />;
  if (panel === 'home') return <HomePanel tabs={tabs} recent={recent} onSelect={selectTab} onNew={addTab} />;
  if (panel === 'recent') return <RecentPanel recent={recent} tabs={tabs} onSelect={selectTab} onClear={() => { clearRecent(); setRecent([]); showNotif('Cleared'); }} />;
  if (panel === 'recycle') return <RecyclePanel items={recycle} onRestore={restoreTab} onDelete={(id: string) => { deleteFromRecycle(id); setRecycle(loadRecycle()); }} onEmpty={() => { emptyRecycle(); setRecycle([]); showNotif('Emptied'); }} />;
  if (panel === 'settings') return <SettingsPanel settings={settings} onChange={(p: any) => setSettings((s: AppSettings) => ({ ...s, ...p }))} />;
  if (panel === 'themes') return <ThemesPanel current={themeId} onSelect={setThemeId} />;
  return null;
}

function SidebarContent({ tabs, recent, folders, recycle, filter, setFilter, setPanel, panel, onAddTab, onAddFolder, onSelect, isOnline }: any) {
  const visibleTabs = (() => {
    if (filter.type === 'pinned') return tabs.filter((t: DocTab) => t.pinned);
    if (filter.type === 'folder') return tabs.filter((t: DocTab) => t.folderId === filter.id);
    if (filter.type === 'search') return tabs.filter((t: DocTab) => t.name.toLowerCase().includes(filter.query.toLowerCase()));
    return [];
  })();
  return (
    <>
      <div className="p-2">
        <div className="relative mb-2"><Search className="absolute left-2.5 top-2.5 h-4 w-4 themed-text-muted" /><input value={filter.type === 'search' ? filter.query : ''} onChange={(e) => setFilter(e.target.value ? { type: 'search', query: e.target.value } : { type: 'all' })} placeholder="Search..." className="w-full rounded-lg border py-2 pl-8 pr-3 text-sm outline-none themed-text themed-border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }} /></div>
      </div>
      <nav className="flex flex-col gap-0.5 px-2">
        <SidebarItem icon={<Home className="h-4 w-4" />} label="Home" active={panel === 'home'} onClick={() => setPanel(panel === 'home' ? null : 'home')} />
        <SidebarItem icon={<Clock className="h-4 w-4" />} label="Recent" badge={recent.length} active={panel === 'recent'} onClick={() => setPanel(panel === 'recent' ? null : 'recent')} />
        <SidebarItem icon={<FileStack className="h-4 w-4" />} label="All Files" badge={tabs.length} active={filter.type === 'all' && !panel} onClick={() => { setFilter({ type: 'all' }); setPanel(null); }} />
        <SidebarItem icon={<Star className="h-4 w-4" />} label="Pinned" badge={tabs.filter((t: DocTab) => t.pinned).length} active={filter.type === 'pinned'} onClick={() => { setFilter({ type: 'pinned' }); setPanel(null); }} />
        <SidebarItem icon={<Trash2 className="h-4 w-4" />} label="Recycle" badge={recycle.length} active={panel === 'recycle'} onClick={() => setPanel(panel === 'recycle' ? null : 'recycle')} />
      </nav>
      <div className="mt-3 flex items-center justify-between px-3 py-1"><span className="text-xs font-semibold uppercase themed-text-muted">Folders</span><button onClick={onAddFolder} className="rounded p-0.5 themed-text-muted themed-hover"><Plus className="h-3.5 w-3.5" /></button></div>
      <div className="flex flex-col gap-0.5 px-2">{folders.length === 0 && <span className="px-2 py-1 text-xs themed-text-muted">No folders</span>}{folders.map((f: FileFolder) => <SidebarItem key={f.id} icon={<Folder className="h-4 w-4" />} label={f.name} active={filter.type === 'folder' && filter.id === f.id} onClick={() => { setFilter({ type: 'folder', id: f.id }); setPanel(null); }} />)}</div>
      {visibleTabs.length > 0 && <div className="mt-3 px-2"><div className="mb-1 px-1 text-[10px] font-bold uppercase themed-text-muted">{filter.type === 'pinned' ? 'Pinned' : filter.type === 'search' ? 'Search' : 'Files'}</div>{visibleTabs.map((t: DocTab) => <button key={t.id} onClick={() => onSelect(t.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm themed-text themed-hover">{t.module === 'word' ? <FileText className="h-3.5 w-3.5 text-blue-500" /> : <TableIcon className="h-3.5 w-3.5 text-emerald-500" />}<span className="flex-1 truncate text-left text-xs">{t.name}</span>{t.pinned && <Pin className="h-3 w-3" style={{ color: 'var(--accent)' }} />}</button>)}</div>}
      <div className="mt-auto p-3 text-[10px] themed-text-muted"><div className="flex items-center gap-1"><span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />{isOnline ? 'Online' : 'Offline'} - PWA</div></div>
    </>
  );
}

function SidebarItem({ icon, label, badge, active, onClick }: any) {
  return <button onClick={onClick} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all ${active ? 'themed-accent-soft' : 'themed-text-sec themed-hover'}`}>{icon}<span className="flex-1 text-left">{label}</span>{badge > 0 && <span className="rounded-full px-1.5 text-[10px] themed-text-muted" style={{ background: 'var(--bg-muted)' }}>{badge}</span>}</button>;
}

function PanelButton({ icon, label, shortcut, onClick, danger }: any) {
  return <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all themed-hover ${danger ? 'text-rose-500 hover:bg-rose-500/10' : 'themed-text'}`}><span className="themed-text-muted">{icon}</span><span className="flex-1 text-left">{label}</span>{shortcut && <span className="text-[10px] themed-text-muted">{shortcut}</span>}</button>;
}

function FilePanel({ tab, onNew, onImport, onSave, onExport, onPrint, onDuplicate, onRename, onClose }: any) {
  return <div className="flex flex-col gap-0.5">
    <div className="mb-2 rounded-xl p-3 themed-raised border" style={{ borderColor: 'var(--border)' }}><div className="text-xs themed-text-muted">Current File</div><div className="mt-1 flex items-center gap-2">{tab.module === 'word' ? <FileText className="h-5 w-5 text-blue-500" /> : <TableIcon className="h-5 w-5 text-emerald-500" />}<span className="font-semibold themed-text truncate">{tab.name}</span></div></div>
    <div className="px-1 py-1 text-[10px] font-bold uppercase themed-text-muted">New</div>
    <PanelButton icon={<FilePlus2 className="h-4 w-4" />} label="New Document" onClick={() => onNew('word')} />
    <PanelButton icon={<TableIcon className="h-4 w-4" />} label="New Spreadsheet" onClick={() => onNew('excel')} />
    <div className="my-1 h-px" style={{ background: 'var(--border)' }} />
    <div className="px-1 py-1 text-[10px] font-bold uppercase themed-text-muted">Open</div>
    <PanelButton icon={<FolderOpen className="h-4 w-4" />} label="Open / Import" onClick={onImport} />
    <div className="my-1 h-px" style={{ background: 'var(--border)' }} />
    <div className="px-1 py-1 text-[10px] font-bold uppercase themed-text-muted">Save</div>
    <PanelButton icon={<Save className="h-4 w-4" />} label="Save" shortcut="Ctrl+S" onClick={onSave} />
    <PanelButton icon={<Download className="h-4 w-4" />} label="Export As..." shortcut="Ctrl+E" onClick={onExport} />
    <div className="my-1 h-px" style={{ background: 'var(--border)' }} />
    <div className="px-1 py-1 text-[10px] font-bold uppercase themed-text-muted">Document</div>
    <PanelButton icon={<Copy className="h-4 w-4" />} label="Duplicate" onClick={onDuplicate} />
    <PanelButton icon={<FileText className="h-4 w-4" />} label="Rename" onClick={onRename} />
    <PanelButton icon={<Printer className="h-4 w-4" />} label="Print" onClick={onPrint} />
    <PanelButton icon={<XCircle className="h-4 w-4" />} label="Close" onClick={onClose} danger />
  </div>;
}

function HomePanel({ tabs, recent, onSelect, onNew }: any) {
  const pinned = tabs.filter((t: DocTab) => t.pinned);
  return <div className="flex flex-col gap-3">
    <div className="grid grid-cols-2 gap-2">
      <button onClick={() => onNew('word')} className="flex flex-col items-center gap-2 rounded-xl border p-4 themed-hover themed-border" style={{ background: 'var(--bg-raised)' }}><FileText className="h-8 w-8 text-blue-500" /><span className="text-sm font-medium themed-text">New Doc</span></button>
      <button onClick={() => onNew('excel')} className="flex flex-col items-center gap-2 rounded-xl border p-4 themed-hover themed-border" style={{ background: 'var(--bg-raised)' }}><TableIcon className="h-8 w-8 text-emerald-500" /><span className="text-sm font-medium themed-text">New Sheet</span></button>
    </div>
    {pinned.length > 0 && <div><div className="mb-1 px-1 text-[10px] font-bold uppercase themed-text-muted">Pinned</div>{pinned.map((t: DocTab) => <button key={t.id} onClick={() => onSelect(t.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm themed-text themed-hover">{t.module === 'word' ? <FileText className="h-4 w-4 text-blue-500" /> : <TableIcon className="h-4 w-4 text-emerald-500" />}<span className="flex-1 truncate text-left">{t.name}</span></button>)}</div>}
    <div><div className="mb-1 px-1 text-[10px] font-bold uppercase themed-text-muted">Recent</div>{recent.length === 0 ? <div className="px-2 py-3 text-sm themed-text-muted">No recent files</div> : recent.slice(0, 10).map((r: any) => <button key={r.id} onClick={() => onSelect(r.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm themed-text themed-hover"><Clock className="h-4 w-4 themed-text-muted" /><span className="flex-1 truncate text-left">{r.name}</span></button>)}</div>
  </div>;
}

function RecentPanel({ recent, tabs, onSelect, onClear }: any) {
  return <div className="flex flex-col gap-1">{recent.length === 0 ? <div className="py-8 text-center text-sm themed-text-muted">No recent files</div> : recent.map((r: any) => { const ex = tabs.find((t: DocTab) => t.id === r.id); return <button key={r.id} onClick={() => onSelect(r.id)} disabled={!ex} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm themed-text themed-hover ${!ex ? 'opacity-40' : ''}`}><Clock className="h-4 w-4 themed-text-muted" /><div className="flex-1 text-left"><div className="truncate">{r.name}</div><div className="text-[10px] themed-text-muted">{new Date(r.ts).toLocaleString()}{!ex && ' - Closed'}</div></div></button>; })}{recent.length > 0 && <button onClick={onClear} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-500 themed-hover"><Trash2 className="h-4 w-4" />Clear</button>}</div>;
}

function RecyclePanel({ items, onRestore, onDelete, onEmpty }: any) {
  return <div className="flex flex-col gap-1">{items.length === 0 ? <div className="py-8 text-center text-sm themed-text-muted">Empty</div> : items.map((i: any) => <div key={i.id} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm themed-text themed-hover">{i.module === 'word' ? <FileText className="h-4 w-4 text-blue-500" /> : <TableIcon className="h-4 w-4 text-emerald-500" />}<div className="flex-1 truncate"><div>{i.name}</div><div className="text-[10px] themed-text-muted">{new Date(i.deletedAt).toLocaleString()}</div></div><button onClick={() => onRestore(i.id)} className="rounded p-1 themed-hover"><RotateCcw className="h-3.5 w-3.5" /></button><button onClick={() => onDelete(i.id)} className="rounded p-1 hover:bg-rose-200/60"><Trash2 className="h-3.5 w-3.5 text-rose-500" /></button></div>)}{items.length > 0 && <button onClick={onEmpty} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-500 themed-hover"><Trash2 className="h-4 w-4" />Empty Bin</button>}</div>;
}

function SettingsPanel({ settings, onChange }: any) {
  return <div className="flex flex-col gap-4">
    <SettingRow label="Auto Save" desc="Save automatically"><Toggle on={settings.autoSave} onToggle={() => onChange({ autoSave: !settings.autoSave })} /></SettingRow>
    <SettingRow label="Interval" desc="Save frequency"><select value={settings.autoSaveInterval} onChange={(e) => onChange({ autoSaveInterval: parseInt(e.target.value) })} className="rounded-lg border px-2 py-1 text-sm themed-text themed-border" style={{ background: 'var(--bg-surface)' }}>{[10, 15, 30, 60].map((s) => <option key={s} value={s}>{s}s</option>)}</select></SettingRow>
    <SettingRow label="Spell Check" desc="Check spelling"><Toggle on={settings.spellCheck} onToggle={() => onChange({ spellCheck: !settings.spellCheck })} /></SettingRow>
    <SettingRow label="Status Bar" desc="Bottom bar"><Toggle on={settings.showStatusBar} onToggle={() => onChange({ showStatusBar: !settings.showStatusBar })} /></SettingRow>
    <SettingRow label="Font" desc="Default font"><select value={settings.defaultFont} onChange={(e) => onChange({ defaultFont: e.target.value })} className="rounded-lg border px-2 py-1 text-sm themed-text themed-border" style={{ background: 'var(--bg-surface)' }}>{['Calibri', 'Arial', 'Times New Roman', 'Georgia'].map((f) => <option key={f} value={f}>{f}</option>)}</select></SettingRow>
    <SettingRow label="Language" desc="Editor language"><select value={settings.language} onChange={(e) => onChange({ language: e.target.value })} className="rounded-lg border px-2 py-1 text-sm themed-text themed-border" style={{ background: 'var(--bg-surface)' }}>{['en-US', 'es-ES', 'fr-FR', 'de-DE', 'ja-JP', 'zh-CN'].map((l) => <option key={l} value={l}>{l}</option>)}</select></SettingRow>
  </div>;
}
function SettingRow({ label, desc, children }: any) { return <div className="flex items-center justify-between gap-3"><div><div className="text-sm font-medium themed-text">{label}</div><div className="text-[11px] themed-text-muted">{desc}</div></div>{children}</div>; }
function Toggle({ on, onToggle }: any) { return <button onClick={onToggle} className="relative h-6 w-11 rounded-full transition-all" style={{ background: on ? 'var(--accent)' : 'var(--bg-muted)' }}><span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: on ? '22px' : '2px' }} /></button>; }

function ThemesPanel({ current, onSelect }: any) {
  return <div className="grid grid-cols-1 gap-2">{THEMES.map((t) => <button key={t.id} onClick={() => onSelect(t.id)} className={`flex items-center gap-3 rounded-xl border p-3 transition-all themed-border ${current === t.id ? 'ring-2' : 'themed-hover'}`} style={{ background: 'var(--bg-raised)', '--tw-ring-color': 'var(--accent)' } as any}><div className="flex gap-1">{t.preview.map((c, i) => <div key={i} className="h-7 w-7 rounded-lg border" style={{ background: c, borderColor: 'var(--border)' }} />)}</div><div className="flex-1 text-left"><div className="text-sm font-medium themed-text">{t.name}</div><div className="text-[11px] themed-text-muted">{t.description}</div></div>{current === t.id && <Check className="h-4 w-4" style={{ color: 'var(--accent)' }} />}</button>)}</div>;
}
