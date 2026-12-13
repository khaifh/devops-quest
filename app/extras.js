/* Extra tickets, "why it matters" notes, the final project, break-fix incidents and typo help. */
(function (root) {
const G = root.G, H = '/home/newbie';
const ran = re => G.S.log.slice(G.S.mark || 0).some(l => l.ok && re.test(l.c));
const txt = p => G.text(p) || '';
const yml = p => { try { return G.yaml(txt(p)); } catch { return null; } };
const conts = () => G.S.docker?.containers || [];
const dep = n => G.S.k8s?.deps.find(d => d.name === n);
const level = id => G.LEVELS.find(l => l.id === id);

/* two more tickets per level */
const MORE = {
  linux: [['Back up your notes: copy notes.txt to notes.bak inside phoenix', 'cp ~/projects/phoenix/notes.txt ~/projects/phoenix/notes.bak', () => G.node(H + '/projects/phoenix/notes.bak')], ['Find every .txt file under your home folder', 'find ~ -name "*.txt"', () => ran(/^find .*-name .*txt/)]],
  net: [['Find the default gateway', 'ip route', () => ran(/^ip r/)], ['Save a 2-packet ping of google.com into ~/netcheck.txt', 'ping -c 2 google.com > ~/netcheck.txt', () => /google\.com/.test(txt(H + '/netcheck.txt'))]],
  app: [['Save only the ERROR lines of the app log into ~/errors.txt', 'grep ERROR /srv/orders/app.log > ~/errors.txt', () => /ERROR/.test(txt(H + '/errors.txt')) && !/INFO/.test(txt(H + '/errors.txt'))], ['Count how many INFO lines the log has', 'grep -c INFO /srv/orders/app.log', () => ran(/^grep -c .*INFO.*app\.log/)]],
  python: [['Write ~/automation/servers.py that loops over ["web1", "web2"] and prints "web1 ok" and "web2 ok"', 'for s in ["web1", "web2"]:\\n    print(f"{s} ok")', () => { try { return ran(/python3? .*servers\.py/) && /for /.test(txt(H + '/automation/servers.py')) && /web1 ok\nweb2 ok/.test(G.python(txt(H + '/automation/servers.py'), { read: () => '', write() {} })); } catch { return false; } }], ['Use python3 -c to print 6*7', 'python3 -c "print(6*7)"', () => ran(/^python3? -c .*6 ?\* ?7/)]],
  git: [['On main, commit a .gitignore that lists secrets.env', 'echo "secrets.env" > .gitignore && git add .gitignore && git commit -m "Ignore secrets"', () => { const r = G.S.repos?.[H + '/status-page']; return /secrets\.env/.test(r?.commits[r.branches.main]?.files['.gitignore'] || ''); }], ['Review the history, one line per commit', 'git log --oneline', () => ran(/^git log .*--oneline/)]],
  yaml: [['Create ~/yaml-lab/server.yaml with name, port (a number) and a tags list', 'name: web\\nport: 8080\\ntags:\\n  - prod', () => { const y = yml(H + '/yaml-lab/server.yaml'); return !!y?.name && typeof y.port === 'number' && Array.isArray(y.tags); }], ['Validate your new file', 'yamllint ~/yaml-lab/server.yaml', () => ran(/^yamllint .*server\.yaml/)]],
  docker: [['List all containers, including stopped ones', 'docker ps -a', () => ran(/^docker ps -a/)], ['Clean up: stop and remove the shop container', 'docker stop shop && docker rm shop', () => ran(/docker (stop|rm)/) && !conts().some(c => c.name === 'shop')]],
  svc: [['Restart nginx', 'sudo systemctl restart nginx', () => ran(/^sudo systemctl restart nginx/)], ['Make nginx start on boot', 'sudo systemctl enable nginx', () => ran(/^sudo systemctl enable nginx/)]],
  micro: [['Check the status of the whole stack', 'docker compose ps', () => ran(/compose ps/)], ['Shut the stack down cleanly', 'docker compose down', () => ran(/compose down/) && !conts().some(c => c.project === 'microshop')]],
  jenkins: [['List all Jenkins jobs', 'jenkins jobs', () => ran(/^jenkins jobs/)], ['Create a job called hello-job from your own script and get it green', 'echo "echo hello" > ~/ci/hello.sh ; jenkins create-job hello-job ~/ci/hello.sh ; jenkins build hello-job', () => G.S.jenkins?.jobs['hello-job']?.last === 'SUCCESS']],
  pipe: [['Check the deployed app on port 8082', 'curl localhost:8082', () => ran(/curl .*:8082/)], ['Add a Notify stage with an echo, then build green again', 'Add stage(\'Notify\') { steps { echo \'done\' } }. First run: docker rm -f shop-v2', () => { const j = G.S.jenkins?.jobs['shop-pipeline']; return j?.last === 'SUCCESS' && j.stages?.includes('Notify'); }]],
  k8s: [['Ship a new version: change web\'s image to httpd', 'kubectl set image deployment/web web=httpd', () => dep('web')?.image === 'httpd'], ['Inspect the deployment', 'kubectl describe deployment web', () => ran(/^kubectl describe/)]],
  ansible: [['Add a [db] group with db1 to the inventory and ping it', '[db]\\ndb1   then: ansible db -i inventory -m ping', () => ran(/^ansible db .*ping/)], ['Add a copy task that puts a message in /etc/motd on the web servers', '- name: motd\\n  copy:\\n    content: hello\\n    dest: /etc/motd', () => ['web1', 'web2'].every(h => G.S.ansible?.[h]?.files['/etc/motd'])]],
  tf: [['Check the configuration is valid', 'terraform validate', () => ran(/^terraform validate/)], ['Confirm nothing is left in state', 'terraform state list', () => ran(/^terraform state list/)]],
};

/* one note per ticket, in order */
const WHY = {
  linux: ['Real servers lock sensitive files. sudo runs one command as root and leaves a trail.', 'Every deploy script builds folder trees. -p also avoids errors if they exist.', '> overwrites a file and >> appends. Config files are often written this way.', 'Scripts will not run without the execute bit, a classic CI failure.', 'Copy before you edit. It is the cheapest rollback there is.', 'find is how you locate files on a server with no file explorer.'],
  net: ['Firewalls, SSH and load balancers all need the right IP.', 'ping tests reachability and nslookup tests DNS. Check both before blaming the app.', 'A service that is installed but not started serves nobody.', 'ss shows what is listening and curl shows what answers. Together they split network from app problems.', 'The gateway is the way out of your network. A wrong one cuts off the internet.', 'Saving output gives your team evidence to attach to a ticket.'],
  app: ['Logs are the first place to look, not the last.', 'Most outages are configuration, so keep it outside the code.', 'Restart and then verify. A fix is not done until the app runs.', 'One runaway process can starve every app on the machine.', 'A filtered log is far easier to share and search.', 'Counts show whether things are getting better or worse.'],
  python: ['DevOps scripts mostly read files and APIs.', 'A script that counts for you works on 8 lines or 8 million.', 'Printing a clear result lets other tools use your script.', 'Loops turn one server task into a fleet task.', 'python3 -c is a quick calculator inside pipelines.'],
  git: ['Cloning gives you the full history, not just the files.', 'Branches keep unfinished work away from production.', 'A small commit with a clear message is easy to review and undo.', 'Merged and pushed means the team actually has your work.', '.gitignore keeps passwords out of the repository.', 'History tells you what changed just before things broke.'],
  yaml: ['A linter finds mistakes before a deploy does.', 'Indentation is structure in YAML.', 'Lists describe ports, steps and containers in every DevOps tool.', 'Numbers and strings differ. Tools care.', 'Validate in CI so broken YAML never merges.'],
  docker: ['A Dockerfile is a repeatable recipe for your environment.', 'Tags let you say exactly which version is running.', '-p connects a host port to the container port.', 'Always test what you started.', 'Stopped containers still hold names and disk.', 'Clean up, or the next deploy fails with "name already in use".'],
  svc: ['status is the first command when a site is down.', 'Services run in the background and need root to control.', 'sudo echo > file fails because your shell does the redirect. tee runs as root.', 'Verify from the user side, then read the logs.', 'Restart reloads configuration.', 'enable means it survives a reboot.'],
  micro: ['Compose describes several services in one file.', 'One command gives every developer the same stack.', 'Each service has its own port and can change on its own.', 'ps shows which piece of the system is unhealthy.', 'down removes what up created.'],
  jenkins: ['CI needs a server that is always running.', 'Never leave the initial admin password unprotected.', 'A job is a saved, repeatable task.', 'Green builds are the team signal that it is safe to continue.', 'Know what already exists before adding more.', 'Small jobs are how you learn a CI server safely.'],
  pipe: ['Pipeline as code is reviewed and versioned like any code.', 'Jenkins reads the file, so the repo defines the process.', 'A failed stage stops the deploy.', 'A smoke test confirms the release.', 'Notifications tell people without them having to look.'],
  k8s: ['You declare the state you want and Kubernetes keeps it.', 'A Service gives changing pods one stable address.', 'Scaling is a number, not new servers by hand.', 'Self-healing is the main reason teams use Kubernetes.', 'Rolling image updates ship new versions.', 'describe explains why a pod is unhappy.'],
  ansible: ['Ansible needs no agent, only access to the hosts.', 'The inventory is your list of what you manage.', 'A playbook is documentation that runs.', 'changed=0 proves it is safe to run again.', 'Groups let one playbook treat servers differently.', 'Managing files by code stops servers drifting apart.'],
  tf: ['Infrastructure as code can be reviewed before it exists.', 'plan shows the damage before you do it.', 'apply makes reality match the file.', 'Unused cloud resources cost money.', 'validate is a cheap check for CI.', 'State is Terraform\'s memory of what it built.'],
};
for (const L of G.LEVELS) { L.tasks.push(...(MORE[L.id] || [])); L.tasks.forEach((t, i) => t[3] = WHY[L.id]?.[i]); }

/* ---------- final project ---------- */
const DIR = H + '/launch';
const job = () => G.S.jenkins?.jobs['launch-pipeline'];
G.LEVELS.push({ id: 'final', topic: 'Final project', icon: '🚀', xp: 700, from: 'Emma (Your Manager)',
  subject: 'Launch day: it is all yours',
  body: `This is the real thing. Take our new app from an empty folder to Kubernetes, on your own.

In ~/launch:
• an index.html and a Dockerfile, committed to Git
• a Jenkinsfile that builds the image launch:v1, run by a job called launch-pipeline
• a Kubernetes Deployment "launch" with 3 replicas of launch:v1
• a NodePort Service on 30090

No cheat sheet hand-holding. You know all of this.

— Emma`,
  learn: [['git init && git add . && git commit -m "msg"', 'Git'], ['docker build -t launch:v1 .', 'Docker'], ['jenkins create-job launch-pipeline Jenkinsfile', 'Jenkins'], ['kubectl apply -f FILE', 'Kubernetes (see the Archive for full YAML)']],
  setup() { G.mkdirp(DIR, 'newbie'); G.S.services.jenkins = true; G.S.services.docker = true; G.S.jenkins = G.S.jenkins || { logged: true, jobs: {} }; G.S.jenkins.logged = true; G.S.k8s = G.S.k8s || { deps: [], svcs: [], dead: {} }; },
  tasks: [
    ['Commit index.html and Dockerfile in a Git repo in ~/launch', 'cd ~/launch ; git init ; write both files ; git add . ; git commit -m "First"', () => { const r = G.S.repos?.[DIR], f = r?.commits[r.branches[r.branch]]?.files; return !!(f?.Dockerfile && f['index.html']); }, 'Everything starts with version control.'],
    ['Build launch:v1 through a green launch-pipeline', 'Jenkinsfile with a stage running: docker build -t launch:v1 .', () => job()?.type === 'pipeline' && job().last === 'SUCCESS' && G.S.docker?.images.some(i => i.name === 'launch:v1'), 'Humans commit, pipelines build.'],
    ['Deploy "launch" with 3 replicas of launch:v1', 'A Deployment manifest, then kubectl apply -f', () => dep('launch')?.replicas === 3 && dep('launch').image === 'launch:v1', 'Three replicas survive one failure.'],
    ['Expose it on NodePort 30090 and curl it', 'Service with type: NodePort and nodePort: 30090', () => G.S.k8s?.svcs.some(s => s.nodePort === 30090) && ran(/curl .*:30090/), 'You shipped an app from code to users.'],
  ] });
G.RANKS.splice(G.RANKS.length - 1, 0, 'Release Captain');

/* ---------- break-fix incidents: symptoms only, and Git is the way out ---------- */
const since = re => G.S.log.slice(G.S.incident.mark).some(l => l.ok && re.test(l.c));
const ROOT = H + '/incidents';
/* build a repo with history: each step is [hash, message, files] */
function makeRepo(name, history, extra = {}) {
  const base = `${ROOT}/${name}`, parent = G.mkdirp(ROOT, 'newbie');
  delete parent.c[name];
  G.mkdirp(base + '/.git', 'newbie');
  const commits = {};
  let prev = null, files = {};
  for (const [hash, msg, changes] of history) { files = { ...files, ...changes }; commits[hash] = { files, msg, parent: prev }; prev = hash; }
  G.S.repos = G.S.repos || {};
  const r = G.S.repos[base] = { branch: 'main', branches: { main: prev }, commits, index: { ...files }, remote: 'git@github.com:byteforge/' + name + '.git', pushed: { main: prev }, ...extra };
  for (const [f, data] of Object.entries(files)) G.put(`${base}/${f}`, data, 'newbie');
  return r;
}
const repo = name => G.S.repos[`${ROOT}/${name}`];
const headFiles = (name, branch = 'main') => { const r = repo(name); return r.commits[r.branches[branch]]?.files || {}; };
const file = p => txt(`${ROOT}/${p}`);
const INCIDENTS = [
  { id: 'revert', from: 5, title: 'The website shows an error page', symptom: 'In ~/incidents/website the home page broke after the latest commit. History must stay: others have already pulled it.', hint: 'git log --oneline, then git revert the bad commit.',
    setup: () => makeRepo('website', [['1a2b3c4', 'Add home page', { 'index.html': '<h1>Welcome to ByteForge</h1>\n' }], ['9f8e7d6', 'quick change before lunch', { 'index.html': '<h1>500 ERROR lol test</h1>\n' }]]),
    check: () => since(/^git revert /) && /Welcome to ByteForge/.test(headFiles('website')['index.html']) && repo('website').commits['9f8e7d6'] },
  { id: 'restore', from: 5, title: 'The app config is scrambled', symptom: 'In ~/incidents/billing someone edited files on the server and never committed. The app worked an hour ago.', hint: 'git status and git diff, then git restore the files.',
    setup: () => { makeRepo('billing', [['2b3c4d5', 'Working config', { 'config.env': 'PORT=3000\nDB_HOST=db.byteforge.internal\n', 'start.sh': 'echo "billing up"\n' }]]); G.put(ROOT + '/billing/config.env', 'PORT=banana\nDB_HOST=\n', 'newbie'); delete G.node(ROOT + '/billing').c['start.sh']; },
    check: () => since(/^git (restore|checkout --|reset --hard)/) && /PORT=3000/.test(file('billing/config.env')) && /billing up/.test(file('billing/start.sh')) },
  { id: 'hotfix', from: 5, title: 'Checkout is still crashing', symptom: 'In ~/incidents/shop-api a colleague says they already fixed it, but production (main on origin) still has the bug.', hint: 'git branch. Merge the fix into main, then git push origin main.',
    setup: () => { const r = makeRepo('shop-api', [['3c4d5e6', 'Checkout service', { 'checkout.py': 'total = price * qty_typo\n' }]]); r.commits['7a7b7c7'] = { files: { 'checkout.py': 'total = price * qty\n' }, msg: 'Fix checkout typo', parent: '3c4d5e6' }; r.branches['hotfix/checkout'] = '7a7b7c7'; },
    check: () => since(/^git push/) && /price \* qty\n/.test(repo('shop-api').commits[repo('shop-api').pushed.main]?.files['checkout.py'] || '') },
  { id: 'secret', from: 5, title: 'A password is about to be committed', symptom: 'In ~/incidents/payments, secrets.env is staged. Commit the code change WITHOUT the password, and make sure Git ignores that file from now on.', hint: 'git restore --staged secrets.env, echo secrets.env > .gitignore, then add and commit.',
    setup: () => { const r = makeRepo('payments', [['4d5e6f7', 'Payments service', { 'app.py': 'print("v1")\n' }]]); G.put(ROOT + '/payments/app.py', 'print("v2")\n', 'newbie'); G.put(ROOT + '/payments/secrets.env', 'DB_PASSWORD=not-a-real-password\n', 'newbie'); r.index['app.py'] = 'print("v2")\n'; r.index['secrets.env'] = 'DB_PASSWORD=not-a-real-password\n'; },
    check: () => { const r = repo('payments'), f = headFiles('payments'); return /v2/.test(f['app.py']) && /secrets\.env/.test(f['.gitignore'] || '') && !Object.values(r.commits).some(c => 'secrets.env' in c.files) && !!G.node(ROOT + '/payments/secrets.env'); } },
  { id: 'rollback', from: 5, title: 'Three bad releases in a row', symptom: 'In ~/incidents/search everything after the "Stable release" commit is broken, and nobody else has pulled it. Take main straight back to stable.', hint: 'git log --oneline, then git reset --hard <hash of the stable commit>.',
    setup: () => makeRepo('search', [['5e6f7a8', 'Stable release', { 'version.txt': '1.0 stable\n' }], ['6f7a8b9', 'try new indexer', { 'version.txt': '1.1 broken\n' }], ['8a9b0c1', 'fix the fix', { 'version.txt': '1.2 more broken\n' }], ['0c1d2e3', 'why', { 'version.txt': '1.3 on fire\n' }]]),
    check: () => since(/^git reset --hard/) && repo('search').branches.main === '5e6f7a8' && /1\.0 stable/.test(file('search/version.txt')) },
];
const done = () => { const o = G.S.office = G.S.office || {}; return o.fixed = o.fixed || []; };
G.extras = {
  INCIDENTS,
  start(id) { const i = INCIDENTS.find(x => x.id === id); i.setup(); G.S.incident = { id, mark: G.S.log.length, hint: false }; },
  check() {
    const s = G.S.incident, i = s && INCIDENTS.find(x => x.id === s.id);
    if (!i) return null;
    let ok = false;
    try { ok = !!i.check(); } catch { ok = false; }
    if (!ok) return null;
    G.S.incident = null;
    const first = !done().includes(i.id), xp = first ? (s.hint ? 60 : 80) : 0;
    if (first) done().push(i.id);
    G.S.xp += xp; G.S.office.bonus = (G.S.office.bonus || 0) + xp;
    return { title: i.title, xp };
  },
};

/* ---------- typo help ---------- */
const dist = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let prev = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } } return d[b.length]; };
const swapped = (a, b) => a.length === b.length && [...a].sort().join('') === [...b].sort().join('');
const exec = G.exec;
G.exec = function (argv, stdin) {
  const n = argv[0];
  if (n === 'cd..') G.fail('cd..: command not found. Did you mean `cd ..` (with a space)?');
  if (n && !n.includes('/') && !/^\w+=/.test(n) && !Object.prototype.hasOwnProperty.call(G.cmds, n)) {
    const best = Object.keys(G.cmds).map(c => [c, swapped(n, c) ? .5 : dist(n, c)]).sort((a, b) => a[1] - b[1])[0];
    if (best[1] <= (n.length > 4 ? 2 : 1)) G.fail(`${n}: command not found. Did you mean \`${best[0]}\`?`);
  }
  return exec(argv, stdin);
};

