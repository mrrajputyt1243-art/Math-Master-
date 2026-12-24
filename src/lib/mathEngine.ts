import type { AngleMode } from './types';

export interface EvalResult {
  ok: boolean;
  value?: number;
  formatted?: string;
  error?: string;
}

export interface StepItem {
  title: string;
  detail: string;
  rule: string;
}

export interface StepSolution {
  ok: boolean;
  expression: string;
  answer?: string;
  exact?: boolean;
  steps: StepItem[];
  error?: string;
}

type TokenType =
  | 'number'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'bang'
  | 'percent'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

const KNOWN_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  'π': Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  'φ': (1 + Math.sqrt(5)) / 2,
};

const KNOWN_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'ln',
  'log',
  'log2',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'inv',
  'yroot',
  'npr',
  'ncr',
  'floor',
  'ceil',
  'round',
]);

class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalcError';
  }
}

function gamma(z: number): number {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  }
  const zm1 = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (zm1 + i + 1);
  }
  const t = zm1 + p.length - 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, zm1 + 0.5) * Math.exp(-t) * x;
}

export function factorial(n: number): number {
  if (!Number.isFinite(n)) throw new CalcError('Factorial overflow');
  if (Math.abs(n - Math.round(n)) < 1e-12) {
    const k = Math.round(n);
    if (k < 0) throw new CalcError('Factorial undefined for negative integers');
    if (k > 170) throw new CalcError('Overflow: maximum exact factorial is 170!');
    let acc = 1;
    for (let i = 2; i <= k; i++) acc *= i;
    return acc;
  }
  if (n < 0) {
    const res = gamma(n + 1);
    if (!Number.isFinite(res)) throw new CalcError('Factorial undefined for this value');
    return res;
  }
  if (n > 170.5) throw new CalcError('Overflow: result exceeds precision');
  return gamma(n + 1);
}

export function permutations(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
    throw new CalcError('nPr requires non-negative integers');
  }
  if (r > n) throw new CalcError('nPr requires r ≤ n');
  if (n > 170) throw new CalcError('Overflow: n must be ≤ 170');
  let res = 1;
  for (let i = 0; i < r; i++) res *= n - i;
  return res;
}

export function combinations(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
    throw new CalcError('nCr requires non-negative integers');
  }
  if (r > n) throw new CalcError('nCr requires r ≤ n');
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - k + i)) / i;
  }
  return Math.round(res);
}

function cleanZero(val: number): number {
  if (Math.abs(val) < 1e-13) return 0;
  return val;
}

function toRadians(val: number, mode: AngleMode): number {
  if (mode === 'DEG') return (val * Math.PI) / 180;
  if (mode === 'GRAD') return (val * Math.PI) / 200;
  return val;
}

function fromRadians(val: number, mode: AngleMode): number {
  if (mode === 'DEG') return (val * 180) / Math.PI;
  if (mode === 'GRAD') return (val * 200) / Math.PI;
  return val;
}

