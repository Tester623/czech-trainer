// FSRS-4.5 spaced repetition (open algorithm used by Anki), default parameters.
// Card: {s: stability (days), d: difficulty 1..10, due: ms, last: ms, reps, lapses, st: 0 learning | 1 review}
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367,
  1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
const DAY = 86400000;
const MAX_IVL = 365;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function retrievability(elapsedDays, s) {
  return Math.pow(1 + FACTOR * elapsedDays / s, DECAY);
}

function initS(g) { return Math.max(W[g - 1], 0.1); }
function initD(g) { return clamp(W[4] - (g - 3) * W[5], 1, 10); }
function nextD(d, g) {
  const nd = d - W[6] * (g - 3);
  return clamp(W[7] * initD(3) + (1 - W[7]) * nd, 1, 10);
}
function recallS(d, s, r, g) {
  const hard = g === 2 ? W[15] : 1;
  const easy = g === 4 ? W[16] : 1;
  return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy);
}
function forgetS(d, s, r) {
  return Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
}

function interval(s, retention) {
  const ivl = s / FACTOR * (Math.pow(retention, 1 / DECAY) - 1);
  return clamp(Math.round(ivl), 1, MAX_IVL);
}

function fuzz(days, seed) {
  if (days < 3) return days;
  const f = 1 + ((seed % 1000) / 1000 - 0.5) * 0.1;   // ±5%, deterministic per card
  return Math.max(1, Math.round(days * f));
}

// Returns a new card object. g: 1 again, 2 hard, 3 good, 4 easy.
export function review(card, g, now, retention = 0.9) {
  const c = { ...card };
  const seed = (c.reps || 0) * 7919 + Math.floor(now / 1000);
  c.reps = (c.reps || 0) + 1;
  if (c.s === undefined) {                      // first ever rating
    c.s = initS(g);
    c.d = initD(g);
    c.lapses = 0;
  } else if (c.st === 0) {                      // learning / relearning, same session
    if (g >= 3) c.s = Math.max(c.s, g === 4 ? 2 : 1);   // failed today → back tomorrow
    c.d = nextD(c.d, g);
  } else {
    const elapsed = Math.max(0, (now - (c.last || now)) / DAY);
    const r = retrievability(elapsed, c.s);
    c.d = nextD(c.d, g);
    if (g === 1) {
      c.s = Math.max(0.1, forgetS(c.d, c.s, r));
      c.lapses = (c.lapses || 0) + 1;
    } else {
      c.s = recallS(c.d, c.s, r, g);
    }
  }
  c.last = now;
  if (g === 1) {
    c.st = 0;
    c.due = now;                                // shown again in this session
  } else {
    c.st = 1;
    let days = interval(c.s, retention);
    if (g === 2) days = Math.max(1, Math.min(days, Math.round(c.s * 0.8) || 1));
    c.due = now + fuzz(days, seed) * DAY;
  }
  return c;
}

// Preview of the next interval for each grade, for button labels.
export function preview(card, now, retention = 0.9) {
  return [1, 2, 3, 4].map(g => {
    const c = review(card, g, now, retention);
    return g === 1 ? 0 : Math.round((c.due - now) / DAY);
  });
}

export function knownCard(now, s = 30) {
  // A word the user already knows: start with a long interval, checked later.
  return { s, d: 3, st: 1, reps: 1, lapses: 0, last: now, due: now + Math.round(s) * DAY, known: 1 };
}

export function ivlLabel(days) {
  if (!days) return '<1 мин';
  if (days < 30) return days + ' д';
  if (days < 365) return Math.round(days / 30) + ' мес';
  return Math.round(days / 365) + ' г';
}
