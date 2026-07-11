/* Feladványgenerátor — kakukktojás-kirakók bajnokadatokból.
   A napi kihívás dátum-alapú seeddel determinisztikus: mindenki ugyanazt kapja.
   Minden jelölt szettet le is ellenőrzünk: az adott szinten látható egyetlen
   kategória szerint sem lehet MÁSIK bajnok az egyedüli kilógó — így a
   feladványnak pontosan egy helyes megoldása van. */

import { MECHANICS, MECH_RULES, HARD_CC } from './mechanics-data.js';

// ---------- Seedelt véletlenszám-generátor (xmur3 + mulberry32) ----------

function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFromSeed(seedStr) {
  return mulberry32(xmur3(String(seedStr))());
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const pickN = (arr, n, rng) => shuffle(arr, rng).slice(0, n);

// ---------- Attribútum-segédek ----------

export const TAG_HU = {
  Fighter: 'Harcos',
  Tank: 'Tank',
  Mage: 'Mágus',
  Assassin: 'Orgyilkos',
  Marksman: 'Mesterlövész',
  Support: 'Támogató',
};
const TAGS = Object.keys(TAG_HU);
const tagHu = t => TAG_HU[t] || t;

const RANGED_MIN = 250;
const isRanged = ch => ch.attackRange >= RANGED_MIN;

function dmgClass(ch) {
  if (ch.attack - ch.magic >= 3) return 'AD';
  if (ch.magic - ch.attack >= 3) return 'AP';
  return 'MIX';
}

const diffBucket = ch =>
  ch.riotDifficulty <= 3 ? 'low' : ch.riotDifficulty >= 8 ? 'high' : 'mid';

// --- Mechanika-segédek (CC, dash, rejtőzés…) ---
// null = a bajnok nincs a gondozott táblázatban → mechanika-feladványban nem szerepel.
const mechFlags = id => (id in MECHANICS ? MECHANICS[id].split(' ').filter(Boolean) : null);

function hasMech(id, key) {
  const flags = mechFlags(id);
  if (!flags) return null;
  if (key === 'hardcc') return flags.some(f => HARD_CC.includes(f));
  return flags.includes(key);
}

const DIFF_ORDER = { easy: 0, medium: 1, hard: 2 };

/** Az adott szinten "látható" mechanika-kategóriák (a könnyebb szintekét is beleértve). */
function visibleMechKeys(difficulty) {
  const lvl = DIFF_ORDER[difficulty] ?? 2;
  return Object.keys(MECH_RULES).filter(key => {
    const tiers = Object.keys(MECH_RULES[key].tiers);
    return Math.min(...tiers.map(t => DIFF_ORDER[t])) <= lvl;
  });
}

export function partypeLabel(p) {
  return p && p.trim() ? p : 'nincs erőforrás';
}

function histogram(arr, keyFn) {
  const m = new Map();
  for (const x of arr) {
    const k = keyFn(x);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

/** Adat-környezet: felismeri a mana/energia feliratokat az aktuális lokalizált adatból. */
export function buildCtx(champions, approximate) {
  const hist = histogram(champions.filter(c => c.partype), c => c.partype);
  let manaLabel = null, best = 0;
  for (const [k, v] of hist) if (v > best) { best = v; manaLabel = k; } // a leggyakoribb = Mana
  const energyRef = champions.find(c => ['Zed', 'Akali', 'Shen', 'Kennen'].includes(c.id));
  const energyLabel = energyRef ? energyRef.partype : null;
  return { manaLabel, energyLabel, approximate: !!approximate };
}

// Jól ismert bajnokok a Könnyű szinthez (élő adatból szűrve — ami nincs meg, kimarad).
const FAMOUS = new Set([
  'Aatrox','Ahri','Akali','Amumu','Annie','Ashe','Blitzcrank','Brand','Caitlyn','Darius',
  'Diana','DrMundo','Draven','Ekko','Ezreal','Fiora','Fizz','Galio','Garen','Gragas',
  'Graves','Janna','JarvanIV','Jax','Jhin','Jinx','Karma','Kassadin','Katarina','Kayle',
  'Kayn','Kennen','Khazix','Leblanc','LeeSin','Leona','Lissandra','Lucian','Lulu','Lux',
  'Malphite','MasterYi','MissFortune','Mordekaiser','Morgana','Nami','Nasus','Nautilus',
  'Olaf','Orianna','Pantheon','Pyke','Rammus','Renekton','Rengar','Riven','Ryze','Sejuani',
  'Senna','Seraphine','Sett','Shaco','Shen','Singed','Sion','Sivir','Sona','Soraka','Swain',
  'Syndra','Talon','Teemo','Thresh','Tristana','Trundle','Tryndamere','TwistedFate','Twitch',
  'Udyr','Urgot','Varus','Vayne','Veigar','Vex','Vi','Viego','Viktor','Vladimir','Volibear',
  'Warwick','Xayah','Xerath','XinZhao','Yasuo','Yone','Yorick','Zed','Ziggs','Zilean','Zoe','Zyra',
]);

export function poolForDifficulty(champions, difficulty) {
  if (difficulty === 'easy') {
    const famous = champions.filter(c => FAMOUS.has(c.id));
    if (famous.length >= 40) return famous;
  }
  return champions;
}

// ---------- Kategóriák (szabályok) ----------
// build() → { group, odd, meta } vagy null; a szöveg/chipek a meta-ból készülnek.

function assemble(rng, groupPool, oddPool, n) {
  if (groupPool.length < n - 1 || oddPool.length < 1) return null;
  const group = pickN(groupPool, n - 1, rng);
  const groupIds = new Set(group.map(c => c.id));
  const oddChoices = oddPool.filter(c => !groupIds.has(c.id));
  if (!oddChoices.length) return null;
  return { group, odd: pick(oddChoices, rng) };
}

const primaryTagVariety = group => new Set(group.map(c => c.tags[0])).size;

const RULES = [
  {
    id: 'primaryClass',
    category: 'Szerepkör',
    hint: 'A szerepkörükre figyelj (mágus, harcos, mesterlövész…)!',
    tiers: { easy: 3, medium: 1 },
    build(rng, pool, n) {
      const tag = pick(TAGS, rng);
      const groupPool = pool.filter(c => c.tags[0] === tag);
      const oddPool = pool.filter(c => !c.tags.includes(tag));
      const r = assemble(rng, groupPool, oddPool, n);
      return r && { ...r, meta: { tag } };
    },
    explain({ meta, odd }) {
      return `A többiek elsődleges szerepköre: ${tagHu(meta.tag)}. ${odd.name} viszont ${tagHu(odd.tags[0])}, és egyáltalán nem ${tagHu(meta.tag)}.`;
    },
    chip: ch => ch.tags.map(tagHu).join(' · '),
  },
  {
    id: 'anyClass',
    category: 'Szerepkör',
    hint: 'A szerepkörükre figyelj — a másodlagos is számít!',
    tiers: { medium: 3, hard: 1 },
    needsVariety: false,
    build(rng, pool, n) {
      const tag = pick(TAGS, rng);
      const groupPool = pool.filter(c => c.tags.includes(tag));
      const oddPool = pool.filter(c => !c.tags.includes(tag));
      const r = assemble(rng, groupPool, oddPool, n);
      return r && { ...r, meta: { tag } };
    },
    explain({ meta, odd }) {
      return `A többiek mind a(z) ${tagHu(meta.tag)} kategóriába (is) tartoznak — ${odd.name} az egyetlen, aki nem.`;
    },
    chip: ch => ch.tags.map(tagHu).join(' · '),
  },
  {
    id: 'resourceEasy',
    category: 'Erőforrás',
    hint: 'Mit használnak a képességeikhez? Mana… vagy valami más?',
    tiers: { easy: 2 },
    build(rng, pool, n, ctx) {
      if (!ctx.manaLabel || !ctx.energyLabel || ctx.manaLabel === ctx.energyLabel) return null;
      const [a, b] = rng() < 0.65
        ? [ctx.manaLabel, ctx.energyLabel]
        : [ctx.energyLabel, ctx.manaLabel];
      const r = assemble(rng, pool.filter(c => c.partype === a), pool.filter(c => c.partype === b), n);
      return r && { ...r, meta: {} };
    },
    explain({ group, odd }) {
      return `A többiek erőforrása: ${partypeLabel(group[0].partype)} — ${odd.name} viszont ezt használja: ${partypeLabel(odd.partype)}.`;
    },
    chip: ch => partypeLabel(ch.partype),
  },
  {
    id: 'resource',
    category: 'Erőforrás',
    hint: 'Mit használnak a képességeikhez? (mana, energia, düh…)',
    tiers: { medium: 2, hard: 2 },
    needsVariety: true,
    build(rng, pool, n) {
      const hist = histogram(pool, c => c.partype);
      const values = [...hist.entries()].filter(([, v]) => v >= n - 1).map(([k]) => k);
      if (!values.length) return null;
      const val = pick(values, rng);
      const r = assemble(rng, pool.filter(c => c.partype === val), pool.filter(c => c.partype !== val), n);
      return r && { ...r, meta: {} };
    },
    explain({ group, odd }) {
      return `A többiek erőforrása: ${partypeLabel(group[0].partype)} — ${odd.name} esetében viszont: ${partypeLabel(odd.partype)}.`;
    },
    chip: ch => partypeLabel(ch.partype),
  },
  {
    id: 'range',
    category: 'Támadótáv',
    hint: 'Közelről vagy távolról támadnak?',
    tiers: { easy: 2, medium: 1, hard: 1 },
    needsVariety: true,
    build(rng, pool, n) {
      const rangedSide = rng() < 0.5;
      const r = assemble(
        rng,
        pool.filter(c => isRanged(c) === rangedSide),
        pool.filter(c => isRanged(c) !== rangedSide),
        n,
      );
      return r && { ...r, meta: { rangedSide } };
    },
    explain({ meta, odd }) {
      return meta.rangedSide
        ? `A többiek távolsági bajnokok — ${odd.name} az egyetlen közelharcos.`
        : `A többiek közelharcosok — ${odd.name} az egyetlen távolsági bajnok.`;
    },
    chip: ch => (isRanged(ch) ? `Távolsági · ${ch.attackRange}` : `Közelharci · ${ch.attackRange}`),
  },
  {
    id: 'dmgType',
    category: 'Sebzéstípus',
    hint: 'Főleg fizikai vagy varázssebzést okoznak?',
    tiers: { medium: 2, hard: 2 },
    needsVariety: true,
    build(rng, pool, n) {
      const adSide = rng() < 0.5 ? 'AD' : 'AP';
      const other = adSide === 'AD' ? 'AP' : 'AD';
      const r = assemble(
        rng,
        pool.filter(c => dmgClass(c) === adSide),
        pool.filter(c => dmgClass(c) === other),
        n,
      );
      return r && { ...r, meta: { adSide } };
    },
    explain({ meta, odd }) {
      return meta.adSide === 'AD'
        ? `A többiek főként fizikai sebzésre építenek — ${odd.name} varázssebzésre.`
        : `A többiek főként varázssebzésre építenek — ${odd.name} fizikai sebzésre.`;
    },
    chip: ch => (dmgClass(ch) === 'AD' ? 'Fizikai sebzés' : dmgClass(ch) === 'AP' ? 'Varázssebzés' : 'Vegyes sebzés'),
  },
  {
    id: 'moveSpeed',
    category: 'Mozgási sebesség',
    hint: 'Milyen gyorsak? Az alap mozgási sebességük árulkodik…',
    tiers: { hard: 2 },
    needsVariety: true,
    skipIfApproximate: true,
    build(rng, pool, n) {
      const hist = histogram(pool, c => c.moveSpeed);
      const values = [...hist.entries()].filter(([, v]) => v >= n - 1).map(([k]) => k);
      if (!values.length) return null;
      const val = pick(values, rng);
      const r = assemble(
        rng,
        pool.filter(c => c.moveSpeed === val),
        pool.filter(c => Math.abs(c.moveSpeed - val) >= 10),
        n,
      );
      return r && { ...r, meta: { val } };
    },
    explain({ meta, odd }) {
      return `Alap mozgási sebesség: a többieké ${meta.val} — ${odd.name} értéke viszont ${odd.moveSpeed}.`;
    },
    chip: ch => `${ch.moveSpeed} mozg. seb.`,
  },
  {
    id: 'riotDiff',
    category: 'Nehézségi besorolás',
    hint: 'Mennyire nehéz őket megtanulni a Riot szerint?',
    tiers: { hard: 1 },
    needsVariety: true,
    skipIfApproximate: true,
    build(rng, pool, n) {
      const lowSide = rng() < 0.5;
      const lows = pool.filter(c => diffBucket(c) === 'low');
      const highs = pool.filter(c => diffBucket(c) === 'high');
      const r = lowSide ? assemble(rng, lows, highs, n) : assemble(rng, highs, lows, n);
      return r && { ...r, meta: { lowSide } };
    },
    explain({ meta, odd }) {
      return meta.lowSide
        ? `A Riot besorolása szerint a többiek könnyen tanulhatók — ${odd.name} viszont kifejezetten nehéz bajnok (${odd.riotDifficulty}/10).`
        : `A Riot besorolása szerint a többiek nehezen elsajátíthatók — ${odd.name} viszont könnyű bajnok (${odd.riotDifficulty}/10).`;
    },
    chip: ch => `Nehézség: ${ch.riotDifficulty}/10`,
  },
];

// Mechanika-kategóriák (CC-k, dash, rejtőzés, támogatás…) — két iránnyal:
// "a többiek mind tudják, ő nem" vagy "egyedül ő tudja".
for (const [key, def] of Object.entries(MECH_RULES)) {
  RULES.push({
    id: `mech:${key}`,
    category: def.cat,
    hint: def.hint,
    tiers: def.tiers,
    needsVariety: true,
    build(rng, pool, n) {
      const known = pool.filter(c => mechFlags(c.id));
      const yes = known.filter(c => hasMech(c.id, key));
      const no = known.filter(c => !hasMech(c.id, key));
      let oddHas = rng() < 0.4; // 40%: csak a kakukktojás rendelkezik vele
      let r = oddHas ? assemble(rng, no, yes, n) : assemble(rng, yes, no, n);
      if (!r) { // ha az egyik irányhoz kevés a bajnok, próbáljuk a másikat
        oddHas = !oddHas;
        r = oddHas ? assemble(rng, no, yes, n) : assemble(rng, yes, no, n);
      }
      return r && { ...r, meta: { oddHas } };
    },
    explain({ meta, odd }) {
      return meta.oddHas ? def.onlyOdd(odd.name) : def.allHave(odd.name);
    },
    chip: ch => (hasMech(ch.id, key) ? def.chipYes : def.chipNo),
  });
}

// ---------- Egyértelműség-ellenőrzés ----------

/** Ha pontosan egy bajnok tér el a többiektől a keyFn szerint, az ő indexét adja, különben null. */
function uniqueOddBy(set, keyFn) {
  const keys = set.map(c => String(keyFn(c)));
  const counts = {};
  for (const k of keys) counts[k] = (counts[k] || 0) + 1;
  const entries = Object.entries(counts);
  if (entries.length !== 2) return null;
  const solo = entries.find(([, v]) => v === 1);
  if (!solo || entries.find(([, v]) => v === set.length - 1) === undefined) return null;
  return keys.indexOf(solo[0]);
}

function detectorsFor(difficulty, ctx) {
  const ds = [];
  for (const tag of TAGS) ds.push(set => uniqueOddBy(set, c => c.tags.includes(tag)));
  ds.push(set => uniqueOddBy(set, c => c.tags[0]));
  ds.push(set => uniqueOddBy(set, c => c.partype || 'NONE'));
  ds.push(set => uniqueOddBy(set, c => isRanged(c)));
  ds.push(set => uniqueOddBy(set, c => dmgClass(c)));
  if (difficulty === 'hard' && !ctx.approximate) {
    ds.push(set => uniqueOddBy(set, c => c.moveSpeed));
    ds.push(set => uniqueOddBy(set, c => diffBucket(c)));
  }
  // Az adott szinten látható mechanikák szerint se lehessen másik bajnok a kilógó.
  // Ha a szettben ismeretlen mechanikájú bajnok van, a detektor nem tud dönteni.
  for (const key of visibleMechKeys(difficulty)) {
    ds.push(set =>
      set.every(c => mechFlags(c.id)) ? uniqueOddBy(set, c => hasMech(c.id, key)) : null,
    );
  }
  return ds;
}

function isUnambiguous(set, oddId, difficulty, ctx) {
  for (const d of detectorsFor(difficulty, ctx)) {
    const idx = d(set);
    if (idx !== null && set[idx].id !== oddId) return false;
  }
  return true;
}

// ---------- Generátor ----------

function weightedRules(difficulty, ctx) {
  const out = [];
  for (const rule of RULES) {
    if (ctx.approximate && rule.skipIfApproximate) continue;
    const w = rule.tiers[difficulty];
    if (w) out.push({ rule, w });
  }
  return out;
}

function weightedPick(items, rng) {
  const total = items.reduce((s, it) => s + it.w, 0);
  let r = rng() * total;
  for (const it of items) {
    r -= it.w;
    if (r <= 0) return it.rule;
  }
  return items[items.length - 1].rule;
}

export const SET_SIZE = { easy: 4, medium: 4, hard: 5 };

/**
 * Egy kakukktojás-feladvány generálása.
 * @returns {null | {champions, oddId, category, hint, explanation, chips, difficulty, n}}
 */
export function generatePuzzle(rng, champions, difficulty, ctx, excludeIds = new Set()) {
  const n = SET_SIZE[difficulty] || 4;
  const basePool = poolForDifficulty(champions, difficulty)
    .filter(c => !excludeIds.has(c.id));
  if (basePool.length < n + 4) return null;
  const rules = weightedRules(difficulty, ctx);

  const tryBuild = relaxVariety => {
    for (let attempt = 0; attempt < 700; attempt++) {
      const rule = weightedPick(rules, rng);
      const cand = rule.build(rng, basePool, n, ctx);
      if (!cand) continue;
      // Nehezebb szinteken a csoport ne legyen "átlátszóan" egyforma szerepkörű,
      // ha nem szerepkör-kategóriáról van szó.
      if (!relaxVariety && difficulty !== 'easy' && rule.needsVariety && primaryTagVariety(cand.group) < 2) continue;
      const set = shuffle([...cand.group, cand.odd], rng);
      if (!isUnambiguous(set, cand.odd.id, difficulty, ctx)) continue;

      const chips = {};
      for (const ch of set) chips[ch.id] = rule.chip(ch, ctx);
      return {
        champions: set,
        oddId: cand.odd.id,
        category: rule.category,
        hint: rule.hint,
        explanation: rule.explain(cand, ctx),
        chips,
        difficulty,
        n,
      };
    }
    return null;
  };
  return tryBuild(false) || tryBuild(true);
}

/** Több seed-variánst is kipróbál, hogy determinisztikusan mindig legyen eredmény. */
export function generateWithSeed(seedStr, champions, difficulty, ctx, excludeIds) {
  for (let s = 0; s < 6; s++) {
    const rng = rngFromSeed(`${seedStr}#v${s}`);
    const p = generatePuzzle(rng, champions, difficulty, ctx, excludeIds);
    if (p) return p;
  }
  // Végső menedék: kizárások nélkül
  return generatePuzzle(rngFromSeed(`${seedStr}#last`), champions, difficulty, ctx, new Set());
}

export const DAILY_PLAN = ['easy', 'easy', 'medium', 'medium', 'hard'];

/** A napi kihívás 5 köre — dátum-seeddel, ismétlődő bajnokok nélkül. */
export function dailyPuzzles(dateStr, champions, ctx) {
  const used = new Set();
  return DAILY_PLAN.map((diff, i) => {
    const p = generateWithSeed(`daily:${dateStr}:r${i}`, champions, diff, ctx, used);
    if (p) for (const ch of p.champions) used.add(ch.id);
    return p;
  }).filter(Boolean);
}
