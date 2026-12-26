import { review, preview, knownCard, ivlLabel } from './fsrs.js';
import * as cz from './czech.js';
import * as PR from './pron.js';
import * as AS from './aspect.js';
import * as TR from './translate.js';
import * as OR from './ortho.js';
import * as EX from './exphr.js';
import { TEXTS } from './texts.js';
// hand-written drills that share one item shape: pron = pronouns and numerals, asp = aspect, bych/aby, word order
const DRILL = { pron: PR, asp: AS, orth: OR };
const DRILL_ID = { pron: 'n|', asp: 'a|', orth: 'o|' };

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
function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
}
function capLike(form, model) {
  return model && model[0] !== model[0].toLowerCase() ? form[0].toUpperCase() + form.slice(1) : form;
}

// ---------- state ----------
const KEY = 'czech-trainer-v1';
const DEFAULTS = { newPerDay: 10, retention: 0.9, acad: 3, tts: true, caseMode: 'choice', prod: true, lazyLen: 15, goal: 15 };
let S = load();

function blank() {
  return { v: 1, cards: {}, settings: { ...DEFAULTS }, days: {}, caseStat: {}, caseTot: {}, errs: {}, flags: {}, placed: false, created: Date.now() };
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
  if (r === 'lazy' || r === 'game') return qs && qs.cur && qs.cur.t !== 'word' ? 'c' : 'w';
  if (r === 'ref') return refTab === 'dict' || refTab === 'phr' ? 'w' : 'c';
  if (['words', 'placement', 'sweep', 'word'].includes(r)) return 'w';
  return null;
}
document.addEventListener('pointerdown', activity, true);
document.addEventListener('keydown', activity, true);

// ---------- data ----------
let W = [], SENT = [], CLOZE = [], PHR = [], PAIRS = [], VAL = [];
let byWord = new Map(), byWordPos = new Map(), clozeByKey = new Map(), verbIds = [];
let byRank = [], rankPos = [], acadIds = [], nounPool = [], adjPool = [], clozeByCase = {};

