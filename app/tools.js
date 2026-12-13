/* Simulators: networking, system, git, python, docker, jenkins, kubectl, ansible, terraform. */
(function (root) {
const G = root.G, C = G.cmds;
const F = m => G.fail(m);
const rid = (n = 7) => Array.from({ length: n }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
const table = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length))); return rows.map(r => r.map((c, i) => String(c).padEnd(w[i])).join('   ').trimEnd()).join('\n'); };
const opt = (a, ...names) => { for (const n of names) { const i = a.indexOf(n); if (i >= 0) return a[i + 1]; const e = a.find(x => x.startsWith(n + '=')); if (e) return e.slice(n.length + 1); } };
const needRoot = what => { if (G.who() !== 'root') F(`${what}: Permission denied (are you root? try sudo)`); };

/* ---------- networking and system ---------- */
const HOSTS = { localhost: '127.0.0.1', 'byteforge-dev01': '10.0.0.15', 'db.byteforge.internal': '10.0.0.20', 'web.byteforge.internal': '10.0.0.30', 'google.com': '142.250.72.14', 'github.com': '140.82.112.3' };
const ipOf = h => HOSTS[h] || (/^\d+\.\d+\.\d+\.\d+$/.test(h) ? h : null);
C.ip = a => /^a/.test(a[0] || '') ? '1: lo: <LOOPBACK,UP>\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP>\n    inet 10.0.0.15/24 brd 10.0.0.255 scope global eth0' : /^r/.test(a[0] || '') ? 'default via 10.0.0.1 dev eth0\n10.0.0.0/24 dev eth0 src 10.0.0.15' : F('usage: ip a | ip route');
C.ifconfig = () => C.ip(['a']);
C.ping = a => {
  const h = a.filter((x, i) => x[0] !== '-' && a[i - 1] !== '-c').pop();
  if (!h) F('usage: ping [-c N] HOST');
  const ip = ipOf(h);
  if (!ip) F(`ping: ${h}: Name or service not known`);
  const n = Math.min(+opt(a, '-c') || 3, 10);
  return `PING ${h} (${ip}) 56 bytes of data.\n` + Array.from({ length: n }, (_, i) => `64 bytes from ${ip}: icmp_seq=${i + 1} ttl=64 time=${(Math.random() * 9 + 1).toFixed(1)} ms`).join('\n') + `\n--- ${h} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss`;
};
C.nslookup = a => { const ip = ipOf(a[0] || ''); if (!ip) F(`** server can't find ${a[0]}: NXDOMAIN`); return `Server:  10.0.0.2\nAddress: 10.0.0.2#53\n\nName:    ${a[0]}\nAddress: ${ip}`; };
C.dig = a => `;; ANSWER SECTION:\n${a[0]}.  300  IN  A  ${ipOf(a[0]) || F('NXDOMAIN')}`;
C.traceroute = a => `traceroute to ${a[0]} (${ipOf(a[0]) || F('unknown host')})\n 1  gateway (10.0.0.1)  0.4 ms\n 2  ${a[0]}  2.1 ms`;
const listeners = () => {
  const S = G.S, l = [[22, 'sshd']];
  if (S.services.nginx) l.push([80, 'nginx']);
  if (S.services.jenkins) l.push([8080, 'java (jenkins)']);
  (S.docker?.containers || []).filter(c => c.up && c.port).forEach(c => l.push([+c.port.split(':')[0], 'docker-proxy']));
  S.procs.filter(p => p.port).forEach(p => l.push([p.port, p.cmd]));
  return l;
};
C.ss = C.netstat = () => table([['State', 'Local Address:Port', 'Process'], ...listeners().map(([p, n]) => ['LISTEN', '0.0.0.0:' + p, n])]);
C.curl = a => {
  const S = G.S, url = a.find((x, i) => x[0] !== '-' && a[i - 1] !== '-o' && a[i - 1] !== '-X');
  if (!url) F('curl: try `curl http://localhost`');
  const m = /^(?:https?:\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url);
  const host = m[1], port = +(m[2] || 80), path = m[3] || '/';
  const refused = () => F(`curl: (7) Failed to connect to ${host} port ${port}: Connection refused`);
  let body;
  const svc = S.k8s?.svcs.find(s => s.nodePort === port);
  if (!ipOf(host)) F(`curl: (6) Could not resolve host: ${host}`);
  if (svc) body = G.k8sResponds(svc) || refused();
  else {
    const c = (S.docker?.containers || []).find(c => c.up && c.port && +c.port.split(':')[0] === port);
    if (c) body = c.body;
    else if (port === 80 && S.services.nginx && host !== 'db.byteforge.internal') body = G.text(path === '/' ? '/var/www/html/index.html' : '/var/www/html' + path) ?? '<h1>404 Not Found</h1>';
    else if (port === 8080 && S.services.jenkins) body = '<title>Dashboard [Jenkins]</title>';
    else { const p = S.procs.find(p => p.port === port); body = p ? p.body : refused(); }
  }
  return a.includes('-I') ? 'HTTP/1.1 200 OK\nServer: simulated\nContent-Type: text/html' : body;
};
C.ps = () => table([['PID', 'USER', 'COMMAND'], ...G.S.procs.map(p => [p.pid, p.u, p.cmd]), ...(G.S.services.nginx ? [[900, 'www-data', 'nginx: worker']] : []), [1337, G.S.user, 'bash']]);
C.kill = a => {
  const pid = +a.filter(x => x[0] !== '-')[0], i = G.S.procs.findIndex(p => p.pid === pid);
  if (i < 0) F(`kill: (${pid}) - No such process`);
  if (G.S.procs[i].u !== G.who() && G.who() !== 'root') F(`kill: (${pid}) - Operation not permitted`);
  G.S.procs.splice(i, 1);
};
C.apt = C['apt-get'] = a => {
  const [cmd, ...rest] = a.filter(x => x !== '-y');
  needRoot('apt');
  if (cmd === 'update') return 'Reading package lists... Done';
  if (cmd !== 'install' || !rest.length) F('usage: sudo apt update | sudo apt install PKG');
  return rest.map(p => { if (!/^(nginx|ansible|terraform|jenkins|tree|htop|docker\.io|kubectl)$/.test(p)) F(`E: Unable to locate package ${p}`); if (G.S.pkgs.includes(p)) return `${p} is already the newest version.`; G.S.pkgs.push(p); return `Setting up ${p} ... done`; }).join('\n');
};
C.systemctl = a => {
  const [act, raw] = a, s = (raw || '').replace('.service', '');
  if (!(s in G.S.services)) F(`Unit ${s || '?'}.service could not be found.`);
  if (s === 'nginx' && !G.S.pkgs.includes('nginx')) F('Unit nginx.service could not be found. (Is it installed?)');
  if (act === 'status') return `● ${s}.service\n   Active: ${G.S.services[s] ? 'active (running)' : 'inactive (dead)'}`;
  if (!['start', 'stop', 'restart', 'enable'].includes(act)) F('usage: systemctl status|start|stop|restart NAME');
  if (G.who() !== 'root') F('Failed to ' + act + ': Interactive authentication required. (use sudo)');
  if (act !== 'enable') G.S.services[s] = act !== 'stop';
};
C.service = a => C.systemctl([a[1], a[0]]);
C.journalctl = a => `-- logs for ${opt(a, '-u') || 'system'} --\nStarted ${opt(a, '-u') || 'session'}.`;

