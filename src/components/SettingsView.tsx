import { useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Vibrate, Volume2, VolumeX } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWA';
import type { AngleMode, AppLanguage, AppSettings } from '../lib/types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onResetSettings: () => void;
  historyCount: number;
}

export function SettingsView({
  settings,
  onUpdate,
  onClearHistory,
  onResetSettings,
  historyCount,
}: SettingsViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [confirmClear, setConfirmClear] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <div className="mm-page-enter space-y-4 w-full min-w-0 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Customize appearance, precision, audio, and app preferences
        </p>
      </div>

      {/* Appearance & Feedback */}
      <section className="mm-glass rounded-2xl divide-y divide-slate-200 dark:divide-slate-800/80">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {settings.theme === 'dark' ? (
              <Moon className="w-5 h-5 text-violet-400 shrink-0" />
            ) : (
              <Sun className="w-5 h-5 text-blue-600 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Dark Blue + Purple or Light</div>
            </div>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-[#0B1120] shrink-0">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onUpdate({ theme: t })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  settings.theme === t ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {settings.soundOn ? (
              <Volume2 className="w-5 h-5 text-blue-500 shrink-0" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Button Sound</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Subtle offline click feedback</div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundOn}
            onClick={() => onUpdate({ soundOn: !settings.soundOn })}
            className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
              settings.soundOn ? 'bg-gradient-to-r from-blue-600 to-violet-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                settings.soundOn ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Vibrate className="w-5 h-5 text-violet-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Haptic Feedback</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Vibration on supported phones</div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.hapticOn}
            onClick={() => onUpdate({ hapticOn: !settings.hapticOn })}
            className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
              settings.hapticOn ? 'bg-gradient-to-r from-blue-600 to-violet-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white transition-transform ${
                settings.hapticOn ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Calculation Preferences */}
      <section className="mm-glass rounded-2xl divide-y divide-slate-200 dark:divide-slate-800/80">
        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Angle Mode</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Default unit for trig functions</div>
          </div>
          <select
            value={settings.angleMode}
            onChange={(e) => onUpdate({ angleMode: e.target.value as AngleMode })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
          >
            <option value="DEG">Degrees (DEG)</option>
            <option value="RAD">Radians (RAD)</option>
            <option value="GRAD">Gradians (GRAD)</option>
          </select>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Decimal Precision</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Fixed decimal places or Auto</div>
          </div>
          <select
            value={String(settings.decimalPrecision)}
            onChange={(e) =>
              onUpdate({
                decimalPrecision: e.target.value === 'auto' ? 'auto' : Number(e.target.value),
              })
            }
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
          >
            <option value="auto">Auto</option>
            {[2, 4, 6, 8, 10, 12].map((d) => (
              <option key={d} value={String(d)}>{d} decimals</option>
            ))}
          </select>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Language</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Interface &amp; voice preference</div>
          </div>
          <select
            value={settings.language}
            onChange={(e) => onUpdate({ language: e.target.value as AppLanguage })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
      </section>

      {/* Install & Data Management */}
      <section className="mm-glass rounded-2xl p-4 space-y-2.5">
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="mm-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Install Math Master App
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide((v) => !v)}
            className="mm-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-blue-500/40 text-blue-600 dark:text-blue-400 text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Install on iPhone / iPad
          </button>
        )}

        {showIOSGuide && (
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#0B1120] rounded-xl p-3">
            Tap the <strong>Share</strong> button in Safari, then select <strong>Add to Home Screen</strong>.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {confirmClear ? (
            <button
              type="button"
              onClick={() => { onClearHistory(); setConfirmClear(false); }}
              className="py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Clear ({historyCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={historyCount === 0}
              className="mm-btn inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear History ({historyCount})
            </button>
          )}
          <button
            type="button"
            onClick={onResetSettings}
            className="mm-btn inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Settings
          </button>
        </div>
      </section>

      {/* About App */}
      <section className="mm-glass rounded-2xl p-4 sm:p-5 space-y-1.5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">About App</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Math Master is an offline-capable scientific calculator, formula reference, step-by-step equation solver, and 2D graphing toolkit.
        </p>
        <p className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600 dark:from-blue-400 dark:to-violet-400 pt-1">
          Created by Keshav Chauhan
        </p>
      </section>
    </div>
  );
}