async function loadData() {
  const get = n => fetch('data/' + n).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); });
  [W, SENT, CLOZE, PHR, PAIRS, VAL] = await Promise.all(['words.json', 'sentences.json', 'cloze.json', 'phrases.json', 'pairs.json', 'valency.json'].map(get));
  for (const w of W) { if (!byWord.has(w.w)) byWord.set(w.w, w); if (!byWordPos.has(w.w + '|' + w.p)) byWordPos.set(w.w + '|' + w.p, w); }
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
  CLOZE.forEach((c, i) => clozeByKey.set(clozeKey(i), i));
  migrateMisses();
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
function speak(text, rate = 0.95) {
  if (!('speechSynthesis' in window)) return toast('Озвучка не поддерживается');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'cs-CZ';
  const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('cs'));
  if (v) u.voice = v;
  u.rate = rate;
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
    h += noteHtml(w.id);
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
  if (g > 1) S.xp = (S.xp || 0) + 1;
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
const LAZY_MIX = [['word', 0.4], ['cloze', 0.18], ['fix', 0.08], ['tf', 0.07], ['prep', 0.06], ['gov', 0.09], ['verb', 0.08], ['pron', 0.07], ['asp', 0.06], ['orth', 0.05]];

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
    // never offer the same case in the other number (do práce / do prací): both would be grammatical
    for (const c of cl.c) for (const i of [c - 1, c + 6]) (w.f[i] || '').split('/').filter(Boolean).forEach(x => exclude.add(x));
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
const clozeKey = k => SENT[CLOZE[k].s][0] + '|' + CLOZE[k].a;
function genCloze(focus) { return clozeItem(pickCloze(focus)); }
function pickCloze(focus) {
  let k = null;
  const c = focus || weighted([2, 3, 4, 6, 7], caseWeights([2, 3, 4, 6, 7]));
  const list = clozePool(c);
  for (let t = 0; t < 40; t++) {
    const x = pick(list);
    if (qs.recent.has('c' + x)) continue;
    k = x;
    if (CLOZE[x].c.length === 1) break;
  }
  if (k == null) k = pick(list);           // everything was used recently: allow a repeat
  return k;
}
function clozeItem(k) {
  qs?.recent.add('c' + k);
  const cl = CLOZE[k];
  const [sent, ru] = SENT[cl.s];
  const ans = sent.slice(cl.a, cl.b);
  const { wrong, accept } = clozeOptions(cl, ans);
  const key = clozeKey(k);
  return choiceItem({ t: 'cloze', k, sent, ru, ans, accept, cases: cl.c, w: cl.w, prep: cl.p, why: cl.r, spec: { t: 'cloze', id: 'c|' + key, key } }, ans, wrong);
}
function genPrep(focus) {
  let list = cz.PREP_Q;
  if (focus) list = list.filter(x => x[1] === focus);
  const [p, c, ctx] = pick(list);
  return prepItem(p, c, ctx);
}
function prepItem(p, c, ctx) {
  const label = n => `${n}. pád — ${cz.CASES[n].cz}`;
  const wrong = shuffle([2, 3, 4, 6, 7].filter(x => x !== c)).map(label);
  return choiceItem({ t: 'prep', p, ctx, cases: [c], spec: { t: 'prep', id: `p|${p}|${c}`, p, c, ctx } }, label(c), wrong);
}
// real phrases seen in sentences: preposition + adjective + noun (v hlavním městě, na celý den) — never invented combinations
// phrases that are real but wrong for this drill: no plural (zdraví), a set name (Štědrý den), an odd sense
const CONS_BAD = new Set(['poslední|doba|s7', 'horký|počasí|na6', 'hustý|mlha|pro4', 'štědrý|den|*']);
const NO_PL = new Set(['zdraví', 'počasí', 'štěstí', 'mládí', 'dětství', 'zboží']);
const consOk = (x, tag) => !CONS_BAD.has(`${W[x[0]].w}|${W[x[1]].w}|${tag}`) && !CONS_BAD.has(`${W[x[0]].w}|${W[x[1]].w}|*`);
const consFit = it => (qs.pools ||= {})['cons' + it.p + it.c] ||= pairPool().filter(x => consOk(x, it.p + it.c) && (x[3] || '').split(' ').some(t => t.startsWith(it.p + it.c) && t.length === (it.p + it.c).length + 1));
function genCons(focus) {
  let list = cz.CONSTRUCT.filter(it => consFit(it).length >= 3);
  if (focus) list = list.filter(x => x.c === focus);
  if (!list.length) return genCloze(focus);
  const it = weighted(list, caseWeights(list.map(x => x.c)));
  const fit = consFit(it);
  for (let t = 0; t < 30; t++) {
    const x = pick(fit);
    const nums = x[3].split(' ').filter(t => t.startsWith(it.p + it.c)).map(t => t.slice(-1)).filter(n => n === 's' || !NO_PL.has(W[x[1]].w));
    if (!nums.length) continue;
    const num = pick(nums.includes('p') && it.pl ? ['p'] : nums);
    if (it.pl && num !== 'p') continue;
    const item = consItem(it, W[x[0]], W[x[1]], num);
    if (item) return item;
  }
  return genCloze(focus);
}
function consItem(it, adj, noun, num) {
  {
    const gk = noun.w === 'dítě' && num === 'p' ? 'F' : cz.genderKey(noun.g);   // děti: malé děti
    const make = (c, variant) => {
      const a = cz.adjForm(adj, c, num, gk);
      const cell = noun.f[(c - 1) + (num === 'p' ? 7 : 0)] || '';
      const n = variant ? cell.split('/') : [cell.split('/')[0]];
      return n.filter(Boolean).map(x => `${cz.vocalize(it.p, a)} ${a} ${x}`);
    };
    const ans = make(it.c)[0];
    if (!ans) return null;
    const accept = new Set(make(it.c, true).map(s => s.toLowerCase()));
    for (const s of [...accept]) accept.add(s.replace(/^(\S+)/, it.p));
    const oc = {};
    for (const c of [1, 2, 3, 4, 6, 7]) for (const f of make(c, true)) oc[f.toLowerCase()] ||= c;
    const wrong = shuffle(uniq([2, 3, 4, 6, 7, 1].filter(c => c !== it.c).flatMap(c => make(c)).filter(s => !accept.has(s.toLowerCase()))));
    if (wrong.length < 3) return null;
    const ci = cz.CONSTRUCT.indexOf(it);
    const spec = { t: 'cons', id: `k|${ci}|${adj.w}|${noun.w}|${num}`, ci, a: adj.w, n: noun.w, num };
    const ruN = noun.ru.split(/[,;(]/)[0].trim(), ruA = adj.ru.split(/[,;(]/)[0].trim();
    return choiceItem({ t: 'cons', p: it.p, hint: it.hint, num, adj: adj.id, noun: noun.id, ans, accept, cases: [it.c], ruHint: `${ruA} + ${ruN}`, spec, oc }, ans, wrong);
  }
}
function genTable(focus) {
  const known = new Set(learnedIds());
  let pool = nounPool.filter(id => known.has(id));
  if (pool.length < 30) pool = nounPool.filter(id => rankPos[id] < 2500);
  const w = W[pick(pool)];
  const cells = [1, 2, 3, 5, 6, 8, 9, 10, 12, 13];   // never nominative sg or vocative
  let hide = shuffle(cells.slice()).slice(0, 5);
  if (focus) hide = uniq([focus - 1, focus + 6, ...hide]).slice(0, 5);
  return tableItem(w, hide);
}
function tableItem(w, hide) {
  return { t: 'table', w: w.id, hide: hide.slice().sort((a, b) => a - b), cases: [], typed: true, spec: { t: 'table', id: 't|' + w.w, w: w.w, hide } };
}

// ---------- pronouns (mi / mně, ho / něj), svůj / jeho, numerals with case: hand-written sentences ----------
function genHand(d, focus) {
  const M = DRILL[d];
  let list = M.ITEMS.map((_, i) => i);
  if (focus) { const f = list.filter(i => M.ITEMS[i][5] === focus); if (f.length >= 5) list = f; }
  let k = null;
  for (let t = 0; t < 30 && k == null; t++) { const x = pick(list); if (!qs.recent.has(d + x)) k = x; }
  return pronItem(k ?? pick(list), d);
}
const genPron = focus => genHand('pron', focus);
const genAsp = () => genHand('asp');
const genOrth = () => genHand('orth');
// translation from Russian: typed whole phrase, several right versions, the learner may overrule the check
const TRSRC = { tr: TR.ITEMS, phr: EX.ITEMS };
function genTr(src = 'tr') {
  const list = TRSRC[src].map((_, i) => i);
  let k = null;
  for (let t = 0; t < 30 && k == null; t++) { const x = pick(list); if (!qs.recent.has(src + x)) k = x; }
  return trItem(k ?? pick(list), src);
}
function trItem(i, src = 'tr') {
  qs?.recent.add(src + i);
  const it = TRSRC[src][i];
  return { t: 'tr', src, i, ru: it[0], note: it[2], group: src === 'phr' ? EX.GROUPS[it[3]] || '' : '', ans: TR.shown(it), vars: TR.variants(it), all: TR.shownAll(it),
    options: [], correct: 0, cases: [], spec: { t: 'tr', id: (src === 'tr' ? 't|' : 'p|') + it[0], ru: it[0], src } };
}
// ---------- dictation: hear a real sentence, type it ----------
let dictCache = null;
function dictPool() {
  if (dictCache) return dictCache;
  const seen = new Set(), all = [], mine = [];
  for (const cl of CLOZE) {
    if (seen.has(cl.s)) continue;
    seen.add(cl.s);
    const [t, ru] = SENT[cl.s];
    const n = t.split(/\s+/).length;
    if (!ru || n < 4 || n > 11 || !(cl.m || cl.d <= 4000)) continue;
    all.push(cl.s);
    if (cl.m || familiar(cl.w)) mine.push(cl.s);
  }
  return dictCache = mine.length >= 80 ? mine : all;
}
function pickSent(recent) {
  const pool = dictPool();
  for (let t = 0; t < 30; t++) { const x = pick(pool); if (!recent || !recent.has('d' + x)) return x; }
  return pick(pool);
}
const genDict = () => dictItem(pickSent(qs.recent));
function dictItem(s) {
  qs?.recent.add('d' + s);
  const [text, ru] = SENT[s];
  return { t: 'dict', s, text, ru, ans: text, options: [], correct: 0, cases: [], spec: { t: 'dict', id: 'd|' + text, text } };
}
function answerDict() {
  const q = qs.cur;
  if (!q || q.answered !== null) return;
  const raw = ($('.typein input')?.value || '').trim();
  const val = TR.norm(raw), right = TR.norm(q.text);
  if (!val) return;
  const ok = val === right;
  q.typed = raw; q.userAns = raw;
  if (!ok) {
    const d = trDiff(val, right), pretty = q.text.split(' ');
    q.diff = { ...d, words: pretty.length === d.words.length ? pretty : d.words };
    q.near = cz.stripDiacritics(val) === cz.stripDiacritics(right);
  }
  q.answered = ok ? 0 : -1;
  record(q, ok);
  render();
}
// word-level edit distance with the path: which words of the right version the answer lacks or has wrong
function trDiff(my, right) {
  const a = my.split(' '), b = right.split(' ');
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? (j ? 0 : i) : j));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const mark = new Array(b.length).fill(false);
  for (let i = a.length, j = b.length; i > 0 || j > 0;) {
    if (i && j && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { if (a[i - 1] !== b[j - 1]) mark[j - 1] = true; i--; j--; }
    else if (j && d[i][j] === d[i][j - 1] + 1) { mark[j - 1] = true; j--; }
    else i--;
  }
  return { dist: d[a.length][b.length], mark, words: b };
}
function answerTr() {
  const q = qs.cur;
  if (!q || q.answered !== null) return;
  const raw = ($('.typein input')?.value || '').trim();
  const val = TR.norm(raw);
  if (!val) return;
  const ok = q.vars.includes(val);
  q.typed = raw; q.userAns = raw;
  if (!ok) {
    const best = q.vars.map((v, j) => ({ ...trDiff(val, v), j })).sort((x, y) => x.dist - y.dist)[0];
    const pretty = (q.all[best.j] || '').split(' ');
    q.diff = { ...best, words: pretty.length === best.words.length ? pretty : best.words };
    q.near = q.vars.some(v => cz.stripDiacritics(v) === cz.stripDiacritics(val));
  }
  q.prevErr = q.spec && S.errs[q.spec.id] ? { ...S.errs[q.spec.id] } : null;
  q.answered = ok ? 0 : -1;
  record(q, ok);
  if (qs.mode === 'exam') return nextQ();
  render();
}
// "my version is right too": undo the miss
function trOverrule() {
  const q = qs.cur;
  if (!q || q.t !== 'tr' || q.answered === 0) return;
  q.answered = 0; q.overruled = true;
  qs.ok++; S.xp = (S.xp || 0) + 1; today().ok++;
  const id = q.spec.id;
  if (q.prevErr) S.errs[id] = q.prevErr; else delete S.errs[id];
  if (qs.again?.has(id) && !q.prevErr) { qs.again.delete(id); qs.queue = qs.queue.filter(x => x !== id); qs.len--; }
  const l = qs.log.findLast(x => x.q === q); if (l) l.ok = true;
  save(); render();
}
function pronItem(i, d = 'pron') {
  qs?.recent.add(d + i);
  const M = DRILL[d];
  const [s, a, w, ru, rule, c, hint] = M.ITEMS[i];
  const [before, after] = s.split('___');
  const accept = a.split('|');
  const whole = s === '___';
  return choiceItem({ t: 'pron', d, i, before, after, ru, rule, hint: hint || '', topic: M.topicOf(rule), ans: accept[0], full: before + accept[0] + after, whole, choiceOnly: whole,
    accept: new Set(accept.map(x => x.toLowerCase())), cases: c ? [c] : [], spec: { t: 'pron', id: DRILL_ID[d] + s + (whole ? accept[0] : ''), d, s, a: accept[0] } },
    accept[0], shuffle(w.split('|')));
}

// ---------- government: verbs, adjectives, nouns and bookish phrases with their case ----------
const valKey = v => v[0] + '|' + v[1];
const govCase = g => +(g.match(/\+(\d)/) || [])[1] || 0;
const govClean = g => g.replace(/\s*\(.*\)/, '');
const govLabel = g => { const m = govClean(g).match(/^(?:(\S+) )?\+(\d)$/); return m ? (m[1] ? `${m[1]} + ${m[2]}. pád` : `${m[2]}. pád`) : g; };
function genGov(focus) {
  let list = VAL.map((_, i) => i);
  if (focus) { const f = list.filter(i => govCase(VAL[i][1]) === focus); if (f.length) list = f; }
  let k = null;
  for (let t = 0; t < 30 && k == null; t++) { const x = pick(list); if (!qs.recent.has('v' + valKey(VAL[x]))) k = x; }
  if (k == null) k = pick(list);
  return govItem(k, Math.random() < 0.4 ? 'which' : 'fill');
}
function govItem(k, mode) {
  const v = VAL[k], [head, gov, ru, before, after, opts] = v, key = valKey(v);
  qs?.recent.add('v' + key);
  const c = govCase(gov);
  const base = { t: 'gov', key, head, gov, ru, before, after, full: before + opts[0] + after, cases: c ? [c] : [], spec: { t: 'gov', id: 'g|' + key, key, m: mode } };
  if (mode === 'which') {
    // "which case does it take?" — distractors share the preposition or the case
    const ALSO = { 'zapomenout': ['+4'], 'dohodnout se': ['o +6'], 'hrát': ['na +6'], 'strach': ['o +4', 'před +7'], 'chopit se': ['+4'] };
    const own = new Set([...VAL.filter(x => x[0] === head).map(x => govClean(x[1])), ...(ALSO[head] || [])]);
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
// verbs of motion (one direction) make the future with po-/pů-: půjdu, pojedu, poletím — never "budu jít"
const MOTION_PO = new Set(['jít', 'jet', 'letět', 'běžet', 'nést', 'vést', 'vézt', 'lézt', 'hnát', 'plout', 'téct', 'kvést', 'růst']);
const poFut = (w, i) => personForms(w, i).map(f => (w.w === 'jít' ? 'pů' : 'po') + f);
const firstRu = w => w.ru.split(/[;,(]/)[0].trim();
const lemmaRf = w => w.rf ? `${w.w} ${w.rf}` : w.w;     // zeptat se, všimnout si
const withRf = (w, x) => w.rf && x ? `${x} ${w.rf}` : x;
function verbPool() {
  const cache = qs.pools ||= {};
  if (cache.verbs) return cache.verbs;
  const impersonal = new Set(['dít', 'stávat', 'podařit', 'týkat', 'zdát', 'dařit', 'záležet', 'pršet', 'sněžit', 'stýskat', 'mrzet', 'zachtít', 'ulevit', 'zbýt', 'zbývat', 'chybět', 'jednat']);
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
  const stem = w.w.endsWith('jít') && m.endsWith('šel') ? m.slice(0, -2) + 'l' : m;    // šel → šla, šli (but slyšel → slyšela)
  const r = w.rf ? ' ' + w.rf : '';
  return [['on', m + r], ['ona', stem + 'a' + r], ['já (муж.)', m + ' jsem' + r], ['ty (муж.)', w.rf ? `${m} ${w.rf}s` : m + ' jsi'], ['my', stem + 'i jsme' + r], ['oni', stem + 'i' + r]];
}
function verbItem(w, kind, fixed) {
  const asp = w.asp === 'pf' ? 'сов.' : w.asp === 'impf' ? 'несов.' : '';
  const base = { t: 'verb', kind, id: w.id, cases: [] };
  let i = 0;
  const done = (prompt, hint, accept, wrong, note) => {
    accept = uniq(accept);
    wrong = uniq(wrong).filter(x => x && !accept.includes(x.toLowerCase()));
    if (wrong.length < 3) return null;
    const ans = accept[0];
    const spec = { t: 'verb', id: `v|${w.w}|${kind}|${i}`, w: w.w, kind, i };
    return choiceItem({ ...base, prompt, hint, ans, accept: new Set(accept.map(x => x.toLowerCase())), note, spec }, ans, shuffle(wrong));
  };
  if (kind === 'conj') {
    i = fixed ?? rnd(6);
    const acc = personForms(w, i).map(x => withRf(w, x));
    const others = [0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => withRf(w, w.f[j].split('/')[0]));
    const note = w.asp === 'pf' ? 'у совершенного вида эта форма — будущее время' : 'настоящее время';
    return done(`${PERS[i]} + ${lemmaRf(w)}`, `${firstRu(w)} · ${asp} · ${w.asp === 'pf' ? 'будущее' : 'настоящее'}`, acc, [...others, w.f[7]], note);
  }
  if (kind === 'past') {
    const forms = pastForms(w);
    i = fixed ?? rnd(forms.length);
    const wrong = forms.filter((_, j) => j !== i).map(x => x[1]);
    const acc = [forms[i][1]];
    if (w.rf && i === 3) acc.push(`${w.f[6].split('/')[0]} jsi ${w.rf}`);    // zeptal ses = zeptal jsi se
    return done(`${forms[i][0]} + ${lemmaRf(w)}`, `${firstRu(w)} · прошедшее время`, acc, shuffle(wrong).concat(withRf(w, w.f[2])),
      'прошедшее: -l/-la/-li + jsem, jsi, jsme, jste (в 3-м лице без связки)' + (w.rf ? `; ${w.rf} стоит после связки: ${w.f[6].split('/')[0]} jsem ${w.rf}, ty: ${w.f[6].split('/')[0]} ${w.rf}s` : ''));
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
    return done(`${lemmaRf(w)} → ?`, `${firstRu(w)} · ${asp} вид → ${other}`, pair.map(x => x.w), [...similar.slice(0, 2), ...close],
      `пара: ${w.w} (${asp}) — ${pair.map(x => x.w).join(', ')}`);
  }
  if (kind === 'fut') {
    i = fixed ?? rnd(6);
    if (MOTION_PO.has(w.w)) return done(`${PERS[i]} + ${w.w}`, `${firstRu(w)} · будущее время`, poFut(w, i),
      [`${BUDU[i]} ${w.w}`, w.f[i].split('/')[0], ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => poFut(w, j)[0])],
      `глагол движения: будущее = ${w.w === 'jít' ? 'pů' : 'po'}- + настоящее (${poFut(w, 0)[0]}, ${poFut(w, 1)[0]}…); «${BUDU[i]} ${w.w}» — ошибка`);
    if (w.w === 'být') return done(`${PERS[i]} + být`, 'быть · будущее время', [BUDU[i]],
      [`${BUDU[i]} být`, w.f[i].split('/')[0], ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => BUDU[j])],
      'у být будущее — сами формы budu, budeš, bude, budeme, budete, budou; «budu být» — ошибка');
    if (w.asp === 'pf') {
      return done(`${PERS[i]} + ${lemmaRf(w)}`, `${firstRu(w)} · будущее время (сов. вид)`, personForms(w, i).map(x => withRf(w, x)),
        [w.rf ? `${BUDU[i]} ${w.rf} ${w.w}` : `${BUDU[i]} ${w.w}`, withRf(w, w.f[6].split('/')[0]), ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(j => withRf(w, w.f[j].split('/')[0]))],
        'совершенный вид: будущее = формы «настоящего» (udělám). «budu udělat» — ошибка');
    }
    if (w.asp !== 'impf') return null;
    const pf = (w.pair || []).map(x => byWord.get(x)).find(x => x && x.p === 'verb');
    const fut = j => w.rf ? `${BUDU[j]} ${w.rf} ${w.w}` : `${BUDU[j]} ${w.w}`;      // budu se ptát
    const wrong = [withRf(w, w.f[i].split('/')[0]), ...(pf ? [w.rf ? `${BUDU[i]} ${w.rf} ${pf.w}` : `${BUDU[i]} ${pf.w}`] : []), ...(w.rf ? [`${BUDU[i]} ${w.w} ${w.rf}`] : []), ...[0, 1, 2, 3, 4, 5].filter(j => j !== i).map(fut)];
    return done(`${PERS[i]} + ${lemmaRf(w)}`, `${firstRu(w)} · будущее время (несов. вид)`, [fut(i)], wrong.slice(0, 2).concat(shuffle(wrong.slice(2))),
      'несовершенный вид: будущее = budu, budeš… + инфинитив' + (w.rf ? `; ${w.rf} стоит сразу после budu: ${fut(0)}` : ''));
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

// ---------- mistakes: one list for every exercise, repeated after 10 min, 1, 3, 7 and 21 days ----------
const ERR_STEPS = [10 * 60e3, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
const errDue = (now = Date.now()) => Object.values(S.errs).filter(e => e.due <= now).length;
const errTotal = () => Object.keys(S.errs).length;
function errItem(sp) {
  const word = (w, p) => byWordPos.get(w + '|' + p);
  if (sp.t === 'cloze') { const k = clozeByKey.get(sp.key); return k == null ? null : clozeItem(k); }
  if (sp.t === 'prep') return prepItem(sp.p, sp.c, sp.ctx);
  if (sp.t === 'cons') { const it = cz.CONSTRUCT[sp.ci], a = word(sp.a, 'adj'), n = word(sp.n, 'noun'); return it && a && n && n.f ? consItem(it, a, n, sp.num) : null; }
  if (sp.t === 'table') { const w = word(sp.w, 'noun'); return w && w.f ? tableItem(w, sp.hide) : null; }
  if (sp.t === 'gov') { const k = VAL.findIndex(v => valKey(v) === sp.key); return k < 0 ? null : govItem(k, sp.m); }
  if (sp.t === 'verb') { const w = word(sp.w, 'verb'); return w && w.f ? verbItem(w, sp.kind, sp.i) : null; }
  if (sp.t === 'pron') { const d = sp.d || 'pron', i = DRILL[d].ITEMS.findIndex(x => x[0] === sp.s && (x[0] !== '___' || x[1].split('|')[0] === sp.a)); return i < 0 ? null : pronItem(i, d); }
  if (sp.t === 'tr') { const src = sp.src || 'tr', i = TRSRC[src].findIndex(x => x[0] === sp.ru); return i < 0 ? null : trItem(i, src); }
  if (sp.t === 'dict') { const i = SENT.findIndex(x => x[0] === sp.text); return i < 0 ? null : dictItem(i); }
  if (sp.t === 'fix') { const k = clozeByKey.get(sp.key); return k == null ? null : fixItem(k); }
  if (sp.t === 'build') { const k = clozeByKey.get(sp.key); return k == null ? null : buildItem(k); }
  return null;
}
function noteErr(q, ok) {
  const sp = q.spec;
  if (!sp) return;
  const now = Date.now(), e = S.errs[sp.id];
  if (!ok) {
    S.errs[sp.id] = { s: sp, b: 0, due: now + ERR_STEPS[0], n: (e ? e.n : 0) + 1, my: q.timeout ? '(не успел)' : q.userAns, at: now };
    q.errNew = !e;
    if (qs && qs.mode === 'errs' && !qs.again.has(sp.id)) { qs.again.add(sp.id); qs.queue.push(sp.id); qs.len++; }
    return;
  }
  if (!e || (e.due > now && !(qs && qs.mode === 'errs'))) return;   // a right answer elsewhere counts only when the repeat is due
  e.b++;
  if (e.b >= ERR_STEPS.length) { delete S.errs[sp.id]; q.errDone = true; } else e.due = now + ERR_STEPS[e.b];
}
// an error that is due, of the given exercise types, as a ready question
function dueErrItem(types) {
  const now = Date.now();
  const list = Object.entries(S.errs).filter(([id, e]) => e.due <= now && types.includes(e.s.t === 'pron' ? e.s.d || 'pron' : e.s.t === 'tr' ? e.s.src || 'tr' : e.s.t) && !qs.recent.has('e' + id));
  if (!list.length) return null;
  const [id, e] = list.sort((a, b) => a[1].due - b[1].due)[0];
  qs.recent.add('e' + id);
  const it = errItem(e.s);
  if (!it) delete S.errs[id];
  return it;
}
function errLater(e) {
  const ms = e.due - Date.now();
  if (ms <= 0) return 'сейчас';
  if (ms < 3600e3) return `через ${Math.max(1, Math.round(ms / 60e3))} мин`;
  if (ms < 20 * 3600e3) return `через ${Math.round(ms / 3600e3)} ч`;
  return `через ${ivlLabel(Math.round(ms / DAY))}`;
}
// ---------- export of mistakes for a review by an AI tutor ----------
const AI_ASK = () => `Я готовлюсь к экзамену по чешскому в университет (уровень B2, родной язык русский). Ниже мои ошибки из тренажёра (версия ${APP_VERSION}). ` +
  'В каждом пункте «Правильно» — правильный ответ тренажёра, а «Мой ответ» — то, что я выбрал или написал, и тренажёр засчитал это как ошибку. ' +
  'Не путай их: мой ответ тренажёр НЕ считал верным. Если думаешь, что сам правильный ответ тренажёра неверен, скажи об этом отдельно. ' +
  'Для каждой коротко объясни правило и почему мой ответ неверный, дай 2–3 похожих примера с переводом. ' +
  'В конце напиши, какие темы мне повторить в первую очередь.';
function describeQ(q) {
  const cs = c => `${c}. pád (${cz.CASES[c].cz})`;
  if (q.t === 'word') { const w = W[q.id]; return q.dir === 'cs' ? `Перевод слова: ${w.w} (${posLabel(w)}). Правильно: ${w.ru}` : `Слово по-чешски: «${w.ru}». Правильно: ${w.w}`; }
  if (q.t === 'cloze') {
    const cl = CLOZE[q.k], w = W[q.w];
    return `Форма слова в предложении: «${q.sent.slice(0, cl.a)}___${q.sent.slice(cl.b)}» (${w.w} — ${w.ru}). Правильно: ${q.ans} — ${q.cases.map(cs).join(' или ')}${q.prep ? `, после «${q.prep}»` : ''}.${q.ru ? ` Перевод: ${q.ru}` : ''}`;
  }
  if (q.t === 'gov') return `Управление: ${q.head} (${q.ru}). «${q.before}___${q.after}». Правильно: ${q.mode === 'which' ? govLabel(q.gov) : q.ans} — ${q.head} ${govLabel(q.gov)}. Пример: ${q.full}`;
  if (q.t === 'verb') {
    const title = { conj: 'спряжение', past: 'прошедшее время', asp: 'видовая пара', fut: 'будущее время' }[q.kind];
    return `Глагол, ${title}: ${q.prompt} (${q.hint}). Правильно: ${q.ans}. ${q.note}`;
  }
  if (q.t === 'fix') return `Найди ошибку: «${q.parts.map(x => x.w || x.s).join('')}». Ошибка: ${q.bad} → правильно ${q.b.ans} — ${q.cases.map(cs).join(' или ')}.${q.b.ru ? ` Перевод: ${q.b.ru}` : ''}`;
  if (q.t === 'build') return `Собрать предложение по переводу «${q.ru}». Правильно: ${q.sent}`;
  if (q.t === 'dict') return `Диктант: на слух «${q.text}». Перевод: ${q.ru}`;
  if (q.t === 'tr') return `${q.src === 'phr' ? 'Фраза к экзамену' : 'Перевод с русского'}: «${q.ru}». Правильно: ${q.ans}${q.all.length > 1 ? ` (можно и: ${q.all.slice(1, 3).join('; ')})` : ''}`;
  if (q.t === 'pron') return q.whole ? `Порядок слов: перевод «${q.ru}». Правильно: ${q.ans}` : `${DRILL[q.d].TOPICS[q.topic]}: «${q.before}___${q.after}»${q.hint ? ` (${q.hint})` : ''}. Правильно: ${q.ans}. Перевод: ${q.ru}`;
  if (q.t === 'tf') return `Верно ли написано: «${tfText(q)}»? ${q.correct === 0 ? 'Да, верно.' : `Нет: правильно ${q.b.ans}.`} ` + describeQ(q.b);
  if (q.t === 'prep') return `Падеж после предлога: ${q.p} + ?${q.ctx ? ` (${q.ctx})` : ''}. Правильно: ${cs(q.cases[0])}`;
  if (q.t === 'cons') return `Словосочетание: ${q.p} + ${W[q.adj].w} ${W[q.noun].w}${q.num === 'p' ? ', мн. ч.' : ''} (${q.ruHint}; ${q.hint}). Правильно: ${q.ans}`;
  if (q.t === 'table') {
    const w = W[q.w], cells = (q.spec?.hide || q.hide);
    return `Склонение: ${w.w} (${w.ru}, ${cz.GENDER[w.g] || ''}, vzor ${w.v}). Правильно: ` + cells.map(i => `${(i % 7) + 1}. ${i < 7 ? 'ед.' : 'мн.'} ${w.f[i]}`).join(', ');
  }
  return '';
}
function errLine(n, text, my, times) {
  return `${n}. ${text}` + (my ? `\n   Мой ответ: ${myText(my)}` : '') + (times > 1 ? `\n   Ошибался: ${times} раз(а)` : '');
}
// all saved mistakes (or only those due), newest first
function errsText(onlyDue) {
  const now = Date.now();
  const list = Object.values(S.errs).filter(e => !onlyDue || e.due <= now).sort((a, b) => (b.at || 0) - (a.at || 0));
  const lines = [];
  for (const e of list) {
    const q = errItem(e.s);
    if (q) lines.push(errLine(lines.length + 1, describeQ(q), e.my, e.n));
  }
  return lines.length ? `${AI_ASK()}\n\n${lines.join('\n\n')}` : '';
}
function sessionErrsText() {
  const lines = qs.log.filter(x => !x.ok).map((x, i) => errLine(i + 1, describeQ(x.q), x.q.timeout ? '(не успел)' : x.q.userAns, 1));
  return lines.length ? `${AI_ASK()}\n\n${lines.join('\n\n')}` : '';
}
function copyText(txt, okMsg = 'Скопировано — вставь в чат с ИИ') {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* no clipboard */ }
    ta.remove();
    toast(ok ? okMsg : 'Не получилось скопировать — используй «Поделиться»');
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(() => toast(okMsg), fallback);
  else fallback();
}
function shareText(txt, title) {
  if (navigator.share) return navigator.share({ title, text: txt }).catch(() => {});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
  a.download = `ошибки-чешский-${dayKey()}.txt`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function renderErrList() {
  const now = Date.now();
  const list = Object.values(S.errs).sort((a, b) => (b.at || 0) - (a.at || 0));
  const due = list.filter(e => e.due <= now).length;
  let h = `<div class="sess-top"><button class="icon-btn" data-act="back">‹ Назад</button></div><h1>Ошибки</h1>`;
  if (!list.length) { view().innerHTML = h + '<p class="muted">Ошибок пока нет. Они появятся, когда ошибёшься в заданиях или игре.</p>'; return; }
  h += `<p class="small muted">Всего ${list.length}, пора повторить ${due}. Выгрузка — это текст с просьбой к ИИ: вставь его в чат, и он разберёт каждую ошибку.</p>
    <div class="row"><button class="btn-primary btn-wide" data-act="errs-copy">📋 Скопировать все</button><button class="btn-wide" data-act="errs-share">Поделиться</button></div>
    ${due && due < list.length ? `<button class="btn-wide" data-act="errs-copy" data-due="1">Скопировать только те, что пора повторить (${due})</button>` : ''}
    <button class="btn-wide" data-act="errs-start">Повторить сейчас</button>
    <ul class="list errlist">`;
  for (const e of list.slice(0, 200)) {
    const q = errItem(e.s);
    if (!q) continue;
    h += `<li><div><div>${esc(describeQ(q))}</div>${e.my ? `<div class="small bad-ans">мой ответ: ${esc(e.my)}</div>` : ''}
      <div class="small muted">шаг ${e.b + 1} из ${ERR_STEPS.length} · повтор ${errLater(e)}${e.n > 1 ? ` · ошибался ${e.n} раз(а)` : ''}</div></div></li>`;
  }
  view().innerHTML = h + '</ul>';
}

function migrateMisses() {
  // older versions kept sentence and government misses apart
  for (const m of S.caseMiss || []) if (CLOZE[m.k]) {
    const key = clozeKey(m.k), id = 'c|' + key;
    S.errs[id] ||= { s: { t: 'cloze', id, key }, b: 0, due: m.due, n: 1 };
  }
  for (const m of S.valMiss || []) {
    const id = 'g|' + m.key;
    S.errs[id] ||= { s: { t: 'gov', id, key: m.key, m: 'fill' }, b: 0, due: m.due, n: 1 };
  }
  if (S.caseMiss || S.valMiss) { delete S.caseMiss; delete S.valMiss; save(); }
}

// ---------- game: survival (3 lives, a clock on every question) and blitz (60 seconds) ----------
const GAME_MIX = [['word', 0.28], ['cloze', 0.18], ['fix', 0.1], ['gov', 0.14], ['verb', 0.12], ['cons', 0.08], ['prep', 0.06], ['pron', 0.08], ['asp', 0.06], ['orth', 0.05]];
const BLITZ_MS = 60e3;
const GAME_MS = { blitz: 60e3, tf: 60e3, pairs: 90e3 };
const GAME_NAME = { survival: 'Выживание', blitz: 'Блиц', tf: 'Верно или ошибка', pairs: 'Пары' };
const timed = g => !!GAME_MS[g.mode];
let gameTick = null;
const qLimit = g => Math.max(5, 14 - g.level) * 1000;          // survival: less time on every level
function gameOver() {
  const g = qs && qs.game;
  return !!g && (g.lives <= 0 || (timed(g) && Date.now() >= g.end));
}
function armTimer() {
  const g = qs.game, q = qs.cur;
  if (g.mode === 'survival') { q.t0 = Date.now(); q.deadline = q.t0 + qLimit(g); }
  clearInterval(gameTick);
  gameTick = setInterval(() => {
    if (!qs || !qs.game || route.split('/')[0] !== 'game') { clearInterval(gameTick); return; }
    const now = Date.now(), cur = qs.cur;
    const bar = $('.gtimer i');
    if (timed(g)) {
      const left = Math.max(0, g.end - now);
      if (bar) bar.style.width = Math.min(100, 100 * left / GAME_MS[g.mode]) + '%';
      const sec = $('.gclock'); if (sec) sec.textContent = Math.ceil(left / 1000) + ' с';
      if (!left) { clearInterval(gameTick); nextQ(); }
      return;
    }
    if (!cur || cur.answered !== null) return;
    const left = Math.max(0, cur.deadline - now);
    if (bar) { bar.style.width = (100 * left / (cur.deadline - cur.t0)) + '%'; bar.classList.toggle('low', left < 3000); }
    if (!left) { cur.answered = -1; cur.timeout = true; record(cur, false); gameAnswer(cur, false); }
  }, 100);
}
function gameAnswer(q, ok) {
  const g = qs.game, now = Date.now();
  if (ok) {
    g.combo++; g.right++; g.maxCombo = Math.max(g.maxCombo, g.combo);
    const mult = g.combo >= 10 ? 4 : g.combo >= 6 ? 3 : g.combo >= 3 ? 2 : 1;
    const speed = g.mode === 'survival' ? Math.ceil(Math.max(0, q.deadline - now) / 1000) : 0;
    q.gain = 10 * mult + speed; g.score += q.gain;
    if (g.right % 8 === 0) {
      g.level++; q.levelUp = true;
      if (g.mode === 'survival' && g.lives < 3) { g.lives++; q.lifeUp = true; }
      if (timed(g)) g.end += 5000;
    }
    render();
    setTimeout(() => { if (qs && qs.cur === q) nextQ(); }, q.levelUp ? 1100 : 550);
  } else {
    g.combo = 0;
    if (g.mode === 'survival') g.lives--; else g.end -= 3000;
    if (q.t === 'tf') q.fx = true;
    render();
    $('.card.q')?.classList.add('shake');
    // blitz keeps its pace; survival stops to show why
    if (timed(g)) setTimeout(() => { if (qs && qs.cur === q) nextQ(); }, q.t === 'tf' || q.t === 'fix' ? 2200 : 1300);
  }
}
function finishGame() {
  clearInterval(gameTick);
  const g = qs.game;
  if (g.done) return;
  g.done = true;
  S.game ||= { best: {}, played: 0 };
  g.record = g.score > (S.game.best[g.mode] || 0);
  if (g.record) S.game.best[g.mode] = g.score;
  S.game.played++;
  g.xp = Math.round(g.score / 10);
  S.xp = (S.xp || 0) + g.xp;
  save();
}
function gameTop() {
  const g = qs.game, q = qs.cur;
  const hearts = g.mode === 'survival' ? `<span class="hearts">${'♥'.repeat(Math.max(0, g.lives))}<i>${'♥'.repeat(Math.max(0, 3 - g.lives))}</i></span>` : `<span class="gclock">${Math.ceil(Math.max(0, g.end - Date.now()) / 1000)} с</span>`;
  const mult = g.combo >= 10 ? 4 : g.combo >= 6 ? 3 : g.combo >= 3 ? 2 : 1;
  return `<div class="ghud"><button class="icon-btn" data-act="quit" aria-label="Выйти">✕</button>${hearts}
      <span class="combo${mult > 1 ? ' hot' : ''}">${g.combo ? `серия ${g.combo}${mult > 1 ? ` · ×${mult}` : ''}` : ''}</span>
      <span class="spacer"></span><span class="glvl">ур. ${g.level}</span><b class="gscore">${g.score}</b></div>
    <div class="gtimer"><i style="width:${timed(g) ? Math.min(100, 100 * Math.max(0, g.end - Date.now()) / GAME_MS[g.mode]) : q && q.answered === null ? 100 : 0}%"></i></div>
    ${q && q.gain ? `<div class="gain">+${q.gain}${q.levelUp ? ` · уровень ${g.level}!${q.lifeUp ? ' ♥+1' : ''}` : ''}</div>` : ''}`;
}
function renderGameStart() {
  const best = S.game?.best || {};
  const card = (m, ico, title, sub) => `<div class="tile tap wide game-tile" style="--c:${({ survival: '#10b981', blitz: '#f43f5e', tf: '#8b5cf6', pairs: '#0ea5e9' })[m]}" data-act="game-start" data-g="${m}">
    <div class="t-ico">${ico}</div><div class="t-txt"><b>${title}</b><span>${sub}</span></div><span class="t-chip">рекорд ${best[m] || 0}</span></div>`;
  view().innerHTML = `<h1>Игра</h1>
    <p class="muted small">Вопросы из всего сразу: слова, предложения, управление, глаголы, конструктор. Серия правильных ответов умножает очки, каждые 8 верных — новый уровень. Ошибки попадают в «Ошибки».</p>
    <div class="tiles">${card('survival', '♥', 'Выживание', '3 жизни, таймер на каждый вопрос — с каждым уровнем быстрее')}
    ${card('blitz', '⚡', 'Блиц', '60 секунд: сколько успеешь. Ошибка −3 с, новый уровень +5 с')}
    ${card('tf', '✓✗', 'Верно или ошибка', '60 секунд: правильно ли написано? Тапай «верно» или «ошибка» — учит замечать ошибки')}
    ${card('pairs', '🔗', 'Пары', '90 секунд: соединяй чешские слова с переводом, 5 пар на доску')}</div>
    <div class="card"><div class="row"><b>Уровень ${levelInfo().n}</b><span class="spacer"></span><span class="small muted">${S.xp || 0} XP · игр сыграно: ${S.game?.played || 0}</span></div>
    <div class="xpbar"><i style="width:${levelInfo().p * 100}%"></i></div><p class="small muted">XP дают все правильные ответы в приложении, в игре — ещё и очки / 10.</p></div>`;
}
function levelInfo() {
  const xp = S.xp || 0;
  let n = 1;
  while (50 * n * (n + 1) / 2 <= xp) n++;
  const lo = 50 * (n - 1) * n / 2, hi = 50 * n * (n + 1) / 2;
  return { n, xp, p: (xp - lo) / (hi - lo), toNext: hi - xp };
}


// ---------- drills that work best for an exam: find the error, true/false, build the sentence, pairs, mock exam ----------
const WORD_RE = /[\p{L}\d]+(?:-[\p{L}\d]+)*/gu;
const CLITIC = new Set(['jsem', 'jsi', 'jsme', 'jste', 'se', 'si', 'mi', 'ti', 'mu', 'ho', 'jí', 'ji', 'nám', 'vám', 'jim', 'bych', 'bys', 'by', 'bychom', 'byste']);
function splitWords(text, out) {
  for (const m of text.matchAll(/([\p{L}\d]+(?:-[\p{L}\d]+)*)|([^\p{L}\d]+)/gu)) out.push(m[1] ? { w: m[1] } : { s: m[2] });
}
// a correct sentence with one wrong form: tap the wrong word
function genFix(focus) {
  for (let t = 0; t < 8; t++) { const it = fixItem(pickCloze(focus)); if (it) return it; }
  return genCloze(focus);
}
function fixItem(k) {
  const b = clozeItem(k);
  const wrong = b.options.filter((_, i) => i !== b.correct);
  if (!wrong.length) return null;
  const bad = wrong[0];
  const cl = CLOZE[k];
  const parts = [];
  splitWords(b.sent.slice(0, cl.a), parts);
  const gi = parts.length;
  parts.push({ w: bad, gap: true });
  splitWords(b.sent.slice(cl.b), parts);
  const idx = parts.map((x, i) => x.w ? i : -1).filter(i => i >= 0);
  return { t: 'fix', k, b, bad, parts, idx, options: idx.map(i => parts[i].w), correct: idx.indexOf(gi), cases: b.cases, choiceOnly: true,
    spec: { t: 'fix', id: 'x|' + clozeKey(k), key: clozeKey(k) } };
}
// right or wrong? half of them are right
function genTf() {
  const t = weighted(['cloze', 'cons', 'gov'], [0.6, 0.25, 0.15]);
  let src = null;
  if (t === 'cons') src = genCons();
  else if (t === 'gov') { const g = genGov(); src = g.mode === 'fill' ? g : govItem(VAL.findIndex(v => valKey(v) === g.key), 'fill'); }
  if (!src || !src.options || src.t === 'cloze' && !src.sent) src = genCloze();
  return tfItem(src);
}
function tfItem(src) {
  const wrong = src.options.filter((_, i) => i !== src.correct);
  const right = !wrong.length || Math.random() < 0.5;
  const shown = right ? src.ans : wrong[0];
  return { t: 'tf', b: src, shown, options: ['Верно', 'Ошибка'], correct: right ? 0 : 1, cases: src.cases, spec: src.spec, choiceOnly: true };
}
function tfParts(q) {      // text before, the form shown, text after
  const b = q.b;
  if (b.t === 'cloze') { const cl = CLOZE[b.k]; return [b.sent.slice(0, cl.a), q.shown, b.sent.slice(cl.b)]; }
  if (b.t === 'gov') return [b.before, q.shown, b.after];
  return ['', q.shown, ''];
}
const tfText = q => tfParts(q).join('');
// the answer in the true/false game, said so that an AI tutor cannot misread it
const tfMine = (wasRight, shown) => wasRight
  ? `в задании «верно или ошибка» мне показали правильный вариант «${shown}», а я решил, что там ошибка`
  : `в задании «верно или ошибка» мне показали НЕВЕРНЫЙ вариант «${shown}», а я решил, что так правильно`;
function myText(my) {     // older saved answers from the true/false game
  const m = /^(Верно|Ошибка) \(было написано: (.*)\)$/.exec(my || '');
  return m ? tfMine(m[1] === 'Ошибка', m[2]) : my;
}
// build the Czech sentence from tiles; one extra tile is a wrong form of the key word
let buildCache = null;
function buildPool() {
  if (buildCache) return buildCache;
  const ok = i => {
    const cl = CLOZE[i], [sent, ru] = SENT[cl.s];
    const n = (sent.match(WORD_RE) || []).length;
    return ru && cl.c.length === 1 && n >= 3 && n <= 9 && (cl.m || (cl.d <= 5000 && rankPos[cl.w] < 3000)) && !/[,;:"„“()]/.test(sent);
  };
  return buildCache = CLOZE.map((_, i) => i).filter(ok);
}
function genBuild(focus) {
  let list = buildPool();
  if (focus) { const f = list.filter(i => CLOZE[i].c.includes(focus)); if (f.length) list = f; }
  const mine = list.filter(i => familiar(CLOZE[i].w) || CLOZE[i].m);
  if (mine.length > 30) list = mine;
  let k = pick(list);
  for (let t = 0; t < 30 && qs.recent.has('b' + k); t++) k = pick(list);
  return buildItem(k);
}
function buildItem(k) {
  qs?.recent.add('b' + k);
  const cl = CLOZE[k], [sent, ru] = SENT[cl.s];
  const words = sent.match(WORD_RE) || [];
  const gi = (sent.slice(0, cl.a).match(WORD_RE) || []).length;
  const low = words.map((w, i) => i === 0 && !(byWord.get(w) && /^\p{Lu}/u.test(byWord.get(w).w)) ? w[0].toLowerCase() + w.slice(1) : w);
  const { wrong } = clozeOptions(cl, words[gi]);
  const extra = wrong.length ? [wrong[0][0].toLowerCase() + wrong[0].slice(1)] : [];
  const tiles = shuffle([...low.map(w => ({ w, real: true })), ...extra.map(w => ({ w, real: false }))]);
  return { t: 'build', k, sent, ru, words: low, gi, tiles, picked: [], end: (sent.match(/[.!?…]+$/) || ['.'])[0], cases: cl.c, w: cl.w,
    options: null, correct: 0, spec: { t: 'build', id: 'b|' + clozeKey(k), key: clozeKey(k) } };
}
function buildTap(i) {
  const q = qs?.cur;
  if (!q || q.t !== 'build' || q.answered !== null || q.picked.includes(i)) return;
  q.picked.push(i);
  if (q.picked.length === q.words.length) return checkBuild(q);
  render();
}
function buildUntap(i) {
  const q = qs?.cur;
  if (!q || q.answered !== null) return;
  q.picked = q.picked.filter(x => x !== i);
  render();
}
function checkBuild(q) {
  const got = q.picked.map(i => q.tiles[i].w.toLowerCase()), want = q.words.map(w => w.toLowerCase());
  const exact = got.join(' ') === want.join(' ');
  const same = [...got].sort().join(' ') === [...want].sort().join(' ');
  const clOk = want.every((w, i) => !CLITIC.has(w) || got[i] === w);
  q.wrongForm = q.picked.some(i => !q.tiles[i].real);
  let ok = exact;
  if (!exact && same && clOk) { ok = true; q.alt = true; q.note = 'Слова верные, порядок другой. В чешском он свободнее русского, но сравни с оригиналом.'; }
  else if (!exact && same) q.note = 'Слова верные, но <b>se, si, jsem, jsi, mi, ti, mu, ho…</b> в чешском стоят на <b>втором месте</b> в предложении: «Včera <b>jsem</b> ho viděl», «Jmenuju <b>se</b> Petr».';
  else if (q.wrongForm) { const bad = q.tiles[q.picked.find(i => !q.tiles[i].real)].w; q.note = `Лишняя плитка: <b class="strike">${esc(bad)}</b> — нужна форма <b>${esc(q.words[q.gi])}</b>.`; }
  q.answered = ok ? 0 : -1;
  q.userAns = got.join(' ');
  record(q, ok);
  if (qs.mode === 'exam') return nextQ();
  if (qs.game) return gameAnswer(q, ok);
  render();
}
function renderBuild(q) {
  const placed = q.picked.map(i => `<button class="tl on" data-act="untile" data-i="${i}">${esc(q.tiles[i].w)}</button>`).join('');
  let h = `<div class="hint">Собери по-чешски</div><div class="prompt ru-prompt">${esc(q.ru)}</div>
    <div class="build-line${q.answered === null ? '' : q.answered === 0 ? ' ok' : ' bad'}">${placed || '<span class="muted small">тапай слова по порядку</span>'}${q.picked.length ? `<span class="end">${esc(q.end)}</span>` : ''}</div>`;
  if (q.answered === null) {
    h += `<div class="tiles-pool">${q.tiles.map((t, i) => `<button class="tl${q.picked.includes(i) ? ' used' : ''}" data-act="tile" data-i="${i}"${q.picked.includes(i) ? ' disabled' : ''}>${esc(t.w)}</button>`).join('')}</div>
      <p class="small muted">Слов в предложении: ${q.words.length}. Одна плитка лишняя — неверная форма.</p>`;
  }
  return h;
}
// pairs: five Czech words and their translations
function matchItem() {
  const now = Date.now();
  const learned = learnedIds();
  const due = shuffle(learned.filter(id => S.cards['r' + id].due <= now));
  const pool = learned.length >= 20 ? shuffle(learned) : byRank.slice(0, 1500).filter(() => Math.random() < 0.05);
  const ids = [], seen = new Set();
  for (const id of [...due, ...pool, ...shuffle(byRank.slice(0, 2000))]) {
    const w = W[id], ru = firstRu(w);
    if (ids.length >= 5) break;
    if (!ru || seen.has(ru) || seen.has(w.w) || qs.recent.has('w' + id) || w.ru.length > 60) continue;
    seen.add(ru); seen.add(w.w); ids.push(id); qs.recent.add('w' + id);
  }
  return { t: 'match', ids, right: shuffle([...ids]), sel: null, done: new Set(), miss: new Set(), bad: null, cases: [], options: null, correct: 0 };
}
function matchTap(side, id) {
  const q = qs?.cur;
  if (!q || q.t !== 'match' || q.answered !== null || q.done.has(id)) return;
  q.bad = null;
  if (!q.sel || q.sel.side === side) { q.sel = { side, id }; return render(); }
  const other = q.sel; q.sel = null;
  if (other.id === id) {
    q.done.add(id);
    if (qs.game) { const g = qs.game; g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo); g.score += 5 * Math.min(4, 1 + Math.floor(g.combo / 4)); }
  } else {
    q.miss.add(side === 'l' ? id : other.id);
    q.bad = [other, { side, id }];
    if (qs.game) { qs.game.combo = 0; qs.game.end -= 2000; }
  }
  if (q.done.size < q.ids.length) return render();
  // board cleared: every word counts as a review, right if it was matched on the first try
  q.answered = q.miss.size ? -1 : 0;
  for (const wid of q.ids) {
    const ok = !q.miss.has(wid);
    record({ t: 'word', id: wid, dir: 'cs', cases: [], options: [W[wid].ru], correct: 0, answered: ok ? 0 : -1, userAns: ok ? '' : '(не та пара)' }, ok);
  }
  if (qs.game) {
    const g = qs.game;
    g.right += q.ids.length - q.miss.size;
    if (!q.miss.size) g.score += 20;
    g.level++; g.end += 4000;
    q.gain = q.miss.size ? 0 : 20; q.levelUp = true;
    render();
    setTimeout(() => { if (qs && qs.cur === q) nextQ(); }, 500);
    return;
  }
  render();
}
function renderMatch(q) {
  const cell = (side, id) => {
    const txt = side === 'l' ? W[id].w : firstRu(W[id]);
    let cls = 'mt';
    if (q.done.has(id)) cls += ' done';
    else if (q.sel && q.sel.side === side && q.sel.id === id) cls += ' sel';
    else if (q.bad && q.bad.some(b => b.side === side && b.id === id)) cls += ' bad shake';
    return `<button class="${cls}" data-act="mt" data-s="${side}" data-id="${id}"${q.done.has(id) ? ' disabled' : ''}>${esc(txt)}</button>`;
  };
  return `<div class="hint">Соедини пары</div><div class="match"><div>${q.ids.map(id => cell('l', id)).join('')}</div><div>${q.right.map(id => cell('r', id)).join('')}</div></div>`;
}
// mock exam: a fixed mix of everything, typed answers, no hints until the end
const EXAM_PLAN = [['word', 6], ['cloze', 7], ['gov', 4], ['verb', 4], ['pron', 4], ['asp', 3], ['orth', 3], ['prep', 3], ['fix', 3], ['build', 3]];
const EXAM_PART = { word: 'Лексика', cloze: 'Падежи в предложении', gov: 'Управление', verb: 'Глаголы', prep: 'Предлоги', fix: 'Поиск ошибок', build: 'Порядок слов', pron: 'Местоимения и числа', asp: 'Вид, bych/aby, порядок слов', orth: 'Правописание' };
function examResult() {
  const by = {};
  for (const { q, ok } of qs.log) { const t = q.t === 'tf' ? q.b.t : q.t; const x = by[t] ||= [0, 0]; x[1]++; if (ok) x[0]++; }
  const pct = qs.n ? Math.round(100 * qs.ok / qs.n) : 0;
  S.exams ||= [];
  if (!qs.saved) { qs.saved = true; S.exams.push({ at: Date.now(), pct, by }); if (S.exams.length > 30) S.exams.shift(); save(); }
  const verdict = pct >= 85 ? 'Отлично — уровень экзамена есть с запасом' : pct >= 70 ? 'Хорошо — на экзамене этого скорее хватит' : pct >= 55 ? 'На грани — подтяни слабые темы ниже' : 'Пока рано — начни со слабых тем';
  const rows = Object.entries(by).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t, [ok, n]]) => {
    const p = Math.round(100 * ok / n);
    return `<div class="hrow"><span>${esc(EXAM_PART[t] || t)}</span><div class="htrack"><i class="${p >= 80 ? 'good' : p >= 55 ? 'mid' : 'weak'}" style="width:${Math.max(3, p)}%"></i></div><b>${ok}/${n}</b></div>`;
  }).join('');
  const hist = S.exams.slice(-6, -1).map(e => `${new Date(e.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' })}: ${e.pct}%`).join(' · ');
  return `<div class="result"><div class="ring big-ring" style="--p:${pct / 100}"><b>${pct}%</b></div><h1>Пробный экзамен: ${qs.ok} из ${qs.n}</h1><p class="muted">${verdict}</p></div>
    <div class="card"><b>По темам</b><div class="hbars">${rows}</div>${hist ? `<p class="small muted">Прошлые попытки: ${esc(hist)}</p>` : ''}
    <p class="small muted">Все ошибки уже в «Ошибках» — там они с разбором. Оценка ориентировочная, не официальная.</p></div>
    <button class="btn-primary btn-wide" data-act="errs-start">Разобрать ошибки сейчас</button>`;
}

const GEN = { word: genWord, cloze: genCloze, prep: genPrep, cons: genCons, table: genTable, gov: genGov, verb: genVerb, fix: genFix, tf: genTf, build: genBuild, match: matchItem, pron: genPron, asp: genAsp, tr: () => genTr('tr'), phr: () => genTr('phr'), orth: genOrth, dict: genDict };
const isTyped = q => qs.typed && !!q.accept && !q.choiceOnly && q.t !== 'prep' && q.t !== 'word' && q.t !== 'fix' && q.t !== 'tf';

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
  const ok = id => familiar(id) || rankPos[id] < 4000;
  const odd = new Set(['spojený stát']);   // set phrases that live only in the plural
  let pool = PAIRS.filter(([a, n, c]) => ok(a) && ok(n) && (c >= 2 || (familiar(a) && familiar(n))) && !odd.has(W[a].w + ' ' + W[n].w));
  if (pool.length < 50) pool = PAIRS.filter(([, , c]) => c >= 2);
  return cache.pairs = pool.length ? pool : PAIRS;
}

function startQuiz(kind, opts = {}) {
  qs = { kind, mode: opts.mode || 'mix', focus: opts.focus || null, len: opts.len || 20, i: 0, ok: 0, n: 0,
    recent: new Set(), cur: null, started: Date.now(), typed: !!opts.typed, auto: kind === 'lazy', log: [] };
  if (kind === 'game') {
    const g = opts.game;
    qs.mode = 'game'; qs.len = 100000; qs.auto = true; qs.typed = false;
    qs.game = { mode: g, lives: 3, score: 0, combo: 0, maxCombo: 0, level: 1, right: 0,
      end: GAME_MS[g] ? Date.now() + GAME_MS[g] : 0, best: (S.game?.best || {})[g] || 0 };
  }
  if (qs.mode === 'exam') {
    qs.plan = shuffle(EXAM_PLAN.flatMap(([t, n]) => Array(n).fill(t)));
    qs.len = qs.plan.length; qs.typed = true; qs.focus = null;
  }
  if (qs.mode === 'errs') {
    // due ones first; with nothing due, the closest ones early
    const now = Date.now();
    const all = Object.entries(S.errs).sort((a, b) => a[1].due - b[1].due);
    const due = all.filter(([, e]) => e.due <= now);
    qs.queue = (due.length ? due : all).slice(0, qs.len).map(([id]) => id);
    qs.len = qs.queue.length; qs.again = new Set(); qs.early = !due.length;
  }
  nextQ();
}
function genNext() {
  const { kind, mode, focus } = qs;
  if (mode === 'errs') {
    while (qs.queue.length) {
      const id = qs.queue.shift(), e = S.errs[id];
      if (!e) continue;
      const it = errItem(e.s);
      if (it) return it;
      delete S.errs[id];
    }
    return null;
  }
  if (mode === 'exam') {
    for (let t = 0; t < 5; t++) { const it = GEN[qs.plan[qs.i]](); if (it) return it; }
    return genCloze();
  }
  if (kind === 'game' && qs.game.mode === 'tf') return genTf();
  if (kind === 'game' && qs.game.mode === 'pairs') return matchItem();
  if (kind === 'game') {
    if (Math.random() < 0.15) { const it = dueErrItem(['cloze', 'prep', 'gov', 'verb', 'cons']); if (it) return it; }
    return GEN[weighted(GAME_MIX.map(x => x[0]), GAME_MIX.map(x => x[1]))]();
  }
  // every fourth question or so: a mistake whose repeat is due
  const types = kind === 'lazy' ? ['cloze', 'prep', 'gov', 'verb', 'fix', 'pron', 'asp', 'orth'] : mode === 'mix' ? ['cloze', 'cons', 'prep', 'gov', 'fix', 'build', 'pron', 'asp', 'orth'] : [mode];
  if (Math.random() < 0.25) { const it = dueErrItem(types); if (it && (!focus || !it.cases.length || it.cases.includes(focus))) return it; }
  if (kind === 'lazy') {
    const t = weighted(LAZY_MIX.map(x => x[0]), LAZY_MIX.map(x => x[1]));
    return GEN[t]();
  }
  if (mode === 'mix') return GEN[weighted(['cloze', 'cons', 'prep', 'gov', 'fix', 'build', 'pron', 'asp', 'orth'], [0.25, 0.15, 0.06, 0.11, 0.08, 0.07, 0.12, 0.1, 0.06])](focus);
  return GEN[mode](focus);
}
function nextQ() {
  if (qs.i >= qs.len || gameOver()) { qs.cur = null; if (qs.game) finishGame(); return render(); }
  const cur = genNext();
  if (!cur) { qs.len = qs.i; qs.cur = null; save(); return render(); }
  qs.i++;
  qs.cur = cur;
  qs.cur.answered = null;
  qs.cur.typedOk = null;
  if (qs.game) armTimer();
  render();
  if (qs.cur.t === 'dict') speak(qs.cur.text);
  if (qs.cur.t === 'table' || qs.cur.t === 'tr' || qs.cur.t === 'dict' || (isTyped(qs.cur) && qs.cur.t !== 'fix')) setTimeout(() => $('input.cell, .typein input')?.focus(), 30);
}
function updateCase(c, ok) {
  const s = S.caseStat[c] ||= { ok: 0, n: 0 };
  s.ok = s.ok * 0.97 + (ok ? 1 : 0); s.n = s.n * 0.97 + 1;
  const tt = S.caseTot[c] ||= { ok: 0, n: 0 };
  tt.ok += ok ? 1 : 0; tt.n++;
}
const skillOf = q => q.t === 'pron' ? q.d || 'pron' : q.t === 'tr' ? q.src || 'tr' : q.t;
function bump(k, ok) {
  const t = today(); (t.act ||= {})[k] = (t.act[k] || 0) + 1;
  const st = (S.tstat ||= {})[k] ||= { ok: 0, n: 0 };
  st.n++; if (ok) st.ok++;
}
function record(q, ok) {
  qs.n++; if (ok) { qs.ok++; S.xp = (S.xp || 0) + 1; }
  const t = today(); t.n++; if (ok) t.ok++;
  bump(skillOf(q), ok);
  if (qs.mode === 'errs') t.er = (t.er || 0) + 1;
  for (const c of q.cases || []) updateCase(c, ok);
  noteErr(q, ok);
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
  q.userAns = q.t === 'tf' ? tfMine(q.correct === 0, q.shown) : q.t === 'fix' ? `в задании «найди ошибку» указал на «${q.options[i]}», а ошибка была в «${q.bad}»` : q.options[i];
  const ok = i === q.correct;
  record(q, ok);
  if (qs.game) return gameAnswer(q, ok);
  if (qs.mode === 'exam') return nextQ();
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
  q.typed = val; q.userAns = val;
  q.near = !ok && [...q.accept].some(a => cz.stripDiacritics(a) === cz.stripDiacritics(val));
  record(q, ok);
  if (qs.mode === 'exam') return nextQ();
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
  const missed = q.hide.filter(i => !q.res[i].ok);
  q.userAns = missed.map(i => `${(i % 7) + 1}. ${i < 7 ? 'ед.' : 'мн.'}: ${q.res[i].v || '—'}`).join(', ');
  if (missed.length) q.spec = { ...q.spec, hide: missed };
  noteErr(q, !missed.length);
  qs.log.push({ q, ok: !missed.length });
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

// ---------- explanations: 1) why this case/form, 2) why this ending, 3) what was wrong with my answer ----------
const caseRu = c => `${c}. pád — ${cz.CASES[c].ru}`;
const numRu = n => n === 'p' ? 'мн. ч.' : 'ед. ч.';
const slotRu = i => i % 7 === 4 ? `5. п. (звательный — обращение: Petře!)` : `${(i % 7) + 1}. п. ${i < 7 ? 'ед.' : 'мн.'} ч.`;
// "na" has two cases: pick the meaning that goes with this one
function prepMeaning(p, c) {
  const parts = cz.prepInfo(p).split(' · ');
  const hit = parts.find(x => x.startsWith(c + '. pád'));
  return { one: (hit || parts[0] || '').replace(/^\d\. pád — /, ''), many: parts.length > 1 ? parts.join('; ') : '' };
}
function valNote(head, gov) { const v = VAL.find(x => x[0] === head && x[1] === gov) || VAL.find(x => x[0] === head); return v ? v[6] : ''; }
function reasonHtml(r, c) {
  if (!r) return '';
  const [k, a, b] = r;
  if (k === 'prep') {
    const m = prepMeaning(a, c);
    return `после предлога <b>${esc(a)}</b> → ${caseRu(c)}${m.one ? `: ${esc(m.one)}` : ''}` +
      (m.many ? `<div class="small muted">у «${esc(a)}» несколько падежей: ${esc(m.many)}</div>` : '');
  }
  if (k === 'gov') { const n = valNote(a, b); return `так управляет <b>${esc(a)} ${esc(govLabel(b))}</b>${n ? `<div class="small muted">${esc(n)}</div>` : ''}`; }
  if (k === 'qty') return `после <b>${esc(a)}</b> (количество или часть: сколько? чего?) существительное во 2. pád: kolik času, pět studentů, většina lidí`;
  if (k === 'time') return 'как долго? когда? → 4. pád без предлога: čekal jsem hodinu, celý den, každou sobotu';
  if (k === 'attr') return `«чего?» — слово зависит от существительного <b>${esc(a)}</b> → 2. pád, как по-русски: výsledky výzkumu — результаты исследования`;
  if (k === 'agent') return `пассив: <b>${esc(a)}</b> кем? чем? → 7. pád — тот, кто делает действие (как по-русски: привлекаются светом)`;
  if (k === 'be') return `<b>${esc(a)}</b> + кем? чем? → 7. pád: být učitelem — быть учителем, stát se lékařem — стать врачом`;
  if (k === 'obj') return `прямое дополнение: <b>${esc(a)}</b> кого? что? → 4. pád (винительный), без предлога`;
  if (k === 'dat') return `<b>${esc(a)}</b> кому? чему? → 3. pád (дательный)`;
  if (k === 'ins') return `способ, средство: <b>${esc(a)}</b> чем? → 7. pád: jet vlakem — ехать поездом, psát tužkou`;
  return '';
}
// ending: by analogy with the pattern word (vzor) the learner can look up
const prefixLen = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return i; };
const ALT = [['ch', 'š'], ['k', 'c'], ['h', 'z'], ['g', 'z'], ['r', 'ř']];
// sound changes the learner should see: pes → psa, stůl → stole, sestra → sestře
function stemNotes(lw, low) {
  const out = [];
  const fl = lw.slice(0, -2) + lw.slice(-1);
  if (/e[^aeiouyáéíóúůý]$/.test(lw) && !low.startsWith(lw) && low.startsWith(fl)) out.push(`беглое e: ${lw} → ${fl}-`);
  if (lw.includes('ů') && !low.includes('ů') && low.includes('o')) out.push('ů → o: stůl → stolu, dům → domu');
  const stem = lw.replace(/[aeoěuyí]$/, '');
  for (const [a, b] of ALT) if (stem.endsWith(a) && low.startsWith(stem.slice(0, -a.length) + b) && !low.startsWith(stem)) { out.push(`чередование ${a} → ${b} перед -e/-i: ${stem}- → ${stem.slice(0, -a.length) + b}-`); break; }
  return out;
}
function endingHtml(w, c, num, ans) {
  if (w.p === 'noun' && w.f) {
    const low = ans.toLowerCase(), lw = w.w.toLowerCase();
    const slots = (num || 's').split('').sort().reverse().map(n => (c - 1) + (n === 'p' ? 7 : 0));
    const idx = slots.find(i => (w.f[i] || '').split('/').includes(low)) ?? slots[0];
    const nr = numRu(idx < 7 ? 's' : 'p');
    const model = w.v && byWordPos.get(w.v + '|noun');
    const g = cz.GENDER[w.g] || '';
    const notes = stemNotes(lw, low);
    const tail = () => notes.length ? `<div class="small muted">${esc(notes.join('; '))}</div>` : '';
    if (w.v === 'mladý') return `<b>${esc(w.w)}</b> — ${esc(g)}, склоняется как прилагательное (${w.w.endsWith('á') ? 'mladá → mladou, mladé' : 'mladý → mladého, mladému'}): ${c}. п. ${nr} → <b>${esc(ans)}</b>`;
    if (prefixLen(low.replace(/ů/g, 'o'), lw.replace(/ů/g, 'o')) < 2) return `<b>${esc(w.w)}</b> — ${esc(g)}: ${c}. п. ${nr} → <b>${esc(ans)}</b> — особая форма (${esc(w.w)} → ${esc(ans)}), её надо запомнить`;
    if (model && model.f && model.w !== w.w) {
      const mw = model.w.toLowerCase();
      const vs = (model.f[idx] || '').split('/').filter(Boolean);
      const ew = low.slice(prefixLen(low, lw)), last = (x, y) => [x, y].map(z => z.slice(-Math.min(2, x.length, y.length)).replace('ě', 'e'));
      const zero = v => v.length < mw.length && v.slice(prefixLen(v, mw)) === '';   // žena → žen
      const hit = vs.find(v => { const em = v.slice(prefixLen(v, mw)); return em === '' && ew === '' || em && ew && last(em, ew)[0] === last(em, ew)[1] ||
        zero(v) && /[^aeiouyáéíóúůýě]$/.test(low); });
      if (hit && zero(hit) && ew.startsWith('e') && low.length >= lw.length) notes.push(`без окончания, и для удобства вставляется e: ${lw} → ${low}`);
      const many = vs.length > 1 ? ` (у ${esc(w.v)} здесь варианты: ${esc(vs.join(' / '))})` : '';
      if (hit) return `<b>${esc(w.w)}</b> — ${esc(g)}, склоняется как <b>${esc(w.v)}</b>: ${c}. п. ${nr} ${esc(w.v)} → ${esc(hit)}${many}, значит ${esc(w.w)} → <b>${esc(ans)}</b>${tail()}`;
      return `<b>${esc(w.w)}</b> — ${esc(g)}, образец ${esc(w.v)} (${esc(w.v)} → ${esc(vs.join(' / '))}), но у ${esc(w.w)} своя форма: ${c}. п. ${nr} → <b>${esc(ans)}</b> — её надо запомнить${tail()}`;
    }
    return `<b>${esc(w.w)}</b> — ${esc(g)}${w.v ? `, образец ${esc(w.v)}` : ''}: ${c}. п. ${nr} → <b>${esc(ans)}</b>${tail()}`;
  }
  if (w.p === 'adj' && w.a) {
    const stem = w.w.slice(0, -1);
    const end = ans.toLowerCase().startsWith(stem) ? ans.slice(stem.length) : '';
    return `<b>${esc(w.w)}</b> — ${w.a === 'h' ? 'твёрдый тип, как mladý' : 'мягкий тип, как jarní'}${end ? `: окончание <b>-${esc(end)}</b>` : ''} (таблица — в «Справке» → «Прилаг.»)`;
  }
  return '';
}
function nounSlots(w, form) {
  if (!w.f || !form) return [];
  const low = form.toLowerCase();
  return w.f.map((cell, i) => cell.split('/').includes(low) ? i : -1).filter(i => i >= 0);
}
function mineHtml(q) {
  const my = q.userAns;
  if (!my || q.answered === q.correct) return '';
  let why = '';
  if (q.t === 'cloze') {
    const w = W[q.w];
    const sl = nounSlots(w, my);
    if (sl.length) why = `это ${sl.slice(0, 3).map(slotRu).join(' / ')}, а нужен ${q.cases[0]}. п.${CLOZE[q.k].n.length === 1 ? ' ' + numRu(CLOZE[q.k].n) : ''}`;
  } else if (q.t === 'cons') {
    const c = q.oc && q.oc[my.toLowerCase()];
    if (c) why = `это ${caseRu(c)}, а после «${q.p}» в этом значении нужен ${q.cases[0]}. pád`;
  } else if (q.t === 'verb') {
    const w = W[q.id], low = my.toLowerCase();
    const fi = w.f.findIndex(x => x.split('/').includes(low));
    if (q.kind === 'asp') { const x = byWordPos.get(low + '|verb'); if (x) why = `${x.w} — «${firstRu(x)}», это другой глагол`; }
    else if (/^bud(u|eš|e|eme|ete|ou) /.test(low)) why = w.asp === 'pf' && low.endsWith(' ' + w.w) ? 'budu + совершенный вид — так не говорят' : `это будущее для «${PERS[BUDU.indexOf(low.split(' ')[0])]}»`;
    else if (fi >= 0 && fi < 6) why = `это форма для «${PERS[fi]}»${q.kind === 'fut' && w.asp === 'impf' ? ' — настоящее время' : ''}`;
    else if (fi === 6 || (q.kind === 'past' && low.includes('l'))) why = 'это прошедшее время' + (q.kind === 'past' ? ' для другого лица' : '');
    else if (fi === 7) why = 'это повелительное наклонение (приказ)';
  } else if (q.t === 'gov' && q.mode === 'fill') {
    why = `${q.head} требует ${govLabel(q.gov)}`;
  } else if (q.t === 'pron') {
    why = DRILL[q.d].FORM_INFO[my.toLowerCase()] || '';
  } else if (q.t === 'word') {
    const x = W.find(v => v.ru === my || v.w === my);
    if (x) why = `${x.w} — ${x.ru}`;
  }
  return `<div class="mine">Твой ответ <b>${esc(my)}</b>${why ? ` — ${esc(why)}` : ''}</div>`;
}
function verbWhyHtml(q) {
  const w = W[q.id];
  if (q.kind === 'conj') {
    const row = [0, 1, 2, 3, 4, 5].map(i => `${PERS[i].split(' ')[0]} <b>${esc(withRf(w, personForms(w, i).slice(-1)[0]))}</b>`).join(', ');
    return `${esc(lemmaRf(w))}: ${row}${w.asp === 'pf' ? '<div class="small muted">совершенный вид: эти формы значат будущее (napíšu — напишу)</div>' : ''}`;
  }
  if (q.kind === 'past') {
    const f = Object.fromEntries(pastForms(w)), r = w.rf ? ' ' + w.rf : '';
    const m = w.f[6].split('/')[0], pl = f.oni.slice(0, f.oni.length - r.length);
    return `on <b>${esc(f.on)}</b>, ona <b>${esc(f.ona)}</b>, oni <b>${esc(f.oni)}</b> · ${esc(m)} <b>jsem</b>${r} (я), ${w.rf ? `${esc(m)} <b>${w.rf}s</b>` : `${esc(m)} <b>jsi</b>`} (ты), ${esc(pl)} <b>jsme</b>${r} (мы), ${esc(pl)} <b>jste</b>${r} (вы)` +
      (w.rf ? `<div class="small muted">${w.rf} — второе слово в предложении, сразу после jsem/jsi: zeptal jsem se; jsi + ${w.rf} = ${w.rf}s</div>` : '') +
      '<div class="small muted">прошедшее = форма на -l + jsem/jsi/jsme/jste; в 3-м лице (on, ona, oni) связки нет: psal jsem, но on psal</div>';
  }
  if (q.kind === 'asp') {
    const pair = (w.pair || []).map(x => byWordPos.get(x + '|verb')).filter(Boolean);
    const [impf, pf] = w.asp === 'impf' ? [w, pair[0]] : [pair[0], w];
    if (!impf || !pf) return esc(q.note);
    return `<b>${esc(impf.w)}</b> — ${esc(firstRu(impf))} (несов.: процесс, повторение) ↔ <b>${esc(pf.w)}</b> — ${esc(firstRu(pf))} (сов.: результат, один раз)`;
  }
  if (q.kind === 'fut') {
    if (MOTION_PO.has(w.w)) return `<b>${esc(w.w)}</b> — глагол движения: будущее = <b>${w.w === 'jít' ? 'pů' : 'po'}-</b> + настоящее: ${[0, 1, 2, 3, 4, 5].map(i => `${PERS[i].split(' ')[0]} <b>${esc(poFut(w, i)[0])}</b>`).join(', ')}. «budu ${esc(w.w)}» — ошибка`;
    if (w.w === 'být') return 'у <b>být</b> будущее — это сами формы <b>budu, budeš, bude, budeme, budete, budou</b> (budu doma — буду дома). «budu být» — ошибка';
    return w.asp === 'pf'
      ? `<b>${esc(lemmaRf(w))}</b> — совершенный вид: будущее = формы «настоящего»: <b>${esc(q.ans)}</b>. «budu ${esc(w.w)}» — ошибка`
      : `<b>${esc(lemmaRf(w))}</b> — несовершенный вид: будущее = budu, budeš, bude… + инфинитив → <b>${esc(q.ans)}</b>`;
  }
  return esc(q.note);
}
// headline and numbered steps of the explanation for one question
function partsOf(q) {
  let h = '';
  const steps = [];
  if (q.t === 'cloze') {
    const c = q.cases[0], w = W[q.w];
    h += ` · <b>${esc(q.ans)}</b>`;
    steps.push(['Почему ' + c + '. pád', reasonHtml(q.why || (q.prep ? ['prep', q.prep] : null), c)]);
    steps.push(['Окончание', endingHtml(w, c, CLOZE[q.k].n, q.ans)]);
    if (q.ru) h += `<div class="ru">${esc(q.ru)}</div>`;
  } else if (q.t === 'gov') {
    h += ` · <b>${esc(q.head)}</b> ${esc(govLabel(q.gov))} — ${esc(q.ru)}`;
    const n = valNote(q.head, q.gov);
    if (n) steps.push(['Сравни с русским', esc(n)]);
    steps.push(['Пример', `${esc(q.full)}${speakBtn(q.full)}`]);
  } else if (q.t === 'dict') {
    if (q.answered !== 0 && q.diff) {
      h += `<div class="ru">Правильно: <b>${q.diff.words.map((w, i) => q.diff.mark[i] ? `<span class="tok ok">${esc(w)}</span>` : esc(w)).join(' ')}</b></div>`;
      if (q.near) h += '<div class="small muted">почти — ошибка только в диакритике (čárka, háček, kroužek)</div>';
    }
    steps.push(['Целиком', `${esc(q.text)}${speakBtn(q.text)}<div class="small muted">${esc(q.ru)}</div>`]);
  } else if (q.t === 'tr') {
    if (q.answered !== 0 && q.diff) {
      h += `<div class="ru">Ближайший верный: <b>${q.diff.words.map((w, i) => q.diff.mark[i] ? `<span class="tok ok">${esc(w)}</span>` : esc(w)).join(' ')}</b></div>`;
      if (q.near) h += '<div class="small muted">почти — не та диакритика</div>';
      h += `<button class="btn-small" data-act="tr-ok" style="margin-top:8px">Мой вариант тоже верный</button>`;
    } else h += q.overruled ? ' · засчитано по твоему решению' : '';
    steps.push(['Что тренирует', esc(q.note)]);
    steps.push(['Как сказать', `${esc(q.ans)}${speakBtn(q.ans)}${q.all.length > 1 ? `<div class="small muted">ещё можно: ${esc(q.all.slice(1, 4).join(' · '))}</div>` : ''}`]);
  } else if (q.t === 'pron') {
    h += ` · <b>${esc(q.ans)}</b>`;
    const alt = [...q.accept].filter(x => x !== q.ans.toLowerCase());
    if (alt.length) h += `<div class="small">тоже верно: ${esc(alt.join(', '))}</div>`;
    steps.push(['Правило', DRILL[q.d].RULES[q.rule]]);
    steps.push(['Целиком', `${esc(q.full)}${speakBtn(q.full)}<div class="small muted">${esc(q.ru)}</div>`]);
  } else if (q.t === 'verb') {
    h += ` · <b>${esc(q.ans)}</b>`;
    steps.push([{ conj: 'Все формы', past: 'Прошедшее', asp: 'Вид', fut: 'Будущее' }[q.kind], verbWhyHtml(q)]);
  } else if (q.t === 'cons') {
    const c = q.cases[0], adj = W[q.adj], noun = W[q.noun];
    const parts = q.ans.split(' ');
    h += ` · <b>${esc(q.ans)}</b>`;
    steps.push(['Почему ' + c + '. pád', reasonHtml(['prep', q.p], c)]);
    steps.push(['Прилагательное', endingHtml(adj, c, q.num, parts[1])]);
    steps.push(['Существительное', endingHtml(noun, c, q.num, parts.slice(2).join(' '))]);
  } else if (q.t === 'prep') {
    const m = prepMeaning(q.p, q.cases[0]);
    h += ` · <b>${esc(q.p)}</b> + ${caseRu(q.cases[0])}`;
    steps.push(['Значение', esc(m.one) + (m.many ? `<div class="small muted">у «${esc(q.p)}» несколько падежей: ${esc(m.many)}</div>` : '')]);
  } else if (q.t === 'word') {
    const w = W[q.id];
    h += ` · <b>${esc(w.w)}</b> — ${esc(w.ru)} ${flagBtn(w.id)}`;
    const g = grammarLine(w);
    if (g) h += `<div class="small">${g}</div>`;
  }
  return { h, steps };
}
function explainHtml(q) {
  if (q.answered === null || qs.mode === 'exam') return '';
  const ok = q.answered === q.correct;
  let h = `<div class="explain"><span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? 'Верно' : 'Неверно'}</span>`;
  let steps;
  if (q.t === 'fix' || q.t === 'tf' || q.t === 'build') {
    const base = q.t === 'build' ? (q.b ||= clozeItem(q.k)) : q.b;
    const x = partsOf(base);
    steps = x.steps;
    if (q.t === 'fix') {
      const picked = q.options[q.answered];
      h += ` · ошибка в <b class="strike">${esc(q.bad)}</b> → <b>${esc(base.ans)}</b>`;
      if (q.answered !== q.correct && picked) h += `<div class="mine">«${esc(picked)}» стоит правильно</div>`;
    } else if (q.t === 'tf') {
      h += q.correct === 0 ? ` · <b>${esc(base.ans)}</b> — написано правильно` : ` · не <b class="strike">${esc(q.shown)}</b>, а <b>${esc(base.ans)}</b>`;
    } else {
      h += q.note ? `<div class="small">${q.note}</div>` : '';
      if (q.answered !== q.correct || q.alt) h += `<div class="ru">Оригинал: <b>${esc(q.sent)}</b>${speakBtn(q.sent)}</div>`;
      steps = q.wrongForm ? steps : q.answered === q.correct ? steps.slice(0, 1) : [];
    }
    if (base.ru && q.t !== 'build') h += `<div class="ru">${esc(base.ru)}</div>`;
  } else {
    const x = partsOf(q);
    h += x.h; steps = x.steps;
    h += mineHtml(q);
  }
  const shown = steps.filter(x => x[1]);
  if (shown.length) h += `<div class="why">${shown.map(([t, b], i) => `<div class="step"><span class="n">${i + 1}</span><div><div class="st">${esc(t)}</div>${b}</div></div>`).join('')}</div>`;
  h += '</div>';
  const e = q.spec && S.errs[q.spec.id];
  if (!ok && q.spec) h = h.replace(/<\/div>$/, `<div class="small muted">↺ ${q.errNew ? 'добавлено в «Ошибки»' : 'в «Ошибках»'}, повтор через 10 мин</div></div>`);
  else if (ok && e && qs.mode === 'errs') h = h.replace(/<\/div>$/, `<div class="small muted">↺ следующий повтор ${errLater(e)} (шаг ${e.b + 1} из ${ERR_STEPS.length})</div></div>`);
  else if (ok && q.errDone) h = h.replace(/<\/div>$/, `<div class="small muted">✓ ошибка выучена и убрана из списка</div></div>`);
  if (qs.game) {
    if (ok) return '';
    if (q.timeout) h = h.replace('Неверно', 'Время вышло');
    return timed(qs.game) ? '' : h + `<button class="btn-primary btn-wide" data-act="next">${qs.game.lives > 0 ? 'Дальше' : 'Итоги'} <kbd>↵</kbd></button>`;
  }
  if (!ok || !qs.auto) h += `<button class="btn-primary btn-wide" data-act="next">Дальше <kbd>↵</kbd></button>`;
  return h;
}
function renderQuiz() {
  if (!qs.cur) return renderQuizDone();
  const q = qs.cur;
  let h = (qs.game ? gameTop() : quizTop()) + '<div class="card q">';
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
  } else if (q.t === 'dict') {
    h += `<div class="hint">Диктант: послушай и напиши</div>
      <div class="row dict-btns"><button class="btn-primary" data-act="say" data-t="${esc(q.text)}">🔊 Ещё раз</button><button data-act="say" data-slow="1" data-t="${esc(q.text)}">🐢 Медленно</button></div>`;
    if (q.answered === null) h += `<form class="typein" data-form="dict"><input autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" lang="cs" placeholder="Что услышал">
      <button class="btn-primary" type="submit">OK</button></form>${diaBar()}`;
    else h += `<div class="typein"><input class="${q.answered === 0 ? 'ok' : 'bad'}" value="${esc(q.typed)}" disabled></div>`;
  } else if (q.t === 'tr') {
    h += `<div class="hint">${q.src === 'phr' ? `Фраза к экзамену · ${esc(q.group)}` : 'Переведи на чешский'}</div><div class="prompt">${esc(q.ru)}</div>`;
    if (q.answered === null) h += `<form class="typein" data-form="tr"><input autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" lang="cs" placeholder="Напиши по-чешски">
      <button class="btn-primary" type="submit">OK</button></form>${diaBar()}`;
    else h += `<div class="typein"><input class="${q.answered === 0 ? 'ok' : 'bad'}" value="${esc(q.typed)}" disabled></div>`;
  } else if (q.t === 'pron') {
    const ok = q.answered === q.correct;
    const gap = q.answered === null ? '<span class="gap">___</span>' : `<span class="gap ${ok ? 'ok' : 'bad'}">${esc(q.ans)}</span>`;
    if (q.whole) h += `<div class="hint">Порядок слов: выбери правильное предложение</div><div class="prompt">${esc(q.ru)}</div>`;
    else h += `<div class="hint">${esc(DRILL[q.d].TOPICS[q.topic])}: вставь форму</div><div class="sent">${esc(q.before)}${gap}${esc(q.after)}</div>
      <div class="hint">${q.hint ? `<b>${esc(q.hint)}</b> · ` : ''}${esc(q.ru)}</div>`;
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'verb') {
    const title = { conj: 'Спряжение', past: 'Прошедшее время', asp: 'Видовая пара', fut: 'Будущее время' }[q.kind];
    h += `<div class="hint">${title}</div><div class="prompt">${esc(q.prompt)}</div><div class="hint">${esc(q.hint)}</div>`;
    h += isTyped(q) ? typeHtml(q) : optionsHtml(q);
  } else if (q.t === 'fix') {
    h += `<div class="hint">Найди ошибку: тапни неверное слово</div><div class="sent fixs">${q.parts.map((x, j) => {
      if (!x.w) return esc(x.s);
      const i = q.idx.indexOf(j);
      if (q.answered === null) return `<button class="tok" data-act="choose" data-i="${i}">${esc(x.w)}</button>`;
      if (x.gap) return `<span class="tok bad strike">${esc(x.w)}</span> <span class="tok ok">${esc(q.b.ans)}</span>`;
      return `<span class="tok${i === q.answered ? ' picked' : ''}">${esc(x.w)}</span>`;
    }).join('')}</div>`;
    if (q.answered === null && q.b.ru) h += `<div class="hint">${esc(q.b.ru)}</div>`;
  } else if (q.t === 'tf') {
    const [a, f, b] = tfParts(q), base = q.b;
    const done = q.answered !== null;
    const form = done && q.correct === 1 ? `<span class="gap bad strike">${esc(f)}</span> <span class="gap ok">${esc(base.ans)}</span>` : `<span class="gap${done ? ' ok' : ' shown'}">${esc(f)}</span>`;
    h += `<div class="hint">Правильно ли написано?</div><div class="sent">${esc(a)}${form}${esc(b)}</div>`;
    h += `<div class="hint">${base.t === 'cons' ? esc(base.ruHint) + ' · ' + esc(base.hint) : esc(base.ru || '')}</div>`;
    h += `<div class="tf">${['✓ Верно', '✗ Ошибка'].map((t, i) => `<button class="${done ? (i === q.correct ? 'ok' : i === q.answered ? 'bad' : 'dim') : ''}" data-act="choose" data-i="${i}">${t}</button>`).join('')}</div>`;
  } else if (q.t === 'build') {
    h += renderBuild(q);
  } else if (q.t === 'match') {
    h += renderMatch(q);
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
  const wrong = qs.log.filter(x => !x.ok && x.q.t !== 'wordm').slice(qs.mode === 'exam' ? -40 : -8);
  let h = `<div class="result"><div class="ring big-ring" style="--p:${pct / 100}"><b>${pct}%</b></div><h1>${qs.ok} из ${qs.n} верно</h1><p class="muted">${mins} мин</p></div>`;
  if (qs.mode === 'exam') h = examResult();
  if (qs.game) {
    const g = qs.game;
    h = `<div class="result game-over"><div class="small muted">${GAME_NAME[g.mode]} · игра окончена</div>
      <div class="gbig">${g.score}</div>${g.record ? '<div class="record">🏆 Новый рекорд!</div>' : `<div class="muted small">рекорд ${S.game.best[g.mode] || 0}</div>`}
      <div class="gstats"><div><b>${g.right}</b><span>верно</span></div><div><b>${g.maxCombo}</b><span>лучшая серия</span></div><div><b>${g.level}</b><span>уровень</span></div><div><b>+${g.xp}</b><span>XP</span></div></div></div>`;
  }
  if (wrong.length) {
    h += `<h2>Ошибки</h2><ul class="list">` + wrong.map(({ q }) => {
      if (q.t === 'word') { const w = W[q.id]; return `<li><span class="w">${esc(w.w)}</span><span class="r">${esc(w.ru)}</span></li>`; }
      if (q.t === 'prep') return `<li><span class="w">${esc(q.p)}</span><span class="r">${esc(cz.prepInfo(q.p))}</span></li>`;
      if (q.t === 'gov') return `<li><span class="w">${esc(q.head)} ${esc(govLabel(q.gov))}</span><span class="r">${esc(q.full)}</span></li>`;
      if (q.t === 'verb') return `<li><span class="w">${esc(q.prompt)} → ${esc(q.ans)}</span><span class="r">${esc(q.note)}</span></li>`;
      if (q.t === 'fix') return `<li><span class="w">${esc(q.bad)} → ${esc(q.b.ans)}</span><span class="r">${esc(q.b.sent)}</span></li>`;
      if (q.t === 'tf') return `<li><span class="w">${esc(tfText(q))}</span><span class="r">${q.correct === 0 ? 'было верно' : 'правильно: ' + esc(q.b.ans)}</span></li>`;
      if (q.t === 'build') return `<li><span class="w">${esc(q.sent)}</span><span class="r">${esc(q.ru)}</span></li>`;
      if (q.t === 'dict') return `<li><span class="w">${esc(q.text)}</span><span class="r">${esc(q.ru)}</span></li>`;
      if (q.t === 'tr') return `<li><span class="w">${esc(q.ans)}</span><span class="r">${esc(q.ru)}</span></li>`;
      if (q.t === 'pron') return `<li><span class="w">${esc(q.full)}</span><span class="r">${esc(q.ru)}</span></li>`;
      if (q.t === 'match') return `<li><span class="w">${q.ids.filter(id => q.miss.has(id)).map(id => esc(W[id].w)).join(', ')}</span><span class="r">${q.ids.filter(id => q.miss.has(id)).map(id => esc(firstRu(W[id]))).join(', ')}</span></li>`;
      if (q.t === 'table') { const w = W[q.w]; return `<li><span class="w">${esc(w.w)}</span><span class="r">${esc(q.spec.hide.map(i => `${(i % 7) + 1}. ${i < 7 ? 'ед.' : 'мн.'} ${w.f[i]}`).join(' · '))}</span></li>`; }
      return `<li><span class="w">${esc(q.ans)}</span><span class="r">${esc(q.cases.map(c => c + '. pád').join(' / '))}</span></li>`;
    }).join('') + '</ul>';
  }
  const added = qs.log.filter(x => !x.ok && x.q.spec).length;
  if (qs.log.some(x => !x.ok)) h += `<div class="row"><button class="btn-wide" data-act="round-copy">📋 Скопировать ошибки для разбора</button><button class="btn-wide" data-act="round-share">Поделиться</button></div>`;
  if (qs.mode === 'errs') {
    const due = errDue(), total = errTotal();
    h += `<p class="small muted">${due ? `К повтору ещё ${due}.` : total ? `Всё, что было пора, повторено. Остальные ${total} вернутся по графику.` : 'Список ошибок пуст.'}</p>`;
    if (due) h += `<button class="btn-primary btn-wide" data-act="again">Ещё ошибки</button>`;
  } else if (qs.game) {
    h += `<button class="btn-primary btn-wide" data-act="game-start" data-g="${qs.game.mode}">Ещё раз</button>`;
  } else {
    if (added) h += `<p class="small muted">↺ ${added} ${plural(added, 'ошибка попала', 'ошибки попали', 'ошибок попали')} в «Ошибки» — вернутся через 10 минут, потом через день, 3 дня, неделю и 3 недели.</p>`;
    h += `<button class="btn-primary btn-wide" data-act="again">Ещё раунд</button>`;
  }
  h += `<button class="btn-wide" data-act="go" data-to="home">На главную</button>`;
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
    const cls = !has ? '' : acc < 0.5 ? 'weak' : acc < 0.75 ? 'mid' : 'good';
    return `<div class="bar"><small>${has ? Math.round(acc * 100) + '%' : '—'}</small><i class="${cls}" style="height:${has ? Math.max(4, acc * 60) : 3}px"></i>${c}.</div>`;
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
  const lv = levelInfo();
  const goal = S.settings.goal || 15, mins = Math.round(t.sec / 60);
  const hour = new Date().getHours();
  const hello = hour < 5 ? 'Dobrou noc' : hour < 11 ? 'Dobré ráno' : hour < 18 ? 'Dobrý den' : 'Dobrý večer';
  let h = `<div class="hero2">
    <div class="hero-top"><div><div class="hello">${hello}!</div><h1>Čeština</h1></div><a href="#more" class="gear" aria-label="Настройки">⚙︎</a></div>
    <div class="hero-row"><div class="ring" style="--p:${Math.min(1, mins / goal)}"><b>${mins}</b><small>из ${goal} мин</small></div>
      <div class="hero-stats"><div><b>🔥 ${streak()}</b><span>дней подряд</span></div><div><b>${known}</b><span>слов в работе</span></div>
        <div class="lvl"><div class="row"><b>Уровень ${lv.n}</b><span class="spacer"></span><small>ещё ${lv.toNext} XP</small></div><div class="xpbar"><i style="width:${lv.p * 100}%"></i></div></div></div></div></div>`;
  if (!S.placed && Object.keys(S.cards).length < 20) {
    h += `<div class="card"><h2>С чего начать</h2><p class="small">Сначала тест уровня (3–4 минуты): частые слова, которые ты знаешь, сразу отметятся как известные — учить будешь только новое.</p>
      <button class="btn-primary btn-wide" data-act="go" data-to="placement">Пройти тест уровня</button>
      <button class="btn-wide" data-act="skip-place">Пропустить</button></div>`;
  }
  h += planCard();
  const read = Object.keys(S.read || {}).length;
  h += `<h2>Навыки</h2><div class="tiles">`;
  h += tile({ to: 'words', c: C.words, ico: 'Aa', title: 'Слова', sub: `повторить ${due} · новых ${newL} из ${S.settings.newPerDay}`, chip: due + newL > 0 ? 'Учить' : '✓', wide: true });
  h += errCard(true);
  h += tile({ to: 'cases', c: C.cases, ico: '7', title: 'Грамматика', sub: weak ? `слабее: ${weak[0]}. pád · ${Math.round(weak[1] * 100)}%` : 'падежи, глаголы, вид' });
  h += tile({ to: 'read', c: C.gov, ico: '📖', title: 'Чтение', sub: `${read} из ${TEXTS.length} текстов, словарь по тапу` });
  h += tile({ act: 'hub', m: 'dict', c: C.words, ico: '🎧', title: 'Диктант', sub: 'слушаешь и пишешь' });
  h += tile({ to: 'speak', c: C.verb, ico: '🎤', title: 'Говорение', sub: 'повтори вслух, распознавание' });
  h += tile({ act: 'hub', m: 'orth', c: C.err, ico: 'ý', title: 'Правописание', sub: 'byli / byly, mě / mně' });
  h += tile({ act: 'hub', m: 'phr', c: C.gov, ico: '✉︎', title: 'Фразы к экзамену', sub: 'письмо, эссе, устная' });
  h += tile({ act: 'hub', m: 'exam', c: '#0f172a', ico: '🎓', title: 'Пробный экзамен', sub: S.exams?.length ? `было ${S.exams[S.exams.length - 1].pct}%` : 'без подсказок' });
  h += tile({ to: 'game', c: C.game, ico: '🎮', title: 'Игра', sub: `рекорд ${Math.max(0, ...Object.values(S.game?.best || {}))}` });
  h += tile({ to: 'lazy', c: C.lazy, ico: '☕', title: 'Лень', sub: `${S.settings.lazyLen} вопросов, тапы` });
  h += tile({ to: 'stats', c: C.ref, ico: '📈', title: 'Статистика', sub: 'прогресс и прогноз' });
  h += tile({ to: 'ref', c: C.ref, ico: '☰', title: 'Справка', sub: 'падежи, управление' });
  h += `</div>`;
  h += `<div class="card"><div class="row"><b>Точность по падежам</b><span class="spacer"></span><span class="small muted">недавние ответы</span></div>${caseBars()}</div>`;
  h += `<div class="card"><b>Минуты за неделю</b>${weekBars()}</div>`;
  h += lifeXpCard(false);
  view().innerHTML = h;
}
const C = { words: '#2f6fed', lazy: '#f59e0b', cases: '#8b5cf6', err: '#ef4444', game: '#10b981', gov: '#0ea5e9', verb: '#ec4899', ref: '#64748b' };
function tile({ act = 'go', to, m, c, ico, title, sub, chip, wide }) {
  return `<div class="tile tap${wide ? ' wide' : ''}" style="--c:${c}" data-act="${act}"${to ? ` data-to="${to}"` : ''}${m ? ` data-m="${m}"` : ''}>
    <div class="t-ico">${ico}</div><div class="t-txt"><b>${title}</b><span>${sub}</span></div>${chip ? `<span class="t-chip">${chip}</span>` : ''}</div>`;
}
function errCard(wide = true) {
  const total = errTotal();
  if (!total) return '';
  const due = errDue();
  const next = Object.values(S.errs).sort((a, b) => a.due - b.due)[0];
  const sub = due ? `пора повторить ${due} · всего ${total}` : `всего ${total} · следующий ${errLater(next)}`;
  return tile({ act: 'errs-start', c: C.err, ico: '↺', title: 'Ошибки', sub, chip: due ? String(due) : '', wide });
}
// ---------- plan of the day: retrieval first (words, mistakes), then mixed grammar, then one skill that rotates by day ----------
const SKILLS = [['read', '📖 Чтение', '1 текст', 1], ['dict', '🎧 Диктант', '10 фраз', 10], ['orth', 'ý Правописание', '15 заданий', 15],
  ['speak', '🎤 Говорение', '10 фраз', 10], ['phr', '✉︎ Фразы к экзамену', '10 фраз', 10]];
function planSteps() {
  const t = today(), act = t.act || {};
  const words = dueKeys().length + newLeft();
  const errs = errDue();
  const gram = ['cloze', 'cons', 'prep', 'gov', 'verb', 'fix', 'build', 'pron', 'asp', 'tr', 'tf', 'table'].reduce((a, k) => a + (act[k] || 0), 0);
  const day = Math.floor((Date.now() - 4 * 3600e3) / DAY);
  const [k, title, goal, n] = SKILLS[day % SKILLS.length];
  return [
    { title: 'Aa Слова: повторение и новые', sub: words ? `осталось ${words}` : 'готово', done: !words, run: () => go('words') },
    { title: '↺ Ошибки, которым пора', sub: errs ? `${Math.min(t.er || 0, 20)} из 20 · ждут ${errs}` : 'нет', done: !errs || (t.er || 0) >= 20, run: () => { go('cases'); startQuiz('cases', { mode: 'errs', len: 20, typed: S.settings.caseMode === 'type' }); render(); } },
    { title: '🎲 Грамматика вперемешку', sub: `${Math.min(gram, 20)} из 20`, done: gram >= 20, run: () => { go('cases'); startQuiz('cases', { mode: 'mix', len: 20, typed: S.settings.caseMode === 'type' }); render(); } },
    { title: title + ' — навык дня', sub: `${Math.min(act[k] || 0, n)} из ${goal}`, done: (act[k] || 0) >= n, run: () => {
      if (k === 'read') { const next = TEXTS.find(x => !S.read?.[x.id]) || pick(TEXTS); return go('read/' + next.id); }
      if (k === 'speak') return go('speak');
      go('cases'); startQuiz('cases', { mode: k, len: n, typed: S.settings.caseMode === 'type' }); render();
    } },
  ];
}
function runStep(st) { if (st) st.run(); }
function examLine() {
  const d = S.settings.examDate;
  if (!d) return '<a href="#more" class="small">Укажи дату экзамена в настройках — посчитаю темп</a>';
  const days = Math.ceil((new Date(d + 'T09:00') - Date.now()) / DAY);
  if (days < 0) return '<span class="small muted">Дата экзамена прошла — обнови её в настройках</span>';
  const inWork = Object.keys(S.cards).filter(k => k[0] === 'r').length;
  const goal = 3000, per = days ? Math.ceil(Math.max(0, goal - inWork) / days) : 0;
  return `<span class="small"><b>До экзамена ${days} дн.</b> ${inWork >= goal ? '· словарь уровня B2 уже в работе' : `· чтобы к нему было ${goal} слов, нужно ~${per} новых в день (сейчас ${S.settings.newPerDay})`}</span>`;
}
function planCard() {
  const st = planSteps(), done = st.filter(x => x.done).length;
  return `<div class="card plan"><div class="row"><b>План на сегодня</b><span class="spacer"></span><span class="small muted">${done} из ${st.length}</span></div>
    <div>${examLine()}</div>
    <ul class="plan-list">${st.map((x, i) => `<li class="tap${x.done ? ' done' : ''}" data-act="plan" data-i="${i}"><span class="ck">${x.done ? '✓' : i + 1}</span><span class="pt">${x.title}</span><span class="small muted">${x.sub}</span></li>`).join('')}</ul>
    ${done < st.length ? '<button class="btn-primary btn-wide" data-act="plan-next">Продолжить план</button>' : '<p class="small">✓ План выполнен. Дальше — что хочется: игра, чтение, экзамен.</p>'}</div>`;
}

// ---------- reading: texts with a dictionary on tap and comprehension questions ----------
let rd = null, formIdx = null;
function formIndex() {
  if (formIdx) return formIdx;
  formIdx = new Map();
  for (const w of W) for (const f of [w.w, ...(w.f || [])]) for (const x of String(f).split('/')) {
    const k = x.trim().toLowerCase();
    if (!k || k.includes(' ')) continue;
    const a = formIdx.get(k);
    if (!a) formIdx.set(k, [w.id]); else if (!a.includes(w.id)) a.push(w.id);
  }
  for (const a of formIdx.values()) a.sort((x, y) => rankPos[x] - rankPos[y]);
  return formIdx;
}
function renderReadList() {
  let h = `<h1>Чтение</h1><p class="small muted">Тапни любое слово — перевод и кнопка «Учить». Потом ответь на вопросы, как на экзамене. Можно слушать текст.</p>`;
  for (const lv of ['B1', 'B2']) {
    h += `<h2>${lv}</h2>`;
    for (const x of TEXTS.filter(t => t.level === lv)) {
      const r = S.read?.[x.id];
      h += `<div class="card tap read-item" data-act="go" data-to="read/${x.id}"><div class="row"><b>${esc(x.title)}</b><span class="spacer"></span>${r ? `<span class="tag">${r.ok}/${r.n} ✓</span>` : ''}</div>
        <div class="small muted">${esc(x.topic)} · ${x.text.split(/\s+/).length} слов</div></div>`;
    }
  }
  view().innerHTML = h;
}
function renderRead(id) {
  const T = TEXTS.find(x => x.id === id);
  if (!T) return go('read');
  if (!rd || rd.id !== id) rd = { id, ans: {}, gl: null, showRu: false, saved: false };
  const para = T.text.split(/\n\s*\n/).map(pg => '<p>' + pg.split(/(\p{L}+)/u).map((x, i) => i % 2 ? `<span class="rw" data-act="gl" data-w="${esc(x)}">${esc(x)}</span>` : esc(x)).join('') + '</p>').join('');
  let h = `<div class="sess-top"><button class="icon-btn" data-act="go" data-to="read">‹ Тексты</button><span class="spacer"></span>
    <button class="icon-btn" data-act="say" data-t="${esc(T.text)}" aria-label="Слушать">🔊</button><button class="icon-btn" data-act="read-stop" aria-label="Стоп">⏹</button></div>
    <h1>${esc(T.title)}</h1><div class="small muted">${T.level} · ${esc(T.topic)}</div>
    <div class="card reading">${para}</div>
    <button class="linkish" data-act="read-ru">${rd.showRu ? 'Скрыть' : 'Показать'} краткое содержание по-русски</button>${rd.showRu ? `<p class="small">${esc(T.ru)}</p>` : ''}
    <h2>Вопросы</h2>`;
  T.q.forEach(([qq, opts, right, why], qi) => {
    const a = rd.ans[qi];
    h += `<div class="card"><div><b>${qi + 1}.</b> ${esc(qq)}</div><div class="opts">${opts.map((o, i) => {
      const cls = a === undefined ? '' : i === right ? ' ok' : i === a ? ' bad' : '';
      return `<button class="opt${cls}" ${a === undefined ? `data-act="rq" data-q="${qi}" data-i="${i}"` : 'disabled'}>${esc(o)}</button>`;
    }).join('')}</div>${a !== undefined ? `<div class="small${a === right ? '' : ' bad-t'}">${a === right ? '✓ ' : '✗ '}${esc(why)}</div>` : ''}</div>`;
  });
  const n = Object.keys(rd.ans).length;
  if (n === T.q.length) {
    const ok = T.q.filter((x, i) => rd.ans[i] === x[2]).length;
    h += `<div class="card"><b>Итог: ${ok} из ${T.q.length}</b>${ok < T.q.length ? '<p class="small muted">Перечитай места из пояснений — экзамен проверяет детали и отрицания (ne-, jen, ještě ne).</p>' : ''}
      <button class="btn-primary btn-wide" data-act="go" data-to="read">К списку текстов</button></div>`;
  }
  h += `<div id="gloss">${rd.gl ? glossHtml(rd.gl) : ''}</div>`;
  view().innerHTML = h;
}
function glossHtml(word) {
  const T = TEXTS.find(x => x.id === rd.id), low = word.toLowerCase();
  const own = (T.gloss || []).find(([f]) => f.toLowerCase() === low);
  const ids = (formIndex().get(low) || []).slice(0, 2);
  let h = `<div class="gloss card"><div class="row"><b>${esc(word)}</b>${speakBtn(word)}<span class="spacer"></span><button class="icon-btn" data-act="gl-close">✕</button></div>`;
  if (own) h += `<div>${esc(own[1])}</div>`;
  for (const id of ids) {
    const w = W[id], c = S.cards['r' + id];
    h += `<div class="row gl-w"><span><b>${esc(w.w)}</b> — ${esc(w.ru)}</span><span class="spacer"></span>${c && !c.known ? '<span class="small muted">в карточках</span>' : `<button class="btn-small" data-act="w-learn" data-id="${id}">Учить</button>`}</div>`;
  }
  if (!own && !ids.length) h += '<div class="small muted">Нет в словаре приложения</div>';
  return h + '</div>';
}
function showGloss(w) { if (!rd) return; rd.gl = w; $('#gloss').innerHTML = glossHtml(w); }
function readAnswer(qi, i) {
  const T = TEXTS.find(x => x.id === rd.id);
  if (rd.ans[qi] !== undefined) return;
  rd.ans[qi] = i;
  const ok = i === T.q[qi][2];
  const t = today(); t.n++; if (ok) { t.ok++; S.xp = (S.xp || 0) + 1; }
  if (Object.keys(rd.ans).length === T.q.length && !rd.saved) {
    rd.saved = true;
    const good = T.q.filter((x, k) => rd.ans[k] === x[2]).length;
    (S.read ||= {})[T.id] = { ok: good, n: T.q.length, at: Date.now() };
    bump('read', good * 2 >= T.q.length);
  }
  save(); render();
}

// ---------- speaking: repeat after the voice, speech recognition compares the words ----------
let sp = null;
function renderSpeak() {
  if (!sp) { sp = { recent: new Set(), res: null, n: 0, sum: 0, on: false }; sp.s = pickSent(sp.recent); sp.recent.add('d' + sp.s); }
  const [text, ru] = SENT[sp.s];
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let h = `<div class="sess-top"><button class="icon-btn" data-act="go" data-to="home" aria-label="Выйти">✕</button><span class="spacer"></span><span class="small muted">${sp.n ? `фраз: ${sp.n} · в среднем ${Math.round(sp.sum / sp.n * 100)}%` : ''}</span></div>
    <div class="card"><div class="hint">Говорение: послушай, потом скажи сам</div><div class="sent">${esc(text)}</div><div class="hint">${esc(ru)}</div>
    <div class="row dict-btns"><button data-act="say" data-t="${esc(text)}">🔊 Послушать</button><button data-act="say" data-slow="1" data-t="${esc(text)}">🐢 Медленно</button></div>`;
  if (sp.res) {
    const { heard, score, marks, words } = sp.res;
    h += `<div class="ru">Распознано: «${esc(heard)}»</div><div class="ru">${words.map((w, i) => marks[i] ? `<span class="tok bad">${esc(w)}</span>` : esc(w)).join(' ')}</div>
      <div><b>${Math.round(score * 100)}%</b> ${score >= 0.9 ? '— отлично' : score >= 0.6 ? '— почти, повтори выделенные слова' : '— послушай медленно и попробуй ещё'}</div>`;
  }
  h += `</div>`;
  if (SR) h += `<button class="btn-primary btn-wide" data-act="sp-rec">${sp.on ? '… говори' : sp.res ? '🎤 Ещё раз' : '🎤 Сказать'}</button>`;
  else h += `<p class="small muted">Распознавание речи в этом браузере недоступно — повтори вслух за диктором (shadowing) и оцени себя.</p>`;
  h += `<div class="row"><button class="btn-wide" data-act="sp-self" data-ok="0">Сбился</button><button class="btn-wide" data-act="sp-self" data-ok="1">Сказал чисто</button></div>
    <button class="btn-wide" data-act="sp-next">Следующая фраза ›</button>
    <p class="small muted">Метод «теневого повтора»: слушай фразу и сразу повторяй с той же интонацией. Распознавание — подсказка: имена и редкие слова оно может не узнать.</p>`;
  view().innerHTML = h;
}
function spRecord() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || sp.on) return;
  const rec = new SR();
  rec.lang = 'cs-CZ'; rec.interimResults = false; rec.maxAlternatives = 3;
  const target = TR.norm(SENT[sp.s][0]), pretty = SENT[sp.s][0].split(' ');
  rec.onresult = e => {
    const alts = [...e.results[0]].map(a => a.transcript);
    const best = alts.map(a => ({ a, d: trDiff(TR.norm(a), target) })).sort((x, y) => x.d.dist - y.d.dist)[0];
    const marks = best.d.mark, words = pretty.length === best.d.words.length ? pretty : best.d.words;
    const score = Math.max(0, 1 - best.d.dist / Math.max(1, words.length));
    sp.res = { heard: best.a, score, marks, words };
    sp.n++; sp.sum += score; bump('speak', score >= 0.8); save();
  };
  rec.onerror = e => { toast(e.error === 'not-allowed' ? 'Нет доступа к микрофону' : 'Не расслышал, попробуй ещё'); };
  rec.onend = () => { sp.on = false; if (route === 'speak') render(); };
  sp.on = true; render();
  try { rec.start(); } catch { sp.on = false; render(); }
}
function spSelf(ok) {
  sp.n++; sp.sum += ok ? 1 : 0.3; bump('speak', ok); save();
  sp.s = pickSent(sp.recent); sp.recent.add('d' + sp.s); sp.res = null; render();
}

