import type { StepItem } from './mathEngine';

export interface SolverResult {
  ok: boolean;
  equation: string;
  finalAnswer: string;
  exactLabel: 'Exact' | 'Approximate' | 'Special Case';
  steps: StepItem[];
  error?: string;
}

function fmt(n: number): string {
  if (Math.abs(n) < 1e-12) return '0';
  return String(Number(n.toPrecision(10)));
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFraction(num: number, den: number): string | null {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den === 0) return null;
  const sign = (num < 0) !== (den < 0) ? '-' : '';
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  if (rd === 1) return `${sign}${rn}`;
  return `${sign}${rn}/${rd}`;
}

export function solveLinear(a: number, b: number, c: number): SolverResult {
  const eq = `${fmt(a)}x ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))} = ${fmt(c)}`;
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    return { ok: false, equation: eq, finalAnswer: '', exactLabel: 'Special Case', steps: [], error: 'Enter valid numbers for a, b, and c.' };
  }

  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b - c) < 1e-12) {
      return {
        ok: true,
        equation: eq,
        finalAnswer: 'Infinitely many solutions (all real x)',
        exactLabel: 'Special Case',
        steps: [
          { title: 'Simplify coefficient of x', detail: `Since a = 0, equation reduces to ${fmt(b)} = ${fmt(c)}`, rule: 'Identity equation' },
          { title: 'Conclusion', detail: 'True for every real value of x.', rule: 'Infinite solutions' },
        ],
      };
    }
    return {
      ok: true,
      equation: eq,
      finalAnswer: 'No solution',
      exactLabel: 'Special Case',
      steps: [
        { title: 'Simplify coefficient of x', detail: `Since a = 0, equation reduces to ${fmt(b)} = ${fmt(c)}`, rule: 'Contradiction' },
        { title: 'Conclusion', detail: `${fmt(b)} ≠ ${fmt(c)}, so no real x satisfies this equation.`, rule: 'Inconsistent equation' },
      ],
    };
  }

  const rhs = c - b;
  const x = rhs / a;
  const frac = formatFraction(rhs, a);
  const finalStr = frac && frac !== fmt(x) ? `x = ${frac}  (≈ ${fmt(x)})` : `x = ${fmt(x)}`;

  return {
    ok: true,
    equation: eq,
    finalAnswer: finalStr,
    exactLabel: frac ? 'Exact' : 'Approximate',
    steps: [
      { title: 'Write standard form', detail: eq, rule: 'Linear form: ax + b = c' },
      { title: 'Isolate the x term', detail: `${fmt(a)}x = ${fmt(c)} ${b >= 0 ? '−' : '+'} ${fmt(Math.abs(b))} = ${fmt(rhs)}`, rule: 'Subtract b from both sides' },
      { title: 'Divide by coefficient a', detail: `x = ${fmt(rhs)} ÷ ${fmt(a)} = ${fmt(x)}`, rule: 'Division property of equality' },
      { title: 'Verify solution', detail: `${fmt(a)}(${fmt(x)}) ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))} = ${fmt(a * x + b)}`, rule: 'Check LHS = RHS' },
    ],
  };
}

