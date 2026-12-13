/* A small YAML parser and a small Python interpreter (no eval). */
(function (root) {
const G = root.G;

/* ---------- YAML (the subset used by compose, Kubernetes and Ansible) ---------- */
G.yaml = function (text) {
  const rows = [];
  text.split('\n').forEach((raw, i) => {
    if (/^\s*\t/.test(raw)) G.fail(`line ${i + 1}: found a tab. YAML only allows spaces for indentation`);
    const s = raw.replace(/(^|\s)#[^"']*$/, '').replace(/\s+$/, '');
    if (s.trim()) rows.push({ ind: s.length - s.trimStart().length, s: s.trim(), n: i + 1 });
  });
  const bad = (r, why) => G.fail(`line ${r.n}: ${why}: "${r.s}"`);
  const scalar = (v, r) => {
    if (/^".*"$|^'.*'$/.test(v)) return v.slice(1, -1);
    if (v[0] === '[' || v[0] === '{') {
      const close = v[0] === '[' ? ']' : '}';
      if (!v.endsWith(close)) bad(r, `missing ${close}`);
      const items = v.slice(1, -1).split(',').map(x => x.trim()).filter(Boolean);
      if (close === ']') return items.map(x => scalar(x, r));
      return Object.fromEntries(items.map(x => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), scalar(x.slice(i + 1).trim(), r)]; }));
    }
    if (/^["']/.test(v)) bad(r, 'unclosed quote');
    if (v === 'true' || v === 'yes') return true;
    if (v === 'false' || v === 'no') return false;
    if (v === 'null' || v === '~') return null;
    return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
  };
  const KEY = /^("[^"]*"|'[^']*'|[^:"'\[{][^:]*?|[^:"'\[{])\s*:(\s+(.*))?$/;
  let pos = 0;
  function block(ind) {
    const first = rows[pos];
    if (first.s === '-' || first.s.startsWith('- ')) {
      const arr = [];
      while (pos < rows.length && rows[pos].ind === ind && (rows[pos].s === '-' || rows[pos].s.startsWith('- '))) {
        const r = rows[pos], rest = r.s.slice(1).trim();
        if (!rest) { pos++; arr.push(pos < rows.length && rows[pos].ind > ind ? block(rows[pos].ind) : null); }
        else if (KEY.test(rest)) { rows[pos] = { ind: ind + r.s.length - rest.length, s: rest, n: r.n }; arr.push(block(rows[pos].ind)); }
        else { pos++; arr.push(scalar(rest, r)); }
      }
      return arr;
    }
    const obj = {};
    while (pos < rows.length && rows[pos].ind === ind) {
      const r = rows[pos];
      if (r.s.startsWith('-')) break;
      const m = KEY.exec(r.s);
      if (!m) bad(r, 'expected "key: value" (is there a space after the colon?)');
      const k = m[1].replace(/^["']|["']$/g, '');
      if (k in obj) bad(r, 'duplicate key');
      pos++;
      if (m[3] !== undefined && m[3] !== '') obj[k] = scalar(m[3], r);
      else if (pos < rows.length && (rows[pos].ind > ind || (rows[pos].ind === ind && rows[pos].s.startsWith('-')))) obj[k] = block(rows[pos].ind);
      else obj[k] = null;
    }
    return obj;
  }
  if (!rows.length) return null;
  const out = [];
  let doc = [];
  const all = rows.splice(0);
  for (const r of [...all, { s: '---', ind: 0 }]) {
    if (r.s === '---') {
      if (doc.length) {
        rows.length = 0; rows.push(...doc); pos = 0;
        out.push(block(rows[0].ind));
        if (pos < rows.length) bad(rows[pos], 'bad indentation');
      }
      doc = [];
    } else doc.push(r);
  }
  return out.length > 1 ? out : out[0];
};

/* ---------- mini Python ---------- */
const TOK = /\s*(?:(#.*$)|([fr]?"(?:\\.|[^"\\])*"|[fr]?'(?:\\.|[^'\\])*')|(\d+\.\d+|\d+)|([A-Za-z_]\w*)|(\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|[-+*/%<>=()\[\]{}.,:]))/y;
function tokens(s) {
  const out = [];
  TOK.lastIndex = 0;
  s = s.replace(/\s+$/, '');
  while (TOK.lastIndex < s.length) {
    const at = TOK.lastIndex, m = TOK.exec(s);
    if (!m) G.fail(`SyntaxError: invalid syntax near '${s.slice(at).trim().slice(0, 15)}'`);
    if (m[2]) out.push({ k: 'str', v: m[2] });
    else if (m[3]) out.push({ k: 'num', v: Number(m[3]) });
    else if (m[4]) out.push({ k: 'name', v: m[4] });
    else if (m[5]) out.push({ k: 'op', v: m[5] });
  }
  return out;
}
const PREC = { or: 1, and: 2, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, in: 4, '+': 5, '-': 5, '*': 6, '/': 6, '//': 6, '%': 6, '**': 7 };

G.python = function (src, files) {
  let out = '', steps = 0;
  const tick = () => { if (++steps > 20000) G.fail('RuntimeError: too many steps (infinite loop?)'); };
  const env = Object.create(null);
  const raw = [];
  let open = 0;
  for (const l of src.split('\n')) { /* join lines inside brackets */
    if (open > 0) raw[raw.length - 1] += ' ' + l.trim();
    else if (l.trim() && !l.trim().startsWith('#')) raw.push(l);
    const bare = l.replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'|#.*$/g, '');
    open += (bare.match(/[([{]/g) || []).length - (bare.match(/[)\]}]/g) || []).length;
  }
  let p = 0;
  function body(ind) {
    const stmts = [];
    while (p < raw.length) {
      const cur = raw[p].length - raw[p].trimStart().length;
      if (cur < ind) break;
      if (cur > ind) G.fail(`IndentationError: unexpected indent: ${raw[p].trim()}`);
      const t = tokens(raw[p]); p++;
      const s = { t };
      if (['if', 'elif', 'else', 'for', 'while', 'def', 'with'].includes(t[0].v)) {
        const last = t.map(x => x.v).lastIndexOf(':');
        if (last < 0) G.fail(`SyntaxError: expected ':' after ${t[0].v}`);
        s.head = t.slice(0, last);
        const tail = t.slice(last + 1);
        if (tail.length) s.body = [{ t: tail }];
        else {
          const next = p < raw.length ? raw[p].length - raw[p].trimStart().length : 0;
          if (next <= ind) G.fail(`IndentationError: expected an indented block after '${t[0].v}'`);
          s.body = body(next);
        }
      }
      stmts.push(s);
    }
    return stmts;
  }
  const prog = raw.length ? body(raw[0].length - raw[0].trimStart().length) : [];

  const truthy = v => Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : !!v;
  const repr = v => typeof v === 'string' ? `'${v}'` : show(v);
  const show = v => v === null || v === undefined ? 'None' : v === true ? 'True' : v === false ? 'False'
    : Array.isArray(v) ? '[' + v.map(repr).join(', ') + ']'
    : typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => `'${k}': ${repr(x)}`).join(', ') + '}' : String(v);
  const seq = v => Array.isArray(v) ? v : typeof v === 'string' ? [...v] : v && typeof v === 'object' ? Object.keys(v) : G.fail('TypeError: object is not iterable');
  const fileObj = (path, mode) => {
    if (!files) G.fail('OSError: no filesystem');
    if (mode[0] === 'r') { const d = files.read(path); return { __file: path, read: () => d, readlines: () => d.split(/(?<=\n)/).filter(Boolean) }; }
    if (mode[0] === 'w') files.write(path, '', false);
    return { __file: path, write: s => { files.write(path, String(s), true); return null; } };
  };
  const builtins = {
    print: (...a) => { out += a.map(show).join(' ') + '\n'; if (out.length > 20000) G.fail('RuntimeError: too much output'); return null; },
    len: x => seq(x).length, str: show, int: x => { const n = Math.trunc(Number(x)); if (Number.isNaN(n)) G.fail(`ValueError: invalid literal for int(): ${repr(x)}`); return n; },
    float: Number, sum: x => x.reduce((a, b) => a + b, 0), min: (...a) => Math.min(...a.flat()), max: (...a) => Math.max(...a.flat()),
    sorted: x => [...seq(x)].sort((a, b) => a > b ? 1 : a < b ? -1 : 0), list: x => [...seq(x)], abs: Math.abs, round: Math.round,
    range: (a, b, c = 1) => { if (b === undefined) { b = a; a = 0; } const r = []; for (let i = a; c > 0 ? i < b : i > b; i += c) { tick(); r.push(i); } return r; },
    enumerate: x => seq(x).map((v, i) => [i, v]),
    open: (path, mode = 'r') => fileObj(path, mode),
  };
  function method(obj, name) {
    if (typeof obj === 'string') {
      const m = {
        upper: () => obj.toUpperCase(), lower: () => obj.toLowerCase(), strip: () => obj.trim(),
        split: s => s === undefined ? obj.split(/\s+/).filter(Boolean) : obj.split(s), splitlines: () => obj.replace(/\n$/, '').split('\n'),
        join: a => seq(a).join(obj), startswith: s => obj.startsWith(s), endswith: s => obj.endsWith(s),
        replace: (a, b) => obj.split(a).join(b), count: s => obj.split(s).length - 1, find: s => obj.indexOf(s),
      };
      if (m[name]) return m[name];
    } else if (Array.isArray(obj)) {
      const m = { append: x => { obj.push(x); return null; }, pop: () => obj.pop(), count: x => obj.filter(y => y === x).length, sort: () => { obj.sort(); return null; } };
      if (m[name]) return m[name];
    } else if (obj && typeof obj === 'object') {
      if (Object.prototype.hasOwnProperty.call(obj, name)) return obj[name];
      const m = { get: (k, d = null) => Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : d, items: () => Object.entries(obj), keys: () => Object.keys(obj), values: () => Object.values(obj) };
      if (m[name]) return m[name];
    }
    G.fail(`AttributeError: object has no attribute '${name}'`);
  }

  function evaluate(t, scope) {
    let i = 0;
    const peek = () => t[i] && t[i].v;
    const eat = v => { if (peek() !== v || t[i].k === 'str') G.fail(`SyntaxError: expected '${v}'`); i++; };
    const list = close => { const a = []; while (peek() !== close) { a.push(expr(0)); if (peek() === ',') i++; else break; } eat(close); return a; };
    function atom() {
      const x = t[i++];
      if (!x) G.fail('SyntaxError: unexpected end of line');
      if (x.k === 'num') return x.v;
      if (x.k === 'str') {
        const f = x.v[0] === 'f', s = x.v.replace(/^[fr]/, '').slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(['"\\])/g, '$1');
        return f ? s.replace(/\{([^{}]+)\}/g, (_, e) => show(evaluate(tokens(e), scope))) : s;
      }
      if (x.v === 'True') return true;
      if (x.v === 'False') return false;
      if (x.v === 'None') return null;
      if (x.v === 'not') return !truthy(expr(3));
      if (x.v === '-') return -expr(6);
      if (x.v === '(') { const v = expr(0); eat(')'); return v; }
      if (x.v === '[') return list(']');
      if (x.v === '{') { const o = {}; while (peek() !== '}') { const k = expr(0); eat(':'); o[k] = expr(0); if (peek() === ',') i++; else break; } eat('}'); return o; }
      if (x.k === 'name') {
        if (x.v in scope) return scope[x.v];
        if (x.v in env) return env[x.v];
        if (Object.prototype.hasOwnProperty.call(builtins, x.v)) return builtins[x.v];
        G.fail(`NameError: name '${x.v}' is not defined`);
      }
      G.fail(`SyntaxError: unexpected '${x.v}'`);
    }
    function postfix() {
      let v = atom();
      for (;;) {
        if (peek() === '.') { i++; v = method(v, t[i++].v); }
        else if (peek() === '(') { i++; const args = list(')'); if (typeof v !== 'function') G.fail('TypeError: object is not callable'); tick(); v = v(...args); }
        else if (peek() === '[') {
          i++; const k = expr(0); eat(']');
          const got = v?.[typeof k === 'number' && k < 0 ? v.length + k : k];
          if (got === undefined) G.fail(Array.isArray(v) ? 'IndexError: list index out of range' : `KeyError: ${repr(k)}`);
          v = got;
        } else return v;
      }
    }
    function expr(min) {
      let a = postfix();
      for (;;) {
        let op = peek();
        const neg = op === 'not' && t[i + 1]?.v === 'in';
        if (neg) op = 'in';
        const pr = t[i] && t[i].k !== 'str' ? PREC[op] : undefined;
        if (pr === undefined || pr <= min) return a;
        i += neg ? 2 : 1;
        const b = expr(pr);
        if (op === 'and') a = truthy(a) ? b : a;
        else if (op === 'or') a = truthy(a) ? a : b;
        else if (op === 'in') { a = typeof b === 'string' || Array.isArray(b) ? b.includes(a) : a in b; if (neg) a = !a; }
        else a = binary(op, a, b);
      }
    }
    const v = expr(0);
    if (i < t.length) G.fail(`SyntaxError: unexpected '${t[i].v}'`);
    return v;
  }
  function binary(op, a, b) {
    if (op === '+') {
      if (typeof a !== typeof b) G.fail('TypeError: can only add values of the same type (hint: use str() or an f-string)');
      return Array.isArray(a) ? a.concat(b) : a + b;
    }
    if (op === '*' && typeof a === 'string') return a.repeat(Math.min(b, 1000));
    if ((op === '/' || op === '//' || op === '%') && b === 0) G.fail('ZeroDivisionError: division by zero');
    return { '-': () => a - b, '*': () => a * b, '/': () => a / b, '//': () => Math.floor(a / b), '%': () => ((a % b) + b) % b, '**': () => a ** b,
      '==': () => JSON.stringify(a) === JSON.stringify(b), '!=': () => JSON.stringify(a) !== JSON.stringify(b),
      '<': () => a < b, '>': () => a > b, '<=': () => a <= b, '>=': () => a >= b }[op]();
  }

  const RET = Symbol('ret'), BRK = Symbol('brk'), CNT = Symbol('cnt');
  function exec(stmts, scope) {
    let took = true;
    for (const s of stmts) {
      tick();
      const t = s.t, w = t[0].v;
      if (w === 'import' || w === 'from' || w === 'pass') continue;
      if (w === 'if' || w === 'elif' || w === 'else') {
        if (w === 'if') took = false;
        if (took) continue;
        if (w === 'else' || truthy(evaluate(s.head.slice(1), scope))) { took = true; const r = exec(s.body, scope); if (r) return r; }
      } else if (w === 'for') {
        const at = s.head.findIndex(x => x.v === 'in');
        const names = s.head.slice(1, at).filter(x => x.v !== ',').map(x => x.v);
        for (const item of seq(evaluate(s.head.slice(at + 1), scope))) {
          tick();
          if (names.length > 1) names.forEach((n, i) => scope[n] = item[i]); else scope[names[0]] = item;
          const r = exec(s.body, scope);
          if (r === BRK) break;
          if (r && r !== CNT) return r;
        }
      } else if (w === 'while') {
        while (truthy(evaluate(s.head.slice(1), scope))) {
          tick();
          const r = exec(s.body, scope);
          if (r === BRK) break;
          if (r && r !== CNT) return r;
        }
      } else if (w === 'def') {
        const params = s.head.slice(3, -1).filter(x => x.v !== ',').map(x => x.v);
        scope[t[1].v] = (...args) => {
          const local = Object.create(scope);
          params.forEach((n, i) => local[n] = args[i] ?? null);
          const r = exec(s.body, local);
          return r && r[0] === RET ? r[1] : null;
        };
      } else if (w === 'with') {
        const at = s.head.map(x => x.v).lastIndexOf('as');
        scope[s.head[at + 1].v] = evaluate(s.head.slice(1, at), scope);
        const r = exec(s.body, scope);
        if (r) return r;
      } else if (w === 'return') return [RET, t.length > 1 ? evaluate(t.slice(1), scope) : null];
      else if (w === 'break') return BRK;
      else if (w === 'continue') return CNT;
      else {
        let depth = 0, at = -1;
        t.forEach((x, i) => { if (x.k === 'str') return; if ('([{'.includes(x.v)) depth++; else if (')]}'.includes(x.v)) depth--; else if (!depth && at < 0 && ['=', '+=', '-=', '*=', '/='].includes(x.v)) at = i; });
        if (at < 0) { evaluate(t, scope); continue; }
        const op = t[at].v, lhs = t.slice(0, at);
        let val = evaluate(t.slice(at + 1), scope);
        if (op !== '=') val = binary(op[0], evaluate(lhs, scope), val);
        if (lhs.length === 1) scope[lhs[0].v] = val;
        else if (lhs[lhs.length - 1].v === ']') {
          let d = 0, i = lhs.length - 1;
          for (; i >= 0; i--) { if (lhs[i].v === ']') d++; else if (lhs[i].v === '[' && !--d) break; }
          evaluate(lhs.slice(0, i), scope)[evaluate(lhs.slice(i + 1, -1), scope)] = val;
        } else G.fail('SyntaxError: cannot assign here');
      }
    }
  }
  try { exec(prog, env); }
  catch (e) {
    const msg = e instanceof G.Err ? e.message : 'Error: ' + e.message;
    G.fail(out + 'Traceback (most recent call last):\n' + msg);
  }
  return out;
};
})(typeof window !== 'undefined' ? window : globalThis);