function evalFunction(name: string, args: number[], angleMode: AngleMode): number {
  if (name === 'yroot') {
    if (args.length !== 2) throw new CalcError('yroot(x, y) expects 2 arguments');
    const [x, y] = args;
    if (y === 0) throw new CalcError('Zeroth root is undefined');
    if (x < 0) {
      if (Math.abs(y % 2) === 1) return -Math.pow(-x, 1 / y);
      throw new CalcError('Even root of a negative number');
    }
    return Math.pow(x, 1 / y);
  }

  if (name === 'npr') {
    if (args.length !== 2) throw new CalcError('nPr(n, r) expects 2 arguments');
    return permutations(args[0], args[1]);
  }

  if (name === 'ncr') {
    if (args.length !== 2) throw new CalcError('nCr(n, r) expects 2 arguments');
    return combinations(args[0], args[1]);
  }

  if (args.length !== 1) throw new CalcError(`${name}() expects 1 argument`);
  const x = args[0];

  switch (name) {
    case 'sin': {
      if (angleMode === 'DEG' && Math.abs(((x % 180) + 180) % 180) < 1e-12) return 0;
      if (angleMode === 'GRAD' && Math.abs(((x % 200) + 200) % 200) < 1e-12) return 0;
      return cleanZero(Math.sin(toRadians(x, angleMode)));
    }
    case 'cos': {
      if (angleMode === 'DEG' && Math.abs((((x % 180) + 180) % 180) - 90) < 1e-12) return 0;
      if (angleMode === 'GRAD' && Math.abs((((x % 200) + 200) % 200) - 100) < 1e-12) return 0;
      return cleanZero(Math.cos(toRadians(x, angleMode)));
    }
    case 'tan': {
      if (angleMode === 'DEG') {
        const mod = ((x % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-12) throw new CalcError(`Undefined: tan(${formatResult(x)}°)`);
        if (Math.abs(mod - 45) < 1e-12) return 1;
        if (Math.abs(mod - 135) < 1e-12) return -1;
        if (Math.abs(mod) < 1e-12) return 0;
      }
      if (angleMode === 'GRAD') {
        const mod = ((x % 200) + 200) % 200;
        if (Math.abs(mod - 100) < 1e-12) throw new CalcError(`Undefined: tan(${formatResult(x)} grad)`);
      }
      const rad = toRadians(x, angleMode);
      if (Math.abs(Math.cos(rad)) < 1e-15) throw new CalcError('Tangent undefined at this angle');
      return cleanZero(Math.tan(rad));
    }
    case 'asin':
      if (x < -1 || x > 1) throw new CalcError('Domain error: asin requires −1 to 1');
      return cleanZero(fromRadians(Math.asin(x), angleMode));
    case 'acos':
      if (x < -1 || x > 1) throw new CalcError('Domain error: acos requires −1 to 1');
      return cleanZero(fromRadians(Math.acos(x), angleMode));
    case 'atan':
      return cleanZero(fromRadians(Math.atan(x), angleMode));
    case 'sinh':
      return Math.sinh(x);
    case 'cosh':
      return Math.cosh(x);
    case 'tanh':
      return Math.tanh(x);
    case 'asinh':
      return Math.asinh(x);
    case 'acosh':
      if (x < 1) throw new CalcError('Domain error: acosh requires x ≥ 1');
      return Math.acosh(x);
    case 'atanh':
      if (x <= -1 || x >= 1) throw new CalcError('Domain error: atanh requires −1 < x < 1');
      return Math.atanh(x);
    case 'ln':
      if (x <= 0) throw new CalcError('Domain error: ln requires x > 0');
      return Math.log(x);
    case 'log':
      if (x <= 0) throw new CalcError('Domain error: log requires x > 0');
      return Math.log10(x);
    case 'log2':
      if (x <= 0) throw new CalcError('Domain error: log₂ requires x > 0');
      return Math.log2(x);
    case 'sqrt':
      if (x < 0) throw new CalcError('Domain error: √ of negative number');
      return Math.sqrt(x);
    case 'cbrt':
      return Math.cbrt(x);
    case 'abs':
      return Math.abs(x);
    case 'exp':
      return Math.exp(x);
    case 'inv':
      if (x === 0) throw new CalcError('Division by zero');
      return 1 / x;
    case 'floor':
      return Math.floor(x);
    case 'ceil':
      return Math.ceil(x);
    case 'round':
      return Math.round(x);
    default:
      throw new CalcError(`Unknown function: ${name}`);
  }
}

function tokenize(raw: string, allowVarX = false): Token[] {
  const input = raw
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll('–', '-')
    .replaceAll('√', 'sqrt')
    .replaceAll('∛', 'cbrt')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replaceAll('⁰', '^0')
    .replaceAll('|', '');

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let num = '';
      let hasDot = false;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) throw new CalcError('Invalid number format');
          hasDot = true;
        }
        num += input[i++];
      }
      if (num === '.') throw new CalcError('Invalid decimal point');

      if (
        i < input.length &&
        (input[i] === 'E' ||
          (input[i] === 'e' && i + 1 < input.length && /[0-9+-]/.test(input[i + 1])))
      ) {
        const save = i;
        let expPart = 'e';
        i++;
        if (i < input.length && (input[i] === '+' || input[i] === '-')) {
          expPart += input[i++];
        }
        let expDigits = '';
        while (i < input.length && /[0-9]/.test(input[i])) {
          expDigits += input[i++];
        }
        if (expDigits.length > 0) num += expPart + expDigits;
        else i = save;
      }

      tokens.push({ type: 'number', value: num });
      continue;
    }

    if (/[a-zA-Zπφ]/.test(ch)) {
      if (ch === 'π' || ch === 'φ') {
        tokens.push({ type: 'ident', value: ch });
        i++;
        continue;
      }

      let id = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        id += input[i++];
      }
      const lower = id.toLowerCase();

      if (lower === 'mod' || lower === 'yroot') {
        tokens.push({ type: 'op', value: lower });
      } else if (lower === 'p') {
        tokens.push({ type: 'op', value: 'npr' });
      } else if (lower === 'c') {
        tokens.push({ type: 'op', value: 'ncr' });
      } else if (lower === 'x') {
        if (allowVarX) tokens.push({ type: 'ident', value: 'x' });
        else tokens.push({ type: 'op', value: '*' });
      } else if (
        KNOWN_FUNCTIONS.has(lower) ||
        lower === 'ans' ||
        lower in KNOWN_CONSTANTS
      ) {
        tokens.push({ type: 'ident', value: lower });
      } else if (allowVarX && lower.startsWith('x') && lower.length > 1) {
        tokens.push({ type: 'ident', value: 'x' });
        i -= id.length - 1;
      } else if (lower.startsWith('e') && lower.length > 1) {
        tokens.push({ type: 'ident', value: 'e' });
        i -= id.length - 1;
      } else {
        throw new CalcError(`Unknown symbol: ${id}`);
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') { tokens.push({ type: 'lparen', value: '(' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'rparen', value: ')' }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'comma', value: ',' }); i++; continue; }
    if (ch === '!') { tokens.push({ type: 'bang', value: '!' }); i++; continue; }
    if (ch === '%') { tokens.push({ type: 'percent', value: '%' }); i++; continue; }

    throw new CalcError(`Unexpected character: ${ch}`);
  }

  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

