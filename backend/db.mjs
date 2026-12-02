/**
 * Хранилище сервера: SQLite из стандартной библиотеки Node (node:sqlite).
 * Внешних зависимостей нет. Файл БД — DATA_DIR/ulybka.db.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export function openDatabase(dataDir) {
  const file = dataDir === ':memory:' ? ':memory:' : join(dataDir, 'ulybka.db')
  if (file !== ':memory:') mkdirSync(dataDir, { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      created_at  TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS progress (
      user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state_json  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );

    -- Журнал всех команд: для аудита и метрик (MAU, Retention, вовлечённость).
    CREATE TABLE IF NOT EXISTS events (
      seq         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind        TEXT NOT NULL,
      event_id    TEXT,
      outcome     TEXT,
      changed     INTEGER NOT NULL,
      message     TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_user_time ON events(user_id, created_at);
  `)

  const stmt = {
    getUser: db.prepare('SELECT id, created_at, last_seen_at FROM users WHERE id = ?'),
    insertUser: db.prepare(
      'INSERT INTO users (id, created_at, last_seen_at) VALUES (?, ?, ?)',
    ),
    touchUser: db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?'),
    getProgress: db.prepare('SELECT state_json FROM progress WHERE user_id = ?'),
    upsertProgress: db.prepare(`
      INSERT INTO progress (user_id, state_json, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json,
                                         updated_at = excluded.updated_at
    `),
    insertEvent: db.prepare(`
      INSERT INTO events (user_id, kind, event_id, outcome, changed, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
  }

  return {
    db,
    ensureUser(userId, now) {
      const existing = stmt.getUser.get(userId)
      if (existing) {
        stmt.touchUser.run(now, userId)
        return false
      }
      stmt.insertUser.run(userId, now, now)
      return true
    },
    getProgressJson(userId) {
      const row = stmt.getProgress.get(userId)
      return row ? row.state_json : null
    },
    saveProgressJson(userId, json, now) {
      stmt.upsertProgress.run(userId, json, now)
    },
    logEvent(userId, { kind, eventId, outcome, changed, message }, now) {
      stmt.insertEvent.run(
        userId,
        kind,
        eventId ?? null,
        outcome ?? null,
        changed ? 1 : 0,
        message,
        now,
      )
    },
    /** Выполнить fn атомарно (одна транзакция). */
    transaction(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = fn()
        db.exec('COMMIT')
        return result
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    close() {
      db.close()
    },
  }
}
