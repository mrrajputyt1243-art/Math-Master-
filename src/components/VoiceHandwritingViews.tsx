import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Loader2, Mic, MicOff, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { evaluateExpression, generateStepByStep, type StepSolution } from '../lib/mathEngine';
import type { AngleMode, HistoryCategory } from '../lib/types';

function spokenToMath(raw: string): string {
  let s = raw.toLowerCase().trim();
  // Common Hindi & English spoken math replacements
  const map: [RegExp, string][] = [
    [/\b(square root of|वर्गमूल|sqrt of)\s+/g, 'sqrt('],
    [/\b(cube root of|घनमूल)\s+/g, 'cbrt('],
    [/\b(\d+(?:\.\d+)?)\s*(?:percent|percentage|प्रतिशत)\s*of\s*(\d+(?:\.\d+)?)/g, '($1/100)*$2'],
    [/\b(plus|जोड़|प्लस)\b/g, '+'],
    [/\b(minus|subtract|घटा|माइनस)\b/g, '-'],
    [/\b(multiplied by|times|into|गुणा|x)\b/g, '*'],
    [/\b(divided by|divide by|भाग|बटे)\b/g, '/'],
    [/\b(power|raised to|to the power of)\b/g, '^'],
    [/\b(squared)\b/g, '^2'],
    [/\b(cubed)\b/g, '^3'],
    [/\b(pi|पाई)\b/g, 'pi'],
    [/\b(percent|प्रतिशत)\b/g, '%'],
  ];
  for (const [re, rep] of map) s = s.replace(re, rep);
  // Strip unrelated spoken words while keeping math symbols/functions
  s = s.replace(/\s+/g, ' ').trim();
  const opens = (s.match(/\(/g) || []).length;
  const closes = (s.match(/\)/g) || []).length;
  if (opens > closes) s += ')'.repeat(opens - closes);
  return s;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceCalcView({
  angleMode,
  decimalPrecision,
  onRecordHistory,
  onUseInCalculator,
}: {
  angleMode: AngleMode;
  decimalPrecision: number | 'auto';
  onRecordHistory: (expr: string, result: string, cat: HistoryCategory) => void;
  onUseInCalculator: (expr: string) => void;
}) {
  const [lang, setLang] = useState<'en-US' | 'hi-IN'>('en-US');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [expression, setExpression] = useState('');
  const [resultText, setResultText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

  const SpeechCtor =
    typeof window !== 'undefined'
      ? (window as unknown as {
          SpeechRecognition?: new () => SpeechRecLike;
          webkitSpeechRecognition?: new () => SpeechRecLike;
        }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike })
          .webkitSpeechRecognition
      : undefined;

  const supported = Boolean(SpeechCtor);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // Ignore
      }
    };
  }, []);

  const toggleMic = () => {
    setError(null);
    if (!SpeechCtor) {
      setError('Speech recognition is not supported in this browser. You can still type an expression below.');
      return;
    }
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    try {
      const rec = new SpeechCtor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript ?? '';
        setTranscript(spoken);
        const mathExpr = spokenToMath(spoken);
        setExpression(mathExpr);
        setResultText(null);
      };
      rec.onerror = (ev) => {
        setListening(false);
        setError(
          ev.error === 'not-allowed'
            ? 'Microphone permission denied. Allow microphone access or type your expression below.'
            : `Voice recognition stopped (${ev.error}). You can edit the expression manually.`,
        );
      };
      rec.onend = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Could not start voice recognition on this device.');
    }
  };

  const handleCalculate = () => {
    const res = evaluateExpression(expression, angleMode, 0, false, decimalPrecision);
    if (!res.ok || res.formatted === undefined) {
      setError(res.error ?? 'Invalid expression');
      setResultText(null);
      return;
    }
    setError(null);
    setResultText(res.formatted);
    onRecordHistory(expression, res.formatted, 'voice');
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Voice Calculator
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Speak calculations in English or Hindi, review, and calculate
        </p>
      </div>

      <section className="mm-glass rounded-2xl p-5 space-y-4 text-center">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-[#0B1120]">
          {[
            { code: 'en-US' as const, label: 'English' },
            { code: 'hi-IN' as const, label: 'हिन्दी (Hindi)' },
          ].map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                lang === l.code
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={toggleMic}
            className={`mm-btn w-20 h-20 rounded-full flex items-center justify-center cursor-pointer text-white ${
              listening
                ? 'bg-rose-600 ring-8 ring-rose-500/25'
                : 'bg-gradient-to-br from-blue-500 to-violet-600 mm-glow-accent'
            }`}
            aria-label={listening ? 'Stop listening' : 'Start voice input'}
          >
            {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          {!supported
            ? 'Speech recognition is unavailable in this browser. Type your spoken phrase or math expression below.'
            : listening
              ? 'Listening... speak something like "25 plus 35" or "15 percent of 500".'
              : 'Tap the microphone and speak your calculation.'}
        </p>

        {transcript && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Heard: <span className="italic text-slate-800 dark:text-slate-200">“{transcript}”</span>
          </div>
        )}
      </section>

      <section className="mm-glass rounded-2xl p-4 space-y-3">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Recognized expression (editable)
        </label>
        <input
          type="text"
          value={expression}
          onChange={(e) => {
            setExpression(e.target.value);
            setResultText(null);
            setError(null);
          }}
          placeholder="e.g. sqrt(144) or 25 + 35"
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCalculate}
            className="mm-btn flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold cursor-pointer"
          >
            Calculate
          </button>
          <button
            type="button"
            onClick={() => onUseInCalculator(expression)}
            disabled={!expression.trim()}
            className="mm-btn px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Open in Calc
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {resultText !== null && (
          <div className="rounded-xl bg-gradient-to-r from-blue-500/12 to-violet-500/12 border border-blue-500/30 px-4 py-3 font-mono text-2xl font-bold text-slate-900 dark:text-white text-right tabular-nums">
            {resultText}
          </div>
        )}
      </section>
    </div>
  );
}

