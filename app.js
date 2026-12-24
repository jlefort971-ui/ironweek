'use strict';
/* Ironweek — PWA d'entraînement. Tout est stocké en local (localStorage). */

const KEY = 'ironweek-v1';
const DEF = {
  profile: null, plan: null, history: [], custom: [], meals: {}, weights: [], measures: [], photos: [],
  xp: 0, claimed: {}, seenBadges: [], settings: { unit: 'kg' }, active: null, chat: []
};
let S = load();
let view = S.profile ? 'home' : 'onboarding';
let param = null;          // paramètre de la vue (onglet, id d'exercice…)
let back = null;           // vue de retour
let ob = null;             // état de l'onboarding
let lib = { m: 'all', e: 'all', q: '', pick: null }; // filtres bibliothèque / mode sélection
let builder = null;        // séance en cours de création
let nutDate = todayKey();
let rest = null;           // minuteur de repos
let ticker = null;
let lastSummary = null;
let pick = { muscles: [], duration: null, list: null }; // séance sur mesure

/* ---------- utilitaires ---------- */
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign(structuredClone(DEF), d); } catch (e) {}
  return structuredClone(DEF);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Stockage plein : supprime quelques photos'); }
}
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function pad(n) { return String(n).padStart(2, '0'); }
function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function todayKey() { return dateKey(new Date()); }
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
function weekKey(k) { const d = parseKey(k); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return dateKey(d); }
function fmtDate(k, opts = { weekday: 'short', day: 'numeric', month: 'short' }) { return parseKey(k).toLocaleDateString('fr-FR', opts); }
function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; }
const unit = () => S.settings.unit;
const LB = 2.20462;
function showW(kg) { if (kg === '' || kg == null || isNaN(kg)) return ''; const v = unit() === 'lb' ? kg * LB : kg; return Math.round(v * 10) / 10; }
function toKg(v) { v = parseFloat(String(v).replace(',', '.')); if (isNaN(v)) return ''; return unit() === 'lb' ? v / LB : v; }
function e1rm(w, r) { return r > 0 && w > 0 ? w * (1 + Math.min(r, 15) / 30) : 0; }
function uid() { return Math.random().toString(36).slice(2, 9); }
function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}
// iPhone : Safari ne connaît pas navigator.vibrate, mais son interrupteur natif
// (<input type="checkbox" switch>) donne un petit retour tactile quand le doigt le touche.
// Une étiquette invisible posée sur le bouton bascule cet interrupteur caché.
const vibrationIPhone = !navigator.vibrate && navigator.maxTouchPoints > 0 && 'switch' in HTMLInputElement.prototype;
const HAPTIC = vibrationIPhone ? '<label class="haptic" for="hapticSwitch" aria-hidden="true"></label>' : '';
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.2, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2); });
  } catch (e) {}
}

/* ---------- carte des muscles (SVG) ---------- */
// Formes du côté gauche de la silhouette (repère 100×200) ; le côté droit est obtenu par symétrie.
const BODY_FRONT = [
  ['traps', 'M44 27 Q39 30 33 32.5 L44.5 33 Z'],
  ['shoulders', 'M33 32.5 Q24 33.5 22.5 46 Q26.5 43.5 31 46.5 Q33 39.5 37.5 35.5 Z'],
  ['chest', 'M50 35.5 L37.5 35.5 Q32 42 33 50 Q40.5 55.5 50 52.5 Z'],
  ['biceps', 'M22.5 47 Q19.5 56 21.5 64 Q26.5 64.5 29 57 Q31 51 31 47.5 Q26.5 44.5 22.5 47 Z'],
  ['forearms', 'M21.5 65.5 Q16.5 76 17.5 87 L23 87 Q28 76 28.5 65.5 Z'],
  ['abs', 'M43.5 55 h5.8 v7 h-5.8 Z M43.5 63.2 h5.8 v7 h-5.8 Z M43.5 71.4 h5.8 v6.6 h-5.8 Z M43.5 79.2 h5.8 v10 Q46 89 43.5 85 Z'],
  ['abs', 'M37.5 53 Q36 67 40 85 L42.5 85 L42.5 55 Z'],
  ['quads', 'M37 99 Q33 120 37.5 141 L47 141 Q49.5 119 49.2 101 Q43 97 37 99 Z'],
  ['calves', 'M37.5 149 Q36 166 39.5 183 L45 183 Q47.5 166 46.5 149 Z']
];
const BODY_BACK = [
  ['traps', 'M50 25.5 L58 30.5 L66.5 33.5 L56.5 40 L50 59 Z'],
  ['shoulders', 'M33 32.5 Q24 33.5 22.5 46 Q26.5 43.5 31 46.5 Q33 39.5 37.5 35.5 Z'],
  ['back', 'M43.5 40 L36.5 37.5 Q33 51 38.5 67 L50 76 L50 60 Z'],
  ['back', 'M41.5 70 L50 77 L50 85 L41.5 85 Z'],
  ['triceps', 'M22.5 47 Q19.5 56 21.5 64 Q26.5 64.5 29 57 Q31 51 31 47.5 Q26.5 44.5 22.5 47 Z'],
  ['forearms', 'M21.5 65.5 Q16.5 76 17.5 87 L23 87 Q28 76 28.5 65.5 Z'],
  ['glutes', 'M36.5 87 Q35 101 49.3 103 L49.3 87 Z'],
  ['hamstrings', 'M36.5 105 Q34 123 38 141 L47 141 Q49.5 123 49.3 105 Z'],
  ['calves', 'M37.5 149 Q33 163 39 181 L45.5 181 Q48.5 163 46.5 149 Z']
];
const SILHOUETTE = 'M50 3 Q59 3 59.5 14 Q59.5 22 55.5 25 L56 28 Q66 31 72 33 Q78 35 78.5 47 Q81 56 79 65 Q84 76 83 88 Q82 96 79.5 97 Q76 96 77 88 L71.5 66 Q69 58 68.5 49 L64 56 Q65 72 62.5 86 Q65 92 64.5 101 Q66 122 62.5 142 Q64 147 63 150 Q65 166 60.5 183 L62 188 Q58 191 53 189 L54 183 Q52 166 53.5 149 L53 143 L51 102 L49 102 L47 143 L46.5 149 Q48 166 46 183 L47 189 Q42 191 38 188 L39.5 183 Q35 166 37 150 Q36 147 37.5 142 Q34 122 35.5 101 Q35 92 37.5 86 Q35 72 36 56 L31.5 49 Q31 58 28.5 66 L23 88 Q24 96 20.5 97 Q18 96 17 88 Q16 76 21 65 Q19 56 21.5 47 Q22 35 28 33 Q34 31 44 28 L44.5 25 Q40.5 22 40.5 14 Q41 3 50 3 Z';
function bodyMap(primary = [], secondary = [], cls = '', selectable = false) {
  const f = m => primary.includes(m) ? 'var(--accent)' : secondary.includes(m) ? 'var(--accent-soft)' : 'var(--muscle)';
  const part = ([m, d]) => `<path d="${d}" fill="${f(m)}" ${selectable ? `data-a="toggleMuscle" data-m="${m}" class="hit"` : ''}><title>${MUSCLES[m]}</title></path>`;
  const side = list => list.map(part).join('');
  const fig = (x, list, label) => `<g transform="translate(${x},0)">
      <path d="${SILHOUETTE}" fill="var(--skin)"/>
      ${side(list)}<g transform="matrix(-1 0 0 1 100 0)">${side(list)}</g>
      ${selectable ? `<text x="50" y="199" text-anchor="middle" font-size="7" fill="var(--muted)">${label}</text>` : ''}
    </g>`;
  return `<svg class="bodymap ${cls}" viewBox="0 0 210 ${selectable ? 202 : 194}" aria-label="Muscles ciblés">${fig(0, BODY_FRONT, 'Face')}${fig(110, BODY_BACK, 'Dos')}</svg>`;
}
// Démo animée : alterne la position de départ et la position finale (planche img/ex-<muscle>.webp)
function spriteStyle(id, col) {
  const [m, row, rows] = EX_IMG[id];
  return `background-image:url(img/ex-${m}.webp);background-size:200% ${rows * 100}%;background-position:${col * 100}% ${rows > 1 ? row / (rows - 1) * 100 : 0}%`;
}
function exAnim(id, cls = '') {
  const f = EX_IMG[id]; if (!f) return '';
  return `<div class="anim ${f[3] > 1 ? 'two' : ''} ${cls}" role="img" aria-label="Démonstration : ${esc(EX[id].n)}"><i style="${spriteStyle(id, 0)}"></i>${f[3] > 1 ? `<i style="${spriteStyle(id, 1)}"></i>` : ''}</div>`;
}
function exThumb(id) { return EX_IMG[id] ? `<span class="thumb-wrap"><i class="thumb" style="${spriteStyle(id, EX_IMG[id][3] > 1 ? 1 : 0)}"></i></span>` : ''; }
function musclesOf(ids) {
  const p = new Set(), s = new Set();
  ids.forEach(id => { const e = EX[id]; if (!e) return; e.p.forEach(m => p.add(m)); e.s.forEach(m => s.add(m)); });
  p.forEach(m => s.delete(m));
  return { p: [...p], s: [...s] };
}

/* ---------- génération du plan & nutrition ---------- */
function exCount(d) { return d <= 30 ? 4 : d <= 45 ? 5 : d <= 60 ? 6 : 7; }
function generatePlan(pr) {
  const allow = EQUIP_PROFILES[pr.equipment].allow, g = GOALS[pr.goal], split = SPLITS[pr.days];
  const typeSeen = {};
  const days = split.types.map((type, i) => {
    const variant = typeSeen[type] = (typeSeen[type] ?? -1) + 1;
    const used = new Set(), list = [];
    const slots = DAY_TYPES[type].slots.slice(0, exCount(pr.duration));
    slots.forEach((m, si) => {
      let cands = EXERCISES.filter(e => e.p[0] === m && allow.includes(e.eq) && !used.has(e.id));
      if (!cands.length) cands = EXERCISES.filter(e => e.p.includes(m) && allow.includes(e.eq) && !used.has(e.id));
      if (!cands.length) return;
      const firstOfMuscle = !slots.slice(0, si).includes(m);
      const sorted = [...cands.filter(e => e.c), ...cands.filter(e => !e.c)];
      const pool = firstOfMuscle ? sorted : [...cands.filter(e => !e.c), ...cands.filter(e => e.c)];
      const ex = pool[variant % pool.length];
      used.add(ex.id);
      list.push({ id: ex.id, sets: g.sets, reps: ex.c ? g.reps : g.iso, rest: ex.c ? g.rest : Math.max(45, g.rest - 30) });
    });
    const sameType = split.types.filter(t => t === type).length > 1;
    const name = DAY_TYPES[type].n + (sameType ? ' ' + 'ABC'[variant] : '');
    return { id: uid(), dow: split.dows[i], type, name, exercises: list };
  });
  return { days, targets: targets(pr), created: todayKey() };
}
function targets(pr) {
  const w = pr.weight, bmr = 10 * w + 6.25 * pr.height - 5 * pr.age + (pr.sex === 'f' ? -161 : 5);
  const act = pr.days <= 3 ? 1.375 : pr.days <= 5 ? 1.55 : 1.725;
  const kcal = Math.round(bmr * act * GOALS[pr.goal].kcal / 10) * 10;
  const p = Math.round(w * (pr.goal === 'fitness' ? 1.6 : 2)), f = Math.round(w * 0.9);
  const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, p, c, f };
}
function todayPlanDay() { if (!S.plan) return null; const dow = new Date().getDay(); return S.plan.days.find(d => d.dow === dow) || null; }
function nextPlanDay() {
  if (!S.plan) return null;
  for (let i = 1; i <= 7; i++) { const dow = (new Date().getDay() + i) % 7; const d = S.plan.days.find(x => x.dow === dow); if (d) return { d, i }; }
  return null;
}

