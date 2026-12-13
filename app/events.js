/* Cat on the keyboard (with a bug bash) and the typing race. */
(function () {
const $ = id => document.getElementById(id);
const pick = a => a[Math.random() * a.length | 0];
const idle = () => $('popup').hidden && $('editor').hidden && $('game').hidden && !document.hidden;

/* ---------- Segfault walks over your keyboard ---------- */
let cat = null, nextCat = 150;
function catAttack() {
  if (cat) return;
  G.desk.open('term');
  const el = document.createElement('div');
  el.className = 'catwalk';
  el.innerHTML = '<span>🐈</span><button class="primary">Shoo, Segfault!</button>';
  $('term').appendChild(el);
  const typing = setInterval(() => { if ($('in').value.length < 40) $('in').value += pick('asdfjkl;qwe]]]\\|//') ; }, 120);
  cat = { el, typing };
  G.sfx('alarm');
  G.ui.toast('🐈 Segfault is on your keyboard!');
  el.querySelector('button').onclick = () => { clearInterval(typing); el.remove(); $('in').value = ''; bugBash(); };
}
function bugBash() {
  const box = document.createElement('div');
  box.className = 'bash';
  box.innerHTML = '<p></p>';
  $('term').appendChild(box);
  let left = 8, time = 15;
  const label = () => { box.firstChild.textContent = `🐛 Bug bash! The cat typed bugs into your code. ${left} left · ${time}s`; };
  const end = won => {
    clearInterval(timer); box.remove(); cat = null; nextCat = 200;
    if (won) { G.office.reward(30, 'Bug bash won. The build is clean again.'); G.rep(2); }
    else G.ui.toast('The bugs got into the build. James will "have a word".');
    $('in').focus();
  };
  for (let i = 0; i < left; i++) {
    const b = document.createElement('button');
    b.textContent = '🐛';
    const move = () => { b.style.left = Math.random() * 85 + '%'; b.style.top = 15 + Math.random() * 70 + '%'; };
    move(); b.move = move;
    b.onpointerdown = () => { b.remove(); G.sfx('use'); left--; label(); if (!left) end(true); };
    box.appendChild(b);
  }
  label();
  const timer = setInterval(() => {
    if (!idle()) return;
    time--; label(); box.querySelectorAll('button').forEach(b => b.move());
    if (time <= 0) end(false);
  }, 1000);
}
setInterval(() => {
  if (cat || !idle() || !$('office').hidden || $('term').hidden || !G.S || G.S.level < 1) return;
  if (--nextCat <= 0) catAttack();
}, 1000);

/* ---------- typing race ---------- */
const LINES = ['git status', 'git log --oneline', 'git checkout -b hotfix', 'docker ps -a', 'docker build -t shop:v1 .', 'kubectl get pods', 'sudo systemctl restart nginx', 'chmod +x deploy.sh', 'grep ERROR app.log', 'ss -tulpn', 'terraform plan', 'docker compose up -d', 'curl http://localhost', 'mkdir -p projects/phoenix'];
G.race = function (rival = 'James') {
  const lines = [...LINES].sort(() => Math.random() - .5).slice(0, 5);
  const total = lines.join('').length, speed = 3.2 + Math.random(); /* rival, characters per second */
  let at = 0, typed = 0, started = 0, timer = null;
  $('game-body').innerHTML = `<h2>⌨️ Typing race vs ${rival}</h2><p class="meta">Type each command exactly, then press Enter. The clock starts at your first key.</p><code id="race-line"></code><input id="race-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="type the command"><div class="mem"><span>You</span><div class="bar"><i id="race-you" style="width:0"></i></div></div><div class="mem"><span>${rival}</span><div class="bar"><i id="race-them" style="width:0"></i></div></div>`;
  $('game').hidden = false;
  const input = $('race-in');
  const stop = () => { clearInterval(timer); $('game').hidden = true; $('game-quit').removeEventListener('click', stop); };
  const finish = won => {
    const wpm = Math.round(typed / 5 / ((performance.now() - started) / 60000)) || 0;
    stop();
    if (won) { G.office.reward(25, `You beat ${rival} at ${wpm} words a minute`); G.rep(3); }
    G.ui.popup(`<h2>${won ? '🏁 You win!' : '🏁 ' + rival + ' wins'}</h2><p>Your speed: <b>${wpm}</b> words a minute.</p>`, [['OK', null, true]]);
  };
  const show = () => { $('race-line').textContent = lines[at]; input.value = ''; };
  input.oninput = () => {
    if (started) return;
    started = performance.now();
    timer = setInterval(() => {
      if ($('game').hidden) return stop(); /* closed with Escape */
      const them = (performance.now() - started) / 1000 * speed;
      $('race-them').style.width = Math.min(100, them / total * 100) + '%';
      if (them >= total) finish(false);
    }, 150);
  };
  input.onkeydown = e => {
    if (e.key !== 'Enter') return;
    if (input.value.trim() !== lines[at]) return void input.classList.add('wrong');
    input.classList.remove('wrong');
    typed += lines[at].length; at++; G.sfx('ok');
    $('race-you').style.width = typed / total * 100 + '%';
    if (at === lines.length) finish(true); else show();
  };
  $('game-quit').addEventListener('click', stop);
  show();
  input.focus();
};
G.events = { catAttack };
})();
