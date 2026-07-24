import type { DocTab, FileFolder, AppSettings, ThemeId } from './types';

const TABS_KEY = 'office-docs-v2', FOLDERS_KEY = 'office-folders-v1', RECENT_KEY = 'office-recent-v2', SETTINGS_KEY = 'office-settings-v1', RECYCLE_KEY = 'office-recycle-v1';

export const loadTabs = (): DocTab[] => { try { return JSON.parse(localStorage.getItem(TABS_KEY) || '[]') as DocTab[]; } catch { return []; } };
export const saveTabs = (t: DocTab[]) => { try { localStorage.setItem(TABS_KEY, JSON.stringify(t)); } catch {} };
export const loadFolders = (): FileFolder[] => { try { return JSON.parse(localStorage.getItem(FOLDERS_KEY) || '[]') as FileFolder[]; } catch { return []; } };
export const saveFolders = (f: FileFolder[]) => localStorage.setItem(FOLDERS_KEY, JSON.stringify(f));
export const addRecent = (name: string, id: string) => { const r = loadRecent().filter((x) => x.id !== id); r.unshift({ name, id, ts: Date.now() }); localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, 30))); };
export const loadRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as { name: string; id: string; ts: number }[]; } catch { return []; } };
export const clearRecent = () => localStorage.removeItem(RECENT_KEY);
export const loadSettings = (): AppSettings => { try { const r = localStorage.getItem(SETTINGS_KEY); return r ? { ...defaultSettings(), ...JSON.parse(r) } : defaultSettings(); } catch { return defaultSettings(); } };
export const saveSettings = (s: AppSettings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
const defaultSettings = (): AppSettings => ({ theme: 'light' as ThemeId, autoSave: true, autoSaveInterval: 30, spellCheck: true, showStatusBar: true, defaultFont: 'Calibri', defaultFontSize: 16, language: 'en-US' });
export const moveToRecycle = (tab: DocTab) => { const items = loadRecycle(); items.unshift({ ...tab, deletedAt: Date.now() }); localStorage.setItem(RECYCLE_KEY, JSON.stringify(items.slice(0, 50))); };
export const loadRecycle = () => { try { return JSON.parse(localStorage.getItem(RECYCLE_KEY) || '[]') as (DocTab & { deletedAt: number })[]; } catch { return []; } };
export const restoreFromRecycle = (id: string) => { const items = loadRecycle(); const item = items.find((i) => i.id === id); if (item) { localStorage.setItem(RECYCLE_KEY, JSON.stringify(items.filter((i) => i.id !== id))); return item; } return null; };
export const emptyRecycle = () => localStorage.removeItem(RECYCLE_KEY);
export const deleteFromRecycle = (id: string) => { const items = loadRecycle(); localStorage.setItem(RECYCLE_KEY, JSON.stringify(items.filter((i) => i.id !== id))); };
