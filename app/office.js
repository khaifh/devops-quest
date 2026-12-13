/* The walkable office: map, colleagues, activities and mini-games. */
(function (root) {
const G = root.G;
const T = 40, W = 24, H = 15;
const MAP = [
  '########################',
  ...Array(4).fill('#......#.......#.......#'),
  '###..#####...#####...###',
  ...Array(8).fill('#......................#'),
  '########################',
];

const NPCS = [
  { id: 'emma', name: 'Emma', role: 'Manager', x: 3, y: 7, color: '#e2557b', hair: '#2b1b17', lines: ['My door is always open. I don\'t have a door.', 'Read the email twice, type once.'] },
  { id: 'james', name: 'James', role: 'Backend Lead', x: 9, y: 8, color: '#3b82f6', hair: '#111', lines: ['It is always the config. Except when it is DNS.', 'Logs first. Panic second.'] },
  { id: 'olivia', name: 'Olivia', role: 'Senior Dev', x: 15, y: 8, color: '#10b981', hair: '#3a1f0f', lines: ['Small commits, happy reviewers.', 'I have 400 unread pull requests. Send snacks.'] },
  { id: 'jack', name: 'Jack', role: 'DevOps Lead', x: 21, y: 7, color: '#f59e0b', hair: '#222', lines: ['Containers: because "works on my machine" is not a deploy strategy.', 'Want to lose at ping pong? Go find the table.'] },
  { id: 'sophie', name: 'Sophie', role: 'CI/CD Engineer', x: 9, y: 12, color: '#8b5cf6', hair: '#6b2d0f', lines: ['A red build is just a shy green build.', 'Never deploy on Friday. Unless it is funny.'] },
  { id: 'william', name: 'William', role: 'Architect', x: 20, y: 3, color: '#64748b', hair: '#ddd', lines: ['Draw it on the whiteboard first.', 'Cattle, not pets. Except the office cat.'] },
  { id: 'nigel', name: 'Nigel', role: 'Office busybody', x: 22, y: 9, color: '#84cc16', hair: '#7c2d12', glasses: true, lines: ['I am not watching you. I am observing you. Very different.', 'I log everything. Unlike your app.'] },
  { id: 'boss', name: 'Mr. Harris', role: 'The Boss', x: 22, y: 2, color: '#111827', hair: '#9ca3af', tie: true, glasses: true, lines: ['Is that ticket done?', 'I love initiative. At your desk.'] },
];
const SENDER = { Emma: 'emma', James: 'james', Olivia: 'olivia', Jack: 'jack', Sophie: 'sophie', William: 'william' };

/* [question, right answer, wrong, wrong] */
const QUIZ = {
  emma: [['Which command shows where you are?', 'pwd', 'whereami', 'cd ?'], ['What does chmod +x do?', 'Makes a file executable', 'Deletes a file', 'Encrypts a file'], ['Which port does HTTP use by default?', '80', '22', '5432']],
  james: [['Which command searches text inside files?', 'grep', 'find-text', 'ls'], ['What does DNS do?', 'Turns names into IP addresses', 'Encrypts traffic', 'Stores logs'], ['In Python, len([1, 2, 3]) is…', '3', '2', '6']],
  olivia: [['Which command stages a file?', 'git add', 'git push', 'git stage-all-now'], ['YAML indentation uses…', 'Spaces', 'Tabs', 'Semicolons'], ['What does git checkout -b x do?', 'Creates branch x and switches to it', 'Deletes branch x', 'Backs up x']],
  jack: [['A running instance of an image is a…', 'Container', 'Volume', 'Layer'], ['In -p 8081:80, which is the host port?', '8081', '80', 'Both'], ['systemctl status shows…', 'Whether a service is running', 'Disk space', 'Your IP']],
  sophie: [['A Jenkins pipeline is described in a…', 'Jenkinsfile', 'pipeline.exe', 'Dockerfile'], ['CI stands for…', 'Continuous Integration', 'Cloud Infrastructure', 'Code Inspection'], ['A failed test stage should…', 'Stop the deploy', 'Deploy anyway', 'Delete the repo']],
  william: [['The smallest thing Kubernetes runs is a…', 'Pod', 'Node', 'Cluster'], ['Running a playbook twice with no changes shows…', 'Idempotency', 'A bug', 'Latency'], ['Which comes before terraform apply?', 'terraform init', 'terraform destroy', 'terraform push']],
};

const THINGS = [
  { id: 'desk', name: 'Your desk', x: 2, y: 11, w: 2, h: 1, icon: '💻', color: '#8a5a2b' },
  { id: 'd1', x: 2, y: 8, w: 2, h: 1, icon: '🖥️', color: '#6b4a2b' },
  { id: 'd2', x: 8, y: 9, w: 2, h: 1, icon: '🖥️', color: '#6b4a2b' },
  { id: 'd3', x: 14, y: 9, w: 2, h: 1, icon: '🖥️', color: '#6b4a2b' },
  { id: 'd4', x: 20, y: 8, w: 2, h: 1, icon: '🖥️', color: '#6b4a2b' },
  { id: 'd5', x: 8, y: 11, w: 2, h: 1, icon: '🖥️', color: '#6b4a2b' },
  { id: 'servers', name: 'Server rack', x: 1, y: 1, w: 4, h: 1, icon: '🗄️', color: '#20263a' },
  { id: 'coffee', name: 'Coffee machine', x: 8, y: 1, w: 1, h: 1, icon: '☕', color: '#555' },
  { id: 'vending', name: 'Snack machine', x: 14, y: 1, w: 1, h: 1, icon: '🍫', color: '#9b2c2c' },
  { id: 'fridge', name: 'Fridge', x: 10, y: 1, w: 1, h: 1, icon: '🧊', color: '#cbd5e1' },
  { id: 'board', name: 'Whiteboard', x: 17, y: 1, w: 4, h: 1, icon: '📋', color: '#e5e7eb' },
  { id: 'table', name: '', x: 17, y: 3, w: 3, h: 1, icon: '', color: '#7c5434' },
  { id: 'pong', name: 'Ping pong table', x: 15, y: 11, w: 3, h: 2, icon: '🏓', color: '#166534' },
  { id: 'arcade', name: 'Bug Squash arcade', x: 22, y: 12, w: 1, h: 1, icon: '🕹️', color: '#5b21b6' },
  { id: 'plant', name: 'Office plant', x: 1, y: 6, w: 1, h: 1, icon: '🪴', color: '#334155' },
  { id: 'screen1', x: 6, y: 10, w: 1, h: 3, color: '#475569' },
  { id: 'screen2', x: 11, y: 7, w: 1, h: 3, color: '#475569' },
  { id: 'screen3', x: 13, y: 11, w: 1, h: 2, color: '#475569' },
  { id: 'screen4', x: 18, y: 9, w: 1, h: 3, color: '#475569' },
  { id: 'trophy', name: 'Trophy shelf', x: 1, y: 13, w: 3, h: 1, icon: '🏆', color: '#78580a' },
];
const DUCKS = [[6, 4], [8, 4], [22, 1], [12, 13], [22, 6], [5, 13]];
const CAT_SPOTS = [[5, 6], [12, 10], [19, 11], [13, 3], [4, 3], [21, 4]];

const wall = (x, y) => !MAP[y] || MAP[y][x] !== '.' || THINGS.some(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);
const solid = (x, y) => wall(x, y) || NPCS.some(n => !n.walking && n.x === x && n.y === y);
/* shortest walk to (tx,ty), or to a tile beside it when it is solid */
function path(from, tx, ty, near, blocked = solid) {
  const goal = (x, y) => near ? near(x, y) : x === tx && y === ty;
  const q = [from], prev = { [from]: null };
  while (q.length) {
    const c = q.shift(), [x, y] = c;
    if (goal(x, y)) { const out = []; for (let p = c; prev[p]; p = prev[p]) out.unshift(p); return out; }
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!(n in prev) && !blocked(...n)) { prev[n] = c; q.push(n); }
  }
  return null;
}
/* can someone at a see b? walls and tall things block the view */
const LOW = /^(desk|d\d|table|pong)$/;
const opaque = (x, y) => !MAP[y] || MAP[y][x] === '#' || THINGS.some(t => !LOW.test(t.id) && x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);
function sees(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
  for (let i = 1; i < n; i++) if (opaque(Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.y + (b.y - a.y) * i / n))) return false;
  return true;
}
const beside = t => (x, y) => { const w = t.w || 1, h = t.h || 1; return ((x >= t.x && x < t.x + w) && (y === t.y - 1 || y === t.y + h)) || ((y >= t.y && y < t.y + h) && (x === t.x - 1 || x === t.x + w)); };
/* where people stand for ping pong, and the places colleagues stroll to */
const PONG_ME = [14, 11], PONG_RIVAL = [18, 12];
const SPOTS = [[9, 2], [13, 2], [17, 2], [21, 6], [7, 6], [16, 6], [1, 10], [22, 10], [10, 13], [20, 13]];
const DAY = 900; /* real seconds in one working day */
G.office = { PONG_ME, PONG_RIVAL, SPOTS, wall, THINGS, NPCS, DUCKS, CAT_SPOTS, QUIZ, path, beside, solid, sees };
if (typeof document === 'undefined') return;

