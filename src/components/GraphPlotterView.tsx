import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { compileFunctionOfX } from '../lib/mathEngine';
import type { AngleMode, ThemeMode } from '../lib/types';

interface PlotItem {
  id: string;
  expr: string;
  color: string;
}

interface GraphPlotterViewProps {
  angleMode: AngleMode;
  theme: ThemeMode;
}

const COLORS = ['#3B82F6', '#A855F7', '#06B6D4', '#F59E0B', '#EC4899', '#10B981'];

export function GraphPlotterView({ angleMode, theme }: GraphPlotterViewProps) {
  const [plots, setPlots] = useState<PlotItem[]>([
    { id: '1', expr: 'x^2 - 2', color: COLORS[0] },
    { id: '2', expr: 'sin(x) * 2', color: COLORS[1] },
  ]);
  const [draft, setDraft] = useState('2x + 1');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(42); // pixels per unit
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const compiled = useMemo(
    () =>
      plots.map((p) => ({
        ...p,
        comp: compileFunctionOfX(p.expr, angleMode === 'DEG' ? 'RAD' : angleMode),
      })),
    [plots, angleMode],
  );

  const addPlot = () => {
    const clean = draft.trim();
    if (!clean) return;
    const check = compileFunctionOfX(clean, 'RAD');
    if (!check.ok) {
      setDraftError(check.error);
      return;
    }
    setDraftError(null);
    setPlots((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        expr: clean.replace(/^y\s*=\s*/i, ''),
        color: COLORS[prev.length % COLORS.length],
      },
    ]);
    setDraft('');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = 340;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDark = theme === 'dark';
      ctx.fillStyle = isDark ? '#080E1E' : '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      const toScreenX = (x: number) => width / 2 + (x - center.x) * scale;
      const toScreenY = (y: number) => height / 2 - (y - center.y) * scale;
      const toMathX = (sx: number) => center.x + (sx - width / 2) / scale;

      // Grid step adapts nicely to zoom
      const rawStep = 60 / scale;
      const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
      const norm = rawStep / mag;
      const step = norm < 2 ? mag : norm < 5 ? 2 * mag : 5 * mag;

      const xMin = toMathX(0);
      const xMax = toMathX(width);
      const yMin = center.y - height / 2 / scale;
      const yMax = center.y + height / 2 / scale;

      // Minor Grid
      ctx.strokeStyle = isDark ? 'rgba(99, 102, 241, 0.14)' : 'rgba(100, 116, 139, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = Math.floor(xMin / step) * step; gx <= xMax; gx += step) {
        const sx = Math.round(toScreenX(gx)) + 0.5;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }
      for (let gy = Math.floor(yMin / step) * step; gy <= yMax; gy += step) {
        const sy = Math.round(toScreenY(gy)) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();

      // Main Axes
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(51, 65, 85, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const ox = toScreenX(0);
      const oy = toScreenY(0);
      if (ox >= 0 && ox <= width) {
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox, height);
      }
      if (oy >= 0 && oy <= height) {
        ctx.moveTo(0, oy);
        ctx.lineTo(width, oy);
      }
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '10px "IBM Plex Mono", monospace';
      for (let gx = Math.floor(xMin / step) * step; gx <= xMax; gx += step) {
        if (Math.abs(gx) < 1e-9) continue;
        const sx = toScreenX(gx);
        const ly = Math.min(height - 6, Math.max(14, oy + 14));
        ctx.fillText(Number(gx.toPrecision(4)).toString(), sx + 3, ly);
      }
      for (let gy = Math.floor(yMin / step) * step; gy <= yMax; gy += step) {
        if (Math.abs(gy) < 1e-9) continue;
        const sy = toScreenY(gy);
        const lx = Math.min(width - 28, Math.max(4, ox + 5));
        ctx.fillText(Number(gy.toPrecision(4)).toString(), lx, sy - 3);
      }

      // Plot each function
      for (const item of compiled) {
        if (!item.comp.ok) continue;
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let penDown = false;
        let prevY = 0;

        for (let sx = 0; sx <= width; sx += 1.5) {
          const x = toMathX(sx);
          const y = item.comp.fn(x);
          if (y === null || !Number.isFinite(y)) {
            penDown = false;
            continue;
          }
          const sy = toScreenY(y);
          if (Math.abs(sy) > height * 4 || (penDown && Math.abs(sy - prevY) > height * 1.4)) {
            penDown = false;
            continue;
          }
          if (!penDown) {
            ctx.moveTo(sx, sy);
            penDown = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          prevY = sy;
        }
        ctx.stroke();
      }

      // Probe marker
      if (probe) {
        const px = toScreenX(probe.x);
        const py = toScreenY(probe.y);
        ctx.strokeStyle = isDark ? 'rgba(139, 92, 246, 0.5)' : 'rgba(59, 130, 246, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [compiled, center, scale, theme, probe]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      setCenter((prev) => ({ x: prev.x - dx / scale, y: prev.y + dy / scale }));
      return;
    }
    // Live hover probe on first valid curve
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const mathX = center.x + (sx - rect.width / 2) / scale;
    const firstValid = compiled.find((p) => p.comp.ok);
    if (firstValid && firstValid.comp.ok) {
      const mathY = firstValid.comp.fn(mathX);
      if (mathY !== null) setProbe({ x: mathX, y: mathY });
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Graph Plotter
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Drag to pan · tap or hover to inspect coordinates (trig uses radians)
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(200, s * 1.35))}
            aria-label="Zoom in"
            className="mm-btn p-2 rounded-xl mm-glass text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(8, s / 1.35))}
            aria-label="Zoom out"
            className="mm-btn p-2 rounded-xl mm-glass text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCenter({ x: 0, y: 0 });
              setScale(42);
              setProbe(null);
            }}
            aria-label="Reset view"
            className="mm-btn p-2 rounded-xl mm-glass text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Add Function Bar */}
      <div className="mm-glass rounded-2xl p-3 space-y-2">
        <div className="flex gap-2">
          <div className="flex items-center flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3">
            <span className="font-mono text-xs sm:text-sm text-violet-600 dark:text-violet-400 mr-1.5 shrink-0">
              y =
            </span>
            <input
              type="text"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setDraftError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addPlot();
              }}
              placeholder="x^2, sin(x), 2x+3"
              className="w-full py-2.5 bg-transparent font-mono text-sm text-slate-900 dark:text-white focus:outline-none min-w-0"
            />
          </div>
          <button
            type="button"
            onClick={addPlot}
            className="mm-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Plot</span>
          </button>
        </div>

        {draftError && (
          <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{draftError}</span>
          </div>
        )}
      </div>

      {/* Canvas Stage */}
      <div ref={wrapRef} className="mm-glass rounded-2xl overflow-hidden relative w-full">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full touch-none cursor-crosshair"
        />
        {probe && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white font-mono text-[11px] tabular-nums pointer-events-none">
            ({probe.x.toFixed(2)}, {probe.y.toFixed(2)})
          </div>
        )}
      </div>

      {/* Active Plotted Functions List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {compiled.map((item) => (
          <div
            key={item.id}
            className="mm-glass rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-mono text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                y = {item.expr}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPlots((prev) => prev.filter((p) => p.id !== item.id))}
              aria-label={`Remove y = ${item.expr}`}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
