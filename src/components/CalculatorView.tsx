import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Delete, ListChecks } from 'lucide-react';
import {
  evaluateExpression,
  formatRawForExpression,
  formatResult,
  isPreviewMeaningful,
} from '../lib/mathEngine';
import type { AngleMode, HistoryCategory } from '../lib/types';
import type { ToneKind } from '../lib/feedback';

interface CalculatorViewProps {
  mode: 'normal' | 'scientific';
  expression: string;
  onExpressionChange: (v: string) => void;
  lastExpression: string | null;
  ans: number;
  justEvaluated: boolean;
  angleMode: AngleMode;
  onAngleModeChange: (mode: AngleMode) => void;
  decimalPrecision: number | 'auto';
  onEvaluateSuccess: (expr: string, value: number, formatted: string, category: HistoryCategory) => void;
  onSetJustEvaluated: (v: boolean) => void;
  onClearAll: () => void;
  onOpenSteps: (expr: string) => void;
  onFeedback: (kind: ToneKind) => void;
}

function getSizeClass(text: string): string {
  const len = text.length;
  if (len <= 10) return 'text-3xl sm:text-5xl';
  if (len <= 16) return 'text-2xl sm:text-4xl';
  if (len <= 22) return 'text-xl sm:text-3xl';
  return 'text-lg sm:text-2xl';
}

const CHAIN_OPS = new Set([' + ', ' − ', ' × ', ' ÷ ', '^', ' mod ', ' yroot ', ' P ', ' C ', '%', '!']);