export function solveQuadratic(a: number, b: number, c: number): SolverResult {
  const eq = `${fmt(a)}x² ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))}x ${c >= 0 ? '+' : '−'} ${fmt(Math.abs(c))} = 0`;
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    return { ok: false, equation: eq, finalAnswer: '', exactLabel: 'Special Case', steps: [], error: 'Enter valid coefficients.' };
  }
  if (Math.abs(a) < 1e-12) {
    return solveLinear(b, c, 0);
  }

  const disc = b * b - 4 * a * c;
  const steps: StepItem[] = [
    { title: 'Identify coefficients', detail: `a = ${fmt(a)},  b = ${fmt(b)},  c = ${fmt(c)}`, rule: 'Standard form: ax² + bx + c = 0' },
    { title: 'Compute discriminant (Δ)', detail: `Δ = b² − 4ac = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(disc)}`, rule: 'Discriminant determines root type' },
  ];

  if (disc > 1e-12) {
    const sqrtD = Math.sqrt(disc);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    const isExact = Math.abs(sqrtD - Math.round(sqrtD)) < 1e-10;
    steps.push({
      title: 'Two distinct real roots',
      detail: `x = (−b ± √Δ) / (2a) = (${fmt(-b)} ± ${fmt(sqrtD)}) / ${fmt(2 * a)}`,
      rule: 'Δ > 0 → two real roots',
    });
    steps.push({
      title: 'Compute each root',
      detail: `x₁ = ${fmt(x1)},   x₂ = ${fmt(x2)}`,
      rule: 'Evaluate + and − branches',
    });
    return {
      ok: true,
      equation: eq,
      finalAnswer: `x₁ = ${fmt(x1)},   x₂ = ${fmt(x2)}`,
      exactLabel: isExact ? 'Exact' : 'Approximate',
      steps,
    };
  }

  if (Math.abs(disc) <= 1e-12) {
    const x = -b / (2 * a);
    const frac = formatFraction(-b, 2 * a);
    steps.push({
      title: 'Repeated real root',
      detail: `x = −b / (2a) = ${fmt(-b)} / ${fmt(2 * a)} = ${fmt(x)}`,
      rule: 'Δ = 0 → one repeated root',
    });
    return {
      ok: true,
      equation: eq,
      finalAnswer: frac && frac !== fmt(x) ? `x = ${frac} (≈ ${fmt(x)})` : `x = ${fmt(x)}`,
      exactLabel: 'Exact',
      steps,
    };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(Math.abs(disc)) / Math.abs(2 * a);
  steps.push({
    title: 'Complex conjugate roots',
    detail: `Since Δ < 0, √(${fmt(disc)}) = ${fmt(Math.sqrt(Math.abs(disc)))}i`,
    rule: 'Δ < 0 → no real roots',
  });
  steps.push({
    title: 'Separate real & imaginary parts',
    detail: `x = ${fmt(realPart)} ± ${fmt(imagPart)}i`,
    rule: 'Quadratic formula over ℂ',
  });
  return {
    ok: true,
    equation: eq,
    finalAnswer: `x = ${fmt(realPart)} ± ${fmt(imagPart)}i`,
    exactLabel: 'Approximate',
    steps,
  };
}

export function solveSimultaneous(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
): SolverResult {
  const eq = `${fmt(a1)}x ${b1 >= 0 ? '+' : '−'} ${fmt(Math.abs(b1))}y = ${fmt(c1)}  ;  ${fmt(a2)}x ${b2 >= 0 ? '+' : '−'} ${fmt(Math.abs(b2))}y = ${fmt(c2)}`;
  const D = a1 * b2 - a2 * b1;
  const Dx = c1 * b2 - c2 * b1;
  const Dy = a1 * c2 - a2 * c1;

  const steps: StepItem[] = [
    { title: 'Compute main determinant (D)', detail: `D = a₁b₂ − a₂b₁ = (${fmt(a1)})(${fmt(b2)}) − (${fmt(a2)})(${fmt(b1)}) = ${fmt(D)}`, rule: 'Cramer’s Rule' },
    { title: 'Compute Dx and Dy', detail: `Dx = c₁b₂ − c₂b₁ = ${fmt(Dx)}   |   Dy = a₁c₂ − a₂c₁ = ${fmt(Dy)}`, rule: 'Substitute constants column' },
  ];

  if (Math.abs(D) < 1e-12) {
    if (Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12) {
      return {
        ok: true,
        equation: eq,
        finalAnswer: 'Infinitely many solutions (dependent lines)',
        exactLabel: 'Special Case',
        steps: [...steps, { title: 'Conclusion', detail: 'D = Dx = Dy = 0: both equations describe the same line.', rule: 'Coincident system' }],
      };
    }
    return {
      ok: true,
      equation: eq,
      finalAnswer: 'No solution (parallel lines)',
      exactLabel: 'Special Case',
      steps: [...steps, { title: 'Conclusion', detail: 'D = 0 while Dx or Dy ≠ 0: lines never intersect.', rule: 'Inconsistent system' }],
    };
  }

  const x = Dx / D;
  const y = Dy / D;
  steps.push({
    title: 'Solve for x and y',
    detail: `x = Dx / D = ${fmt(Dx)} / ${fmt(D)} = ${fmt(x)}   |   y = Dy / D = ${fmt(Dy)} / ${fmt(D)} = ${fmt(y)}`,
    rule: 'Unique intersection point',
  });

  return {
    ok: true,
    equation: eq,
    finalAnswer: `x = ${fmt(x)},   y = ${fmt(y)}`,
    exactLabel: Number.isInteger(x) && Number.isInteger(y) ? 'Exact' : 'Approximate',
    steps,
  };
}