/* ---------- git ---------- */
function repo() {
  let p = G.S.cwd;
  while (p) { const r = G.S.repos?.[p]; if (r && G.node(p + '/.git')) return [p, r]; p = p.slice(0, p.lastIndexOf('/')); }
  F('fatal: not a git repository (or any of the parent directories): .git');
}
const snapshot = base => { const files = {}; (function go(n, rel) { for (const [k, v] of Object.entries(n.c)) { if (k === '.git') continue; if (v.t === 'd') go(v, rel + k + '/'); else files[rel + k] = v.d; } })(G.node(base), ''); return files; };
const head = r => r.commits[r.branches[r.branch]]?.files || {};
const diffs = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
const writeTree = (base, from, to) => {
  Object.keys(from).filter(k => !(k in to)).forEach(k => G.cmds.rm(['-f', base + '/' + k]));
  Object.entries(to).forEach(([k, v]) => { G.mkdirp((base + '/' + k).replace(/\/[^/]*$/, ''), G.who()); G.write(base + '/' + k, v); });
};
C.git = a => {
  const S = G.S, [cmd, ...rest] = a;
  S.repos = S.repos || {};
  if (cmd === 'config') { if (rest[0] === '--global') rest.shift(); if (rest.length < 2) return S.env['git.' + rest[0]] || ''; S.env['git.' + rest[0]] = rest.slice(1).join(' '); return; }
  if (cmd === 'init') {
    const p = rest[0] ? G.resolve(rest[0]) : S.cwd;
    C.mkdir(['-p', p + '/.git']);
    S.repos[p] = S.repos[p] || { branch: 'main', branches: { main: null }, commits: {}, index: {}, remote: null, pushed: {} };
    return `Initialized empty Git repository in ${p}/.git/`;
  }
  if (cmd === 'clone') {
    const url = rest[0] || F('usage: git clone URL'), name = url.split('/').pop().replace('.git', '');
    const files = G.remotes?.[url] || F(`fatal: repository '${url}' not found`);
    C.mkdir([name]);
    const base = G.resolve(name);
    C.git(['init', base]);
    writeTree(base, {}, files);
    const r = S.repos[base]; r.commits.a1b2c3d = { files: { ...files }, msg: 'Initial commit', parent: null }; r.branches.main = 'a1b2c3d'; r.index = { ...files }; r.remote = url;
    return `Cloning into '${name}'...\ndone.`;
  }
  const [base, r] = repo(), work = snapshot(base), last = head(r);
  /* untracked files listed in .gitignore are invisible to git */
  const ignore = (work['.gitignore'] || '').split('\n').map(l => l.trim().replace(/\/$/, '')).filter(l => l && l[0] !== '#').map(l => new RegExp('(^|/)' + l.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '($|/)'));
  Object.keys(work).filter(k => !(k in r.index) && ignore.some(re => re.test(k))).forEach(k => delete work[k]);
  /* undo commands: restore, reset, revert */
  const relOf = x => { const full = G.resolve(x); return full === base ? '' : full.slice(base.length + 1); };
  const pick = (names, keys) => names.flatMap(x => { const rel = relOf(x); const hit = keys.filter(k => !rel || k === rel || k.startsWith(rel + '/')); if (!hit.length && rel) F(`error: pathspec '${x}' did not match any file(s) known to git`); return hit; });
  const unstage = names => pick(names, [...new Set([...Object.keys(last), ...Object.keys(r.index)])]).forEach(k => k in last ? r.index[k] = last[k] : delete r.index[k]);
  const discard = names => pick(names, Object.keys(r.index)).forEach(k => writeTree(base, {}, { [k]: r.index[k] }));
  const commitAt = ref => {
    const m = /^(.+?)(?:~(\d+)|(\^))?$/.exec(ref);
    let h = m[1] === 'HEAD' ? r.branches[r.branch] : m[1] in r.branches ? r.branches[m[1]] : Object.keys(r.commits).find(k => m[1].length >= 4 && k.startsWith(m[1]));
    for (let i = m[3] ? 1 : +m[2] || 0; i > 0 && h; i--) h = r.commits[h].parent;
    return h || F(`fatal: ambiguous argument '${ref}': unknown revision`);
  };
  if (cmd === 'restore' || (cmd === 'checkout' && rest[0] === '--')) {
    const names = rest.filter(x => x !== '--' && x !== '--staged');
    if (!names.length) F('fatal: you must specify path(s) to restore');
    return void (rest.includes('--staged') ? unstage(names) : discard(names));
  }
  if (cmd === 'reset') {
    const names = rest.filter(x => !x.startsWith('--'));
    if (!rest.includes('--hard')) return void unstage(names.filter(x => x !== 'HEAD').length ? names.filter(x => x !== 'HEAD') : ['.']);
    const h = commitAt(names[0] || 'HEAD'), next = r.commits[h].files;
    writeTree(base, r.index, next); r.index = { ...next }; r.branches[r.branch] = h;
    return `HEAD is now at ${h} ${r.commits[h].msg}`;
  }
  if (cmd === 'revert') {
    const target = r.commits[commitAt(rest.filter(x => !x.startsWith('--'))[0] || F('usage: git revert <commit>'))];
    if (diffs(last, work).some(k => k in r.index) || diffs(last, r.index).length) F('error: your local changes would be overwritten by revert. Commit or restore them first.');
    const before = r.commits[target.parent]?.files || {}, next = { ...last };
    diffs(before, target.files).forEach(k => k in before ? next[k] = before[k] : delete next[k]);
    writeTree(base, last, next); r.index = { ...next };
    const h = rid(), msg = `Revert "${target.msg}"`;
    r.commits[h] = { files: next, msg, parent: r.branches[r.branch] }; r.branches[r.branch] = h;
    return `[${r.branch} ${h}] ${msg}`;
  }
  if (cmd === 'status') {
    const staged = diffs(last, r.index), unstaged = diffs(r.index, work).filter(k => k in r.index), untracked = Object.keys(work).filter(k => !(k in r.index));
    let o = `On branch ${r.branch}\n`;
    if (staged.length) o += 'Changes to be committed:\n' + staged.map(k => '  ' + (k in last ? 'modified' : 'new file') + ':   ' + k).join('\n') + '\n';
    if (unstaged.length) o += 'Changes not staged for commit:\n' + unstaged.map(k => '  ' + (k in work ? 'modified' : 'deleted') + ':   ' + k).join('\n') + '\n';
    if (untracked.length) o += 'Untracked files:\n' + untracked.map(k => '  ' + k).join('\n') + '\n';
    return staged.length + unstaged.length + untracked.length ? o : o + 'nothing to commit, working tree clean';
  }
  if (cmd === 'add') {
    if (!rest.length) F('Nothing specified, nothing added. (try `git add .`)');
    for (const t of rest) {
      const full = t === '-A' ? base : G.resolve(t);
      const rel = full === base ? '' : full.slice(base.length + 1);
      const hit = k => !rel || k === rel || k.startsWith(rel + '/');
      const keys = [...new Set([...Object.keys(work), ...Object.keys(r.index)])].filter(hit);
      if (!keys.length && rel) F(`fatal: pathspec '${t}' did not match any files`);
      keys.forEach(k => k in work ? r.index[k] = work[k] : delete r.index[k]);
    }
    return;
  }
  if (cmd === 'commit') {
    if (rest.includes('-am') || rest.includes('-a')) Object.keys(r.index).forEach(k => k in work ? r.index[k] = work[k] : delete r.index[k]);
    const msg = opt(rest, '-m', '-am') || F('error: use git commit -m "your message"');
    if (!diffs(last, r.index).length) F('nothing to commit (did you forget git add?)');
    const h = rid();
    r.commits[h] = { files: { ...r.index }, msg, parent: r.branches[r.branch] };
    r.branches[r.branch] = h;
    return `[${r.branch} ${h}] ${msg}\n ${Object.keys(r.index).length} file(s) tracked`;
  }
  if (cmd === 'log') {
    let h = r.branches[r.branch];
    if (!h) F(`fatal: your current branch '${r.branch}' does not have any commits yet`);
    const o = [];
    while (h) { o.push(rest.includes('--oneline') ? `${h} ${r.commits[h].msg}` : `commit ${h}\nAuthor: ${S.env['git.user.name'] || 'newbie'}\n\n    ${r.commits[h].msg}\n`); h = r.commits[h].parent; }
    return o.join('\n');
  }
  if (cmd === 'diff') return diffs(r.index, work).filter(k => k in r.index).map(k => `diff --git ${k}\n` + r.index[k].split('\n').filter(l => !(work[k] || '').split('\n').includes(l)).map(l => '-' + l).concat((work[k] || '').split('\n').filter(l => !r.index[k].split('\n').includes(l)).map(l => '+' + l)).join('\n')).join('\n');
  if (cmd === 'branch') {
    if (!rest.length) return Object.keys(r.branches).map(b => (b === r.branch ? '* ' : '  ') + b).join('\n');
    if (rest[0] === '-d') { if (rest[1] === r.branch) F('error: cannot delete the current branch'); delete r.branches[rest[1]]; return; }
    if (rest[0] in r.branches) F(`fatal: a branch named '${rest[0]}' already exists`);
    r.branches[rest[0]] = r.branches[r.branch]; return;
  }
  if (cmd === 'checkout' || cmd === 'switch') {
    const create = rest[0] === '-b' || rest[0] === '-c', name = create ? rest[1] : rest[0];
    if (create) { if (name in r.branches) F(`fatal: a branch named '${name}' already exists`); r.branches[name] = r.branches[r.branch]; }
    else if (!(name in r.branches)) F(`error: pathspec '${name}' did not match any branch`);
    else if (diffs(last, work).some(k => k in r.index)) F('error: your local changes would be overwritten. Commit them first.');
    else { const next = r.commits[r.branches[name]]?.files || {}; writeTree(base, last, next); r.index = { ...next }; }
    r.branch = name;
    return `Switched to ${create ? 'a new ' : ''}branch '${name}'`;
  }
  if (cmd === 'merge') {
    const name = rest[0], h = r.branches[name];
    if (h === undefined) F(`merge: ${name} - not something we can merge`);
    const theirs = r.commits[h]?.files || {};
    const changed = diffs(last, theirs);
    if (!changed.length) return 'Already up to date.';
    const merged = { ...last, ...theirs };
    writeTree(base, last, merged); r.index = { ...merged };
    const n = rid();
    r.commits[n] = { files: merged, msg: `Merge branch '${name}'`, parent: h };
    r.branches[r.branch] = n;
    return `Merge made. ${changed.length} file(s) changed.`;
  }
  if (cmd === 'remote') { if (rest[0] === 'add') { r.remote = rest[2]; return; } return r.remote ? `origin\t${r.remote}` : ''; }
  if (cmd === 'push') {
    if (!r.remote) F('fatal: No configured push destination. Use: git remote add origin URL');
    const b = rest.filter(x => x[0] !== '-')[1] || r.branch;
    if (!r.branches[b]) F(`error: src refspec ${b} does not match any`);
    r.pushed[b] = r.branches[b];
    return `To ${r.remote}\n * ${b} -> ${b}`;
  }
  if (cmd === 'pull') return 'Already up to date.';
  F(`git: '${cmd}' is not supported in this simulator`);
};