// Séance à partir des muscles choisis : polyarticulaires d'abord, répartition équitable entre les muscles
function generateCustom(muscles, duration) {
  const allow = EQUIP_PROFILES[S.profile.equipment].allow, g = GOALS[S.profile.goal];
  const n = Math.max(muscles.length, exCount(duration)), used = new Set(), list = [];
  const pools = Object.fromEntries(muscles.map(m => {
    const main = EXERCISES.filter(e => e.p[0] === m && allow.includes(e.eq)), other = EXERCISES.filter(e => e.p[0] !== m && e.p.includes(m) && allow.includes(e.eq));
    const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return [m, [...shuffle(main.filter(e => e.c)), ...shuffle(main.filter(e => !e.c)), ...shuffle(other)]];
  }));
  for (let round = 0; list.length < n && round < 6; round++) {
    for (const m of muscles) {
      if (list.length >= n) break;
      const ex = pools[m].find(e => !used.has(e.id)); if (!ex) continue;
      used.add(ex.id); list.push({ id: ex.id, sets: g.sets, reps: ex.c ? g.reps : g.iso, rest: ex.c ? g.rest : Math.max(45, g.rest - 30) });
    }
  }
  return list.sort((a, b) => EX[b.id].c - EX[a.id].c);
}
function customName(muscles) { return muscles.length > 3 ? 'Séance sur mesure' : muscles.map(m => MUSCLES[m]).join(' + '); }

/* ---------- streaks, XP, quêtes, badges ---------- */
function weekCounts() { const c = {}; S.history.forEach(h => { const w = weekKey(h.date); c[w] = (c[w] || 0) + 1; }); return c; }
function streakInfo() {
  const goal = S.profile?.days || 3, c = weekCounts(), cw = weekKey(todayKey());
  let cur = 0, w = cw;
  if ((c[cw] || 0) >= goal) cur++;
  w = addDays(cw, -7);
  while ((c[w] || 0) >= goal) { cur++; w = addDays(w, -7); }
  let best = 0, run = 0;
  const weeks = Object.keys(c).sort();
  if (weeks.length) {
    for (let k = weeks[0]; k <= cw; k = addDays(k, 7)) { if ((c[k] || 0) >= goal) { run++; best = Math.max(best, run); } else if (k !== cw) run = 0; }
  }
  return { cur, best: Math.max(best, cur), thisWeek: c[cw] || 0, goal };
}
function rankInfo() {
  let i = 0; while (i < RANKS.length - 1 && S.xp >= RANKS[i + 1].xp) i++;
  const r = RANKS[i], n = RANKS[i + 1];
  return { r, n, pct: n ? (S.xp - r.xp) / (n.xp - r.xp) * 100 : 100, i };
}
function addXP(n, why) { const before = rankInfo().i; S.xp += n; save(); toast(`+${n} XP · ${why}`); if (rankInfo().i > before) setTimeout(() => toast(`🏆 Nouveau rang : ${rankInfo().r.n} !`), 900); }
function dayTotals(k) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 }; const d = S.meals[k] || {};
  Object.values(d).flat().forEach(it => { t.kcal += it.kcal; t.p += it.p; t.c += it.c; t.f += it.f; });
  return t;
}
function weekVolume(wk) { return S.history.filter(h => weekKey(h.date) === wk).reduce((a, h) => a + h.volume, 0); }
function quests() {
  const t = todayKey(), wk = weekKey(t), st = streakInfo();
  const daily = [
    { id: 'd-workout', t: 'Terminer une séance', xp: 50, done: S.history.some(h => h.date === t) },
    { id: 'd-meal', t: 'Noter un repas', xp: 20, done: Object.values(S.meals[t] || {}).flat().length > 0 },
    { id: 'd-weight', t: 'Noter ton poids', xp: 10, done: S.weights.some(w => w.date === t) }
  ].map(q => ({ ...q, key: q.id + ':' + t }));
  const weekly = [
    { id: 'w-goal', t: `Faire ${st.goal} séances cette semaine`, xp: 200, done: st.thisWeek >= st.goal, prog: `${Math.min(st.thisWeek, st.goal)}/${st.goal}` },
    { id: 'w-volume', t: 'Soulever 5 000 kg cette semaine', xp: 100, done: weekVolume(wk) >= 5000, prog: `${Math.round(weekVolume(wk))}/5000 kg` }
  ].map(q => ({ ...q, key: q.id + ':' + wk }));
  return { daily, weekly };
}
function totalVolume() { return S.history.reduce((a, h) => a + h.volume, 0); }
function prCount() { return S.history.reduce((a, h) => a + (h.prs?.length || 0), 0); }
const BADGES = [
  { id: 'first', i: '🎯', n: 'Premier pas', d: 'Terminer 1 séance', t: () => S.history.length >= 1 },
  { id: 'ten', i: '🔟', n: 'Lancé', d: '10 séances', t: () => S.history.length >= 10 },
  { id: 'fifty', i: '🏅', n: 'Assidu', d: '50 séances', t: () => S.history.length >= 50 },
  { id: 'hundred', i: '💯', n: 'Centurion', d: '100 séances', t: () => S.history.length >= 100 },
  { id: 'streak4', i: '🔥', n: 'Un mois en feu', d: 'Streak de 4 semaines', t: () => streakInfo().best >= 4 },
  { id: 'streak12', i: '☄️', n: 'Inarrêtable', d: 'Streak de 12 semaines', t: () => streakInfo().best >= 12 },
  { id: 'pr1', i: '📈', n: 'Record !', d: 'Battre un record perso', t: () => prCount() >= 1 },
  { id: 'pr25', i: '🚀', n: 'Machine à records', d: '25 records perso', t: () => prCount() >= 25 },
  { id: 'ton', i: '🏗️', n: '10 tonnes', d: '10 000 kg soulevés au total', t: () => totalVolume() >= 10000 },
  { id: 'hundredton', i: '🐘', n: '100 tonnes', d: '100 000 kg soulevés', t: () => totalVolume() >= 100000 },
  { id: 'chef', i: '🥗', n: 'Bien nourri', d: 'Repas notés 7 jours', t: () => Object.keys(S.meals).filter(k => Object.values(S.meals[k]).flat().length).length >= 7 },
  { id: 'scale', i: '⚖️', n: 'Suivi', d: '10 pesées', t: () => S.weights.length >= 10 }
];
function checkBadges() {
  const fresh = BADGES.filter(b => b.t() && !S.seenBadges.includes(b.id));
  fresh.forEach(b => S.seenBadges.push(b.id));
  if (fresh.length) save();
  return fresh;
}

/* ---------- séance active ---------- */
function lastSetsFor(id) {
  for (let i = S.history.length - 1; i >= 0; i--) { const ex = S.history[i].exercises.find(e => e.id === id); if (ex) return ex.sets.filter(s => s.done); }
  return [];
}
function bestE1RM(id, beforeIdx = S.history.length) {
  let b = 0; S.history.slice(0, beforeIdx).forEach(h => h.exercises.forEach(e => { if (e.id === id) e.sets.forEach(s => { if (s.done && s.t !== 'W') b = Math.max(b, e1rm(s.w, s.r)); }); }));
  return b;
}
function makeExercise(id, nSets = 3, reps = '', restSec = 90) {
  const prev = lastSetsFor(id), firstRep = parseInt(String(reps)) || '';
  return { id, rest: restSec, reps, ss: false, sets: Array.from({ length: nSets }, (_, i) => ({ t: 'N', w: prev[i]?.w ?? '', r: prev[i]?.r ?? firstRep, done: false })) };
}
function startWorkout(name, exs, planDayId = null) {
  if (S.active && !confirm('Une séance est déjà en cours. La remplacer ?')) return;
  S.active = { name, start: Date.now(), date: todayKey(), planDayId, exercises: exs };
  save(); go('workout');
}
function startPlanDay(id) {
  const d = S.plan.days.find(x => x.id === id); if (!d) return;
  startWorkout(d.name, d.exercises.map(e => makeExercise(e.id, e.sets, e.reps, e.rest)), d.id);
}
function finishWorkout() {
  const a = S.active; if (!a) return;
  const exs = a.exercises.map(e => ({ ...e, sets: e.sets.filter(s => s.done && s.r !== '' && s.r > 0) })).filter(e => e.sets.length);
  if (!exs.length) { if (confirm('Aucune série validée. Abandonner la séance ?')) { S.active = null; stopRest(); save(); go('home'); } return; }
  const duration = Math.round((Date.now() - a.start) / 1000);
  let volume = 0, sets = 0; const prs = [];
  exs.forEach(e => {
    const prevBest = bestE1RM(e.id); let best = 0;
    e.sets.forEach(s => { s.w = s.w === '' ? 0 : s.w; if (s.t !== 'W') { volume += s.w * s.r; sets++; best = Math.max(best, e1rm(s.w, s.r)); } });
    if (best > 0 && prevBest > 0 && best > prevBest + 0.01) prs.push({ id: e.id, v: best });
  });
  const h = { id: uid(), name: a.name, date: a.date, duration, volume: Math.round(volume), sets, prs, exercises: exs };
  S.history.push(h); S.history.sort((x, y) => x.date.localeCompare(y.date));
  S.active = null; stopRest();
  const xp = 100 + sets * 5 + prs.length * 25;
  S.xp += xp; save();
  lastSummary = { h, xp, badges: checkBadges() };
  go('summary');
}

/* ---------- minuteur de repos ---------- */
function startRest(sec) {
  stopRest();
  rest = { end: Date.now() + sec * 1000, total: sec };
  rest.int = setInterval(updateRest, 250); updateRest();
}
function stopRest() { if (rest) clearInterval(rest.int); rest = null; const el = $('#rest'); if (el) el.remove(); }
function updateRest() {
  if (!rest) return;
  const left = (rest.end - Date.now()) / 1000;
  if (left <= 0) { stopRest(); vibrate([200, 100, 200]); beep(); toast('Repos terminé, c\'est reparti !'); return; }
  let el = $('#rest');
  if (!el) {
    el = document.createElement('div'); el.id = 'rest'; el.className = 'rest';
    el.innerHTML = `<div class="rest-bar"><i></i></div><div class="rest-row"><button data-a="restAdj" data-v="-15">−15</button><div><small>Repos</small><b></b></div><button data-a="restAdj" data-v="15">+15</button><button class="ghost" data-a="restSkip">Passer</button></div>`;
    document.body.appendChild(el);
  }
  el.querySelector('b').textContent = fmtDur(left);
  el.querySelector('i').style.width = (left / rest.total * 100) + '%';
}

