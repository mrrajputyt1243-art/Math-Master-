import { useState } from 'react';
import { Check, Copy, RotateCcw, Trash2 } from 'lucide-react';
import type { HistoryCategory, HistoryEntry } from '../lib/types';

interface HistoryViewProps {
  history: HistoryEntry[];
  onReuse: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const CAT_FILTERS: { id: 'all' | HistoryCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'normal', label: 'Normal' },
  { id: 'scientific', label: 'Scientific' },
  { id: 'solver', label: 'Solver' },
  { id: 'voice', label: 'Voice' },
  { id: 'handwriting', label: 'Handwriting' },
  { id: 'tool', label: 'Tools' },
];

export function HistoryView({ history, onReuse, onDelete, onClearAll }: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | HistoryCategory>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = filter === 'all' ? history : history.filter((h) => h.category === filter);

  const copyRes = async (id: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val.replaceAll(',', ''));
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1400);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Calculation History
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {history.length} locally saved {history.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        {history.length > 0 && (
          confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { onClearAll(); setConfirmClear(false); }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-xl mm-glass text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="mm-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl mm-glass text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )
        )}
      </div>

      {/* Category Filter */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CAT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 cursor-pointer ${
              filter === f.id
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'mm-glass text-slate-700 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="mm-glass rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No saved calculations</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Completed calculations will appear here automatically.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((entry) => (
            <li key={entry.id} className="mm-glass rounded-2xl p-3.5 sm:p-4 space-y-2 min-w-0">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="capitalize truncate">
                  {entry.category}{entry.angleMode ? ` · ${entry.angleMode}` : ''} ·{' '}
                  {new Date(entry.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onReuse(entry)}
                    aria-label="Reuse calculation"
                    title="Reuse"
                    className="p-1.5 rounded-lg hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyRes(entry.id, entry.result)}
                    aria-label="Copy result"
                    title="Copy"
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {copiedId === entry.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    aria-label="Delete record"
                    title="Delete"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-500 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="font-mono text-xs text-slate-600 dark:text-slate-300 break-words">
                {entry.expression} =
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white break-words tabular-nums">
                {entry.result}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
