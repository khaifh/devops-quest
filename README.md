# DevOps Quest

A story game for learning DevOps from scratch. You join a fictional company as an intern, get tickets by email, solve them in a simulated Linux terminal and get promoted as you go.

![The office](docs/office.jpg)

![The desk and terminal](docs/desk.jpg)

## Play it

**https://khaifh.github.io/devops-quest/**

It runs in the browser with nothing to install. Play on a computer with a keyboard. Progress is saved in your browser.

## How to play

1. Read your manager's email. It lists the tasks for the day.
2. Open the Terminal and type the commands to complete them. `help` lists them.
3. Stuck? Open the Field guide on the desktop.
4. Finish before the workday ends (15 minutes) to stay on schedule, earn XP and move up the ranks.
5. Take a walk in the office for coffee, ping pong and other distractions.

| Control | Action |
|---|---|
| Desktop shortcuts | Open Email, Terminal, Incidents, Field guide, Archive and Memory |
| WASD or arrow keys | Walk around the office |
| E or Space | Interact with a person or object, or hide under a desk during a chase |
| Esc | Close a mini-game or popup |
| Start > ↺ Level | Restart the current level |

If you play too long, Nigel tells the boss. Get back to your desk without being seen.

## Features

- 15 levels: Linux, networking, applications, Python, Git, YAML, Docker, services, microservices, Jenkins, pipelines, Kubernetes, Ansible, Terraform and a final project
- A simulated shell with a filesystem, permissions and `sudo`, plus Git, Docker, kubectl, Jenkins, Ansible and Terraform commands
- Break-fix incidents that are solved with Git
- Spaced-repetition recall of earlier commands
- A walkable office with colleagues, mini-games and a stealth chase

## Run it locally

```sh
npm start                    # http://localhost:8080, needs Node 20+
docker compose up --build    # same site in an nginx container
```

## Test it

```sh
npm test
```

The tests play every level and incident headlessly, check every recall answer and confirm everything in the office can be reached.

## Delivery pipeline

```
push -> test -> build image -> smoke test -> deploy to GitHub Pages (main only)
```

- `.github/workflows/ci.yml`: GitHub Actions pipeline
- `Jenkinsfile`: the test, build and smoke-test stages for Jenkins (needs Node and Docker on the agent)
- `Dockerfile`: unprivileged nginx with a health check
- `k8s/`: Deployment with probes and resource limits, plus a NodePort Service

To try Kubernetes with [minikube](https://minikube.sigs.k8s.io/):

```sh
minikube image build -t devops-quest:local .
kubectl apply -f k8s/
minikube service devops-quest
```

## How it is built

Plain JavaScript and canvas with no runtime dependencies. The terminal and every DevOps tool in the game are simulations written for teaching; they do not run real commands.

| File in `app/` | What it holds |
|---|---|
| `shell.js` | filesystem, permissions, command parsing |
| `tools.js` | simulated DevOps tools |
| `lang.js` | YAML parser and a small Python interpreter |
| `levels.js`, `extras.js` | levels, incidents and checks |
| `office.js`, `ui.js`, `fun.js`, `recall.js` | the interface |

## Credits

Built with AI assistance (Claude).