export function HandwritingCalcView({
  angleMode,
  decimalPrecision,
  onRecordHistory,
}: {
  angleMode: AngleMode;
  decimalPrecision: number | 'auto';
  onRecordHistory: (expr: string, result: string, cat: HistoryCategory) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Array<Array<{ x: number; y: number }>>>([]);
  const drawingRef = useRef(false);

  const [hasInk, setHasInk] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [expression, setExpression] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [solution, setSolution] = useState<StepSolution | null>(null);

  const redrawAll = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokesRef.current) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    redrawAll();
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    const pt = getPos(e);
    strokesRef.current.push([pt]);
    setHasInk(true);
    setError(null);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    stroke.push(getPos(e));
    redrawAll();
  };

  const onUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    strokesRef.current = [];
    setHasInk(false);
    setError(null);
    setStatusNote(null);
    redrawAll();
  };

  const handleUndo = () => {
    strokesRef.current.pop();
    setHasInk(strokesRef.current.length > 0);
    redrawAll();
  };

  const handleRecognize = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) return;
    if (!navigator.onLine) {
      setError('You are offline. Handwriting recognition requires an internet connection — type the equation manually below.');
      return;
    }
    setRecognizing(true);
    setError(null);
    setStatusNote(null);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const res = await fetch('/api/recognize-handwriting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType: 'image/png' }),
      });
      const data = (await res.json()) as {
        expression?: string;
        confidence?: string;
        notes?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Handwriting recognition failed.');
        return;
      }
      if (!data.expression) {
        setError('Could not read a clear math expression. Try writing larger and clearer.');
        return;
      }
      setExpression(data.expression);
      setStatusNote(
        `Recognized (${data.confidence ?? 'medium'} confidence)${data.notes ? ` — ${data.notes}` : ''}. Verify before solving.`,
      );
    } catch {
      setError('Handwriting recognition service is unreachable. Please edit the equation manually below.');
    } finally {
      setRecognizing(false);
    }
  };

  const handleSolve = () => {
    const res = generateStepByStep(expression, angleMode, 0, decimalPrecision);
    setSolution(res);
    if (res.ok && res.answer) onRecordHistory(res.expression, res.answer, 'handwriting');
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Handwriting Calculator
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Draw math expressions with your finger or stylus on the white canvas
        </p>
      </div>

      <section className="mm-glass rounded-2xl p-3 sm:p-4 space-y-3">
        <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-white">
          <canvas
            ref={canvasRef}
            width={720}
            height={280}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="block w-full h-[210px] sm:h-[250px] touch-none cursor-crosshair"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!hasInk}
            className="mm-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasInk}
            className="mm-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={() => void handleRecognize()}
            disabled={!hasInk || recognizing}
            className="mm-btn flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            {recognizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{recognizing ? 'Recognizing...' : 'Recognize Math'}</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {statusNote && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">{statusNote}</p>
        )}
      </section>

      <section className="mm-glass rounded-2xl p-4 space-y-3">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Confirm or edit expression
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="e.g. sqrt(144) + 5^2"
            className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={handleSolve}
            className="mm-btn px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
          >
            Solve
          </button>
        </div>

        {solution && solution.ok && (
          <div className="space-y-2 pt-1">
            <div className="rounded-xl bg-blue-500/12 border border-blue-500/30 px-4 py-2.5 font-mono text-lg font-bold text-slate-900 dark:text-white">
              = {solution.answer}
            </div>
            <ol className="space-y-1.5">
              {solution.steps.map((s, i) => (
                <li key={i} className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0B1120] rounded-lg px-3 py-2">
                  <span className="font-sans font-semibold text-slate-900 dark:text-white">{i + 1}. {s.title}:</span> {s.detail}
                </li>
              ))}
            </ol>
          </div>
        )}
        {solution && !solution.ok && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{solution.error}</p>
        )}
      </section>
    </div>
  );
}

