import type { SheetData, CellData } from './types';

export function colToLetter(c: number): string { let r = ''; while (c > 0) { const m = (c - 1) % 26; r = String.fromCharCode(65 + m) + r; c = Math.floor((c - 1) / 26); } return r; }
export function letterToCol(s: string): number { let r = 0; for (let i = 0; i < s.length; i++) r = r * 26 + (s.charCodeAt(i) - 64); return r; }
export function addr(r: number, c: number): string { return `${colToLetter(c)}${r}`; }

const ERRORS = new Set(['#DIV/0!', '#N/A', '#REF!', '#CIRC!', '#VALUE!', '#ERROR!']);

export function computeCellDisplay(value: any, style?: CellData['style']): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number') {
    if (style?.numberFormat) {
      const fmt = style.numberFormat;
      if (fmt.includes('%')) return (value * 100).toFixed(0) + '%';
      if (fmt.includes('$')) return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (fmt === '0.00') return value.toFixed(2);
    }
    return String(value);
  }
  return String(value);
}

type Ctx = { cells: Record<string, CellData>; sheets: SheetData[]; visiting: Set<string>; cache: Map<string, any>; };

export function computeSheet(sheet: SheetData, allSheets: SheetData[]): Record<string, any> {
  const ctx: Ctx = { cells: sheet.cells, sheets: allSheets, visiting: new Set(), cache: new Map() };
  const result: Record<string, any> = {};
  for (const key in sheet.cells) { result[key] = computeCell(key, ctx); }
  return result;
}

function computeCell(key: string, ctx: Ctx): any {
  if (ctx.cache.has(key)) return ctx.cache.get(key);
  const cell = ctx.cells[key];
  if (!cell) return '';
  const raw = cell.v;
  if (!raw || !raw.startsWith('=')) { const n = Number(raw); return raw !== '' && !isNaN(n) ? n : raw; }
  if (ctx.visiting.has(key)) { ctx.cache.set(key, '#CIRC!'); return '#CIRC!'; }
  ctx.visiting.add(key);
  try {
    const val = evalFormula(raw.slice(1), ctx);
    ctx.cache.set(key, val);
    ctx.visiting.delete(key);
    return val;
  } catch (e) {
    ctx.visiting.delete(key);
    return '#ERROR!';
  }
}

function evalFormula(expr: string, ctx: Ctx): any {
  const tokens = tokenize(expr);
  const parser = new Parser(tokens, ctx);
  return parser.parseExpr();
}

function tokenize(s: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (s[i] === ' ') { i++; continue; }
    if (s[i] === '"') { let j = i + 1, str = ''; while (j < s.length && s[j] !== '"') str += s[j++]; tokens.push({ t: 'str', v: str }); i = j + 1; continue; }
    if (/[0-9.]/.test(c)) { let j = i, num = ''; while (j < s.length && /[0-9.]/.test(s[j])) num += s[j++]; tokens.push({ t: 'num', v: parseFloat(num) }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) {
      let j = i, ident = '';
      while (j < s.length && /[A-Za-z0-9_!:.]/.test(s[j])) ident += s[j++];
      if (s[j] === '(') tokens.push({ t: 'func', v: ident.toUpperCase() });
      else tokens.push({ t: 'ref', v: ident.toUpperCase() });
      i = j; continue;
    }
    if (c === '=' || c === '<' || c === '>' || c === '!') { let op = c; if (s[i + 1] === '=') op += s[++i]; if (c === '<' && s[i + 1] === '>') { op = '<>'; i++; } tokens.push({ t: 'op', v: op }); i++; continue; }
    if ('+-*/^&(),:'.includes(c)) { tokens.push({ t: c === ',' || c === ':' ? 'sep' : 'op', v: c }); i++; continue; }
    i++;
  }
  return tokens;
}

type Token = { t: string; v: any };

class Parser {
  pos = 0;
  constructor(public tokens: Token[], public ctx: Ctx) {}
  peek() { return this.tokens[this.pos]; }
  next() { return this.tokens[this.pos++]; }

  parseExpr(): any { return this.parseCompare(); }
  parseCompare(): any { let l = this.parseConcat(); while (this.peek()?.t === 'op' && ['=','<','>','<=','>=','<>'].includes(this.peek().v)) { const op = this.next().v; const r = this.parseConcat(); l = cmp(op, l, r); } return l; }
  parseConcat(): any { let l = this.parseAdd(); while (this.peek()?.t === 'op' && this.peek().v === '&') { this.next(); l = toStr(l) + toStr(this.parseAdd()); } return l; }
  parseAdd(): any { let l = this.parseMul(); while (this.peek()?.t === 'op' && (this.peek().v === '+' || this.peek().v === '-')) { const op = this.next().v; const r = this.parseMul(); l = op === '+' ? toNum(l) + toNum(r) : toNum(l) - toNum(r); } return l; }
  parseMul(): any { let l = this.parsePow(); while (this.peek()?.t === 'op' && (this.peek().v === '*' || this.peek().v === '/')) { const op = this.next().v; const r = this.parsePow(); l = op === '*' ? toNum(l) * toNum(r) : (toNum(r) === 0 ? '#DIV/0!' : toNum(l) / toNum(r)); } return l; }
  parsePow(): any { let l = this.parseUnary(); while (this.peek()?.t === 'op' && this.peek().v === '^') { this.next(); l = Math.pow(toNum(l), toNum(this.parseUnary())); } return l; }
  parseUnary(): any { if (this.peek()?.t === 'op' && this.peek().v === '-') { this.next(); return -toNum(this.parseUnary()); } return this.parsePrimary(); }

