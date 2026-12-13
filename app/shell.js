/* Simulated Linux: virtual filesystem, permissions and core commands. All state lives in G.S (plain JSON). */
(function (root) {
const G = root.G = root.G || {};
const C = G.cmds = {};

const dir = (o = 'root', m = 0o755) => ({ t: 'd', o, g: o, m, c: {} });
const file = (data = '', o = 'root', m = 0o644) => ({ t: 'f', o, g: o, m, d: data });
G.HOME = '/home/newbie';

G.newState = function () {
  const S = G.S = {
    fs: dir(), cwd: G.HOME, user: 'newbie', sudo: false, groups: { newbie: ['newbie'] },
    env: {}, log: [], services: { nginx: false, ssh: true, jenkins: false, docker: true },
    pkgs: ['bash', 'coreutils', 'curl', 'git', 'python3', 'openssh-server'],
    procs: [{ pid: 1, u: 'root', cmd: '/sbin/init' }, { pid: 412, u: 'root', cmd: 'sshd' }],
  };
  G.mkdirp('/home/newbie', 'newbie');
  ['/etc', '/var/log', '/var/www/html', '/opt', '/tmp', '/root', '/srv', '/usr/bin', '/var/lib'].forEach(p => G.mkdirp(p));
  G.node('/tmp').m = 0o777;
  G.node('/root').m = 0o700;
  G.put('/etc/hostname', 'byteforge-dev01\n');
  G.put('/etc/os-release', 'NAME="Ubuntu"\nVERSION="24.04 LTS (simulated)"\n');
  G.put('/etc/hosts', '127.0.0.1 localhost\n10.0.0.15 byteforge-dev01\n10.0.0.20 db.byteforge.internal\n10.0.0.30 web.byteforge.internal\n');
  G.put('/etc/passwd', 'root:x:0:0:root:/root:/bin/bash\nnewbie:x:1000:1000:New Joinee:/home/newbie:/bin/bash\n');
  G.put(G.HOME + '/welcome.txt', 'Welcome to ByteForge!\nType `help` to see the commands. Your tasks are in the Mail panel.\n', 'newbie');
  return S;
};

G.resolve = function (p) {
  const S = G.S;
  if (!p) p = '.';
  if (p === '~' || p.startsWith('~/')) p = G.HOME + p.slice(1);
  if (!p.startsWith('/')) p = S.cwd + '/' + p;
  const out = [];
  for (const s of p.split('/')) {
    if (!s || s === '.') continue;
    if (s === '..') out.pop(); else out.push(s);
  }
  return '/' + out.join('/');
};
const who = () => (G.S.sudo ? 'root' : G.S.user);
G.who = who;
G.can = function (n, bit) { /* bit: 4 read, 2 write, 1 exec */
  const u = who();
  if (u === 'root') return true;
  const shift = n.o === u ? 6 : (G.S.groups[u] || []).includes(n.g) ? 3 : 0;
  return !!((n.m >> shift) & bit);
};
/* raw lookup, no permission checks (used by setup and by level checks) */
G.node = function (p) {
  let n = G.S.fs;
  for (const s of G.resolve(p).split('/').filter(Boolean)) {
    if (!n || n.t !== 'd' || !Object.prototype.hasOwnProperty.call(n.c, s)) return null;
    n = n.c[s];
  }
  return n;
};
G.text = p => { const n = G.node(p); return n && n.t === 'f' ? n.d : null; };
G.mkdirp = function (p, owner = 'root') {
  let n = G.S.fs;
  for (const s of G.resolve(p).split('/').filter(Boolean)) {
    if (!n.c[s]) n.c[s] = dir(s === 'home' ? 'root' : owner);
    n = n.c[s];
  }
  return n;
};
G.put = function (p, data, owner = 'root', mode = 0o644) {
  p = G.resolve(p);
  const i = p.lastIndexOf('/');
  const parent = G.mkdirp(p.slice(0, i) || '/', owner);
  return (parent.c[p.slice(i + 1)] = file(data, owner, mode));
};

class Err extends Error {}
G.Err = Err;
G.fail = m => { throw new Err(m); };

/* permission-checked access used by commands */
function walk(p, cmd) {
  const parts = G.resolve(p).split('/').filter(Boolean);
  let n = G.S.fs;
  for (const s of parts) {
    if (n.t !== 'd') G.fail(`${cmd}: ${p}: Not a directory`);
    if (!G.can(n, 1)) G.fail(`${cmd}: ${p}: Permission denied`);
    if (!Object.prototype.hasOwnProperty.call(n.c, s)) G.fail(`${cmd}: ${p}: No such file or directory`);
    n = n.c[s];
  }
  return n;
}
G.walk = walk;
function parentOf(p, cmd) {
  const full = G.resolve(p), i = full.lastIndexOf('/'), name = full.slice(i + 1);
  if (!name) G.fail(`${cmd}: cannot operate on /`);
  const dirNode = walk(full.slice(0, i) || '/', cmd);
  if (dirNode.t !== 'd') G.fail(`${cmd}: ${p}: Not a directory`);
  return { dirNode, name };
}
G.read = function (p, cmd = 'cat') {
  const n = walk(p, cmd);
  if (n.t === 'd') G.fail(`${cmd}: ${p}: Is a directory`);
  if (!G.can(n, 4)) G.fail(`${cmd}: ${p}: Permission denied`);
  return n.d;
};
G.write = function (p, data, append, cmd = 'bash') {
  if (G.resolve(p) === '/dev/null') return;
  const { dirNode, name } = parentOf(p, cmd);
  let n = Object.prototype.hasOwnProperty.call(dirNode.c, name) ? dirNode.c[name] : null;
  if (n) {
    if (n.t === 'd') G.fail(`${cmd}: ${p}: Is a directory`);
    if (!G.can(n, 2)) G.fail(`${cmd}: ${p}: Permission denied`);
  } else {
    if (!G.can(dirNode, 2)) G.fail(`${cmd}: ${p}: Permission denied`);
    n = dirNode.c[name] = file('', who());
  }
  n.d = append ? n.d + data : data;
};

/* ---------- parsing ---------- */
function lex(line) {
  const toks = [];
  let cur = '', has = false, quoted = false;
  const push = () => { if (has) toks.push({ w: cur, q: quoted }); cur = ''; has = false; quoted = false; };
  const env = i => {
    const m = /^\$(\{(\w+)\}|(\w+)|\?)/.exec(line.slice(i));
    if (!m) return null;
    const k = m[2] || m[3];
    const v = { HOME: G.HOME, USER: who(), PWD: G.S.cwd }[k] ?? G.S.env[k] ?? '';
    return [v, m[0].length];
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" || c === '"') {
      has = quoted = true;
      let j = i + 1;
      for (; j < line.length && line[j] !== c; j++) {
        const e = c === '"' && line[j] === '$' && env(j);
        if (e) { cur += e[0]; j += e[1] - 1; } else cur += line[j];
      }
      if (j >= line.length) G.fail('bash: unterminated quote');
      i = j;
    } else if (/\s/.test(c)) push();
    else if (c === '#' && !has) break;
    else if (c === '|' || c === '>' || c === ';' || c === '&') {
      push();
      const two = line[i + 1] === c;
      toks.push({ op: two ? c + c : c });
      if (two) i++;
    } else if (c === '$' && env(i)) { const e = env(i); cur += e[0]; has = true; i += e[1] - 1; }
    else { cur += c; has = true; }
  }
  push();
  return toks;
}
function glob(tok) {
  if (tok.q || !tok.w.includes('*')) return [tok.w];
  const i = tok.w.lastIndexOf('/'), base = i < 0 ? '' : tok.w.slice(0, i + 1), pat = tok.w.slice(i + 1);
  const n = G.node(base || '.');
  if (!n || n.t !== 'd' || !G.can(n, 4)) return [tok.w];
  const re = new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  const hits = Object.keys(n.c).filter(k => re.test(k) && !k.startsWith('.')).sort();
  return hits.length ? hits.map(h => base + h) : [tok.w];
}

/* run one simple command; returns output, throws on failure */
G.exec = function (argv, stdin) {
  let [name, ...args] = argv;
  if (!name) return '';
  const assign = /^(\w+)=(.*)$/.exec(name);
  if (assign && !args.length) { G.S.env[assign[1]] = assign[2]; return ''; }
  if (name.includes('/')) {
    const n = walk(name, 'bash');
    if (!G.can(n, 1) || n.t === 'd') G.fail(`bash: ${name}: Permission denied`);
    return G.script(n.d);
  }
  const fn = Object.prototype.hasOwnProperty.call(C, name) ? C[name] : null;
  if (!fn) G.fail(`${name}: command not found`);
  return fn(args, stdin) || '';
};
G.script = function (text) {
  if ((G.depth = (G.depth || 0) + 1) > 5) { G.depth = 0; G.fail('bash: too much recursion'); }
  try {
    let out = '';
    for (const l of text.split('\n')) {
      if (!l.trim() || l.trim().startsWith('#')) continue;
      const r = G.run(l, true);
      out += r.out;
      if (!r.ok) G.fail(out.trimEnd() || 'script failed');
    }
    return out;
  } finally { G.depth--; }
};

/* run a whole command line: ; && || | > >> */
G.run = function (line, inner) {
  let out = '', ok = true;
  const emit = s => { if (s) out += s.endsWith('\n') ? s : s + '\n'; };
  try {
    const toks = lex(line);
    const lists = [[]];
    let joiner = [';'];
    for (const t of toks) {
      if (t.op === ';' || t.op === '&&' || t.op === '||' || t.op === '&') { lists.push([]); joiner.push(t.op); }
      else lists[lists.length - 1].push(t);
    }
    lists.forEach((seg, i) => {
      if (!seg.length) return;
      if (joiner[i] === '&&' && !ok) return;
      if (joiner[i] === '||' && ok) return;
      ok = true;
      try {
        const stages = [{ argv: [], redir: null }];
        for (let k = 0; k < seg.length; k++) {
          const t = seg[k], st = stages[stages.length - 1];
          if (t.op === '|') stages.push({ argv: [], redir: null });
          else if (t.op) {
            const target = seg[++k];
            if (!target || target.op) G.fail('bash: syntax error near redirect');
            st.redir = { path: target.w, append: t.op === '>>' };
          } else st.argv.push(...glob(t));
        }
        let pipe = null;
        for (const st of stages) {
          let res = G.exec(st.argv, pipe);
          if (res && !res.endsWith('\n')) res += '\n';
          if (st.redir) { G.write(st.redir.path, res, st.redir.append); res = ''; }
          pipe = res;
        }
        emit(pipe);
      } catch (e) {
        ok = false;
        emit(e instanceof Err ? e.message : 'bash: internal error: ' + e.message);
      }
    });
  } catch (e) { ok = false; emit(e.message); }
  if (!inner && line.trim()) {
    G.S.log.push({ c: line.trim().replace(/\s+/g, ' '), ok });
    if (G.S.log.length > 400) G.S.log.shift();
  }
  return { out, ok };
};

/* ---------- core commands ---------- */
const flags = args => {
  const f = new Set(), rest = [];
  for (const a of args) {
    if (a.length > 1 && a[0] === '-') (a[1] === '-' ? [a] : [...a.slice(1)]).forEach(x => f.add(x));
    else rest.push(a);
  }
  return [f, rest];
};
G.flags = flags;
const perms = n => (n.t === 'd' ? 'd' : '-') + [6, 3, 0].map(s => ['r', 'w', 'x'].map((c, i) => ((n.m >> s) & (4 >> i)) ? c : '-').join('')).join('');
const input = (files, stdin, cmd) => files.length ? files.map(f => G.read(f, cmd)).join('') : (stdin ?? '');
const lines = s => s.replace(/\n$/, '').split('\n');

C.pwd = () => G.S.cwd;
C.whoami = () => who();
C.hostname = a => a[0] === '-I' ? '10.0.0.15' : 'byteforge-dev01';
C.id = () => who() === 'root' ? 'uid=0(root) gid=0(root) groups=0(root)' : `uid=1000(newbie) gid=1000(newbie) groups=${G.S.groups.newbie.join(',')}`;
C.uname = a => a.includes('-a') ? 'Linux byteforge-dev01 6.8.0-sim x86_64 GNU/Linux' : 'Linux';
C.date = () => new Date().toString();
C.echo = a => a.join(' ');
C.true = () => '';
C.cd = a => {
  const p = a[0] || '~';
  const n = walk(p, 'cd');
  if (n.t !== 'd') G.fail(`cd: ${p}: Not a directory`);
  if (!G.can(n, 1)) G.fail(`cd: ${p}: Permission denied`);
  G.S.cwd = G.resolve(p);
};
C.ls = a => {
  const [f, rest] = flags(a);
  const targets = rest.length ? rest : ['.'];
  return targets.map(p => {
    const n = walk(p, 'ls');
    let entries;
    if (n.t === 'f') entries = [[p, n]];
    else {
      if (!G.can(n, 4)) G.fail(`ls: cannot open directory '${p}': Permission denied`);
      entries = Object.keys(n.c).sort().filter(k => f.has('a') || !k.startsWith('.')).map(k => [k, n.c[k]]);
      if (f.has('a')) entries.unshift(['.', n], ['..', n]);
    }
    const body = f.has('l')
      ? entries.map(([k, e]) => `${perms(e)} ${e.o.padEnd(7)} ${e.g.padEnd(7)} ${String(e.t === 'f' ? e.d.length : 4096).padStart(5)} ${k}`).join('\n')
      : entries.map(([k, e]) => e.t === 'd' ? k + '/' : k).join('  ');
    return targets.length > 1 ? `${p}:\n${body}` : body;
  }).join('\n');
};
C.mkdir = a => {
  const [f, rest] = flags(a);
  if (!rest.length) G.fail('mkdir: missing operand');
  for (const p of rest) {
    if (f.has('p')) {
      let cur = '';
      for (const s of G.resolve(p).split('/').filter(Boolean)) {
        cur += '/' + s;
        if (!G.node(cur)) C.mkdir([cur]);
        else if (G.node(cur).t !== 'd') G.fail(`mkdir: ${cur}: Not a directory`);
      }
    } else {
      const { dirNode, name } = parentOf(p, 'mkdir');
      if (dirNode.c[name]) G.fail(`mkdir: cannot create directory '${p}': File exists`);
      if (!G.can(dirNode, 2)) G.fail(`mkdir: cannot create directory '${p}': Permission denied`);
      dirNode.c[name] = dir(who());
    }
  }
};
C.touch = a => a.forEach(p => { if (!G.node(p)) G.write(p, '', false, 'touch'); else walk(p, 'touch'); });
C.cat = (a, s) => input(a, s, 'cat');
C.less = C.more = C.cat;
C.head = (a, s) => { let n = 10; if (a[0] === '-n') { n = +a[1]; a = a.slice(2); } return lines(input(a, s, 'head')).slice(0, n).join('\n'); };
C.tail = (a, s) => { let n = 10; a = a.filter(x => x !== '-f'); if (a[0] === '-n') { n = +a[1]; a = a.slice(2); } return lines(input(a, s, 'tail')).slice(-n).join('\n'); };
C.wc = (a, s) => { const [f, r] = flags(a); const t = input(r, s, 'wc'); const l = t ? lines(t).length : 0; return f.has('l') ? String(l) : `${l} ${t.split(/\s+/).filter(Boolean).length} ${t.length}`; };
C.sort = (a, s) => { const [f, r] = flags(a); const x = lines(input(r, s, 'sort')).sort(); return (f.has('r') ? x.reverse() : x).join('\n'); };
C.uniq = (a, s) => lines(input(a, s, 'uniq')).filter((l, i, x) => l !== x[i - 1]).join('\n');
C.grep = (a, s) => {
  const [f, rest] = flags(a);
  const [pat, ...files] = rest;
  if (pat === undefined) G.fail('usage: grep [-i -n -v -c -r] PATTERN [FILE...]');
  let re;
  try { re = new RegExp(pat, f.has('i') ? 'i' : ''); } catch { G.fail('grep: invalid pattern'); }
  let srcs = [];
  const add = p => {
    const n = walk(p, 'grep');
    if (n.t === 'd') { if (!f.has('r')) G.fail(`grep: ${p}: Is a directory`); Object.keys(n.c).forEach(k => add(p.replace(/\/$/, '') + '/' + k)); }
    else srcs.push([p, G.read(p, 'grep')]);
  };
  files.forEach(add);
  if (!files.length) srcs = [['', s ?? '']];
  const out = [];
  let count = 0;
  for (const [p, t] of srcs) lines(t).forEach((l, i) => {
    if (re.test(l) !== f.has('v')) { count++; out.push((srcs.length > 1 ? p + ':' : '') + (f.has('n') ? i + 1 + ':' : '') + l); }
  });
  if (f.has('c')) return String(count);
  if (!count) G.fail('');
  return out.join('\n');
};
C.find = a => {
  const start = a[0] && a[0][0] !== '-' ? a[0] : '.';
  const ni = a.indexOf('-name');
  const re = ni >= 0 ? new RegExp('^' + (a[ni + 1] || '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$') : null;
  const out = [];
  const go = (n, p) => {
    if (!re || re.test(p.split('/').pop())) out.push(p);
    if (n.t === 'd') {
      if (!G.can(n, 4) || !G.can(n, 1)) { out.push(`find: '${p}': Permission denied`); return; }
      Object.keys(n.c).sort().forEach(k => go(n.c[k], p.replace(/\/$/, '') + '/' + k));
    }
  };
  go(walk(start, 'find'), start);
  return out.join('\n');
};
function remove(p, rec) {
  const { dirNode, name } = parentOf(p, 'rm');
  const n = walk(p, 'rm');
  if (n.t === 'd' && !rec) G.fail(`rm: cannot remove '${p}': Is a directory`);
  if (!G.can(dirNode, 2)) G.fail(`rm: cannot remove '${p}': Permission denied`);
  delete dirNode.c[name];
}
C.rm = a => {
  const [f, rest] = flags(a);
  for (const p of rest) {
    const full = G.resolve(p);
    if (full === '/' || G.HOME.startsWith(full)) G.fail('rm: nice try. The Ops team has blocked deleting ' + full + ' (and they are watching you).');
    if (f.has('f') && !G.node(p)) continue;
    remove(p, f.has('r') || f.has('R'));
  }
};
C.rmdir = a => a.forEach(p => { const n = walk(p, 'rmdir'); if (n.t !== 'd' || Object.keys(n.c).length) G.fail(`rmdir: failed to remove '${p}': Directory not empty`); remove(p, true); });
function copy(args, move) {
  const cmd = move ? 'mv' : 'cp';
  const [f, rest] = flags(args);
  if (rest.length < 2) G.fail(`${cmd}: missing destination`);
  const dest = rest.pop();
  for (const src of rest) {
    const n = walk(src, cmd);
    if (!G.can(n, 4)) G.fail(`${cmd}: ${src}: Permission denied`);
    if (n.t === 'd' && !move && !f.has('r')) G.fail(`cp: -r not specified; omitting directory '${src}'`);
    const d = G.node(dest);
    const target = d && d.t === 'd' ? dest.replace(/\/$/, '') + '/' + G.resolve(src).split('/').pop() : dest;
    if (G.resolve(target) === G.resolve(src)) G.fail(`${cmd}: '${src}' and '${target}' are the same file`);
    if ((G.resolve(target) + '/').startsWith(G.resolve(src) + '/')) G.fail(`${cmd}: cannot put a directory inside itself`);
    const { dirNode, name } = parentOf(target, cmd);
    if (!G.can(dirNode, 2)) G.fail(`${cmd}: ${target}: Permission denied`);
    const clone = JSON.parse(JSON.stringify(n));
    if (!move) (function own(x) { x.o = x.g = who(); if (x.c) Object.values(x.c).forEach(own); })(clone);
    if (move) remove(src, true);
    dirNode.c[name] = clone;
  }
}
C.cp = a => copy(a, false);
C.mv = a => copy(a, true);
C.chmod = a => {
  const [mode, ...files] = a.filter(x => x !== '-R');
  if (!files.length) G.fail('chmod: missing operand');
  for (const p of files) {
    const n = walk(p, 'chmod');
    if (who() !== 'root' && n.o !== who()) G.fail(`chmod: changing permissions of '${p}': Operation not permitted`);
    if (/^[0-7]{3,4}$/.test(mode)) n.m = parseInt(mode, 8) & 0o777;
    else {
      for (const part of mode.split(',')) {
        const m = /^([ugoa]*)([+\-=])([rwx]*)$/.exec(part);
        if (!m) G.fail(`chmod: invalid mode: '${mode}'`);
        const bits = [...m[3]].reduce((b, c) => b | { r: 4, w: 2, x: 1 }[c], 0);
        for (const w of (m[1] || 'a').replace('a', 'ugo')) {
          const s = { u: 6, g: 3, o: 0 }[w];
          if (m[2] === '+') n.m |= bits << s; else if (m[2] === '-') n.m &= ~(bits << s); else n.m = (n.m & ~(7 << s)) | (bits << s);
        }
      }
    }
  }
};
C.chown = a => {
  const [spec, ...files] = a.filter(x => x !== '-R');
  if (who() !== 'root') G.fail('chown: Operation not permitted (try sudo)');
  if (!files.length) G.fail('chown: missing operand');
  const [o, g] = spec.split(':');
  const rec = a.includes('-R');
  files.forEach(p => (function set(n) { if (o) n.o = o; if (g) n.g = g; if (rec && n.c) Object.values(n.c).forEach(set); })(walk(p, 'chown')));
};
C.sudo = (a, stdin) => {
  if (!a.length) G.fail('usage: sudo COMMAND');
  if (a.join(' ') === 'make me a sandwich') return 'Okay. 🥪';
  const prev = G.S.sudo;
  G.S.sudo = true;
  try { return G.exec(a, stdin); } finally { G.S.sudo = prev; }
};
C.su = () => G.fail('su: Authentication failure (interns do not get the root password. Use sudo.)');
C.tee = (a, s) => { const [f, r] = flags(a); r.forEach(p => G.write(p, s ?? '', f.has('a'), 'tee')); return s ?? ''; };
C.sh = C.bash = a => { if (!a.length) return ''; return G.script(G.read(a[0], 'bash')); };
C.env = () => Object.entries({ HOME: G.HOME, USER: who(), ...G.S.env }).map(([k, v]) => `${k}=${v}`).join('\n');
C.export = a => a.forEach(x => { const m = /^(\w+)=(.*)$/.exec(x); if (m) G.S.env[m[1]] = m[2]; });
C.history = () => G.S.log.map((l, i) => `${String(i + 1).padStart(4)}  ${l.c}`).join('\n');
C.which = a => a.map(x => C[x] ? '/usr/bin/' + x : `${x} not found`).join('\n');
C.man = a => G.help[a[0]] || (C[a[0]] ? `${a[0]}: no manual page here. Check the Field Guide panel.` : G.fail(`No manual entry for ${a[0] || '(nothing)'}`));
C.nano = C.vim = C.vi = a => {
  if (!a[0]) G.fail('usage: nano FILE');
  const n = G.node(a[0]);
  const text = n ? G.read(a[0], 'nano') : '';
  G.write(a[0], n ? '' : '', true, 'nano'); /* fails early when not writable */
  if (G.openEditor) G.openEditor(G.resolve(a[0]), text, G.S.sudo);
};
C.clear = () => { if (G.onClear) G.onClear(); };

C.cowsay = a => { const t = a.join(' ') || 'Moo. Ship it on Friday.'; return ` ${'_'.repeat(t.length + 2)}\n< ${t} >\n ${'-'.repeat(t.length + 2)}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`; };
C.sl = () => '🚂💨 You meant `ls`. The train accepts your apology.';
C.coffee = () => '☕ You refill your mug. Productivity +10% (not scientifically verified).';

G.help = {
  sudo: 'sudo COMMAND: run one command as root.',
  chmod: 'chmod 755 FILE or chmod +x FILE. r=4 w=2 x=1, for user, group, others.',
  ls: 'ls [-l] [-a] [DIR]: list files.',
  grep: 'grep [-i -n -r -c -v] PATTERN FILE: search text.',
};
C.help = () => `Linux    : pwd ls cd mkdir touch cat echo cp mv rm find grep head tail wc sort chmod chown sudo nano history man clear
Network  : ip ping nslookup curl ss traceroute
System   : ps kill apt systemctl journalctl
DevOps   : git python3 yamllint docker (compose) jenkins kubectl ansible ansible-playbook terraform
Extras   : | > >> && ||  and Tab for completion, ↑/↓ for history.`;
})(typeof window !== 'undefined' ? window : globalThis);
