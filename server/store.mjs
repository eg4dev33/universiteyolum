import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

let database
export function openStore() {
  if (database) return database
  if (process.env.VERCEL && !process.env.UNIREHBER_DB_PATH) throw new Error('Persistent database path required')
  const path = process.env.UNIREHBER_DB_PATH || resolve('.private', 'unirehber.sqlite')
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  database = new DatabaseSync(path)
  database.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS members(
      id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL,
      digest TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student'
    );
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, member INTEGER NOT NULL REFERENCES members(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notebooks(
      member INTEGER PRIMARY KEY REFERENCES members(id), revision INTEGER NOT NULL, document TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, institution TEXT NOT NULL,
      day TEXT NOT NULL, source TEXT NOT NULL UNIQUE
    );
  `)
  return database
}
