/* Adatréteg — Riot Data Dragon (mindig a legfrissebb patch), gyorsítótárral
   és beépített offline tartalék-adatcsomaggal. */

const DD = 'https://ddragon.leagueoflegends.com';
const LOCALE = 'hu_HU';
const CACHE_KEY = 'lolkakuk.ddcache.v1';

function fetchJson(url, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { signal: ctrl.signal })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status} — ${url}`);
      return r.json();
    })
    .finally(() => clearTimeout(t));
}

/** Egységes bajnokformátum a nyers ddragon adatból. */
function normalize(raw) {
  return Object.values(raw.data)
    .map(c => ({
      id: c.id,
      name: c.name || c.id,
      title: c.title || '',
      tags: c.tags || [],
      partype: (c.partype || '').trim(),
      attackRange: c.stats?.attackrange ?? 0,
      moveSpeed: c.stats?.movespeed ?? 0,
      attack: c.info?.attack ?? 5,
      magic: c.info?.magic ?? 5,
      riotDifficulty: c.info?.difficulty ?? 5,
    }))
    .sort((a, b) => (a.id < b.id ? -1 : 1)); // determinisztikus sorrend
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.version || !Array.isArray(parsed.champions)) return null;
    return parsed;
  } catch { return null; }
}

function writeCache(payload) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch { /* betelt kvóta — nem gond */ }
}

/**
 * Bajnokadatok betöltése.
 * 1. Élő adat a legfrissebb patchből (hu_HU)
 * 2. Ha nincs hálózat: korábbi gyorsítótár
 * 3. Végső tartalék: beépített adatcsomag (approximate = true → a
 *    statisztika-alapú kategóriák kikapcsolnak)
 */
export async function loadChampionData() {
  try {
    const versions = await fetchJson(`${DD}/api/versions.json`, 8000);
    const version = versions[0];
    const cached = readCache();
    if (cached && cached.version === version) {
      return { version, champions: cached.champions, source: 'cache-fresh', approximate: false };
    }
    const raw = await fetchJson(`${DD}/cdn/${version}/data/${LOCALE}/champion.json`, 15000);
    const champions = normalize(raw);
    if (champions.length < 50) throw new Error('Hiányos adat érkezett');
    writeCache({ version, champions, savedAt: Date.now() });
    return { version, champions, source: 'live', approximate: false };
  } catch (err) {
    const cached = readCache();
    if (cached) {
      return { version: cached.version, champions: cached.champions, source: 'cache-stale', approximate: false };
    }
    const { FALLBACK_VERSION, FALLBACK_CHAMPIONS } = await import('./fallback-data.js');
    return {
      version: FALLBACK_VERSION,
      champions: FALLBACK_CHAMPIONS.slice().sort((a, b) => (a.id < b.id ? -1 : 1)),
      source: 'fallback',
      approximate: true,
    };
  }
}

/** Álló "loading" grafika — verziófüggetlen URL, mindig működik. */
export function loadingArtUrl(championId) {
  return `${DD}/cdn/img/champion/loading/${championId}_0.jpg`;
}

/** Kis négyzetes ikon (adott patch-verzióhoz). */
export function squareIconUrl(version, championId) {
  return `${DD}/cdn/${version}/img/champion/${championId}.png`;
}