/** Finds all real roots of a cubic ax³ + bx² + cx + d = 0 using analytical reduction + numerical polish */
export function solveCubic(a: number, b: number, c: number, d: number): SolverResult {
  const eq = `${fmt(a)}x³ ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))}x² ${c >= 0 ? '+' : '−'} ${fmt(Math.abs(c))}x ${d >= 0 ? '+' : '−'} ${fmt(Math.abs(d))} = 0`;
  if (Math.abs(a) < 1e-12) return solveQuadratic(b, c, d);

  const f = (x: number) => ((a * x + b) * x + c) * x + d;
  const df = (x: number) => (3 * a * x + 2 * b) * x + c;

  // Cauchy root bound
  const bound = 1 + Math.max(Math.abs(b / a), Math.abs(c / a), Math.abs(d / a));
  const samples = 1200;
  const roots: number[] = [];

  const polish = (x0: number): number | null => {
    let x = x0;
    for (let i = 0; i < 60; i++) {
      const y = f(x);
      if (Math.abs(y) < 1e-12) return x;
      const dy = df(x);
      if (Math.abs(dy) < 1e-14) break;
      x -= y / dy;
    }
    return Math.abs(f(x)) < 1e-7 ? x : null;
  };

  let prevX = -bound;
  let prevY = f(prevX);
  for (let i = 1; i <= samples; i++) {
    const x = -bound + (2 * bound * i) / samples;
    const y = f(x);
    if (Math.abs(y) < 1e-9 || prevY * y <= 0) {
      const r = polish((prevX + x) / 2);
      if (r !== null && !roots.some((existing) => Math.abs(existing - r) < 1e-5)) {
        roots.push(Math.abs(r) < 1e-10 ? 0 : r);
      }
    }
    prevX = x;
    prevY = y;
  }

  roots.sort((u, v) => u - v);
  if (roots.length === 0) {
    return {
      ok: false,
      equation: eq,
      finalAnswer: '',
      exactLabel: 'Approximate',
      steps: [],
      error: 'Could not isolate a real root numerically for this cubic.',
    };
  }

  const label = roots.map((r, i) => `x${i + 1} = ${fmt(r)}`).join(',   ');
  return {
    ok: true,
    equation: eq,
    finalAnswer: label,
    exactLabel: roots.every((r) => Math.abs(r - Math.round(r)) < 1e-8) ? 'Exact' : 'Approximate',
    steps: [
      { title: 'Normalize polynomial', detail: eq, rule: 'Cubic polynomial P(x) = 0' },
      { title: 'Bracket sign changes', detail: `Scanned interval [${fmt(-bound)}, ${fmt(bound)}] using Cauchy root bound`, rule: 'Intermediate Value Theorem' },
      { title: 'Refine real roots', detail: `Newton-Raphson iteration converged to: ${label}`, rule: 'xₙ₊₁ = xₙ − P(xₙ)/P′(xₙ)' },
    ],
  };
}

/** Factors integer quadratics ax² + bx + c into (px + q)(rx + s) or pulls out GCF */
export function factorQuadratic(a: number, b: number, c: number): SolverResult {
  const eq = `${fmt(a)}x² ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))}x ${c >= 0 ? '+' : '−'} ${fmt(Math.abs(c))}`;
  if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(c) || a === 0) {
    return {
      ok: false,
      equation: eq,
      finalAnswer: '',
      exactLabel: 'Exact',
      steps: [],
      error: 'Enter non-zero integer coefficients a, b, c for factorization.',
    };
  }

  const g = gcd(gcd(a, b), c);
  const A = a / g;
  const B = b / g;
  const C = c / g;
  const signG = A < 0 ? -g : g;
  const a1 = signG < 0 ? -A : A;
  const b1 = signG < 0 ? -B : B;
  const c1 = signG < 0 ? -C : C;
  const disc = b1 * b1 - 4 * a1 * c1;
  const sqrtD = Math.sqrt(Math.abs(disc));

  const steps: StepItem[] = [
    { title: 'Extract GCF', detail: signG !== 1 ? `${signG}(${a1}x² ${b1 >= 0 ? '+' : '−'} ${Math.abs(b1)}x ${c1 >= 0 ? '+' : '−'} ${Math.abs(c1)})` : 'GCF is 1', rule: 'Factor out common constant' },
  ];

  if (disc < 0 || Math.abs(sqrtD - Math.round(sqrtD)) > 1e-10) {
    const gcfOnly = signG !== 1 ? `${signG}(${a1}x² ${b1 >= 0 ? '+' : '−'} ${Math.abs(b1)}x ${c1 >= 0 ? '+' : '−'} ${Math.abs(c1)})` : 'Prime over the integers (irreducible)';
    steps.push({ title: 'Check discriminant', detail: `Δ = ${disc} is not a non-negative perfect square`, rule: 'Cannot split into integer linear factors' });
    return { ok: true, equation: eq, finalAnswer: gcfOnly, exactLabel: 'Exact', steps };
  }

  const sd = Math.round(sqrtD);
  // Two rational roots: (-b1 + sd)/(2*a1) and (-b1 - sd)/(2*a1)
  const makeFactor = (num: number, den: number) => {
    const k = gcd(num, den);
    const p = den / k;
    const q = -num / k;
    const pStr = p === 1 ? 'x' : `${p}x`;
    if (q === 0) return pStr;
    return `(${pStr} ${q >= 0 ? '+' : '−'} ${Math.abs(q)})`;
  };

  const f1 = makeFactor(-b1 + sd, 2 * a1);
  const f2 = makeFactor(-b1 - sd, 2 * a1);
  const prefix = signG === 1 ? '' : signG === -1 ? '−' : `${signG}`;
  const answer = `${prefix}${f1}${f2}`;

  steps.push({
    title: 'Split the middle term',
    detail: `ac = ${a1 * c1},  b = ${b1},  √(b² − 4ac) = ${sd}`,
    rule: 'Integer factorization via rational roots',
  });
  steps.push({ title: 'Factored form', detail: answer, rule: 'Verify by FOIL expansion' });

  return { ok: true, equation: eq, finalAnswer: answer, exactLabel: 'Exact', steps };
}

