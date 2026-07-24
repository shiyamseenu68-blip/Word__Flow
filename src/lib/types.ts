export type AppModule = 'word' | 'excel';
export type ThemeId = 'light' | 'dark' | 'modern' | 'business' | 'minimal' | 'colorful' | 'midnight' | 'ocean' | 'forest' | 'sunset' | 'rose' | 'slate';

export interface FileFolder { id: string; name: string; parentId: string | null; created: number; }
export interface DocTab { id: string; name: string; module: AppModule; created: number; modified: number; pinned: boolean; folderId?: string | null; data: WordDocData | SheetDocData; }
export type PageSize = 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal' | 'Tabloid' | 'Executive';
export interface WordDocData {
  html: string;
  meta: {
    pageSize: PageSize;
    orientation: 'portrait' | 'landscape';
    margin: number;
    columns: number;
    lineHeight: number;
  };
  drawings?: DrawingStroke[];
}
export interface SheetDocData { sheets: SheetData[]; activeSheet: string; }
export interface SheetData { id: string; name: string; tabColor?: string; rows: number; cols: number; cells: Record<string, CellData>; colWidths: Record<number, number>; rowHeights: Record<number, number>; frozenRows: number; frozenCols: number; }
export interface CellData { v: string; f?: string; style?: CellStyle; }
export interface CellStyle { bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; fontFamily?: string; fontSize?: number; color?: string; bg?: string; wrap?: boolean; numberFormat?: string; border?: { top?: string; right?: string; bottom?: string; left?: string }; }
export interface ChartDef { id: string; type: 'bar' | 'line' | 'pie' | 'area' | 'scatter' | 'radar'; title: string; sheetId: string; range: string; }
export interface AppSettings { theme: ThemeId; autoSave: boolean; autoSaveInterval: number; spellCheck: boolean; showStatusBar: boolean; defaultFont: string; defaultFontSize: number; language: string; }
export interface DrawingStroke { id: string; tool: 'pen' | 'highlighter' | 'eraser'; color: string; width: number; points: { x: number; y: number }[]; }

export const PAGE_DIMENSIONS: Record<PageSize, [number, number]> = {
  A3: [1123, 1587],
  A4: [794, 1123],
  A5: [559, 794],
  Letter: [816, 1056],
  Legal: [816, 1344],
  Tabloid: [794, 1224],
  Executive: [522, 756],
};

export const FONTS = [
  'Calibri', 'Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Garamond',
  'Cambria', 'Courier New', 'Consolas', 'Verdana', 'Trebuchet MS', 'Tahoma',
  'Palatino Linotype', 'Book Antiqua', 'Palatino', 'Lucida Sans Unicode',
  'Lucida Console', 'Comic Sans MS', 'Impact', 'Segoe UI', 'Trebuchet',
  'Brush Script MT', 'Candara', 'Corbel', 'Franklin Gothic Medium',
  'Gill Sans MT', 'Constantia', 'Perpetua', 'Rockwell', 'Bodoni MT',
  'Didot', 'Felix Titling', 'Forte', 'Harlow Solid Italic', 'Jokerman',
  'Kunstler Script', 'Maiandra GD', 'Onyx', 'Papyrus', 'Playbill',
  'Ravie', 'Snap ITC', 'Tw Cen MT', 'Viner Hand ITC', 'Wide Latin',
];

export const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 96, 120, 144];