// ---------- statistics ----------
const SKILL_NAME = { word: 'Слова (тесты)', cloze: 'Падежи в предложениях', cons: 'Конструктор', prep: 'Предлоги', gov: 'Управление', verb: 'Глаголы', fix: 'Найди ошибку',
  build: 'Собери фразу', tf: 'Верно / ошибка', table: 'Склонение', pron: 'Местоимения и числа', asp: 'Вид и порядок слов', orth: 'Правописание', tr: 'Перевод с русского',
  phr: 'Фразы к экзамену', dict: 'Диктант', speak: 'Говорение', read: 'Чтение (тексты)' };
function renderStats() {
  const cards = Object.entries(S.cards).filter(([k]) => k[0] === 'r').map(([, c]) => c);
  const learning = cards.filter(c => c.s !== undefined && c.st !== 1 && !c.known).length;
  const known = cards.filter(c => c.st === 1 || c.known).length, queued = cards.filter(c => c.s === undefined && !c.known).length;
  const fc = Array.from({ length: 7 }, (_, i) => Object.values(S.cards).filter(c => c.s !== undefined && c.due < dayEnd() + i * DAY && (i === 0 || c.due >= dayEnd() + (i - 1) * DAY)).length);
  const mx = Math.max(1, ...fc);
  let h = `<h1>Статистика</h1>
    <div class="card"><b>Слова</b><div class="stat-row"><div><b>${known}</b><span>выучено</span></div><div><b>${learning}</b><span>учится</span></div><div><b>${queued}</b><span>в очереди</span></div></div>
      <div class="small muted">${examLine()}</div></div>
    <div class="card"><b>Повторы на неделю вперёд</b><div class="week">${fc.map((n, i) => `<div class="bar"><small>${n}</small><i style="height:${Math.max(3, n / mx * 34)}px"></i>${i ? '+' + i : 'сег.'}</div>`).join('')}</div>
      <p class="small muted">Интервальное повторение (FSRS): слово возвращается, когда ты вот-вот его забудешь — так запоминается за минимум повторов.</p></div>
    <div class="card"><b>Точность по навыкам</b><div class="skills">`;
  const ts = Object.entries(S.tstat || {}).filter(([, v]) => v.n >= 3).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
  h += ts.length ? ts.map(([k, v]) => { const p = Math.round(v.ok / v.n * 100); return `<div class="sk"><span>${esc(SKILL_NAME[k] || k)}</span><div class="xpbar"><i style="width:${p}%;background:${p < 60 ? 'var(--bad)' : p < 80 ? 'var(--amber)' : 'var(--green)'}"></i></div><small>${p}% · ${v.n}</small></div>`; }).join('')
    : '<p class="small muted">Пока мало ответов.</p>';
  h += `</div></div><div class="card"><b>Минуты за 12 недель</b><div class="heat">`;
  for (let i = 83; i >= 0; i--) {
    const m = (S.days[dayKey(Date.now() - i * DAY)]?.sec || 0) / 60;
    h += `<i title="${Math.round(m)} мин" style="opacity:${m ? Math.min(1, 0.25 + m / 30) : 0.08}"></i>`;
  }
  h += `</div></div>`;
  if (S.exams?.length) h += `<div class="card"><b>Пробные экзамены</b><p class="small">${S.exams.slice(-10).map(e => `${new Date(e.at).toLocaleDateString('ru', { day: 'numeric', month: 'short' })}: <b>${e.pct}%</b>`).join(' · ')}</p></div>`;
  h += `<div class="card small"><b>Как устроено обучение</b><ul class="tips">
    <li><b>Вспоминание, а не перечитывание</b> — везде сначала ответ из головы, потом проверка.</li>
    <li><b>Интервалы</b> — слова и ошибки возвращаются по расписанию (карточки — FSRS, ошибки — 10 мин → 1 д → 3 д → 7 д…).</li>
    <li><b>Чередование</b> — «Микс» и план дня перемешивают темы: так мозг учится выбирать правило, а не повторять одно.</li>
    <li><b>Производство</b> — ввод с клавиатуры, перевод с русского, диктант и говорение запоминаются сильнее выбора из вариантов.</li>
    <li><b>Своя ассоциация</b> — к трудному слову напиши в карточке картинку или созвучие: так оно цепляется к тому, что уже знаешь.</li>
    <li><b>Контекст</b> — слова из текстов добавляй кнопкой «Учить»: слово с историей помнится лучше слова из списка.</li></ul></div>`;
  view().innerHTML = h;
}
function noteHtml(id) {
  return `<details class="note"${S.notes?.[id] ? ' open' : ''}><summary>Моя ассоциация</summary><textarea data-note="${id}" rows="2" placeholder="Картинка, созвучие, похожее русское слово…">${esc(S.notes?.[id] || '')}</textarea></details>`;
}

