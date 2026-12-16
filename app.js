import { firebaseConfig } from './firebase-config.js?v=2';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const key = n => n.trim().toLowerCase().replace(/\s+/g, ' ');
const status = m => { $('status').textContent = m || ''; };

let fs = null, db = null;
let wishes = [];   // [{id, name, title, link, price, note, created}]
let me = '';
let editing = null;

try { me = localStorage.getItem('ss-name') || ''; } catch {}

// The family code lives only in the link (after the #), never in this repo.
// Without it the page shows nothing and the database can't be found.
let room = ((location.hash + ' ' + (new URLSearchParams(location.search).get('c') || '')).match(/[\w-]{20,}/) || [''])[0];
try {
  if (/^[\w-]{20,}$/.test(room)) localStorage.setItem('ss-room', room);
  else room = localStorage.getItem('ss-room') || '';
} catch {}
if (!/^[\w-]{20,}$/.test(room)) room = '';
const wishesCol = () => fs.collection(db, 'rooms', room, 'wishes');
const wishDoc = id => fs.doc(db, 'rooms', room, 'wishes', id);

// ---------- rendering ----------
const itemHtml = (w, mine) => `
  <li class="item">
    <div class="b">
      <div class="t">${esc(w.title)}</div>
      ${w.note ? `<div class="m">${esc(w.note)}</div>` : ''}
      ${safeUrl(w.link) ? `<div class="m"><a href="${esc(safeUrl(w.link))}" target="_blank" rel="noopener">View link</a></div>` : ''}
      ${mine ? `<div><button class="link" data-edit="${esc(w.id)}">Edit</button><button class="link" data-del="${esc(w.id)}">Remove</button></div>` : ''}
    </div>
    ${w.price ? `<span class="price">${esc(w.price)}</span>` : ''}
  </li>`;

function renderMe() {
  $('who').hidden = !!me;
  $('meBar').hidden = !me;
  $('f').hidden = !me;
  $('meName').textContent = me;
  const mine = me ? wishes.filter(w => key(w.name) === key(me)) : [];
  $('myItems').innerHTML = !me ? '' : mine.length
    ? mine.map(w => itemHtml(w, true)).join('')
    : '<li class="m" style="padding-top:14px;color:var(--mute)">Your list is empty. Add your first wish above.</li>';
}

function renderAll() {
  const q = $('q').value.trim().toLowerCase();
  const groups = new Map();
  for (const w of wishes) {
    const k = key(w.name);
    if (!groups.has(k)) groups.set(k, { name: w.name.trim(), items: [] });
    groups.get(k).items.push(w);
  }
  const shown = [...groups.entries()]
    .map(([k, g]) => {
      if (!q || g.name.toLowerCase().includes(q)) return { k, ...g };
      const items = g.items.filter(w => (w.title + ' ' + (w.note || '')).toLowerCase().includes(q));
      return items.length ? { k, ...g, items } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.k === key(me)) - (b.k === key(me)) || a.name.localeCompare(b.name));

  $('lists').innerHTML = shown.length
    ? shown.map(g => `
      <article class="person">
        <h3>${esc(g.k === key(me) ? g.name + ' (you)' : g.name)} <span>${g.items.length} ${g.items.length === 1 ? 'wish' : 'wishes'}</span></h3>
        <ul>${g.items.map(w => itemHtml(w, false)).join('')}</ul>
      </article>`).join('')
    : `<div class="empty">${q ? 'Nothing matches that search.' : 'No wishes yet. Be the first to add one!'}</div>`;
}

const render = () => { renderMe(); renderAll(); };

function resetForm() {
  editing = null;
  $('f').reset();
  $('saveBtn').textContent = 'Add to my list';
  $('cancelBtn').hidden = true;
}

// ---------- events ----------
$('who').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('myName').value.trim();
  if (!n) return;
  me = n;
  try { localStorage.setItem('ss-name', me); } catch {}
  render();
  $('wTitle').focus();
});

$('changeMe').addEventListener('click', () => {
  me = '';
  try { localStorage.removeItem('ss-name'); } catch {}
  resetForm();
  render();
  $('myName').focus();
});

$('f').addEventListener('submit', async e => {
  e.preventDefault();
  if (!db) { status("The site isn't connected to its database yet."); return; }
  const w = {
    name: me,
    title: $('wTitle').value.trim(),
    link: $('wLink').value.trim(),
    price: $('wPrice').value.trim(),
    note: $('wNote').value.trim()
  };
  if (!w.title) return;
  status('Saving…');
  const id = editing;
  resetForm();
  try {
    if (id) await fs.updateDoc(wishDoc(id), w);
    else await fs.addDoc(wishesCol(), { ...w, created: Date.now() });
    status('Saved ✓');
  } catch (err) {
    console.error(err);
    status("Couldn't save. Check your connection and try again.");
  }
});

$('cancelBtn').addEventListener('click', resetForm);
$('q').addEventListener('input', renderAll);

$('myItems').addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if (ed) {
    const w = wishes.find(x => x.id === ed.dataset.edit);
    if (!w) return;
    editing = w.id;
    $('wTitle').value = w.title; $('wLink').value = w.link || '';
    $('wPrice').value = w.price || ''; $('wNote').value = w.note || '';
    $('saveBtn').textContent = 'Save changes';
    $('cancelBtn').hidden = false;
    $('wTitle').focus();
  }
  if (del && db) {
    if (editing === del.dataset.del) resetForm();
    status('Removing…');
    try { await fs.deleteDoc(wishDoc(del.dataset.del)); status('Removed'); }
    catch (err) { console.error(err); status("Couldn't remove it. Try again."); }
  }
});

// ---------- database ----------
render();

if (!room) {
  document.querySelector('main').innerHTML = '<div class="empty" style="grid-column:1/-1">This page is private. Ask your family for the full link.</div>';
} else if (!firebaseConfig.projectId) {
  $('setup').hidden = false;
  $('lists').innerHTML = '<div class="empty">Waiting for the database to be connected.</div>';
} else {
  const V = '11.0.2';
  const [{ initializeApp }, firestore] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);
  fs = firestore;
  db = fs.getFirestore(initializeApp(firebaseConfig));
  const q = fs.query(wishesCol(), fs.orderBy('created'));
  fs.onSnapshot(q, snap => {
    wishes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, err => {
    console.error(err);
    $('lists').innerHTML = "<div class=\"empty\">Couldn't load the lists. Check the Firebase setup in README.md.</div>";
  });
}