export function StepSolverView({
  initialExpression,
  angleMode,
  decimalPrecision,
  onRecordHistory,
}: {
  initialExpression: string;
  angleMode: AngleMode;
  decimalPrecision: number | 'auto';
  onRecordHistory: (expr: string, result: string, cat: HistoryCategory) => void;
}) {
  const [expr, setExpr] = useState(initialExpression || 'sin(30) + sqrt(16) * 2^3');
  const [sol, setSol] = useState<StepSolution | null>(() =>
    generateStepByStep(initialExpression || 'sin(30) + sqrt(16) * 2^3', angleMode, 0, decimalPrecision),
  );
  const [copied, setCopied] = useState(false);

  const run = () => {
    const res = generateStepByStep(expr, angleMode, 0, decimalPrecision);
    setSol(res);
    if (res.ok && res.answer) onRecordHistory(res.expression, res.answer, 'solver');
  };

  const copyAll = async () => {
    if (!sol || !sol.ok) return;
    const text = [
      `Expression: ${sol.expression}`,
      ...sol.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.detail} (${s.rule})`),
      `Answer: ${sol.answer}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Step-by-Step Solutions
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          See calculation rules, order of operations, and exact vs approximate status
        </p>
      </div>

      <section className="mm-glass rounded-2xl p-4 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') run();
          }}
          placeholder="e.g. 5! / (2^3) + sqrt(81)"
          className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="button"
          onClick={run}
          className="mm-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shrink-0 cursor-pointer"
        >
          Show Steps
        </button>
      </section>

      {sol && !sol.ok && (
        <div role="alert" className="mm-glass rounded-2xl p-4 flex items-center gap-2 text-rose-600 dark:text-rose-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{sol.error}</span>
        </div>
      )}

      {sol && sol.ok && (
        <section className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {sol.exact ? 'Exact Answer' : 'Approximate Answer'} · {angleMode}
            </span>
            <button
              type="button"
              onClick={() => void copyAll()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="rounded-xl bg-gradient-to-r from-blue-500/12 to-violet-500/12 border border-blue-500/30 px-4 py-3 font-mono text-2xl font-bold text-slate-900 dark:text-white break-words">
            {sol.answer}
          </div>

          <ol className="space-y-2">
            {sol.steps.map((s, i) => (
              <li
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1120]/70 p-3 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {i + 1}. {s.title}
                  </span>
                  <span className="text-[11px] text-violet-600 dark:text-violet-400">{s.rule}</span>
                </div>
                <p className="font-mono text-xs sm:text-sm text-slate-700 dark:text-slate-300 break-words">
                  {s.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