function renderCases() {
  const f = casesFocus;
  let h = `<h1>Грамматика</h1>
    <div class="chips"><span class="small muted" style="align-self:center">Фокус:</span>${[null, 2, 3, 4, 6, 7].map(c =>
      `<button class="${f === c ? 'on' : ''}" data-act="focus" data-c="${c ?? ''}">${c ? c + '.' : 'все'}</button>`).join('')}</div>
    <div class="chips"><span class="small muted" style="align-self:center">Ответ:</span>
      <button class="${S.settings.caseMode === 'choice' ? 'on' : ''}" data-act="cmode" data-m="choice">выбором</button>
      <button class="${S.settings.caseMode === 'type' ? 'on' : ''}" data-act="cmode" data-m="type">ввод</button></div>`;
  const mode = (m, c, ico, title, sub, wide) => tile({ act: 'cases-start', m, c, ico, title, sub, wide });
  if (errTotal()) h += `<button class="linkish" data-act="go" data-to="errlist">Список ошибок · выгрузка для разбора ИИ ›</button>`;
  h += `<div class="tiles">${errCard(true)}
    ${mode('mix', C.cases, '🎲', 'Микс', 'всё вперемешку', true)}
    ${mode('gov', C.gov, 'Ⓡ', 'Управление', `zabývat se + 7… · ${VAL.length}`)}
    ${mode('verb', C.verb, '⇄', 'Глаголы', 'вид, лица, время')}
    ${mode('cloze', C.cases, '“”', 'Предложения', 'вставь форму')}
    ${mode('pron', C.verb, '👥', 'Местоимения и числа', 'mi / mně, svůj, pět studentů')}
    ${mode('asp', C.verb, '⏳', 'Вид и порядок слов', 'psal / napsal, bych, aby, se mi')}
    ${mode('tr', C.verb, '✍️', 'Перевод с русского', 'пишешь фразу целиком')}
    ${mode('orth', C.err, 'ý', 'Правописание', 'byli / byly, mě / mně, ů / ú')}
    ${mode('phr', C.gov, '✉︎', 'Фразы к экзамену', 'письмо, эссе, устная часть')}
    ${mode('dict', C.words, '🎧', 'Диктант', 'слушаешь и пишешь')}
    ${mode('cons', C.cases, '＋', 'Конструктор', 'v + nový dům')}
    ${mode('table', C.cases, '▦', 'Склонение', 'таблица, ввод')}
    ${mode('prep', C.cases, '→', 'Предлоги', 'какой падеж')}
    ${mode('fix', C.err, '🔍', 'Найди ошибку', 'тапни неверное слово')}
    ${mode('build', C.gov, '🧩', 'Собери фразу', 'с русского, порядок слов')}
    ${tile({ act: 'cases-start', m: 'exam', c: '#0f172a', ico: '🎓', title: 'Пробный экзамен', sub: `${EXAM_PLAN.reduce((a, x) => a + x[1], 0)} заданий без подсказок, ввод с клавиатуры, итог по темам`, chip: S.exams?.length ? `было ${S.exams[S.exams.length - 1].pct}%` : '', wide: true })}</div>`;
  h += `<div class="card"><b>Точность</b>${caseBars()}<p class="small muted">Задания чаще дают падежи, где ты ошибаешься.</p></div>`;
  view().innerHTML = h;
}
let casesFocus = null;
function renderLazyStart() {
  view().innerHTML = `<div class="lazy-hero"><div class="big-emoji">☕</div><h1>Режим «Лень»</h1><p class="muted">Только тапы. Слова, которые пора повторить, падежи, управление, глаголы и ошибки. Правильный ответ — сразу следующий вопрос.</p></div>
    <div class="tiles">${[10, 15, 25].map(n => tile({ act: 'lazy-start', c: C.lazy, ico: n, title: `${n} вопросов`, sub: `~${Math.round(n / 6)}–${Math.round(n / 4)} мин`, wide: true, chip: n === S.settings.lazyLen ? 'как обычно' : '' }).replace('data-act="lazy-start"', `data-act="lazy-start" data-n="${n}"`)).join('')}</div>`;
}