export function balanceParentheses(expr: string): string {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open++;
    else if (ch === ')' && open > 0) open--;
  }
  return open > 0 ? expr + ')'.repeat(open) : expr;
}

function canStartImplicitMul(tok: Token): boolean {
  return tok.type === 'number' || tok.type === 'lparen' || tok.type === 'ident';
}

class Parser {
  private tokens: Token[];
  private pos = 0;
  private angleMode: AngleMode;
  private ans: number;
  private xValue: number | null;

  constructor(tokens: Token[], angleMode: AngleMode, ans: number, xValue: number | null) {
    this.tokens = tokens;
    this.angleMode = angleMode;
    this.ans = ans;
    this.xValue = xValue;
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'eof', value: '' };
  }

  private consume(): Token {
    const t = this.peek();
    this.pos++;
    return t;
  }

  parse(): number {
    if (this.peek().type === 'eof') throw new CalcError('Empty expression');
    const result = this.parseAddSub();
    if (this.peek().type !== 'eof') throw new CalcError('Unexpected trailing input');
    if (!Number.isFinite(result)) {
      if (Number.isNaN(result)) throw new CalcError('Result is undefined');
      throw new CalcError('Result exceeds numerical range');
    }
    return result;
  }

  private parseTermWithPercent(): { value: number; isPercent: boolean } {
    const startPos = this.pos;
    const value = this.parseMulDiv();
    const prev = this.tokens[this.pos - 1];
    const isPercent =
      prev?.type === 'percent' &&
      this.tokens.slice(startPos, this.pos - 1).every((t) => t.type === 'number');
    return { value, isPercent };
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const rightInfo = this.parseTermWithPercent();
      const right = rightInfo.isPercent ? left * rightInfo.value : rightInfo.value;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const t = this.peek();
      if (
        t.type === 'op' &&
        (t.value === '*' || t.value === '/' || t.value === 'mod' || t.value === 'npr' || t.value === 'ncr')
      ) {
        const op = this.consume().value;
        const right = this.parseUnary();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new CalcError('Division by zero');
          left /= right;
        } else if (op === 'mod') {
          if (right === 0) throw new CalcError('Modulo by zero');
          left = ((left % right) + Math.abs(right)) % Math.abs(right);
          if (left === Math.abs(right)) left = 0;
        } else if (op === 'npr') {
          left = permutations(left, right);
        } else if (op === 'ncr') {
          left = combinations(left, right);
        }
      } else if (canStartImplicitMul(t)) {
        left *= this.parseUnary();
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const t = this.peek();
    if (t.type === 'op' && t.value === '-') { this.consume(); return -this.parseUnary(); }
    if (t.type === 'op' && t.value === '+') { this.consume(); return this.parseUnary(); }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    const t = this.peek();
    if (t.type === 'op' && (t.value === '^' || t.value === 'yroot')) {
      const op = this.consume().value;
      const exponent = this.parseUnary();
      if (op === 'yroot') {
        if (exponent === 0) throw new CalcError('Zeroth root is undefined');
        if (base < 0) {
          if (Math.abs(exponent % 2) === 1) return -Math.pow(-base, 1 / exponent);
          throw new CalcError('Even root of a negative number');
        }
        return Math.pow(base, 1 / exponent);
      }
      const res = Math.pow(base, exponent);
      if (Number.isNaN(res)) throw new CalcError('Undefined in real numbers');
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (true) {
      const t = this.peek();
      if (t.type === 'bang') { this.consume(); val = factorial(val); }
      else if (t.type === 'percent') { this.consume(); val = val / 100; }
      else break;
    }
    return val;
  }

  private parsePrimary(): number {
    const t = this.peek();

    if (t.type === 'number') {
      this.consume();
      const num = Number(t.value);
      if (Number.isNaN(num)) throw new CalcError('Invalid number');
      return num;
    }

    if (t.type === 'lparen') {
      this.consume();
      if (this.peek().type === 'rparen') throw new CalcError('Empty parentheses');
      const val = this.parseAddSub();
      if (this.peek().type !== 'rparen') throw new CalcError('Unbalanced parentheses');
      this.consume();
      return val;
    }

    if (t.type === 'ident') {
      this.consume();
      if (t.value === 'x' && this.xValue !== null) return this.xValue;
      if (t.value === 'ans') return this.ans;
      if (t.value in KNOWN_CONSTANTS) return KNOWN_CONSTANTS[t.value];

      if (KNOWN_FUNCTIONS.has(t.value)) {
        if (this.peek().type === 'lparen') {
          this.consume();
          const args: number[] = [];
          if (this.peek().type === 'rparen') throw new CalcError(`${t.value}() requires an argument`);
          args.push(this.parseAddSub());
          while (this.peek().type === 'comma') {
            this.consume();
            args.push(this.parseAddSub());
          }
          if (this.peek().type !== 'rparen') throw new CalcError('Unbalanced parentheses');
          this.consume();
          return evalFunction(t.value, args, this.angleMode);
        }
        const arg = this.parseUnary();
        return evalFunction(t.value, [arg], this.angleMode);
      }
      throw new CalcError(`Unknown identifier: ${t.value}`);
    }

    if (t.type === 'eof') throw new CalcError('Incomplete expression');
    throw new CalcError(`Unexpected token: ${t.value}`);
  }
}

