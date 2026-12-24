import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Clock,
  FlaskConical,
  Grid2x2,
  Home,
  Moon,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import { HomeView } from './components/HomeView';
import { CalculatorView } from './components/CalculatorView';
import { FormulasView } from './components/FormulasView';
import { EquationSolverView } from './components/EquationSolverView';
import { GraphPlotterView } from './components/GraphPlotterView';
import {
  HandwritingCalcView,
  StepSolverView,
  VoiceCalcView,
} from './components/VoiceHandwritingViews';
import { ToolsHubView } from './components/ToolsHubView';
import { AdditionalCalculatorView } from './components/AdditionalCalculators';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { useOnlineStatus } from './hooks/usePWA';
import { triggerFeedback, type ToneKind } from './lib/feedback';
import { formatRawForExpression, formatResult } from './lib/mathEngine';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type HistoryCategory,
  type HistoryEntry,
  type NavTab,
  type ToolId,
} from './lib/types';

const SETTINGS_KEY = 'math_master_settings';
const HISTORY_KEY = 'math_master_history';

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJSON<Partial<AppSettings>>(SETTINGS_KEY, {}),
  }));
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readJSON<HistoryEntry[]>(HISTORY_KEY, []),
  );

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);

  const [expression, setExpression] = useState('');
  const [lastExpression, setLastExpression] = useState<string | null>(null);
  const [ans, setAns] = useState<number>(0);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [stepsSeed, setStepsSeed] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#0B1020' : '#EEF2FF');
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const feedback = useCallback(
    (kind: ToneKind) => triggerFeedback(kind, settings.soundOn, settings.hapticOn),
    [settings.soundOn, settings.hapticOn],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const addHistory = useCallback(
    (expr: string, result: string, category: HistoryCategory, rawResult?: number) => {
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        expression: expr,
        result,
        rawResult,
        angleMode: category === 'scientific' || category === 'normal' ? settings.angleMode : undefined,
        category,
        timestamp: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 150));
    },
    [settings.angleMode],
  );

  const handleEvaluateSuccess = useCallback(
    (expr: string, value: number, formatted: string, category: HistoryCategory) => {
      setLastExpression(expr);
      setAns(value);
      setExpression(formatRawForExpression(value));
      setJustEvaluated(true);
      addHistory(expr, formatted, category, value);
    },
    [addHistory],
  );

  const handleClearAll = useCallback(() => {
    if (expression.length > 0 && !justEvaluated) {
      setExpression('');
    } else {
      setExpression('');
      setLastExpression(null);
      setAns(0);
      setJustEvaluated(false);
    }
  }, [expression, justEvaluated]);

  const navigateTab = useCallback(
    (tab: NavTab) => {
      feedback('digit');
      setActiveTool(null);
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [feedback],
  );

  const openTool = useCallback(
    (tool: ToolId) => {
      feedback('digit');
      setActiveTool(tool);
      setActiveTab('tools');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [feedback],
  );

  const handleReuseHistory = useCallback(
    (entry: HistoryEntry) => {
      feedback('op');
      if (entry.category === 'scientific') {
        setExpression(entry.expression);
        setJustEvaluated(false);
        setActiveTool(null);
        setActiveTab('scientific');
      } else {
        setExpression(entry.rawResult !== undefined ? formatRawForExpression(entry.rawResult) : entry.expression);
        setJustEvaluated(false);
        setActiveTool(null);
        setActiveTab('calculator');
      }
    },
    [feedback],
  );

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'calculator', label: 'Calc', icon: Calculator },
    { id: 'scientific', label: 'Scientific', icon: FlaskConical },
    { id: 'formulas', label: 'Formulas', icon: BookOpen },
    { id: 'tools', label: 'Tools', icon: Grid2x2 },
  ];

  const renderToolContent = () => {
    if (!activeTool) return <ToolsHubView onSelectTool={openTool} />;
    if (activeTool === 'solver') {
      return (
        <EquationSolverView
          onRecordHistory={(eq, res) => addHistory(eq, res, 'solver')}
        />
      );
    }
    if (activeTool === 'graph') {
      return <GraphPlotterView angleMode={settings.angleMode} theme={settings.theme} />;
    }
    if (activeTool === 'voice') {
      return (
        <VoiceCalcView
          angleMode={settings.angleMode}
          decimalPrecision={settings.decimalPrecision}
          onRecordHistory={(e, r, c) => addHistory(e, r, c)}
          onUseInCalculator={(expr) => {
            setExpression(expr);
            setJustEvaluated(false);
            setActiveTool(null);
            setActiveTab('scientific');
          }}
        />
      );
    }
    if (activeTool === 'handwriting') {
      return (
        <HandwritingCalcView
          angleMode={settings.angleMode}
          decimalPrecision={settings.decimalPrecision}
          onRecordHistory={(e, r, c) => addHistory(e, r, c)}
        />
      );
    }
    if (activeTool === 'steps') {
      return (
        <StepSolverView
          initialExpression={stepsSeed}
          angleMode={settings.angleMode}
          decimalPrecision={settings.decimalPrecision}
          onRecordHistory={(e, r, c) => addHistory(e, r, c)}
        />
      );
    }
    if (activeTool === 'history') {
      return (
        <HistoryView
          history={history}
          onReuse={handleReuseHistory}
          onDelete={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
          onClearAll={() => setHistory([])}
        />
      );
    }
    if (activeTool === 'settings') {
      return (
        <SettingsView
          settings={settings}
          onUpdate={updateSettings}
          onClearHistory={() => setHistory([])}
          onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
          historyCount={history.length}
        />
      );
    }
    return (
      <div className="max-w-2xl mx-auto">
        <AdditionalCalculatorView
          toolId={activeTool}
          onRecordHistory={(expr, res) => addHistory(expr, res, 'tool')}
        />
      </div>
    );
  };

  return (
    <div className="mm-bg min-h-screen w-full max-w-full overflow-x-hidden flex flex-col">
      {/* Compact Sticky Top Header (Safe-Area Aware) */}
      <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/80 dark:border-indigo-500/20 bg-white/80 dark:bg-[#0B1020]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto h-13 px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {activeTab === 'tools' && activeTool ? (
              <button
                type="button"
                onClick={() => setActiveTool(null)}
                aria-label="Back to tools"
                className="mm-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Tools</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTab('home')}
                className="flex items-center gap-2 cursor-pointer min-w-0"
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
                  <Calculator className="w-4 h-4 text-white" />
                </span>
                <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  Math Master
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="mm-btn w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 cursor-pointer"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => openTool('history')}
              aria-label="Open history"
              className={`mm-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                activeTool === 'history'
                  ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80'
              }`}
            >
              <Clock className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openTool('settings')}
              aria-label="Open settings"
              className={`mm-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                activeTool === 'settings'
                  ? 'bg-violet-500/20 text-violet-600 dark:text-violet-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-4 pb-24 min-w-0">
        {activeTab === 'home' && (
          <HomeView
            lastExpression={lastExpression}
            lastResult={formatResult(ans, false, settings.decimalPrecision)}
            historyCount={history.length}
            onNavigateTab={navigateTab}
            onOpenTool={openTool}
          />
        )}

        {(activeTab === 'calculator' || activeTab === 'scientific') && (
          <CalculatorView
            mode={activeTab === 'scientific' ? 'scientific' : 'normal'}
            expression={expression}
            onExpressionChange={setExpression}
            lastExpression={lastExpression}
            ans={ans}
            justEvaluated={justEvaluated}
            angleMode={settings.angleMode}
            onAngleModeChange={(m) => updateSettings({ angleMode: m })}
            decimalPrecision={settings.decimalPrecision}
            onEvaluateSuccess={handleEvaluateSuccess}
            onSetJustEvaluated={setJustEvaluated}
            onClearAll={handleClearAll}
            onOpenSteps={(expr) => {
              setStepsSeed(expr);
              openTool('steps');
            }}
            onFeedback={feedback}
          />
        )}

        {activeTab === 'formulas' && <FormulasView />}

        {activeTab === 'tools' && renderToolContent()}
      </main>

      {/* Non-intrusive Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-full bg-amber-600 text-white text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shadow-lg"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline — Core calculator works locally</span>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (5 Tabs, Safe-Area Aware) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-30 pb-safe border-t border-slate-200/80 dark:border-indigo-500/20 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-md"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-15 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`mm-btn flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 px-1 ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-10 h-7 rounded-xl transition-colors ${
                    active ? 'bg-gradient-to-r from-blue-500/20 to-violet-500/20' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