/* ---------- python and yaml ---------- */
const pyFiles = { read: p => G.read(p, 'python3'), write: (p, d, ap) => G.write(p, d, ap, 'python3') };
C.python3 = C.python = a => {
  if (a[0] === '--version') return 'Python 3.12.0 (simulated subset)';
  if (a[0] === '-c') return G.python(a[1] || '', pyFiles);
  if (!a[0]) F('Interactive mode is not available. Write a file with nano, then: python3 file.py');
  return G.python(G.read(a[0], 'python3'), pyFiles);
};
C.yamllint = a => { const t = G.read(a[0] || F('usage: yamllint FILE'), 'yamllint'); G.yaml(t); return `${a[0]}: OK ✓`; };
const loadYaml = f => G.yaml(G.read(f, 'open'));

/* ---------- docker ---------- */
const IMAGES = { nginx: '<h1>Welcome to nginx!</h1>', redis: 'redis', postgres: 'postgres', 'python:3.12-slim': '', python: '', alpine: '', 'hello-world': '', httpd: '<h1>It works!</h1>' };
const dk = () => G.S.docker = G.S.docker || { images: [], containers: [] };
const tag = n => n.includes(':') ? n : n + ':latest';
const findImage = n => dk().images.find(i => i.name === tag(n));
function pull(n) {
  if (findImage(n)) return findImage(n);
  const b = n.replace(/:latest$/, '');
  const base = b in IMAGES ? b : b.split(':')[0];
  if (!(base in IMAGES)) F(`Error response from daemon: pull access denied for ${n}, repository does not exist`);
  const img = { name: tag(n), id: rid(12), body: IMAGES[base] };
  dk().images.push(img);
  return img;
}
function start(name, image, port) {
  const d = dk();
  if (d.containers.some(c => c.name === name)) F(`Error: the container name "${name}" is already in use`);
  if (port && listeners().some(l => l[0] === +port.split(':')[0])) F(`Error: port ${port.split(':')[0]} is already allocated`);
  const c = { id: rid(12), name, image: image.name, port: port || null, body: image.body, up: true };
  d.containers.push(c);
  return c;
}
C.docker = (a, stdin) => {
  if (!G.S.services.docker) F('Cannot connect to the Docker daemon. Is it running?');
  const d = dk(), [cmd, ...rest] = a;
  const find = x => d.containers.find(c => c.name === x || (x && c.id.startsWith(x))) || F(`Error: No such container: ${x}`);
  if (cmd === 'compose') return compose(rest);
  if (cmd === '--version') return 'Docker version 27.0 (simulated)';
  if (cmd === 'pull') { pull(rest[0] || F('docker pull IMAGE')); return `Status: Downloaded newer image for ${tag(rest[0])}`; }
  if (cmd === 'images') return table([['REPOSITORY', 'TAG', 'IMAGE ID'], ...d.images.map(i => [...i.name.split(':'), i.id])]);
  if (cmd === 'ps') return table([['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'], ...d.containers.filter(c => c.up || rest.includes('-a')).map(c => [c.id, c.image, c.up ? 'Up' : 'Exited', c.port || '', c.name])]);
  if (cmd === 'build') {
    const t = opt(rest, '-t', '--tag') || F('usage: docker build -t NAME:TAG .');
    const ctx = rest[rest.length - 1];
    const df = G.text(ctx + '/Dockerfile') ?? F(`ERROR: failed to read Dockerfile in '${ctx}'`);
    const ins = df.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#');
    if (!/^FROM\s+\S+/.test(ins[0] || '')) F('ERROR: Dockerfile must begin with a FROM instruction');
    const base = pull(ins[0].split(/\s+/)[1]);
    let body = base.body;
    const log = ins.map((l, i) => {
      const [op, ...p] = l.split(/\s+/);
      if (!/^(FROM|RUN|COPY|ADD|WORKDIR|ENV|EXPOSE|CMD|ENTRYPOINT|USER|ARG|LABEL)$/.test(op)) F(`ERROR: unknown instruction: ${op}`);
      if (op === 'COPY') {
        if (p.length < 2) F('ERROR: COPY needs a source and a destination');
        if (p[0] !== '.' && !G.node(ctx + '/' + p[0])) F(`ERROR: COPY failed: ${p[0]}: not found`);
        const t = G.text(ctx + '/' + (p[0] === '.' ? 'index.html' : p[0]));
        if (t !== null && /html/.test(p[0] === '.' ? 'html' : p[0])) body = t;
      }
      return `[${i + 1}/${ins.length}] ${l}`;
    });
    d.images = d.images.filter(i => i.name !== tag(t));
    d.images.push({ name: tag(t), id: rid(12), body, built: true, cmd: ins.some(l => /^(CMD|ENTRYPOINT)/.test(l)) });
    return log.join('\n') + `\nSuccessfully tagged ${tag(t)}`;
  }
  if (cmd === 'run') {
    let name, port, det = false, i = 0;
    for (; i < rest.length && rest[i][0] === '-'; i++) {
      if (rest[i] === '-d') det = true;
      else if (rest[i] === '--name') name = rest[++i];
      else if (rest[i] === '-p') port = rest[++i];
      else if (rest[i] === '-e' || rest[i] === '-v') i++;
    }
    const img = pull(rest[i] || F('usage: docker run [-d] [-p H:C] [--name N] IMAGE'));
    if (img.name.startsWith('hello-world')) return 'Hello from Docker!';
    if (port && !/^\d+:\d+$/.test(port)) F('docker: invalid port mapping, use HOST:CONTAINER');
    const c = start(name || 'container_' + rid(4), img, port);
    return det ? c.id : `(attached) ${c.name} is running. Tip: use -d to run in the background.`;
  }
  if (cmd === 'stop' || cmd === 'start') { find(rest[0]).up = cmd === 'start'; return rest[0]; }
  if (cmd === 'rm') { const c = find(rest.filter(x => x !== '-f')[0]); if (c.up && !rest.includes('-f')) F('Error: cannot remove a running container. Stop it first.'); d.containers.splice(d.containers.indexOf(c), 1); return c.name; }
  if (cmd === 'rmi') { d.images = d.images.filter(i => i.name !== tag(rest[0])); return 'Untagged: ' + rest[0]; }
  if (cmd === 'logs') return `${find(rest[0]).name} started\nlistening...`;
  if (cmd === 'exec') { const x = rest.filter(x => x[0] !== '-'); find(x[0]); return x[1] === 'hostname' ? find(x[0]).id : `(inside ${x[0]}) ok`; }
  F(`docker: '${cmd || ''}' is not supported here`);
};
C['docker-compose'] = a => compose(a);
function compose(a) {
  const file = ['docker-compose.yml', 'docker-compose.yaml', 'compose.yaml', 'compose.yml'].find(f => G.node(f)) || F('no configuration file provided: not found (create docker-compose.yml here)');
  const doc = loadYaml(file);
  const svcs = doc && doc.services || F('compose file must have a top-level "services:" key');
  const project = G.S.cwd.split('/').pop(), d = dk(), cname = s => `${project}-${s}-1`;
  if (a[0] === 'up') return Object.entries(svcs).map(([n, s]) => {
    if (!s || (!s.image && !s.build)) F(`service "${n}" has neither an image nor a build context`);
    if (d.containers.some(c => c.name === cname(n))) return `Container ${cname(n)}  Running`;
    let img;
    if (s.build) { C.docker(['build', '-t', `${project}-${n}`, String(s.build)]); img = findImage(`${project}-${n}`); }
    else img = pull(String(s.image));
    start(cname(n), img, s.ports ? String(s.ports[0]) : null).project = project;
    return `Container ${cname(n)}  Started`;
  }).join('\n');
  if (a[0] === 'down') { d.containers = d.containers.filter(c => c.project !== project); return 'Containers removed'; }
  if (a[0] === 'ps') return table([['NAME', 'STATUS'], ...d.containers.filter(c => c.project === project).map(c => [c.name, c.up ? 'Up' : 'Exited'])]);
  F('usage: docker compose up -d | ps | down');
}