/* ---------- navigation & rendu ---------- */
function go(v, p = null, keepBack = false) {
  if (!keepBack) back = (['exercise', 'library-pick', 'builder', 'tools', 'history-item'].includes(v)) ? { v: view, p: param } : null;
  view = v; param = p; render(); window.scrollTo(0, 0);
}
function goBack() { if (back) { const b = back; back = null; view = b.v; param = b.p; render(); } else go('home'); }

function render() {
  clearInterval(ticker); ticker = null;
  const app = $('#app');
  if (view === 'onboarding') { app.innerHTML = vOnboarding(); return; }
  const views = { home: vHome, train: vTrain, nutrition: vNutrition, progress: vProgress, me: vMe, exercise: vExercise, workout: vWorkout, summary: vSummary, 'library-pick': vPicker, builder: vBuilder, tools: vTools, 'history-item': vHistoryItem, planreveal: vPlanReveal };
  const fullscreen = ['workout', 'summary', 'library-pick', 'builder', 'planreveal'].includes(view);
  app.innerHTML = `
    ${S.active && view !== 'workout' && view !== 'library-pick' ? `<button class="resume" data-a="go" data-v="workout"><b>⏱ ${esc(S.active.name)}</b><span>Reprendre ›</span></button>` : ''}
    <main class="view view-${view}">${(views[view] || vHome)()}</main>
    ${fullscreen ? '' : tabbar()}
`;
  animateTabbar();
  if (view === 'workout') { ticker = setInterval(() => { const el = $('#elapsed'); if (el && S.active) el.textContent = fmtDur((Date.now() - S.active.start) / 1000); }, 1000); }
  if (rest) { const el = $('#rest'); if (el) el.remove(); updateRest(); }
}
const TAB_ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  train: '<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>',
  nutrition: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10"/>',
  progress: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
// Onglets « goutte » : la barre se soulève en bosse sous l'onglet actif et une goutte cuivrée flotte au-dessus.
// lastTab mémorise l'onglet précédent pour faire glisser la goutte de l'ancien vers le nouvel onglet.
const TABS = [['home', 'Accueil'], ['train', 'Entraîner'], ['nutrition', 'Nutrition'], ['progress', 'Progrès'], ['me', 'Moi']];
let lastTab = null;
function tabbar() {
  const cur = ['exercise', 'tools', 'history-item'].includes(view) && back ? back.v : view;
  const idx = Math.max(0, TABS.findIndex(([v]) => v === cur));
  const from = lastTab ?? idx;
  return `<nav class="tabbar" data-cur="${idx}" style="--i:${from}"><div class="tabs">
    <svg class="bump" viewBox="0 0 120 28" aria-hidden="true"><path class="bump-fill" d="M0 26 C22 26 26 0 60 0 C94 0 98 26 120 26 V28 H0 Z"/><path class="bump-line" d="M0 26 C22 26 26 0 60 0 C94 0 98 26 120 26"/></svg>
    <span class="trail" aria-hidden="true"></span>
    <span class="drop" aria-hidden="true"><svg viewBox="0 0 24 24">${TAB_ICONS[TABS[idx][0]]}</svg></span>
    ${TABS.map(([v, l], k) => `<div class="tabw" data-a="tab" data-v="${v}"><button class="${k === idx ? 'on' : ''}" aria-label="${l}" ${k === idx ? 'aria-current="page"' : ''}><span class="ti"><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICONS[v]}</svg></span>${l}</button>${HAPTIC}</div>`).join('')}
  </div></nav>`;
}
// Après chaque rendu : la goutte part de l'ancien onglet et glisse jusqu'au nouveau
function animateTabbar() {
  const nav = document.querySelector('.tabbar'); if (!nav) return;
  const idx = +nav.dataset.cur;
  if (lastTab !== null && lastTab !== idx) {
    // sens du déplacement : la goutte s'étire vers la droite ou vers la gauche
    nav.classList.add('moving', idx > lastTab ? 'to-right' : 'to-left');
    requestAnimationFrame(() => requestAnimationFrame(() => nav.style.setProperty('--i', idx)));
    setTimeout(() => nav.classList.remove('moving'), 800);
  }
  lastTab = idx;
}
const header = (title, sub = '', right = '') => `<header class="top"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right}</header>`;
const backHeader = (title, right = '') => `<header class="top small"><button class="icon" data-a="back">‹</button><h2>${title}</h2>${right || '<span></span>'}</header>`;

/* ---------- onboarding ---------- */
function startOnboarding(edit = false) {
  const p = S.profile || {};
  ob = { step: edit ? 1 : 0, edit, d: { goal: p.goal || null, days: p.days || null, duration: p.duration || null, equipment: p.equipment || null, sex: p.sex || 'h', age: p.age || 30, height: p.height || 175, weight: p.weight || 75, target: p.target || '' } };
}
function vOnboarding() {
  if (!ob) startOnboarding();
  const d = ob.d, steps = 5;
  const opt = (field, val, label, desc = '', icon = '') => `<button class="opt ${d[field] == val ? 'on' : ''}" data-a="obSet" data-f="${field}" data-v="${val}">${icon ? `<span class="oi">${icon}</span>` : ''}<span><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</span></button>`;
  let body = '';
  switch (ob.step) {
    case 0: body = `<div class="hero"><div class="logo-big">🔥</div><h1>Ironweek</h1><p>Ton coach de musculation : un plan sur mesure, le suivi de tes séances, ta nutrition et un streak hebdomadaire qui te garde motivé.</p><button class="btn big" data-a="obNext">C'est parti</button><button class="btn ghost" data-a="importData">J'ai déjà des données (importer)</button></div>`; break;
    case 1: body = `<h2>Quel est ton objectif ?</h2>${Object.entries(GOALS).map(([k, g]) => opt('goal', k, g.label, '', g.icon)).join('')}`; break;
    case 2: body = `<h2>Combien de séances par semaine ?</h2><p class="muted">Ton streak augmente chaque semaine où tu atteins cet objectif. Les jours de repos ne le cassent pas.</p><div class="grid5">${[2, 3, 4, 5, 6].map(n => `<button class="opt num ${d.days == n ? 'on' : ''}" data-a="obSet" data-f="days" data-v="${n}"><b>${n}</b></button>`).join('')}</div>`; break;
    case 3: body = `<h2>Combien de temps par séance ?</h2>${[30, 45, 60, 90].map(n => opt('duration', n, n + ' min', exCount(n) + ' exercices environ', '⏱')).join('')}`; break;
    case 4: body = `<h2>Quel matériel as-tu ?</h2>${Object.entries(EQUIP_PROFILES).map(([k, e]) => opt('equipment', k, e.label, e.desc, k === 'gym' ? '🏢' : k === 'dumbbell' ? '🏠' : '🤸')).join('')}`; break;
    case 5: body = `<h2>Parle-moi de toi</h2><p class="muted">Pour calculer tes objectifs de calories et de macros.</p>
      <div class="seg">${[['h', 'Homme'], ['f', 'Femme']].map(([v, l]) => `<button class="${d.sex === v ? 'on' : ''}" data-a="obSet" data-f="sex" data-v="${v}" data-stay="1">${l}</button>`).join('')}</div>
      <label class="field">Âge<input type="number" inputmode="numeric" data-in="ob" data-f="age" value="${d.age}"></label>
      <label class="field">Taille (cm)<input type="number" inputmode="numeric" data-in="ob" data-f="height" value="${d.height}"></label>
      <label class="field">Poids (kg)<input type="number" inputmode="decimal" step="0.1" data-in="ob" data-f="weight" value="${d.weight}"></label>
      <label class="field">Poids visé (kg, facultatif)<input type="number" inputmode="decimal" step="0.1" data-in="ob" data-f="target" value="${d.target}"></label>
      <button class="btn big" data-a="obFinish">Générer mon plan</button>`; break;
  }
  return `<div class="onboarding">${ob.step > 0 ? `<div class="ob-top"><button class="icon" data-a="obBack">‹</button><div class="progress"><i style="width:${ob.step / steps * 100}%"></i></div></div>` : ''}<div class="ob-body">${body}</div></div>`;
}
function vPlanReveal() {
  const p = S.plan, t = p.targets;
  return `<div class="pad">
    <h1 class="center">Ton plan est prêt ✨</h1>
    <p class="center muted">${S.profile.days} séances par semaine · ${GOALS[S.profile.goal].label.toLowerCase()}</p>
    <div class="weekstrip">${[1, 2, 3, 4, 5, 6, 0].map(dow => { const d = p.days.find(x => x.dow === dow); return `<div class="${d ? 'on' : ''}"><small>${DOW[dow]}</small><b>${d ? '💪' : '😴'}</b></div>`; }).join('')}</div>
    ${p.days.map(d => { const m = musclesOf(d.exercises.map(e => e.id)); return `<div class="card row">${bodyMap(m.p, m.s, 'mini')}<div><small class="muted">${DOW_LONG[d.dow]}</small><h3>${esc(d.name)}</h3><p class="muted">${d.exercises.length} exercices · ${m.p.map(x => MUSCLES[x]).join(', ')}</p></div></div>`; }).join('')}
    <div class="card"><h3>Objectifs nutrition quotidiens</h3><div class="macros4"><div><b>${t.kcal}</b><small>kcal</small></div><div><b>${t.p} g</b><small>protéines</small></div><div><b>${t.c} g</b><small>glucides</small></div><div><b>${t.f} g</b><small>lipides</small></div></div><p class="muted tiny">Estimation (formule de Mifflin-St Jeor). Ce n'est pas un avis médical.</p></div>
    <button class="btn big" data-a="tab" data-v="home">Commencer</button></div>`;
}

