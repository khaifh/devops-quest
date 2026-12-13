/* The story: one level per topic. Each task = [what to do, hint, check()]. */
(function (root) {
const G = root.G;
const H = '/home/newbie';
const ran = re => G.S.log.slice(G.S.mark || 0).some(l => l.ok && re.test(l.c));
const has = p => !!G.node(p);
const txt = p => G.text(p) || '';
const yml = p => { try { return G.yaml(txt(p)); } catch { return null; } };
const mine = (p, data) => G.put(p, data, 'newbie');
const repo = p => G.S.repos?.[p];
const containers = () => G.S.docker?.containers || [];
const image = n => G.S.docker?.images.some(i => i.name === n);
const dep = n => G.S.k8s?.deps.find(d => d.name === n);

G.remotes = {
  'git@github.com:byteforge/status-page.git': { 'README.md': '# Status Page\nOne repo to tell customers we are (probably) up.\n', 'index.html': '<h1>ByteForge Status: ALL GREEN</h1>\n' },
};

G.LEVELS = [
{ id: 'linux', topic: 'Linux basics', icon: '🐧', xp: 200, from: 'Emma (Your Manager)',
  subject: 'Welcome aboard! Your first day',
  body: `Hi, and welcome to ByteForge! 🎉

Your laptop access is ready. Before you touch anything important, get comfortable in the terminal.

HR dropped a note in /opt/onboarding, but IT being IT, only root can read it. You have sudo rights. Use them responsibly.

— Emma`,
  learn: [['pwd', 'where am I?'], ['ls -l', 'list files with permissions'], ['cd DIR', 'move around'], ['mkdir -p a/b', 'make directories'], ['cat FILE', 'read a file'], ['echo "hi" > f.txt', 'write into a file'], ['sudo CMD', 'run as root'], ['chmod +x f.sh', 'make a script runnable']],
  setup() {
    G.put('/opt/onboarding/secret-note.txt', 'Welcome to the team!\nThe coffee machine code is 4242.\nYour first project folder must be called: projects/phoenix\n', 'root', 0o600);
    mine(H + '/scripts/hello.sh', '#!/bin/bash\necho "Phoenix is alive"\n'); G.node(H + '/scripts').o = 'newbie';
  },
  tasks: [
    ['Read the root-only note in /opt/onboarding/secret-note.txt', 'Try cat first. When you get "Permission denied", put sudo in front.', () => ran(/^sudo (cat|less|head|tail) .*secret-note/)],
    ['Create the directory ~/projects/phoenix', 'mkdir -p makes parent folders too.', () => G.node(H + '/projects/phoenix')?.t === 'd'],
    ['Inside phoenix, create notes.txt containing the word "coffee"', 'echo "coffee code 4242" > ~/projects/phoenix/notes.txt', () => /coffee/i.test(txt(H + '/projects/phoenix/notes.txt'))],
    ['Make ~/scripts/hello.sh executable and run it', 'chmod +x ~/scripts/hello.sh, then run it by its path: ~/scripts/hello.sh', () => ran(/(^|&& )(\.\/|~\/scripts\/|\/home\/newbie\/scripts\/|scripts\/)hello\.sh/)],
  ] },

{ id: 'net', topic: 'Networking basics', icon: '🌐', xp: 220, from: 'Emma (Your Manager)',
  subject: '"The website is down!" (it is not a drill... ok, it is a drill)',
  body: `Morning!

Support says the intranet page is down. Do a quick health check:
• what is OUR server's IP?
• can we reach db.byteforge.internal?
• which ports are we listening on?

Then get nginx running so http://localhost answers.

— Emma`,
  learn: [['ip a', 'your IP addresses'], ['ping -c 3 HOST', 'is it reachable?'], ['nslookup NAME', 'DNS: name → IP'], ['ss -tulpn', 'listening ports'], ['curl URL', 'make an HTTP request'], ['sudo apt install nginx', 'install software'], ['sudo systemctl start nginx', 'start a service']],
  setup() { G.put('/var/www/html/index.html', '<h1>ByteForge Intranet</h1>\n'); },
  tasks: [
    ["Find this server's IP address", 'ip a', () => ran(/^(ip a|hostname -I|ifconfig)/)],
    ['Ping db.byteforge.internal and look up its DNS record', 'ping -c 3 db.byteforge.internal ; nslookup db.byteforge.internal', () => ran(/ping .*db\.byteforge/) && ran(/(nslookup|dig) db\.byteforge/)],
    ['Install nginx and start it', 'sudo apt install nginx && sudo systemctl start nginx', () => G.S.services.nginx],
    ['Confirm port 80 is listening and curl the page', 'ss -tulpn, then curl http://localhost', () => ran(/^(sudo )?(ss|netstat)/) && ran(/curl .*localhost(:80)?\/?($| )/)],
  ] },

{ id: 'app', topic: 'Application basics', icon: '🧩', xp: 240, from: 'James (Backend Lead)',
  subject: 'The order app keeps crashing',
  body: `Hey newbie,

Every app is just code + config + logs + a process. Ours lives in /srv/orders and it won't start properly.

Check the log, find the problem in the config, fix it (the file is root-owned), then run the start script. There is also a zombie "old-orders" process hogging the CPU. Kill it.

— James`,
  learn: [['grep ERROR app.log', 'search logs'], ['tail -n 5 FILE', 'last lines'], ['sudo nano FILE', 'edit a protected file'], ['ps aux', 'running processes'], ['sudo kill PID', 'stop a process'], ['bash start.sh', 'run a script']],
  setup() {
    G.put('/srv/orders/config.env', 'APP_NAME=orders\nPORT=abc\nDB_HOST=db.byteforge.internal\n');
    G.put('/srv/orders/app.log', 'INFO booting orders app\nINFO loading config.env\nERROR invalid PORT "abc": must be the number 3000\nINFO shutting down\n');
    G.put('/srv/orders/start.sh', 'grep PORT=3000 /srv/orders/config.env\necho "orders app started on port 3000"\n');
    if (!G.S.procs.some(p => p.pid === 666)) G.S.procs.push({ pid: 666, u: 'root', cmd: 'old-orders --spin-cpu' });
  },
  tasks: [
    ['Find the ERROR line in /srv/orders/app.log', 'grep ERROR /srv/orders/app.log', () => ran(/(grep|cat|tail|less).*app\.log/)],
    ['Fix PORT in /srv/orders/config.env', 'sudo nano /srv/orders/config.env and set PORT=3000', () => /^PORT=3000\s*$/m.test(txt('/srv/orders/config.env'))],
    ['Start the app with /srv/orders/start.sh', 'bash /srv/orders/start.sh', () => ran(/(bash|sh) .*start\.sh/)],
    ['Kill the runaway old-orders process', 'ps to find the PID, then sudo kill PID', () => !G.S.procs.some(p => p.pid === 666)],
  ] },

{ id: 'python', topic: 'Python', icon: '🐍', xp: 280, from: 'James (Backend Lead)',
  subject: 'Automate the boring stuff',
  body: `I'm tired of counting errors by hand.

Write ~/automation/check_logs.py. It should read /var/log/payments.log and print exactly how many lines contain ERROR, like this:

errors: 3

No hardcoding the number. I'll know. I always know.

— James`,
  learn: [['nano check.py', 'write code'], ['python3 check.py', 'run it'], ['open("f").read()', 'read a file'], ['for line in text.splitlines():', 'loop over lines'], ['if "ERROR" in line:', 'test a substring'], ['print(f"errors: {n}")', 'format output']],
  setup() {
    G.put('/var/log/payments.log', 'INFO ok\nERROR card declined\nINFO ok\nWARN slow\nERROR timeout\nINFO ok\nERROR db down\nINFO recovered\n');
    G.mkdirp(H + '/automation', 'newbie');
  },
  tasks: [
    ['Create ~/automation/check_logs.py that reads the log file', 'nano ~/automation/check_logs.py and use open("/var/log/payments.log").read()', () => /open\s*\(/.test(txt(H + '/automation/check_logs.py'))],
    ['Use a loop (or .count) over the content, no hardcoded answer', 'for line in text.splitlines(): if "ERROR" in line: n += 1', () => /(\bfor\b|\.count\()/.test(txt(H + '/automation/check_logs.py')) && /ERROR/.test(txt(H + '/automation/check_logs.py'))],
    ['Run it and get "errors: 3"', 'print(f"errors: {n}") then python3 ~/automation/check_logs.py', () => { const c = txt(H + '/automation/check_logs.py'); if (!ran(/python3? .*check_logs\.py/) || /errors:\s*3/.test(c)) return false; try { return G.python(c, { read: p => G.text(p) || '', write() {} }).trim() === 'errors: 3'; } catch { return false; } }],
  ] },

{ id: 'git', topic: 'Git', icon: '🌿', xp: 300, from: 'Olivia (Senior Dev)',
  subject: 'Your first commit (and first branch)',
  body: `Hi!

Nothing goes to production without Git. Please:
1. clone git@github.com:byteforge/status-page.git into your home folder
2. make a branch called feature/add-contact
3. add contact.txt, commit it
4. merge it back into main and push

Commit messages like "stuff" will be judged silently.

— Olivia`,
  learn: [['git clone URL', 'copy a repo'], ['git status', 'what changed?'], ['git checkout -b NAME', 'new branch'], ['git add FILE', 'stage'], ['git commit -m "msg"', 'save a snapshot'], ['git checkout main', 'switch branch'], ['git merge NAME', 'combine'], ['git push origin main', 'share']],
  setup() {},
  tasks: [
    ['Clone the status-page repo into your home folder', 'cd ~ && git clone git@github.com:byteforge/status-page.git', () => !!repo(H + '/status-page')],
    ['Create branch feature/add-contact', 'cd status-page && git checkout -b feature/add-contact', () => repo(H + '/status-page')?.branches['feature/add-contact'] !== undefined],
    ['Commit a new contact.txt on that branch', 'echo "ops@byteforge.io" > contact.txt; git add contact.txt; git commit -m "Add contact"', () => { const r = repo(H + '/status-page'); return !!r && 'contact.txt' in (r.commits[r.branches['feature/add-contact']]?.files || {}); }],
    ['Merge it into main and push', 'git checkout main && git merge feature/add-contact && git push origin main', () => { const r = repo(H + '/status-page'); return !!r && 'contact.txt' in (r.commits[r.pushed.main]?.files || {}); }],
  ] },

{ id: 'yaml', topic: 'YAML', icon: '📐', xp: 220, from: 'Olivia (Senior Dev)',
  subject: 'YAML: where one space ruins your afternoon',
  body: `Everything after this (Docker Compose, Kubernetes, Ansible) speaks YAML.

~/yaml-lab/team.yaml is broken. Fix it, then add a "skills" list with at least two items (include linux).

Spaces only. NEVER tabs.

— Olivia`,
  learn: [['key: value', 'space after the colon'], ['parent:\\n  child: 1', 'indent with 2 spaces'], ['- item', 'list entry'], ['yamllint FILE', 'validate']],
  setup() { mine(H + '/yaml-lab/team.yaml', 'team: platform\nmembers:\n  - name: Emma\n    role:manager\n  - name: newbie\n     role: intern\n'); G.node(H + '/yaml-lab').o = 'newbie'; },
  tasks: [
    ['Run yamllint on ~/yaml-lab/team.yaml to see the error', 'yamllint ~/yaml-lab/team.yaml', () => G.S.log.slice(G.S.mark).some(l => /yamllint .*team\.yaml/.test(l.c))],
    ['Fix the file so it is valid YAML', 'Look at "role:manager" (needs a space) and the indentation of the last line.', () => { const y = yml(H + '/yaml-lab/team.yaml'); return y?.members?.length === 2 && y.members.every(m => m.name && m.role); }],
    ['Add a top-level "skills" list containing linux', 'skills:\\n  - linux\\n  - git', () => { const s = yml(H + '/yaml-lab/team.yaml')?.skills; return Array.isArray(s) && s.length >= 2 && s.includes('linux'); }],
  ] },

{ id: 'docker', topic: 'Docker', icon: '🐳', xp: 340, from: 'Jack (DevOps Lead)',
  subject: '"It works on my machine" ends today',
  body: `Welcome to my team!

In ~/shop there is a tiny web page. Containerise it:
• write a Dockerfile (base: nginx, copy index.html to /usr/share/nginx/html/)
• build it as shop:v1
• run it detached, named shop, on port 8081
• prove it works with curl

— Jack`,
  learn: [['FROM nginx', 'base image'], ['COPY src dest', 'add your files'], ['docker build -t name:tag .', 'build'], ['docker run -d -p 8081:80 --name n img', 'run'], ['docker ps', 'running containers'], ['docker logs n', 'see output'], ['docker stop n && docker rm n', 'clean up']],
  setup() { mine(H + '/shop/index.html', '<h1>ByteForge Shop v1</h1>\n'); G.node(H + '/shop').o = 'newbie'; },
  tasks: [
    ['Write ~/shop/Dockerfile', 'FROM nginx\\nCOPY index.html /usr/share/nginx/html/index.html', () => /^\s*FROM\s+nginx/m.test(txt(H + '/shop/Dockerfile')) && /^\s*COPY\s+\S+\s+\S+/m.test(txt(H + '/shop/Dockerfile'))],
    ['Build the image shop:v1', 'cd ~/shop && docker build -t shop:v1 .', () => image('shop:v1')],
    ['Run container "shop" detached on port 8081', 'docker run -d -p 8081:80 --name shop shop:v1', () => containers().some(c => c.name === 'shop' && c.up && c.port === '8081:80' && c.image === 'shop:v1')],
    ['curl your shop', 'curl localhost:8081', () => ran(/curl .*:8081/)],
  ] },

{ id: 'svc', topic: 'Services', icon: '⚙️', xp: 300, from: 'Jack (DevOps Lead)',
  subject: 'Services that keep running',
  body: `A "service" is a program that runs in the background and waits for requests.

Our web server nginx got stopped by... someone (not naming names). Check its status, bring it back, and update the intranet page at /var/www/html/index.html so it says "Back online".

Then read its logs like a pro.

— Jack`,
  learn: [['systemctl status NAME', 'is it alive?'], ['sudo systemctl start|stop|restart NAME', 'control it'], ['journalctl -u NAME', 'its logs'], ['echo x | sudo tee FILE', 'write a root file'], ['curl localhost', 'test it']],
  setup() { if (!G.S.pkgs.includes('nginx')) G.S.pkgs.push('nginx'); G.S.services.nginx = false; G.put('/var/www/html/index.html', '<h1>Maintenance</h1>\n'); },
  tasks: [
    ['Check the status of nginx', 'systemctl status nginx', () => ran(/systemctl status nginx|service nginx status/)],
    ['Start the service', 'sudo systemctl start nginx', () => G.S.services.nginx],
    ['Make the page say "Back online" (mind the permissions)', 'echo "Back online" | sudo tee /var/www/html/index.html   (why does "sudo echo x > file" fail?)', () => /back online/i.test(txt('/var/www/html/index.html'))],
    ['Verify with curl and read the logs', 'curl localhost ; journalctl -u nginx', () => ran(/curl .*localhost/) && ran(/journalctl .*nginx/)],
  ] },

{ id: 'micro', topic: 'Microservices', icon: '🕸️', xp: 380, from: 'Jack (DevOps Lead)',
  subject: 'Break the monolith (gently)',
  body: `Instead of one giant app, we run small services that talk to each other.

In ~/microshop, write docker-compose.yml with THREE services:
• web   → image nginx, ports ["8090:80"]
• cache → image redis
• db    → image postgres

Bring it all up with one command.

— Jack`,
  learn: [['services:', 'top-level compose key'], ['  web:\\n    image: nginx', 'define a service'], ['    ports:\\n      - "8090:80"', 'publish a port'], ['docker compose up -d', 'start everything'], ['docker compose ps', 'status'], ['docker compose down', 'stop everything']],
  setup() { G.mkdirp(H + '/microshop', 'newbie'); },
  tasks: [
    ['Write ~/microshop/docker-compose.yml with web, cache and db', 'services:\\n  web:\\n    image: nginx\\n    ports:\\n      - "8090:80"\\n  cache:\\n    image: redis\\n  db:\\n    image: postgres', () => { const s = yml(H + '/microshop/docker-compose.yml')?.services; return !!(s?.web?.image && s?.cache?.image && s?.db?.image); }],
    ['Bring the whole stack up', 'cd ~/microshop && docker compose up -d', () => containers().filter(c => c.project === 'microshop' && c.up).length >= 3],
    ['Check the web service on port 8090', 'curl localhost:8090', () => ran(/curl .*:8090/)],
  ] },

{ id: 'jenkins', topic: 'Jenkins', icon: '🤵', xp: 320, from: 'Sophie (CI/CD Engineer)',
  subject: 'Meet Jenkins, our tireless butler',
  body: `Hi! I look after CI.

1. Start the jenkins service.
2. The admin password is in /var/lib/jenkins/secrets/initialAdminPassword (root only).
3. Log in:  jenkins login <password>
4. Create a job called nightly-backup that runs a shell script you write at ~/ci/backup.sh, and build it. The build must be green.

— Sophie`,
  learn: [['sudo systemctl start jenkins', 'start it'], ['jenkins login PW', 'sign in (our CLI)'], ['jenkins create-job NAME FILE', 'new job'], ['jenkins build NAME', 'run it'], ['jenkins jobs', 'list jobs']],
  setup() { G.put('/var/lib/jenkins/secrets/initialAdminPassword', 'butler-7f3a9c\n', 'root', 0o600); G.mkdirp(H + '/ci', 'newbie'); G.S.jenkins = G.S.jenkins || { logged: false, jobs: {} }; },
  tasks: [
    ['Start the Jenkins service', 'sudo systemctl start jenkins', () => G.S.services.jenkins],
    ['Fetch the admin password and log in', 'sudo cat /var/lib/jenkins/secrets/initialAdminPassword, then jenkins login THAT', () => G.S.jenkins?.logged],
    ['Write ~/ci/backup.sh and create the job nightly-backup', 'echo \'echo backing up\' > ~/ci/backup.sh ; jenkins create-job nightly-backup ~/ci/backup.sh', () => !!G.S.jenkins?.jobs['nightly-backup']],
    ['Get a green (SUCCESS) build', 'jenkins build nightly-backup', () => G.S.jenkins?.jobs['nightly-backup']?.last === 'SUCCESS'],
  ] },

{ id: 'pipe', topic: 'Pipelines', icon: '🚇', xp: 380, from: 'Sophie (CI/CD Engineer)',
  subject: 'Pipeline as code: Build → Test → Deploy',
  body: `Clicking buttons does not scale.

In ~/shop write a Jenkinsfile with three stages:
• Build:  docker build -t shop:v2 .
• Test:   grep ByteForge index.html
• Deploy: docker run -d -p 8082:80 --name shop-v2 shop:v2

Create a job shop-pipeline from it and ship it.

— Sophie`,
  learn: [['pipeline {\\n  agent any\\n  stages {\\n    stage(\'Build\') {\\n      steps {\\n        sh \'make\'\\n      }\\n    }\\n  }\\n}', 'Jenkinsfile skeleton'], ['jenkins create-job NAME Jenkinsfile', 'pipeline job']],
  setup() { if (!has(H + '/shop/index.html')) mine(H + '/shop/index.html', '<h1>ByteForge Shop v2</h1>\n'); if (!has(H + '/shop/Dockerfile')) mine(H + '/shop/Dockerfile', 'FROM nginx\nCOPY index.html /usr/share/nginx/html/index.html\n'); G.S.services.jenkins = true; G.S.jenkins = G.S.jenkins || { logged: true, jobs: {} }; },
  tasks: [
    ['Write ~/shop/Jenkinsfile with Build, Test and Deploy stages', 'Use the skeleton in the Field Guide, one stage() block per step.', () => ['Build', 'Test', 'Deploy'].every(s => new RegExp(`stage\\s*\\(\\s*['"]${s}['"]`, 'i').test(txt(H + '/shop/Jenkinsfile')))],
    ['Create the job shop-pipeline', 'cd ~/shop && jenkins create-job shop-pipeline Jenkinsfile', () => G.S.jenkins?.jobs['shop-pipeline']?.type === 'pipeline'],
    ['Run it to SUCCESS with the app deployed on port 8082', 'jenkins build shop-pipeline. If a container name is taken: docker rm -f shop-v2', () => G.S.jenkins?.jobs['shop-pipeline']?.last === 'SUCCESS' && image('shop:v2') && containers().some(c => c.name === 'shop-v2' && c.up)],
  ] },

{ id: 'k8s', topic: 'Kubernetes', icon: '☸️', xp: 450, from: 'William (Platform Architect)',
  subject: 'Black Friday is coming',
  body: `One container is cute. Black Friday needs many, self-healing.

In ~/k8s:
1. deployment.yaml → Deployment "web", 2 replicas, label app: web, image nginx. Apply it.
2. service.yaml → NodePort Service "web" selecting app: web, port 80, nodePort 30080.
3. Traffic spike! Scale to 5.
4. Delete a pod and watch what happens.

— William`,
  learn: [['apiVersion: apps/v1\\nkind: Deployment\\nmetadata:\\n  name: web\\nspec:\\n  replicas: 2\\n  selector:\\n    matchLabels:\\n      app: web\\n  template:\\n    metadata:\\n      labels:\\n        app: web\\n    spec:\\n      containers:\\n        - name: web\\n          image: nginx', 'Deployment'], ['apiVersion: v1\\nkind: Service\\nmetadata:\\n  name: web\\nspec:\\n  type: NodePort\\n  selector:\\n    app: web\\n  ports:\\n    - port: 80\\n      nodePort: 30080', 'Service'], ['kubectl apply -f FILE', 'create/update'], ['kubectl get pods', 'list'], ['kubectl scale deployment web --replicas=5', 'scale'], ['kubectl delete pod NAME', 'delete']],
  setup() { G.mkdirp(H + '/k8s', 'newbie'); G.S.k8s = G.S.k8s || { deps: [], svcs: [], dead: {} }; },
  tasks: [
    ['Apply a Deployment named web with 2 replicas', 'Copy the Deployment from the Field Guide into ~/k8s/deployment.yaml, then kubectl apply -f deployment.yaml', () => !!dep('web')],
    ['Expose it with a NodePort service on 30080 and curl it', 'kubectl apply -f service.yaml && curl localhost:30080', () => G.S.k8s?.svcs.some(s => s.nodePort === 30080) && ran(/curl .*:30080/)],
    ['Scale web to 5 replicas', 'kubectl scale deployment web --replicas=5', () => dep('web')?.replicas === 5],
    ['Delete one pod and confirm it gets replaced', 'kubectl get pods, then kubectl delete pod <name>, then get pods again', () => G.S.k8s?.dead.web && ran(/kubectl get (po|pods|all)/)],
  ] },

{ id: 'ansible', topic: 'Ansible', icon: '📜', xp: 420, from: 'William (Platform Architect)',
  subject: '2 servers today, 200 next quarter',
  body: `Never configure servers by hand twice.

In ~/ansible:
• inventory: a [web] group with web1 and web2
• check them:  ansible web -i inventory -m ping
• site.yml: install nginx and start it (needs become: true)
• run it TWICE. The second run should change nothing. That is idempotency.

— William`,
  learn: [['[web]\\nweb1\\nweb2', 'inventory file'], ['ansible web -i inventory -m ping', 'ad hoc check'], ['- name: Web servers\\n  hosts: web\\n  become: true\\n  tasks:\\n    - name: Install\\n      apt:\\n        name: nginx\\n        state: present\\n    - name: Start\\n      service:\\n        name: nginx\\n        state: started', 'playbook'], ['ansible-playbook -i inventory site.yml', 'run it']],
  setup() { G.mkdirp(H + '/ansible', 'newbie'); },
  tasks: [
    ['Install ansible', 'sudo apt install ansible', () => G.S.pkgs.includes('ansible')],
    ['Create the inventory and ping the web group', 'cd ~/ansible, write inventory, then ansible web -i inventory -m ping', () => ran(/ansible web .*-m ping/)],
    ['Run a playbook that installs and starts nginx on both', 'ansible-playbook -i inventory site.yml', () => ['web1', 'web2'].every(h => G.S.ansible?.[h]?.svcs.includes('nginx'))],
    ['Run it again and get changed=0', 'Same command again.', () => ['web1', 'web2'].every(h => G.S.ansible?.[h]?.svcs.includes('nginx')) && G.S.ansible.last === 0],
  ] },

{ id: 'tf', topic: 'Terraform', icon: '🏗️', xp: 500, from: 'William (Platform Architect)',
  subject: 'Final boss: build the cloud from code',
  body: `Last one. Pass this and the promotion is yours.

In ~/infra, write main.tf with:
• a variable "env" with default "prod"
• a resource "aws_instance" "web" with count = 2
• a resource "aws_s3_bucket" "assets"

init → plan → apply. Then, because cloud bills are real, destroy it all.

— William`,
  learn: [['variable "env" {\\n  default = "prod"\\n}', 'variable'], ['resource "aws_instance" "web" {\\n  count = 2\\n  ami = "ami-123"\\n  instance_type = "t3.micro"\\n}', 'resource'], ['resource "aws_s3_bucket" "assets" {\\n  bucket = "byteforge-${var.env}"\\n}', 'use a variable'], ['terraform init', 'set up'], ['terraform plan', 'preview'], ['terraform apply -auto-approve', 'create'], ['terraform destroy -auto-approve', 'remove']],
  setup() { G.mkdirp(H + '/infra', 'newbie'); },
  tasks: [
    ['Install terraform, write main.tf and init', 'sudo apt install terraform ; cd ~/infra ; nano main.tf ; terraform init', () => G.S.tf?.[H + '/infra']?.init && /variable\s+"env"/.test(txt(H + '/infra/main.tf'))],
    ['Preview with terraform plan', 'terraform plan', () => ran(/terraform plan/)],
    ['Apply: 2 instances and 1 bucket', 'terraform apply -auto-approve', () => { const s = Object.keys(G.S.tf?.[H + '/infra']?.state || {}); const ok = s.filter(k => k.startsWith('aws_instance.web')).length === 2 && s.includes('aws_s3_bucket.assets'); if (ok) G.S.tfBuilt = true; return ok; }],
    ['Destroy everything to stop the bill', 'terraform destroy -auto-approve', () => G.S.tfBuilt && !Object.keys(G.S.tf?.[H + '/infra']?.state || { x: 1 }).length],
  ] },
];

G.RANKS = ['Intern', 'Trainee', 'Junior Sysadmin', 'Sysadmin', 'Scripter', 'Junior DevOps', 'Config Wrangler', 'Container Captain', 'Service Keeper', 'Microservice Tamer', 'Build Butler', 'Pipeline Plumber', 'Cluster Pilot', 'Automation Wizard', 'DevOps Engineer 🏆'];

G.newGame = function () {
  G.newState();
  Object.assign(G.S, { level: 0, xp: 0, done: {}, hints: {}, badges: [], mark: 0 });
  G.LEVELS[0].setup();
  G.snapshot();
};
G.snapshot = () => { G.S.snap = null; G.S.snap = JSON.stringify(G.S); };
G.resetLevel = () => { const snap = G.S.snap; const xp = G.S.xp, badges = G.S.badges, hints = G.S.hints; G.S = JSON.parse(snap); Object.assign(G.S, { snap, xp: Math.min(xp, G.S.xp), badges, hints }); };
/* returns indexes of tasks that were just completed */
G.checkTasks = function () {
  const L = G.LEVELS[G.S.level];
  if (!L) return [];
  const newly = [];
  L.tasks.forEach((t, i) => {
    const k = L.id + i;
    if (G.S.done[k]) return;
    let ok = false;
    try { ok = !!t[2](); } catch { ok = false; }
    if (ok) { G.S.done[k] = true; newly.push(i); G.S.xp += Math.round(L.xp / L.tasks.length) - (G.S.hints[k] ? 15 : 0); }
  });
  return newly;
};
G.levelComplete = () => { const L = G.LEVELS[G.S.level]; return !!L && L.tasks.every((_, i) => G.S.done[L.id + i]); };
G.nextLevel = function () {
  G.S.level++;
  G.S.mark = G.S.log.length;
  if (G.LEVELS[G.S.level]) { G.LEVELS[G.S.level].setup(); G.snapshot(); }
};
})(typeof window !== 'undefined' ? window : globalThis);