if (typeof document === 'undefined') return;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
G.extras.render = function () {
  const el = document.getElementById('incidents'), cur = G.S.incident && INCIDENTS.find(i => i.id === G.S.incident.id);
  el.innerHTML = '<h2>🚑 Incidents</h2><p class="meta">Something is broken and Git is the way out. You get the symptom, not the steps. 80 XP each, 60 with the hint.</p>' + INCIDENTS.map(i => {
    const locked = G.S.level < i.from, active = cur === i;
    return `<div class="task ${done().includes(i.id) && !active ? 'done' : ''}"><span>${locked ? '🔒' : active ? '🔥' : done().includes(i.id) ? '✅' : '⚠️'}</span><div class="t">${locked ? `Unlocks after the Git level` : esc(i.title)}${active ? `<div class="hint">${esc(i.symptom)}${G.S.incident.hint ? '\n💡 ' + esc(i.hint) : ''}</div>` : ''}</div>${locked ? '' : active ? (G.S.incident.hint ? '' : '<button data-hinti="1">Hint</button>') : `<button data-inc="${i.id}">${done().includes(i.id) ? 'Replay' : 'Take it'}</button>`}</div>`;
  }).join('');
};
document.getElementById('incidents').onclick = e => {
  if (e.target.dataset.inc) G.extras.start(e.target.dataset.inc);
  else if (e.target.dataset.hinti) G.S.incident.hint = true;
  else return;
  G.extras.render(); G.ui.save();
};
})(typeof window !== 'undefined' ? window : globalThis);
