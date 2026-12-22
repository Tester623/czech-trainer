import { review, preview, knownCard, ivlLabel } from './fsrs.js';
import * as cz from './czech.js';

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];
const DAY = 86400000;
const DIA = ['á', 'č', 'ď', 'é', 'ě', 'í', 'ň', 'ó', 'ř', 'š', 'ť', 'ú', 'ů', 'ý', 'ž'];
const view = () => $('#view');

function weighted(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = Math.random() * total;
  for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; }
  return items[items.length - 1];
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
function capLike(form, model) {
  return model && model[0] !== model[0].toLowerCase() ? form[0].toUpperCase() + form.slice(1) : form;
}

// ---------- state ----------
const KEY = 'czech-trainer-v1';
const DEFAULTS = { newPerDay: 10, retention: 0.9, acad: 3, tts: true, caseMode: 'choice', prod: true, lazyLen: 15 };
let S = load();

function blank() {
  return { v: 1, cards: {}, settings: { ...DEFAULTS }, days: {}, caseStat: {}, caseTot: {}, caseMiss: [], valMiss: [], flags: {}, placed: false, created: Date.now() };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return { ...blank(), ...s, settings: { ...DEFAULTS, ...s.settings } };
  } catch { /* fresh start */ }
  return blank();
}
let saveTimer = null;
function save() {
  S.updated = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}
function flush() {
  clearTimeout(saveTimer); saveTimer = null;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Не удалось сохранить: ' + e.message); }
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

// Day starts at 4:00, like Anki.
function dayKey(t = Date.now()) {
  const d = new Date(t - 4 * 3600e3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dayEnd() {
  const d = new Date(Date.now() - 4 * 3600e3); d.setHours(0, 0, 0, 0);
  return d.getTime() + DAY + 4 * 3600e3;
}
function today() { return S.days[dayKey()] ||= { sec: 0, rev: 0, nw: 0, np: 0, ok: 0, n: 0 }; }

// Practice time: count gaps between taps shorter than 90 s.
let lastAct = 0;
function activity() {
  const now = Date.now();
  if (lastAct && now - lastAct < 90000) {
    const t = today(), dt = (now - lastAct) / 1000;
    t.sec += dt;
    const part = practicePart();
    if (part) t[part] = (t[part] || 0) + dt;
    save();
  }
  lastAct = now;
}
// what the time goes to in Life XP: w — words, c — cases
function practicePart() {
  const r = route.split('/')[0];
  if (r === 'cases') return 'c';
  if (r === 'lazy') return qs && qs.cur && qs.cur.t !== 'word' ? 'c' : 'w';
  if (r === 'ref') return refTab === 'dict' || refTab === 'phr' ? 'w' : 'c';
  if (['words', 'placement', 'sweep', 'word'].includes(r)) return 'w';
  return null;
}
document.addEventListener('pointerdown', activity, true);
document.addEventListener('keydown', activity, true);

// ---------- data ----------
let W = [], SENT = [], CLOZE = [], PHR = [], PAIRS = [], VAL = [];
let byWord = new Map(), verbIds = [];
let byRank = [], rankPos = [], acadIds = [], nounPool = [], adjPool = [], clozeByCase = {};

async function loadData() {
  const get = n => fetch('data/' + n).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); });
  [W, SENT, CLOZE, PHR, PAIRS, VAL] = await Promise.all(['words.json', 'sentences.json', 'cloze.json', 'phrases.json', 'pairs.json', 'valency.json'].map(get));
  for (const w of W) if (!byWord.has(w.w)) byWord.set(w.w, w);
  verbIds = W.filter(w => w.p === 'verb' && w.f && w.f.length === 8 && w.f.slice(0, 7).every(Boolean)).map(w => w.id);
  byRank = W.map(w => w.id).sort((a, b) => W[a].r - W[b].r);
  byRank.forEach((id, i) => { rankPos[id] = i; });
  acadIds = byRank.filter(i => W[i].tp);
  nounPool = W.filter(w => w.p === 'noun' && w.f && w.v && cz.genderKey(w.g) && !cz.pluralOnly(w) && rankPos[w.id] < 4500
    && w.f.every((x, i) => x || i === 4 || i === 11)).map(w => w.id);
  adjPool = W.filter(w => w.p === 'adj' && w.a && rankPos[w.id] < 3500).map(w => w.id);
  const nounOk = new Set(W.filter(w => w.p === 'noun' && w.f && w.v && cz.genderKey(w.g) && !cz.pluralOnly(w)).map(w => w.id));
  PAIRS = PAIRS.filter(([a, n]) => W[a].a && nounOk.has(n));
  CLOZE.forEach((c, i) => { for (const k of c.c) (clozeByCase[k] ||= []).push(i); });
  // mistakes point at exercise numbers: after the exercise set changes they are meaningless
  const sig = CLOZE.length + ':' + SENT.length;
  if (S.clozeSig !== sig) { S.caseMiss = []; S.clozeSig = sig; save(); }
}

