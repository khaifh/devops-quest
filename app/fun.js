/* Sound, desk shop, character creator, daily stand-up, promotion scene and the office notch. */
(function () {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const office = () => (G.S.office = G.S.office || {});

/* ---------- sound, synthesised so there are no files ---------- */
let ac = null, muted = false;
try { muted = localStorage.getItem('devops-quest-muted') === '1'; } catch {}
function tone(freq, at, len, type = 'sine', vol = .05) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const SOUNDS = {
  key: () => tone(1400 + Math.random() * 400, 0, .025, 'square', .012),
  step: () => tone(90 + Math.random() * 30, 0, .07, 'triangle', .05),
  ok: () => [660, 880].forEach((f, i) => tone(f, i * .09, .16)),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3, 'triangle', .07)),
  alarm: () => [880, 620, 880, 620].forEach((f, i) => tone(f, i * .18, .17, 'sawtooth', .04)),
  use: () => tone(520, 0, .08, 'triangle'),
  buy: () => [990, 1320].forEach((f, i) => tone(f, i * .07, .12, 'square', .03)),
};
G.sfx = name => {
  if (muted) return;
  try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); SOUNDS[name](); } catch {}
};
const soundLabel = () => { $('sound').textContent = muted ? '🔇' : '🔊'; };
$('sound').onclick = () => { muted = !muted; try { localStorage.setItem('devops-quest-muted', muted ? '1' : '0'); } catch {} soundLabel(); G.sfx('ok'); };
soundLabel();
$('in').addEventListener('keydown', () => G.sfx('key'));

/* ---------- shop ---------- */
const SHOP = [['plant', '🪴 Desk plant', 100], ['lamp', '💡 Desk lamp', 150], ['mug', '🏅 Golden mug', 200], ['screen', '🖥️ Second monitor', 300], ['duck', '🦆 Debugging duck', 120], ['cat', '🐈 Desk kitten', 500], ['neon', '🌈 Neon desk strip', 400]];
function shop() {
  const own = office().items = office().items || [];
  G.ui.popup(`<h2>🛒 Desk shop</h2><p>You have <b>${G.S.xp} XP</b>. Upgrades appear on your desk.</p><div class="shop">${SHOP.map(([id, name, cost]) => `<button data-buy="${id}" ${own.includes(id) || G.S.xp < cost ? 'disabled' : ''}>${name}<small>${own.includes(id) ? 'owned' : cost + ' XP'}</small></button>`).join('')}</div>`, [['Close']]);
  document.querySelector('.shop').onclick = e => {
    const b = e.target.closest('[data-buy]');
    if (!b || b.disabled) return;
    const [id, , cost] = SHOP.find(s => s[0] === b.dataset.buy);
    G.S.xp -= cost; office().bonus = (office().bonus || 0) - cost; own.push(id);
    G.sfx('buy'); G.ui.render(); G.ui.save(); shop();
  };
}
$('shop').onclick = shop;

/* ---------- character creator ---------- */
const SHIRTS = ['#7c6cff', '#e11d48', '#0891b2', '#16a34a', '#ea580c', '#334155'];
const HAIR = ['#4a2c14', '#111111', '#d97706', '#fde68a', '#b91c1c', '#6b21a8'];
const SKIN = ['#f6cfae', '#eab58c', '#c68a5e', '#8d5a3a'];
const STYLES = ['short', 'long', 'spiky', 'cap'];
function creator() {
  const me = office().me || { name: '', shirt: SHIRTS[0], hair: HAIR[0], skin: SKIN[1], style: 'short' };
  const row = (label, key, list, swatch) => `<div class="pick"><span>${label}</span>${list.map(v => `<button data-k="${key}" data-v="${v}" class="${me[key] === v ? 'on' : ''}" ${swatch ? `style="background:${v}" aria-label="${label} ${v}"` : ''}>${swatch ? '' : v}</button>`).join('')}</div>`;
  G.ui.popup(`<h2>🧍 Your character</h2><input id="me-name" maxlength="14" placeholder="Your name" value="${esc(me.name)}">${row('Shirt', 'shirt', SHIRTS, true)}${row('Hair', 'hair', HAIR, true)}${row('Skin', 'skin', SKIN, true)}${row('Style', 'style', STYLES)}`,
    [['Cancel'], ['Save', () => { me.name = $('me-name').value.trim(); office().me = me; G.ui.render(); G.ui.save(); }, true]]);
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    me[b.dataset.k] = b.dataset.v;
    document.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b));
  });
}
$('me').onclick = creator;

/* ---------- promotion scene, then the stand-up ---------- */
function standup() {
  const prev = G.LEVELS[G.S.level - 1], cards = prev && G.recall.cards().filter(c => c.topic === prev);
  if (!cards?.length) return;
  const c = cards[Math.random() * cards.length | 0];
  const wrong = G.recall.cards().filter(x => x.answer !== c.answer).map(x => x.answer).sort(() => Math.random() - .5).slice(0, 2);
  G.ui.popup(`<h2>🗣️ Morning stand-up</h2><p>Emma: "About yesterday's ${esc(prev.topic)}. ${esc(c.q)} Which command?"</p>`,
    [c.answer, ...wrong].sort(() => Math.random() - .5).map(a => [a, () => {
      const ok = a === c.answer;
      if (ok) { G.S.xp += 15; office().bonus = (office().bonus || 0) + 15; G.sfx('ok'); G.ui.render(); G.ui.save(); }
      G.ui.popup(ok ? '<h2>👏 +15 XP</h2><p>The team nods.</p>' : `<h2>Almost</h2><p>It was <code>${esc(c.answer)}</code></p>`, [['Start the day', null, true]]);
    }]));
}
G.promote = function () {
  const L = G.LEVELS[G.S.level], rank = G.RANKS[Math.min(G.S.level, G.RANKS.length - 1)];
  const team = ['Emma', 'James', 'Olivia', 'Jack', 'Sophie', 'William'].map(G.office.portraitFor).join('');
  const d = document.createElement('div');
  d.className = 'promo';
  d.innerHTML = `<div class="rays"></div><p>PROMOTED</p><h1>${esc(rank)}</h1><div class="team">${team}</div><p>${L ? `Day ${G.S.level + 1} · ${L.icon} ${esc(L.topic)}` : 'You made it.'}</p><button class="primary">Continue</button>`;
  document.body.appendChild(d);
  G.sfx('level'); G.ui.confetti();
  d.querySelector('button').onclick = () => { d.remove(); standup(); };
};

/* ---------- office notch ---------- */
setInterval(() => {
  const inOffice = !$('office').hidden;
  document.body.classList.toggle('in-office', inOffice);
  if (!inOffice) return;
  const L = G.LEVELS[G.S.level], next = L && L.tasks.find((_, i) => !G.S.done[L.id + i]);
  $('n-clock').textContent = $('clock').textContent.replace('📅 ', '');
  $('n-xp').textContent = `⭐ ${G.S.xp}`;
  $('n-rep').textContent = $('rep').textContent; $('n-rep').title = $('rep').title;
  $('n-task').textContent = next ? next[0] : 'Ticket done. Back to your desk!';
  $('n-task').title = $('n-task').textContent;
}, 300);
$('notch').onclick = e => { const id = e.target.closest('[data-proxy]')?.dataset.proxy; if (id) { e.target.blur(); $(id).click(); } };
})();
