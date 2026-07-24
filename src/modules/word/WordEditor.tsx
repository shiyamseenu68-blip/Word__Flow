import { useRef, useEffect, useCallback } from 'react';
import type { WordDocData, DrawingStroke } from '../../lib/types';
import { PAGE_DIMENSIONS } from '../../lib/types';
import { ShiyamBadge } from '../../components/ShiyamBadge';

interface Props {
  data: WordDocData;
  onChange: (data: WordDocData) => void;
  registerApi: (api: any) => void;
}

export function WordEditor({ data, onChange, registerApi }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const skipNextSync = useRef(false);

  useEffect(() => {
    registerApi({
      exec: (cmd: string, val?: string) => {
        const el = editorRef.current; if (!el) return; el.focus();
        if (cmd === 'insertHTML') document.execCommand('insertHTML', false, val || '');
        else if (cmd === 'formatBlock') document.execCommand('formatBlock', false, val || 'p');
        else if (cmd === 'createLink') { const url = window.prompt('Enter URL:'); if (url) document.execCommand('createLink', false, url); }
        else if (cmd === 'insertImage') document.execCommand('insertImage', false, val);
        else if (cmd === 'fontSize') {
          document.execCommand('fontSize', false, '7');
          el.querySelectorAll('font[size="7"]').forEach((f) => {
            const span = document.createElement('span');
            span.style.fontSize = val || '16px';
            while (f.firstChild) span.appendChild(f.firstChild);
            f.replaceWith(span);
          });
        }
        else document.execCommand(cmd, false, val);
        triggerChange();
      },
      getHTML: () => editorRef.current?.innerHTML || '',
      setHTML: (h: string) => { if (editorRef.current) { editorRef.current.innerHTML = h; triggerChange(); } },
      focus: () => editorRef.current?.focus(),
      ref: editorRef.current,
      pageRef: pageRef.current,
      // Working find: highlights matches in the editor
      find: (query: string): number => {
        const el = editorRef.current; if (!el || !query) return 0;
        // Remove previous highlights
        el.querySelectorAll('mark.find-hl').forEach((m) => {
          const parent = m.parentNode;
          if (parent) { parent.replaceChild(document.createTextNode(m.textContent || ''), m); parent.normalize(); }
        });
        if (!query) return 0;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let count = 0;
        const nodes: Text[] = [];
        let node: Node | null;
        while ((node = walker.nextNode())) {
          if (node.textContent && node.textContent.toLowerCase().includes(query.toLowerCase())) nodes.push(node as Text);
        }
        for (const textNode of nodes) {
          const text = textNode.textContent || '';
          const lower = text.toLowerCase();
          let idx = lower.indexOf(query.toLowerCase());
          const frag = document.createDocumentFragment();
          let lastEnd = 0;
          while (idx >= 0) {
            frag.appendChild(document.createTextNode(text.slice(lastEnd, idx)));
            const mark = document.createElement('mark');
            mark.className = 'find-hl';
            mark.style.backgroundColor = '#fef08a';
            mark.style.color = '#000';
            mark.textContent = text.slice(idx, idx + query.length);
            frag.appendChild(mark);
            count++;
            lastEnd = idx + query.length;
            idx = lower.indexOf(query.toLowerCase(), lastEnd);
          }
          frag.appendChild(document.createTextNode(text.slice(lastEnd)));
          textNode.parentNode?.replaceChild(frag, textNode);
        }
        // Scroll to first match
        const first = el.querySelector('mark.find-hl');
        if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return count;
      },
      // Working replace: replaces all or current match
      replace: (findQuery: string, replaceVal: string, all: boolean): number => {
        const el = editorRef.current; if (!el || !findQuery) return 0;
        let count = 0;
        if (all) {
          // Replace in HTML directly for reliability
          let html = el.innerHTML;
          // Use a temp element to find/replace only text content, not tags
          const temp = document.createElement('div');
          temp.innerHTML = html;
          const walker = document.createTreeWalker(temp, NodeFilter.SHOW_TEXT);
          const textNodes: Text[] = [];
          let node: Node | null;
          while ((node = walker.nextNode())) textNodes.push(node as Text);
          for (const tn of textNodes) {
            const text = tn.textContent || '';
            if (text.toLowerCase().includes(findQuery.toLowerCase())) {
              const newText = text.replace(new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), replaceVal);
              if (text !== newText) { tn.textContent = newText; count++; }
            }
          }
          el.innerHTML = temp.innerHTML;
        } else {
          // Replace first highlighted match
          const mark = el.querySelector('mark.find-hl');
          if (mark) {
            const text = document.createTextNode(replaceVal);
            mark.parentNode?.replaceChild(text, mark);
            count = 1;
          }
        }
        if (count > 0) triggerChange();
        // Re-run find to update highlights
        if (all) el.querySelectorAll('mark.find-hl').forEach((m) => {
          const parent = m.parentNode;
          if (parent) { parent.replaceChild(document.createTextNode(m.textContent || ''), m); parent.normalize(); }
        });
        return count;
      },
      clearFind: () => {
        const el = editorRef.current; if (!el) return;
        el.querySelectorAll('mark.find-hl').forEach((m) => {
          const parent = m.parentNode;
          if (parent) { parent.replaceChild(document.createTextNode(m.textContent || ''), m); parent.normalize(); }
        });
      },
    });
  }, [registerApi]);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== data.html) {
      skipNextSync.current = true;
      editorRef.current.innerHTML = data.html;
    }
  }, []);

  const triggerChange = useCallback(() => {
    if (skipNextSync.current) { skipNextSync.current = false; return; }
    if (editorRef.current) onChange({ ...data, html: editorRef.current.innerHTML });
  }, [data, onChange]);

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/html') || e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, text);
    triggerChange();
  };

  const [pw, ph] = PAGE_DIMENSIONS[data.meta.pageSize];
  const isLandscape = data.meta.orientation === 'landscape';
  const width = isLandscape ? ph : pw;
  const height = isLandscape ? pw : ph;

  return (
    <div className="h-full w-full overflow-auto" style={{ padding: '24px', background: 'var(--editor-bg)' }}>
      <div ref={pageRef} data-page className="mx-auto shadow-lg-themed relative" style={{ width: `${width}px`, minHeight: `${height}px`, padding: `${data.meta.margin}px`, background: 'var(--page-bg)', columnCount: data.meta.columns || 1, columnGap: '24px' }}>
        <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={triggerChange} onPaste={handlePaste} onBlur={triggerChange} className="word-editor outline-none" style={{ minHeight: `${height - data.meta.margin * 2}px`, lineHeight: data.meta.lineHeight || 1.5, fontFamily: 'Calibri, "Segoe UI", sans-serif', fontSize: '16px', color: '#1e293b' }} spellCheck />
        <ShiyamBadge />
      </div>
    </div>
  );
}