export function CalculatorView({
  mode,
  expression,
  onExpressionChange,
  lastExpression,
  ans,
  justEvaluated,
  angleMode,
  onAngleModeChange,
  decimalPrecision,
  onEvaluateSuccess,
  onSetJustEvaluated,
  onClearAll,
  onOpenSteps,
  onFeedback,
}: CalculatorViewProps) {
  const [secondMode, setSecondMode] = useState(false);
  const [sciNotation, setSciNotation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (justEvaluated || !isPreviewMeaningful(expression)) return null;
    const res = evaluateExpression(expression, angleMode, ans, sciNotation, decimalPrecision);
    return res.ok ? res : null;
  }, [expression, angleMode, ans, sciNotation, decimalPrecision, justEvaluated]);

  const readout = useMemo(() => {
    if (justEvaluated) return { text: formatResult(ans, sciNotation, decimalPrecision), isPreview: false };
    if (preview?.formatted !== undefined) return { text: preview.formatted, isPreview: true };
    const t = expression.trim();
    return { text: t || '0', isPreview: false };
  }, [justEvaluated, ans, sciNotation, decimalPrecision, preview, expression]);

  const insert = (token: string, tone: ToneKind = 'digit') => {
    onFeedback(tone);
    setError(null);
    if (justEvaluated) {
      onSetJustEvaluated(false);
      if (CHAIN_OPS.has(token)) {
        onExpressionChange(`${formatRawForExpression(ans)}${token}`);
      } else {
        onExpressionChange(token);
      }
      return;
    }
    const el = inputRef.current;
    const start = el?.selectionStart ?? expression.length;
    const end = el?.selectionEnd ?? expression.length;
    const next = expression.slice(0, start) + token + expression.slice(end);
    onExpressionChange(next);
    requestAnimationFrame(() => {
      try {
        el?.setSelectionRange(start + token.length, start + token.length);
      } catch {
        // Ignore
      }
    });
  };

  const wrapPower = (pow: string) => {
    onFeedback('op');
    setError(null);
    if (justEvaluated) {
      onSetJustEvaluated(false);
      onExpressionChange(`(${formatRawForExpression(ans)})${pow}`);
      return;
    }
    if (!expression.trim()) {
      onExpressionChange(`Ans${pow}`);
      return;
    }
    onExpressionChange(`${expression}${pow}`);
  };

  const wrapFn = (fn: string) => {
    onFeedback('op');
    setError(null);
    if (justEvaluated) {
      onSetJustEvaluated(false);
      onExpressionChange(`${fn}(${formatRawForExpression(ans)})`);
      return;
    }
    const t = expression.trim();
    onExpressionChange(t ? `${fn}(${t})` : `${fn}(`);
  };

  const handleDelete = () => {
    onFeedback('clear');
    setError(null);
    if (justEvaluated) onSetJustEvaluated(false);
    if (!expression) return;
    const tokenMatch = expression.match(/( (mod|yroot|P|C) | [+\-−×÷] |a?(sin|cos|tan)h?\(|log2?\(|ln\(|sqrt\(|cbrt\(|abs\(|exp\(|inv\(|Ans)$/);
    const delLen = tokenMatch ? tokenMatch[0].length : 1;
    onExpressionChange(expression.slice(0, Math.max(0, expression.length - delLen)));
  };

  const handleClear = () => {
    onFeedback('clear');
    setError(null);
    onClearAll();
  };

  const handleToggleSign = () => {
    onFeedback('op');
    setError(null);
    const t = expression.trim();
    if (!t) {
      onExpressionChange('−');
      return;
    }
    if (justEvaluated) {
      onSetJustEvaluated(false);
      onExpressionChange(formatRawForExpression(-ans));
      return;
    }
    if (t.startsWith('−(') && t.endsWith(')')) onExpressionChange(t.slice(2, -1));
    else if ((t.startsWith('−') || t.startsWith('-')) && !/[+×÷*/]/.test(t.slice(1))) onExpressionChange(t.slice(1));
    else if (!/[+\-−×÷*/]/.test(t)) onExpressionChange(`−${t}`);
    else onExpressionChange(`−(${t})`);
  };

  const handleEquals = () => {
    const t = expression.trim();
    if (!t) return;
    const res = evaluateExpression(t, angleMode, ans, sciNotation, decimalPrecision);
    if (!res.ok || res.value === undefined || res.formatted === undefined) {
      onFeedback('error');
      setError(res.error ?? 'Invalid expression');
      return;
    }
    onFeedback('equal');
    setError(null);
    onEvaluateSuccess(t, res.value, res.formatted, mode);
  };

  const handleCopy = async () => {
    const raw = readout.text.replaceAll(',', '');
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore
    }
  };

  const numBtn =
    'mm-btn h-12 sm:h-14 rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#141C31] hover:bg-slate-50 dark:hover:bg-[#1B2642] text-slate-900 dark:text-white font-mono font-semibold text-lg sm:text-xl tabular-nums flex items-center justify-center cursor-pointer select-none min-w-0';
  const opBtn =
    'mm-btn h-12 sm:h-14 rounded-2xl border border-blue-500/25 dark:border-blue-500/35 bg-blue-500/10 dark:bg-blue-500/15 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-mono font-bold text-xl flex items-center justify-center cursor-pointer select-none min-w-0';
  const utilBtn =
    'mm-btn h-12 sm:h-14 rounded-2xl border border-slate-200 dark:border-indigo-500/25 bg-slate-100 dark:bg-[#11192C] hover:bg-slate-200 dark:hover:bg-[#1A2440] text-slate-700 dark:text-slate-200 font-semibold text-sm sm:text-base flex items-center justify-center cursor-pointer select-none min-w-0';
  const sciBtn =
    'mm-btn h-10 sm:h-11 rounded-xl border border-violet-500/20 dark:border-violet-500/25 bg-violet-500/8 dark:bg-[#171936] hover:bg-violet-500/18 dark:hover:bg-[#22244D] text-slate-800 dark:text-indigo-100 font-medium text-xs sm:text-[13px] flex items-center justify-center cursor-pointer select-none whitespace-nowrap min-w-0 px-1';

  const sciKeys = [
    { id: '2nd', label: '2nd', onClick: () => { onFeedback('op'); setSecondMode((v) => !v); }, active: secondMode },
    { id: 'sin', label: secondMode ? <span>sin<sup>−1</sup></span> : 'sin', onClick: () => insert(secondMode ? 'asin(' : 'sin(', 'op') },
    { id: 'cos', label: secondMode ? <span>cos<sup>−1</sup></span> : 'cos', onClick: () => insert(secondMode ? 'acos(' : 'cos(', 'op') },
    { id: 'tan', label: secondMode ? <span>tan<sup>−1</sup></span> : 'tan', onClick: () => insert(secondMode ? 'atan(' : 'tan(', 'op') },
    { id: 'sinh', label: secondMode ? <span>sinh<sup>−1</sup></span> : 'sinh', onClick: () => insert(secondMode ? 'asinh(' : 'sinh(', 'op') },

    { id: 'cosh', label: secondMode ? <span>cosh<sup>−1</sup></span> : 'cosh', onClick: () => insert(secondMode ? 'acosh(' : 'cosh(', 'op') },
    { id: 'tanh', label: secondMode ? <span>tanh<sup>−1</sup></span> : 'tanh', onClick: () => insert(secondMode ? 'atanh(' : 'tanh(', 'op') },
    { id: 'log', label: secondMode ? <span>10<sup>x</sup></span> : 'log', onClick: () => insert(secondMode ? '10^(' : 'log(', 'op') },
    { id: 'ln', label: secondMode ? <span>e<sup>x</sup></span> : 'ln', onClick: () => insert(secondMode ? 'exp(' : 'ln(', 'op') },
    { id: 'abs', label: '|x|', onClick: () => insert('abs(', 'op') },

    { id: 'x2', label: <span>x<sup>2</sup></span>, onClick: () => wrapPower('^2') },
    { id: 'x3', label: <span>x<sup>3</sup></span>, onClick: () => wrapPower('^3') },
    { id: 'sqrt', label: '√x', onClick: () => insert('√(', 'op') },
    { id: 'cbrt', label: '∛x', onClick: () => insert('∛(', 'op') },
    { id: 'yroot', label: <span><sup>y</sup>√x</span>, onClick: () => insert(' yroot ', 'op') },

    { id: 'xy', label: <span>x<sup>y</sup></span>, onClick: () => insert('^', 'op') },
    { id: 'inv', label: '1/x', onClick: () => wrapFn('inv') },
    { id: 'fact', label: 'n!', onClick: () => insert('!', 'op') },
    { id: 'npr', label: 'nPr', onClick: () => insert(' P ', 'op') },
    { id: 'ncr', label: 'nCr', onClick: () => insert(' C ', 'op') },

    { id: 'pi', label: 'π', onClick: () => insert('π', 'digit') },
    { id: 'e', label: 'e', onClick: () => insert('e', 'digit') },
    { id: 'mod', label: 'mod', onClick: () => insert(' mod ', 'op') },
    { id: 'ee', label: 'EE', onClick: () => insert('E', 'op') },
    { id: 'ans', label: 'Ans', onClick: () => insert('Ans', 'digit') },
  ];

  return (
    <div className="mm-page-enter space-y-3 w-full min-w-0 max-w-2xl mx-auto">
      {/* Display Well */}
      <section className="mm-glass rounded-3xl p-4 sm:p-5 w-full min-w-0">
        <div className="flex items-center justify-between gap-2 mb-2 text-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            {mode === 'scientific' && (
              <div className="inline-flex rounded-lg p-0.5 bg-slate-200/80 dark:bg-[#0B1120] border border-slate-300/60 dark:border-slate-700/60">
                {(['DEG', 'RAD'] as AngleMode[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => { onFeedback('op'); onAngleModeChange(u); }}
                    className={`px-2 py-1 rounded-md font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                      angleMode === u
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => { onFeedback('op'); setSciNotation((v) => !v); }}
              className={`px-2 py-1 rounded-lg font-mono text-[11px] font-medium cursor-pointer transition-colors ${
                sciNotation
                  ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              }`}
            >
              SCI
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenSteps(expression.trim() || lastExpression || '')}
              disabled={!expression.trim() && !lastExpression}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 disabled:opacity-40 cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Steps</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label="Copy result"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="h-4 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
          {lastExpression ? `${lastExpression} =` : '\u00A0'}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={expression}
          onChange={(e) => {
            setError(null);
            onSetJustEvaluated(false);
            onExpressionChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === '=') {
              e.preventDefault();
              handleEquals();
            }
          }}
          spellCheck={false}
          autoComplete="off"
          aria-label="Expression input"
          placeholder="0"
          className="w-full bg-transparent text-right font-mono text-base sm:text-lg text-slate-600 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none py-1 tabular-nums"
        />

        <div className="min-h-[2.75rem] sm:min-h-[3.5rem] flex items-end justify-end overflow-x-auto no-scrollbar">
          {error ? (
            <div role="alert" className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-400 text-right">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <output
              aria-live="polite"
              className={`block font-mono font-bold tracking-tight tabular-nums whitespace-nowrap leading-none ${getSizeClass(readout.text)} ${
                readout.isPreview
                  ? 'text-slate-500 dark:text-slate-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {readout.isPreview && readout.text !== '0' ? `= ${readout.text}` : readout.text}
            </output>
          )}
        </div>
      </section>

      {/* Scientific Matrix */}
      {mode === 'scientific' && (
        <section className="grid grid-cols-5 gap-1.5 sm:gap-2 w-full min-w-0">
          {sciKeys.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={k.onClick}
              className={
                k.active
                  ? 'mm-btn h-10 sm:h-11 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold text-xs sm:text-[13px] flex items-center justify-center cursor-pointer mm-glow-blue min-w-0 px-1'
                  : sciBtn
              }
            >
              {k.label}
            </button>
          ))}
        </section>
      )}

      {/* Standard Keypad */}
      <section className="grid grid-cols-4 gap-2 w-full min-w-0">
        <button type="button" onClick={handleClear} className={`${utilBtn} text-rose-600 dark:text-rose-400`}>
          AC
        </button>
        <button type="button" onClick={handleDelete} aria-label="Delete" className={utilBtn}>
          <Delete className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button type="button" onClick={() => insert('%', 'op')} className={utilBtn}>
          %
        </button>
        <button type="button" onClick={() => insert(' ÷ ', 'op')} aria-label="Divide" className={opBtn}>
          ÷
        </button>

        <button type="button" onClick={() => insert('(' , 'op')} className={utilBtn}>
          (
        </button>
        <button type="button" onClick={() => insert(')', 'op')} className={utilBtn}>
          )
        </button>
        <button type="button" onClick={handleToggleSign} aria-label="Positive or negative" className={utilBtn}>
          +/−
        </button>
        <button type="button" onClick={() => insert(' × ', 'op')} aria-label="Multiply" className={opBtn}>
          ×
        </button>

        <button type="button" onClick={() => insert('7')} className={numBtn}>7</button>
        <button type="button" onClick={() => insert('8')} className={numBtn}>8</button>
        <button type="button" onClick={() => insert('9')} className={numBtn}>9</button>
        <button type="button" onClick={() => insert(' − ', 'op')} aria-label="Subtract" className={opBtn}>−</button>

        <button type="button" onClick={() => insert('4')} className={numBtn}>4</button>
        <button type="button" onClick={() => insert('5')} className={numBtn}>5</button>
        <button type="button" onClick={() => insert('6')} className={numBtn}>6</button>
        <button type="button" onClick={() => insert(' + ', 'op')} aria-label="Add" className={opBtn}>+</button>

        <button type="button" onClick={() => insert('1')} className={numBtn}>1</button>
        <button type="button" onClick={() => insert('2')} className={numBtn}>2</button>
        <button type="button" onClick={() => insert('3')} className={numBtn}>3</button>
        <button
          type="button"
          onClick={handleEquals}
          aria-label="Equals"
          className="mm-btn row-span-2 rounded-2xl bg-gradient-to-b from-blue-500 to-violet-600 hover:from-blue-400 hover:to-violet-500 text-white font-mono font-bold text-2xl flex items-center justify-center cursor-pointer mm-glow-accent select-none"
        >
          =
        </button>

        <button type="button" onClick={() => insert('0')} className={`${numBtn} col-span-2`}>0</button>
        <button type="button" onClick={() => insert('.')} className={numBtn}>.</button>
      </section>
    </div>
  );
}