/* ---------- state ---------- */
const $ = id => document.getElementById(id);
const O = () => { /* always the same object, so writes to it are never lost */
  if (!G.S.office?.ready) G.S.office = Object.assign({ x: 3, y: 12, ducks: [], quiz: {}, bonus: 0, pets: 0, water: 0, pongWins: 0, bugBest: 0, incidents: 0, strikes: 0, escapes: 0 }, G.S.office, { ready: true });
  return G.S.office;
};
const cv = $('floor');
let c = cv.getContext('2d');
let pos = null, route = [], keys = {}, open = false, boost = 0, last = 0, cat = 0, catT = 0, alarm = null, nextAlarm = 0, after = null, game = null;
const pick = a => a[Math.random() * a.length | 0];

function reward(xp, msg) {
  if (xp) { G.S.xp += xp; O().bonus += xp; }
  G.ui.toast(msg + (xp ? ` (+${xp} XP)` : ''));
  G.ui.render(); G.ui.save();
}
/* what the team thinks of you, 0 to 100 */
const rep = () => O().rep ?? 50;
G.rep = n => { O().rep = Math.max(0, Math.min(100, rep() + n)); G.ui.save(); };
const mood = () => rep() >= 75 ? '😎 Team favourite' : rep() >= 55 ? '🙂 Liked' : rep() > 30 ? '😐 New face' : '😬 On thin ice';
let blackout = 0, pizza = 0, slice = 2;
/* six slices and a hungry team: one goes every 1.4 to 2.2 seconds, so being slow means none for you */
const SLICES = 6, slicesLeft = () => Math.ceil(pizza / slice);
function servePizza() { slice = 1.4 + Math.random() * .8; pizza = SLICES * slice; if (open) throwParty(); }
const PIZZA = { id: 'pizza', name: 'the pizza', x: 11, y: 3 };
const PIZZA_SPOTS = { james: [10, 3], olivia: [12, 3], jack: [13, 3], sophie: [9, 3] };
function throwParty() {
  for (const [id, to] of Object.entries(PIZZA_SPOTS)) send(who(id), to);
}
function endPizza() { pizza = 0; Object.keys(PIZZA_SPOTS).forEach(id => goHome(who(id))); }
function eatPizza() {
  pizza = 0; boost = 30; G.rep(3);
  reward(20, 'Pizza! You ate with the team'); badge('🍕', 'First slice');
  Object.keys(PIZZA_SPOTS).forEach(id => goHome(who(id)));
}
const otherDesk = () => THINGS.find(t => /^d\d$/.test(t.id) && beside(t)(O().x, O().y));
function hide() {
  const d = otherDesk();
  if (!d) return G.ui.toast('Get next to a colleague\'s desk to hide under it.');
  if (pos.hidden) { pos.hidden = null; return; }
  pos.hidden = { desk: d, left: 8 }; route = []; after = null; G.sfx('use');
}
function badge(icon, msg) {
  if (G.S.badges.includes(icon)) return;
  G.S.badges.push(icon); G.ui.confetti(); reward(50, `Badge ${icon}: ${msg}`);
}
const say = (title, text, buttons = [['OK']]) => {
  keys = {}; route = []; after = null;
  G.ui.popup(`<h2>${title}</h2><p>${text}</p>`, buttons);
  document.activeElement?.blur(); /* so a held Space or Enter cannot press a button by accident */
};

/* ---------- activities ---------- */
function quiz(n) {
  if (!QUIZ[n.id]) return say(n.name, pick(n.lines));
  const todo = QUIZ[n.id].map((q, i) => [q, i]).filter(([, i]) => !O().quiz[n.id + i]);
  if (!todo.length) return say(n.name, 'You have answered everything I\'ve got. Annoying. Well done.');
  const [[q, ...answers], i] = pick(todo);
  const shuffled = [...answers].sort(() => Math.random() - .5);
  say(`${n.name} asks`, q, shuffled.map(a => [a, () => {
    if (a !== answers[0]) return say('Not quite', 'Think about it and ask me again.');
    O().quiz[n.id + i] = true;
    G.rep(2);
    reward(20, `${n.name}: "Correct!"`);
    if (Object.keys(O().quiz).length === 18) badge('🧠', 'Know-it-all');
  }]));
}
const PARTNERS = ['Jack', 'William', 'James', 'Olivia', 'Sophie', 'Emma'];
const pickRival = () => say('🏓 Who do you want to ask?', 'They will walk over to the table.', [...PARTNERS.map(name => [name, () => playPong(name)]), ['Cancel']]);
function talk(n) {
  const L = G.LEVELS[G.S.level], mine = L && SENDER[L.from.split(' ')[0]] === n.id;
  const left = mine ? L.tasks.filter((_, i) => !G.S.done[L.id + i]) : [];
  const text = mine ? (left.length ? `About "${L.subject}": next up, <b>${left[0][0].replace(/</g, '&lt;')}</b>. Your desk is waiting.` : 'All done! Go back to your desk and open the next email.') : pick(n.lines);
  say(`${n.name} · ${n.role}`, text, [['Bye'], ...(PARTNERS.includes(n.name) ? [['🏓 Ping pong?', () => playPong(n.name)]] : []), ...(n.id === 'james' ? [['⌨️ Typing race', () => G.race(n.name)]] : []), ...(QUIZ[n.id] ? [['Quiz me (+20 XP)', () => quiz(n)]] : []), ...(mine && !hunt ? [['Go to my desk', show.bind(null, false), true]] : [])]);
}
function incident() {
  const list = Object.values(QUIZ).flat(), [q, ...a] = pick(list);
  say('🔥 Production incident!', q, [...a].sort(() => Math.random() - .5).map(x => [x, () => {
    const ok = x === a[0];
    alarm = null;
    if (ok) { O().incidents++; reward(40, 'Incident resolved. You are a hero.'); if (O().incidents >= 3) badge('🚒', 'Firefighter'); }
    else say('Oh no', `The right answer was <b>${a[0]}</b>. William quietly fixes it. There will be a meeting.`);
  }]));
}
const ACT = {
  desk: () => sit(),
  pizza: () => eatPizza(),
  servers: () => blackout > 0 ? (blackout = 0, G.rep(3), reward(30, 'You flipped the breaker. Lights are back!'), badge('🔦', 'Night shift')) : alarm ? incident() : say('Server room', 'Fans hum. Blinking lights. A sticky note says "DO NOT UNPLUG (seriously, James)".'),
  coffee: () => say('☕ Coffee machine', 'The keypad asks for a 4-digit code. Where did you see one?', ['1234', '4242', '8080', '0000'].map(code => [code, () => {
    if (code !== '4242') return say('Beep', 'Wrong code. HR\'s welcome note might help (it needs sudo).');
    boost = 30; reward(0, 'Caffeinated! You walk faster for 30 seconds.'); badge('☕', 'Barista');
  }])),
  vending: () => say('Snack machine', pick(['You get a chocolate bar. It drops halfway and gets stuck. Classic.', 'Out of stock. Someone scaled the snacks to 0 replicas.', 'You get crisps. Olivia appears instantly.'])),
  fridge: () => say('Fridge', 'A labelled lunch: "WILLIAM. THIS CONTAINER IS NOT STATELESS. DO NOT TOUCH."'),
  board: () => { const L = G.LEVELS[G.S.level]; say('📋 Whiteboard', `Sprint ${G.S.level + 1}: <b>${L ? L.topic : 'Celebrate'}</b><br>Tickets closed: ${Object.keys(G.S.done).length}<br>Someone drew a very smug whale.`); },
  table: () => say('Meeting table', 'This could have been an email.'),
  pong: () => say('🏓 Ping pong', 'First to 3 points. Move with the mouse, finger or ↑ ↓.', [['Not now'], ['Leaderboard', standings], ['Ask someone', pickRival, true]]),
  arcade: () => say('🕹️ Bug Squash', `Squash as many bugs as you can in 20 seconds. Best: ${O().bugBest}`, [['Not now'], ['Play', bugs, true]]),
  plant: () => { O().water++; if (O().water >= 5) badge('🌱', 'Green thumb'); say('Office plant', O().water >= 5 ? 'It looks genuinely happy.' : 'You water the plant. It was getting dry.'); G.ui.save(); },
  trophy: () => say('🏆 Trophy shelf', `Badges: ${G.S.badges.join(' ') || 'none yet'}<br>🦆 Ducks found: ${O().ducks.length}/${DUCKS.length}<br>Quiz answers: ${Object.keys(O().quiz).length}/18<br>Ping pong wins: ${O().pongWins}<br>Incidents fixed: ${O().incidents}<br>Cat pets: ${O().pets}<br>Reputation: ${rep()}/100 ${mood()}`),
};
const catThing = () => ({ id: 'cat', name: 'Segfault the cat', x: CAT_SPOTS[cat][0], y: CAT_SPOTS[cat][1] });
const duckThings = () => DUCKS.map(([x, y], i) => ({ id: 'duck', i, name: 'Rubber duck', x, y })).filter(d => !O().ducks.includes(d.i));
function use(o) {
  G.sfx('use');
  if (o.role) return talk(o);
  if (o.id === 'duck') { O().ducks.push(o.i); reward(25, `Rubber duck found ${O().ducks.length}/${DUCKS.length} 🦆`); if (O().ducks.length === DUCKS.length) badge('🦆', 'Duck whisperer'); return; }
  if (o.id === 'cat') { O().pets++; if (O().pets >= 5) badge('🐈', 'Cat person'); G.ui.toast(pick(['Purrrr.', 'Segfault bites you gently. Core dumped.', 'Segfault sits on your keyboard in spirit.'])); G.ui.save(); catT = 1; return; }
  ACT[o.id]?.();
}
function nearby() {
  const list = [...(pizza > 0 ? [PIZZA] : []), ...duckThings(), catThing(), ...NPCS, ...THINGS.filter(t => ACT[t.id])];
  const { x, y } = O();
  const gap = o => Math.hypot(Math.max(o.x - x, 0, x - (o.x + (o.w || 1) - 1)), Math.max(o.y - y, 0, y - (o.y + (o.h || 1) - 1)));
  return list.filter(o => gap(o) < 1.5).sort((a, b) => gap(a) - gap(b))[0];
}

