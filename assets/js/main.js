/* LoL Kakukktojás — alkalmazáslogika (képernyők, napi kihívás, gyakorlás). */

import { loadChampionData, loadingArtUrl } from './data.js';
import {
  buildCtx, dailyPuzzles, generatePuzzle, rngFromSeed, DAILY_PLAN,
} from './puzzle.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const store = {
  get(k, d = null) {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }
    catch { return d; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* no-op */ } },
};

const KEYS = {
  daily: 'lolkakuk.daily.v1',
  streak: 'lolkakuk.streak.v1',
  best: 'lolkakuk.best.v1',
  stats: 'lolkakuk.stats.v1',
};

function bumpStats(patch) {
  const s = store.get(KEYS.stats, { roundsTotal: 0, roundsCorrect: 0, bestFreeStreak: 0, dailiesDone: 0, perfectDailies: 0 });
  patch(s);
  store.set(KEYS.stats, s);
  return s;
}
const EPOCH = '2026-07-11'; // 1. napi kihívás dátuma

const DIFF_HU = { easy: 'Könnyű', medium: 'Közepes', hard: 'Nehéz' };

// ---------- Dátum-segédek (helyi idő szerint) ----------

const pad = n => String(n).padStart(2, '0');
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const dateAtMidnight = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dailyNumber = s => Math.round((dateAtMidnight(s) - dateAtMidnight(EPOCH)) / 864e5) + 1;
function yesterdayStr(s) {
  const d = dateAtMidnight(s); d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ---------- Alkalmazás-állapot ----------

const S = {
  data: null,
  ctx: null,
  mode: null,          // 'daily' | 'free'
  puzzle: null,
  locked: false,
  hintShownThisRound: false,
  daily: { puzzles: [], st: null },
  free: { difficulty: 'easy', lives: 3, score: 0, streak: 0, rounds: 0, recent: [] },
  countdownTimer: null,
};

function showScreen(id) {
  $$('.screen').forEach(sec => sec.classList.toggle('active', sec.id === id));
  if (S.countdownTimer && id !== 'screen-summary') {
    clearInterval(S.countdownTimer); S.countdownTimer = null;
  }
  window.scrollTo({ top: 0 });
}

// ---------- Indulás ----------

async function init() {
  showScreen('screen-loading');
  try {
    S.data = await loadChampionData();
    S.ctx = buildCtx(S.data.champions, S.data.approximate);
  } catch (err) {
    $('#error-msg').textContent = 'Nem sikerült betölteni a bajnokadatokat. Ellenőrizd az internetkapcsolatot!';
    showScreen('screen-error');
    return;
  }
  renderPatchBadge();
  renderHome();
  showScreen('screen-home');
}

function renderPatchBadge() {
  const b = $('#badge-patch');
  const note = $('#data-note');
  if (S.data.source === 'fallback') {
    b.textContent = '⚠ offline adatok';
    b.classList.add('warn');
    note.hidden = false;
    note.textContent = 'A Riot szervere most nem érhető el, ezért egy beépített adatcsomagból játszol. A játék így is működik — friss patch-adatokhoz tölts újra később!';
  } else {
    b.textContent = `Patch ${S.data.version}`;
    b.classList.remove('warn');
    note.hidden = true;
    if (S.data.source === 'cache-stale') {
      note.hidden = false;
      note.textContent = `Most nem sikerült frissíteni — a legutóbb letöltött ${S.data.version} patch adataival játszol.`;
    }
  }
}

// ---------- Főoldal ----------

function renderHome() {
  const today = todayStr();
  $('#daily-no').textContent = `#${dailyNumber(today)}`;

  const st = getDailyState();
  const statusEl = $('#daily-status');
  const btn = $('#btn-daily');
  const dots = DAILY_PLAN.map((_, i) => {
    if (i < st.results.length) return st.results[i] ? '<span class="dot ok"></span>' : '<span class="dot bad"></span>';
    return '<span class="dot"></span>';
  }).join('');

  if (st.done) {
    const good = st.results.filter(Boolean).length;
    statusEl.innerHTML = `<div class="dots">${dots}</div><p class="muted">Mai eredményed: <b>${good}/${st.results.length}</b> — holnap új kihívás vár!</p>`;
    btn.textContent = 'Eredményem megnézése';
  } else if (st.results.length > 0) {
    statusEl.innerHTML = `<div class="dots">${dots}</div><p class="muted">Folytatás: ${st.results.length + 1}. kör következik</p>`;
    btn.textContent = 'Folytatom a mai kihívást';
  } else {
    statusEl.innerHTML = `<div class="dots">${dots}</div>`;
    btn.textContent = 'Mai kihívás indítása';
  }

  const streak = store.get(KEYS.streak, { count: 0, last: null });
  const active = streak.last === today || streak.last === yesterdayStr(today);
  $('#badge-streak').hidden = !(active && streak.count > 0);
  $('#streak-count').textContent = streak.count;

  const best = store.get(KEYS.best, {});
  $$('.best').forEach(el => {
    const d = el.dataset.best;
    el.textContent = best[d] ? `Rekord: ${best[d]} pont` : '';
  });

  const stats = store.get(KEYS.stats, null);
  const wrap = $('#home-stats');
  if (stats && stats.roundsTotal > 0) {
    const pct = Math.round((stats.roundsCorrect / stats.roundsTotal) * 100);
    wrap.hidden = false;
    wrap.innerHTML = `
      <div class="stat glass-inner"><b>${pct}%</b><small>találati arány</small></div>
      <div class="stat glass-inner"><b>${stats.roundsCorrect}</b><small>megoldott kör</small></div>
      <div class="stat glass-inner"><b>🔥 ${streak.max || streak.count || 0}</b><small>leghosszabb napi sorozat</small></div>
      ${stats.perfectDailies ? `<div class="stat glass-inner"><b>🏆 ${stats.perfectDailies}</b><small>hibátlan napi</small></div>` : ''}`;
  } else {
    wrap.hidden = true;
  }
}

// ---------- Napi kihívás ----------

function getDailyState() {
  const today = todayStr();
  let st = store.get(KEYS.daily);
  if (!st || st.date !== today) {
    st = { date: today, results: [], cats: [], hintUsed: false, done: false, streakApplied: false };
  }
  if (!Array.isArray(st.cats)) st.cats = [];
  return st;
}

function startDaily() {
  const st = getDailyState();
  store.set(KEYS.daily, st);
  S.daily.st = st;
  S.daily.puzzles = dailyPuzzles(st.date, S.data.champions, S.ctx);
  if (st.done || st.results.length >= S.daily.puzzles.length) {
    st.done = true;
    store.set(KEYS.daily, st);
    showDailySummary();
    return;
  }
  S.mode = 'daily';
  playRound(S.daily.puzzles[st.results.length]);
}

function dailyRoundFinished(correct) {
  const st = S.daily.st;
  st.results.push(correct);
  st.cats.push({ c: S.puzzle.category, ok: correct });
  if (st.results.length >= S.daily.puzzles.length) {
    st.done = true;
    applyStreak(st);
    bumpStats(s => {
      s.dailiesDone++;
      if (st.results.every(Boolean)) s.perfectDailies++;
    });
  }
  store.set(KEYS.daily, st);
  $('#btn-next').textContent = st.done ? 'Eredmény megtekintése' : 'Következő kör →';
}

function applyStreak(st) {
  if (st.streakApplied) return;
  st.streakApplied = true;
  const streak = store.get(KEYS.streak, { count: 0, last: null, max: 0 });
  streak.count = streak.last === yesterdayStr(st.date) ? streak.count + 1 : 1;
  streak.last = st.date;
  streak.max = Math.max(streak.max || 0, streak.count);
  store.set(KEYS.streak, streak);
}

function showDailySummary() {
  const st = S.daily.st || getDailyState();
  const good = st.results.filter(Boolean).length;
  const total = st.results.length || DAILY_PLAN.length;
  const no = dailyNumber(st.date);
  const streak = store.get(KEYS.streak, { count: 0, last: null });
  const grid = st.results.map(r => (r ? '🟩' : '🟥')).join('');
  const titles = ['Ma nem ment… 🫠', 'Holnap jobb lesz! 💪', 'Nem rossz! 🙂', 'Szép munka! 👏', 'Majdnem hibátlan! 🌟', 'Tökéletes! 🏆'];

  const recap = (st.cats || []).map((r, i) =>
    `<li><span class="recap-no">${i + 1}. kör</span><span class="recap-cat">${r.c}</span><span class="recap-ok">${r.ok ? '✅' : '❌'}</span></li>`).join('');

  $('#summary-box').innerHTML = `
    <p class="sum-kicker">Napi kihívás #${no}</p>
    <h2>${titles[Math.min(good, titles.length - 1)]}</h2>
    <div class="sum-grid" aria-label="Eredmény">${grid}</div>
    <p class="sum-score"><b>${good}/${total}</b> találat${st.hintUsed ? ' · 💡 tippel' : ''}</p>
    ${recap ? `<ul class="recap glass-inner">${recap}</ul>` : ''}
    <div class="sum-stats">
      <div class="stat glass-inner"><b>🔥 ${streak.count}</b><small>napos sorozat</small></div>
      <div class="stat glass-inner"><b id="countdown">--:--:--</b><small>a következő kihívásig</small></div>
    </div>
    <div class="sum-actions">
      <button class="btn btn-gold btn-big" id="btn-share">📋 Eredmény másolása</button>
      <button class="btn btn-ghost" id="btn-practice-more">🎯 Gyakorolok tovább</button>
      <button class="btn btn-ghost" id="btn-home2">← Főoldal</button>
    </div>`;

  $('#btn-share').addEventListener('click', () => shareDaily(no, good, total, grid, streak.count));
  $('#btn-practice-more').addEventListener('click', () => { renderHome(); showScreen('screen-home'); });
  $('#btn-home2').addEventListener('click', () => { renderHome(); showScreen('screen-home'); });

  startCountdown();
  showScreen('screen-summary');
  if (good === total && total > 0) fireConfetti();
}

function startCountdown() {
  const el = () => $('#countdown');
  const tick = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const ms = next - now;
    const h = Math.floor(ms / 36e5), m = Math.floor((ms % 36e5) / 6e4), s = Math.floor((ms % 6e4) / 1000);
    const node = el();
    if (node) node.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
  };
  tick();
  S.countdownTimer = setInterval(tick, 1000);
}