/* ---------- Accueil ---------- */
function vHome() {
  const st = streakInfo(), rk = rankInfo(), td = todayPlanDay(), t = S.plan.targets, tot = dayTotals(todayKey());
  const wk = weekKey(todayKey()), doneDays = new Set(S.history.filter(h => weekKey(h.date) === wk).map(h => h.date));
  const hour = new Date().getHours(), hi = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
  const planDows = new Set(S.plan.days.map(d => d.dow));
  // rangée des jours de la semaine
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const k = addDays(wk, i), d = parseKey(k);
    const cls = [k === todayKey() ? 'today' : '', doneDays.has(k) ? 'done' : '', planDows.has(d.getDay()) ? 'plan' : ''].join(' ');
    return `<div class="${cls}">${DOW[d.getDay()]}<b>${d.getDate()}</b></div>`;
  }).join('');
  // grand bloc : séance du jour (ou prochaine séance)
  const streakTag = `<span class="tag">🔥 ${st.cur} semaine${st.cur > 1 ? 's' : ''}</span>`;
  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
  let hero;
  if (td) {
    const m = musclesOf(td.exercises.map(e => e.id)), first = td.exercises[0]?.id, doneToday = S.history.some(h => h.date === todayKey());
    hero = `<button class="hero" data-a="startPlan" data-v="${td.id}">${first && EX_IMG[first] ? `<i class="art" style="${spriteStyle(first, EX_IMG[first][3] > 1 ? 1 : 0)}"></i>` : ''}${streakTag}
      <span class="txt"><h2>${esc(td.name)}</h2><small>${doneToday ? '✓ Faite aujourd\'hui · ' : ''}${m.p.slice(0, 3).map(x => MUSCLES[x]).join(' · ')}</small></span><span class="play">${playIcon}</span></button>`;
  } else {
    const n = nextPlanDay();
    hero = `<div class="hero rest-hero">${streakTag}<span class="txt"><h2>Jour de repos</h2><small>${n ? `Prochaine : ${esc(n.d.name)} ${n.i === 1 ? 'demain' : DOW_LONG[n.d.dow].toLowerCase()}` : 'Récupère bien'}</small></span>${n ? `<button class="play" data-a="startPlan" data-v="${n.d.id}" aria-label="Faire ${esc(n.d.name)} maintenant">${playIcon}</button>` : ''}</div>`;
  }
  const q = quests();
  const qRow = q2 => `<div class="quest ${q2.done ? 'done' : ''}"><span>${q2.done ? '✅' : '⬜'}</span><div><b>${q2.t}</b>${q2.prog ? `<small>${q2.prog}</small>` : ''}</div>${S.claimed[q2.key] ? '<span class="pill">Réclamé</span>' : q2.done ? `<button class="btn tiny" data-a="claim" data-v="${q2.key}" data-xp="${q2.xp}">+${q2.xp} XP</button>` : `<span class="muted tiny">+${q2.xp} XP</span>`}</div>`;
  const left = Math.round(t.kcal - tot.kcal);
  return `${header(`<span class="muted" style="font-weight:400;font-size:19px;display:block">${hi}${S.profile.name ? ',' : ''}</span>${S.profile.name ? esc(S.profile.name) : 'Prêt à t\'entraîner ?'} 👋`)}
    <div class="daystrip">${days}</div>
    ${hero}
    <div class="sechead"><h3>Ta progression</h3><button data-a="tab" data-v="progress">Tout voir →</button></div>
    <div class="card goal" data-a="tab" data-v="progress"><div><small>Objectif hebdo</small><b>${Math.min(st.thisWeek, st.goal)} / ${st.goal} <span>séances</span></b><small class="muted tiny">${st.thisWeek >= st.goal ? 'Streak sécurisé cette semaine ✅' : `Encore ${st.goal - st.thisWeek} pour garder ton streak · record ${st.best}`}</small></div>${ring(st.thisWeek / st.goal, 76)}</div>
    <button class="card linkcard" data-a="go" data-v="train" data-p="custom">🎯 Créer une séance en choisissant tes muscles <span>›</span></button>
    <div class="card" data-a="tab" data-v="nutrition"><div class="row between"><div><small class="muted">Nutrition</small><h3>${left >= 0 ? left + ' kcal restantes' : -left + ' kcal au-dessus'}</h3></div>${ring(tot.kcal / t.kcal)}</div>${macroBars(tot, t)}</div>
    <div class="card rank" data-a="tab" data-v="progress"><div class="row between"><div><small class="muted">Rang</small><h3>${rk.r.n}</h3></div><b>${S.xp} XP</b></div><div class="progress"><i style="width:${rk.pct}%"></i></div><small class="muted">${rk.n ? `${rk.n.xp - S.xp} XP avant ${rk.n.n}` : 'Rang maximal atteint 🐐'}</small></div>
    <div class="card"><h3>Quêtes du jour</h3>${q.daily.map(qRow).join('')}<h3 class="mt">Quêtes de la semaine</h3>${q.weekly.map(qRow).join('')}</div>`;
}
function ring(frac, size = 64) {
  const r = 26, c = 2 * Math.PI * r, f = Math.min(1, Math.max(0, frac || 0));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" stroke="var(--line)" stroke-width="7" fill="none"/><circle cx="32" cy="32" r="${r}" stroke="${frac > 1 ? 'var(--warn)' : 'var(--accent-2)'}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${Math.round((frac || 0) * 100)}%</text></svg>`;
}
function macroBars(tot, t) {
  return `<div class="macros">${[['p', 'Protéines', 'var(--p)'], ['c', 'Glucides', 'var(--c)'], ['f', 'Lipides', 'var(--f)']].map(([k, l, col]) => `<div><div class="row between"><small>${l}</small><small><b>${Math.round(tot[k])}</b>/${t[k]} g</small></div><div class="bar"><i style="width:${Math.min(100, tot[k] / t[k] * 100)}%;background:${col}"></i></div></div>`).join('')}</div>`;
}

/* ---------- Entraîner ---------- */
function vTrain() {
  const tab = param || 'plan';
  const seg = `<div class="seg">${[['custom', 'Sur mesure'], ['plan', 'Plan'], ['mine', 'Séances'], ['library', 'Exercices']].map(([v, l]) => `<button class="${tab === v ? 'on' : ''}" data-a="go" data-v="train" data-p="${v}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'plan') {
    const dowToday = new Date().getDay();
    body = [1, 2, 3, 4, 5, 6, 0].map(dow => {
      const d = S.plan.days.find(x => x.dow === dow);
      if (!d) return `<div class="planday off ${dow === dowToday ? 'is-today' : ''}"><small>${DOW_LONG[dow]}</small><span class="muted">Repos</span></div>`;
      const m = musclesOf(d.exercises.map(e => e.id));
      return `<details class="card planday ${dow === dowToday ? 'is-today' : ''}"><summary><div><small>${DOW_LONG[dow]}${dow === dowToday ? ' · aujourd\'hui' : ''}</small><h3>${esc(d.name)}</h3><p class="muted">${d.exercises.length} exercices · ${m.p.slice(0, 4).map(x => MUSCLES[x]).join(', ')}</p></div><span class="chev">›</span></summary>
        ${bodyMap(m.p, m.s)}
        ${d.exercises.map((e, i) => `<div class="exrow">${exThumb(e.id)}<button class="link grow" data-a="exercise" data-v="${e.id}"><b>${EX[e.id].n}</b><small>${e.sets} × ${e.reps} · repos ${e.rest}s</small></button><button class="icon sm" data-a="swapPlan" data-d="${d.id}" data-i="${i}" title="Remplacer">⇄</button></div>`).join('')}
        <button class="btn" data-a="startPlan" data-v="${d.id}">▶ Démarrer</button></details>`;
    }).join('') + `<button class="btn ghost" data-a="regen">↻ Régénérer le plan</button><button class="btn ghost" data-a="editProfile">Modifier mes réponses</button>`;
  } else if (tab === 'custom') {
    body = customBody();
  } else if (tab === 'mine') {
    const hist = [...S.history].reverse();
    body = `<div class="row gap"><button class="btn" data-a="emptyWorkout">+ Séance libre</button><button class="btn ghost" data-a="newBuilder">✎ Créer un modèle</button></div>
      <h3 class="mt">Mes modèles</h3>${S.custom.length ? S.custom.map(c => `<div class="card row between"><div><h3>${esc(c.name)}</h3><p class="muted">${c.exercises.map(id => EX[id]?.n).filter(Boolean).slice(0, 3).join(', ')}${c.exercises.length > 3 ? '…' : ''}</p></div><div class="row gap"><button class="icon sm" data-a="delCustom" data-v="${c.id}">🗑</button><button class="btn tiny" data-a="startCustom" data-v="${c.id}">▶</button></div></div>`).join('') : '<p class="muted">Crée tes propres séances à partir de la bibliothèque.</p>'}
      <div class="row between mt"><h3>Historique</h3><button class="btn tiny ghost" data-a="pastWorkout">+ Séance passée</button></div>
      ${hist.length ? hist.map(h => `<button class="card histrow" data-a="histItem" data-v="${h.id}"><div><b>${esc(h.name)}</b><small class="muted">${fmtDate(h.date)} · ${fmtDur(h.duration)} · ${h.sets} séries</small></div><div class="right"><b>${showW(h.volume)} ${unit()}</b>${h.prs?.length ? `<small class="pr">🏆 ${h.prs.length} PR</small>` : ''}</div></button>`).join('') : '<p class="muted">Aucune séance pour l\'instant.</p>'}`;
  } else {
    body = libraryList();
  }
  return header('Entraîner', S.plan ? `${S.profile.days} séances/semaine · ${EQUIP_PROFILES[S.profile.equipment].label}` : '') + seg + body;
}
function customBody() {
  const dur = pick.duration || S.profile.duration;
  let out = `<div class="card picker"><div class="row between"><h3>Touche les muscles à travailler</h3>${pick.muscles.length ? '<button class="btn tiny ghost" data-a="clearMuscles">Effacer</button>' : ''}</div>
    ${bodyMap(pick.muscles, [], 'select', true)}
    <div class="chips">${Object.entries(MUSCLES).map(([k, l]) => `<button class="chip ${pick.muscles.includes(k) ? 'on' : ''}" data-a="toggleMuscle" data-m="${k}">${l}</button>`).join('')}</div>
    <div class="row between"><small class="muted">Durée</small><div class="seg mini">${[30, 45, 60, 90].map(d => `<button class="${dur === d ? 'on' : ''}" data-a="pickDur" data-v="${d}">${d}′</button>`).join('')}</div></div>
    <button class="btn big" data-a="genCustom" ${pick.muscles.length ? '' : 'disabled'}>${pick.muscles.length ? `Générer la séance (${pick.muscles.length} muscle${pick.muscles.length > 1 ? 's' : ''})` : 'Choisis au moins un muscle'}</button></div>`;
  if (pick.list && pick.list.length) {
    const m = musclesOf(pick.list.map(e => e.id));
    out += `<div class="card"><div class="row between"><div><small class="muted">Ta séance</small><h3>${esc(customName(pick.muscles))}</h3><p class="muted">${pick.list.length} exercices · ~${dur} min</p></div><button class="icon sm" data-a="genCustom" title="Autres exercices">↻</button></div>
      ${pick.list.map((e, i) => `<div class="exrow">${exThumb(e.id)}<button class="link grow" data-a="exercise" data-v="${e.id}"><b>${EX[e.id].n}</b><small>${e.sets} × ${e.reps} · ${EX[e.id].p.map(x => MUSCLES[x]).join(', ')}</small></button><button class="icon sm" data-a="swapCustom" data-i="${i}" title="Remplacer">⇄</button><button class="icon sm" data-a="delCustomEx" data-i="${i}" title="Retirer">✕</button></div>`).join('')}
      <div class="row gap"><button class="btn" data-a="startPick">▶ Démarrer</button><button class="btn ghost" data-a="savePick">Enregistrer</button></div></div>`;
  } else if (pick.list) out += '<p class="muted center">Aucun exercice disponible avec ton matériel pour cette sélection.</p>';
  return out;
}
function libraryList() {
  const q = lib.q.toLowerCase();
  const list = EXERCISES.filter(e => (lib.m === 'all' || e.p.includes(lib.m)) && (lib.e === 'all' || e.eq === lib.e) && (!q || e.n.toLowerCase().includes(q)));
  return `<input class="search" type="search" placeholder="Rechercher un exercice…" data-in="libq" value="${esc(lib.q)}">
    <div class="chips scroll">${[['all', 'Tous'], ...Object.entries(MUSCLES)].map(([k, l]) => `<button class="chip ${lib.m === k ? 'on' : ''}" data-a="libM" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="chips scroll">${[['all', 'Tout matériel'], ...Object.entries(EQUIP)].map(([k, l]) => `<button class="chip ${lib.e === k ? 'on' : ''}" data-a="libE" data-v="${k}">${l}</button>`).join('')}</div>
    <div id="liblist">${libItems(list)}</div>`;
}
function libItems(list) {
  if (!list.length) return '<p class="muted center">Aucun exercice trouvé.</p>';
  return list.map(e => `<div class="libitem">${exThumb(e.id)}<button class="link grow" data-a="exercise" data-v="${e.id}"><b>${e.n}</b><small>${e.p.map(m => MUSCLES[m]).join(', ')} · ${EQUIP[e.eq]}</small></button>${lib.pick ? `<button class="btn tiny" data-a="pickEx" data-v="${e.id}">Ajouter</button>` : ''}</div>`).join('');
}
function vPicker() {
  const title = lib.pick?.mode === 'swap' ? 'Remplacer par…' : 'Ajouter un exercice';
  return backHeader(title) + `<div class="pad">${libraryList()}</div>`;
}
function vExercise() {
  const e = EX[param]; if (!e) return backHeader('Exercice') + '<p>Introuvable.</p>';
  const best = bestE1RM(e.id), hist = [];
  S.history.forEach(h => h.exercises.forEach(x => { if (x.id === e.id) hist.push({ date: h.date, sets: x.sets }); }));
  return backHeader(e.n) + `<div class="pad">
    ${exAnim(e.id, 'hero')}
    <div class="card">${bodyMap(e.p, e.s, 'big')}<div class="legend"><span><i class="dot a"></i>Principaux : ${e.p.map(m => MUSCLES[m]).join(', ')}</span>${e.s.length ? `<span><i class="dot b"></i>Secondaires : ${e.s.map(m => MUSCLES[m]).join(', ')}</span>` : ''}</div></div>
    <div class="card"><div class="row between"><h3>Exécution</h3><span class="pill">${EQUIP[e.eq]}</span></div><ol class="steps">${e.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
    <div class="card"><h3>Mes performances</h3>${best ? `<p>1RM estimé : <b>${showW(best)} ${unit()}</b></p>` : '<p class="muted">Pas encore réalisé.</p>'}
      ${hist.slice(-5).reverse().map(x => `<div class="hist-line"><small class="muted">${fmtDate(x.date)}</small><span>${x.sets.map(s => `${showW(s.w)}×${s.r}`).join(' · ')}</span></div>`).join('')}</div>
    ${S.active ? `<button class="btn big" data-a="addToActive" data-v="${e.id}">+ Ajouter à la séance en cours</button>` : ''}</div>`;
}

/* ---------- séance en cours ---------- */
function vWorkout() {
  const a = S.active; if (!a) { setTimeout(() => go('home')); return ''; }
  return `<header class="top small sticky"><button class="icon" data-a="minimize" title="Réduire">⌄</button><div class="center"><input class="title-in" data-in="wname" value="${esc(a.name)}"><small id="elapsed">${fmtDur((Date.now() - a.start) / 1000)}</small></div><button class="btn tiny ok" data-a="finish">Terminer</button></header>
    <div class="pad">
    <label class="field inline">Date<input type="date" data-in="wdate" value="${a.date}" max="${todayKey()}"></label>
    ${a.exercises.map((ex, ei) => {
      const e = EX[ex.id], prev = lastSetsFor(ex.id);
      return `<div class="card wex ${ex.ss ? 'ss' : ''}" data-ei="${ei}">
        <div class="row between"><button class="link" data-a="exercise" data-v="${ex.id}"><h3>${e.n}</h3><small class="muted">${e.p.map(m => MUSCLES[m]).join(', ')}${ex.reps ? ` · objectif ${ex.reps} reps` : ''}</small></button>
        <details class="menu"><summary class="icon sm">⋯</summary><div><button data-a="ssToggle" data-ei="${ei}">${ex.ss ? 'Retirer le superset' : 'Superset avec le suivant'}</button><button data-a="swapActive" data-ei="${ei}">Remplacer l'exercice</button><button data-a="moveEx" data-ei="${ei}" data-v="-1">Monter</button><button data-a="moveEx" data-ei="${ei}" data-v="1">Descendre</button><label>Repos (s) <input type="number" data-in="exrest" data-ei="${ei}" value="${ex.rest}"></label><button class="danger" data-a="delEx" data-ei="${ei}">Supprimer</button></div></details></div>
        ${ex.ss ? '<div class="ss-tag">Superset ↓</div>' : ''}
        <details class="demo" ${ex.sets.some(x => x.done) ? '' : 'open'}><summary>Démo</summary>${exAnim(ex.id)}</details>
        <div class="sets"><div class="sethead"><span>Série</span><span>Précédent</span><span>${unit()}</span><span>Reps</span><span>✓</span></div>
        ${ex.sets.map((s, si) => `<div class="setrow ${s.done ? 'done' : ''}">
          <button class="stype t${s.t}" data-a="setType" data-ei="${ei}" data-si="${si}">${s.t === 'N' ? si + 1 - ex.sets.slice(0, si).filter(x => x.t === 'W').length : s.t === 'W' ? 'É' : 'D'}</button>
          <span class="prev">${prev[si] ? `${showW(prev[si].w)}×${prev[si].r}` : '—'}</span>
          <input type="number" inputmode="decimal" step="0.5" data-in="setw" data-ei="${ei}" data-si="${si}" value="${showW(s.w)}" placeholder="0">
          <input type="number" inputmode="numeric" data-in="setr" data-ei="${ei}" data-si="${si}" value="${s.r}" placeholder="0">
          <span class="hw" data-a="setDone" data-ei="${ei}" data-si="${si}"><button class="check" aria-label="Valider la série">${s.done ? '✓' : ''}</button>${HAPTIC}</span></div>`).join('')}
        </div>
        <div class="row gap"><button class="btn tiny ghost" data-a="addSet" data-ei="${ei}">+ Série</button><button class="btn tiny ghost" data-a="delSet" data-ei="${ei}">− Série</button></div>
        <p class="muted tiny">Touche le numéro pour changer le type : échauffement (É) ou dégressive (D).</p></div>`;
    }).join('')}
    <button class="btn ghost big" data-a="addExercise">+ Ajouter un exercice</button>
    <button class="btn danger-ghost" data-a="cancelWorkout">Abandonner la séance</button></div>`;
}
function vSummary() {
  const s = lastSummary; if (!s) { setTimeout(() => go('home')); return ''; }
  const h = s.h, st = streakInfo();
  return `<div class="pad summary">
    <div class="center"><div class="logo-big">🎉</div><h1>Séance terminée !</h1><p class="muted">${esc(h.name)} · ${fmtDate(h.date)}</p></div>
    <div class="stats3"><div><b>${fmtDur(h.duration)}</b><small>Durée</small></div><div><b>${showW(h.volume)} ${unit()}</b><small>Volume</small></div><div><b>${h.sets}</b><small>Séries</small></div></div>
    <div class="card center"><b class="xp">+${s.xp} XP</b><p class="muted">Rang : ${rankInfo().r.n} · 🔥 ${st.cur} semaine${st.cur > 1 ? 's' : ''} · ${st.thisWeek}/${st.goal} cette semaine</p></div>
    ${h.prs.length ? `<div class="card"><h3>🏆 Nouveaux records</h3>${h.prs.map(p => `<div class="row between"><span>${EX[p.id].n}</span><b>${showW(p.v)} ${unit()} (1RM est.)</b></div>`).join('')}</div>` : ''}
    ${s.badges.length ? `<div class="card"><h3>Nouveaux badges</h3><div class="badges">${s.badges.map(b => `<div class="badge on"><span>${b.i}</span><b>${b.n}</b></div>`).join('')}</div></div>` : ''}
    <div class="card">${h.exercises.map(e => `<div class="hist-line"><b>${EX[e.id].n}</b><span>${e.sets.map(x => `${showW(x.w)}×${x.r}`).join(' · ')}</span></div>`).join('')}</div>
    <button class="btn big" data-a="share" data-v="${h.id}">📤 Partager</button>
    <button class="btn ghost" data-a="tab" data-v="home">Fermer</button></div>`;
}
function vHistoryItem() {
  const h = S.history.find(x => x.id === param); if (!h) return backHeader('Séance');
  return backHeader(esc(h.name), `<button class="icon" data-a="share" data-v="${h.id}">📤</button>`) + `<div class="pad">
    <div class="stats3"><div><b>${fmtDur(h.duration)}</b><small>Durée</small></div><div><b>${showW(h.volume)} ${unit()}</b><small>Volume</small></div><div><b>${h.sets}</b><small>Séries</small></div></div>
    <p class="muted center">${fmtDate(h.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
    ${h.exercises.map(e => `<div class="card"><h3>${EX[e.id].n} ${h.prs?.some(p => p.id === e.id) ? '🏆' : ''}</h3>${e.sets.map((x, i) => `<div class="row between"><small class="muted">${x.t === 'W' ? 'Échauff.' : x.t === 'D' ? 'Dégressive' : 'Série ' + (i + 1)}</small><span>${showW(x.w)} ${unit()} × ${x.r}</span></div>`).join('')}</div>`).join('')}
    <button class="btn" data-a="repeatWorkout" data-v="${h.id}">↻ Refaire cette séance</button>
    <button class="btn danger-ghost" data-a="delHist" data-v="${h.id}">Supprimer</button></div>`;
}
function vBuilder() {
  const b = builder;
  return backHeader('Nouveau modèle', `<button class="btn tiny" data-a="saveBuilder">Enregistrer</button>`) + `<div class="pad">
    <label class="field">Nom<input data-in="bname" value="${esc(b.name)}" placeholder="Ex. Bras & épaules"></label>
    ${b.exercises.length ? (() => { const m = musclesOf(b.exercises); return `<div class="card">${bodyMap(m.p, m.s)}</div>`; })() : ''}
    ${b.exercises.map((id, i) => `<div class="card row between"><span>${i + 1}. ${EX[id].n}</span><button class="icon sm" data-a="bDel" data-v="${i}">✕</button></div>`).join('')}
    <button class="btn ghost big" data-a="bAdd">+ Ajouter un exercice</button></div>`;
}

/* ---------- Nutrition ---------- */
function vNutrition() {
  const t = S.plan.targets, tot = dayTotals(nutDate), day = S.meals[nutDate] || {}, left = Math.round(t.kcal - tot.kcal);
  return header('Nutrition') + `
    <div class="datenav"><button class="icon" data-a="nutDay" data-v="-1">‹</button><b>${nutDate === todayKey() ? 'Aujourd\'hui' : fmtDate(nutDate)}</b><button class="icon" data-a="nutDay" data-v="1" ${nutDate >= todayKey() ? 'disabled' : ''}>›</button></div>
    <div class="card center">${ring(tot.kcal / t.kcal, 120)}<h2>${left >= 0 ? left : -left} kcal</h2><p class="muted">${left >= 0 ? 'restantes' : 'au-dessus de l\'objectif'} · ${Math.round(tot.kcal)} / ${t.kcal} consommées</p>${macroBars(tot, t)}</div>
    ${Object.entries(MEALS).map(([k, l]) => { const items = day[k] || [], kc = items.reduce((a, x) => a + x.kcal, 0); return `<div class="card"><div class="row between"><h3>${l}</h3><div class="row gap"><small class="muted">${Math.round(kc)} kcal</small><button class="icon sm add" data-a="addFood" data-v="${k}">+</button></div></div>
      ${items.map((it, i) => `<div class="fooditem"><div><b>${esc(it.n)}</b><small class="muted">${it.g ? it.g + ' g · ' : ''}P ${Math.round(it.p)} · G ${Math.round(it.c)} · L ${Math.round(it.f)}</small></div><span>${Math.round(it.kcal)}</span><button class="icon sm" data-a="delFood" data-m="${k}" data-v="${i}">✕</button></div>`).join('')}</div>`; }).join('')}
    <button class="btn ghost" data-a="quickAdd">⚡ Ajout rapide de calories</button>`;
}
function foodSheet(meal) {
  sheet(`<h2>Ajouter — ${MEALS[meal]}</h2>
    <input class="search" type="search" placeholder="Rechercher un aliment…" id="fq" data-in="foodq">
    <div id="foodlist" class="foodlist">${foodItems('', meal)}</div>
    <details class="card"><summary><b>Aliment personnalisé</b></summary>
      <label class="field">Nom<input id="cf-n"></label>
      <div class="grid2"><label class="field">kcal<input id="cf-k" type="number" inputmode="decimal"></label><label class="field">Protéines (g)<input id="cf-p" type="number" inputmode="decimal"></label><label class="field">Glucides (g)<input id="cf-c" type="number" inputmode="decimal"></label><label class="field">Lipides (g)<input id="cf-f" type="number" inputmode="decimal"></label></div>
      <button class="btn" data-a="addCustomFood" data-v="${meal}">Ajouter</button></details>`);
}
function foodItems(q, meal) {
  q = q.toLowerCase();
  const recent = []; const seen = new Set();
  Object.keys(S.meals).sort().reverse().forEach(k => Object.values(S.meals[k]).flat().forEach(it => { if (it.g && !seen.has(it.n)) { seen.add(it.n); recent.push(it.n); } }));
  let list = FOODS.filter(f => !q || f.n.toLowerCase().includes(q));
  if (!q) list.sort((a, b) => (recent.indexOf(b.n) >= 0 ? 1 : 0) - (recent.indexOf(a.n) >= 0 ? 1 : 0));
  return list.slice(0, 40).map(f => `<div class="fooditem"><div><b>${esc(f.n)}</b><small class="muted">${f.kcal} kcal / 100 g · P ${f.p} G ${f.c} L ${f.f}</small></div><input type="number" inputmode="numeric" class="grams" value="100" aria-label="grammes"><button class="btn tiny" data-a="pickFood" data-v="${esc(f.n)}" data-m="${meal}">+</button></div>`).join('') || '<p class="muted">Rien trouvé — utilise un aliment personnalisé.</p>';
}
function addMealItem(meal, item) {
  const d = S.meals[nutDate] = S.meals[nutDate] || {}; (d[meal] = d[meal] || []).push(item); save();
}

/* ---------- Progrès ---------- */
function vProgress() {
  const wk = weekKey(todayKey()), pwk = addDays(wk, -7);
  const ws = k => { const hs = S.history.filter(h => weekKey(h.date) === k); return { n: hs.length, v: hs.reduce((a, h) => a + h.volume, 0), t: hs.reduce((a, h) => a + h.duration, 0) }; };
  const a = ws(wk), b = ws(pwk);
  const delta = (x, y) => y ? `<small class="${x >= y ? 'up' : 'down'}">${x >= y ? '▲' : '▼'} ${Math.abs(Math.round((x - y) / y * 100))}%</small>` : '<small class="muted">—</small>';
  const prs = {}; S.history.forEach(h => h.exercises.forEach(e => e.sets.forEach(s => { if (s.t !== 'W') { const v = e1rm(s.w, s.r); if (v > (prs[e.id] || 0)) prs[e.id] = v; } })));
  const prList = Object.entries(prs).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 8);
  const lastM = S.measures[S.measures.length - 1] || {};
  const st = streakInfo(), rk = rankInfo();
  // volume des 8 dernières semaines
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(wk, -7 * (7 - i))), vols = weeks.map(k => ws(k).v), maxV = Math.max(1, ...vols);
  return header('Progrès') + `
    <div class="card"><h3>Cette semaine</h3><div class="stats3"><div><b>${a.n}</b><small>Séances</small>${delta(a.n, b.n)}</div><div><b>${showW(a.v)}</b><small>Volume (${unit()})</small>${delta(a.v, b.v)}</div><div><b>${Math.round(a.t / 60)} min</b><small>Temps</small>${delta(a.t, b.t)}</div></div>
      <div class="bars">${vols.map((v, i) => `<div><i style="height:${v / maxV * 100}%"></i><small>${parseKey(weeks[i]).getDate()}/${parseKey(weeks[i]).getMonth() + 1}</small></div>`).join('')}</div><p class="muted tiny center">Volume par semaine</p></div>
    <div class="card"><div class="row between"><h3>Poids</h3>${S.profile.target ? `<small class="muted">Objectif : ${S.profile.target} kg</small>` : ''}</div>${weightChart()}
      <div class="row gap"><input type="number" inputmode="decimal" step="0.1" id="wIn" placeholder="Poids du jour (kg)"><button class="btn" data-a="logWeight">Noter</button></div></div>
    <div class="card"><h3>Mensurations (cm)</h3><div class="grid2">${[['waist', 'Tour de taille'], ['chest', 'Poitrine'], ['arm', 'Bras'], ['thigh', 'Cuisse'], ['hips', 'Hanches'], ['neck', 'Cou']].map(([k, l]) => `<label class="field">${l}<input type="number" inputmode="decimal" step="0.1" id="m-${k}" placeholder="${lastM[k] ?? ''}"></label>`).join('')}</div><button class="btn ghost" data-a="logMeasure">Enregistrer</button>${lastM.date ? `<p class="muted tiny">Dernière mesure : ${fmtDate(lastM.date)}</p>` : ''}</div>
    <div class="card"><div class="row between"><h3>Photos de progression</h3><label class="btn tiny">+ Photo<input type="file" accept="image/*" capture="environment" hidden data-in="photo"></label></div>
      <div class="photos">${S.photos.slice().reverse().map(p => `<figure><img src="${p.src}" alt="Photo du ${p.date}"><figcaption>${fmtDate(p.date, { day: 'numeric', month: 'short' })}<button data-a="delPhoto" data-v="${p.id}">✕</button></figcaption></figure>`).join('') || '<p class="muted">Les photos restent uniquement sur ton appareil.</p>'}</div></div>
    <div class="card"><h3>Records (1RM estimé)</h3>${prList.length ? prList.map(([id, v]) => `<div class="row between"><button class="link" data-a="exercise" data-v="${id}">${EX[id].n}</button><b>${showW(v)} ${unit()}</b></div>`).join('') : '<p class="muted">Tes records apparaîtront ici.</p>'}</div>
    <div class="card"><div class="row between"><h3>Rang : ${rk.r.n}</h3><b>${S.xp} XP</b></div><div class="ranks">${RANKS.map((r, i) => `<span class="${i <= rk.i ? 'on' : ''}">${r.n}</span>`).join('')}</div><p class="muted tiny">Streak actuel ${st.cur} · record ${st.best} semaines</p></div>
    <div class="card"><h3>Badges</h3><div class="badges">${BADGES.map(b => `<div class="badge ${b.t() ? 'on' : ''}"><span>${b.i}</span><b>${b.n}</b><small>${b.d}</small></div>`).join('')}</div></div>`;
}
function weightChart() {
  const pts = S.weights.slice(-30);
  if (pts.length < 2) return `<p class="muted">${pts.length ? `Dernier : <b>${pts[0].kg} kg</b>. ` : ''}Note ton poids régulièrement pour voir ta courbe.</p>`;
  const vals = pts.map(p => p.kg).concat(S.profile.target ? [S.profile.target] : []);
  const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1, W = 300, H = 120;
  const x = i => i / (pts.length - 1) * W, y = v => H - (v - min) / (max - min) * H;
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1], first = pts[0], diff = Math.round((last.kg - first.kg) * 10) / 10;
  return `<div class="row between"><b class="big">${last.kg} kg</b><small class="muted">${diff > 0 ? '+' : ''}${diff} kg depuis ${fmtDate(first.date, { day: 'numeric', month: 'short' })}</small></div>
    <svg class="chart" viewBox="-5 -5 ${W + 10} ${H + 10}" preserveAspectRatio="none">${S.profile.target ? `<line x1="0" x2="${W}" y1="${y(S.profile.target)}" y2="${y(S.profile.target)}" stroke="var(--ok)" stroke-dasharray="4 4"/>` : ''}<polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.kg)}" r="3" fill="var(--accent)"/>`).join('')}</svg>`;
}

/* ---------- Moi ---------- */
function vMe() {
  const p = S.profile, t = S.plan.targets;
  return header('Moi') + `
    <div class="card"><label class="field">Prénom<input data-in="pname" value="${esc(p.name || '')}" placeholder="Ton prénom"></label>
      <div class="kv"><span>Objectif</span><b>${GOALS[p.goal].label}</b></div><div class="kv"><span>Séances / semaine</span><b>${p.days}</b></div><div class="kv"><span>Durée</span><b>${p.duration} min</b></div><div class="kv"><span>Matériel</span><b>${EQUIP_PROFILES[p.equipment].label}</b></div><div class="kv"><span>Calories</span><b>${t.kcal} kcal · P${t.p} G${t.c} L${t.f}</b></div>
      <button class="btn ghost" data-a="editProfile">Modifier mes réponses</button></div>
    <div class="card"><h3>Objectifs nutrition</h3><div class="grid2">${[['kcal', 'kcal'], ['p', 'Protéines (g)'], ['c', 'Glucides (g)'], ['f', 'Lipides (g)']].map(([k, l]) => `<label class="field">${l}<input type="number" data-in="target" data-f="${k}" value="${t[k]}"></label>`).join('')}</div></div>
    <div class="card"><h3>Unités</h3><div class="seg">${['kg', 'lb'].map(u => `<button class="${unit() === u ? 'on' : ''}" data-a="unit" data-v="${u}">${u}</button>`).join('')}</div></div>
    <button class="card linkcard" data-a="go" data-v="tools">🧮 Calculateurs (1RM, TDEE, IMC, macros) <span>›</span></button>
    <div class="card"><h3>Données</h3><p class="muted tiny">Tout est enregistré sur cet appareil. Exporte régulièrement pour faire une sauvegarde.</p><div class="row gap"><button class="btn ghost" data-a="exportData">Exporter</button><button class="btn ghost" data-a="importData">Importer</button></div><button class="btn danger-ghost" data-a="reset">Tout effacer</button></div>
    <p class="muted tiny center">Illustrations : <a href="https://repdb.co" target="_blank" rel="noopener nofollow">Exercise data by RepDB (repdb.co)</a></p>
    <p class="muted tiny center">Ironweek · fonctionne hors-ligne · installe-la depuis le menu de ton navigateur (« Ajouter à l'écran d'accueil »).</p>`;
}
function vTools() {
  const p = S.profile;
  return backHeader('Calculateurs') + `<div class="pad">
    <div class="card"><h3>1RM (charge max)</h3><div class="grid2"><label class="field">Charge (${unit()})<input type="number" id="t1w" data-in="tool"></label><label class="field">Reps<input type="number" id="t1r" data-in="tool"></label></div><div id="t1o" class="out"></div></div>
    <div class="card"><h3>TDEE (dépense quotidienne)</h3><div class="grid2"><label class="field">Poids (kg)<input type="number" id="tdw" value="${p.weight}" data-in="tool"></label><label class="field">Taille (cm)<input type="number" id="tdh" value="${p.height}" data-in="tool"></label><label class="field">Âge<input type="number" id="tda" value="${p.age}" data-in="tool"></label><label class="field">Sexe<select id="tds" data-in="tool"><option value="h" ${p.sex === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Femme</option></select></label></div><label class="field">Activité<select id="tdx" data-in="tool"><option value="1.2">Sédentaire</option><option value="1.375" selected>Légère (1-3 séances)</option><option value="1.55">Modérée (3-5)</option><option value="1.725">Élevée (6-7)</option><option value="1.9">Très élevée</option></select></label><div id="tdo" class="out"></div></div>
    <div class="card"><h3>IMC</h3><div class="grid2"><label class="field">Poids (kg)<input type="number" id="bw" value="${p.weight}" data-in="tool"></label><label class="field">Taille (cm)<input type="number" id="bh" value="${p.height}" data-in="tool"></label></div><div id="bo" class="out"></div></div>
    <p class="muted tiny">Résultats indicatifs, pas un avis médical.</p></div>`;
}
function runTools() {
  const v = id => parseFloat(document.getElementById(id)?.value);
  const w = v('t1w'), r = v('t1r'), o1 = $('#t1o');
  if (o1) o1.innerHTML = w > 0 && r > 0 ? (() => { const m = w * (1 + Math.min(r, 15) / 30); return `<b>${Math.round(m * 10) / 10} ${unit()}</b><div class="pcts">${[95, 90, 85, 80, 75, 70].map(p => `<span>${p}% · ${Math.round(m * p / 10) / 10}</span>`).join('')}</div>`; })() : '';
  const tw = v('tdw'), th = v('tdh'), ta = v('tda'), ts = $('#tds')?.value, tx = v('tdx'), o2 = $('#tdo');
  if (o2 && tw && th && ta) { const bmr = 10 * tw + 6.25 * th - 5 * ta + (ts === 'f' ? -161 : 5), td = Math.round(bmr * tx); o2.innerHTML = `Métabolisme de base <b>${Math.round(bmr)}</b> kcal · Dépense <b>${td}</b> kcal<br><small>Sèche ≈ ${Math.round(td * 0.8)} · Maintien ${td} · Prise de masse ≈ ${Math.round(td * 1.1)}</small>`; }
  const bw = v('bw'), bh = v('bh') / 100, o3 = $('#bo');
  if (o3 && bw && bh) { const bmi = bw / (bh * bh); o3.innerHTML = `<b>${bmi.toFixed(1)}</b> — ${bmi < 18.5 ? 'insuffisance pondérale' : bmi < 25 ? 'corpulence normale' : bmi < 30 ? 'surpoids' : 'obésité'} <small>(l'IMC ne distingue pas muscle et graisse)</small>`; }
}

/* ---------- feuille modale ---------- */
function sheet(html) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'sheet-wrap'; s.id = 'sheet';
  s.innerHTML = `<div class="sheet-bg" data-a="closeSheet"></div><div class="sheet"><div class="grab"></div>${html}</div>`;
  document.body.appendChild(s); requestAnimationFrame(() => s.classList.add('open'));
}
function closeSheet() { const s = $('#sheet'); if (s) s.remove(); }

