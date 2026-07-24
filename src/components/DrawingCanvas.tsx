import { useRef, useEffect, useState, useCallback } from 'react';
import type { DrawingStroke } from '../lib/types';

interface Props {
  strokes: DrawingStroke[];
  onStrokesChange: (strokes: DrawingStroke[]) => void;
  active: boolean;
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  width: number;
}

export function DrawingCanvas({ strokes, onStrokesChange, active, tool, color, width }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState(false);
  const currentStroke = useRef<DrawingStroke | null>(null);

  const getPos = (e: React.PointerEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = s.width * 3;
      } else if (s.tool === 'highlighter') {
        ctx.globalCompositeOperation = 'multiply';
        ctx.strokeStyle = s.color + '60';
        ctx.lineWidth = s.width * 2;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
      }
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }, [strokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = container.scrollWidth * dpr;
      canvas.height = container.scrollHeight * dpr;
      canvas.style.width = container.scrollWidth + 'px';
      canvas.style.height = container.scrollHeight + 'px';
      const ctx = canvas.getContext('2d')!;
      ctx.scale(dpr, dpr);
      redraw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [redraw]);

  useEffect(() => { redraw(); }, [redraw]);

  const startDraw = (e: React.PointerEvent) => {
    if (!active) return;
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDrawing(true);
    const pos = getPos(e);
    currentStroke.current = { id: crypto.randomUUID(), tool, color, width, points: [pos] };
  };

  const moveDraw = (e: React.PointerEvent) => {
    if (!drawing || !currentStroke.current) return;
    e.preventDefault();
    const pos = getPos(e);
    currentStroke.current.points.push(pos);
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const pts = currentStroke.current.points;
    const last = pts[pts.length - 2];
    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') { ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = width * 3; }
    else if (tool === 'highlighter') { ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = color + '60'; ctx.lineWidth = width * 2; }
    else { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = color; ctx.lineWidth = width; }
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  };

  const endDraw = (e: React.PointerEvent) => {
    if (!drawing || !currentStroke.current) return;
    setDrawing(false);
    if (currentStroke.current.points.length > 1) onStrokesChange([...strokes, currentStroke.current]);
    currentStroke.current = null;
  };

  return (
    <div ref={containerRef} className="absolute inset-0 z-20" style={{ pointerEvents: active ? 'auto' : 'none', touchAction: active ? 'none' : 'auto' }}>
      <canvas ref={canvasRef} className="absolute inset-0 touch-none" onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerLeave={endDraw} style={{ touchAction: 'none' }} />
    </div>
  );
}
