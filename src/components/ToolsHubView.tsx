import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Box,
  Clock,
  Divide,
  Equal,
  Gauge,
  Hash,
  Layers,
  ListChecks,
  Mic,
  Percent,
  PenTool,
  PieChart,
  Scale,
  Settings,
  Shapes,
  Sigma,
  Square,
  TrendingUp,
} from 'lucide-react';
import type { ToolId } from '../lib/types';

interface ToolCard {
  id: ToolId;
  name: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  group: 'core' | 'calculators' | 'utility';
}

const TOOLS: ToolCard[] = [
  // Featured Smart Tools
  { id: 'solver', name: 'Equation Solver', desc: 'Linear, quadratic, cubic & systems', icon: Equal, group: 'core' },
  { id: 'graph', name: 'Graph Plotter', desc: 'Interactive 2D curve plotting', icon: Activity, group: 'core' },
  { id: 'voice', name: 'Voice Calculator', desc: 'English & Hindi speech math', icon: Mic, group: 'core' },
  { id: 'handwriting', name: 'Handwriting Math', desc: 'Draw equations on canvas', icon: PenTool, group: 'core' },
  { id: 'steps', name: 'Step-by-Step', desc: 'Detailed rule-based solutions', icon: ListChecks, group: 'core' },

  // 16 Additional Calculators
  { id: 'fraction', name: 'Fraction', desc: 'Add, sub, mul, div & simplify', icon: Divide, group: 'calculators' },
  { id: 'percentage', name: 'Percentage', desc: '% of value, markup & change', icon: Percent, group: 'calculators' },
  { id: 'hcf', name: 'HCF (GCD)', desc: 'Greatest common divisor', icon: Hash, group: 'calculators' },
  { id: 'lcm', name: 'LCM', desc: 'Least common multiple', icon: Layers, group: 'calculators' },
  { id: 'average', name: 'Average', desc: 'Mean, median, mode & range', icon: BarChart3, group: 'calculators' },
  { id: 'prime', name: 'Prime Checker', desc: 'Primality & prime factors', icon: Sigma, group: 'calculators' },
  { id: 'ratio', name: 'Ratio', desc: 'Simplify A : B ratios', icon: Scale, group: 'calculators' },
  { id: 'proportion', name: 'Proportion', desc: 'Solve A : B = C : x', icon: PieChart, group: 'calculators' },
  { id: 'statistics', name: 'Statistics', desc: 'Std dev, variance & quartiles', icon: BarChart3, group: 'calculators' },
  { id: 'area', name: 'Area', desc: '2D shapes area calculator', icon: Square, group: 'calculators' },
  { id: 'perimeter', name: 'Perimeter', desc: '2D shapes perimeter', icon: Shapes, group: 'calculators' },
  { id: 'volume', name: 'Volume', desc: '3D solids volume calculator', icon: Box, group: 'calculators' },
  { id: 'surfaceArea', name: 'Surface Area', desc: '3D solids surface area', icon: Layers, group: 'calculators' },
  { id: 'unit', name: 'Unit Converter', desc: 'Length, mass, temp, data & more', icon: ArrowLeftRight, group: 'calculators' },
  { id: 'speed', name: 'Speed / Distance', desc: 'Solve speed, distance, or time', icon: Gauge, group: 'calculators' },
  { id: 'interest', name: 'Interest', desc: 'Simple & compound interest', icon: TrendingUp, group: 'calculators' },

  // Utilities
  { id: 'history', name: 'History', desc: 'Saved calculations & reuse', icon: Clock, group: 'utility' },
  { id: 'settings', name: 'Settings', desc: 'Theme, sound, precision & about', icon: Settings, group: 'utility' },
];

export function ToolsHubView({ onSelectTool }: { onSelectTool: (id: ToolId) => void }) {
  const renderGroup = (title: string, group: ToolCard['group']) => {
    const items = TOOLS.filter((t) => t.group === group);
    return (
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400 px-0.5">
          {title}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {items.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className="mm-btn mm-glass rounded-2xl p-3.5 text-left flex flex-col gap-2 hover:border-blue-500/50 dark:hover:border-violet-400/50 cursor-pointer min-w-0"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {tool.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {tool.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="mm-page-enter space-y-5 w-full min-w-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Math Tools
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Equation solver, graph plotter, voice &amp; handwriting input, and 16 specialized calculators
        </p>
      </div>

      {renderGroup('Smart Tools & Graphing', 'core')}
      {renderGroup('Additional Calculators', 'calculators')}
      {renderGroup('App & Records', 'utility')}
    </div>
  );
}