  parsePrimary(): any {
    const tok = this.peek();
    if (!tok) return 0;
    if (tok.t === 'num') { this.next(); return tok.v; }
    if (tok.t === 'str') { this.next(); return tok.v; }
    if (tok.t === 'ref') { this.next(); return this.resolveRef(tok.v); }
    if (tok.t === 'func') { return this.parseFunc(); }
    if (tok.t === 'op' && tok.v === '(') { this.next(); const v = this.parseExpr(); if (this.peek()?.v === ')') this.next(); return v; }
    this.next(); return 0;
  }

  parseFunc(): any {
    const name = this.next().v;
    const args: any[] = [];
    if (this.peek()?.v === '(') this.next();
    if (this.peek()?.v === ')') { this.next(); return callFunc(name, [], this.ctx); }
    args.push(this.parseArg());
    while (this.peek()?.t === 'sep' && this.peek().v === ',') { this.next(); args.push(this.parseArg()); }
    if (this.peek()?.v === ')') this.next();
    return callFunc(name, args, this.ctx);
  }

  parseArg(): any {
    if (this.peek()?.t === 'ref') {
      const refTok = this.peek();
      const refVal = refTok.v;
      if (this.tokens[this.pos + 1]?.t === 'sep' && this.tokens[this.pos + 1]?.v === ':') {
        this.next(); this.next();
        const endRef = this.next().v;
        return getRange(refVal, endRef, this.ctx);
      }
    }
    return this.parseExpr();
  }

  resolveRef(ref: string): any {
    if (ref === 'TRUE') return true;
    if (ref === 'FALSE') return false;
    const m = ref.match(/^([A-Z]+)([0-9]+)$/);
    if (!m) return 0;
    const c = letterToCol(m[1]);
    const r = parseInt(m[2]);
    const key = `${r}_${c}`;
    return computeCell(key, this.ctx);
  }
}

function toNum(v: any): number { if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const n = Number(v); return isNaN(n) ? 0 : n; }
function toStr(v: any): string { if (v === null || v === undefined) return ''; return String(v); }
function cmp(op: string, a: any, b: any): boolean { if (op === '=') return a == b; if (op === '<>') return a != b; if (op === '<') return toNum(a) < toNum(b); if (op === '>') return toNum(a) > toNum(b); if (op === '<=') return toNum(a) <= toNum(b); if (op === '>=') return toNum(a) >= toNum(b); return false; }

function getRange(start: string, end: string, ctx: Ctx): any[] {
  const sm = start.match(/^([A-Z]+)([0-9]+)$/);
  const em = end.match(/^([A-Z]+)([0-9]+)$/);
  if (!sm || !em) return [];
  const c1 = letterToCol(sm[1]), r1 = parseInt(sm[2]);
  const c2 = letterToCol(em[1]), r2 = parseInt(em[2]);
  const vals: any[] = [];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) vals.push(computeCell(`${r}_${c}`, ctx));
  return vals;
}

function flatten(args: any[]): any[] { return args.reduce((a, v) => Array.isArray(v) ? [...a, ...v] : [...a, v], []); }
function nums(args: any[]): number[] { return flatten(args).filter((v) => typeof v === 'number'); }

