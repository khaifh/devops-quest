'use strict';
/* Plays the whole game headlessly: every level, every incident and every recall card. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const dir = path.join(__dirname, '..', 'app');
for (const f of ['shell', 'lang', 'tools', 'levels', 'recall', 'extras']) require(path.join(dir, f + '.js'));
const G = globalThis.G;
const H = '/home/newbie';
const w = (p, s) => G.write(p, s, false);
const deploy = 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: web\n  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n        - name: web\n          image: nginx\n';
const svc = 'apiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  type: NodePort\n  selector:\n    app: web\n  ports:\n    - port: 80\n      nodePort: 30080\n';
const sol = {
  linux: ['cat /opt/onboarding/secret-note.txt', 'sudo cat /opt/onboarding/secret-note.txt', 'mkdir -p ~/projects/phoenix', 'echo "coffee code 4242" > ~/projects/phoenix/notes.txt', 'chmod +x ~/scripts/hello.sh', '~/scripts/hello.sh'],
  net: ['ip a', 'ping -c 3 db.byteforge.internal ; nslookup db.byteforge.internal', 'sudo apt install nginx && sudo systemctl start nginx', 'ss -tulpn', 'curl http://localhost'],
  app: ['grep ERROR /srv/orders/app.log', () => { G.S.sudo = true; w('/srv/orders/config.env', 'PORT=3000\n'); G.S.sudo = false; }, 'bash /srv/orders/start.sh', 'ps aux', 'sudo kill 666'],
  python: [() => w(H + '/automation/check_logs.py', 'text = open("/var/log/payments.log").read()\nn = 0\nfor line in text.splitlines():\n    if "ERROR" in line:\n        n += 1\nprint(f"errors: {n}")\n'), 'python3 ~/automation/check_logs.py'],
  git: ['cd ~ && git clone git@github.com:byteforge/status-page.git', 'cd status-page && git checkout -b feature/add-contact', 'echo "ops@byteforge.io" > contact.txt; git add contact.txt; git commit -m "Add contact"', 'git checkout main && git merge feature/add-contact && git push origin main'],
  yaml: ['yamllint ~/yaml-lab/team.yaml', () => w(H + '/yaml-lab/team.yaml', 'team: platform\nmembers:\n  - name: Priya\n    role: manager\n  - name: newbie\n    role: intern\nskills:\n  - linux\n  - git\n')],
  docker: ['cd ~/shop', () => w('Dockerfile', 'FROM nginx\nCOPY index.html /usr/share/nginx/html/index.html\n'), 'docker build -t shop:v1 .', 'docker run -d -p 8081:80 --name shop shop:v1', 'curl localhost:8081'],
  svc: ['systemctl status nginx', 'sudo systemctl start nginx', 'echo "Back online" | sudo tee /var/www/html/index.html', 'curl localhost ; journalctl -u nginx'],
  micro: ['cd ~/microshop', () => w('docker-compose.yml', 'services:\n  web:\n    image: nginx\n    ports:\n      - "8090:80"\n  cache:\n    image: redis\n  db:\n    image: postgres\n'), 'docker compose up -d', 'curl localhost:8090'],
  jenkins: ['sudo systemctl start jenkins', 'sudo cat /var/lib/jenkins/secrets/initialAdminPassword', 'jenkins login butler-7f3a9c', "echo 'echo backing up' > ~/ci/backup.sh", 'jenkins create-job nightly-backup ~/ci/backup.sh', 'jenkins build nightly-backup'],
  pipe: ['cd ~/shop', () => w('Jenkinsfile', "pipeline {\n  agent any\n  stages {\n    stage('Build') {\n      steps {\n        sh 'docker build -t shop:v2 .'\n      }\n    }\n    stage('Test') {\n      steps { sh 'grep ByteForge index.html' }\n    }\n    stage('Deploy') {\n      steps { sh 'docker run -d -p 8082:80 --name shop-v2 shop:v2' }\n    }\n  }\n}\n"), 'jenkins create-job shop-pipeline Jenkinsfile', 'jenkins build shop-pipeline'],
  k8s: ['cd ~/k8s', () => { w('deployment.yaml', deploy); w('service.yaml', svc); }, 'kubectl apply -f deployment.yaml', 'kubectl apply -f service.yaml && curl localhost:30080', 'kubectl scale deployment web --replicas=5', () => { const out = G.run('kubectl get pods').out; G.run('kubectl delete pod ' + out.split('\n')[1].split(/\s+/)[0]); }, 'kubectl get pods'],
  ansible: ['sudo apt install ansible', 'cd ~/ansible', () => { w('inventory', '[web]\nweb1\nweb2\n'); w('site.yml', '- name: Web servers\n  hosts: web\n  become: true\n  tasks:\n    - name: Install\n      apt:\n        name: nginx\n        state: present\n    - name: Start\n      service:\n        name: nginx\n        state: started\n'); }, 'ansible web -i inventory -m ping', 'ansible-playbook -i inventory site.yml', 'ansible-playbook -i inventory site.yml'],
  tf: ['sudo apt install terraform', 'cd ~/infra', () => w('main.tf', 'variable "env" {\n  default = "prod"\n}\nresource "aws_instance" "web" {\n  count = 2\n  ami = "ami-123"\n}\nresource "aws_s3_bucket" "assets" {\n  bucket = "byteforge-${var.env}"\n}\n'), 'terraform init', 'terraform plan', 'terraform apply -auto-approve', 'terraform destroy -auto-approve'],
};

const more = {
  linux: ['cp ~/projects/phoenix/notes.txt ~/projects/phoenix/notes.bak', 'find ~ -name "*.txt"'],
  net: ['ip route', 'ping -c 2 google.com > ~/netcheck.txt'],
  app: ['grep ERROR /srv/orders/app.log > ~/errors.txt', 'grep -c INFO /srv/orders/app.log'],
  python: [() => w(H + '/automation/servers.py', 'for s in ["web1", "web2"]:\n    print(f"{s} ok")\n'), 'python3 ~/automation/servers.py', 'python3 -c "print(6*7)"'],
  git: ['echo "secrets.env" > .gitignore && git add .gitignore && git commit -m "Ignore"', 'git log --oneline'],
  yaml: [() => w(H + '/yaml-lab/server.yaml', 'name: web\nport: 8080\ntags:\n  - prod\n'), 'yamllint ~/yaml-lab/server.yaml'],
  docker: ['docker ps -a', 'docker stop shop && docker rm shop'],
  svc: ['sudo systemctl restart nginx', 'sudo systemctl enable nginx'],
  micro: ['docker compose ps', 'docker compose down'],
  jenkins: ['jenkins jobs', 'echo "echo hello" > ~/ci/hello.sh', 'jenkins create-job hello-job ~/ci/hello.sh', 'jenkins build hello-job'],
  pipe: ['curl localhost:8082', () => w('Jenkinsfile', G.text(H + '/shop/Jenkinsfile').replace('  stages {\n', "  stages {\n    stage('Notify') {\n      steps { echo 'hi' }\n    }\n")), 'docker rm -f shop-v2', 'jenkins build shop-pipeline'],
  k8s: ['kubectl set image deployment/web web=httpd', 'kubectl describe deployment web'],
  ansible: [() => { w('inventory', '[web]\nweb1\nweb2\n[db]\ndb1\n'); G.run('echo "    - name: motd" >> site.yml'); G.run('echo "      copy:" >> site.yml'); G.run('echo "        content: hi" >> site.yml'); G.run('echo "        dest: /etc/motd" >> site.yml'); }, 'ansible db -i inventory -m ping', 'ansible-playbook -i inventory site.yml'],
  tf: ['terraform validate', 'terraform state list'],
  final: ['cd ~/launch', 'git init', () => { w('index.html', '<h1>Launch</h1>\n'); w('Dockerfile', 'FROM nginx\nCOPY index.html /usr/share/nginx/html/index.html\n'); w('Jenkinsfile', "pipeline {\n agent any\n stages {\n  stage('Build') { steps { sh 'docker build -t launch:v1 .' } }\n }\n}\n"); w('d.yaml', deploy.replace(/web/g, 'launch').replace('replicas: 2', 'replicas: 3').replace('image: nginx', 'image: launch:v1')); w('s.yaml', svc.replace(/web/g, 'launch').replace('30080', '30090')); }, 'git add . && git commit -m First', 'jenkins create-job launch-pipeline Jenkinsfile', 'jenkins build launch-pipeline', 'kubectl apply -f d.yaml', 'kubectl apply -f s.yaml && curl localhost:30090'],
};
for (const k in more) sol[k] = (sol[k] || []).concat(more[k]);
const R0 = '~/incidents/';
const fix = { revert: ['cd ' + R0 + 'website', 'git log --oneline', 'git revert 9f8e7d6'], restore: ['cd ' + R0 + 'billing', 'git status', 'git restore config.env start.sh'], hotfix: ['cd ' + R0 + 'shop-api', 'git merge hotfix/checkout', 'git push origin main'], secret: ['cd ' + R0 + 'payments', 'git restore --staged secrets.env', 'echo secrets.env > .gitignore', 'git add .', 'git commit -m "v2"'], rollback: ['cd ' + R0 + 'search', 'git reset --hard 5e6f7a8'] };

test('every level can be completed, and survives save and load', () => {
  G.newGame();
  for (const L of G.LEVELS) {
    assert.deepEqual(G.checkTasks(), [], `${L.id}: tasks were complete before the player did anything`);
    for (const step of sol[L.id]) {
      if (typeof step === 'function') step(); else G.run(step);
      G.checkTasks();
    }
    const missing = L.tasks.filter((_, i) => !G.S.done[L.id + i]).map(t => t[0]);
    assert.deepEqual(missing, [], `${L.id}: unfinished tasks`);
    G.S = JSON.parse(JSON.stringify(G.S));
    G.nextLevel();
  }
});

test('every incident starts unsolved and can be fixed with Git', () => {
  for (const i of G.extras.INCIDENTS) {
    G.cmds.cd([]);
    G.extras.start(i.id);
    assert.equal(G.extras.check(), null, `${i.id}: solved before any command`);
    fix[i.id].forEach(c => G.run(c));
    assert.ok(G.extras.check(), `${i.id}: not solved`);
  }
});

test('every recall card accepts its own model answer', () => {
  G.newGame();
  G.S.level = G.LEVELS.length;
  for (const c of G.recall.cards()) {
    G.S.office = { recall: { minutes: 0, cards: {}, current: { key: c.key, shown: false } } };
    assert.ok(G.recall.check(c.answer), `${c.key}: ${c.answer}`);
  }
});

test('bad input never crashes the shell', () => {
  G.newGame();
  for (const c of ['', 'ls /root', 'echo x > /etc/hosts', 'rm -rf /', 'cat |', '>', 'echo "a', 'constructor', '__proto__', 'cat /home/__proto__', 'python3 -c "while True: pass"', 'kubectl', 'docker', 'git status']) {
    assert.doesNotMatch(G.run(c).out, /internal error/, c);
  }
});

test('mistyped commands get a suggestion', () => {
  assert.match(G.run('gti status').out, /Did you mean `git`/);
});

test('every colleague, object and secret can be reached on foot', () => {
  require(path.join(dir, 'office.js'));
  const O = G.office;
  for (const o of [...O.THINGS.filter(t => !/^(d\d|screen\d)$/.test(t.id)), ...O.NPCS]) assert.ok(O.path([3, 12], o.x, o.y, O.beside(o)), o.name || o.id);
  for (const [x, y] of [O.PONG_ME, O.PONG_RIVAL, ...O.SPOTS]) assert.ok(!O.wall(x, y) && O.path([3, 12], x, y, null, O.wall), `standing spot ${x},${y}`);
  for (const [x, y] of [...O.DUCKS, ...O.CAT_SPOTS]) assert.ok(!O.solid(x, y) && O.path([3, 12], x, y), `${x},${y}`);
});