/* ---------- carte de partage ---------- */
async function shareWorkout(id) {
  const h = S.history.find(x => x.id === id); if (!h) return;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  g.fillStyle = '#0B0B0B'; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#B98A5E'; g.fillRect(0, 0, 1080, 16);
  g.fillStyle = '#F5F5F5'; g.font = '800 72px system-ui, sans-serif'; g.fillText(h.name, 80, 170);
  g.font = '400 40px system-ui, sans-serif'; g.fillStyle = '#9A9A9F'; g.fillText(fmtDate(h.date, { weekday: 'long', day: 'numeric', month: 'long' }), 80, 235);
  const stats = [[fmtDur(h.duration), 'Durée'], [`${showW(h.volume)} ${unit()}`, 'Volume'], [h.sets, 'Séries']];
  stats.forEach(([v, l], i) => { const x = 80 + i * 320; g.fillStyle = '#1A1A1A'; roundRect(g, x, 300, 290, 170, 28); g.fill(); g.fillStyle = '#F5F5F5'; g.font = '800 54px system-ui'; g.fillText(v, x + 30, 385); g.fillStyle = '#9A9A9F'; g.font = '400 34px system-ui'; g.fillText(l, x + 30, 440); });
  let y = 560; g.font = '600 40px system-ui';
  h.exercises.slice(0, 8).forEach(e => { g.fillStyle = '#F5F5F5'; g.font = '600 40px system-ui'; g.fillText(EX[e.id].n + (h.prs.some(p => p.id === e.id) ? '  🏆' : ''), 80, y); g.fillStyle = '#9A9A9F'; g.font = '400 32px system-ui'; g.fillText(e.sets.map(s => `${showW(s.w)}×${s.r}`).join('  ·  ').slice(0, 60), 80, y + 46); y += 100; });
  const st = streakInfo(); g.fillStyle = '#B98A5E'; g.font = '800 48px system-ui'; g.fillText(`🔥 ${st.cur} semaine${st.cur > 1 ? 's' : ''} de streak`, 80, 1260);
  g.fillStyle = '#9A9A9F'; g.font = '600 34px system-ui'; g.textAlign = 'right'; g.fillText('Ironweek', 1000, 1260);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'seance-ironweek.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: h.name }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- photo (redimensionnée pour tenir dans le stockage local) ---------- */
function addPhoto(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const s = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    S.photos.push({ id: uid(), date: todayKey(), src: c.toDataURL('image/jpeg', 0.7) }); URL.revokeObjectURL(url); save(); render();
  };
  img.src = url;
}