function callFunc(name: string, args: any[], ctx: Ctx): any {
  const a = args;
  switch (name) {
    case 'SUM': return nums(a).reduce((s, n) => s + n, 0);
    case 'AVERAGE': { const ns = nums(a); return ns.length ? ns.reduce((s, n) => s + n, 0) / ns.length : '#DIV/0!'; }
    case 'COUNT': return nums(a).length;
    case 'COUNTA': return flatten(a).filter((v) => v !== '' && v !== null && v !== undefined).length;
    case 'MAX': return Math.max(...nums(a), 0);
    case 'MIN': return Math.min(...nums(a), 0);
    case 'PRODUCT': return nums(a).reduce((p, n) => p * n, 1);
    case 'ABS': return Math.abs(toNum(a[0]));
    case 'ROUND': return Math.round(toNum(a[0]) * Math.pow(10, toNum(a[1]))) / Math.pow(10, toNum(a[1]));
    case 'ROUNDUP': return Math.ceil(toNum(a[0]) * Math.pow(10, toNum(a[1]))) / Math.pow(10, toNum(a[1]));
    case 'ROUNDDOWN': return Math.floor(toNum(a[0]) * Math.pow(10, toNum(a[1]))) / Math.pow(10, toNum(a[1]));
    case 'POWER': return Math.pow(toNum(a[0]), toNum(a[1]));
    case 'SQRT': return Math.sqrt(toNum(a[0]));
    case 'MOD': return toNum(a[0]) % toNum(a[1]);
    case 'INT': return Math.floor(toNum(a[0]));
    case 'CEILING': return Math.ceil(toNum(a[0]));
    case 'FLOOR': return Math.floor(toNum(a[0]));
    case 'EXP': return Math.exp(toNum(a[0]));
    case 'LN': return Math.log(toNum(a[0]));
    case 'LOG': return Math.log(toNum(a[0])) / Math.log(toNum(a[1] || 10));
    case 'LOG10': return Math.log10(toNum(a[0]));
    case 'PI': return Math.PI;
    case 'FACT': { let f = 1; for (let i = 2; i <= toNum(a[0]); i++) f *= i; return f; }
    case 'IF': return a[0] ? a[1] : (a[2] ?? false);
    case 'IFERROR': { return ERRORS.has(String(a[0])) ? a[1] : a[0]; }
    case 'AND': return a.every((v) => v);
    case 'OR': return a.some((v) => v);
    case 'NOT': return !a[0];
    case 'TRUE': return true;
    case 'FALSE': return false;
    case 'LEFT': return toStr(a[0]).slice(0, toNum(a[1] || 1));
    case 'RIGHT': return toStr(a[0]).slice(-toNum(a[1] || 1));
    case 'MID': return toStr(a[0]).slice(toNum(a[1]) - 1, toNum(a[1]) - 1 + toNum(a[2]));
    case 'LEN': return toStr(a[0]).length;
    case 'TRIM': return toStr(a[0]).trim();
    case 'UPPER': return toStr(a[0]).toUpperCase();
    case 'LOWER': return toStr(a[0]).toLowerCase();
    case 'PROPER': return toStr(a[0]).replace(/\b\w/g, (c) => c.toUpperCase());
    case 'SUBSTITUTE': return toStr(a[0]).split(toStr(a[1])).join(toStr(a[2]));
    case 'REPT': return toStr(a[0]).repeat(toNum(a[1]));
    case 'FIND': return toStr(a[0]).indexOf(toStr(a[1])) + 1;
    case 'TEXT': return toStr(a[0]);
    case 'CONCAT': return a.map(toStr).join('');
    case 'TEXTJOIN': return a.slice(1).map(toStr).join(toStr(a[0]));
    case 'TODAY': return new Date().toLocaleDateString();
    case 'NOW': return new Date().toLocaleString();
    case 'YEAR': return new Date(toStr(a[0])).getFullYear();
    case 'MONTH': return new Date(toStr(a[0])).getMonth() + 1;
    case 'DAY': return new Date(toStr(a[0])).getDate();
    case 'WEEKDAY': return new Date(toStr(a[0])).getDay() + 1;
    case 'DATE': return new Date(toNum(a[0]), toNum(a[1]) - 1, toNum(a[2])).toLocaleDateString();
    case 'VLOOKUP': { const arr = Array.isArray(a[0]) ? a[0] : [a[0]]; const key = a[1]; const col = toNum(a[2]); for (const row of arr) { if (Array.isArray(row) && row[0] == key) return row[col - 1] || row[0]; } return '#N/A!'; }
    case 'INDEX': { const arr = Array.isArray(a[0]) ? a[0] : [a[0]]; const i = toNum(a[1]) - 1; return arr[i] ?? '#REF!'; }
    case 'MATCH': { const arr = Array.isArray(a[0]) ? a[0] : [a[0]]; const idx = arr.findIndex((v) => v == a[1]); return idx >= 0 ? idx + 1 : '#N/A!'; }
    case 'MEDIAN': { const ns = nums(a).sort((x, y) => x - y); const m = Math.floor(ns.length / 2); return ns.length ? (ns.length % 2 ? ns[m] : (ns[m - 1] + ns[m]) / 2) : 0; }
    case 'STDEV': { const ns = nums(a); const avg = ns.reduce((s, n) => s + n, 0) / ns.length; return Math.sqrt(ns.reduce((s, n) => s + (n - avg) ** 2, 0) / (ns.length - 1 || 1)); }
    case 'LARGE': { const ns = nums(a).sort((x, y) => y - x); return ns[toNum(a[1]) - 1] || 0; }
    case 'SMALL': { const ns = nums(a).sort((x, y) => x - y); return ns[toNum(a[1]) - 1] || 0; }
    case 'RANK': { const ns = nums([a[1]]); const v = toNum(a[0]); return ns.sort((x, y) => y - x).indexOf(v) + 1; }
    case 'COUNTIF': { const arr = Array.isArray(a[0]) ? a[0] : [a[0]]; const cond = toStr(a[1]); return arr.filter((v) => toStr(v) === cond).length; }
    case 'SUMIF': { const arr = Array.isArray(a[0]) ? a[0] : [a[0]]; const cond = toStr(a[1]); return arr.filter((v) => toStr(v) === cond).reduce((s, n) => s + toNum(n), 0); }
    default: return '#ERROR!';
  }
}
