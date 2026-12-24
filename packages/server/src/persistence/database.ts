import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX sessions_by_account ON sessions(account_id);
  CREATE TABLE characters (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    record TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX characters_by_account ON characters(account_id);
  `,
  `
  CREATE TABLE market_orders (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    record TEXT NOT NULL
  );
  CREATE INDEX market_orders_by_owner ON market_orders(owner_id);
  `,
  `CREATE TABLE kitefall (account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, record TEXT NOT NULL);`,
  `
  CREATE TABLE breakwater_characters (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    record TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX breakwater_by_account ON breakwater_characters(account_id);
  CREATE TABLE breakwater_orders (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES breakwater_characters(id) ON DELETE CASCADE,
    record TEXT NOT NULL
  );
  CREATE INDEX breakwater_by_owner ON breakwater_orders(owner_id);
  `,
  `CREATE TABLE guide_prices (item_id TEXT PRIMARY KEY, record TEXT NOT NULL);`,
];

export type Database = DatabaseSync;

export function openDatabase(path: string): Database {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  applyMigrations(database);
  return database;
}

function applyMigrations(database: Database): void {
  const { user_version: currentVersion } = database.prepare('PRAGMA user_version').get() as { user_version: number };
  MIGRATIONS.slice(currentVersion).forEach((migration, offset) => {
    database.exec('BEGIN');
    try {
      database.exec(migration);
      database.exec(`PRAGMA user_version = ${currentVersion + offset + 1}`);
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  });
}