/* ---------- mini-games ---------- */
function stage(html) { keys = {}; $('game-body').innerHTML = html; $('game').hidden = false; }
function endGame() {
  if (game) clearInterval(game);
  game = null; $('game').hidden = true;
  if (opponent) { const n = opponent; opponent = null; goHome(n); }
}
$('game-quit').onclick = endGame;
function bugs() {
  stage('<h2>🕹️ Bug Squash</h2><p id="bug-info"></p><div id="bug-grid"></div>');
  const cells = Array.from({ length: 9 }, () => { const b = document.createElement('button'); $('bug-grid').appendChild(b); return b; });
  let score = 0, ticks = 0, at = -1, icon = '';
  const spawn = () => { if (at >= 0) cells[at].textContent = ''; at = (at + 1 + (Math.random() * 8 | 0)) % 9; icon = Math.random() < .2 ? '✨' : '🐛'; cells[at].textContent = icon; };
  cells.forEach((b, i) => b.onpointerdown = () => { if (i !== at || !b.textContent) return; score += icon === '🐛' ? 1 : -2; b.textContent = '💥'; });
  const tick = () => {
    if (++ticks > 25) {
      endGame();
      O().bugBest = Math.max(O().bugBest, score);
      say('Time!', `You squashed <b>${score}</b> bugs. ${score >= 10 ? 'QA is impressed.' : 'Get 10 to earn a badge.'}`);
      if (score >= 10) badge('🐛', 'Exterminator');
      G.ui.save(); return;
    }
    spawn();
    $('bug-info').textContent = `Squash 🐛, don't squash ✨ features. Score: ${score} · ${Math.ceil((25 - ticks) * .8)}s`;
  };
  tick(); game = setInterval(tick, 800);
}
/* office ping pong league: colleagues have a record already, yours starts empty */
const league = () => O().league = O().league || { Jack: { w: 9, l: 2 }, William: { w: 7, l: 3 }, James: { w: 5, l: 5 }, Olivia: { w: 4, l: 4 }, Sophie: { w: 3, l: 6 }, Emma: { w: 2, l: 5 }, You: { w: 0, l: 0 } };
function record(rival, won) {
  const t = league(), them = t[rival] = t[rival] || { w: 0, l: 0 };
  t.You[won ? 'w' : 'l']++; them[won ? 'l' : 'w']++;
}
function standings() {
  const rows = Object.entries(league()).sort(([, a], [, b]) => (b.w * 3 - b.l) - (a.w * 3 - a.l));
  say('🏆 Ping pong leaderboard', `<table class="league"><tr><th>#</th><th>Player</th><th>Won</th><th>Lost</th><th>Points</th></tr>${rows.map(([n, r], i) => `<tr class="${n === 'You' ? 'me' : ''}"><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${n}</td><td>${r.w}</td><td>${r.l}</td><td>${r.w * 3 - r.l}</td></tr>`).join('')}</table><small>A win is 3 points, a loss takes 1.</small>`, [['Close'], ['Ask someone', pickRival, true]]);
  if (rows[0][0] === 'You') badge('👑', 'Top of the league');
}
let opponent = null;
function playPong(rival = 'Jack') {
  const n = who(rival.toLowerCase());
  opponent = n; after = null;
  route = path([O().x, O().y], ...PONG_ME) || [];
  G.ui.toast(`🏓 ${n.name} is walking to the table…`);
  send(n, PONG_RIVAL, () => {
    n.face = -1;
    if (open && !hunt && Math.abs(O().x - PONG_ME[0]) + Math.abs(O().y - PONG_ME[1]) < 6) pong(rival);
    else { opponent = null; goHome(n); }
  });
}
function pong(rival = 'Jack') {
  stage(`<h2>🏓 You vs ${rival}</h2><p id="pong-info">First to 3</p><canvas id="pong" width="480" height="300"></canvas>`);
  const p = $('pong'), x = p.getContext('2d');
  let me = 150, him = 150, b, mine = 0, his = 0;
  const serve = dir => b = { x: 240, y: 150, vx: 5 * dir, vy: Math.random() * 6 - 3 };
  serve(1);
  p.onpointermove = p.onpointerdown = e => { const r = p.getBoundingClientRect(); me = (e.clientY - r.top) * 300 / r.height; };
  game = setInterval(() => {
    if (keys.ArrowUp || keys.w) me -= 8;
    if (keys.ArrowDown || keys.s) me += 8;
    me = Math.max(30, Math.min(270, me));
    him += Math.max(-3.6, Math.min(3.6, b.y - him));
    b.x += b.vx; b.y += b.vy;
    if (b.y < 6 || b.y > 294) b.vy = -b.vy;
    const hit = (py, side) => { if (Math.abs(b.y - py) < 36) { b.vx = side * Math.min(11, Math.abs(b.vx) * 1.08); b.vy = (b.y - py) / 6; } };
    if (b.vx < 0 && b.x <= 22 && b.x > 8) hit(me, 1);
    if (b.vx > 0 && b.x >= 458 && b.x < 472) hit(him, -1);
    if (b.x < 0) { his++; serve(1); }
    if (b.x > 480) { mine++; serve(-1); }
    x.fillStyle = '#14532d'; x.fillRect(0, 0, 480, 300);
    x.fillStyle = '#fff8'; x.fillRect(239, 0, 2, 300);
    x.fillStyle = '#fff'; x.fillRect(10, me - 30, 8, 60); x.fillRect(462, him - 30, 8, 60);
    x.beginPath(); x.arc(b.x, b.y, 6, 0, 7); x.fill();
    $('pong-info').textContent = `You ${mine} : ${his} ${rival}`;
    if (mine === 3 || his === 3) {
      endGame();
      record(rival, mine === 3);
      if (mine === 3) { O().pongWins++; say('You win!', `${rival}: "I let you win. Obviously."`); badge('🏓', 'Office champion'); }
      else say(`${rival} wins`, `${rival}: "Have you tried scaling your reflexes?"`);
      G.ui.save();
    }
  }, 16);
}