async function shareDaily(no, good, total, grid, streakCount) {
  const text = `LoL Kakukktojás #${no} — ${good}/${total}\n${grid}${streakCount > 1 ? `\n🔥 ${streakCount} napos sorozat` : ''}`;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  const btn = $('#btn-share');
  if (btn) { btn.textContent = ok ? 'Vágólapra másolva ✓' : 'Nem sikerült másolni 😕'; setTimeout(() => { if ($('#btn-share')) $('#btn-share').textContent = '📋 Eredmény másolása'; }, 2500); }
}

// ---------- Gyakorló mód ----------

function startFree(difficulty) {
  S.mode = 'free';
  S.free = { difficulty, lives: 3, score: 0, streak: 0, rounds: 0, recent: [] };
  nextFreeRound();
}

function nextFreeRound() {
  const seed = `free:${Date.now()}:${Math.floor(Math.random() * 1e9)}`;
  const exclude = new Set(S.free.recent);
  let p = generatePuzzle(rngFromSeed(seed), S.data.champions, S.free.difficulty, S.ctx, exclude)
       || generatePuzzle(rngFromSeed(seed + '/b'), S.data.champions, S.free.difficulty, S.ctx, new Set());
  if (!p) { renderHome(); showScreen('screen-home'); return; }
  S.free.recent.push(...p.champions.map(c => c.id));
  S.free.recent = S.free.recent.slice(-15);
  playRound(p);
}

