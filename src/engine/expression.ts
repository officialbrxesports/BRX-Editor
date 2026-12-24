type Scope = Record<string, number>;

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, min: Math.min, max: Math.max,
  sqrt: Math.sqrt, pow: Math.pow, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  clamp: (x, a, b) => Math.min(b, Math.max(a, x)),
  lerp: (a, b, t) => a + (b - a) * t,
};

// Binary operators from loosest to tightest.
const LEVELS = [['==', '!=', '<=', '>=', '<', '>'], ['+', '-'], ['*', '/', '%']];

const OPS: Record<string, (a: number, b: number) => number> = {
  '==': (a, b) => Number(a === b), '!=': (a, b) => Number(a !== b),
  '<=': (a, b) => Number(a <= b), '>=': (a, b) => Number(a >= b),
  '<': (a, b) => Number(a < b), '>': (a, b) => Number(a > b),
  '+': (a, b) => a + b, '-': (a, b) => a - b,
  '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b,
};

function evaluateLine(source: string, scope: Scope): number {
  const tokens = source.match(/\d*\.?\d+|[A-Za-z_]\w*|[=!<>]=|\S/g) ?? [];
  let i = 0;
  const eat = (t: string): boolean => {
    if (tokens[i] !== t) return false;
    i += 1;
    return true;
  };
  const need = (t: string): void => {
    if (!eat(t)) throw new Error(t);
  };
  const ternary = (): number => {
    const test = binary(0);
    if (!eat('?')) return test;
    const yes = ternary();
    need(':');
    const no = ternary();
    return test !== 0 ? yes : no;
  };
  const binary = (level: number): number => {
    if (level === LEVELS.length) return unary();
    let left = binary(level + 1);
    while (LEVELS[level].includes(tokens[i])) {
      const op = OPS[tokens[i++]];
      left = op(left, binary(level + 1));
    }
    return left;
  };
  const unary = (): number => (eat('-') ? -unary() : power());
  const power = (): number => {
    const base = atom();
    return eat('^') ? base ** unary() : base;
  };
  const atom = (): number => {
    if (eat('(')) {
      const v = ternary();
      need(')');
      return v;
    }
    const t = tokens[i++] ?? '';
    if (/^\.?\d/.test(t)) return Number(t);
    if (eat('(')) {
      if (!Object.prototype.hasOwnProperty.call(FUNCS, t)) throw new Error(t);
      const args = [ternary()];
      while (eat(',')) args.push(ternary());
      need(')');
      return FUNCS[t](...args);
    }
    if (!Object.prototype.hasOwnProperty.call(scope, t)) throw new Error(t);
    return scope[t];
  };
  const result = ternary();
  if (i < tokens.length) throw new Error(tokens[i]);
  return result;
}

/** Result of a multi-line expression; `errorLine` is -1 when it is fine. */
export function runExpression(
  lines: readonly string[],
  vars: Scope,
): { value: number; errorLine: number } {
  const scope: Scope = { ...vars };
  let value = vars.value;
  for (let n = 0; n < lines.length; n += 1) {
    if (lines[n].trim() === '') continue;
    try {
      const assign = /^\s*([A-Za-z_]\w*)\s*=(?!=)(.*)$/.exec(lines[n]);
      if (assign) scope[assign[1]] = evaluateLine(assign[2], scope);
      else value = evaluateLine(lines[n], scope);
      if (!Number.isFinite(value)) throw new Error('number');
    } catch {
      return { value: vars.value, errorLine: n };
    }
  }
  return { value, errorLine: -1 };
}