// reference
let refTab = 'cases', refQuery = '';
function renderRef() {
  const tabs = [['cases', 'Падежи'], ['preps', 'Предлоги'], ['gov', 'Управление'], ['nouns', 'Склонения'], ['adj', 'Прилаг.'], ['pron', 'Местоим.'], ['phr', 'Связки'], ['dict', 'Словарь']];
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
  } else if (refTab === 'pron') {
    const row = r => `<tr>${r.map((x, i) => i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`;
    const tab = (head, rows) => `<table class="ptable"><tr>${head.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(row).join('')}</table>`;
    h += `<h2>Личные</h2><p class="small muted">краткая / полная / после предлога (n-)</p>` +
      tab(['', 'já', 'ty', 'on, ono', 'ona'], [['1.', 'já', 'ty', 'on, ono', 'ona'], ['2.', 'mě (mne)', 'tě / tebe', 'ho / jeho / něj, něho', 'jí / ní'],
        ['3.', 'mi / mně', 'ti / tobě', 'mu / jemu / němu', 'jí / ní'], ['4.', 'mě (mne)', 'tě / tebe', 'ho / jeho / něj, něho (ono: je / ně)', 'ji / ni'],
        ['6.', 'mně', 'tobě', 'něm', 'ní'], ['7.', 'mnou', 'tebou', 'jím / ním', 'jí / ní']]) +
      tab(['', 'my', 'vy', 'oni, ony, ona', 'sebe'], [['1.', 'my', 'vy', 'oni', '—'], ['2.', 'nás', 'vás', 'jich / nich', 'sebe'], ['3.', 'nám', 'vám', 'jim / nim', 'si / sobě'],
        ['4.', 'nás', 'vás', 'je / ně', 'se / sebe'], ['6.', 'nás', 'vás', 'nich', 'sobě'], ['7.', 'námi', 'vámi', 'jimi / nimi', 'sebou']]) +
      `<p class="small">${PR.RULES.short}</p><p class="small">${PR.RULES.prep}</p><p class="small">${PR.RULES.mne}</p>
      <h2>svůj / jeho</h2><p class="small">${PR.RULES.svuj}</p><p class="small">${PR.RULES.jeji}</p>
      <h2>Числительные</h2>` +
      tab(['', 'dva / dvě', 'tři', 'čtyři', 'pět'], [['1./4.', 'dva / dvě', 'tři', 'čtyři', 'pět'], ['2.', 'dvou', 'tří', 'čtyř', 'pěti'], ['3.', 'dvěma', 'třem', 'čtyřem', 'pěti'],
        ['6.', 'dvou', 'třech', 'čtyřech', 'pěti'], ['7.', 'dvěma', 'třemi', 'čtyřmi', 'pěti']]) +
      `<p class="small">${PR.RULES.num24}</p><p class="small">${PR.RULES.num5}</p><p class="small">${PR.RULES.num5v}</p><p class="small">${PR.RULES.dvadve}</p>`;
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
    ${exampleHtml(w, 2)}${noteHtml(w.id)}</div>${formsTable(w) ? `<h3>Формы</h3>${formsTable(w)}` : ''}</div>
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
      <div class="set"><label>Дата экзамена</label><input type="date" data-setd="examDate" value="${esc(st.examDate || '')}"></div>
      <div class="set"><label>Цель в день, минут</label>${sel('goal', [[5, 5], [10, 10], [15, 15], [20, 20], [30, 30], [45, 45]])}</div>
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
      частотность — OpenSubtitles (FrequencyWords, hermitdave). Интервалы повторения — алгоритм FSRS.<br>Версия приложения: ${APP_VERSION}</div>`;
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
// app build shown in settings and in the mistakes export; keep equal to VERSION in sw.js
const APP_VERSION = 'v16';
let updateReady = false;
function go(to) { if (updateReady) { location.hash = '#' + to; return location.reload(); } location.hash = '#' + to; }
function render() {
  const r = route.split('/')[0];
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === r));
  switch (r) {
    case 'words': return renderWords();
    case 'lazy': return qs && qs.kind === 'lazy' ? renderQuiz() : renderLazyStart();
    case 'game': return qs && qs.kind === 'game' ? renderQuiz() : renderGameStart();
    case 'cases': return qs && qs.kind === 'cases' ? renderQuiz() : renderCases();
    case 'ref': return renderRef();
    case 'word': return renderWordPage(+route.split('/')[1]);
    case 'placement': return renderPlacement();
    case 'sweep': return renderSweep();
    case 'more': return renderMore();
    case 'errlist': return renderErrList();
    case 'read': return route.split('/')[1] ? renderRead(route.split('/')[1]) : renderReadList();
    case 'speak': return renderSpeak();
    case 'stats': return renderStats();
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
    if (r === 'speak') sp = null;
    if (r !== 'read') rd = null;
    if (r !== 'lazy' && r !== 'cases' && r !== 'game') qs = null;
    if ((r === 'lazy' || r === 'cases' || r === 'game') && qs && qs.kind !== r) qs = null;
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
  'tr-ok': () => trOverrule(),
  say: d => speak(d.t, d.slow ? 0.6 : 0.95),
  plan: d => runStep(planSteps()[+d.i]),
  'plan-next': () => { const st = planSteps().find(x => !x.done); st ? runStep(st) : toast('План на сегодня выполнен'); },
  gl: d => showGloss(d.w),
  'gl-close': () => { if (rd) rd.gl = null; $('#gloss').innerHTML = ''; },
  rq: d => readAnswer(+d.q, +d.i),
  'read-ru': () => { rd.showRu = !rd.showRu; render(); },
  'read-stop': () => speechSynthesis.cancel(),
  'sp-rec': () => spRecord(),
  'sp-self': d => spSelf(d.ok === '1'),
  'sp-next': () => { sp.s = pickSent(sp.recent); sp.recent.add('d' + sp.s); sp.res = null; render(); },
  quit: () => { const k = qs.kind; clearInterval(gameTick); qs = null; k === 'lazy' ? go('home') : render(); },
  'game-start': d => { startQuiz('game', { game: d.g }); },
  again: () => { const { kind, mode, focus, len, typed } = qs; startQuiz(kind, { mode, focus, len: mode === 'errs' ? 20 : len, typed }); },
  'errs-copy': d => { const t = errsText(!!d.due); t ? copyText(t) : toast('Ошибок нет'); },
  'errs-share': () => { const t = errsText(false); t ? shareText(t, 'Мои ошибки в чешском') : toast('Ошибок нет'); },
  'round-copy': () => copyText(sessionErrsText()),
  'round-share': () => shareText(sessionErrsText(), 'Мои ошибки в чешском'),
  'errs-start': () => { go('cases'); startQuiz('cases', { mode: 'errs', len: 20, typed: S.settings.caseMode === 'type' }); render(); },
  'lazy-start': d => { S.settings.lazyLen = +d.n; save(); startQuiz('lazy', { len: +d.n }); },
  hub: d => { go('cases'); startQuiz('cases', { mode: d.m, len: d.m === 'exam' ? 0 : 15, typed: S.settings.caseMode === 'type' }); render(); },
  'cases-start': d => startQuiz('cases', { mode: d.m, focus: casesFocus, len: d.m === 'table' ? 6 : d.m === 'build' ? 10 : 20, typed: S.settings.caseMode === 'type' }),
  tile: d => buildTap(+d.i),
  untile: d => buildUntap(+d.i),
  mt: d => matchTap(d.s, +d.id),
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
  if (e.target.dataset.form === 'tr') { e.preventDefault(); answerTr(); }
  if (e.target.dataset.form === 'dict') { e.preventDefault(); answerDict(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.setd) { S.settings[t.dataset.setd] = t.value; save(); toast('Сохранено'); }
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
  if (e.target.dataset.note) { (S.notes ||= {})[e.target.dataset.note] = e.target.value; save(); return; }
  if (e.target.id === 'dq') { refQuery = e.target.value; $('#dres').innerHTML = dictResults(refQuery); }
});
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.key !== 'Enter')) return;
  const r = route.split('/')[0];
  if (r === 'words' && ws && ws.i < ws.q.length) {
    if ((e.key === ' ' || e.key === 'Enter') && !ws.shown) { e.preventDefault(); ws.shown = true; render(); }
    else if (ws.shown && '1234'.includes(e.key)) gradeWord(+e.key);
  } else if (qs && qs.cur && (r === 'lazy' || r === 'cases' || r === 'game')) {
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
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !local) {
    // a phone keeps the app open for days: look for a new version on every return to the app and switch to it outside a quiz
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had) return;
      if (!qs || !qs.cur) location.reload(); else updateReady = true;
    });
  }
})();
