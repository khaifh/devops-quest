/* Screen: terminal, editor, mail, progress. */
(function () {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nl = s => esc(s.replace(/\\n/g, '\n'));
const KEY = 'devops-quest-save-v1';
const CHEERS = ['Task done ✅', 'Ticket updated ✅', 'Nice work ✅'];
let hist = [], hi = 0, shown = {};

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G.S)); } catch {} };
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.fs && typeof s.level === 'number') { G.S = s; return true; } } catch {}
  return false;
}
const prompt = () => `newbie@byteforge:${G.S.cwd.replace(G.HOME, '~')}$`;
function print(text, cls) {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  d.textContent = text.replace(/\n$/, '');
  $('out').appendChild(d);
}
const scroll = () => { $('screen').scrollTop = $('screen').scrollHeight; };
G.onClear = () => { $('out').textContent = ''; };

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast'; d.textContent = msg;
  G.sfx(msg.includes('🚨') ? 'alarm' : 'ok');
  $('toasts').appendChild(d);
  setTimeout(() => d.remove(), 4500);
}
function confetti() {
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 80% 60%);animation-delay:${Math.random() * .7}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3300);
  }
}
function popup(html, buttons) {
  $('pop-body').innerHTML = html;
  $('pop-row').textContent = '';
  for (const [label, fn, primary] of buttons) {
    const b = document.createElement('button');
    b.textContent = label; if (primary) b.className = 'primary';
    b.onclick = () => { $('popup').hidden = true; if (fn) fn(); $('in').focus(); };
    $('pop-row').appendChild(b);
  }
  $('popup').hidden = false;
  $('pop-row').lastChild.focus();
}

function render() {
  const S = G.S, L = G.LEVELS[S.level];
  $('rank').textContent = G.RANKS[Math.min(S.level, G.RANKS.length - 1)];
  const total = G.LEVELS.reduce((n, l) => n + l.xp, 0);
  $('xpfill').style.width = Math.min(100, S.xp / total * 100) + '%';
  $('xp').textContent = `${S.xp} XP`;
  $('badges').textContent = S.badges.join('');
  G.recall.render();
  G.extras.render();
  $('map').innerHTML = G.LEVELS.map((l, i) => `<span class="${i < S.level ? 'done' : i === S.level ? 'now' : ''}">${i > S.level ? '🔒' : l.icon} ${esc(l.topic)}</span>`).join('');
  $('map').querySelector('.now')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('ps1').textContent = prompt();
  const mail = l => `<div class="mailhead">${G.office.portraitFor(l.from)}<div><h2>${esc(l.subject)}</h2><div class="meta">From: ${esc(l.from)} · To: ${esc(S.office?.me?.name || 'you')}</div></div></div><div class="mailbody">${esc(l.body)}</div>`;
  if (!L) {
    $('mail').innerHTML = `<h2>🏆 You are a DevOps Engineer!</h2><div class="mailbody">Emma: "All ${G.LEVELS.length} tickets done. The promotion is official. Keep this terminal as your playground."</div>`;
    $('guide').innerHTML = '';
  } else {
    $('mail').innerHTML = mail(L) + L.tasks.map((t, i) => {
      const k = L.id + i, done = S.done[k];
      return `<div class="task ${done ? 'done' : ''}"><span>${done ? '✅' : '⬜'}</span><div class="t"><span class="tt">${esc(t[0])}</span>${done && t[3] ? `<div class="why">💡 ${esc(t[3])}</div>` : ''}${S.hints[k] && !done ? `<div class="hint">${nl(t[1])}</div>` : ''}</div>${done || S.hints[k] ? '' : `<button data-hint="${k}">Hint (−15 XP)</button>`}</div>`;
    }).join('') + (G.levelComplete() ? '<p><button class="primary" data-next="1">📧 Open next email</button></p>' : '');
    $('guide').innerHTML = `<h2>${L.icon} ${esc(L.topic)}</h2><div class="meta">Cheat sheet for this level (copy-paste is allowed, understanding is better)</div>` + L.learn.map(([c, d]) => `<div class="learn"><pre>${nl(c)}</pre><div>${esc(d)}</div></div>`).join('');
  }
  $('inbox').innerHTML = G.LEVELS.slice(0, S.level).reverse().map(l => `<details><summary>${l.icon} ${esc(l.subject)}</summary>${mail(l)}${l.learn.map(([c, d]) => `<div class="learn"><pre>${nl(c)}</pre><div>${esc(d)}</div></div>`).join('')}</details>`).join('') || '<p class="meta">Finished tickets and their cheat sheets land here.</p>';
}

function showTab(name) {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  ['mail', 'guide', 'inbox', 'memory', 'incidents'].forEach(id => $(id).hidden = id !== name);
}

function progress() {
  const newly = G.checkTasks();
  if (newly.length) toast(CHEERS[Math.random() * CHEERS.length | 0]);
  render(); save();
  if (G.levelComplete() && !shown[G.S.level]) {
    const L = G.LEVELS[G.S.level];
    shown[G.S.level] = true;
    if (!G.S.badges.includes(L.icon)) G.S.badges.push(L.icon);
    confetti(); render(); save();
    const next = G.LEVELS[G.S.level + 1];
    popup(`<div class="big">${L.icon}</div><h2>Level complete: ${esc(L.topic)}</h2><p>You are now <b>${esc(G.RANKS[G.S.level + 1])}</b></p><p class="meta">${next ? 'New email from ' + esc(next.from) : 'You finished every ticket.'}</p>`,
      [['Stay here a bit', null], [next ? '📧 Open next email' : '🏆 Claim promotion', advance, true]]);
  }
}