/* ---------- actions ---------- */
const A = {
  go: el => go(el.dataset.v, el.dataset.p || null),
  tab: el => { back = null; go(el.dataset.v); },
  back: () => goBack(),
  obNext: () => { ob.step++; render(); },
  obBack: () => { if (ob.step <= (ob.edit ? 1 : 0)) { if (ob.edit) { ob = null; go('me'); } return; } ob.step--; render(); },
  obSet: el => { const f = el.dataset.f, v = el.dataset.v; ob.d[f] = isNaN(v) ? v : Number(v); if (!el.dataset.stay) ob.step++; render(); },
  obFinish: () => {
    const d = ob.d;
    if (!(d.age > 10 && d.height > 100 && d.weight > 30)) return toast('Vérifie âge, taille et poids');
    S.profile = { ...(S.profile || {}), ...d, target: d.target ? Number(d.target) : null };
    S.plan = generatePlan(S.profile);
    if (!S.weights.length || S.weights[S.weights.length - 1].kg !== d.weight) S.weights.push({ date: todayKey(), kg: d.weight });
    save(); ob = null; go('planreveal');
  },
  editProfile: () => { startOnboarding(true); view = 'onboarding'; render(); },
  regen: () => { if (confirm('Régénérer le plan ? Tes modifications seront perdues.')) { S.plan = generatePlan(S.profile); save(); render(); toast('Nouveau plan généré'); } },
  startPlan: el => { closeSheet(); startPlanDay(el.dataset.v); },
  startCustom: el => { const c = S.custom.find(x => x.id === el.dataset.v); if (c) startWorkout(c.name, c.exercises.map(id => makeExercise(id))); },
  delCustom: el => { if (confirm('Supprimer ce modèle ?')) { S.custom = S.custom.filter(x => x.id !== el.dataset.v); save(); render(); } },
  emptyWorkout: () => startWorkout('Séance libre', []),
  pastWorkout: () => { startWorkout('Séance passée', []); if (S.active) { S.active.date = addDays(todayKey(), -1); S.active.start = Date.now() - 3600e3; save(); render(); toast('Choisis la date puis ajoute tes exercices'); } },
  repeatWorkout: el => { const h = S.history.find(x => x.id === el.dataset.v); if (h) startWorkout(h.name, h.exercises.map(e => makeExercise(e.id, e.sets.length, '', e.rest || 90))); },
  histItem: el => go('history-item', el.dataset.v),
  delHist: el => { if (confirm('Supprimer cette séance de l\'historique ?')) { S.history = S.history.filter(x => x.id !== el.dataset.v); save(); goBack(); } },
  exercise: el => { closeSheet(); go('exercise', el.dataset.v); },
  libM: el => { lib.m = el.dataset.v; render(); },
  libE: el => { lib.e = el.dataset.v; render(); },
  minimize: () => go('home'),
  finish: () => finishWorkout(),
  cancelWorkout: () => { if (confirm('Abandonner la séance ? Rien ne sera enregistré.')) { S.active = null; stopRest(); save(); go('home'); } },
  setDone: el => {
    const ex = S.active.exercises[+el.dataset.ei], s = ex.sets[+el.dataset.si];
    if (!s.done && (s.r === '' || s.r <= 0)) return toast('Indique le nombre de reps');
    s.done = !s.done; save(); render();
    if (s.done) { vibrate([8, 40, 20]); if (!ex.ss) startRest(s.t === 'W' ? Math.min(60, ex.rest) : ex.rest); }
  },
  setType: el => { const s = S.active.exercises[+el.dataset.ei].sets[+el.dataset.si]; s.t = { N: 'W', W: 'D', D: 'N' }[s.t]; save(); render(); },
  addSet: el => { const ex = S.active.exercises[+el.dataset.ei], l = ex.sets[ex.sets.length - 1]; ex.sets.push({ t: 'N', w: l?.w ?? '', r: l?.r ?? '', done: false }); save(); render(); },
  delSet: el => { const ex = S.active.exercises[+el.dataset.ei]; if (ex.sets.length > 1) { ex.sets.pop(); save(); render(); } },
  delEx: el => { S.active.exercises.splice(+el.dataset.ei, 1); save(); render(); },
  moveEx: el => { const a = S.active.exercises, i = +el.dataset.ei, j = i + +el.dataset.v; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); render(); },
  ssToggle: el => { const ex = S.active.exercises[+el.dataset.ei]; if (+el.dataset.ei >= S.active.exercises.length - 1 && !ex.ss) return toast('Ajoute un exercice après pour faire un superset'); ex.ss = !ex.ss; save(); render(); },
  addExercise: () => { lib.pick = { mode: 'active' }; go('library-pick', null, true); back = { v: 'workout' }; },
  swapActive: el => { lib.pick = { mode: 'swapActive', ei: +el.dataset.ei }; lib.m = EX[S.active.exercises[+el.dataset.ei].id].p[0]; go('library-pick', null, true); back = { v: 'workout' }; },
  swapPlan: el => { const d = S.plan.days.find(x => x.id === el.dataset.d), i = +el.dataset.i; lib.pick = { mode: 'swap', d: d.id, i }; lib.m = EX[d.exercises[i].id].p[0]; lib.e = 'all'; go('library-pick', null, true); back = { v: 'train', p: 'plan' }; },
  addToActive: el => { S.active.exercises.push(makeExercise(el.dataset.v)); save(); toast('Ajouté à la séance'); go('workout'); },
  pickEx: el => {
    const id = el.dataset.v, p = lib.pick; lib.pick = null; lib.m = 'all'; lib.q = '';
    if (p.mode === 'active') { S.active.exercises.push(makeExercise(id)); save(); go('workout'); }
    else if (p.mode === 'swapActive') { const old = S.active.exercises[p.ei]; S.active.exercises[p.ei] = makeExercise(id, old.sets.length, old.reps, old.rest); save(); go('workout'); }
    else if (p.mode === 'swap') { const d = S.plan.days.find(x => x.id === p.d); d.exercises[p.i].id = id; save(); go('train', 'plan'); toast('Exercice remplacé'); }
    else if (p.mode === 'swapCustom') { pick.list[p.i].id = id; go('train', 'custom'); }
    else if (p.mode === 'builder') { builder.exercises.push(id); view = 'builder'; back = { v: 'train', p: 'mine' }; render(); }
  },
  newBuilder: () => { builder = { name: '', exercises: [] }; go('builder'); },
  bAdd: () => { lib.pick = { mode: 'builder' }; view = 'library-pick'; back = { v: 'builder' }; render(); },
  bDel: el => { builder.exercises.splice(+el.dataset.v, 1); render(); },
  saveBuilder: () => { if (!builder.exercises.length) return toast('Ajoute au moins un exercice'); S.custom.push({ id: uid(), name: builder.name || 'Ma séance', exercises: builder.exercises }); save(); builder = null; back = null; go('train', 'mine'); toast('Modèle enregistré'); },
  restAdj: el => { if (rest) { rest.end += +el.dataset.v * 1000; rest.total = Math.max(rest.total, (rest.end - Date.now()) / 1000); updateRest(); } },
  restSkip: () => stopRest(),
  claim: el => { if (S.claimed[el.dataset.v]) return; S.claimed[el.dataset.v] = 1; addXP(+el.dataset.xp, 'Quête'); render(); },
  nutDay: el => { const n = addDays(nutDate, +el.dataset.v); if (n <= todayKey()) { nutDate = n; render(); } },
  addFood: el => foodSheet(el.dataset.v),
  pickFood: el => {
    const f = FOODS.find(x => x.n === el.dataset.v), g = parseFloat(el.parentElement.querySelector('.grams').value) || 100, k = g / 100;
    addMealItem(el.dataset.m, { n: f.n, g, kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k }); closeSheet(); render(); toast(`${f.n} ajouté`);
  },
  addCustomFood: el => {
    const v = id => parseFloat(document.getElementById(id).value) || 0, n = document.getElementById('cf-n').value.trim() || 'Aliment';
    if (!v('cf-k')) return toast('Indique les calories');
    addMealItem(el.dataset.v, { n, kcal: v('cf-k'), p: v('cf-p'), c: v('cf-c'), f: v('cf-f') }); closeSheet(); render();
  },
  delFood: el => { S.meals[nutDate][el.dataset.m].splice(+el.dataset.v, 1); save(); render(); },
  quickAdd: () => sheet(`<h2>Ajout rapide</h2><label class="field">Calories<input id="qa-k" type="number" inputmode="numeric" autofocus></label><label class="field">Repas<select id="qa-m">${Object.entries(MEALS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><button class="btn big" data-a="quickAddGo">Ajouter</button>`),
  quickAddGo: () => { const k = parseFloat($('#qa-k').value); if (!k) return toast('Indique les calories'); addMealItem($('#qa-m').value, { n: 'Ajout rapide', kcal: k, p: 0, c: 0, f: 0 }); closeSheet(); render(); },
  logWeight: () => { const kg = parseFloat(String($('#wIn').value).replace(',', '.')); if (!(kg > 20 && kg < 400)) return toast('Poids invalide'); S.weights = S.weights.filter(w => w.date !== todayKey()); S.weights.push({ date: todayKey(), kg }); S.profile.weight = kg; save(); render(); toast('Poids noté'); },
  logMeasure: () => { const m = { date: todayKey() }; let any = false; ['waist', 'chest', 'arm', 'thigh', 'hips', 'neck'].forEach(k => { const v = parseFloat(document.getElementById('m-' + k).value); if (v > 0) { m[k] = v; any = true; } }); if (!any) return toast('Remplis au moins une mesure'); S.measures.push({ ...(S.measures[S.measures.length - 1] || {}), ...m }); save(); render(); toast('Mensurations enregistrées'); },
  delPhoto: el => { if (confirm('Supprimer cette photo ?')) { S.photos = S.photos.filter(p => p.id !== el.dataset.v); save(); render(); } },
  unit: el => { S.settings.unit = el.dataset.v; save(); render(); },
  exportData: () => { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `ironweek-${todayKey()}.json`; a.click(); },
  importData: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json'; i.onchange = () => { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d || typeof d !== 'object' || !('history' in d)) throw 0; S = Object.assign(structuredClone(DEF), d); save(); view = S.profile ? 'home' : 'onboarding'; render(); toast('Données importées'); } catch (e) { toast('Fichier invalide'); } }; r.readAsText(i.files[0]); }; i.click(); },
  reset: () => { if (confirm('Effacer toutes les données de cet appareil ? Action définitive.')) { localStorage.removeItem(KEY); S = structuredClone(DEF); ob = null; view = 'onboarding'; render(); } },
  closeSheet: () => closeSheet(),
  toggleMuscle: el => { const m = el.dataset.m, a = pick.muscles; pick.muscles = a.includes(m) ? a.filter(x => x !== m) : [...a, m]; pick.list = null; render(); },
  clearMuscles: () => { pick.muscles = []; pick.list = null; render(); },
  pickDur: el => { pick.duration = +el.dataset.v; if (pick.list) pick.list = generateCustom(pick.muscles, pick.duration); render(); },
  genCustom: () => { if (!pick.muscles.length) return; pick.list = generateCustom(pick.muscles, pick.duration || S.profile.duration); render(); },
  delCustomEx: el => { pick.list.splice(+el.dataset.i, 1); render(); },
  swapCustom: el => { const i = +el.dataset.i; lib.pick = { mode: 'swapCustom', i }; lib.m = EX[pick.list[i].id].p[0]; lib.e = 'all'; go('library-pick', null, true); back = { v: 'train', p: 'custom' }; },
  startPick: () => startWorkout(customName(pick.muscles), pick.list.map(e => makeExercise(e.id, e.sets, e.reps, e.rest))),
  savePick: () => { S.custom.push({ id: uid(), name: customName(pick.muscles), exercises: pick.list.map(e => e.id) }); save(); toast('Séance enregistrée dans « Séances »'); },
  share: el => shareWorkout(el.dataset.v)
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (!fn) return;
  vibrate(8); // petite vibration à chaque toucher sur Android (l'iPhone vibre via l'interrupteur caché)
  // ferme les menus ⋯ ouverts
  document.querySelectorAll('details.menu[open]').forEach(d => d.removeAttribute('open'));
  if (e.target.closest('.haptic')) {
    // iPhone : on laisse d'abord l'étiquette basculer l'interrupteur (qui vibre),
    // puis on lance l'action, qui redessine l'écran
    setTimeout(() => fn(el), 0);
  } else {
    e.preventDefault();
    fn(el);
  }
});
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset.in; if (!k) return;
  const a = S.active;
  switch (k) {
    case 'ob': ob.d[el.dataset.f] = el.value === '' ? '' : Number(el.value); break;
    case 'libq': lib.q = el.value; { const q = lib.q.toLowerCase(); const list = EXERCISES.filter(x => (lib.m === 'all' || x.p.includes(lib.m)) && (lib.e === 'all' || x.eq === lib.e) && (!q || x.n.toLowerCase().includes(q))); $('#liblist').innerHTML = libItems(list); } break;
    case 'setw': a.exercises[+el.dataset.ei].sets[+el.dataset.si].w = toKg(el.value); save(); break;
    case 'setr': { const v = parseInt(el.value); a.exercises[+el.dataset.ei].sets[+el.dataset.si].r = isNaN(v) ? '' : v; save(); } break;
    case 'wname': a.name = el.value; save(); break;
    case 'wdate': if (el.value) { a.date = el.value > todayKey() ? todayKey() : el.value; save(); } break;
    case 'exrest': a.exercises[+el.dataset.ei].rest = Math.max(0, parseInt(el.value) || 0); save(); break;
    case 'bname': builder.name = el.value; break;
    case 'foodq': $('#foodlist').innerHTML = foodItems(el.value, $('[data-a="addCustomFood"]').dataset.v); break;
    case 'pname': S.profile.name = el.value.trim(); save(); break;
    case 'target': { const v = parseFloat(el.value); if (v >= 0) { S.plan.targets[el.dataset.f] = v; save(); } } break;
    case 'tool': runTools(); break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.in === 'photo' && el.files[0]) addPhoto(el.files[0]);
  if (el.dataset.in === 'tool') runTools();
});

if (vibrationIPhone) document.body.insertAdjacentHTML('beforeend', '<input type="checkbox" switch id="hapticSwitch" class="haptic-switch" tabindex="-1" aria-hidden="true">');

// Rendu initial + service worker
if (view === 'workout' && !S.active) view = 'home';
render();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