export function formatResult(
  val: number,
  forceScientific = false,
  precision: number | 'auto' = 'auto',
): string {
  if (!Number.isFinite(val)) return 'Error';
  if (val === 0) return '0';

  const abs = Math.abs(val);

  if (forceScientific || abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    const digits = precision === 'auto' ? 8 : Math.max(1, Math.min(12, precision));
    const expStr = val.toExponential(digits);
    const [mantissa, exp] = expStr.split('e');
    const cleanMantissa = precision === 'auto' ? mantissa.replace(/\.?0+$/, '') : mantissa;
    return `${cleanMantissa}e${exp}`;
  }

  if (typeof precision === 'number') {
    const fixed = val.toFixed(Math.max(0, Math.min(12, precision)));
    const [intPart, decPart] = fixed.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }

  const rounded = Number(val.toPrecision(12));
  const str = String(rounded);
  if (!str.includes('e') && !str.includes('E')) {
    const [intPart, decPart] = str.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }
  return str;
}

export function formatRawForExpression(val: number): string {
  if (!Number.isFinite(val) || val === 0) return '0';
  return String(Number(val.toPrecision(12))).replace('e+', 'E').replace('e', 'E');
}

export function evaluateExpression(
  expression: string,
  angleMode: AngleMode,
  ans: number,
  forceScientific = false,
  precision: number | 'auto' = 'auto',
): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) return { ok: true, value: 0, formatted: '0' };
  try {
    const balanced = balanceParentheses(trimmed);
    const tokens = tokenize(balanced, false);
    const parser = new Parser(tokens, angleMode, ans, null);
    const value = cleanZero(parser.parse());
    return {
      ok: true,
      value,
      formatted: formatResult(value, forceScientific, precision),
    };
  } catch (err) {
    if (err instanceof CalcError) return { ok: false, error: err.message };
    return { ok: false, error: 'Invalid expression' };
  }
}