function restartLevel() {
  const office = G.S.office, bonus = office?.bonus || 0; G.resetLevel(); if (office) { G.S.xp += bonus - (G.S.office?.bonus || 0); G.S.badges = [...new Set(G.S.badges)]; G.S.office = office; } G.office.reload(); shown = {}; G.onClear(); print('Level restored. Nobody saw anything.', 'sys'); render(); save();
}

function checkIncident() {
  const got = G.extras.check();
  if (got) { confetti(); toast(`🚑 Fixed: ${got.title}${got.xp ? ` (+${got.xp} XP)` : ''}`); }
}

function advance() {
  if (!G.levelComplete()) return;
  G.nextLevel(); showTab('mail'); $('mail').scrollTop = 0; render(); save(); G.promote();
}

G.ui = { popup, toast, confetti, render, save, restart: restartLevel };

function run(line) {
  print(`${prompt()} ${line}`, 'cmd');
  if (line.trim()) hist.push(line);
  hi = hist.length;
  if (line.trim() === 'exit') print('You cannot leave. You just joined. (It is only day one.)', 'sys');
  else {
    const r = G.run(line);
    if (r.out) print(r.out, r.ok ? '' : 'err');
  }
  G.recall.typed(line);
  checkIncident();
  progress(); scroll();
}

function complete(input) {
  const word = input.value.split(/\s+/).pop();
  const first = !/\s/.test(input.value);
  const i = word.lastIndexOf('/'), base = word.slice(0, i + 1), part = word.slice(i + 1);
  const n = G.node(base || '.');
  const names = first && i < 0 ? Object.keys(G.cmds) : n && n.t === 'd' && G.can(n, 4) ? Object.keys(n.c).map(k => k + (n.c[k].t === 'd' ? '/' : ' ')) : [];
  const hits = names.filter(k => k.startsWith(part) && (part || !k.startsWith('.')));
  if (!hits.length) return;
  let common = hits[0];
  hits.forEach(h => { while (!h.startsWith(common)) common = common.slice(0, -1); });
  if (common.length > part.length) input.value = input.value.slice(0, input.value.length - part.length) + common + (first && hits.length === 1 ? ' ' : '');
  else if (hits.length > 1) { print(hits.sort().join('  '), 'sys'); scroll(); }
}

$('in').addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Enter') { const v = el.value; el.value = ''; run(v); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); hi = Math.max(0, Math.min(hist.length, hi + (e.key === 'ArrowUp' ? -1 : 1))); el.value = hist[hi] || ''; }
  else if (e.key === 'Tab' && el.value) { e.preventDefault(); complete(el); }
  else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); G.onClear(); }
});
$('screen').addEventListener('click', () => { if (!String(getSelection())) $('in').focus(); });

/* editor */
let editing = null;
G.openEditor = (path, text, sudo) => {
  editing = { path, sudo, orig: text };
  $('ed-name').textContent = (sudo ? 'sudo nano ' : 'nano ') + path;
  $('ed-text').value = text; $('ed-msg').textContent = '';
  $('editor').hidden = false;
  setTimeout(() => $('ed-text').focus(), 0);
};
const closeEditor = () => { $('editor').hidden = true; editing = null; $('in').focus(); };
function saveEditor() {
  let v = $('ed-text').value;
  if (v && !v.endsWith('\n')) v += '\n';
  const prev = G.S.sudo;
  G.S.sudo = editing.sudo;
  try { G.write(editing.path, v, false, 'nano'); }
  catch (e) { $('ed-msg').textContent = e.message; return; }
  finally { G.S.sudo = prev; }
  print(`[saved ${editing.path}]`, 'sys');
  closeEditor(); checkIncident(); progress(); scroll();
}
$('ed-save').onclick = saveEditor;
$('ed-close').onclick = () => {
  if ($('ed-text').value !== editing.orig && !$('ed-msg').textContent) $('ed-msg').textContent = 'Unsaved changes. Click Close again to discard.';
  else closeEditor();
};
$('ed-text').addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveEditor(); }
  else if (e.key === 'Escape') $('ed-close').click();
  else if (e.key === 'Tab') { e.preventDefault(); e.target.setRangeText('  ', e.target.selectionStart, e.target.selectionEnd, 'end'); }
});

document.querySelector('.tabs').onclick = e => { if (e.target.dataset.tab) showTab(e.target.dataset.tab); };
$('mail').onclick = e => {
  if (e.target.dataset.next) return advance();
  const k = e.target.dataset.hint;
  if (k) { G.S.hints[k] = true; render(); save(); }
};
$('reset').onclick = () => popup('<h2>Restart this level?</h2><p>Files and tools go back to how they were when the level began.</p>', [['Cancel'], ['Restart level', restartLevel, true]]);
$('newgame').onclick = () => popup('<h2>Start over from day one?</h2><p>This erases your progress and XP.</p>', [['Cancel'], ['Erase and start over', () => { G.newGame(); G.office.reload(); shown = {}; hist = []; G.onClear(); welcome(); render(); save(); }, true]]);

function welcome() { print('ByteForge dev server (simulated Linux). Type "help" for commands. Your tasks are in Mail.', 'sys'); }
const resumed = load();
if (!resumed) G.newGame();
if (resumed && G.LEVELS[G.S.level]?.id === 'final') G.LEVELS[G.S.level].setup(); /* players who had finished the old last level */
welcome();
render(); progress();
if (!resumed) popup('<div class="big">🧑‍💻</div><h2>Day one at ByteForge</h2><p>You are the new joinee. Read your manager\'s email, do the tasks in the terminal, level up from Intern to DevOps Engineer.</p><p class="meta">Everything is simulated, so break things freely.</p>', [['Look around the office', () => G.office.show(true)], ['Open my inbox', null, true]]);
else $('in').focus();
})();