/* ---------- drawing ---------- */
const S2 = 2; /* draw at twice the size so it stays sharp */
cv.width = W * T * S2; cv.height = H * T * S2;
const R = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const E = (g, x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
function text(s, x, y, size = 24, color = '#fff', g = c) { g.fillStyle = color; g.font = `${size}px system-ui,Segoe UI Emoji,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function pill(s, x, y, color = '#fff') { c.font = '600 10px system-ui'; const w = c.measureText(s).width + 10; R(c, x - w / 2, y - 7, w, 14, 7, '#0b0d18cc'); text(s, x, y + .5, 10, color); }

/* floors and walls never change, so paint them once */
const bg = document.createElement('canvas');
bg.width = cv.width; bg.height = cv.height;
(function paint() {
  const g = bg.getContext('2d');
  g.scale(S2, S2);
  MAP.forEach((row, y) => [...row].forEach((ch, x) => {
    const px = x * T, py = y * T;
    if (ch === '#') return;
    if (y >= 5) { /* warm wooden planks */
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#b9854f', '#c08d57', '#b3804b', '#bb8852'][(x * 3 + y * 5 + i + (x >> 1)) % 4]; g.fillRect(px, py + i * 10, T, 10); g.fillStyle = '#0002'; g.fillRect(px, py + i * 10 + 9, T, 1); if ((x + i * 2 + y) % 3 === 0) g.fillRect(px, py + i * 10, 1, 10); }
    } else if (x < 7) { g.fillStyle = '#1b2236'; g.fillRect(px, py, T, T); g.strokeStyle = '#2f3b5e'; g.strokeRect(px + 3, py + 3, T - 6, T - 6); }
    else if (x < 15) { g.fillStyle = (x + y) % 2 ? '#eee6d5' : '#d9cdb4'; g.fillRect(px, py, T, T); g.fillStyle = '#fff5'; g.fillRect(px + 2, py + 2, T - 4, 2); }
    else { g.fillStyle = '#465478'; g.fillRect(px, py, T, T); g.fillStyle = '#ffffff0d'; for (let i = 0; i < 12; i++) g.fillRect(px + (i * 17 + x * 7) % T, py + (i * 11 + y * 13) % T, 2, 2); }
  }));
  for (const x of [120, 420, 660]) { g.fillStyle = 'rgba(255,240,200,.09)'; g.beginPath(); g.moveTo(x, 240); g.lineTo(x + 60, 240); g.lineTo(x + 170, 560); g.lineTo(x + 70, 560); g.fill(); } /* sunlight */
  R(g, 272, 46, 126, 16, 3, '#8b5a2b'); R(g, 272, 44, 126, 8, 3, '#d9b38c'); /* kitchen counter */
  for (const x of [700, 740, 780]) { R(g, x - 10, 96, 22, 16, 6, '#1e293b'); R(g, x - 10, 168, 22, 16, 6, '#1e293b'); }
  R(g, 112, 224, 60, 30, 5, '#7f5539'); R(g, 508, 224, 34, 26, 8, '#0ea5e9'); R(g, 512, 250, 26, 14, 3, '#e2e8f0');
  R(g, 260, 280, 440, 150, 14, '#6d4c9e55'); R(g, 270, 290, 420, 130, 10, '#8b6fc033'); /* rug */
  MAP.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    const px = x * T, py = y * T, face = MAP[y + 1]?.[x] === '.';
    g.fillStyle = '#232a47'; g.fillRect(px, py, T, T);
    g.fillStyle = '#39436b'; g.fillRect(px, py, T, face ? 14 : T);
    if (face) { g.fillStyle = '#d7d9e8'; g.fillRect(px, py + 14, T, 22); g.fillStyle = '#7c6cff'; g.fillRect(px, py + 33, T, 3); g.fillStyle = '#0004'; g.fillRect(px, py + T, T, 6); }
  }));
  for (const x of [280, 500, 690, 800]) { /* windows along the top wall */
    R(g, x, 12, 60, 24, 3, '#475569'); const sky = g.createLinearGradient(0, 14, 0, 34); sky.addColorStop(0, '#60a5fa'); sky.addColorStop(1, '#bae6fd');
    R(g, x + 3, 15, 54, 18, 2, sky); g.fillStyle = '#475569'; g.fillRect(x + 29, 15, 2, 18); E(g, x + 16, 24, 9, 4, '#fff9');
  }
  text('SERVER ROOM', 160, 186, 11, '#8c93b5', g); text('KITCHEN', 460, 186, 11, '#8a7650', g); text('MEETING ROOM', 780, 186, 11, '#c3cbea', g);
})();

function furniture(o, t) {
  const x = o.x * T, y = o.y * T, w = o.w * T, h = o.h * T, id = o.id;
  R(c, x + 4, y + 8, w - 2, h - 2, 8, '#0004'); /* shadow */
  if (id === 'desk' || /^d\d$/.test(id)) {
    R(c, x + 1, y + 6, w - 2, h - 8, 6, '#8b5a2b'); R(c, x + 1, y + 4, w - 2, h - 14, 6, '#b97a43');
    R(c, x + 22, y - 14, 36, 25, 4, '#111827'); R(c, x + 25, y - 11, 30, 19, 2, id === 'desk' ? '#312e81' : '#0f766e');
    c.fillStyle = id === 'desk' ? '#a5b4fc' : '#99f6e4'; for (let i = 0; i < 4; i++) c.fillRect(x + 28, y - 8 + i * 4, 8 + ((i * 7 + o.x + (t / 700 | 0)) % 16), 2);
    R(c, x + 36, y + 11, 8, 6, 1, '#374151'); R(c, x + 24, y + 18, 32, 8, 2, '#e5e7eb'); E(c, x + 66, y + 18, 6, 6, '#fff'); E(c, x + 66, y + 18, 3.5, 3.5, '#7c4a21');
    if (id === 'desk') {
      text('⭐', x + 10, y - 4, 14);
      const has = k => G.S.office?.items?.includes(k);
      if (has('neon')) R(c, x + 4, y + h - 6, w - 8, 3, 2, `hsl(${t / 15 % 360} 90% 60%)`);
      if (has('screen')) { R(c, x - 2, y - 10, 24, 20, 3, '#111827'); R(c, x, y - 8, 20, 15, 2, '#0e7490'); }
      if (has('plant')) text('🪴', x + 72, y - 2, 18);
      if (has('lamp')) { text('💡', x + 6, y + 14, 15); glow(x + 8, y + 14, 34, 'rgba(255,220,120,.3)'); }
      if (has('mug')) text('🏅', x + 66, y + 18, 13);
      if (has('duck')) text('🦆', x + 14, y + 26, 13);
      if (has('cat')) text('🐈', x + 62, y + 28, 17);
    }
  } else if (id.startsWith('screen')) {
    R(c, x + 12, y - 8, 16, h + 6, 5, '#64748b'); R(c, x + 12, y - 8, 16, 9, 4, '#a5b4cf'); c.fillStyle = '#0003'; for (let i = 18; i < h - 4; i += 18) c.fillRect(x + 14, y + i, 12, 2);
  } else if (id === 'servers') {
    for (let r = 0; r < 4; r++) {
      R(c, x + r * 40 + 3, y - 14, 34, 52, 4, '#0f172a'); R(c, x + r * 40 + 6, y - 11, 28, 46, 2, '#1e293b');
      for (let i = 0; i < 6; i++) { const on = Math.sin(t / (alarm ? 90 : 300) + i * 7 + r * 3) > 0; c.fillStyle = '#334155'; c.fillRect(x + r * 40 + 9, y - 7 + i * 7, 22, 4); c.fillStyle = alarm ? (on ? '#ff4d4d' : '#611') : on ? '#3ddc97' : '#245'; c.fillRect(x + r * 40 + 25, y - 6 + i * 7, 4, 2); }
    }
  } else if (id === 'coffee') {
    R(c, x + 4, y + 20, 32, 18, 3, '#8b5a2b'); R(c, x + 8, y - 8, 24, 30, 5, '#374151'); R(c, x + 12, y - 4, 16, 7, 2, '#22d3ee'); R(c, x + 16, y + 11, 8, 9, 2, '#fff');
    for (let i = 0; i < 3; i++) E(c, x + 20 + Math.sin(t / 300 + i * 2) * 3, y - 12 - ((t / 60 + i * 9) % 26), 3, 3, '#ffffff55');
  } else if (id === 'vending') {
    R(c, x + 4, y - 14, 32, 52, 5, '#b91c1c'); R(c, x + 8, y - 9, 18, 34, 2, '#0f172a');
    for (let i = 0; i < 12; i++) E(c, x + 11 + (i % 3) * 6, y - 4 + (i / 3 | 0) * 8, 2.3, 2.8, ['#fbbf24', '#34d399', '#60a5fa', '#f472b6'][i % 4]);
    R(c, x + 28, y - 5, 5, 12, 1, '#fde68a'); R(c, x + 8, y + 28, 24, 6, 2, '#111');
  } else if (id === 'fridge') { R(c, x + 5, y - 14, 30, 52, 6, '#e2e8f0'); c.fillStyle = '#94a3b8'; c.fillRect(x + 5, y + 4, 30, 2); c.fillRect(x + 29, y - 8, 3, 9); c.fillRect(x + 29, y + 10, 3, 14); R(c, x + 11, y - 7, 9, 9, 1, '#fde047'); }
  else if (id === 'board') {
    R(c, x + 4, y - 16, w - 8, 44, 4, '#94a3b8'); R(c, x + 8, y - 12, w - 16, 36, 2, '#f8fafc');
    c.lineWidth = 2; c.strokeStyle = '#3b82f6'; [0, 1, 2].forEach(i => { c.strokeRect(x + 18 + i * 44, y - 4, 26, 16); if (i < 2) { c.beginPath(); c.moveTo(x + 44 + i * 44, y + 4); c.lineTo(x + 62 + i * 44, y + 4); c.stroke(); } }); c.lineWidth = 1;
  } else if (id === 'table') { R(c, x + 2, y + 2, w - 4, h - 8, 16, '#6b4226'); R(c, x + 2, y - 2, w - 4, h - 10, 16, '#8b5a36'); [22, 60, 98].forEach(dx => R(c, x + dx - 9, y + 6, 18, 12, 2, '#cbd5e1')); }
  else if (id === 'pong') {
    R(c, x + 2, y + 2, w - 4, h - 8, 4, '#15803d'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x + 6, y + 6, w - 12, h - 16); c.beginPath(); c.moveTo(x + 6, y + h / 2 - 2); c.lineTo(x + w - 6, y + h / 2 - 2); c.stroke(); c.lineWidth = 1;
    R(c, x + w / 2 - 2, y - 3, 4, h - 2, 1, '#e5e7eb'); E(c, x + w / 2 + Math.sin(t / 250) * 42, y + h / 2 - Math.abs(Math.cos(t / 250)) * 16, 3, 3, '#fff'); E(c, x + 14, y + 20, 7, 7, '#dc2626'); E(c, x + w - 14, y + h - 24, 7, 7, '#111827');
  } else if (id === 'arcade') {
    R(c, x + 5, y - 16, 30, 54, 6, '#6d28d9'); R(c, x + 9, y - 10, 22, 18, 2, '#020617'); text('🐛', x + 20 + Math.sin(t / 400) * 5, y - 1, 11); R(c, x + 8, y + 12, 24, 9, 2, '#312e81'); E(c, x + 15, y + 16, 3, 3, '#ef4444'); E(c, x + 26, y + 16, 3, 3, '#fde047');
  } else if (id === 'plant') {
    R(c, x + 11, y + 20, 18, 17, 4, '#c2410c'); [[20, 6, 11], [11, 13, 8], [29, 13, 8], [15, 0, 7], [26, 1, 7]].forEach(([dx, dy, r], i) => E(c, x + dx + Math.sin(t / 900 + i) * 1.2, y + dy, r, r, i % 2 ? '#16a34a' : '#22c55e'));
  } else if (id === 'trophy') { R(c, x + 2, y + 8, w - 4, h - 12, 4, '#78350f'); [22, 60, 98].forEach((dx, i) => text(['🏆', '🥈', '🎖️'][i], x + dx, y + 8, 20)); }
}

/* an office chair, wider than the person so it shows around them */
function chair(x, y, col) {
  E(c, x, y + 21, 18, 6, '#0005');
  c.strokeStyle = '#111827'; c.lineWidth = 3;
  for (const [dx, dy] of [[-15, 22], [15, 22], [0, 24]]) { c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x + dx, y + dy); c.stroke(); E(c, x + dx, y + dy, 3, 3, '#111827'); }
  R(c, x - 19, y - 27, 38, 36, 11, '#111827'); R(c, x - 17, y - 25, 34, 32, 10, col); R(c, x - 12, y - 22, 24, 6, 3, '#ffffff30');
  R(c, x - 20, y + 7, 40, 9, 4, col); R(c, x - 23, y - 2, 7, 13, 3, '#111827'); R(c, x + 16, y - 2, 7, 13, 3, '#111827');
  c.lineWidth = 1;
}
function person(px, py, n, { moving, t = 0, face = 1 } = {}) {
  const bob = moving ? Math.abs(Math.sin(t / 90)) * 2.5 : Math.sin(t / 600 + px) * .8, step = moving ? Math.sin(t / 90) * 4 : 0;
  const skin = n.skin || '#eab58c', y = py - bob;
  const part = (x, yy, w, h, r, fill) => { R(c, x - 1.3, yy - 1.3, w + 2.6, h + 2.6, r + 1, '#1a1426'); R(c, x, yy, w, h, r, fill); };
  E(c, px, py + 18, 15, 5.5, '#0006');
  part(px - 8, py + 8 + Math.min(0, step), 7, 11, 3, '#2b3550'); part(px + 1, py + 8 + Math.min(0, -step), 7, 11, 3, '#2b3550');
  R(c, px - 9, py + 16 + Math.min(0, step), 9, 4, 2, '#111'); R(c, px, py + 16 + Math.min(0, -step), 9, 4, 2, '#111');
  part(px - 15, y - 3 + step / 2, 7, 13, 3.5, n.color); part(px + 8, y - 3 - step / 2, 7, 13, 3.5, n.color);
  E(c, px - 11.5, y + 11 + step / 2, 3.2, 3.2, skin); E(c, px + 11.5, y + 11 - step / 2, 3.2, 3.2, skin);
  part(px - 11, y - 6, 22, 19, 8, n.color); R(c, px - 9, y - 4, 7, 14, 4, '#ffffff26'); R(c, px - 11, y + 7, 22, 6, 3, '#0003');
  if (n.tie) { R(c, px - 4, y - 5, 8, 5, 1, '#fff'); R(c, px - 2, y - 2, 4, 11, 1, '#dc2626'); }
  if (n.style === 'long') part(px - 13, y - 20, 26, 24, 9, n.hair);
  E(c, px, y - 15, 13.3, 12.8, '#1a1426'); E(c, px, y - 15, 12, 11.5, skin); E(c, px - 4, y - 18, 5, 4, '#ffffff22');
  c.fillStyle = n.style === 'cap' ? n.color : n.hair;
  c.beginPath(); c.ellipse(px, y - 18, 12.8, 10, 0, Math.PI, 0); c.fill();
  if (n.style === 'spiky') { c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(px - 12 + i * 5, y - 22); c.lineTo(px - 9 + i * 5, y - 34); c.lineTo(px - 5 + i * 5, y - 23); } c.fill(); }
  else if (n.style === 'cap') R(c, px - 2 + face * 4 - (face < 0 ? 8 : 0), y - 21, 12, 4, 2, n.color);
  else R(c, px - 12.5 + (face < 0 ? 15 : 0), y - 20, 10, 9, 3, n.hair);
  const blink = (t + px * 37) % 3400 < 130;
  for (const dx of [-4, 4]) { E(c, px + dx + face, y - 14, 2, blink ? .5 : 2.5, '#1f2937'); if (!blink) E(c, px + dx + face + .7, y - 15, .7, .7, '#fff'); E(c, px + dx * 1.8 + face, y - 9.5, 2.4, 1.5, '#f4728866'); }
  c.strokeStyle = '#7a3b30'; c.lineWidth = 1.2; c.beginPath(); c.arc(px + face, y - 9.5, 3, .25, Math.PI - .25); c.stroke();
  if (n.glasses) { c.strokeStyle = '#111'; for (const dx of [-4, 4]) c.strokeRect(px + dx + face - 3.2, y - 17, 6.4, 6); }
  c.lineWidth = 1;
}
const me = () => { const m = G.S.office?.me || {}; return { color: m.shirt || '#7c6cff', hair: m.hair || '#4a2c14', skin: m.skin, style: m.style, name: m.name || 'You' }; };
const portraits = {};
function portrait(n) {
  if (!portraits[n.id]) {
    const a = document.createElement('canvas'); a.width = a.height = 112;
    const old = c; c = a.getContext('2d'); c.scale(2.8, 2.8); person(20, 30, n, {}); c = old;
    portraits[n.id] = a.toDataURL();
  }
  return `<img class="face" src="${portraits[n.id]}" alt="">`;
}

/* the camera follows you when zoomed in */
let zoomed = true, cam = { x: 0, y: 0, z: 1 };
const clamp = (v, max) => Math.max(0, Math.min(max, v));
function aim() {
  const z = zoomed && !hunt ? 1.6 : 1, k = .08;
  cam.z += (z - cam.z) * k;
  const vw = W * T / cam.z, vh = H * T / cam.z;
  cam.x += (clamp(pos.x * T + 20 - vw / 2, W * T - vw) - cam.x) * .12;
  cam.y += (clamp(pos.y * T + 20 - vh / 2, H * T - vh) - cam.y) * .12;
  cam.x = clamp(cam.x, W * T - vw); cam.y = clamp(cam.y, H * T - vh);
}
function glow(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over';
}
const dust = [];
function decor(t) {
  const clockX = 580, a = dayFraction() * Math.PI * 1.5 + Math.PI;
  E(c, clockX, 222, 13, 13, '#1f2937'); E(c, clockX, 222, 11, 11, '#f8fafc');
  c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(clockX, 222); c.lineTo(clockX + Math.sin(a) * 7, 222 - Math.cos(a) * 7); c.moveTo(clockX, 222); c.lineTo(clockX + Math.sin(a * 12) * 9, 222 - Math.cos(a * 12) * 9); c.stroke(); c.lineWidth = 1;
  [[60, 214, '#f59e0b', 'SHIP IT'], [350, 214, '#10b981', '99.9%'], [850, 214, '#ef4444', 'NO FRI']].forEach(([x, y, col, label]) => { R(c, x, y, 52, 20, 3, col); text(label, x + 26, y + 10, 9, '#111'); });
}
function lights(t) {
  for (const [x, y] of [[140, 320], [380, 360], [620, 360], [860, 320], [460, 100], [780, 120], [380, 500], [720, 500]]) glow(x, y, 120, 'rgba(255,214,150,.09)');
  for (const o of THINGS) if (o.id === 'desk' || /^d\d$/.test(o.id)) glow(o.x * T + 40, o.y * T + 4, 36, 'rgba(90,200,255,.16)');
  glow(160, 60, 110, alarm ? 'rgba(255,40,40,.25)' : 'rgba(60,255,160,.08)');
  glow(900, 505, 45, `rgba(170,90,255,${.2 + .06 * Math.sin(t / 200)})`);
}
function prompt(o, t) { /* floating "press E" sign over whatever is in reach */
  const label = o.hide ? o.name : `${o.role ? 'Talk to ' : o.id === 'duck' ? 'Pick up ' : o.id === 'cat' ? 'Pet ' : 'Use '}${o.name}`;
  c.font = '600 12px system-ui';
  const w = c.measureText(label).width + 40, x = clamp((o.x + (o.w || 1) / 2) * T - w / 2, W * T - w), y = Math.max(4, o.y * T - 44 + Math.sin(t / 250) * 2);
  R(c, x, y, w, 24, 8, '#0b0d18f2'); R(c, x + 4, y + 3, 18, 18, 4, '#ffc857');
  text('E', x + 13, y + 12.5, 13, '#111'); c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '600 12px system-ui'; c.fillText(label, x + 28, y + 12.5);
}
function overlay(t) { /* drawn in screen space: vignette and minimap */
  c.setTransform(S2, 0, 0, S2, 0, 0);
  const v = c.createRadialGradient(W * T / 2, H * T / 2, 220, W * T / 2, H * T / 2, 620);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,8,25,.45)');
  c.fillStyle = v; c.fillRect(0, 0, W * T, H * T);
  if (cam.z < 1.2) return;
  const s = 5, ox = W * T - W * s - 12, oy = H * T - H * s - 12;
  R(c, ox - 4, oy - 4, W * s + 8, H * s + 8, 6, '#0b0d18cc');
  MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') { c.fillStyle = '#39436b'; c.fillRect(ox + x * s, oy + y * s, s, s); } }));
  for (const n of NPCS) E(c, ox + n.px * s + 2.5, oy + n.py * s + 2.5, 2.5, 2.5, n.color === '#111827' ? '#ef4444' : n.color);
  E(c, ox + pos.x * s + 2.5, oy + pos.y * s + 2.5, 3.5, 3.5, Math.sin(t / 200) > 0 ? '#fff' : '#ffc857');
}

function draw(t) {
  aim();
  const k = S2 * cam.z;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#111527'; c.fillRect(0, 0, cv.width, cv.height);
  c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  c.drawImage(bg, 0, 0, W * T, H * T);
  decor(t);
  if (pos.moving && Math.random() < .3) dust.push({ x: pos.x * T + 20 + Math.random() * 10 - 5, y: pos.y * T + 34, life: 1 });
  for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.life -= .04; if (d.life <= 0) dust.splice(i, 1); else E(c, d.x, d.y, 5 * (1.2 - d.life), 3 * (1.2 - d.life), `rgba(255,240,215,${d.life * .5})`); }
  const boss = who('boss');
  if (hunt?.stage === 'search') { /* what the boss can see */
    c.fillStyle = '#ff3b3b44'; c.beginPath(); c.moveTo(boss.px * T + 20, boss.py * T + 20);
    for (let i = 0; i <= 24; i++) {
      const a = boss.dir - CONE + CONE * 2 * i / 24;
      let d = 0;
      while (d < RANGE && !opaque(Math.round(boss.px + Math.cos(a) * d), Math.round(boss.py + Math.sin(a) * d))) d += .2;
      c.lineTo((boss.px + Math.cos(a) * d) * T + 20, (boss.py + Math.sin(a) * d) * T + 20);
    }
    c.fill();
  }
  /* paint back to front so people can stand behind furniture */
  const L = G.LEVELS[G.S.level];
  const tags = [];
  const layer = THINGS.map(o => [o.y + o.h - 1, () => furniture(o, t)]);
  [...NPCS.map(n => [HOME[n.id], n.id === 'boss' ? '#7f1d1d' : '#475569']), [CHAIR, '#5b45d6']].forEach(([[hx, hy], col]) => layer.push([hy, () => chair(hx * T + 20, hy * T + 18, col)]));
  for (const n of NPCS) layer.push([n.py + .1, () => {
    const x = n.px * T + 20, y = n.py * T + 18;
    person(x, y, n, { moving: n.walking, t, face: n.face || 1 });
    tags.push([n.name, x, y + 27, n.id === 'boss' ? '#fca5a5' : n.id === 'nigel' ? '#bef264' : '#fff']);
    if (visit?.npc === n) text('💬', x + 12, y - 36, 18);
    else if (L && SENDER[L.from.split(' ')[0]] === n.id) text('❗', x, y - 36 + Math.sin(t / 200) * 3, 18);
    if (hunt && n.id === 'nigel') text('📢', x + 12, y - 34, 18);
  }]);
  for (const d of duckThings()) layer.push([d.y, () => text('🦆', d.x * T + 20, d.y * T + 26, 19)]);
  const cat_ = catThing(); layer.push([cat_.y, () => { E(c, cat_.x * T + 20, cat_.y * T + 33, 11, 4, '#0004'); text('🐈', cat_.x * T + 20, cat_.y * T + 22 + (catT > 0 ? -7 : 0), 26); }]);
  if (pizza > 0) layer.push([PIZZA.y, () => { const x = PIZZA.x * T + 20, y = PIZZA.y * T + 20 + Math.sin(t / 200) * 2; R(c, x - 17, y - 2, 34, 18, 3, '#d9a066'); text('🍕', x, y, 24); }]);
  layer.push([pos.y + .2, () => {
    if (pos.hidden) { text('🫣', pos.hidden.desk.x * T + 40, pos.hidden.desk.y * T + 26, 20); tags.push([`Hiding ${Math.ceil(pos.hidden.left)}s`, pos.x * T + 20, pos.y * T + 30, '#93c5fd']); return; } const x = pos.x * T + 20, y = pos.y * T + 18; E(c, x, y + 17, 17, 7, '#ffc85755'); person(x, y, me(), { moving: pos.moving, t, face: pos.face || 1 }); tags.push([me().name + (boost > 0 ? ' ⚡' : ''), x, y + 29, '#ffc857']); }]);
  layer.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  lights(t);
  if (blackout > 0) { /* only your phone torch */
    const px = pos.x * T + 20, py = pos.y * T + 10, g = c.createRadialGradient(px, py, 30, px, py, 140);
    g.addColorStop(0, 'rgba(2,3,12,0)'); g.addColorStop(1, 'rgba(2,3,12,.97)');
    c.fillStyle = g; c.fillRect(0, 0, W * T, H * T);
    text('⚡', 100, 60 + Math.sin(t / 150) * 3, 26);
  }
  tags.forEach(a => pill(...a));
  const near = !pos.moving && !hunt && !busy() && nearby();
  if (near) prompt(near, t);
  if (alarm) { text('🔥', 190, 110 + Math.sin(t / 100) * 4, 36); c.fillStyle = `rgba(255,40,40,${.12 + .08 * Math.sin(t / 150)})`; c.fillRect(40, 40, 240, 160); }
  const hour = dayFraction(); /* the light turns orange towards evening */
  if (hour > .65) { c.fillStyle = `rgba(255,110,40,${(hour - .65) * .5})`; c.fillRect(0, 0, W * T, H * T); }
  if (hunt) { c.strokeStyle = '#ff4d4d'; c.lineWidth = 6; c.strokeRect(3, 3, W * T - 6, H * T - 6); c.lineWidth = 1; }
  overlay(t);
  const o = !pos.moving && !hunt && nearby();
  if (hunt && !pos.hidden && !pos.moving && !busy() && otherDesk()) prompt({ ...otherDesk(), name: 'Hide under desk', hide: true }, t);
  $('hint-bar').textContent = blackout > 0 && !hunt ? `🔦 Power cut! Find the breaker in the server room: ${Math.ceil(blackout)}s` : hunt ? (hunt.stage === 'tell' ? '📢 Nigel is off to tell the boss. Get to YOUR DESK!' : `🚨 Mr. Harris is looking for you! Stay out of the red light. ${Math.ceil(hunt.left)}s`)
    : pizza > 0 && !hunt ? (o === PIZZA ? 'Press E to grab a slice!' : `🍕 ${slicesLeft()} slice${slicesLeft() > 1 ? 's' : ''} left in the kitchen!`)
    : o ? `Press E to interact: ${o.name}` : alarm ? `🔥 Alarm! Run to the server rack: ${Math.ceil(alarm)}s` : 'Walk with WASD / arrows, or tap anywhere. E to interact.';
}

/* ---------- people on the move ---------- */
const who = id => NPCS.find(n => n.id === id);
const HOME = Object.fromEntries(NPCS.map(n => [n.id, [n.x, n.y]]));
NPCS.forEach(n => Object.assign(n, { px: n.x, py: n.y, route: [], dir: Math.PI, walking: false }));
function send(n, to, then, near) {
  n.route = path([n.x, n.y], to[0], to[1], near, wall) || [];
  n.walking = true; n.then = then;
}
const goHome = n => send(n, HOME[n.id]);
function calmDown() { opponent = null; blackout = 0; if (pos) pos.hidden = null; NPCS.forEach(n => { [n.x, n.y] = HOME[n.id]; Object.assign(n, { px: n.x, py: n.y, route: [], walking: false, then: null }); }); hunt = visit = null; $('visit').hidden = true; }
function moveNpcs(dt) {
  for (const n of NPCS) {
    if (!n.walking) continue;
    const speed = (n.id === 'boss' ? 3 : n.id === 'nigel' ? 7 : 4) * dt;
    const dx = n.x - n.px, dy = n.y - n.py, d = Math.hypot(dx, dy);
    if (d > speed) { n.px += dx / d * speed; n.py += dy / d * speed; n.dir = Math.atan2(dy, dx); n.face = dx < 0 ? -1 : 1; continue; }
    n.px = n.x; n.py = n.y;
    if (n.route.length) { [n.x, n.y] = n.route.shift(); continue; }
    n.walking = false;
    const then = n.then; n.then = null; if (then) then();
  }
}

/* ---------- normal office life: get up, go somewhere, come back ---------- */
let strollIn = 2;
function stroll(dt) {
  if (hunt || nigelComing || pizza > 0 || (strollIn -= dt) > 0) return;
  strollIn = 1.5 + Math.random() * 2;
  const free = NPCS.filter(n => n.id !== 'boss' && !n.walking && n !== opponent && visit?.npc !== n);
  const away = free.filter(n => n.x !== HOME[n.id][0] || n.y !== HOME[n.id][1]);
  if (away.length > 2 || (away.length && Math.random() < .35)) return goHome(pick(away));
  const n = pick(free.filter(n => !away.includes(n)));
  const spots = SPOTS.filter(([x, y]) => !(x === O().x && y === O().y) && !NPCS.some(m => m.x === x && m.y === y));
  if (n && spots.length) send(n, pick(spots));
}

/* ---------- Nigel tells on you, the boss comes looking ---------- */
const LIMIT = 45, CONE = .62, RANGE = 5.5, CHAIR = [3, 12];
let hunt = null, play = 0, nigelComing = false;
const atDesk = () => beside(THINGS[0])(O().x, O().y);
function sit() {
  if (hunt) {
    if (!atDesk()) return G.ui.toast('No shortcuts now. Walk to your desk without being seen!');
    O().escapes = (O().escapes || 0) + 1;
    calmDown(); show(false); G.rep(3); reward(40, 'You slid into your chair and looked very busy 😇'); badge('🥷', 'Office ninja');
    return;
  }
  show(false);
}
function complainStart() {
  const n = who('nigel');
  nigelComing = true;
  G.ui.toast('👀 Nigel has noticed how long you have been playing…');
  send(n, [O().x, O().y], () => {
    nigelComing = false;
    if (!open || atDesk()) return goHome(n);
    endGame(); $('popup').hidden = true; route = []; after = null; alarm = null;
    hunt = { stage: 'tell', left: 40 }; blackout = 0;
    say('📢 Nigel saw you!', `${portrait(n)}"Still not at your desk? I am telling Mr. Harris!"<br><br><b>Sneak back to your desk.</b> Stay out of the boss's red view. The screens and tall furniture hide you.`, [['Run!', null, true]]);
    send(n, [21, 2], () => {
      goHome(n);
      if (!hunt) return;
      hunt.stage = 'search';
      G.ui.toast('🚨 Mr. Harris has left his office!');
      patrol();
    });
  }, (x, y) => Math.abs(x - O().x) + Math.abs(y - O().y) <= 2);
}
function patrol() {
  if (!hunt) return;
  const boss = who('boss'), s = O();
  const spots = [];
  for (let y = 6; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!wall(x, y) && Math.hypot(x - s.x, y - s.y) < 7 && Math.hypot(x - boss.x, y - boss.y) > 3) spots.push([x, y]);
  send(boss, spots.length ? pick(spots) : [12, 7], patrol);
}
function caught(why) {
  const b = who('boss');
  const covered = rep() >= 75, lost = Math.min(covered ? 25 : 50, G.S.xp);
  G.rep(-10);
  G.S.xp -= lost; O().bonus -= lost; O().strikes = (O().strikes || 0) + 1;
  calmDown(); [O().x, O().y] = CHAIR; show(false); play = 0; G.ui.render(); G.ui.save();
  say('😠 Caught!', `${portrait(b)}"${why} I see ${O().strikes === 1 ? 'this is the first time' : 'this is strike ' + O().strikes}. Back to work."<br><br>${covered ? 'Jack covered for you, so it is only ' : ''}−${lost} XP`, [['Yes, sir', null, true]]);
}
function watch(dt) {
  if (!hunt) return;
  if (atDesk()) return sit();
  if (hunt.stage !== 'search') return;
  if ((hunt.left -= dt) <= 0) return caught('You have been missing from your desk for ages.');
  if (pos.hidden) { if ((pos.hidden.left -= dt) <= 0) { pos.hidden = null; G.ui.toast('Your legs cramped. Out you come!'); } return; }
  const b = who('boss'), me = { x: pos.x, y: pos.y }, from = { x: b.px, y: b.py };
  const d = Math.hypot(me.x - from.x, me.y - from.y);
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(me.y - from.y, me.x - from.x) - b.dir), Math.cos(Math.atan2(me.y - from.y, me.x - from.x) - b.dir)));
  if (d < 1.2 || (d < RANGE && off < CONE && sees(from, me))) caught('So THIS is where you are.');
}