/* ---------- jenkins ---------- */
C.jenkins = a => {
  const S = G.S, [cmd, name] = a;
  if (!S.services.jenkins) F('jenkins: cannot reach http://localhost:8080 (is the service running?)');
  const j = S.jenkins = S.jenkins || { logged: false, jobs: {} };
  if (cmd === 'login') { if (name !== (G.text('/var/lib/jenkins/secrets/initialAdminPassword') || '').trim()) F('jenkins: invalid password'); j.logged = true; return 'Logged in as admin ✓'; }
  if (!j.logged) F('jenkins: not logged in. Use: jenkins login PASSWORD');
  if (cmd === 'jobs') return Object.entries(j.jobs).map(([n, x]) => `${n}  [${x.type}]  last: ${x.last || 'never built'}`).join('\n') || 'No jobs yet.';
  if (cmd === 'create-job') {
    const file = a[2] || F('usage: jenkins create-job NAME SCRIPT.sh | Jenkinsfile');
    G.read(file, 'jenkins');
    j.jobs[name] = { type: /Jenkinsfile$/.test(file) ? 'pipeline' : 'freestyle', file: G.resolve(file), builds: 0 };
    return `Created ${j.jobs[name].type} job '${name}'`;
  }
  if (cmd === 'build') {
    const job = j.jobs[name] || F(`jenkins: no such job '${name}'`);
    const script = G.text(job.file) ?? F('jenkins: job script is missing');
    const num = ++job.builds, cwd = S.cwd;
    let out = `Started build #${num}\n`;
    job.last = 'FAILURE'; job.stages = [];
    S.cwd = job.file.replace(/\/[^/]*$/, '') || '/';
    const sh = c => { const r = G.run(c, true); out += `+ ${c}\n${r.out}`; if (!r.ok) F(out + 'Finished: FAILURE'); };
    try {
      if (job.type === 'freestyle') script.split('\n').filter(l => l.trim() && l[0] !== '#').forEach(sh);
      else {
        const bare = script.replace(/'[^'\n]*'|"[^"\n]*"/g, '');
        if (!/^\s*pipeline\s*\{/.test(script)) F('WorkflowScript: the file must start with pipeline {');
        if ((bare.match(/\{/g) || []).length !== (bare.match(/\}/g) || []).length) F('WorkflowScript: unbalanced { } braces');
        if (!/\bagent\s+(any|none|\{)/.test(script)) F('WorkflowScript: Missing required section "agent"');
        if (!/\bstages\s*\{/.test(script)) F('WorkflowScript: Missing required section "stages"');
        const parts = script.split(/\bstage\s*\(\s*['"]/).slice(1);
        if (!parts.length) F('WorkflowScript: No stages defined');
        for (const part of parts) {
          const stage = part.match(/^[^'"]*/)[0];
          out += `[Pipeline] stage (${stage})\n`;
          for (const m of part.matchAll(/\b(sh|echo)\s+(['"])(.*?)\2/g)) m[1] === 'echo' ? out += m[3] + '\n' : sh(m[3]);
          job.stages.push(stage);
        }
      }
      job.last = 'SUCCESS';
    } finally { S.cwd = cwd; }
    return out + 'Finished: SUCCESS';
  }
  F('usage: jenkins login PW | jobs | create-job NAME FILE | build NAME');
};

/* ---------- kubernetes ---------- */
const kc = () => G.S.k8s = G.S.k8s || { deps: [], svcs: [], dead: {} };
const pods = () => kc().deps.flatMap(d => Array.from({ length: d.replicas }, (_, i) => ({ dep: d, name: `${d.name}-${d.hash}-${d.ids[i] || (d.ids[i] = rid(5))}` })));
const imageOk = img => !!findImage(img) || img.split(':')[0] in IMAGES;
const matches = (sel, labels) => Object.entries(sel).every(([k, v]) => labels[k] === v);
G.k8sResponds = svc => { const d = kc().deps.find(d => d.replicas > 0 && matches(svc.selector, d.labels) && imageOk(d.image)); if (!d) return null; return findImage(d.image)?.body || IMAGES[d.image.split(':')[0]] || `OK from ${d.name}`; };
function apply(doc) {
  const k = kc();
  if (!doc || !doc.kind || !doc.apiVersion) F('error: manifest needs apiVersion and kind');
  const name = doc.metadata?.name || F('error: metadata.name is required');
  const spec = doc.spec || F('error: spec is required');
  if (doc.kind === 'Deployment') {
    if (doc.apiVersion !== 'apps/v1') F('error: Deployment uses apiVersion: apps/v1');
    const sel = spec.selector?.matchLabels || F('error: spec.selector.matchLabels is required');
    const labels = spec.template?.metadata?.labels || F('error: spec.template.metadata.labels is required');
    if (!matches(sel, labels)) F('error: `selector` does not match template `labels`');
    const c = spec.template.spec?.containers?.[0];
    if (!c?.name || !c?.image) F('error: template.spec.containers needs a name and an image');
    const old = k.deps.find(d => d.name === name);
    const d = { name, replicas: spec.replicas ?? 1, image: String(c.image), labels, hash: rid(6), ids: [] };
    old ? Object.assign(old, d) : k.deps.push(d);
    return `deployment.apps/${name} ${old ? 'configured' : 'created'}`;
  }
  if (doc.kind === 'Service') {
    const port = spec.ports?.[0]?.port || F('error: spec.ports[0].port is required');
    if (!spec.selector) F('error: spec.selector is required');
    const type = spec.type || 'ClusterIP';
    const s = { name, type, selector: spec.selector, port, nodePort: type === 'NodePort' ? spec.ports[0].nodePort || 30080 : null };
    const i = k.svcs.findIndex(x => x.name === name);
    i < 0 ? k.svcs.push(s) : k.svcs[i] = s;
    return `service/${name} ${i < 0 ? 'created' : 'configured'}`;
  }
  F(`error: kind "${doc.kind}" is not supported in this simulator (use Deployment or Service)`);
}
C.kubectl = a => {
  const k = kc(), [cmd, what, name] = a;
  const res = w => /^po/.test(w) ? 'pods' : /^deploy/.test(w) ? 'deployments' : /^(svc|service)/.test(w) ? 'services' : /^no/.test(w) ? 'nodes' : w;
  const dep = n => k.deps.find(d => d.name === n.replace(/^deploy(ment)?\//, '')) || F(`Error: deployments "${n}" not found`);
  if (cmd === 'get') {
    const r = res(what || '');
    if (r === 'nodes') return table([['NAME', 'STATUS', 'ROLES'], ['node-1', 'Ready', 'control-plane'], ['node-2', 'Ready', 'worker']]);
    const out = [];
    if (r === 'pods' || r === 'all') out.push(table([['NAME', 'READY', 'STATUS'], ...pods().map(p => [p.name, imageOk(p.dep.image) ? '1/1' : '0/1', imageOk(p.dep.image) ? 'Running' : 'ImagePullBackOff'])]));
    if (r === 'deployments' || r === 'all') out.push(table([['NAME', 'READY', 'IMAGE'], ...k.deps.map(d => [d.name, `${imageOk(d.image) ? d.replicas : 0}/${d.replicas}`, d.image])]));
    if (r === 'services' || r === 'all') out.push(table([['NAME', 'TYPE', 'PORT(S)'], ['kubernetes', 'ClusterIP', '443/TCP'], ...k.svcs.map(s => [s.name, s.type, s.port + (s.nodePort ? ':' + s.nodePort : '') + '/TCP'])]));
    if (!out.length) F('usage: kubectl get pods|deployments|services|nodes|all');
    return out.join('\n\n');
  }
  if (cmd === 'apply') { const f = opt(a, '-f', '--filename') || F('usage: kubectl apply -f FILE.yaml'); const docs = loadYaml(f); return [].concat(docs).map(apply).join('\n'); }
  if (cmd === 'create' && what === 'deployment') { const image = opt(a, '--image') || F('--image is required'); return apply({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name }, spec: { replicas: +opt(a, '--replicas') || 1, selector: { matchLabels: { app: name } }, template: { metadata: { labels: { app: name } }, spec: { containers: [{ name, image }] } } } }); }
  if (cmd === 'expose') { const d = dep(name); return apply({ apiVersion: 'v1', kind: 'Service', metadata: { name: opt(a, '--name') || d.name }, spec: { type: opt(a, '--type'), selector: d.labels, ports: [{ port: +opt(a, '--port') || 80 }] } }); }
  if (cmd === 'scale') { const d = dep(what === 'deployment' ? name : what), n = opt(a, '--replicas'); if (n === undefined || !/^\d+$/.test(n) || +n > 20) F('usage: kubectl scale deployment NAME --replicas=3 (max 20 here)'); d.replicas = +n; return `deployment.apps/${d.name} scaled`; }
  if (cmd === 'set' && what === 'image') { const d = dep(name), [, img] = (a[3] || '').split('='); if (!img) F('usage: kubectl set image deployment/NAME CONTAINER=IMAGE'); d.image = img; d.hash = rid(6); d.ids = []; return 'deployment.apps/' + d.name + ' image updated'; }
  if (cmd === 'rollout') return `deployment "${dep(name).name}" successfully rolled out`;
  if (cmd === 'delete') {
    if (res(what || '') === 'pods') {
      const p = pods().find(p => p.name === name) || F(`Error: pods "${name}" not found`);
      p.dep.ids.splice(p.dep.ids.indexOf(name.split('-').pop()), 1);
      k.dead[p.dep.name] = true;
      return `pod "${name}" deleted   (the Deployment is already creating a replacement 👀)`;
    }
    const list = res(what) === 'services' ? k.svcs : k.deps, i = list.findIndex(x => x.name === name);
    if (i < 0) F(`Error: "${name}" not found`);
    list.splice(i, 1); return `"${name}" deleted`;
  }
  if (cmd === 'logs') { if (!pods().some(p => p.name === what)) F(`Error: pod "${what}" not found`); return 'listening on port 80\nGET / 200'; }
  if (cmd === 'describe') { const d = dep(name || what); return `Name: ${d.name}\nReplicas: ${d.replicas}\nImage: ${d.image}\nLabels: ${JSON.stringify(d.labels)}`; }
  F('kubectl: supported: get, apply -f, create deployment, expose, scale, set image, delete, logs, describe');
};

/* ---------- ansible ---------- */
function inventory(path) {
  const groups = { all: [] };
  let g = 'all';
  for (const l of G.read(path, 'ansible').split('\n')) {
    const s = l.trim();
    if (!s || s[0] === '#') continue;
    const m = /^\[(\w+)\]$/.exec(s);
    if (m) { g = m[1]; groups[g] = []; continue; }
    const h = s.split(/\s+/)[0];
    (groups[g] = groups[g] || []).push(h);
    if (g !== 'all') groups.all.push(h);
  }
  return groups;
}
const hostsFor = (inv, pat) => inv[pat] || (inv.all.includes(pat) ? [pat] : F(`ERROR: no hosts matched "${pat}"`));
const needAnsible = () => { if (!G.S.pkgs.includes('ansible')) F('ansible: command not found (install it: sudo apt install ansible)'); };
C.ansible = a => {
  needAnsible();
  const inv = inventory(opt(a, '-i') || F('usage: ansible GROUP -i inventory -m ping'));
  const hosts = hostsFor(inv, a[0]);
  if (opt(a, '-m') !== 'ping') F('Only the ping module is supported ad hoc: -m ping');
  return hosts.map(h => `${h} | SUCCESS => { "ping": "pong" }`).join('\n');
};
C['ansible-playbook'] = a => {
  needAnsible();
  const inv = inventory(opt(a, '-i') || F('usage: ansible-playbook -i inventory playbook.yml'));
  const file = a.filter((x, i) => x[0] !== '-' && a[i - 1] !== '-i').pop() || F('playbook file is required');
  const plays = loadYaml(file);
  if (!Array.isArray(plays)) F('ERROR: a playbook must be a list of plays (start with "- name:")');
  const A = G.S.ansible = G.S.ansible || {};
  let out = '';
  for (const play of plays) {
    const hosts = hostsFor(inv, play.hosts || F('ERROR: every play needs "hosts:"'));
    out += `PLAY [${play.name || play.hosts}]\n`;
    const count = Object.fromEntries(hosts.map(h => [h, { ok: 0, changed: 0 }]));
    for (const t of play.tasks || F('ERROR: the play has no "tasks:"')) {
      const mod = Object.keys(t).find(k => !['name', 'become'].includes(k));
      const short = (mod || '').replace('ansible.builtin.', '');
      if (!['apt', 'service', 'copy', 'file', 'ping', 'debug'].includes(short)) F(`ERROR: unknown module "${mod}" in task "${t.name}"`);
      const args = t[mod] || {};
      out += `\nTASK [${t.name || short}]\n`;
      for (const h of hosts) {
        if ((short === 'apt' || short === 'service') && !(play.become || t.become)) F(out + `fatal: [${h}]: FAILED! => permission denied (add "become: true" to run as root)`);
        const host = A[h] = A[h] || { pkgs: [], svcs: [], files: {} };
        let changed = false;
        if (short === 'apt') { if (!args.name) F('ERROR: apt needs "name:"'); if (!host.pkgs.includes(args.name)) { host.pkgs.push(args.name); changed = true; } }
        if (short === 'service') { if (!host.pkgs.includes(args.name)) F(out + `fatal: [${h}]: FAILED! => Could not find the requested service ${args.name}`); if (args.state === 'started' && !host.svcs.includes(args.name)) { host.svcs.push(args.name); changed = true; } }
        if (short === 'copy') { if (!args.dest) F('ERROR: copy needs "dest:"'); const data = args.content ?? G.read(args.src || F('ERROR: copy needs src or content'), 'ansible'); if (host.files[args.dest] !== data) { host.files[args.dest] = data; changed = true; } }
        if (short === 'file') { if (!(args.path in host.files)) { host.files[args.path] = ''; changed = true; } }
        count[h].ok++; if (changed) count[h].changed++;
        out += short === 'debug' ? `ok: [${h}] => ${args.msg}\n` : `${changed ? 'changed' : 'ok'}: [${h}]\n`;
      }
    }
    out += '\nPLAY RECAP\n' + hosts.map(h => `${h} : ok=${count[h].ok} changed=${count[h].changed} failed=0`).join('\n') + '\n';
    A.last = Object.values(count).reduce((n, c) => n + c.changed, 0);
  }
  return out;
};

/* ---------- terraform ---------- */
function hcl(base) {
  const dirNode = G.node(base);
  const text = Object.entries(dirNode.c).filter(([k]) => k.endsWith('.tf')).map(([, v]) => v.d).join('\n').replace(/(#|\/\/).*$/gm, '');
  if (!text.trim()) F('Error: No configuration files (create main.tf here)');
  const bare = text.replace(/"(\\.|[^"\\])*"/g, '""');
  if ((bare.match(/\{/g) || []).length !== (bare.match(/\}/g) || []).length) F('Error: Unclosed configuration block (check your { })');
  const vars = {}, res = {};
  const blocks = [];
  const re = /(\w+)((?:\s+"[^"]*")*)\s*\{/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 1, i = re.lastIndex;
    for (; depth && i < text.length; i++) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; }
    blocks.push({ type: m[1], labels: [...m[2].matchAll(/"([^"]*)"/g)].map(x => x[1]), body: text.slice(re.lastIndex, i - 1) });
    re.lastIndex = i;
  }
  const attrs = body => Object.fromEntries([...body.matchAll(/^\s*(\w+)\s*=\s*(.+?)\s*$/gm)].map(x => [x[1], x[2]]));
  blocks.filter(b => b.type === 'variable').forEach(b => vars[b.labels[0]] = attrs(b.body).default);
  const val = v => {
    const ref = /^var\.(\w+)$/.exec(v);
    if (ref) { if (vars[ref[1]] === undefined) F(`Error: Reference to undeclared variable or missing default: var.${ref[1]}`); v = vars[ref[1]]; }
    return v.replace(/^"|"$/g, '').replace(/\$\{var\.(\w+)\}/g, (_, k) => val('var.' + k)).replace(/\$\{count\.index\}/g, '#');
  };
  blocks.filter(b => b.type === 'resource').forEach(b => {
    if (b.labels.length !== 2) F('Error: resource needs a type and a name: resource "TYPE" "NAME" { }');
    const a = Object.fromEntries(Object.entries(attrs(b.body)).map(([k, v]) => [k, val(v)]));
    const n = a.count === undefined ? 1 : Number(a.count);
    delete a.count;
    for (let i = 0; i < n; i++) res[b.labels.join('.') + (n > 1 || /count\s*=/.test(b.body) ? `[${i}]` : '')] = a;
  });
  return res;
}
C.terraform = a => {
  if (!G.S.pkgs.includes('terraform')) F('terraform: command not found (install it: sudo apt install terraform)');
  const cmd = a[0], base = G.S.cwd;
  const all = G.S.tf = G.S.tf || {};
  const t = all[base] = all[base] || { init: false, state: {} };
  if (!['init', 'validate', 'plan', 'apply', 'destroy', 'state', 'show'].includes(cmd)) F('usage: terraform init | validate | plan | apply | destroy | state list');
  if (cmd === 'state' || cmd === 'show') return Object.keys(t.state).join('\n') || 'No resources in state.';
  const want = hcl(base);
  if (cmd === 'init') { t.init = true; return 'Initializing provider plugins...\nTerraform has been successfully initialized!'; }
  if (!t.init) F('Error: Terraform not initialized. Run: terraform init');
  if (cmd === 'validate') return 'Success! The configuration is valid.';
  const target = cmd === 'destroy' ? {} : want;
  const add = Object.keys(target).filter(k => !t.state[k]), del = Object.keys(t.state).filter(k => !target[k]);
  const chg = Object.keys(target).filter(k => t.state[k] && JSON.stringify(t.state[k]) !== JSON.stringify(target[k]));
  const plan = [...add.map(k => '  + ' + k), ...chg.map(k => '  ~ ' + k), ...del.map(k => '  - ' + k)].join('\n');
  if (!plan) return 'No changes. Your infrastructure matches the configuration.';
  const sum = `Plan: ${add.length} to add, ${chg.length} to change, ${del.length} to destroy.`;
  if (cmd === 'plan') return plan + '\n' + sum;
  if (!a.includes('-auto-approve')) return plan + '\n' + sum + `\n\nNot applied. In this simulator, confirm with: terraform ${cmd} -auto-approve`;
  t.state = JSON.parse(JSON.stringify(target));
  return plan + `\n\n${cmd === 'destroy' ? 'Destroy' : 'Apply'} complete! ${add.length} added, ${chg.length} changed, ${del.length} destroyed.`;
};
})(typeof window !== 'undefined' ? window : globalThis);
