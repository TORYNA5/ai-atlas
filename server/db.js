import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SEED_PATH = path.join(__dirname, 'seed.json')

export const DEFAULT_DB_PATH =
  process.env.DB_PATH || path.join(__dirname, 'data', 'ai-atlas.sqlite')

export function loadSeedState() {
  return JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'))
}

export function freshState() {
  const state = loadSeedState()
  state.role = 'user'
  state.currentUserId = ''
  state.compareIds = []
  state.alertMutedDate = ''
  return state
}

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return { hash: scryptSync(password, salt, 64).toString('hex'), salt }
}

function normalizeUsername(username) {
  return String(username).trim().toLowerCase()
}

export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  }
  const db = new DatabaseSync(dbPath)
  if (dbPath !== ':memory:') db.exec('PRAGMA journal_mode = WAL;')
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  `)

  const existing = db.prepare('SELECT id FROM app_state WHERE id = 1').get()
  if (!existing) {
    db.prepare('INSERT INTO app_state (id, data, updated_at) VALUES (1, ?, ?)').run(
      JSON.stringify(freshState()),
      new Date().toISOString(),
    )
  }

  function ensureAdminAccount() {
    const count = db.prepare('SELECT COUNT(*) AS count FROM accounts').get().count
    if (count > 0) return
    const username = normalizeUsername(process.env.ADMIN_USERNAME || 'admin')
    const password = process.env.ADMIN_PASSWORD || 'admin123456'
    const { hash, salt } = hashPassword(password)
    db.prepare(
      'INSERT INTO accounts (id, username, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run('u_admin', username, hash, salt, 'admin', new Date().toISOString())
  }

  ensureAdminAccount()

  function getState() {
    const row = db.prepare('SELECT data FROM app_state WHERE id = 1').get()
    return JSON.parse(row.data)
  }

  function saveState(state) {
    db.prepare('UPDATE app_state SET data = ?, updated_at = ? WHERE id = 1').run(
      JSON.stringify(state),
      new Date().toISOString(),
    )
  }

  function withState(mutator) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const state = getState()
      const result = mutator(state)
      saveState(state)
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  function resetDemoData() {
    db.prepare('UPDATE app_state SET data = ?, updated_at = ? WHERE id = 1').run(
      JSON.stringify(freshState()),
      new Date().toISOString(),
    )
  }

  function findAccountByUsername(username) {
    return (
      db.prepare('SELECT * FROM accounts WHERE username = ?').get(normalizeUsername(username)) ??
      null
    )
  }

  function findAccountById(id) {
    return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) ?? null
  }

  function createAccount({ id, username, password, role = 'user' }) {
    const { hash, salt } = hashPassword(password)
    const normalized = normalizeUsername(username)
    db.prepare(
      'INSERT INTO accounts (id, username, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(id, normalized, hash, salt, role, new Date().toISOString())
    return { id, username: normalized, role }
  }

  function verifyPassword(account, password) {
    if (!account || typeof password !== 'string') return false
    try {
      const expected = Buffer.from(account.password_hash, 'hex')
      const actual = Buffer.from(
        scryptSync(password, account.password_salt, 64).toString('hex'),
        'hex',
      )
      return expected.length === actual.length && timingSafeEqual(expected, actual)
    } catch {
      return false
    }
  }

  return {
    db,
    getState,
    saveState,
    withState,
    resetDemoData,
    findAccountByUsername,
    findAccountById,
    createAccount,
    verifyPassword,
  }
}
