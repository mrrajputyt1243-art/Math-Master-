import React from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  Clock,
  Equal,
  FlaskConical,
  Grid2x2,
  ListChecks,
  Mic,
  PenTool,
} from 'lucide-react';
import type { NavTab, ToolId } from '../lib/types';

interface HomeViewProps {
  lastExpression: string | null;
  lastResult: string;
  historyCount: number;
  onNavigateTab: (tab: NavTab) => void;
  onOpenTool: (tool: ToolId) => void;
}

interface QuickCard {
  id: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  tone: string;
  onClick: () => void;
}

export function HomeView({
  lastExpression,
  lastResult,
  historyCount,
  onNavigateTab,
  onOpenTool,
}: HomeViewProps) {
  const cards: QuickCard[] = [
    {
      id: 'scientific',
      title: 'Scientific Calculator',
      subtitle: 'Trig, logs, roots, nPr & nCr',
      icon: FlaskConical,
      tone: 'from-blue-500/20 to-indigo-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30',
      onClick: () => onNavigateTab('scientific'),
    },
    {
      id: 'formulas',
      title: 'Formula Library',
      subtitle: '10 math & physics categories',
      icon: BookOpen,
      tone: 'from-violet-500/20 to-purple-500/20 text-violet-600 dark:text-violet-400 border-violet-500/30',
      onClick: () => onNavigateTab('formulas'),
    },
    {
      id: 'solver',
      title: 'Equation Solver',
      subtitle: 'Linear, quadratic, simultaneous',
      icon: Equal,
      tone: 'from-cyan-500/20 to-blue-500/20 text-cyan-700 dark:text-cyan-400 border-cyan-500/30',
      onClick: () => onOpenTool('solver'),
    },
    {
      id: 'graph',
      title: 'Graph Plotter',
      subtitle: 'Plot, zoom & trace 2D curves',
      icon: Activity,
      tone: 'from-indigo-500/20 to-violet-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
      onClick: () => onOpenTool('graph'),
    },
    {
      id: 'voice',
      title: 'Voice Calculator',
      subtitle: 'English & Hindi speech math',
      icon: Mic,
      tone: 'from-fuchsia-500/20 to-violet-500/20 text-fuchsia-700 dark:text-fuchsia-400 border-fuchsia-500/30',
      onClick: () => onOpenTool('voice'),
    },
    {
      id: 'handwriting',
      title: 'Handwriting Input',
      subtitle: 'Draw equations on canvas',
      icon: PenTool,
      tone: 'from-blue-500/20 to-purple-500/20 text-blue-600 dark:text-purple-400 border-blue-500/30',
      onClick: () => onOpenTool('handwriting'),
    },
    {
      id: 'steps',
      title: 'Step-by-Step Solver',
      subtitle: 'Rules & worked breakdowns',
      icon: ListChecks,
      tone: 'from-sky-500/20 to-indigo-500/20 text-sky-700 dark:text-sky-400 border-sky-500/30',
      onClick: () => onOpenTool('steps'),
    },
    {
      id: 'history',
      title: 'Calculation History',
      subtitle: `${historyCount} saved ${historyCount === 1 ? 'record' : 'records'}`,
      icon: Clock,
      tone: 'from-violet-500/20 to-blue-500/20 text-violet-700 dark:text-violet-300 border-violet-500/30',
      onClick: () => onOpenTool('history'),
    },
  ];

  return (
    <div className="mm-page-enter space-y-5 w-full min-w-0">
      {/* Brand Hero & Live Calculator Display Shortcut */}
      <section className="mm-glass rounded-3xl p-4 sm:p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 mm-glow-accent">
                <Calculator className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  Math Master
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
                  Ultimate Scientific Calculator &amp; Learning Suite
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('calculator')}
            className="mm-btn w-full md:w-auto min-w-[210px] text-left rounded-2xl bg-slate-100/90 dark:bg-[#0B1120]/90 border border-slate-200 dark:border-blue-500/25 px-4 py-3 hover:border-blue-500/60 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Main Display</span>
              <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                Open <ArrowRight className="w-3 h-3" />
              </span>
            </div>
            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate mt-1 tabular-nums">
              {lastExpression ? `${lastExpression} =` : 'Ready to calculate'}
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums truncate mt-0.5">
              {lastResult}
            </div>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('calculator')}
            className="mm-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-xs sm:text-sm font-semibold cursor-pointer mm-glow-accent"
          >
            <Calculator className="w-4 h-4" />
            <span>Normal Calculator</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('tools')}
            className="mm-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-indigo-500/35 bg-white/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 hover:border-violet-500/60 text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Grid2x2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span>All 20+ Tools</span>
          </button>
        </div>
      </section>

      {/* Quick Access Feature Cards */}
      <section aria-label="Quick access">
        <div className="flex items-center justify-between mb-3 px-0.5">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Quick Access
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('tools')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Browse all tools
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="mm-btn mm-glass rounded-2xl p-3.5 sm:p-4 text-left flex flex-col gap-2.5 hover:border-blue-500/50 dark:hover:border-violet-400/50 cursor-pointer min-w-0"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-snug line-clamp-1">
                    {card.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Creator Credit Footer Card */}
      <footer className="text-center pt-1 pb-2">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Created by <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600 dark:from-blue-400 dark:to-violet-400">Keshav Chauhan</span>
        </p>
      </footer>
    </div>
  );
}
