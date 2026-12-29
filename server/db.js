import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'expense-tracker.db');
export const db = new DatabaseSync(dbPath);

// Enable WAL mode and foreign key constraints
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      monthly_budget REAL NOT NULL DEFAULT 25000,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
      color TEXT NOT NULL DEFAULT '#6366f1',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name, type),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
      description TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_user_date
      ON transactions(user_id, date DESC);

    CREATE INDEX IF NOT EXISTS idx_transactions_user_type
      ON transactions(user_id, type);

    CREATE INDEX IF NOT EXISTS idx_transactions_user_category
      ON transactions(user_id, category);

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      limit_amount REAL NOT NULL CHECK(limit_amount > 0),
      month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, category, month),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
      description TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      frequency TEXT NOT NULL CHECK(frequency IN ('weekly', 'monthly', 'yearly')),
      next_due_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_run_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_recurring_user_due
      ON recurring_rules(user_id, is_active, next_due_date);
  `);
}

export const DEFAULT_CATEGORIES = [
  // Expenses
  { name: 'Food & Dining', type: 'expense', color: '#ef4444' },
  { name: 'Groceries', type: 'expense', color: '#f97316' },
  { name: 'Transport', type: 'expense', color: '#eab308' },
  { name: 'Bills & Utilities', type: 'expense', color: '#8b5cf6' },
  { name: 'Shopping', type: 'expense', color: '#ec4899' },
  { name: 'Entertainment', type: 'expense', color: '#06b6d4' },
  { name: 'Health', type: 'expense', color: '#10b981' },
  { name: 'Rent', type: 'expense', color: '#6366f1' },
  { name: 'Education', type: 'expense', color: '#3b82f6' },
  { name: 'Other', type: 'expense', color: '#64748b' },
  // Income
  { name: 'Salary', type: 'income', color: '#10b981' },
  { name: 'Freelance', type: 'income', color: '#14b8a6' },
  { name: 'Investments', type: 'income', color: '#0ea5e9' },
  { name: 'Bonus', type: 'income', color: '#6366f1' },
  { name: 'Other Income', type: 'income', color: '#64748b' },
];

export function seedDefaultCategoriesForUser(userId, idFactory) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO categories (id, user_id, name, type, color)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const cat of DEFAULT_CATEGORIES) {
    insert.run(idFactory(), userId, cat.name, cat.type, cat.color);
  }
}