/* ---------- colleagues drop by ---------- */
let visit = null, nextVisit = 100;
const INVITES = {
  coffee: { ask: 'Coffee break? My treat.', spot: 'coffee', stand: [9, 2] },
  pong: { ask: 'One quick ping pong match? I need a victim.' },
  bugs: { ask: 'Come see the Bug Squash machine. Bet you can\'t beat my score.', spot: 'arcade', stand: [21, 13] },
};
function invite(id, kind) {
  const n = who(id || pick(['james', 'olivia', 'jack', 'sophie', 'emma'])), key = kind || pick(Object.keys(INVITES)), inv = INVITES[key];
  visit = { npc: n, key, left: 25 };
  const ask = () => {
    if (visit?.npc !== n) return;
    $('visit').innerHTML = `${portrait(n)}<div><b>${n.name}</b> came over<br>"${inv.ask}"<div class="row"><button id="v-no">Busy, sorry</button><button id="v-yes" class="primary">Let's go</button></div></div>`;
    $('visit').hidden = false;
    $('v-no').onclick = () => { $('visit').hidden = true; visit = null; goHome(n); G.rep(-2); G.ui.toast(`${n.name}: "No worries. Focus is a superpower."`); };
    $('v-yes').onclick = () => accept(n, inv, key);
  };
  if (open) send(n, [O().x, O().y], ask, (x, y) => Math.abs(x - O().x) + Math.abs(y - O().y) <= 1);
  else ask();
}
function accept(n, inv, key) {
  $('visit').hidden = true; visit = null; G.rep(4);
  if (!open) show(true);
  if (key === 'pong') return playPong(n.name); /* they walk to the table with you */
  send(n, inv.stand);
  const thing = THINGS.find(t => t.id === inv.spot);
  route = path([O().x, O().y], thing.x, thing.y, beside(thing)) || [];
  after = { id: 'together', run: () => {
    const done = () => goHome(n);
    if (key === 'coffee') { boost = 30; reward(15, `Coffee with ${n.name}`); say(`☕ Coffee with ${n.name}`, `${portrait(n)}"${pick(n.lines)}"`, [['Back to it', done, true]]); }
    else { done(); say('🕹️ Your turn', 'Squash as many as you can.', [['Play', bugs, true]]); }
  } };
}

