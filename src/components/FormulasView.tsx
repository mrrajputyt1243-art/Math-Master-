import { useMemo, useState } from 'react';
import { Check, Copy, Search, X } from 'lucide-react';
import { FORMULA_LIBRARY } from '../lib/formulas';
import { FORMULA_CATEGORIES, type FormulaCategory } from '../lib/types';

export function FormulasView() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | FormulaCategory>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FORMULA_LIBRARY.filter((f) => {
      if (category !== 'All' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.expression.toLowerCase().includes(q) ||
        f.symbols.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1400);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Formula Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {filtered.length} formulas across 10 math &amp; physics categories
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search formulas, symbols, or topics..."
          className="w-full mm-glass rounded-2xl pl-10 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Category Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {(['All', ...FORMULA_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`mm-btn px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'mm-glass text-slate-700 dark:text-slate-300 hover:border-blue-500/40'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Formula Cards Grid */}
      {filtered.length === 0 ? (
        <div className="mm-glass rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No formulas match “{query}”</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try searching for quadratic, sine, area, or velocity.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((f) => (
            <article key={f.id} className="mm-glass rounded-2xl p-4 flex flex-col gap-2.5 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-violet-600 dark:text-violet-400">
                    {f.category}
                  </div>
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white break-words">
                    {f.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(f.id, `${f.name}: ${f.expression}`)}
                  aria-label={`Copy ${f.name}`}
                  className="mm-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-blue-500/15 shrink-0 cursor-pointer"
                >
                  {copiedId === f.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-xl bg-slate-100/90 dark:bg-[#0A1020] border border-slate-200/80 dark:border-blue-500/20 px-3 py-2.5 font-mono text-sm sm:text-base font-semibold text-blue-700 dark:text-blue-300 break-words overflow-x-auto no-scrollbar">
                {f.expression}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Symbols:</span> {f.symbols}
              </p>

              <p className="text-xs font-mono text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-lg px-2.5 py-1.5 break-words">
                Ex: {f.example}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