function freeRoundFinished(correct) {
  const f = S.free;
  f.rounds++;
  if (correct) {
    f.streak++;
    f.score += 100 + (f.streak - 1) * 25;
    bumpStats(s => { s.bestFreeStreak = Math.max(s.bestFreeStreak, f.streak); });
  } else {
    f.streak = 0;
    f.lives--;
  }
  renderGameInfo();
  $('#btn-next').textContent = f.lives <= 0 ? 'Összegzés' : 'Következő kör →';
}

function showFreeSummary() {
  const f = S.free;
  const best = store.get(KEYS.best, {});
  const isRecord = f.score > (best[f.difficulty] || 0);
  if (isRecord) { best[f.difficulty] = f.score; store.set(KEYS.best, best); }

  $('#summary-box').innerHTML = `
    <p class="sum-kicker">Gyakorlás · ${DIFF_HU[f.difficulty]}</p>
    <h2>${isRecord ? 'Új rekord! 🏆' : 'Vége a menetnek!'}</h2>
    <p class="sum-score big">${f.score} <small>pont</small></p>
    <div class="sum-stats">
      <div class="stat glass-inner"><b>${f.rounds}</b><small>kör</small></div>
      <div class="stat glass-inner"><b>${best[f.difficulty] || 0}</b><small>rekord (${DIFF_HU[f.difficulty]})</small></div>
    </div>
    <div class="sum-actions">
      <button class="btn btn-gold btn-big" id="btn-again">↻ Újra (${DIFF_HU[f.difficulty]})</button>
      <button class="btn btn-ghost" id="btn-home3">← Főoldal</button>
    </div>`;
  $('#btn-again').addEventListener('click', () => startFree(f.difficulty));
  $('#btn-home3').addEventListener('click', () => { renderHome(); showScreen('screen-home'); });
  showScreen('screen-summary');
  if (isRecord && f.score > 0) fireConfetti();
}