/** Evaluates a single-variable function f(x) safely for the Graph Plotter */
export function compileFunctionOfX(
  rawExpr: string,
  angleMode: AngleMode,
): { ok: true; fn: (x: number) => number | null } | { ok: false; error: string } {
  const cleaned = rawExpr.trim().replace(/^y\s*=\s*/i, '').replace(/^f\(x\)\s*=\s*/i, '');
  if (!cleaned) return { ok: false, error: 'Enter a function of x, e.g. x^2 or sin(x)' };
  try {
    const balanced = balanceParentheses(cleaned);
    const tokens = tokenize(balanced, true);
    // Probe one sample point to catch syntax errors eagerly
    const probe = new Parser(tokens, angleMode, 0, 1);
    try {
      probe.parse();
    } catch (e) {
      if (e instanceof CalcError && /Syntax|Unexpected|Unknown|Unbalanced|Incomplete|Empty/.test(e.message)) {
        return { ok: false, error: e.message };
      }
    }
    const fn = (x: number): number | null => {
      try {
        const p = new Parser(tokens, angleMode, 0, x);
        const y = p.parse();
        return Number.isFinite(y) ? y : null;
      } catch {
        return null;
      }
    };
    return { ok: true, fn };
  } catch (err) {
    return { ok: false, error: err instanceof CalcError ? err.message : 'Invalid function' };
  }
}

export function isPreviewMeaningful(expr: string): boolean {
  const trimmed = expr.trim();
  if (!trimmed) return false;
  return /[+\-−×÷*/^%!()√∛a-zA-Zπφ]/.test(trimmed);
}

