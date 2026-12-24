import { useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import {
  factorQuadratic,
  simplifyAlgebraic,
  solveCubic,
  solveLinear,
  solveQuadratic,
  solveSimultaneous,
  type SolverResult,
} from '../lib/equationSolver';

type SolverMode = 'linear' | 'quadratic' | 'simultaneous' | 'cubic' | 'factor' | 'simplify';

interface EquationSolverViewProps {
  onRecordHistory: (expr: string, result: string) => void;
}

const MODE_LABELS: { id: SolverMode; label: string }[] = [
  { id: 'linear', label: 'Linear' },
  { id: 'quadratic', label: 'Quadratic' },
  { id: 'simultaneous', label: 'Simultaneous' },
  { id: 'cubic', label: 'Polynomial' },
  { id: 'factor', label: 'Factorize' },
  { id: 'simplify', label: 'Simplify' },
];

export function EquationSolverView({ onRecordHistory }: EquationSolverViewProps) {
  const [mode, setMode] = useState<SolverMode>('quadratic');
  const [a, setA] = useState('1');
  const [b, setB] = useState('-5');
  const [c, setC] = useState('6');
  const [d, setD] = useState('-6');
  const [a2, setA2] = useState('2');
  const [b2, setB2] = useState('-1');
  const [c2, setC2] = useState('4');
  const [polyExpr, setPolyExpr] = useState('3x^2 + 5x - x^2 - 2x + 7 - 3');
  const [result, setResult] = useState<SolverResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSolve = () => {
    let res: SolverResult;
    if (mode === 'linear') res = solveLinear(Number(a), Number(b), Number(c));
    else if (mode === 'quadratic') res = solveQuadratic(Number(a), Number(b), Number(c));
    else if (mode === 'simultaneous')
      res = solveSimultaneous(Number(a), Number(b), Number(c), Number(a2), Number(b2), Number(c2));
    else if (mode === 'cubic') res = solveCubic(Number(a), Number(b), Number(c), Number(d));
    else if (mode === 'factor') res = factorQuadratic(Number(a), Number(b), Number(c));
    else res = simplifyAlgebraic(polyExpr);

    setResult(res);
    if (res.ok && res.finalAnswer) {
      onRecordHistory(res.equation, res.finalAnswer);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      `Equation: ${result.equation}`,
      ...result.steps.map((s, i) => `Step ${i + 1} (${s.title}): ${s.detail} [${s.rule}]`),
      `Answer (${result.exactLabel}): ${result.finalAnswer}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0';

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-3xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Equation Solver
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Exact algebraic solutions and step-by-step reasoning
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {MODE_LABELS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setResult(null);
            }}
            className={`mm-btn px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              mode === m.id
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'mm-glass text-slate-700 dark:text-slate-300 hover:border-blue-500/40'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Input Card */}
      <section className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="font-mono text-xs sm:text-sm text-blue-700 dark:text-blue-300 bg-blue-500/10 rounded-xl px-3 py-2 break-words">
          {mode === 'linear' && 'ax + b = c'}
          {mode === 'quadratic' && 'ax² + bx + c = 0'}
          {mode === 'simultaneous' && 'a₁x + b₁y = c₁   and   a₂x + b₂y = c₂'}
          {mode === 'cubic' && 'ax³ + bx² + cx + d = 0'}
          {mode === 'factor' && 'Factor integer quadratic: ax² + bx + c'}
          {mode === 'simplify' && 'Combine like terms in polynomial of x'}
        </div>

        {mode === 'simplify' ? (
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Algebraic expression
            </label>
            <input
              type="text"
              value={polyExpr}
              onChange={(e) => setPolyExpr(e.target.value)}
              placeholder="e.g. 3x^2 + 5x - x^2 + 2"
              className={inputCls}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block min-w-0">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {mode === 'simultaneous' ? 'a₁' : 'a'}
              </span>
              <input type="number" step="any" value={a} onChange={(e) => setA(e.target.value)} className={inputCls} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {mode === 'simultaneous' ? 'b₁' : 'b'}
              </span>
              <input type="number" step="any" value={b} onChange={(e) => setB(e.target.value)} className={inputCls} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {mode === 'simultaneous' ? 'c₁' : 'c'}
              </span>
              <input type="number" step="any" value={c} onChange={(e) => setC(e.target.value)} className={inputCls} />
            </label>
            {mode === 'cubic' && (
              <label className="block min-w-0">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">d</span>
                <input type="number" step="any" value={d} onChange={(e) => setD(e.target.value)} className={inputCls} />
              </label>
            )}
            {mode === 'simultaneous' && (
              <>
                <label className="block min-w-0">
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">a₂</span>
                  <input type="number" step="any" value={a2} onChange={(e) => setA2(e.target.value)} className={inputCls} />
                </label>
                <label className="block min-w-0">
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">b₂</span>
                  <input type="number" step="any" value={b2} onChange={(e) => setB2(e.target.value)} className={inputCls} />
                </label>
                <label className="block min-w-0">
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">c₂</span>
                  <input type="number" step="any" value={c2} onChange={(e) => setC2(e.target.value)} className={inputCls} />
                </label>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleSolve}
          className="mm-btn w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-semibold text-sm cursor-pointer mm-glow-accent"
        >
          Solve Step-by-Step
        </button>
      </section>

      {/* Solution Output */}
      {result && (
        <section className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
          {!result.ok ? (
            <div role="alert" className="flex items-start gap-2 text-rose-600 dark:text-rose-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{result.error}</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Final Answer · <span className="text-violet-600 dark:text-violet-400">{result.exactLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy solution'}</span>
                </button>
              </div>

              <div className="rounded-xl bg-gradient-to-r from-blue-500/12 to-violet-500/12 border border-blue-500/30 px-4 py-3 font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-white break-words">
                {result.finalAnswer}
              </div>

              <ol className="space-y-2.5">
                {result.steps.map((step, idx) => (
                  <li
                    key={`${step.title}-${idx}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1120]/70 p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {step.title}
                      </span>
                      <span className="text-[11px] text-violet-600 dark:text-violet-400">
                        {step.rule}
                      </span>
                    </div>
                    <p className="font-mono text-xs sm:text-sm text-slate-700 dark:text-slate-300 break-words">
                      {step.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </div>
  );
}
