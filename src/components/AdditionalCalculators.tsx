import { useState } from 'react';
import type { ToolId } from '../lib/types';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x || 1;
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b);
}

function parseList(raw: string): number[] {
  return raw
    .split(/[,\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
}

function primeFactors(n: number): number[] {
  const out: number[] = [];
  let v = Math.abs(Math.floor(n));
  let d = 2;
  while (v > 1 && d * d <= v) {
    while (v % d === 0) { out.push(d); v /= d; }
    d++;
  }
  if (v > 1) out.push(v);
  return out;
}

function isPrime(n: number): boolean {
  const v = Math.floor(n);
  if (v < 2) return false;
  if (v === 2) return true;
  if (v % 2 === 0) return false;
  for (let i = 3; i * i <= v; i += 2) if (v % i === 0) return false;
  return true;
}

const inputCls =
  'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0';
const resultCardCls =
  'rounded-xl bg-gradient-to-r from-blue-500/12 to-violet-500/12 border border-blue-500/30 p-3.5 font-mono text-sm text-slate-900 dark:text-white space-y-1 break-words';
const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

export function AdditionalCalculatorView({
  toolId,
  onRecordHistory,
}: {
  toolId: ToolId;
  onRecordHistory: (expr: string, result: string) => void;
}) {
  // Shared generic states per tool (compact & isolated)
  const [n1, setN1] = useState('1');
  const [d1, setD1] = useState('2');
  const [n2, setN2] = useState('1');
  const [d2, setD2] = useState('3');
  const [fOp, setFOp] = useState<'+' | '-' | '×' | '÷'>('+');

  const [pA, setPA] = useState('15');
  const [pB, setPB] = useState('500');

  const [listInput, setListInput] = useState('12, 18, 24, 30');
  const [primeInput, setPrimeInput] = useState('97');

  const [rA, setRA] = useState('12');
  const [rB, setRB] = useState('18');
  const [rC, setRC] = useState('24');

  const [shape, setShape] = useState('circle');
  const [dim1, setDim1] = useState('5');
  const [dim2, setDim2] = useState('10');
  const [dim3, setDim3] = useState('4');

  const [unitCat, setUnitCat] = useState<'length' | 'weight' | 'temp' | 'area' | 'volume' | 'speed' | 'time' | 'data'>('length');
  const [unitVal, setUnitVal] = useState('1');
  const [fromU, setFromU] = useState('km');
  const [toU, setToU] = useState('m');

  const [sdtMode, setSdtMode] = useState<'speed' | 'distance' | 'time'>('speed');
  const [sdtA, setSdtA] = useState('120');
  const [sdtB, setSdtB] = useState('2');

  const [principal, setPrincipal] = useState('10000');
  const [rate, setRate] = useState('8');
  const [years, setYears] = useState('3');
  const [freq, setFreq] = useState('1');

  const saveBtn = (expr: string, res: string) => (
    <button
      type="button"
      onClick={() => onRecordHistory(expr, res)}
      className="mt-2 inline-flex px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
    >
      Save to History
    </button>
  );

  // 1. Fraction Calculator
  if (toolId === 'fraction') {
    const a = Number(n1), b = Number(d1), c = Number(n2), d = Number(d2);
    let num = 0, den = 1, err = '';
    if (b === 0 || d === 0) err = 'Denominator cannot be zero.';
    else if (fOp === '+') { num = a * d + c * b; den = b * d; }
    else if (fOp === '-') { num = a * d - c * b; den = b * d; }
    else if (fOp === '×') { num = a * c; den = b * d; }
    else if (c === 0) err = 'Cannot divide by zero fraction.';
    else { num = a * d; den = b * c; }

    const g = gcd(num, den);
    const sign = (num < 0) !== (den < 0) ? -1 : 1;
    const rn = Math.abs(num) / g, rd = Math.abs(den) / g;
    const whole = Math.floor(rn / rd), rem = rn % rd;
    const simplified = rd === 1 ? `${sign * rn}` : `${sign * rn}/${rd}`;
    const dec = (sign * rn) / rd;

    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Fraction Calculator</h2>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center">
          <div className="space-y-2">
            <input type="number" value={n1} onChange={(e) => setN1(e.target.value)} className={inputCls} placeholder="Num 1" aria-label="Numerator 1" />
            <div className="h-px bg-slate-400/50" />
            <input type="number" value={d1} onChange={(e) => setD1(e.target.value)} className={inputCls} placeholder="Den 1" aria-label="Denominator 1" />
          </div>
          <select value={fOp} onChange={(e) => setFOp(e.target.value as '+' | '-' | '×' | '÷')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-2.5 py-2 font-mono text-lg text-blue-600 dark:text-blue-400">
            <option value="+">+</option>
            <option value="-">−</option>
            <option value="×">×</option>
            <option value="÷">÷</option>
          </select>
          <div className="space-y-2">
            <input type="number" value={n2} onChange={(e) => setN2(e.target.value)} className={inputCls} placeholder="Num 2" aria-label="Numerator 2" />
            <div className="h-px bg-slate-400/50" />
            <input type="number" value={d2} onChange={(e) => setD2(e.target.value)} className={inputCls} placeholder="Den 2" aria-label="Denominator 2" />
          </div>
        </div>
        {err ? <p className="text-xs text-rose-500">{err}</p> : (
          <div className={resultCardCls}>
            <div className="text-xl font-bold">{simplified}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Decimal: {Number(dec.toPrecision(8))}
              {rd !== 1 && whole > 0 ? `  ·  Mixed: ${sign * whole} ${rem}/${rd}` : ''}
            </div>
            {saveBtn(`${n1}/${d1} ${fOp} ${n2}/${d2}`, simplified)}
          </div>
        )}
      </div>
    );
  }

  // 2. Percentage Calculator
  if (toolId === 'percentage') {
    const x = Number(pA), y = Number(pB);
    const ofVal = (x / 100) * y;
    const isWhatPct = y !== 0 ? (x / y) * 100 : null;
    const pctChange = x !== 0 ? ((y - x) / Math.abs(x)) * 100 : null;
    const addPct = y + ofVal;
    const subPct = y - ofVal;
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Percentage Calculator</h2>
        <div className="grid grid-cols-2 gap-3">
          <label><span className={labelCls}>Value X</span><input type="number" value={pA} onChange={(e) => setPA(e.target.value)} className={inputCls} /></label>
          <label><span className={labelCls}>Value Y</span><input type="number" value={pB} onChange={(e) => setPB(e.target.value)} className={inputCls} /></label>
        </div>
        <div className={resultCardCls}>
          <div>{x}% of {y} = <strong>{Number(ofVal.toPrecision(10))}</strong></div>
          <div>{y} + {x}% = <strong>{Number(addPct.toPrecision(10))}</strong> · {y} − {x}% = <strong>{Number(subPct.toPrecision(10))}</strong></div>
          {isWhatPct !== null && <div>{x} is <strong>{Number(isWhatPct.toPrecision(6))}%</strong> of {y}</div>}
          {pctChange !== null && <div>Change from {x} → {y}: <strong>{pctChange >= 0 ? '+' : ''}{Number(pctChange.toPrecision(6))}%</strong></div>}
          {saveBtn(`${x}% of ${y}`, String(Number(ofVal.toPrecision(10))))}
        </div>
      </div>
    );
  }

  // 3 & 4. HCF / LCM
  if (toolId === 'hcf' || toolId === 'lcm') {
    const nums = parseList(listInput).map((n) => Math.abs(Math.round(n))).filter((n) => n > 0);
    const val =
      nums.length >= 2
        ? toolId === 'hcf'
          ? nums.reduce((acc, v) => gcd(acc, v))
          : nums.reduce((acc, v) => lcm(acc, v))
        : null;
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {toolId === 'hcf' ? 'HCF (GCD) Calculator' : 'LCM Calculator'}
        </h2>
        <label>
          <span className={labelCls}>Enter positive integers (comma or space separated)</span>
          <input type="text" value={listInput} onChange={(e) => setListInput(e.target.value)} className={inputCls} />
        </label>
        {val === null ? (
          <p className="text-xs text-slate-500">Enter at least two positive integers.</p>
        ) : (
          <div className={resultCardCls}>
            <div className="text-2xl font-bold">{toolId.toUpperCase()} = {val.toLocaleString()}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Factors: {nums.slice(0, 5).map((n) => `${n} = ${primeFactors(n).join('×') || '1'}`).join(' · ')}
            </div>
            {saveBtn(`${toolId.toUpperCase()}(${nums.join(', ')})`, String(val))}
          </div>
        )}
      </div>
    );
  }

  // 5 & 9. Average & Statistics
  if (toolId === 'average' || toolId === 'statistics') {
    const nums = parseList(listInput).sort((u, v) => u - v);
    const n = nums.length;
    const sum = nums.reduce((s, v) => s + v, 0);
    const mean = n ? sum / n : 0;
    const mid = Math.floor(n / 2);
    const median = n === 0 ? 0 : n % 2 === 1 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
    const freqMap = new Map<number, number>();
    let maxF = 0;
    for (const v of nums) {
      const f = (freqMap.get(v) ?? 0) + 1;
      freqMap.set(v, f);
      if (f > maxF) maxF = f;
    }
    const modes = maxF > 1 ? Array.from(freqMap.entries()).filter(([, f]) => f === maxF).map(([v]) => v) : [];
    const popVar = n ? nums.reduce((s, v) => s + (v - mean) ** 2, 0) / n : 0;
    const sampVar = n > 1 ? nums.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
    const q = (arr: number[]) => {
      if (arr.length === 0) return 0;
      const m = Math.floor(arr.length / 2);
      return arr.length % 2 ? arr[m] : (arr[m - 1] + arr[m]) / 2;
    };
    const q1 = q(nums.slice(0, mid));
    const q3 = q(nums.slice(n % 2 === 1 ? mid + 1 : mid));
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {toolId === 'average' ? 'Average Calculator' : 'Statistics Calculator'}
        </h2>
        <label>
          <span className={labelCls}>Dataset (comma or space separated)</span>
          <input type="text" value={listInput} onChange={(e) => setListInput(e.target.value)} className={inputCls} />
        </label>
        {n === 0 ? (
          <p className="text-xs text-slate-500">Enter one or more numbers.</p>
        ) : (
          <div className={resultCardCls}>
            <div>Count: <strong>{n}</strong> · Sum: <strong>{Number(sum.toPrecision(10))}</strong></div>
            <div>Mean: <strong>{Number(mean.toPrecision(8))}</strong> · Median: <strong>{Number(median.toPrecision(8))}</strong></div>
            <div>Mode: <strong>{modes.length ? modes.join(', ') : 'None'}</strong> · Range: <strong>{Number((nums[n - 1] - nums[0]).toPrecision(8))}</strong></div>
            {toolId === 'statistics' && (
              <>
                <div>Min: <strong>{nums[0]}</strong> · Max: <strong>{nums[n - 1]}</strong> · Q1: <strong>{q1}</strong> · Q3: <strong>{q3}</strong> · IQR: <strong>{Number((q3 - q1).toPrecision(8))}</strong></div>
                <div>Pop. Std Dev (σ): <strong>{Number(Math.sqrt(popVar).toPrecision(8))}</strong> · Var (σ²): <strong>{Number(popVar.toPrecision(8))}</strong></div>
                <div>Sample Std Dev (s): <strong>{Number(Math.sqrt(sampVar).toPrecision(8))}</strong></div>
              </>
            )}
            {saveBtn(`Mean(${nums.slice(0, 6).join(', ')}${n > 6 ? '...' : ''})`, String(Number(mean.toPrecision(8))))}
          </div>
        )}
      </div>
    );
  }

  // 6. Prime Number Checker
  if (toolId === 'prime') {
    const v = Math.floor(Number(primeInput));
    const ok = Number.isFinite(v) && v >= 0 && v <= 1e12;
    const prime = ok && isPrime(v);
    const factors = ok && v > 1 ? primeFactors(v) : [];
    let nextP = ok ? v + 1 : 2;
    while (ok && nextP < v + 2000 && !isPrime(nextP)) nextP++;
    let prevP = ok && v > 2 ? v - 1 : 0;
    while (prevP >= 2 && !isPrime(prevP)) prevP--;
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Prime Number Checker</h2>
        <label><span className={labelCls}>Enter an integer</span><input type="number" value={primeInput} onChange={(e) => setPrimeInput(e.target.value)} className={inputCls} /></label>
        {ok ? (
          <div className={resultCardCls}>
            <div className="text-lg font-bold">
              {v} is {prime ? <span className="text-emerald-600 dark:text-emerald-400">a PRIME number</span> : <span className="text-amber-600 dark:text-amber-400">NOT prime</span>}
            </div>
            {v > 1 && <div>Prime factorization: <strong>{factors.join(' × ')}</strong></div>}
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {prevP >= 2 ? `Prev prime: ${prevP}  ·  ` : ''}Next prime: {nextP}
            </div>
          </div>
        ) : <p className="text-xs text-rose-500">Enter a non-negative integer ≤ 10¹².</p>}
      </div>
    );
  }

  // 7 & 8. Ratio / Proportion
  if (toolId === 'ratio' || toolId === 'proportion') {
    const a = Number(rA), b = Number(rB), c = Number(rC);
    const g = gcd(a, b);
    const propX = a !== 0 ? (b * c) / a : null;
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {toolId === 'ratio' ? 'Ratio Simplifier' : 'Proportion Calculator'}
        </h2>
        <div className={`grid gap-3 ${toolId === 'ratio' ? 'grid-cols-2' : 'grid-cols-3'}`}>
          <label><span className={labelCls}>A</span><input type="number" value={rA} onChange={(e) => setRA(e.target.value)} className={inputCls} /></label>
          <label><span className={labelCls}>B</span><input type="number" value={rB} onChange={(e) => setRB(e.target.value)} className={inputCls} /></label>
          {toolId === 'proportion' && (
            <label><span className={labelCls}>C</span><input type="number" value={rC} onChange={(e) => setRC(e.target.value)} className={inputCls} /></label>
          )}
        </div>
        <div className={resultCardCls}>
          {toolId === 'ratio' ? (
            <>
              <div className="text-xl font-bold">{a / g} : {b / g}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Decimal: {b !== 0 ? Number((a / b).toPrecision(8)) : 'Undefined'} · Parts sum: {a + b}
              </div>
            </>
          ) : (
            <>
              <div>Equation: {a} : {b} = {c} : x</div>
              <div className="text-xl font-bold">x = {propX !== null ? Number(propX.toPrecision(10)) : 'Undefined (A = 0)'}</div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 10, 11, 12, 13. Area, Perimeter, Volume, Surface Area
  if (toolId === 'area' || toolId === 'perimeter' || toolId === 'volume' || toolId === 'surfaceArea') {
    const is3D = toolId === 'volume' || toolId === 'surfaceArea';
    const shapes = is3D
      ? ['sphere', 'cylinder', 'cone', 'cube', 'cuboid']
      : ['circle', 'rectangle', 'triangle', 'square', 'trapezoid'];
    const cur = shapes.includes(shape) ? shape : shapes[0];
    const x = Number(dim1), y = Number(dim2), z = Number(dim3);

    let val = 0, formula = '', lbl1 = 'Radius r', lbl2 = 'Height h', lbl3 = 'Side c', show2 = false, show3 = false;
    if (toolId === 'area') {
      if (cur === 'circle') { val = Math.PI * x * x; formula = 'πr²'; lbl1 = 'Radius r'; }
      else if (cur === 'rectangle') { val = x * y; formula = 'l × w'; lbl1 = 'Length l'; lbl2 = 'Width w'; show2 = true; }
      else if (cur === 'triangle') { val = 0.5 * x * y; formula = '½bh'; lbl1 = 'Base b'; lbl2 = 'Height h'; show2 = true; }
      else if (cur === 'square') { val = x * x; formula = 's²'; lbl1 = 'Side s'; }
      else { val = 0.5 * (x + y) * z; formula = '½(a + b)h'; lbl1 = 'Base a'; lbl2 = 'Base b'; lbl3 = 'Height h'; show2 = true; show3 = true; }
    } else if (toolId === 'perimeter') {
      if (cur === 'circle') { val = 2 * Math.PI * x; formula = '2πr'; lbl1 = 'Radius r'; }
      else if (cur === 'rectangle') { val = 2 * (x + y); formula = '2(l + w)'; lbl1 = 'Length l'; lbl2 = 'Width w'; show2 = true; }
      else if (cur === 'triangle') { val = x + y + z; formula = 'a + b + c'; lbl1 = 'Side a'; lbl2 = 'Side b'; lbl3 = 'Side c'; show2 = true; show3 = true; }
      else if (cur === 'square') { val = 4 * x; formula = '4s'; lbl1 = 'Side s'; }
      else { val = x + y + 2 * z; formula = 'a + b + 2s'; lbl1 = 'Top a'; lbl2 = 'Bottom b'; lbl3 = 'Leg s'; show2 = true; show3 = true; }
    } else if (toolId === 'volume') {
      if (cur === 'sphere') { val = (4 / 3) * Math.PI * x ** 3; formula = '(4/3)πr³'; lbl1 = 'Radius r'; }
      else if (cur === 'cylinder') { val = Math.PI * x * x * y; formula = 'πr²h'; lbl1 = 'Radius r'; lbl2 = 'Height h'; show2 = true; }
      else if (cur === 'cone') { val = (1 / 3) * Math.PI * x * x * y; formula = '(1/3)πr²h'; lbl1 = 'Radius r'; lbl2 = 'Height h'; show2 = true; }
      else if (cur === 'cube') { val = x ** 3; formula = 's³'; lbl1 = 'Side s'; }
      else { val = x * y * z; formula = 'l × w × h'; lbl1 = 'Length l'; lbl2 = 'Width w'; lbl3 = 'Height h'; show2 = true; show3 = true; }
    } else {
      if (cur === 'sphere') { val = 4 * Math.PI * x * x; formula = '4πr²'; lbl1 = 'Radius r'; }
      else if (cur === 'cylinder') { val = 2 * Math.PI * x * (x + y); formula = '2πr(r + h)'; lbl1 = 'Radius r'; lbl2 = 'Height h'; show2 = true; }
      else if (cur === 'cone') { const l = Math.hypot(x, y); val = Math.PI * x * (x + l); formula = 'πr(r + √(r²+h²))'; lbl1 = 'Radius r'; lbl2 = 'Height h'; show2 = true; }
      else if (cur === 'cube') { val = 6 * x * x; formula = '6s²'; lbl1 = 'Side s'; }
      else { val = 2 * (x * y + y * z + x * z); formula = '2(lw + wh + lh)'; lbl1 = 'Length l'; lbl2 = 'Width w'; lbl3 = 'Height h'; show2 = true; show3 = true; }
    }

    const titleMap = { area: 'Area Calculator', perimeter: 'Perimeter Calculator', volume: 'Volume Calculator', surfaceArea: 'Surface Area Calculator' };
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{titleMap[toolId]}</h2>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {shapes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setShape(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer shrink-0 ${
                cur === s ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <label><span className={labelCls}>{lbl1}</span><input type="number" step="any" value={dim1} onChange={(e) => setDim1(e.target.value)} className={inputCls} /></label>
          {show2 && <label><span className={labelCls}>{lbl2}</span><input type="number" step="any" value={dim2} onChange={(e) => setDim2(e.target.value)} className={inputCls} /></label>}
          {show3 && <label><span className={labelCls}>{lbl3}</span><input type="number" step="any" value={dim3} onChange={(e) => setDim3(e.target.value)} className={inputCls} /></label>}
        </div>
        <div className={resultCardCls}>
          <div className="text-xs text-slate-600 dark:text-slate-300">Formula: {formula}</div>
          <div className="text-2xl font-bold">{Number(val.toPrecision(10))}</div>
          {saveBtn(`${titleMap[toolId].replace(' Calculator', '')} (${cur})`, String(Number(val.toPrecision(10))))}
        </div>
      </div>
    );
  }

  // 14. Unit Converter
  if (toolId === 'unit') {
    const tables: Record<string, Record<string, number>> = {
      length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
      weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.02834952, t: 1000 },
      area: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 'ft²': 0.092903, acre: 4046.856, ha: 10000 },
      volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.785411784, cup: 0.236588 },
      speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
      time: { s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
      data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
    };
    const unitKeys = unitCat === 'temp' ? ['°C', '°F', 'K'] : Object.keys(tables[unitCat]);
    const fKey = unitKeys.includes(fromU) ? fromU : unitKeys[0];
    const tKey = unitKeys.includes(toU) ? toU : unitKeys[1] ?? unitKeys[0];
    const val = Number(unitVal);
    let converted = 0;
    if (unitCat === 'temp') {
      const c = fKey === '°C' ? val : fKey === '°F' ? ((val - 32) * 5) / 9 : val - 273.15;
      converted = tKey === '°C' ? c : tKey === '°F' ? (c * 9) / 5 + 32 : c + 273.15;
    } else {
      const tb = tables[unitCat];
      converted = (val * tb[fKey]) / tb[tKey];
    }

    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unit Converter</h2>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(['length', 'weight', 'temp', 'area', 'volume', 'speed', 'time', 'data'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setUnitCat(cat)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium capitalize shrink-0 cursor-pointer ${
                unitCat === cat ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label><span className={labelCls}>Value</span><input type="number" step="any" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className={inputCls} /></label>
          <label>
            <span className={labelCls}>From</span>
            <select value={fKey} onChange={(e) => setFromU(e.target.value)} className={inputCls}>
              {unitKeys.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <label>
            <span className={labelCls}>To</span>
            <select value={tKey} onChange={(e) => setToU(e.target.value)} className={inputCls}>
              {unitKeys.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
        </div>
        <div className={resultCardCls}>
          <div className="text-xl sm:text-2xl font-bold">
            {val} {fKey} = {Number(converted.toPrecision(10))} {tKey}
          </div>
        </div>
      </div>
    );
  }

  // 15. Speed, Distance & Time
  if (toolId === 'speed') {
    const a = Number(sdtA), b = Number(sdtB);
    let out = 0, unit = '', desc = '';
    if (sdtMode === 'speed') { out = b !== 0 ? a / b : NaN; unit = 'km/h (or units/t)'; desc = 'Speed = Distance ÷ Time'; }
    else if (sdtMode === 'distance') { out = a * b; unit = 'km (or units)'; desc = 'Distance = Speed × Time'; }
    else { out = b !== 0 ? a / b : NaN; unit = 'hours (or t)'; desc = 'Time = Distance ÷ Speed'; }
    return (
      <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Speed, Distance &amp; Time</h2>
        <div className="grid grid-cols-3 gap-1.5">
          {(['speed', 'distance', 'time'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setSdtMode(m)} className={`py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${sdtMode === m ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
              Find {m}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label><span className={labelCls}>{sdtMode === 'distance' ? 'Speed' : 'Distance'}</span><input type="number" step="any" value={sdtA} onChange={(e) => setSdtA(e.target.value)} className={inputCls} /></label>
          <label><span className={labelCls}>{sdtMode === 'speed' ? 'Time' : sdtMode === 'distance' ? 'Time' : 'Speed'}</span><input type="number" step="any" value={sdtB} onChange={(e) => setSdtB(e.target.value)} className={inputCls} /></label>
        </div>
        <div className={resultCardCls}>
          <div className="text-xs text-slate-600 dark:text-slate-300">{desc}</div>
          <div className="text-2xl font-bold">{Number.isFinite(out) ? `${Number(out.toPrecision(8))} ${unit}` : 'Cannot divide by zero'}</div>
        </div>
      </div>
    );
  }

  // 16. Simple & Compound Interest
  const P = Number(principal), R = Number(rate), T = Number(years), N = Math.max(1, Number(freq));
  const si = (P * R * T) / 100;
  const ciTotal = P * Math.pow(1 + R / 100 / N, N * T);
  const ci = ciTotal - P;

  return (
    <div className="mm-glass rounded-2xl p-4 sm:p-5 space-y-4">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">Simple &amp; Compound Interest</h2>
      <div className="grid grid-cols-2 gap-3">
        <label><span className={labelCls}>Principal (P)</span><input type="number" step="any" value={principal} onChange={(e) => setPrincipal(e.target.value)} className={inputCls} /></label>
        <label><span className={labelCls}>Annual Rate (% R)</span><input type="number" step="any" value={rate} onChange={(e) => setRate(e.target.value)} className={inputCls} /></label>
        <label><span className={labelCls}>Time (Years T)</span><input type="number" step="any" value={years} onChange={(e) => setYears(e.target.value)} className={inputCls} /></label>
        <label>
          <span className={labelCls}>Compounding / year</span>
          <select value={freq} onChange={(e) => setFreq(e.target.value)} className={inputCls}>
            <option value="1">Yearly (1)</option>
            <option value="2">Half-yearly (2)</option>
            <option value="4">Quarterly (4)</option>
            <option value="12">Monthly (12)</option>
          </select>
        </label>
      </div>
      <div className={resultCardCls}>
        <div>Simple Interest: <strong>{Number(si.toFixed(2)).toLocaleString()}</strong> · Total: <strong>{Number((P + si).toFixed(2)).toLocaleString()}</strong></div>
        <div>Compound Interest: <strong>{Number(ci.toFixed(2)).toLocaleString()}</strong> · Total: <strong>{Number(ciTotal.toFixed(2)).toLocaleString()}</strong></div>
        {saveBtn(`CI(P=${P}, R=${R}%, T=${T}y)`, Number(ciTotal.toFixed(2)).toLocaleString())}
      </div>
    </div>
  );
}