// ---------- Játékkör (közös) ----------

function playRound(puzzle) {
  S.puzzle = puzzle;
  S.locked = false;
  S.hintShownThisRound = false;

  $('#prompt-title').textContent = 'Melyik a kakukktojás?';
  const base = puzzle.n === 4
    ? 'Hárman osztoznak valamiben — egy nem illik közéjük.'
    : 'Négyen osztoznak valamiben — egy nem illik közéjük.';
  const roundInfo = S.mode === 'daily'
    ? ` (${S.daily.st.results.length + 1}/${S.daily.puzzles.length}. kör)`
    : '';
  $('#prompt-sub').textContent = base + roundInfo;

  $('#hint-banner').hidden = true;
  $('#reveal').hidden = true;
  renderGameInfo();
  renderHintButton();
  renderCards(puzzle);
  showScreen('screen-game');
}

function renderGameInfo() {
  const el = $('#game-info');
  if (S.mode === 'daily') {
    const st = S.daily.st;
    const total = S.daily.puzzles.length;
    const dots = Array.from({ length: total }, (_, i) => {
      if (i < st.results.length) return `<span class="dot ${st.results[i] ? 'ok' : 'bad'}"></span>`;
      if (i === st.results.length) return '<span class="dot now"></span>';
      return '<span class="dot"></span>';
    }).join('');
    el.innerHTML = `<span class="game-mode">📅 Napi #${dailyNumber(st.date)}</span><span class="dots">${dots}</span>`;
  } else {
    const f = S.free;
    const hearts = '❤️'.repeat(Math.max(0, f.lives)) + '🖤'.repeat(Math.max(0, 3 - f.lives));
    el.innerHTML = `
      <span class="game-mode diff-${f.difficulty}">🎯 ${DIFF_HU[f.difficulty]}</span>
      <span class="hud"><span class="hearts">${hearts}</span><span class="score">${f.score} pont</span>${f.streak > 1 ? `<span class="mini-streak">🔥×${f.streak}</span>` : ''}</span>`;
  }
}

function renderHintButton() {
  const btn = $('#btn-hint');
  if (S.mode === 'daily') {
    const used = S.daily.st.hintUsed;
    btn.disabled = used;
    btn.textContent = used ? '💡 Tipp elhasználva' : '💡 Tipp (napi 1×)';
  } else {
    btn.disabled = false;
    btn.textContent = '💡 Tipp (−50 pont)';
  }
}

function showHint() {
  if (S.locked || S.hintShownThisRound) return;
  if (S.mode === 'daily') {
    if (S.daily.st.hintUsed) return;
    S.daily.st.hintUsed = true;
    store.set(KEYS.daily, S.daily.st);
  } else {
    S.free.score = Math.max(0, S.free.score - 50);
    renderGameInfo();
  }
  S.hintShownThisRound = true;
  const b = $('#hint-banner');
  b.hidden = false;
  b.innerHTML = `💡 <b>${S.puzzle.category}:</b> ${S.puzzle.hint}`;
  renderHintButton();
  $('#btn-hint').disabled = true;
}

function renderCards(puzzle) {
  const grid = $('#card-grid');
  grid.dataset.n = puzzle.n;
  grid.classList.remove('revealed');
  grid.innerHTML = puzzle.champions.map((ch, i) => `
    <button class="champ-card" data-id="${ch.id}" style="--i:${i}" aria-label="${ch.name}">
      <span class="champ-img">
        <img src="${loadingArtUrl(ch.id)}" alt="" loading="lazy" decoding="async">
        <span class="champ-mono" aria-hidden="true">${[...ch.name][0] || '?'}</span>
      </span>
      <span class="champ-label">
        <span class="champ-key" aria-hidden="true">${i + 1}</span>
        <span class="champ-name">${ch.name}</span>
        ${ch.title ? `<span class="champ-title">${ch.title}</span>` : ''}
      </span>
      <span class="champ-chip" hidden></span>
      <span class="champ-flag" hidden>KAKUKKTOJÁS</span>
    </button>`).join('');

  grid.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => img.closest('.champ-card')?.classList.add('noimg'));
    img.addEventListener('load', () => img.classList.add('loaded'));
    if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');
  });
  grid.querySelectorAll('.champ-card').forEach(card => {
    card.addEventListener('click', () => onPick(card.dataset.id));
  });
}