/* ---------- the working day ---------- */
let paused = false;
const day = () => {
  const s = O();
  if (!s.day || s.day.level !== G.S.level) s.day = { level: G.S.level, t: 0 };
  return s.day;
};
const dayFraction = () => Math.min(1, day().t / DAY);
function clock() {
  const mins = 9 * 60 + Math.floor(dayFraction() * 9 * 60 / 5) * 5;
  const d = day(), L = G.LEVELS[G.S.level];
  $('clock').textContent = !L ? '' : `📅 Day ${G.S.level + 1} · ${String(mins / 60 | 0).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}${d.late ? ' (overtime)' : ''}`;
  $('rep').textContent = `${mood().split(' ')[0]} ${rep()}`; $('rep').title = `Office reputation: ${mood().slice(3)}`;
  $('clock').className = d.late || dayFraction() > .8 ? 'late' : '';
}
function endOfDay() {
  const d = day(), lost = Math.min(50, G.S.xp);
  d.late = true; G.S.xp -= lost; O().bonus -= lost; G.ui.render(); G.ui.save();
  say('🌆 18:00, the day is over', `Emma: "That ticket was due today."<br>−${lost} XP. You can stay late and finish it, or redo the day from the morning.`, [['Redo the day', () => { G.ui.restart(); day().t = 0; day().late = false; clock(); }], ['Stay late', null, true]]);
}
let beat = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - beat) / 1000); beat = now;
  if (document.hidden || paused || !G.LEVELS[G.S.level]) return clock();
  const d = day(), idle = $('popup').hidden && $('editor').hidden;
  if (G.levelComplete()) {
    if (!d.done) { d.done = true; if (!d.late) G.rep(5);
    if (!d.late) reward(50, 'Delivered the same day! Emma is delighted'); }
  } else if (idle || !$('editor').hidden) {
    d.t += dt;
    if (d.t >= DAY && !d.late && idle && !hunt) { endGame(); endOfDay(); }
  }
  if (open && !hunt) { if ($('popup').hidden) play += dt; if (play > (rep() <= 30 ? 30 : LIMIT) && !nigelComing) { play = 0; visit = null; $('visit').hidden = true; complainStart(); } }
  else if (!open) play = Math.max(0, play - dt * 2);
  if (visit) { if ((visit.left -= dt) <= 0) { const n = visit.npc; visit = null; $('visit').hidden = true; goHome(n); } }
  else if (!hunt && !nigelComing && idle && $('game').hidden && (nextVisit -= dt) < 0) { nextVisit = 100 + Math.random() * 80; invite(); }
  if (!hunt && idle) {
    if (pizza > 0) { if ((pizza -= dt) <= 0) { endPizza(); G.ui.toast('🍕 All gone, you got nothing. Jack is holding two slices.'); } }
    else if (!d.pizza && dayFraction() >= .1) { d.pizza = true; servePizza(); G.ui.toast(`🍕 Pizza day! Only ${SLICES} slices and the team is already moving. Run to the kitchen!`); }
    if (open && !alarm && $('game').hidden) {
      if (blackout > 0) { if ((blackout -= dt) <= 0) { blackout = 0; G.ui.toast('💡 Facilities fixed the power. No thanks to anyone.'); } }
      else if ((O().cutIn = (O().cutIn ?? 20) - dt) < 0) { blackout = 40; O().cutIn = 150; G.ui.toast('⚡ Power cut! Restore it at the server rack.'); G.sfx('alarm'); }
    }
  }
  clock();
}, 500);
$('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? '▶' : '⏸'; if (paused) say('⏸ Paused', 'The clock and your colleagues are waiting.', [['Resume', () => { paused = false; $('pause').textContent = '⏸'; }, true]]); };

/* ---------- walking ---------- */
const DIRS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
const busy = () => paused || !$('popup').hidden || !$('game').hidden || !$('editor').hidden;
function step(t) {
  if (!open) return;
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (!busy()) {
    boost -= dt; catT -= dt;
    if (Math.random() < dt / 12) { const i = Math.random() * CAT_SPOTS.length | 0, [x, y] = CAT_SPOTS[i]; if (x !== O().x || y !== O().y) cat = i; }
    if (G.S.level > 0 && !alarm && !hunt && (nextAlarm -= dt) < 0) { alarm = 30; nextAlarm = 150; G.ui.toast('🚨 Server room alarm! Go to the rack!'); }
    if (alarm && (alarm -= dt) <= 0) { alarm = null; G.ui.toast('William put out the fire. He did not look happy.'); }
  }
  if (!paused && $('popup').hidden && $('editor').hidden) {
    moveNpcs(dt);
    if ($('game').hidden) stroll(dt);
  }
  const speed = (boost > 0 || hunt ? 8 : 5.5) * dt;
  if (!pos.moving && !busy()) {
    const s = O();
    let next = null;
    const k = Object.keys(DIRS).find(k => keys[k]);
    if (k) { route = []; after = null; const [dx, dy] = DIRS[k]; if (dx) pos.face = dx; if (!solid(s.x + dx, s.y + dy)) next = [s.x + dx, s.y + dy]; }
    else if (route.length) next = route.shift();
    else if (after) { const o = after; after = null; if (o.run) o.run(); else if (!hunt || o.id === 'desk') { if (o.id !== 'cat' || beside(catThing())(s.x, s.y)) use(o.id === 'cat' ? catThing() : o); } }
    if (next) { pos.hidden = null; G.sfx('step'); if (next[0] !== s.x) pos.face = next[0] - s.x; [s.x, s.y] = next; pos.moving = true; }
  }
  if (!open) return;
  const s = O(), dx = s.x - pos.x, dy = s.y - pos.y, d = Math.hypot(dx, dy);
  if (d <= speed) { pos.x = s.x; pos.y = s.y; if (pos.moving) G.ui.save(); pos.moving = false; }
  else { pos.x += dx / d * speed; pos.y += dy / d * speed; }
  if (!busy()) watch(dt);
  if (!open) return;
  draw(t);
  requestAnimationFrame(step);
}
function show(on) {
  const was = open;
  open = on; keys = {}; route = []; after = null;
  $('office').hidden = !on;
  document.querySelector('main').hidden = on;
  $('view').textContent = on ? '💻 Desk' : '🚶 Office';
  if (on) {
    document.activeElement?.blur();
    pos = { x: O().x, y: O().y };
    nextAlarm = nextAlarm || 75;
    if (pizza > 0) throwParty();
    $('office').scrollIntoView({ block: 'nearest' });
    if (!was) requestAnimationFrame(t => { last = t; step(t); });
  } else {
    [O().x, O().y] = CHAIR;
    alarm = null; blackout = 0; nigelComing = false;
    NPCS.forEach(n => { if (n.walking) { [n.x, n.y] = HOME[n.id]; Object.assign(n, { px: n.x, py: n.y, route: [], walking: false, then: null }); } });
    $('in').focus();
  }
}
G.office.show = show;
G.office.portraitFor = from => { const n = who(SENDER[from.split(' ')[0]]); return n ? portrait(n) : ''; };
G.office.dayCard = () => {
  const L = G.LEVELS[G.S.level];
  if (!L) return;
  const d = document.createElement('div');
  d.className = 'daycard';
  d.innerHTML = `<h1>Day ${G.S.level + 1}</h1><p>${L.icon} ${L.topic}</p>`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
};
$('zoom').onclick = () => { zoomed = !zoomed; document.activeElement?.blur(); };
G.office.reload = () => { calmDown(); play = 0; nigelComing = false; pos = { x: O().x, y: O().y }; route = []; alarm = null; nextAlarm = 75; clock(); };
G.office.reward = reward;
G.office.standings = standings;
G.office.test = { blackout: () => { blackout = 40; }, pizza: servePizza, extra: () => ({ blackout, pizza, hidden: !!pos?.hidden }), invite, tattle: () => { play = LIMIT + 1; }, endDay: () => { day().t = DAY; }, state: () => ({ play, hunt, visit: visit && visit.key, boss: [who('boss').x, who('boss').y] }) };
$('view').onclick = () => { if (open) sit(); else show(true); };
const norm = k => k.length === 1 ? k.toLowerCase() : k;
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('game').hidden) endGame(); else if (!$('popup').hidden) $('popup').hidden = true; return; }
  if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  const k = norm(e.key);
  if (DIRS[k]) { e.preventDefault(); keys[k] = true; }
  else if ((k === 'e' || k === ' ') && !busy() && !e.repeat && !pos.moving) { e.preventDefault(); if (hunt) return hide(); const o = nearby(); if (o) use(o); }
});
addEventListener('keyup', e => { delete keys[norm(e.key)]; });
addEventListener('blur', () => keys = {});
cv.addEventListener('pointerdown', e => {
  if (busy()) return;
  const r = cv.getBoundingClientRect();
  const x = Math.floor((cam.x + (e.clientX - r.left) / r.width * W * T / cam.z) / T), y = Math.floor((cam.y + (e.clientY - r.top) / r.height * H * T / cam.z) / T);
  if (hunt) { const d = THINGS.find(t => /^d\d$/.test(t.id) && x >= t.x && x < t.x + t.w && y === t.y); if (d && beside(d)(O().x, O().y)) return hide(); }
  const o = [...(pizza > 0 ? [PIZZA] : []), ...duckThings(), catThing(), ...NPCS, ...THINGS.filter(t => ACT[t.id])].find(o => x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1));
  const from = [O().x, O().y];
  const p = o ? path(from, x, y, (a, b) => beside(o)(a, b)) : path(from, x, y);
  if (p) { route = p; after = o || null; }
});
})(typeof window !== 'undefined' ? window : globalThis);
