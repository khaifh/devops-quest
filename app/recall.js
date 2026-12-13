/* Recall challenges: commands from finished levels come back, spaced further apart each time you remember them. */
(function (root) {
const G = root.G;

/* level id -> [question, accepted pattern, model answer] */
const BANK = {
  linux: [['List ALL files here, including hidden ones, with permissions.', /^ls (-\w*(l\w*a|a\w*l)\w*|-a -l|-l -a)\b/, 'ls -la'], ['Print the folder you are in.', /^pwd$/, 'pwd'], ['Make the folders a/b/c inside /tmp in one command.', /^mkdir (-p \/tmp\/a\/b\/c|\/tmp\/a\/b\/c -p)\/?$/, 'mkdir -p /tmp/a/b/c'], ['Give the owner execute permission on ~/scripts/hello.sh.', /^chmod (\+x|u\+x|[7][0-7]{2}) \S*hello\.sh$/, 'chmod u+x ~/scripts/hello.sh']],
  net: [['Show which ports this server is listening on.', /^(sudo )?(ss|netstat)\b/, 'ss -tulpn'], ['Turn github.com into an IP address.', /^(nslookup|dig) github\.com$/, 'nslookup github.com'], ['Send exactly 2 pings to google.com.', /^ping (-c ?2 google\.com|google\.com -c ?2)$/, 'ping -c 2 google.com'], ['Show this machine\'s network interfaces and IPs.', /^(ip a(ddr)?( show)?|ifconfig)$/, 'ip a']],
  app: [['Show only the last 2 lines of /srv/orders/app.log.', /^tail (-n ?2|-2) \/srv\/orders\/app\.log$/, 'tail -n 2 /srv/orders/app.log'], ['List the running processes.', /^ps\b/, 'ps aux'], ['Find every INFO line in /srv/orders/app.log.', /^grep .*INFO.* \/srv\/orders\/app\.log$/, 'grep INFO /srv/orders/app.log']],
  python: [['Using python3 -c, print the number of items in [1,2,3].', /^python3? -c .*print\(\s*len\(/, 'python3 -c "print(len([1,2,3]))"'], ['Using python3 -c, print the word hi.', /^python3? -c .*print\(.*hi/, 'python3 -c "print(\'hi\')"']],
  git: [['See what has changed in your repository.', /^git status$/, 'git status'], ['Show the commit history, one line per commit.', /^git log .*--oneline/, 'git log --oneline'], ['Create AND switch to a branch called hotfix.', /^git (checkout -b|switch -c) hotfix$/, 'git checkout -b hotfix'], ['Stage every change.', /^git add (\.|-A)$/, 'git add .']],
  yaml: [['Validate ~/yaml-lab/team.yaml.', /^yamllint \S*team\.yaml$/, 'yamllint ~/yaml-lab/team.yaml']],
  docker: [['List ALL containers, including stopped ones.', /^docker ps (-a|--all)$/, 'docker ps -a'], ['List the images on this machine.', /^docker images$/, 'docker images'], ['Run nginx in the background, host port 8099 to container port 80.', /^docker run (?=.*-d)(?=.*-p 8099:80).* nginx(:latest)?$/, 'docker run -d -p 8099:80 nginx'], ['Build an image tagged demo:v1 from this folder.', /^docker build (-t|--tag) demo:v1 \.$/, 'docker build -t demo:v1 .']],
  svc: [['Check whether nginx is running.', /^(systemctl status nginx|service nginx status)$/, 'systemctl status nginx'], ['Restart nginx.', /^sudo (systemctl restart nginx|service nginx restart)$/, 'sudo systemctl restart nginx'], ['Show the logs of the nginx service.', /^(sudo )?journalctl .*-u ?nginx/, 'journalctl -u nginx']],
  micro: [['Start a compose stack in the background.', /^docker(-| )compose up -d$/, 'docker compose up -d'], ['Stop and remove the compose stack.', /^docker(-| )compose down$/, 'docker compose down']],
  jenkins: [['List the Jenkins jobs.', /^jenkins jobs$/, 'jenkins jobs'], ['Build the job nightly-backup.', /^jenkins build nightly-backup$/, 'jenkins build nightly-backup']],
  pipe: [['Run the shop-pipeline job.', /^jenkins build shop-pipeline$/, 'jenkins build shop-pipeline']],
  k8s: [['List the pods.', /^kubectl get (po|pod|pods)$/, 'kubectl get pods'], ['Scale the deployment web to 3 replicas.', /^kubectl scale (deployment[ /]|deploy[ /])web --replicas[= ]3$/, 'kubectl scale deployment web --replicas=3'], ['Apply the file deployment.yaml.', /^kubectl apply (-f|--filename) \S*deployment\.yaml$/, 'kubectl apply -f deployment.yaml']],
  ansible: [['Ping the web group using the file "inventory".', /^ansible web -i \S*inventory -m ping$/, 'ansible web -i inventory -m ping'], ['Run site.yml with the file "inventory".', /^ansible-playbook -i \S*inventory \S*site\.yml$/, 'ansible-playbook -i inventory site.yml']],
};
const GAP = [3, 10, 25, 60]; /* minutes of play before a card returns, by how well you know it */

const state = () => {
  const o = G.S.office = G.S.office || {};
  return o.recall = o.recall || { minutes: 0, cards: {}, current: null };
};
const cards = () => G.LEVELS.slice(0, G.S.level).flatMap(l => (BANK[l.id] || []).map((c, i) => ({ key: l.id + i, topic: l, q: c[0], re: c[1], answer: c[2] })));
const card = key => cards().find(c => c.key === key);
const entry = key => state().cards[key] || { box: 0, due: 0 };

const R = G.recall = {
  BANK, state, cards,
  /* pick the card that is most overdue; new ones first. force ignores the schedule */
  next(force) {
    const r = state();
    if (r.current && card(r.current.key)) return card(r.current.key);
    const due = cards().filter(c => force || entry(c.key).due <= r.minutes).sort((a, b) => entry(a.key).due - entry(b.key).due || entry(a.key).box - entry(b.key).box || Math.random() - .5);
    if (!due.length) return null;
    r.current = { key: due[0].key, shown: false };
    return due[0];
  },
  /* returns a result when the typed command answers the open card */
  check(line) {
    const r = state(), c = r.current && card(r.current.key);
    if (!c || !c.re.test(line.trim().replace(/\s+/g, ' '))) return null;
    const e = entry(c.key), helped = r.current.shown;
    const box = helped ? 0 : Math.min(GAP.length, e.box + 1);
    r.cards[c.key] = { box, due: r.minutes + GAP[Math.max(0, box - 1)] };
    r.current = null;
    return { card: c, xp: helped ? 0 : 20 };
  },
  reveal() { const r = state(); if (r.current) r.current.shown = true; },
  later() { const r = state(); if (r.current) { r.cards[r.current.key] = { box: entry(r.current.key).box, due: r.minutes + 2 }; r.current = null; } },
  tick(minutes) { state().minutes += minutes; },
  mastery() { return G.LEVELS.slice(0, G.S.level).filter(l => BANK[l.id]).map(l => { const list = BANK[l.id] || []; return { topic: l, pct: Math.round(list.reduce((n, _, i) => n + Math.min(3, entry(l.id + i).box), 0) / (list.length * 3 || 1) * 100) }; }); },
};
if (typeof document === 'undefined') return;

/* ---------- screen ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
let wait = 25; /* seconds of activity before the next card pops up */
R.render = function () {
  const r = state(), c = r.current && card(r.current.key);
  $('recall').hidden = !c;
  if (c) $('recall').innerHTML = `<div><b>🧠 Remember ${c.topic.icon} ${esc(c.topic.topic)}?</b> ${esc(c.q)} <span>Type it in the terminal.</span>${r.current.shown ? `<code>${esc(c.answer)}</code>` : ''}</div><div>${r.current.shown ? '' : '<button data-r="reveal">Show me (no XP)</button>'}<button data-r="later">Later</button></div>`;
  const m = R.mastery();
  $('memory').innerHTML = m.length ? `<h2>🧠 Memory</h2><p class="meta">A bar fills each time you recall a command without help. Commands you forget come back sooner.</p>${m.map(x => `<div class="mem"><span>${x.topic.icon} ${esc(x.topic.topic)}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${x.pct}%</b></div>`).join('')}<p><button class="primary" data-r="now">Quiz me now</button></p>` : '<p class="meta">Finish your first level and its commands will start coming back to test you.</p>';
};
R.typed = function (line) {
  const got = R.check(line);
  if (!got) return;
  const o = G.S.office;
  G.S.xp += got.xp; o.bonus = (o.bonus || 0) + got.xp;
  G.ui.toast(got.xp ? `🧠 Remembered! +${got.xp} XP` : '🧠 Good, you will see this one again soon.');
  wait = 90;
};
const act = e => {
  const a = e.target.dataset.r;
  if (!a) return;
  if (a === 'reveal') R.reveal();
  if (a === 'later') { R.later(); wait = 90; }
  if (a === 'now' && !R.next(true)) return;
  R.render(); G.ui.save(); $('in').focus();
};
$('recall').onclick = $('memory').onclick = act;
setInterval(() => {
  if (document.hidden || !G.ui || !$('office').hidden || !$('popup').hidden) return;
  R.tick(1 / 60);
  if (!state().current && --wait <= 0) { if (R.next()) { R.render(); G.ui.save(); } wait = 90; }
}, 1000);
})(typeof window !== 'undefined' ? window : globalThis);
