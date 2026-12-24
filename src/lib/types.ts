export type AngleMode = 'DEG' | 'RAD' | 'GRAD';
export type ThemeMode = 'dark' | 'light';
export type AppLanguage = 'en' | 'hi';

export type NavTab = 'home' | 'calculator' | 'scientific' | 'formulas' | 'tools';

export type ToolId =
  | 'solver'
  | 'graph'
  | 'voice'
  | 'handwriting'
  | 'steps'
  | 'fraction'
  | 'percentage'
  | 'hcf'
  | 'lcm'
  | 'average'
  | 'prime'
  | 'ratio'
  | 'proportion'
  | 'statistics'
  | 'area'
  | 'perimeter'
  | 'volume'
  | 'surfaceArea'
  | 'unit'
  | 'speed'
  | 'interest'
  | 'history'
  | 'settings';

export type HistoryCategory = 'normal' | 'scientific' | 'solver' | 'voice' | 'handwriting' | 'tool';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawResult?: number;
  angleMode?: AngleMode;
  category: HistoryCategory;
  timestamp: number;
}

export interface AppSettings {
  theme: ThemeMode;
  soundOn: boolean;
  hapticOn: boolean;
  decimalPrecision: number | 'auto';
  angleMode: AngleMode;
  language: AppLanguage;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  soundOn: true,
  hapticOn: true,
  decimalPrecision: 'auto',
  angleMode: 'DEG',
  language: 'en',
};

export type FormulaCategory =
  | 'Algebra'
  | 'Arithmetic'
  | 'Geometry'
  | 'Mensuration'
  | 'Trigonometry'
  | 'Coordinate Geometry'
  | 'Statistics'
  | 'Probability'
  | 'Calculus'
  | 'Physics';

export const FORMULA_CATEGORIES: FormulaCategory[] = [
  'Algebra',
  'Arithmetic',
  'Geometry',
  'Mensuration',
  'Trigonometry',
  'Coordinate Geometry',
  'Statistics',
  'Probability',
  'Calculus',
  'Physics',
];

export interface FormulaItem {
  id: string;
  category: FormulaCategory;
  name: string;
  expression: string;
  symbols: string;
  example: string;
}

export interface MathConstant {
  id: string;
  symbol: string;
  name: string;
  insertToken: string;
  value: number;
  displayValue: string;
  unit?: string;
}

export const MATH_CONSTANTS: MathConstant[] = [
  { id: 'pi', symbol: 'π', name: 'Pi', insertToken: 'π', value: Math.PI, displayValue: '3.1415926536' },
  { id: 'e', symbol: 'e', name: 'Euler’s number', insertToken: 'e', value: Math.E, displayValue: '2.7182818285' },
  { id: 'phi', symbol: 'φ', name: 'Golden ratio', insertToken: 'φ', value: (1 + Math.sqrt(5)) / 2, displayValue: '1.6180339887' },
  { id: 'c', symbol: 'c', name: 'Speed of light', insertToken: '299792458', value: 299792458, displayValue: '2.99792458×10⁸', unit: 'm/s' },
  { id: 'g', symbol: 'g₀', name: 'Standard gravity', insertToken: '9.80665', value: 9.80665, displayValue: '9.80665', unit: 'm/s²' },
  { id: 'h', symbol: 'h', name: 'Planck constant', insertToken: '6.62607015E-34', value: 6.62607015e-34, displayValue: '6.62607015×10⁻³⁴', unit: 'J·s' },
];