// ---------- word info rendering ----------
function posLabel(w) {
  const bits = [cz.POS[w.p] || w.p];
  if (w.p === 'noun' && w.g) bits.push(cz.GENDER[w.g] || w.g);
  if (w.p === 'verb' && w.asp) bits.push(cz.ASPECT[w.asp]);
  return bits.join(', ');
}
function grammarLine(w) {
  if (w.p === 'noun' && w.f) {
    const g = w.f[1].split('/')[0], pl = w.f[7].split('/')[0];
    return `2. p. <b>${esc(g)}</b>` + (pl && !cz.pluralOnly(w) ? ` · мн. <b>${esc(pl)}</b>` : '') + (w.v ? ` · vzor <i>${esc(w.v)}</i>` : '');
  }
  if (w.p === 'verb') {
    const out = [];
    if (w.f) {
      if (w.f[0]) out.push(`já <b>${esc(w.f[0])}</b>`);
      if (w.f[5]) out.push(`oni <b>${esc(w.f[5])}</b>`);
      if (w.f[6]) out.push(`прош. <b>${esc(w.f[6])}</b>`);
    }
    if (w.pair) out.push(`пара: <b>${esc(w.pair.join(', '))}</b>`);
    return out.join(' · ');
  }
  if (w.p === 'adj' && w.a) return w.a === 'h' ? 'твёрдый тип (как mladý)' : 'мягкий тип (как jarní)';
  return '';
}
function highlight(text, w) {
  const stem = w.w.length > 4 ? w.w.slice(0, w.w.length - 2) : w.w;
  return esc(text).replace(/[^\s.,!?;:„“"()]+/g, t => t.toLowerCase().startsWith(stem.toLowerCase()) ? `<mark>${t}</mark>` : t);
}
function exampleHtml(w, n = 1) {
  return (w.ex || []).slice(0, n).map(i => {
    const [c, r] = SENT[i];
    return `<div class="ex">${highlight(c, w)}${r ? `<div class="ru">${esc(r)}</div>` : ''}</div>`;
  }).join('');
}
const CASE_ROWS = [1, 2, 3, 4, 5, 6, 7];
function nounTable(w) {
  if (!w.f) return '';
  const pl = !cz.pluralOnly(w);
  return `<table><tr><th></th><th>ед. ч.</th>${pl ? '<th>мн. ч.</th>' : ''}</tr>` + CASE_ROWS.map(c =>
    `<tr><td class="num">${c}.</td><td>${esc(w.f[c - 1].replace(/\//g, ' / '))}</td>${pl ? `<td>${esc(w.f[c + 6].replace(/\//g, ' / '))}</td>` : ''}</tr>`).join('') + '</table>';
}
function adjTable(w) {
  const gks = [['Ma', 'м. одуш.'], ['Mi', 'м. неод.'], ['F', 'ж.'], ['N', 'ср.']];
  const block = num => `<table><tr><th></th>${gks.map(g => `<th>${g[1]}</th>`).join('')}</tr>` +
    [1, 2, 3, 4, 6, 7].map(c => `<tr><td class="num">${c}.</td>${gks.map(g => `<td>${esc(cz.adjForm(w, c, num, g[0]))}</td>`).join('')}</tr>`).join('') + '</table>';
  return `<h3>Единственное число</h3>${block('s')}<h3>Множественное число</h3>${block('p')}`;
}
function verbTable(w) {
  if (!w.f) return '';
  const f = w.f;
  const fut = w.asp === 'pf' ? ' (буд.)' : '';
  return `<table><tr><th></th><th>ед. ч.${fut}</th><th>мн. ч.${fut}</th></tr>
    <tr><td class="num">1</td><td>${esc(f[0])}</td><td>${esc(f[3])}</td></tr>
    <tr><td class="num">2</td><td>${esc(f[1])}</td><td>${esc(f[4])}</td></tr>
    <tr><td class="num">3</td><td>${esc(f[2])}</td><td>${esc(f[5])}</td></tr></table>
    <p class="small">прошедшее: <b>${esc(f[6] || '—')}</b> · повелит.: <b>${esc(f[7] || '—')}</b></p>`;
}
function formsTable(w) {
  if (w.p === 'noun') return nounTable(w);
  if (w.p === 'adj' && w.a) return adjTable(w);
  if (w.p === 'verb') return verbTable(w);
  return '';
}
function speak(text) {
  if (!('speechSynthesis' in window)) return toast('Озвучка не поддерживается');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'cs-CZ';
  const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('cs'));
  if (v) u.voice = v;
  u.rate = 0.95;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const speakBtn = text => S.settings.tts ? `<button class="speak" data-act="speak" data-t="${esc(text)}" aria-label="Произнести">🔊</button>` : '';

// ---------- word study (flash cards) ----------
let ws = null;

function pickNewIds(n, offset) {
  const ids = [], used = new Set();
  const acad = S.settings.acad;
  for (let i = 0; i < n; i++) {
    const useAcad = acad > 0 && (offset + i) % acad === acad - 1;
    let id = null;
    for (const list of useAcad ? [acadIds, byRank] : [byRank]) {
      id = list.find(x => !S.cards['r' + x] && !used.has(x));
      if (id != null) break;
    }
    if (id == null) break;
    used.add(id); ids.push(id);
  }
  return ids;
}
function dueKeys() {
  const now = Date.now(), end = dayEnd();
  return Object.entries(S.cards)
    .filter(([, c]) => c.s !== undefined && c.due <= (c.st === 0 ? now + 15 * 60e3 : end))
    .sort((a, b) => a[1].due - b[1].due).map(([k]) => k);
}
function waitingNew() {   // cards added by hand from the dictionary, not yet studied
  return Object.entries(S.cards).filter(([, c]) => c.s === undefined).map(([k]) => k);
}
function newLeft() { const t = today(); return Math.max(0, S.settings.newPerDay + (t.extra || 0) - t.nw); }
const CONTENT = new Set(['noun', 'verb', 'adj', 'adv']);
function prodCandidates(limit) {
  if (!S.settings.prod || limit <= 0) return [];
  const out = [];
  for (const id of byRank) {
    if (out.length >= limit) break;
    const c = S.cards['r' + id];
    if (c && c.st === 1 && c.s >= 5 && !c.known && !S.cards['p' + id] && CONTENT.has(W[id].p)) out.push('p' + id);
  }
  // words marked as known: practise production for the most frequent ones too, slowly
  for (const id of byRank) {
    if (out.length >= limit) break;
    const c = S.cards['r' + id];
    if (c && c.known && !S.cards['p' + id] && rankPos[id] >= 300 && rankPos[id] < 3000 && CONTENT.has(W[id].p)) out.push('p' + id);
  }
  return out;
}
function startWords() {
  const t = today();
  const due = dueKeys();
  const manual = waitingNew();
  const news = [...manual, ...pickNewIds(Math.max(0, newLeft() - manual.length), t.nw).map(id => 'r' + id)];
  const prods = prodCandidates(Math.max(0, Math.ceil(S.settings.newPerDay / 2) - (t.np || 0)));
  const fresh = [...news, ...prods];
  const q = [];
  let i = 0, j = 0;
  while (i < due.length || j < fresh.length) {        // 3 reviews, then 1 new
    for (let k = 0; k < 3 && i < due.length; k++) q.push({ key: due[i++] });
    if (j < fresh.length) q.push({ key: fresh[j++], isNew: true });
  }
  ws = { q, i: 0, shown: false, n: 0, again: 0, hist: [], started: Date.now() };
}
function wordOf(key) { return W[+key.slice(1)]; }

function renderWords() {
  if (!ws) startWords();
  if (ws.i >= ws.q.length) return renderWordsDone();
  const item = ws.q[ws.i];
  const w = wordOf(item.key);
  const prod = item.key[0] === 'p';
  const card = S.cards[item.key];
  const isNew = !card || card.s === undefined;
  const left = ws.q.length - ws.i;
  let h = `<div class="sess-top"><button class="icon-btn" data-act="go" data-to="home" aria-label="Выйти">✕</button>
    <div class="progress"><i style="width:${Math.round(100 * ws.i / ws.q.length)}%"></i></div><span>${left}</span>
    ${ws.hist.length ? '<button class="icon-btn" data-act="undo" aria-label="Отменить">↶</button>' : ''}</div>`;
  h += `<div class="card flash"><div class="front">`;
  h += `<div class="small muted">${prod ? 'Как по-чешски?' : 'Что значит?'}${isNew ? '<span class="tag new">новое</span>' : ''}</div>`;
  if (prod) {
    h += `<div class="word ru">${esc(w.ru)}</div><div class="meta">${esc(posLabel(w))}</div>`;
  } else {
    h += `<div class="word">${esc(w.w)}${speakBtn(w.w)}</div><div class="meta">${esc(posLabel(w))}${w.tp ? `<span class="tag">${esc(w.tp)}</span>` : ''}</div>`;
  }
  h += `</div>`;
  if (!ws.shown) {
    h += isNew && !prod
      ? `<div class="reveal two"><button data-act="known">Уже знаю</button><button class="btn-primary" data-act="show">Показать</button></div>`
      : `<div class="reveal"><button class="btn-primary" data-act="show">Показать <kbd>␣</kbd></button></div>`;
  } else {
    h += `<div class="back">`;
    if (prod) h += `<div class="tr">${esc(w.w)}${speakBtn(w.w)}</div>`;
    else h += `<div class="tr">${esc(w.ru)}</div>`;
    if (w.en) h += `<div class="en">${esc(w.en)}</div>`;
    h += flagBtn(w.id);
    const g = grammarLine(w);
    if (g) h += `<div class="gram">${g}</div>`;
    h += exampleHtml(w);
    if (formsTable(w)) h += `<details><summary>Все формы</summary><div>${formsTable(w)}</div></details>`;
    h += `</div>`;
    const iv = preview(card && card.s !== undefined ? card : {}, Date.now(), S.settings.retention);
    const names = ['Снова', 'Трудно', 'Хорошо', 'Легко'];
    h += `<div class="grades">${names.map((n, k) => `<button class="g${k + 1}" data-act="grade" data-g="${k + 1}">${n}<small>${ivlLabel(iv[k])}</small></button>`).join('')}</div>`;
  }
  h += `</div>`;
  view().innerHTML = h;
}
function renderWordsDone() {
  const t = today();
  const mins = Math.round((Date.now() - ws.started) / 60000);
  view().innerHTML = `<div class="result"><div class="big">✓</div><h1>На сегодня всё</h1>
    <p class="muted">${ws.n} карточек за ${mins || '<1'} мин${ws.again ? ` · ошибок: ${ws.again}` : ''}<br>Новых сегодня: ${t.nw}</p></div>
    <button class="btn-primary btn-wide" data-act="more-new">Ещё 5 новых слов</button>
    <button class="btn-wide" data-act="go" data-to="lazy">Закрепить в режиме «Лень»</button>
    <button class="btn-wide" data-act="go" data-to="home">На главную</button>`;
}
function gradeWord(g) {
  const item = ws.q[ws.i];
  const prev = S.cards[item.key];
  const wasNew = !prev || prev.s === undefined;
  const t = today();
  ws.hist.push({ i: ws.i, key: item.key, prev: prev ? { ...prev } : undefined, wasNew, qlen: ws.q.length, again: g === 1 });
  S.cards[item.key] = review(wasNew ? {} : prev, g, Date.now(), S.settings.retention);
  t.rev++; ws.n++;
  if (wasNew) { if (item.key[0] === 'r') t.nw++; else t.np = (t.np || 0) + 1; }
  if (g === 1) {
    ws.again++;
    ws.q.splice(Math.min(ws.q.length, ws.i + 5), 0, { key: item.key });
  }
  ws.i++; ws.shown = false;
  save(); render();
}
function markKnown() {
  const item = ws.q[ws.i];
  const prev = S.cards[item.key];
  S.cards[item.key] = knownCard(Date.now(), 45 + rnd(60));
  // keep the daily new-word count: put the next new word in place of the known one
  const next = pickNewIds(1, today().nw).map(id => 'r' + id).find(k => !ws.q.some(x => x.key === k));
  if (next) ws.q.splice(ws.i + 1, 0, { key: next, isNew: true });
  ws.hist.push({ i: ws.i, key: item.key, prev: prev ? { ...prev } : undefined, known: true, inserted: !!next });
  ws.i++; ws.shown = false; save(); render();
}
function undoWord() {
  const h = ws.hist.pop();
  if (!h) return;
  if (h.prev) S.cards[h.key] = h.prev; else delete S.cards[h.key];
  const t = today();
  if (h.known) {
    if (h.inserted) ws.q.splice(h.i + 1, 1);
  } else {
    t.rev = Math.max(0, t.rev - 1); ws.n = Math.max(0, ws.n - 1);
    if (h.wasNew) { if (h.key[0] === 'r') t.nw = Math.max(0, t.nw - 1); else t.np = Math.max(0, (t.np || 0) - 1); }
    if (h.again) {
      const j = ws.q.findIndex((x, k) => k > h.i && x.key === h.key);
      if (j > 0) ws.q.splice(j, 1);
      ws.again--;
    }
  }
  ws.i = h.i; ws.shown = !h.known;
  save(); render();
}

// ---------- quiz engine (lazy mode, cases, placement) ----------
let qs = null;
const LAZY_MIX = [['word', 0.45], ['cloze', 0.25], ['prep', 0.08], ['gov', 0.12], ['verb', 0.1]];

function learnedIds() {
  return Object.keys(S.cards).filter(k => k[0] === 'r' && S.cards[k].s !== undefined).map(k => +k.slice(1));
}
function distractors(w, n, field) {
  const seen = new Set([w.ru, w.w]);
  const out = [];
  const center = rankPos[w.id];
  for (let tries = 0; tries < 300 && out.length < n; tries++) {
    const span = tries < 150 ? 600 : 3000;
    const j = byRank[Math.max(0, Math.min(byRank.length - 1, center + rnd(span) - span / 2))];
    const x = W[j];
    if ((tries < 200 && x.p !== w.p) || seen.has(x.ru) || seen.has(x.w)) continue;
    seen.add(x.ru); seen.add(x.w); out.push(x[field]);
  }
  return out;
}
function choiceItem(base, answer, wrong) {
  const options = shuffle([answer, ...wrong.slice(0, 3)]);
  return { ...base, options, correct: options.indexOf(answer) };
}

function genWord() {
  const now = Date.now();
  const ids = learnedIds();
  const due = ids.filter(id => S.cards['r' + id].due <= now);
  let id;
  if (due.length && Math.random() < 0.7) id = pick(due);
  else if (ids.length >= 30) id = pick(ids);
  else id = byRank[rnd(1200)];
  if (qs.recent.has('w' + id)) id = byRank[rnd(2000)];
  qs.recent.add('w' + id);
  const w = W[id];
  const card = S.cards['r' + id];
  const dir = card && card.st === 1 && Math.random() < 0.35 ? 'ru' : 'cs';
  const field = dir === 'cs' ? 'ru' : 'w';
  return choiceItem({ t: 'word', id, dir }, w[field], distractors(w, 3, field));
}

function caseWeights(cases) {
  return cases.map(c => {
    const st = S.caseStat[c];
    const acc = st && st.n >= 3 ? st.ok / st.n : 0.6;
    return 0.35 + (1 - acc) * 1.65;
  });
}
function nounAltSet(w, form) {
  const low = form.toLowerCase();
  const out = new Set([low]);
  if (w.f) for (const cell of w.f) { const v = cell.split('/'); if (v.includes(low)) v.forEach(x => out.add(x)); }
  return out;
}
function clozeOptions(cl, ans) {
  const w = W[cl.w];
  const low = ans.toLowerCase();
  let first = [], rest = [];
  let exclude = new Set([low]);
  if (w.p === 'noun' && w.f) {
    exclude = nounAltSet(w, ans);
    const sg = w.f.slice(0, 7).flatMap(x => x.split('/')), pl = w.f.slice(7).flatMap(x => x.split('/'));
    if (cl.n === 's') { first = sg; rest = pl; } else if (cl.n === 'p') { first = pl; rest = sg; } else first = sg.concat(pl);
  } else if (w.p === 'adj' && w.a) {
    const forms = num => [1, 2, 3, 4, 6, 7].flatMap(c => ['Ma', 'Mi', 'F', 'N'].map(g => cz.adjForm(w, c, num, g)));
    if (cl.n === 'p') { first = forms('p'); rest = forms('s'); } else { first = forms('s'); rest = forms('p'); }
  } else first = cl.o || [];
  const clean = a => shuffle(uniq(a.filter(x => x && !exclude.has(x.toLowerCase()))));
  first = clean(first); rest = clean(rest).filter(x => !first.includes(x));
  return { wrong: [...first, ...rest].slice(0, 3).map(x => capLike(x, ans)), accept: exclude };
}
function genCloze(focus) {
  const now = Date.now();
  let k = null;
  const miss = S.caseMiss.find(m => m.due <= now && !qs.recent.has('c' + m.k) && (!focus || CLOZE[m.k].c.includes(focus)));
  if (miss && Math.random() < 0.6) k = miss.k;
  else {
    const c = focus || weighted([2, 3, 4, 6, 7], caseWeights([2, 3, 4, 6, 7]));
    const list = clozePool(c);
    for (let t = 0; t < 40; t++) {
      const x = pick(list);
      if (qs.recent.has('c' + x)) continue;
      k = x;
      if (CLOZE[x].c.length === 1) break;
    }
    if (k == null) k = pick(list);           // everything was used recently: allow a repeat
  }
  qs.recent.add('c' + k);
  const cl = CLOZE[k];
  const [sent, ru] = SENT[cl.s];
  const ans = sent.slice(cl.a, cl.b);
  const { wrong, accept } = clozeOptions(cl, ans);
  return choiceItem({ t: 'cloze', k, sent, ru, ans, accept, cases: cl.c, w: cl.w, prep: cl.p }, ans, wrong);
}
function genPrep(focus) {
  let list = cz.PREP_Q;
  if (focus) list = list.filter(x => x[1] === focus);
  const [p, c, ctx] = pick(list);
  const label = n => `${n}. pád — ${cz.CASES[n].cz}`;
  const wrong = shuffle([2, 3, 4, 6, 7].filter(x => x !== c)).map(label);
  return choiceItem({ t: 'prep', p, ctx, cases: [c] }, label(c), wrong);
}
function genCons(focus) {
  let list = cz.CONSTRUCT;
  if (focus) list = list.filter(x => x.c === focus);
  if (!list.length) list = cz.CONSTRUCT;
  const it = weighted(list, caseWeights(list.map(x => x.c)));
  for (let t = 0; t < 30; t++) {
    // mostly real combinations seen in sentences (nový dům), sometimes random ones
    const [aId, nId] = pick(pairPool());
    const noun = W[nId], adj = W[aId];
    const num = it.pl ? 'p' : (Math.random() < 0.25 ? 'p' : 's');
    const gk = cz.genderKey(noun.g);
    const make = (c, variant) => {
      const a = cz.adjForm(adj, c, num, gk);
      const cell = noun.f[(c - 1) + (num === 'p' ? 7 : 0)] || '';
      const n = variant ? cell.split('/') : [cell.split('/')[0]];
      return n.filter(Boolean).map(x => `${cz.vocalize(it.p, a)} ${a} ${x}`);
    };
    const ans = make(it.c)[0];
    if (!ans) continue;
    const accept = new Set(make(it.c, true).map(s => s.toLowerCase()));
    for (const s of [...accept]) accept.add(s.replace(/^(\S+)/, it.p));
    const wrong = shuffle(uniq([2, 3, 4, 6, 7, 1].filter(c => c !== it.c).flatMap(c => make(c)).filter(s => !accept.has(s.toLowerCase()))));
    if (wrong.length < 3) continue;
    const ruN = noun.ru.split(/[,;(]/)[0].trim(), ruA = adj.ru.split(/[,;(]/)[0].trim();
    return choiceItem({ t: 'cons', p: it.p, hint: it.hint, num, adj: adj.id, noun: noun.id, ans, accept, cases: [it.c], ruHint: `${ruA} + ${ruN}` }, ans, wrong);
  }
  return genCloze(focus);
}
function genTable(focus) {
  const known = new Set(learnedIds());
  let pool = nounPool.filter(id => known.has(id));
  if (pool.length < 30) pool = nounPool.filter(id => rankPos[id] < 2500);
  const w = W[pick(pool)];
  const cells = [1, 2, 3, 5, 6, 8, 9, 10, 12, 13];   // never nominative sg or vocative
  let hide = shuffle(cells.slice()).slice(0, 5);
  if (focus) hide = uniq([focus - 1, focus + 6, ...hide]).slice(0, 5);
  return { t: 'table', w: w.id, hide: hide.sort((a, b) => a - b), cases: [], typed: true };
}

// ---------- government: verbs, adjectives, nouns and bookish phrases with their case ----------
const valKey = v => v[0] + '|' + v[1];
const govCase = g => +(g.match(/\+(\d)/) || [])[1] || 0;
const govClean = g => g.replace(/\s*\(.*\)/, '');
const govLabel = g => { const m = govClean(g).match(/^(?:(\S+) )?\+(\d)$/); return m ? (m[1] ? `${m[1]} + ${m[2]}. pád` : `${m[2]}. pád`) : g; };
function genGov(focus) {
  const now = Date.now();
  let list = VAL.map((_, i) => i);
  if (focus) { const f = list.filter(i => govCase(VAL[i][1]) === focus); if (f.length) list = f; }
  const inList = new Set(list.map(i => valKey(VAL[i])));
  const idx = new Map(VAL.map((v, i) => [valKey(v), i]));
  let k = null;
  const miss = S.valMiss.find(m => m.due <= now && inList.has(m.key) && !qs.recent.has('v' + m.key));
  if (miss && Math.random() < 0.6) k = idx.get(miss.key);
  else {
    for (let t = 0; t < 30 && k == null; t++) { const x = pick(list); if (!qs.recent.has('v' + valKey(VAL[x]))) k = x; }
    if (k == null) k = pick(list);
  }
  const v = VAL[k], [head, gov, ru, before, after, opts] = v, key = valKey(v);
  qs.recent.add('v' + key);
  const c = govCase(gov);
  const base = { t: 'gov', key, head, gov, ru, before, after, full: before + opts[0] + after, cases: c ? [c] : [] };
  if (Math.random() < 0.4) {
    // "which case does it take?" — distractors share the preposition or the case
    const own = new Set(VAL.filter(x => x[0] === head).map(x => govClean(x[1])));
    const parts = g => (govClean(g).match(/^(?:(\S+) )?\+(\d)$/) || []).slice(1);
    const [p0, c0] = parts(gov);
    const score = g => { const [p, cc] = parts(g); return (p === p0 ? 2 : 0) + (cc === c0 ? 1 : 0) + Math.random(); };
    const wrong = uniq(VAL.map(x => govClean(x[1]))).filter(g => !own.has(g)).sort((a, b) => score(b) - score(a)).slice(0, 3);
    const ans = govLabel(gov);
    return choiceItem({ ...base, mode: 'which', ans, choiceOnly: true }, ans, wrong.map(govLabel));
  }
  const ans = opts[0];
  return choiceItem({ ...base, mode: 'fill', ans, accept: new Set([ans.toLowerCase()]) }, ans, opts.slice(1));
}

// ---------- verbs: aspect pairs, present by person, past, future ----------
const PERS = ['já', 'ty', 'on / ona', 'my', 'vy', 'oni'];
const BUDU = ['budu', 'budeš', 'bude', 'budeme', 'budete', 'budou'];
const firstRu = w => w.ru.split(/[;,(]/)[0].trim();
function verbPool() {
  const cache = qs.pools ||= {};
  if (cache.verbs) return cache.verbs;
  const impersonal = new Set(['dařit', 'záležet', 'pršet', 'sněžit', 'stýskat', 'mrzet', 'zachtít', 'ulevit', 'zbýt', 'zbývat', 'chybět', 'jednat']);
  let pool = verbIds.filter(id => !impersonal.has(W[id].w) && (familiar(id) || rankPos[id] < 1500));
  if (pool.length < 60) pool = verbIds.filter(id => !impersonal.has(W[id].w) && rankPos[id] < 2500);
  return cache.verbs = pool;
}
// spoken -u/-ou next to bookish -i/-í: píši/píšu, pijí/pijou
function personForms(w, i) {
  const out = w.f[i].split('/');
  const f0 = w.f[0].split('/')[0];
  if (/[šžjčřť]i$/.test(f0) && /e$/.test(w.f[2])) {
    if (i === 0) out.push(f0.slice(0, -1) + 'u');
    if (i === 5) out.push(...out.filter(x => x.endsWith('í')).map(x => x.slice(0, -1) + 'ou'));
  }
  return uniq(out);
}
function pastForms(w) {
  const m = w.f[6].split('/')[0];
  const stem = m.endsWith('šel') ? m.slice(0, -2) + 'l' : m;    // šel → šla, šli
  return [['on', m], ['ona', stem + 'a'], ['já (муж.)', m + ' jsem'], ['ty (муж.)', m + ' jsi'], ['my', stem + 'i jsme'], ['oni', stem + 'i']];
}
function verbItem(w, kind) {
  const asp = w.asp === 'pf' ? 'сов.' : w.asp === 'impf' ? 'несов.' : '';
  const base = { t: 'verb', kind, id: w.id, cases: [] };
  const done = (prompt, hint, accept, wrong, note) => {
    accept = uniq(accept);
    wrong = uniq(wrong).filter(x => x && !accept.includes(x.toLowerCase()));
    if (wrong.length < 3) return null;
    const ans = accept[0];
    return choiceItem({ ...base, prompt, hint, ans, accept: new Set(accept.map(x => x.toLowerCase())), note }, ans, shuffle(wrong));
  };
  if (kind === 'conj') {
    const i = rnd(6);
    const acc = personForms(w, i);
    const others = [0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => w.f[j].split('/')[0]);
    const note = w.asp === 'pf' ? 'у совершенного вида эта форма — будущее время' : 'настоящее время';
    return done(`${PERS[i]} + ${w.w}`, `${firstRu(w)} · ${asp} · ${w.asp === 'pf' ? 'будущее' : 'настоящее'}`, acc, [...others, w.f[7]], note);
  }
  if (kind === 'past') {
    const forms = pastForms(w);
    const i = rnd(forms.length);
    const wrong = forms.filter((_, j) => j !== i).map(x => x[1]);
    return done(`${forms[i][0]} + ${w.w}`, `${firstRu(w)} · прошедшее время`, [forms[i][1]], shuffle(wrong).concat(w.f[2]), 'прошедшее: -l/-la/-li + jsem, jsi, jsme, jste (в 3-м лице без связки)');
  }
  if (kind === 'asp') {
    if (w.asp !== 'pf' && w.asp !== 'impf') return null;
    const pair = (w.pair || []).map(x => byWord.get(x)).filter(x => x && x.p === 'verb');
    if (!pair.length) return null;
    const ans = pair[0];
    const skip = new Set([w.w, ...(w.pair || [])]);
    const tail = ans.w.slice(-4);
    const want = w.asp === 'pf' ? 'impf' : 'pf';
    const near = verbIds.map(id => W[id]).filter(x => !skip.has(x.w) && x.asp === want);
    const similar = shuffle(near.filter(x => x.w.endsWith(tail) || (w.w.length > 4 && x.w.endsWith(w.w.slice(-5))))).map(x => x.w);
    const close = shuffle(near.filter(x => Math.abs(rankPos[x.id] - rankPos[w.id]) < 400)).map(x => x.w);
    const other = want === 'pf' ? 'совершенный' : 'несовершенный';
    return done(`${w.w} → ?`, `${firstRu(w)} · ${asp} вид → ${other}`, pair.map(x => x.w), [...similar.slice(0, 2), ...close],
      `пара: ${w.w} (${asp}) — ${pair.map(x => x.w).join(', ')}`);
  }
  if (kind === 'fut') {
    const i = rnd(6);
    if (w.asp === 'pf') {
      return done(`${PERS[i]} + ${w.w}`, `${firstRu(w)} · будущее время (сов. вид)`, personForms(w, i),
        [`${BUDU[i]} ${w.w}`, w.f[6].split('/')[0], ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => w.f[j].split('/')[0])],
        'совершенный вид: будущее = формы «настоящего» (udělám). «budu udělat» — ошибка');
    }
    if (w.asp !== 'impf') return null;
    const pf = (w.pair || []).map(x => byWord.get(x)).find(x => x && x.p === 'verb');
    const wrong = [w.f[i].split('/')[0], ...(pf ? [`${BUDU[i]} ${pf.w}`] : []), ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => `${BUDU[j]} ${w.w}`)];
    return done(`${PERS[i]} + ${w.w}`, `${firstRu(w)} · будущее время (несов. вид)`, [`${BUDU[i]} ${w.w}`], wrong.slice(0, 2).concat(shuffle(wrong.slice(2))),
      'несовершенный вид: будущее = budu, budeš… + инфинитив');
  }
  return null;
}
function genVerb() {
  for (let t = 0; t < 40; t++) {
    const id = pick(verbPool());
    if (qs.recent.has('vb' + id) && t < 30) continue;
    const it = verbItem(W[id], weighted(['conj', 'past', 'asp', 'fut'], [0.3, 0.2, 0.3, 0.2]));
    if (it) { qs.recent.add('vb' + id); return it; }
  }
  return genGov();
}

const GEN = { word: genWord, cloze: genCloze, prep: genPrep, cons: genCons, table: genTable, gov: genGov, verb: genVerb };
const isTyped = q => qs.typed && !!q.accept && !q.choiceOnly && q.t !== 'prep' && q.t !== 'word';

// Exercises use only words the user studies or very frequent ones, in sentences without rare words.
const familiar = id => !!S.cards['r' + id];
function clozePool(c) {
  const cache = qs.pools ||= {};
  if (cache['c' + c]) return cache['c' + c];
  const all = clozeByCase[c] || [];
  const hand = all.filter(i => CLOZE[i].m);               // hand-written sentences: always in, counted twice
  const tat = all.filter(i => !CLOZE[i].m);
  const strict = tat.filter(i => CLOZE[i].d <= 4000 && (familiar(CLOZE[i].w) || rankPos[CLOZE[i].w] < 1500));
  const mine = strict.filter(i => familiar(CLOZE[i].w));
  // mostly words from the user's own cards, frequent ones as filler
  let pool = mine.length >= 40 ? mine.concat(strict.filter(i => !familiar(CLOZE[i].w)).slice(0, Math.floor(mine.length / 3))) : strict;
  if (pool.length < 30) pool = tat.filter(i => CLOZE[i].d <= 8000 && rankPos[CLOZE[i].w] < 3000);
  pool = pool.concat(hand, hand);
  return cache['c' + c] = pool.length ? pool : all;
}
function pairPool() {
  const cache = qs.pools ||= {};
  if (cache.pairs) return cache.pairs;
  const ok = id => familiar(id) || rankPos[id] < 2500;
  const odd = new Set(['spojený stát']);   // set phrases that live only in the plural
  let pool = PAIRS.filter(([a, n, c]) => ok(a) && ok(n) && (c >= 2 || (familiar(a) && familiar(n))) && !odd.has(W[a].w + ' ' + W[n].w));
  if (pool.length < 50) pool = PAIRS.filter(([, , c]) => c >= 2);
  return cache.pairs = pool.length ? pool : PAIRS;
}

function startQuiz(kind, opts = {}) {
  qs = { kind, mode: opts.mode || 'mix', focus: opts.focus || null, len: opts.len || 20, i: 0, ok: 0, n: 0,
    recent: new Set(), cur: null, started: Date.now(), typed: !!opts.typed, auto: kind === 'lazy', log: [] };
  nextQ();
}
function genNext() {
  const { kind, mode, focus } = qs;
  if (kind === 'lazy') {
    const t = weighted(LAZY_MIX.map(x => x[0]), LAZY_MIX.map(x => x[1]));
    return GEN[t]();
  }
  if (mode === 'mix') return GEN[weighted(['cloze', 'cons', 'prep', 'gov'], [0.45, 0.3, 0.1, 0.15])](focus);
  if (mode === 'miss') return genCloze(focus);
  return GEN[mode](focus);
}
function nextQ() {
  if (qs.i >= qs.len) { qs.cur = null; return render(); }
  qs.i++;
  qs.cur = genNext();
  qs.cur.answered = null;
  qs.cur.typedOk = null;
  render();
  if (qs.cur.t === 'table' || isTyped(qs.cur)) setTimeout(() => $('input.cell, .typein input')?.focus(), 30);
}
function updateCase(c, ok) {
  const s = S.caseStat[c] ||= { ok: 0, n: 0 };
  s.ok = s.ok * 0.97 + (ok ? 1 : 0); s.n = s.n * 0.97 + 1;
  const tt = S.caseTot[c] ||= { ok: 0, n: 0 };
  tt.ok += ok ? 1 : 0; tt.n++;
}
function record(q, ok) {
  qs.n++; if (ok) qs.ok++;
  const t = today(); t.n++; if (ok) t.ok++;
  for (const c of q.cases || []) updateCase(c, ok);
  if (q.t === 'cloze') {
    S.caseMiss = S.caseMiss.filter(m => m.k !== q.k);
    if (!ok) { S.caseMiss.push({ k: q.k, due: Date.now() + 10 * 60e3 }); if (S.caseMiss.length > 300) S.caseMiss.shift(); }
  }
  if (q.t === 'gov') {
    S.valMiss = (S.valMiss || []).filter(m => m.key !== q.key);
    if (!ok) S.valMiss.push({ key: q.key, due: Date.now() + 10 * 60e3 });
  }
  if (q.t === 'word') {
    const key = 'r' + q.id, card = S.cards[key];
    if (card && card.s !== undefined && (card.due <= Date.now() || !ok)) {
      S.cards[key] = review(card, ok ? 3 : 1, Date.now(), S.settings.retention);
      t.rev++;
    }
  }
  qs.log.push({ q, ok });
  save();
}
function answerChoice(i) {
  const q = qs.cur;
  if (!q || q.answered !== null) return;
  q.answered = i;
  const ok = i === q.correct;
  record(q, ok);
  render();
  if (ok && qs.auto) setTimeout(() => { if (qs && qs.cur === q) nextQ(); }, 750);
}
function answerTyped() {
  const q = qs.cur;
  if (!q || q.answered !== null) return;
  const inp = $('.typein input');
  const val = (inp?.value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!val) return;
  const ok = q.accept.has(val);
  q.answered = ok ? q.correct : -1;
  q.typed = val;
  q.near = !ok && [...q.accept].some(a => cz.stripDiacritics(a) === cz.stripDiacritics(val));
  record(q, ok);
  render();
}
function checkTable() {
  const q = qs.cur;
  if (q.answered !== null) return;
  const w = W[q.w];
  let good = 0;
  q.res = {};
  for (const idx of q.hide) {
    const v = ($(`input[data-cell="${idx}"]`)?.value || '').trim().toLowerCase();
    const ok = w.f[idx].split('/').includes(v);
    q.res[idx] = { v, ok };
    if (ok) good++;
    updateCase((idx % 7) + 1, ok);
    const t = today(); t.n++; if (ok) t.ok++;
  }
  q.answered = 1;
  qs.n += q.hide.length; qs.ok += good;
  save(); render();
}

function quizTop() {
  const done = qs.i - (qs.cur && qs.cur.answered === null ? 1 : 0);
  return `<div class="sess-top"><button class="icon-btn" data-act="quit" aria-label="Выйти">✕</button>
    <div class="progress"><i style="width:${Math.round(100 * done / qs.len)}%"></i></div><span>${qs.i}/${qs.len}</span></div>`;
}
function optionsHtml(q) {
  return `<div class="opts">${q.options.map((o, i) => {
    let cls = '';
    if (q.answered !== null) cls = i === q.correct ? 'ok' : i === q.answered ? 'bad' : 'dim';
    return `<button class="${cls}" data-act="choose" data-i="${i}">${esc(o)}</button>`;
  }).join('')}</div>`;
}
function typeHtml(q) {
  if (q.answered !== null) {
    const ok = q.answered === q.correct;
    return `<div class="typein"><input class="${ok ? 'ok' : 'bad'}" value="${esc(q.typed)}" disabled></div>` +
      (ok ? '' : `<p>Правильно: <b>${esc(q.ans)}</b>${q.near ? ' <span class="muted">— почти, не та диакритика</span>' : ''}</p>`);
  }
  return `<form class="typein" data-form="typed"><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="cs" placeholder="Напиши форму">
    <button class="btn-primary" type="submit">OK</button></form>${diaBar()}`;
}
const diaBar = () => `<div class="dia">${DIA.map(c => `<button type="button" data-act="dia" data-c="${c}">${c}</button>`).join('')}</div>`;

function explainHtml(q) {
  if (q.answered === null) return '';
  const ok = q.answered === q.correct;
  let h = `<div class="explain"><span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? 'Верно' : 'Неверно'}</span>`;
  if (q.t === 'cloze') {
    const caseTxt = q.cases.map(c => `${c}. pád (${cz.CASES[c].cz}, ${cz.CASES[c].q})`).join(' или ');
    h += ` · ${esc(caseTxt)}`;
    if (q.prep) h += `<br><b>${esc(q.prep)}</b> — ${esc(cz.prepInfo(q.prep))}`;
    if (q.ru) h += `<div class="ru">${esc(q.ru)}</div>`;
  } else if (q.t === 'gov') {
    h += ` · <b>${esc(q.head)}</b> ${esc(govLabel(q.gov))} — ${esc(q.ru)}<div class="ru">${esc(q.full)}${speakBtn(q.full)}</div>`;
  } else if (q.t === 'verb') {
    h += ` · <b>${esc(q.ans)}</b><br><span class="small">${esc(q.note)}</span>`;
    const w = W[q.id];
    if (!ok) h += `<div class="small">${grammarLine(w)}</div>`;
  } else if (q.t === 'cons') {
    const c = q.cases[0];
    h += ` · <b>${esc(q.ans)}</b><br>${esc(q.p)} — ${esc(cz.prepInfo(q.p))}`;
  } else if (q.t === 'prep') {
    h += `<br><b>${esc(q.p)}</b> — ${esc(cz.prepInfo(q.p))}`;
  } else if (q.t === 'word') {
    const w = W[q.id];
    h += ` · <b>${esc(w.w)}</b> — ${esc(w.ru)} ${flagBtn(w.id)}`;
    const g = grammarLine(w);
    if (g) h += `<div class="small">${g}</div>`;
  }
  h += '</div>';
  if (!ok || !qs.auto) h += `<button class="btn-primary btn-wide" data-act="next">Дальше <kbd>↵</kbd></button>`;
  return h;
}
function renderQuiz() {
  if (!qs.cur) return renderQuizDone();
  const q = qs.cur;
  let h = quizTop() + '<div class="card q">';
  if (q.t === 'word') {
    const w = W[q.id];
    h += q.dir === 'cs'
      ? `<div class="hint">Что значит?</div><div class="prompt">${esc(w.w)}${speakBtn(w.w)}</div><div class="hint">${esc(posLabel(w))}</div>`
      : `<div class="hint">Как по-чешски?</div><div class="prompt">${esc(w.ru)}</div><div class="hint">${esc(posLabel(w))}</div>`;
    h += optionsHtml(q);
  } else if (q.t === 'cloze') {
    const w = W[q.w];
    const before = q.sent.slice(0, CLOZE[q.k].a), after = q.sent.slice(CLOZE[q.k].b);
    const ok = q.answered === q.correct;
    const gap = q.answered === null ? '<span class="gap">___</span>' : `<span class="gap ${ok ? 'ok' : 'bad'}">${esc(q.ans)}</span>`;
    h += `<div class="hint">Поставь слово в нужную форму</div><div class="sent">${esc(before)}${gap}${esc(after)}</div>
      <div class="hint"><b>${esc(w.w)}</b> — ${esc(w.ru)}${q.answered !== null ? speakBtn(q.sent) : ''}</div>`;
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'prep') {
    h += `<div class="hint">Какой падеж?</div><div class="prompt">${esc(q.p)} + ?</div>${q.ctx ? `<div class="hint">${esc(q.ctx)}</div>` : ''}`;
    h += optionsHtml(q);
  } else if (q.t === 'cons') {
    const adj = W[q.adj], noun = W[q.noun];
    h += `<div class="hint">Собери словосочетание${q.num === 'p' ? ' <span class="tag new">мн. ч.</span>' : ''}</div>
      <div class="prompt">${esc(q.p)} + ${esc(adj.w)} ${esc(noun.w)}</div>
      <div class="hint">${esc(q.hint)} · ${esc(q.ruHint)}</div>`;
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'gov') {
    if (q.mode === 'which') {
      h += `<div class="hint">Чего требует?</div><div class="prompt">${esc(q.head)} + ?</div><div class="hint">${esc(q.ru)}</div>`;
    } else {
      const ok = q.answered === q.correct;
      const gap = q.answered === null ? '<span class="gap">___</span>' : `<span class="gap ${ok ? 'ok' : 'bad'}">${esc(q.ans)}</span>`;
      h += `<div class="hint">Управление: вставь форму</div><div class="sent">${esc(q.before)}${gap}${esc(q.after)}</div>
        <div class="hint"><b>${esc(q.head)}</b> — ${esc(q.ru)}</div>`;
    }
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'verb') {
    const title = { conj: 'Спряжение', past: 'Прошедшее время', asp: 'Видовая пара', fut: 'Будущее время' }[q.kind];
    h += `<div class="hint">${title}</div><div class="prompt">${esc(q.prompt)}</div><div class="hint">${esc(q.hint)}</div>`;
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'table') {
    return renderTableQ(q);
  }
  h += explainHtml(q) + '</div>';
  view().innerHTML = h;
}
function renderTableQ(q) {
  const w = W[q.w];
  let h = quizTop() + `<div class="card q"><div class="hint">Просклоняй</div>
    <div class="prompt">${esc(w.w)} <span class="small muted">${esc(cz.GENDER[w.g] || '')}, vzor ${esc(w.v)}</span></div><div class="hint">${esc(w.ru)}</div>
    <table class="ptable"><tr><th></th><th>ед. ч.</th><th>мн. ч.</th></tr>`;
  for (const c of [1, 2, 3, 4, 5, 6, 7]) {
    h += `<tr><td class="num">${c}.</td>`;
    for (const idx of [c - 1, c + 6]) {
      if (q.hide.includes(idx)) {
        const r = q.res?.[idx];
        h += r ? `<td><input class="cell ${r.ok ? 'ok' : 'bad'}" value="${esc(r.v)}" disabled>${r.ok ? '' : `<span class="corr">${esc(w.f[idx].replace(/\//g, ' / '))}</span>`}</td>`
          : `<td><input class="cell" data-cell="${idx}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="cs"></td>`;
      } else h += `<td class="fix">${esc(w.f[idx].replace(/\//g, ' / ')) || '—'}</td>`;
    }
    h += '</tr>';
  }
  h += '</table>';
  if (q.answered === null) h += diaBar() + `<button class="btn-primary btn-wide" data-act="check-table">Проверить</button>`;
  else {
    const good = Object.values(q.res).filter(r => r.ok).length;
    h += `<div class="explain"><span class="verdict ${good === q.hide.length ? 'ok' : 'bad'}">${good} из ${q.hide.length}</span> · образец: <b>${esc(w.v)}</b> — ${esc(cz.PATTERNS[w.v] || '')}</div>
      <button class="btn-primary btn-wide" data-act="next">Дальше</button>`;
  }
  view().innerHTML = h + '</div>';
}
function renderQuizDone() {
  const mins = Math.max(1, Math.round((Date.now() - qs.started) / 60000));
  const pct = qs.n ? Math.round(100 * qs.ok / qs.n) : 0;
  const wrong = qs.log.filter(x => !x.ok).slice(-8);
  let h = `<div class="result"><div class="big">${pct}%</div><h1>${qs.ok} из ${qs.n} верно</h1><p class="muted">${mins} мин</p></div>`;
  if (wrong.length) {
    h += `<h2>Ошибки</h2><ul class="list">` + wrong.map(({ q }) => {
      if (q.t === 'word') { const w = W[q.id]; return `<li><span class="w">${esc(w.w)}</span><span class="r">${esc(w.ru)}</span></li>`; }
      if (q.t === 'prep') return `<li><span class="w">${esc(q.p)}</span><span class="r">${esc(cz.prepInfo(q.p))}</span></li>`;
      if (q.t === 'gov') return `<li><span class="w">${esc(q.head)} ${esc(govLabel(q.gov))}</span><span class="r">${esc(q.full)}</span></li>`;
      if (q.t === 'verb') return `<li><span class="w">${esc(q.prompt)} → ${esc(q.ans)}</span><span class="r">${esc(q.note)}</span></li>`;
      return `<li><span class="w">${esc(q.ans)}</span><span class="r">${esc(q.cases.map(c => c + '. pád').join(' / '))}</span></li>`;
    }).join('') + '</ul>';
  }
  h += `<button class="btn-primary btn-wide" data-act="again">Ещё раунд</button><button class="btn-wide" data-act="go" data-to="home">На главную</button>`;
  view().innerHTML = h;
}

// ---------- placement test ----------
let pl = null;
const BANDS = [[0, 300], [300, 600], [600, 1000], [1000, 1500], [1500, 2000], [2000, 2700], [2700, 3500], [3500, 4500], [4500, 6000]];
function startPlacement() {
  pl = { band: 0, items: [], i: 0, ok: [], bad: [], marked: 0, done: false, answered: null };
  fillBand();
}
function fillBand() {
  const [a, b] = BANDS[pl.band];
  const ids = shuffle(byRank.slice(a, Math.min(b, byRank.length)).filter(id => !S.cards['r' + id])).slice(0, 8);
  pl.items = ids.map(id => { const w = W[id]; return choiceItem({ id }, w.ru, distractors(w, 3, 'ru')); });
  pl.i = 0; pl.ok = []; pl.bad = []; pl.answered = null;
  if (!pl.items.length) nextBand(true);
}
function nextBand(passed) {
  const [a, b] = BANDS[pl.band];
  const now = Date.now();
  if (passed) {
    const bad = new Set(pl.bad);
    for (const id of byRank.slice(a, b)) if (!S.cards['r' + id] && !bad.has(id)) { S.cards['r' + id] = knownCard(now, 60 + rnd(300)); pl.marked++; }
  } else {
    for (const id of pl.ok) if (!S.cards['r' + id]) { S.cards['r' + id] = knownCard(now, 30 + rnd(120)); pl.marked++; }
  }
  save();
  if (!passed || pl.band >= BANDS.length - 1) { pl.done = true; S.placed = true; save(); return; }
  pl.band++; fillBand();
}
function placementAnswer(i) {
  if (pl.answered !== null) return;
  const it = pl.items[pl.i];
  pl.answered = i;
  (i === it.correct ? pl.ok : pl.bad).push(it.id);
  render();
  setTimeout(() => {
    pl.answered = null; pl.i++;
    if (pl.i >= pl.items.length) nextBand(pl.ok.length >= 7);
    render();
  }, i === it.correct ? 400 : 1100);
}
function renderPlacement() {
  if (!pl) startPlacement();
  if (pl.done) {
    view().innerHTML = `<div class="result"><div class="big">${pl.marked}</div><h1>слов отмечено как известные</h1>
      <p class="muted">Уровень — примерно до ${BANDS[pl.band][pl.ok.length >= 7 ? 1 : 0]}-го слова по частотности. Их повторение разнесено на месяцы вперёд, ошибки вернутся раньше.</p></div>
      <button class="btn-primary btn-wide" data-act="go" data-to="words">Учить новые слова</button>
      <button class="btn-wide" data-act="go" data-to="sweep">Пролистать и отметить вручную</button>`;
    return;
  }
  const it = pl.items[pl.i], w = W[it.id];
  const [a, b] = BANDS[pl.band];
  let h = `<div class="sess-top"><button class="icon-btn" data-act="go" data-to="home">✕</button>
    <div class="progress"><i style="width:${Math.round(100 * (pl.band * 8 + pl.i) / (BANDS.length * 8))}%"></i></div><span>слова ${a + 1}–${b}</span></div>
    <div class="card q"><div class="hint">Тест уровня · если не знаешь — жми «Не знаю», не угадывай</div>
    <div class="prompt">${esc(w.w)}</div><div class="hint">${esc(posLabel(w))}</div>
    <div class="opts">${it.options.map((o, i) => {
      let cls = '';
      if (pl.answered !== null) cls = i === it.correct ? 'ok' : i === pl.answered ? 'bad' : 'dim';
      return `<button class="${cls}" data-act="pl" data-i="${i}">${esc(o)}</button>`;
    }).join('')}<button class="${pl.answered === -1 ? 'bad' : ''}" data-act="pl" data-i="-1">Не знаю</button></div></div>
    <button class="btn-wide" data-act="pl-stop">Хватит, дальше учу сам</button>`;
  view().innerHTML = h;
}

// ---------- sweep: mark known words in bulk ----------
let sw = null;
function startSweep() {
  sw = { ids: byRank.filter(id => !S.cards['r' + id]).slice(0, 25), on: new Set(), showRu: false };
}
function renderSweep() {
  if (!sw) startSweep();
  view().innerHTML = `<h1>Пролистать слова</h1>
    <p class="muted small">Отметь слова, которые точно знаешь. Неотмеченные пойдут в обучение по порядку частотности.</p>
    <div class="row"><button class="btn-small" data-act="sw-ru">${sw.showRu ? 'Скрыть' : 'Показать'} перевод</button><span class="spacer"></span><button class="btn-small" data-act="sw-all">Отметить все</button></div>
    <ul class="list sweep">${sw.ids.map(id => {
      const w = W[id];
      return `<li class="${sw.on.has(id) ? 'on' : ''}" data-act="sw-tog" data-id="${id}"><span class="mark">${sw.on.has(id) ? '✓' : ''}</span><span class="w">${esc(w.w)}</span><span class="r">${sw.showRu ? esc(w.ru) : esc(cz.POS[w.p] || '')}</span></li>`;
    }).join('')}</ul>
    <button class="btn-primary btn-wide" data-act="sw-next">Сохранить (${sw.on.size}) и дальше</button>
    <button class="btn-wide" data-act="go" data-to="home">Готово</button>`;
}

// ---------- screens ----------
function caseBars() {
  return `<div class="bars">${[2, 3, 4, 6, 7].map(c => {
    const st = S.caseStat[c];
    const acc = st && st.n >= 1 ? st.ok / st.n : 0;
    const has = st && st.n >= 1;
    return `<div class="bar"><small>${has ? Math.round(acc * 100) + '%' : '—'}</small><i class="${has && acc < 0.7 ? 'weak' : ''}" style="height:${has ? Math.max(4, acc * 60) : 3}px"></i>${c}.</div>`;
  }).join('')}</div>`;
}
function weekBars() {
  const out = [];
  const max = Math.max(10, ...Array.from({ length: 7 }, (_, i) => (S.days[dayKey(Date.now() - i * DAY)]?.sec || 0) / 60));
  for (let i = 6; i >= 0; i--) {
    const k = dayKey(Date.now() - i * DAY);
    const m = Math.round((S.days[k]?.sec || 0) / 60);
    const wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(Date.now() - i * DAY - 4 * 3600e3).getDay()];
    out.push(`<div class="bar"><small>${m || ''}</small><i style="height:${Math.max(3, m / max * 34)}px"></i>${wd}</div>`);
  }
  return `<div class="week">${out.join('')}</div>`;
}
function streak() {
  let n = 0;
  for (let i = 0; i < 1000; i++) {
    const d = S.days[dayKey(Date.now() - i * DAY)];
    if (d && (d.rev || d.n)) n++; else if (i > 0) break;
  }
  return n;
}
function weakestCase() {
  let best = null;
  for (const c of [2, 3, 4, 6, 7]) {
    const st = S.caseStat[c];
    if (!st || st.n < 3) continue;
    const acc = st.ok / st.n;
    if (!best || acc < best[1]) best = [c, acc];
  }
  return best;
}
function renderHome() {
  const t = today();
  const due = dueKeys().length;
  const known = Object.values(S.cards).filter(c => c.st === 1).length;
  const newL = newLeft();
  const weak = weakestCase();
  let h = `<div class="hero"><h1>Čeština</h1><span class="spacer"></span><a href="#more" aria-label="Настройки">⚙︎</a></div>`;
  if (!S.placed && Object.keys(S.cards).length < 20) {
    h += `<div class="card"><h2>С чего начать</h2><p class="small">Сначала тест уровня (3–4 минуты): частые слова, которые ты знаешь, сразу отметятся как известные — учить будешь только новое.</p>
      <button class="btn-primary btn-wide" data-act="go" data-to="placement">Пройти тест уровня</button>
      <button class="btn-wide" data-act="skip-place">Пропустить</button></div>`;
  }
  h += `<div class="stats"><div class="stat"><b>${Math.round(t.sec / 60)}</b><span>мин сегодня</span></div>
    <div class="stat"><b>${streak()}</b><span>дней подряд</span></div><div class="stat"><b>${known}</b><span>слов в работе</span></div></div>`;
  h += `<div class="card tap big-action" data-act="go" data-to="words"><div class="ico">Aa</div><div class="txt"><b>Слова</b>
    <span class="muted small">повторить ${due} · новых ${newL} из ${S.settings.newPerDay}</span></div><span class="chip">${due + newL > 0 ? 'Учить' : 'Готово ✓'}</span></div>`;
  h += `<div class="card tap big-action" data-act="go" data-to="lazy"><div class="ico">☕</div><div class="txt"><b>Режим «Лень»</b>
    <span class="muted small">${S.settings.lazyLen} вопросов, только тапы: слова + падежи</span></div><span class="chip">2–3 мин</span></div>`;
  h += `<div class="card tap big-action" data-act="go" data-to="cases"><div class="ico">7</div><div class="txt"><b>Падежи</b>
    <span class="muted small">${weak ? `слабее всего: ${weak[0]}. pád (${Math.round(weak[1] * 100)}%)` : 'предложения, конструктор, таблицы'}</span></div><span class="chip">Тренировать</span></div>`;
  h += `<div class="card"><div class="row"><b>Точность по падежам</b><span class="spacer"></span><span class="small muted">недавние ответы</span></div>${caseBars()}</div>`;
  h += `<div class="card"><b>Минуты за неделю</b>${weekBars()}</div>`;
  h += lifeXpCard(false);
  view().innerHTML = h;
}
function renderCases() {
  const missN = S.caseMiss.length;
  const f = casesFocus;
  let h = `<h1>Падежи</h1>
    <div class="chips"><span class="small muted" style="align-self:center">Фокус:</span>${[null, 2, 3, 4, 6, 7].map(c =>
      `<button class="${f === c ? 'on' : ''}" data-act="focus" data-c="${c ?? ''}">${c ? c + '.' : 'все'}</button>`).join('')}</div>
    <div class="chips"><span class="small muted" style="align-self:center">Ответ:</span>
      <button class="${S.settings.caseMode === 'choice' ? 'on' : ''}" data-act="cmode" data-m="choice">выбором</button>
      <button class="${S.settings.caseMode === 'type' ? 'on' : ''}" data-act="cmode" data-m="type">ввод</button></div>`;
  const modes = [
    ['mix', '🎲', 'Микс', 'предложения + конструктор + предлоги'],
    ['cloze', '“ ”', 'Предложения', 'живые фразы из Tatoeba, вставь форму'],
    ['cons', '＋', 'Конструктор', 'предлог + прилагательное + существительное'],
    ['table', '▦', 'Склонение слова', 'заполни пропуски в таблице (ввод)'],
    ['prep', '→', 'Предлоги', 'какой падеж требует предлог'],
  ];
  if (missN) modes.push(['miss', '↺', `Ошибки (${missN})`, 'предложения, где ты ошибся']);
  const more = [
    ['gov', 'Ⓡ', 'Управление', `zabývat se + 7, vzhledem k + 3… (${VAL.length} оборотов)`],
    ['verb', '⇄', 'Глаголы', 'вид, спряжение, прошедшее, будущее'],
  ];
  const card = ([m, ico, t, d]) => `<div class="card tap big-action" data-act="cases-start" data-m="${m}"><div class="ico">${ico}</div><div class="txt"><b>${t}</b><span class="muted small">${d}</span></div></div>`;
  h += more.map(card).join('') + '<h3>Падежи</h3>';
  h += modes.map(([m, ico, t, d]) => `<div class="card tap big-action" data-act="cases-start" data-m="${m}"><div class="ico">${ico}</div><div class="txt"><b>${t}</b><span class="muted small">${d}</span></div></div>`).join('');
  h += `<div class="card"><b>Точность</b>${caseBars()}<p class="small muted">Задания чаще дают падежи, где ты ошибаешься.</p></div>`;
  view().innerHTML = h;
}
let casesFocus = null;
function renderLazyStart() {
  view().innerHTML = `<h1>Режим «Лень»</h1><p class="muted">Только тапы. Слова, которые пора повторить, падежи в предложениях и предлоги. Правильный ответ — сразу следующий вопрос.</p>
    ${[10, 15, 25].map(n => `<button class="${n === S.settings.lazyLen ? 'btn-primary' : ''} btn-wide" data-act="lazy-start" data-n="${n}">${n} вопросов · ~${Math.round(n / 6)}–${Math.round(n / 4)} мин</button>`).join('')}`;
}

// reference
let refTab = 'cases', refQuery = '';
function renderRef() {
  const tabs = [['cases', 'Падежи'], ['preps', 'Предлоги'], ['gov', 'Управление'], ['nouns', 'Склонения'], ['adj', 'Прилаг.'], ['phr', 'Связки'], ['dict', 'Словарь']];
  let h = `<h1>Справка</h1><div class="chips">${tabs.map(([k, t]) => `<button class="${refTab === k ? 'on' : ''}" data-act="ref" data-t="${k}">${t}</button>`).join('')}</div>`;
  if (refTab === 'cases') {
    const zena = W.find(w => w.w === 'žena'), hrad = W.find(w => w.w === 'hrad');
    h += `<table><tr><th>#</th><th>Падеж</th><th>Вопрос</th><th>žena / hrad</th></tr>` + [1, 2, 3, 4, 5, 6, 7].map(c =>
      `<tr><td class="num">${c}.</td><td><b>${cz.CASES[c].cz}</b><br><span class="small muted">${cz.CASES[c].ru}</span></td><td>${esc(cz.CASES[c].q)}</td>
       <td>${esc(zena?.f?.[c - 1] || '')} / ${esc(hrad?.f?.[c - 1] || '')}</td></tr>`).join('') + '</table>';
    h += `<p class="small muted">Lokál (6.) всегда с предлогом: o, v, na, po, při. Vokativ — обращение: pane!, Petře!, ženo!</p>`;
  } else if (refTab === 'preps') {
    const groups = {};
    for (const [p, c] of cz.PREP_Q) (groups[c] ||= new Set()).add(p);
    h += [2, 3, 4, 6, 7].map(c => `<h3>${c}. pád — ${cz.CASES[c].cz}</h3><ul class="list">` +
      [...groups[c]].map(p => `<li><span class="w">${esc(p)}</span><span class="r">${esc(cz.prepInfo(p))}</span></li>`).join('') + '</ul>').join('');
  } else if (refTab === 'gov') {
    const groups = {};
    for (const v of VAL) (groups[govCase(v[1])] ||= []).push(v);
    h += `<p class="small muted">Что требует глагол, прилагательное или оборот. Тренировка: Падежи → Управление.</p>`;
    h += [2, 3, 4, 6, 7].filter(c => groups[c]).map(c => `<h3>${c}. pád — ${cz.CASES[c].cz}</h3><ul class="list">` +
      groups[c].map(([hd, g, ru, b, a, o]) => `<li><span class="w">${esc(hd)} <span class="muted">${esc(govLabel(g))}</span></span><span class="r">${esc(ru)}<br><span class="small">${esc(b + o[0] + a)}</span></span></li>`).join('') + '</ul>').join('');
  } else if (refTab === 'nouns') {
    h += `<p class="small muted">Образец (vzor) определяется по роду и окончаниям 1. и 2. падежа.</p>`;
    for (const [v, d] of Object.entries(cz.PATTERNS)) {
      const w = W.find(x => x.w === v && x.f) || W.find(x => x.v === v && x.f);
      const others = W.filter(x => x.v === v).slice(0, 8).map(x => x.w).join(', ');
      h += `<details><summary>${esc(v)} <span class="small muted">— ${esc(d)}</span></summary><div>${w ? nounTable(w) : ''}<p class="small muted">Так же: ${esc(others)}</p></div></details>`;
    }
  } else if (refTab === 'adj') {
    h += `<h2>mladý — твёрдый тип</h2>${adjTable({ w: 'mladý', a: 'h', np: 'mladí' })}<h2>jarní — мягкий тип</h2>${adjTable({ w: 'jarní', a: 's' })}
      <p class="small muted">Мн. ч. м. р. одуш. в 1. п.: -ý → -í с чередованием: velký → velcí, dobrý → dobří, český → čeští, drahý → drazí, tichý → tiší.</p>`;
  } else if (refTab === 'phr') {
    h += `<p class="small muted">Связки для письменной части экзамена.</p><ul class="list">` + PHR.map(([c, r, n]) =>
      `<li><span class="w">${esc(c)}</span><span class="r">${esc(r)}${n ? `<br><span class="small">${esc(n)}</span>` : ''}</span></li>`).join('') + '</ul>';
  } else if (refTab === 'dict') {
    h += `<input type="search" id="dq" placeholder="Слово по-чешски или по-русски" value="${esc(refQuery)}" autocomplete="off" autocapitalize="off" spellcheck="false"><ul class="list" id="dres">${dictResults(refQuery)}</ul>`;
  }
  view().innerHTML = h;
}
function ruStarts(text, q) {   // a Russian word in the translation starts with the query
  let i = text.indexOf(q);
  while (i >= 0) { if (i === 0 || !/[а-яё]/.test(text[i - 1])) return true; i = text.indexOf(q, i + 1); }
  return false;
}
function dictResults(q) {
  q = q.trim().toLowerCase();
  if (q.length < 2) return '';
  const cyr = /[а-яё]/.test(q);
  const nq = cz.stripDiacritics(q);
  const res = [];
  for (const id of byRank) {
    const w = W[id];
    if (cyr ? ruStarts(w.ru.toLowerCase(), q) : cz.stripDiacritics(w.w).startsWith(nq)) res.push(w);
    if (res.length >= 40) break;
  }
  return res.map(w => `<li data-act="go" data-to="word/${w.id}" class="card tap" style="margin:0;border-radius:0;border-width:0 0 1px"><span class="w">${esc(w.w)}</span><span class="r">${esc(w.ru)}</span></li>`).join('') || '<li class="muted">Ничего не нашлось</li>';
}
function renderWordPage(id) {
  const w = W[id];
  if (!w) return go('ref');
  const c = S.cards['r' + id];
  let status = 'Не изучается';
  if (c && c.s === undefined) status = 'В очереди на изучение';
  else if (c) status = c.due <= Date.now() ? 'Пора повторить' : `Повтор через ${ivlLabel(Math.max(1, Math.round((c.due - Date.now()) / DAY)))}` + (c.known ? ' (отмечено как известное)' : '');
  view().innerHTML = `<div class="sess-top"><button class="icon-btn" data-act="back">‹ Назад</button></div>
    <div class="card"><div class="flash" style="min-height:0"><div class="front" style="padding-top:4px"><div class="word">${esc(w.w)}${speakBtn(w.w)}</div>
    <div class="meta">${esc(posLabel(w))}${w.tp ? `<span class="tag">${esc(w.tp)}</span>` : ''}</div></div>
    <div class="tr">${esc(w.ru)}</div>${w.en ? `<div class="en">${esc(w.en)}</div>` : ''}${grammarLine(w) ? `<div class="gram">${grammarLine(w)}</div>` : ''}
    ${exampleHtml(w, 2)}</div>${formsTable(w) ? `<h3>Формы</h3>${formsTable(w)}` : ''}</div>
    <p class="small muted">${esc(status)} · частотность №${rankPos[id] + 1} ${flagBtn(id)}</p>
    <div class="row"><button class="btn-wide" data-act="w-learn" data-id="${id}">Учить</button><button class="btn-wide" data-act="w-known" data-id="${id}">Уже знаю</button></div>`;
}
function renderMore() {
  const st = S.settings;
  const sel = (key, vals) => `<select data-set="${key}">${vals.map(([v, t]) => `<option value="${v}" ${String(st[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const total = Object.values(S.days).reduce((a, d) => a + d.sec, 0);
  const known = Object.values(S.cards).filter(c => c.st === 1).length;
  view().innerHTML = `<div class="hero"><h1>Настройки</h1></div>
    <div class="card">
      <div class="set"><label>Новых слов в день</label>${sel('newPerDay', [[5, 5], [10, 10], [15, 15], [20, 20], [30, 30]])}</div>
      <div class="set"><label>Академическая лексика (экзамен B2)</label>${sel('acad', [[0, 'не добавлять'], [4, 'каждое 4-е'], [3, 'каждое 3-е'], [2, 'каждое 2-е']])}</div>
      <div class="set"><label>Карточки рус → чеш</label>${sel('prod', [[true, 'да'], [false, 'нет']])}</div>
      <div class="set"><label>Цель запоминания</label>${sel('retention', [[0.85, '85% — меньше повторов'], [0.9, '90%'], [0.95, '95% — надёжнее']])}</div>
      <div class="set"><label>Кнопка озвучки</label>${sel('tts', [[true, 'показывать'], [false, 'скрыть']])}</div>
    </div>
    ${lifeXpCard(true)}
    ${flagsCard()}
    <div class="card"><b>Уровень</b>
      <button class="btn-wide" data-act="go" data-to="placement">Тест уровня</button>
      <button class="btn-wide" data-act="go" data-to="sweep">Пролистать и отметить знакомые</button></div>
    <div class="card"><b>Прогресс</b><p class="small">Слов в работе: ${known} из ${W.length} · всего ${Math.round(total / 60)} мин практики</p>
      <button class="btn-wide" data-act="export">Сохранить прогресс в файл</button>
      <label class="btn btn-wide" style="display:block">Загрузить из файла<input type="file" accept="application/json,.json" id="imp" hidden></label>
      <button class="btn-wide" data-act="reset" style="color:var(--bad)">Сбросить всё</button></div>
    <div class="card small muted"><b>Источники данных</b><br>Слова и формы — Wiktionary (CC BY-SA, через kaikki.org); предложения — Tatoeba (CC BY 2.0 FR);
      частотность — OpenSubtitles (FrequencyWords, hermitdave). Интервалы повторения — алгоритм FSRS.</div>`;
}

// ---------- flagged translations ----------
function flagBtn(id) {
  const on = S.flags && S.flags[id];
  return `<button class="flag${on ? ' on' : ''}" data-act="flag" data-id="${id}" title="Плохой перевод">⚑ ${on ? 'отмечено' : 'перевод не тот'}</button>`;
}
function flagText() {
  return Object.keys(S.flags || {}).map(id => W[id]).filter(Boolean).map(w => `${w.w}\t${w.p}\t${w.ru}`).join('\n');
}
function flagsCard() {
  const ids = Object.keys(S.flags || {}).map(Number).filter(id => W[id]);
  if (!ids.length) return `<div class="card small muted"><b>Плохие переводы</b><br>Увидел кривой перевод — нажми «⚑ перевод не тот» на карточке. Список появится здесь.</div>`;
  return `<div class="card"><b>Плохие переводы (${ids.length})</b>
    <ul class="list">${ids.slice(0, 30).map(id => `<li data-act="go" data-to="word/${id}"><span class="w">${esc(W[id].w)}</span><span class="r">${esc(W[id].ru)}</span></li>`).join('')}</ul>
    <p class="small muted">Пришли список мне в чат — исправлю в базе, и отметки можно будет очистить.</p>
    <div class="row"><button class="btn-wide" data-act="flags-share">Поделиться</button><button class="btn-wide" data-act="flags-copy">Скопировать</button></div>
    <button class="btn-wide" data-act="flags-clear">Очистить список</button></div>`;
}

// ---------- Life XP ----------
function lifeXpPayload() {
  const days = {};
  for (let i = 0; i < 14; i++) {
    const k = dayKey(Date.now() - i * DAY), d = S.days[k];
    if (d && (d.w || d.c)) days[k] = { w: +((d.w || 0) / 60).toFixed(1), c: +((d.c || 0) / 60).toFixed(1), rev: d.rev, nw: d.nw, ok: d.ok, n: d.n };
  }
  return { app: 'czech-trainer', v: 1, sent: new Date().toISOString(), days };
}
function sendLifeXp() {
  const now = new Date();
  const name = `czech-${dayKey()}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.txt`;
  const file = new File([JSON.stringify(lifeXpPayload())], name, { type: 'text/plain' });
  const done = () => { S.lxSent = Date.now(); save(); render(); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).then(() => { done(); toast('Готово: Life XP заберёт минуты с Mac'); })
      .catch(e => { if (e.name !== 'AbortError') toast('Не получилось: ' + e.message); });
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    done(); toast('Файл скачан: положи его в iCloud Drive → LifeXP');
  }
}
function lifeXpCard(full) {
  const t = today();
  const w = Math.round((t.w || 0) / 60), c = Math.round((t.c || 0) / 60);
  const sent = S.lxSent ? new Date(S.lxSent) : null;
  const when = sent ? (dayKey(sent.getTime()) === dayKey() ? 'сегодня в ' : sent.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + ', ')
    + sent.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : 'ещё не отправлял';
  return `<div class="card"><div class="row"><b>Life XP</b><span class="spacer"></span><span class="small muted">отправлено: ${when}</span></div>
    <p class="small">Сегодня: слова ${w} мин · падежи ${c} мин. Отправляются минуты за последние 2 недели, повторная отправка ничего не задвоит.</p>
    ${full ? `<p class="small muted">Как: «Отправить» → «Сохранить в Файлы» → iCloud Drive → папка <b>LifeXP</b>. Life XP на Mac сам запишет время в «Чешский» (навыки «Активный словарь» и «Падежи»), когда открыт.</p>` : ''}
    <button class="btn-wide" data-act="lifexp">Отправить в Life XP</button></div>`;
}

// ---------- router ----------
let route = 'home';
function go(to) { location.hash = '#' + to; }
function render() {
  const r = route.split('/')[0];
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === r));
  switch (r) {
    case 'words': return renderWords();
    case 'lazy': return qs && qs.kind === 'lazy' ? renderQuiz() : renderLazyStart();
    case 'cases': return qs && qs.kind === 'cases' ? renderQuiz() : renderCases();
    case 'ref': return renderRef();
    case 'word': return renderWordPage(+route.split('/')[1]);
    case 'placement': return renderPlacement();
    case 'sweep': return renderSweep();
    case 'more': return renderMore();
    default: return renderHome();
  }
}
function onRoute() {
  const prev = route;
  route = location.hash.slice(1) || 'home';
  const r = route.split('/')[0];
  if (r !== prev.split('/')[0]) {
    if (r === 'words') ws = null;
    if (r === 'placement') pl = null;
    if (r === 'sweep') sw = null;
    if (r !== 'lazy' && r !== 'cases') qs = null;
    if ((r === 'lazy' || r === 'cases') && qs && qs.kind !== r) qs = null;
  }
  render();
  scrollTo(0, 0);
}

// ---------- events ----------
const actions = {
  go: d => go(d.to),
  back: () => history.length > 1 ? history.back() : go('home'),
  speak: d => speak(d.t),
  show: () => { ws.shown = true; render(); },
  grade: d => gradeWord(+d.g),
  known: () => markKnown(),
  undo: () => undoWord(),
  'more-new': () => { const t = today(); t.extra = (t.extra || 0) + 5; save(); ws = null; render(); },
  choose: d => (qs ? answerChoice(+d.i) : null),
  next: () => nextQ(),
  quit: () => { const k = qs.kind; qs = null; k === 'lazy' ? go('home') : render(); },
  again: () => { const { kind, mode, focus, len, typed } = qs; startQuiz(kind, { mode, focus, len, typed }); },
  'lazy-start': d => { S.settings.lazyLen = +d.n; save(); startQuiz('lazy', { len: +d.n }); },
  'cases-start': d => startQuiz('cases', { mode: d.m, focus: casesFocus, len: d.m === 'table' ? 6 : 20, typed: S.settings.caseMode === 'type' }),
  focus: d => { casesFocus = d.c ? +d.c : null; render(); },
  cmode: d => { S.settings.caseMode = d.m; save(); render(); },
  dia: d => {
    const inp = document.activeElement?.tagName === 'INPUT' ? document.activeElement : (lastInput || $('.typein input, input.cell'));
    if (!inp || inp.disabled) return;
    const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + d.c + inp.value.slice(e);
    inp.focus(); inp.setSelectionRange(s + 1, s + 1);
  },
  'check-table': () => checkTable(),
  pl: d => placementAnswer(+d.i),
  'pl-stop': () => { pl.done = true; S.placed = true; nextBand(false); render(); },
  'skip-place': () => { S.placed = true; save(); render(); },
  'sw-tog': d => { const id = +d.id; sw.on.has(id) ? sw.on.delete(id) : sw.on.add(id); render(); },
  'sw-all': () => { sw.ids.forEach(id => sw.on.add(id)); render(); },
  'sw-ru': () => { sw.showRu = !sw.showRu; render(); },
  'sw-next': () => {
    const now = Date.now();
    sw.on.forEach(id => { S.cards['r' + id] = knownCard(now, 45 + rnd(200)); });
    if (sw.on.size) toast(`Отмечено: ${sw.on.size}`);
    S.placed = true; save(); startSweep(); render(); scrollTo(0, 0);
  },
  ref: d => { refTab = d.t; render(); },
  'w-learn': d => { const k = 'r' + d.id; if (!S.cards[k] || S.cards[k].known) S.cards[k] = { due: 0, st: 0 }; save(); toast('Добавлено в изучение'); render(); },
  flag: d => {
    const id = +d.id; S.flags ||= {};
    if (S.flags[id]) delete S.flags[id]; else S.flags[id] = Date.now();
    save(); toast(S.flags[id] ? 'Отмечено: пришли список из «Настроек», я исправлю' : 'Отметка снята');
    document.querySelectorAll(`[data-act="flag"][data-id="${id}"]`).forEach(b => { b.outerHTML = flagBtn(id); });
  },
  'flags-copy': () => {
    const txt = flagText();
    const ok = () => toast('Список скопирован');
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => prompt('Скопируй список:', txt));
    else prompt('Скопируй список:', txt);
  },
  'flags-share': () => navigator.share ? navigator.share({ title: 'Плохие переводы', text: flagText() }).catch(() => {}) : actions['flags-copy'](),
  'flags-clear': () => { if (confirm('Очистить список отмеченных переводов?')) { S.flags = {}; save(); render(); } },
  'w-known': d => { S.cards['r' + d.id] = knownCard(Date.now(), 60 + rnd(120)); save(); toast('Отмечено как известное'); render(); },
  lifexp: () => sendLifeXp(),
  export: () => {
    flush();
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `czech-progress-${dayKey()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  reset: () => { if (confirm('Удалить весь прогресс на этом устройстве? Это нельзя отменить.')) { S = blank(); flush(); go('home'); render(); } },
};
let lastInput = null;
document.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') lastInput = e.target; });
document.addEventListener('pointerdown', e => { if (e.target.closest('[data-act="dia"]')) e.preventDefault(); });
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el.dataset); }
});
document.addEventListener('submit', e => {
  if (e.target.dataset.form === 'typed') { e.preventDefault(); answerTyped(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.set) {
    const v = t.value;
    S.settings[t.dataset.set] = v === 'true' ? true : v === 'false' ? false : +v;
    save(); toast('Сохранено');
  }
  if (t.id === 'imp' && t.files[0]) {
    t.files[0].text().then(txt => {
      const s = JSON.parse(txt);
      if (!s || s.v !== 1 || !s.cards) throw new Error('не тот файл');
      if (!confirm(`Заменить прогресс на этом устройстве данными из файла (${Object.keys(s.cards).length} карточек)?`)) return;
      S = { ...blank(), ...s, settings: { ...DEFAULTS, ...s.settings } }; flush(); toast('Загружено'); render();
    }).catch(err => toast('Ошибка: ' + err.message));
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'dq') { refQuery = e.target.value; $('#dres').innerHTML = dictResults(refQuery); }
});
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.key !== 'Enter') return;
  const r = route.split('/')[0];
  if (r === 'words' && ws && ws.i < ws.q.length) {
    if ((e.key === ' ' || e.key === 'Enter') && !ws.shown) { e.preventDefault(); ws.shown = true; render(); }
    else if (ws.shown && '1234'.includes(e.key)) gradeWord(+e.key);
  } else if (qs && qs.cur && (r === 'lazy' || r === 'cases')) {
    if (qs.cur.answered === null && '1234'.includes(e.key) && qs.cur.options && !isTyped(qs.cur)) answerChoice(+e.key - 1);
    else if (e.key === 'Enter' && qs.cur.answered !== null) { e.preventDefault(); nextQ(); }
    else if (e.key === 'Enter' && qs.cur.t === 'table' && qs.cur.answered === null) { e.preventDefault(); checkTable(); }
  }
});
addEventListener('hashchange', onRoute);

// ---------- start ----------
(async () => {
  try {
    await loadData();
  } catch (err) {
    view().innerHTML = `<div class="loading">Не удалось загрузить словарь: ${esc(err.message)}<br><button data-act="reload" onclick="location.reload()">Повторить</button></div>`;
    return;
  }
  onRoute();
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !local) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