function onPick(id) {
  if (S.locked || !S.puzzle) return;
  S.locked = true;
  const p = S.puzzle;
  const correct = id === p.oddId;

  const grid = $('#card-grid');
  grid.classList.add('revealed');
  grid.querySelectorAll('.champ-card').forEach(card => {
    const cid = card.dataset.id;
    card.disabled = true;
    if (cid === p.oddId) {
      card.classList.add('is-odd');
      card.querySelector('.champ-flag').hidden = false;
    } else if (cid === id) {
      card.classList.add('is-wrong');
    } else {
      card.classList.add('is-dim');
    }
    const chip = card.querySelector('.champ-chip');
    chip.textContent = p.chips[cid] || '';
    chip.hidden = !p.chips[cid];
  });

  $('#reveal-emoji').textContent = correct ? '🎯' : '😅';
  $('#reveal-title').textContent = correct ? 'Talált!' : `Nem talált — ${nameOf(p.oddId)} volt az!`;
  $('#reveal-cat').textContent = p.category;
  $('#reveal-text').textContent = p.explanation;
  const reveal = $('#reveal');
  reveal.hidden = false;
  reveal.classList.toggle('ok', correct);
  reveal.classList.toggle('bad', !correct);
  $('#btn-next').textContent = 'Következő kör →';
  $('#btn-hint').disabled = true;

  bumpStats(s => { s.roundsTotal++; if (correct) s.roundsCorrect++; });
  if (S.mode === 'daily') dailyRoundFinished(correct);
  else freeRoundFinished(correct);

  $('#reveal').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (correct && S.mode === 'free' && S.free.streak > 0 && S.free.streak % 5 === 0) fireConfetti();
}

const nameOf = id => S.puzzle?.champions.find(c => c.id === id)?.name || id;

function onNext() {
  if (!S.locked) return;
  if (S.mode === 'daily') {
    if (S.daily.st.done) showDailySummary();
    else playRound(S.daily.puzzles[S.daily.st.results.length]);
  } else {
    if (S.free.lives <= 0) showFreeSummary();
    else nextFreeRound();
  }
}

// ---------- Konfetti ----------

function fireConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = $('#confetti');
  const ctx2 = canvas.getContext('2d');
  canvas.width = innerWidth; canvas.height = innerHeight;
  canvas.style.display = 'block';
  const colors = ['#c8aa6e', '#f0e6d2', '#0ac8b9', '#5ff2e3', '#c89b3c'];
  const parts = Array.from({ length: 120 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.4,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    vy: 2.2 + Math.random() * 3.4,
    vx: -1.6 + Math.random() * 3.2,
    rot: Math.random() * Math.PI,
    vr: -0.12 + Math.random() * 0.24,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx2.clearRect(0, 0, canvas.width, canvas.height);
    for (const pt of parts) {
      pt.x += pt.vx; pt.y += pt.vy; pt.rot += pt.vr;
      ctx2.save();
      ctx2.translate(pt.x, pt.y);
      ctx2.rotate(pt.rot);
      ctx2.fillStyle = pt.color;
      ctx2.fillRect(-pt.w / 2, -pt.h / 2, pt.w, pt.h);
      ctx2.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(frame);
    else { ctx2.clearRect(0, 0, canvas.width, canvas.height); canvas.style.display = 'none'; }
  })(t0);
}

// ---------- Modal ----------

function toggleHowto(open) {
  $('#modal-howto').hidden = !open;
  document.body.classList.toggle('no-scroll', open);
}

// ---------- Eseménykezelők ----------

function bindEvents() {
  $('#btn-retry').addEventListener('click', init);
  $('#btn-brand').addEventListener('click', () => { renderHome(); showScreen('screen-home'); });
  $('#btn-daily').addEventListener('click', startDaily);
  $$('.diff-btn').forEach(b => b.addEventListener('click', () => startFree(b.dataset.diff)));
  $('#btn-howto').addEventListener('click', () => toggleHowto(true));
  $$('#modal-howto [data-close]').forEach(el => el.addEventListener('click', () => toggleHowto(false)));
  $('#btn-back').addEventListener('click', () => {
    // Napi módban a megkezdett kör nem veszik el: kilépéskor csak visszalépünk.
    renderHome(); showScreen('screen-home');
  });
  $('#btn-hint').addEventListener('click', showHint);
  $('#btn-next').addEventListener('click', onNext);

  document.addEventListener('keydown', e => {
    if (!$('#modal-howto').hidden && e.key === 'Escape') { toggleHowto(false); return; }
    if (!$('#screen-game').classList.contains('active')) return;
    const num = parseInt(e.key, 10);
    if (!S.locked && num >= 1 && num <= (S.puzzle?.n || 0)) {
      const card = $$('#card-grid .champ-card')[num - 1];
      if (card) onPick(card.dataset.id);
    } else if (S.locked && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onNext();
    }
  });
}

bindEvents();
init();