/** Produces a transparent, rule-based step-by-step trace for an arithmetic/scientific expression */
export function generateStepByStep(
  expression: string,
  angleMode: AngleMode,
  ans: number,
  precision: number | 'auto' = 'auto',
): StepSolution {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, expression: '', steps: [], error: 'Enter an expression to solve.' };
  }

  const finalEval = evaluateExpression(trimmed, angleMode, ans, false, precision);
  if (!finalEval.ok || finalEval.value === undefined || finalEval.formatted === undefined) {
    return { ok: false, expression: trimmed, steps: [], error: finalEval.error ?? 'Invalid expression' };
  }

  const steps: StepItem[] = [];
  let working = balanceParentheses(trimmed)
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-');

  steps.push({
    title: 'Normalize expression',
    detail: working,
    rule: `Input parsed in ${angleMode} angle mode`,
  });

  // Replace known constants visually
  if (/[πφ]|(?<![a-zA-Z])e(?![a-zA-Z0-9+-])/.test(working)) {
    const replaced = working
      .replaceAll('π', formatResult(Math.PI, false, 6))
      .replaceAll('φ', formatResult((1 + Math.sqrt(5)) / 2, false, 6))
      .replace(/(?<![a-zA-Z])e(?![a-zA-Z0-9+-])/g, formatResult(Math.E, false, 6));
    steps.push({
      title: 'Substitute constants',
      detail: replaced,
      rule: 'Replace π, e, φ with numerical approximations',
    });
    working = replaced;
  }

  // Evaluate functions first
  const fnPattern = /(sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|ln|log2|log|sqrt|cbrt|abs|exp|inv|√|∛)\(([^()]+)\)/;
  let guard = 0;
  while (fnPattern.test(working) && guard < 10) {
    guard++;
    const match = working.match(fnPattern);
    if (!match) break;
    const sub = evaluateExpression(match[0], angleMode, ans, false, 'auto');
    if (!sub.ok || sub.value === undefined) break;
    const subText = formatResult(sub.value, false, 6).replaceAll(',', '');
    working = working.replace(match[0], subText);
    steps.push({
      title: `Evaluate ${match[1]}(${match[2]})`,
      detail: `${match[0]} = ${subText}  →  ${working}`,
      rule: 'Functions (BODMAS / PEMDAS priority)',
    });
  }

  // Evaluate simple factorials
  const factPattern = /(-?\d+(?:\.\d+)?)!/;
  guard = 0;
  while (factPattern.test(working) && guard < 6) {
    guard++;
    const match = working.match(factPattern);
    if (!match) break;
    const sub = evaluateExpression(match[0], angleMode, ans, false, 'auto');
    if (!sub.ok || sub.value === undefined) break;
    const subText = formatResult(sub.value, false, 'auto').replaceAll(',', '');
    working = working.replace(match[0], subText);
    steps.push({
      title: `Compute factorial ${match[0]}`,
      detail: `${match[0]} = ${subText}  →  ${working}`,
      rule: 'n! = n × (n−1) × ... × 1',
    });
  }

  // Evaluate powers
  const powPattern = /(-?\d+(?:\.\d+)?)\s*\^\s*(-?\d+(?:\.\d+)?)/;
  guard = 0;
  while (powPattern.test(working) && guard < 6) {
    guard++;
    const match = working.match(powPattern);
    if (!match) break;
    const sub = evaluateExpression(match[0], angleMode, ans, false, 'auto');
    if (!sub.ok || sub.value === undefined) break;
    const subText = formatResult(sub.value, false, 'auto').replaceAll(',', '');
    working = working.replace(match[0], subText);
    steps.push({
      title: `Evaluate exponent ${match[0]}`,
      detail: `${match[0]} = ${subText}  →  ${working}`,
      rule: 'Orders / Exponents before ×, ÷, +, −',
    });
  }

  const isExact =
    Math.abs(finalEval.value - Math.round(finalEval.value)) < 1e-12 ||
    (String(finalEval.value).length <= 8 && !/[πeφ]|sin|cos|tan|log|ln|sqrt|cbrt/.test(trimmed));

  steps.push({
    title: 'Final result',
    detail: `${trimmed} = ${finalEval.formatted}`,
    rule: isExact ? 'Exact value' : 'Rounded numerical approximation',
  });

  return {
    ok: true,
    expression: trimmed,
    answer: finalEval.formatted,
    exact: isExact,
    steps,
  };
}
