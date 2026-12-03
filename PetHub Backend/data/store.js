import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPgEnabled, query } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'db.json');

export function createInitialData() {
  return {
    dataVersion: 2,
    users: [],
    listings: [],
    products: [],
    vets: [],
    notifications: [],
    requests: [],
    orders: [],
    favorites: {},
    myPets: {},
    carts: {},
    chats: {},
    scans: {},
    newsletter: [],
  };
}

/* ---------- JSON file backend (fallback / local dev) ---------- */

function readJson() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    if (data.dataVersion !== 2) {
      const initial = createInitialData();
      writeJson(initial);
      return initial;
    }
    return data;
  } catch {
    const initial = createInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeJson(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

/* ---------- Postgres (Neon) backend ---------- */

const STATE_TABLE = `
CREATE TABLE IF NOT EXISTS app_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`;

let cache = null;
let pgReady = false;

async function ensureTable() {
  await query(STATE_TABLE);
}

async function loadFromPg() {
  await ensureTable();
  const res = await query('SELECT data FROM app_state WHERE id = $1', ['main']);
  if (res.rows.length && res.rows[0].data?.dataVersion === 2) {
    cache = res.rows[0].data;
  } else {
    cache = createInitialData();
    await persistToPg(cache);
  }
  pgReady = true;
}

async function persistToPg(data) {
  try {
    await query(
      `INSERT INTO app_state (id, data, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
      ['main', JSON.stringify(data)]
    );
  } catch (err) {
    console.error('Neon persist failed:', err.message);
  }
}

/**
 * Initialise the data layer. Call once at server boot (awaited).
 * Uses Neon Postgres when DATABASE_URL is set, otherwise the JSON file.
 */
export async function initStore() {
  if (isPgEnabled()) {
    await loadFromPg();
  } else {
    cache = readJson();
    pgReady = false;
  }
}

/* ---------- Public synchronous API (unchanged for routes) ---------- */

export function readDB() {
  if (cache !== null) return cache;
  // Not initialised yet (e.g. before initStore resolves) — fall back to JSON.
  cache = isPgEnabled() ? createInitialData() : readJson();
  return cache;
}

export function writeDB(data) {
  cache = data;
  if (isPgEnabled()) {
    // Fire-and-forget upsert; the in-memory cache is already updated.
    persistToPg(data);
  } else {
    writeJson(data);
  }
}

export function addNotification(db, title, body, type = 'system') {
  db.notifications.unshift({
    id: 'n' + Date.now(),
    title,
    body,
    at: new Date().toISOString().slice(0, 10),
    read: false,
    type,
  });
}

export function money(n) {
  return 'BDT ' + Number(n).toLocaleString('en-US');
}