/** Simplifies polynomial expressions in x like "3x + 2x^2 - x + 5 - 2" */
export function simplifyAlgebraic(raw: string): SolverResult {
  const cleaned = raw.replaceAll('−', '-').replaceAll(' ', '').replaceAll('²', '^2').replaceAll('³', '^3');
  if (!cleaned) {
    return { ok: false, equation: raw, finalAnswer: '', exactLabel: 'Exact', steps: [], error: 'Enter a polynomial expression in x.' };
  }

  const coeffs = new Map<number, number>();
  const terms = cleaned.match(/[+-]?[^+-]+/g);
  if (!terms) {
    return { ok: false, equation: raw, finalAnswer: '', exactLabel: 'Exact', steps: [], error: 'Could not parse terms.' };
  }

  for (const term of terms) {
    const m = term.match(/^([+-]?(?:\d+(?:\.\d+)?)?)(x(?:\^(\d+))?)?$/i);
    if (!m || (!m[1] && !m[2])) {
      return {
        ok: false,
        equation: raw,
        finalAnswer: '',
        exactLabel: 'Exact',
        steps: [],
        error: `Unsupported term "${term}". Use polynomial terms like 3x^2, -5x, or 7.`,
      };
    }
    const coefStr = m[1];
    let coef = 1;
    if (coefStr === '' || coefStr === '+') coef = 1;
    else if (coefStr === '-') coef = -1;
    else coef = Number(coefStr);
    const power = m[2] ? (m[3] ? Number(m[3]) : 1) : 0;
    coeffs.set(power, (coeffs.get(power) ?? 0) + coef);
  }

  const sortedPowers = Array.from(coeffs.keys()).sort((u, v) => v - u);
  const parts: string[] = [];
  for (const p of sortedPowers) {
    const c = coeffs.get(p) ?? 0;
    if (Math.abs(c) < 1e-12) continue;
    const absC = Math.abs(c);
    const sign = parts.length === 0 ? (c < 0 ? '−' : '') : c < 0 ? ' − ' : ' + ';
    const cText = p > 0 && absC === 1 ? '' : fmt(absC);
    const xText = p === 0 ? '' : p === 1 ? 'x' : `x^${p}`;
    parts.push(`${sign}${cText}${xText}`);
  }
  const simplified = parts.length > 0 ? parts.join('') : '0';

  return {
    ok: true,
    equation: raw,
    finalAnswer: simplified,
    exactLabel: 'Exact',
    steps: [
      { title: 'Split into terms', detail: terms.join('  ,  '), rule: 'Identify coefficients and exponents of x' },
      { title: 'Combine like terms', detail: sortedPowers.map((p) => `x^${p}: ${fmt(coeffs.get(p) ?? 0)}`).join('  |  '), rule: 'Add coefficients of matching powers' },
      { title: 'Write in descending degree', detail: simplified, rule: 'Standard polynomial form' },
    ],
  };
}
