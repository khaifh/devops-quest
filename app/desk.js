/* The work PC: desktop shortcuts and windows that open, close and drag. */
(function () {
const $ = id => document.getElementById(id);
const TITLES = { mail: '📧 Email', guide: '📘 Field Guide', inbox: '🗂 Archive', memory: '🧠 Memory', incidents: '🚑 Incidents' };
const KEY = 'devops-quest-desk';
let state = { app: 'mail', term: false };
try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch {}
const phone = () => matchMedia('(max-width: 820px)').matches;
const front = win => { document.querySelectorAll('.win').forEach(w => w.classList.toggle('front', w === win)); };

function paint() {
  $('win-app').hidden = !state.app;
  $('term').hidden = !state.term;
  for (const name in TITLES) $(name).hidden = name !== state.app;
  if (state.app) $('win-title').textContent = TITLES[state.app];
  document.querySelectorAll('[data-app]').forEach(b => b.classList.toggle('on', b.dataset.app === state.app || (b.dataset.app === 'term' && state.term)));
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
function open(name) {
  if (name === 'term') state.term = true; else state.app = name;
  if (phone()) { if (name === 'term') state.app = null; else state.term = false; }
  paint();
  front($(name === 'term' ? 'term' : 'win-app'));
  if (name === 'term') $('in').focus();
}
function close(name) {
  if (name === 'term') state.term = false; else state.app = null;
  paint();
}
G.desk = { open, close };

$('icons').onclick = e => { const b = e.target.closest('[data-app]'); if (b) open(b.dataset.app); };
document.querySelectorAll('.win').forEach(win => {
  win.addEventListener('pointerdown', () => front(win));
  const bar = win.querySelector('.titlebar');
  bar.querySelector('button').onclick = () => close(win.id === 'term' ? 'term' : 'app');
  bar.addEventListener('pointerdown', e => {
    if (phone() || e.target.closest('button')) return;
    const desk = $('pc').getBoundingClientRect(), box = win.getBoundingClientRect();
    const dx = e.clientX - box.left, dy = e.clientY - box.top;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => {
      win.style.left = Math.max(0, Math.min(desk.width - 120, m.clientX - desk.left - dx)) + 'px';
      win.style.top = Math.max(0, Math.min(desk.height - 40, m.clientY - desk.top - dy)) + 'px';
    };
    bar.onpointerup = () => { bar.onpointermove = null; };
  });
});

/* red badges on the shortcuts, like unread mail */
function badge(name, text) {
  const b = document.querySelector(`[data-app="${name}"] em`);
  b.textContent = text || ''; b.hidden = !text;
}
setInterval(() => {
  const L = G.S && G.LEVELS[G.S.level];
  badge('mail', L ? L.tasks.filter((_, i) => !G.S.done[L.id + i]).length || '✓' : '');
  badge('term', G.S?.office?.recall?.current ? '🧠' : '');
  badge('incidents', G.S?.incident ? '!' : '');
}, 500);
/* close the Start menu after choosing something */
$('start').addEventListener('click', e => { if (e.target.closest('button')) $('start').open = false; });
paint();
})();
