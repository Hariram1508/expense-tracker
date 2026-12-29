import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4 } from 'uuid';
import { db, initDatabase, seedDefaultCategoriesForUser } from './db.js';
import { hashPassword, verifyPassword, signToken, requireAuth } from './auth.js';
import { seedDemoAccount } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initDatabase();
seedDemoAccount();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Helper to sanitize user object returned to client
function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    currency: row.currency,
    monthlyBudget: Number(row.monthly_budget),
    createdAt: row.created_at,
  };
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

// --- Health Check ---
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'sqlite', timestamp: new Date().toISOString() });
});

// --- Auth Routes ---
app.post('/api/auth/register', (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const currency = String(req.body?.currency || 'INR').toUpperCase();

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = uuidv4();
    const passwordHash = hashPassword(password);
    const allowedCurrencies = ['INR', 'USD', 'EUR', 'GBP'];
    const safeCurrency = allowedCurrencies.includes(currency) ? currency : 'INR';

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, currency, monthly_budget)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, name, email, passwordHash, safeCurrency, 25000);

    seedDefaultCategoriesForUser(userId, uuidv4);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = signToken(user);

    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to log in.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user: publicUser(user) });
});

app.patch('/api/auth/me', requireAuth, (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : user.name;
    const currency = req.body?.currency !== undefined ? String(req.body.currency).toUpperCase() : user.currency;
    const monthlyBudget =
      req.body?.monthlyBudget !== undefined ? Number(req.body.monthlyBudget) : Number(user.monthly_budget);

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    const allowedCurrencies = ['INR', 'USD', 'EUR', 'GBP'];
    if (!allowedCurrencies.includes(currency)) {
      return res.status(400).json({ error: 'Unsupported currency.' });
    }
    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
      return res.status(400).json({ error: 'Monthly budget must be a valid non-negative number.' });
    }

    db.prepare(`
      UPDATE users
      SET name = ?, currency = ?, monthly_budget = ?
      WHERE id = ?
    `).run(name, currency, monthlyBudget, req.userId);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    return res.json({ user: publicUser(updated) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

app.patch('/api/auth/password', requireAuth, (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(newPassword),
      req.userId
    );
    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to change password.' });
  }
});

app.delete('/api/auth/me', requireAuth, (req, res) => {
  try {
    const password = String(req.body?.password || '');
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (!password || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Please enter your current password to confirm deletion.' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ error: 'Failed to delete account.' });
  }
});

// --- Recurring Rules Helper & Routes ---
function advanceDueDate(dateStr, frequency) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (frequency === 'weekly') {
    dt.setUTCDate(dt.getUTCDate() + 7);
  } else if (frequency === 'yearly') {
    dt.setUTCFullYear(dt.getUTCFullYear() + 1);
  } else {
    dt.setUTCMonth(dt.getUTCMonth() + 1);
  }
  return dt.toISOString().slice(0, 10);
}

function mapRecurring(row) {
  return {
    id: row.id,
    type: row.type,
    description: row.description,
    amount: Number(row.amount),
    category: row.category,
    paymentMethod: row.payment_method,
    frequency: row.frequency,
    nextDueDate: row.next_due_date,
    notes: row.notes || '',
    isActive: Boolean(row.is_active),
    lastRunDate: row.last_run_date || null,
    createdAt: row.created_at,
  };
}

function processDueRecurringForUser(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const dueRules = db
    .prepare(`
      SELECT * FROM recurring_rules
      WHERE user_id = ? AND is_active = 1 AND next_due_date <= ?
      ORDER BY next_due_date ASC
    `)
    .all(userId, today);

  let createdCount = 0;
  const insertTx = db.prepare(`
    INSERT INTO transactions (id, user_id, type, description, amount, category, payment_method, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateRule = db.prepare(`
    UPDATE recurring_rules
    SET next_due_date = ?, last_run_date = ?
    WHERE id = ? AND user_id = ?
  `);

  for (const rule of dueRules) {
    let nextDue = rule.next_due_date;
    let lastRun = rule.last_run_date;
    let safety = 0;
    // Generate up to 12 overdue occurrences per call to prevent runaway loops
    while (nextDue <= today && safety < 12) {
      const noteText = rule.notes ? `${rule.notes} (Auto-recurring)` : 'Auto-recurring entry';
      insertTx.run(
        uuidv4(),
        userId,
        rule.type,
        rule.description,
        Number(rule.amount),
        rule.category,
        rule.payment_method,
        nextDue,
        noteText
      );
      lastRun = nextDue;
      nextDue = advanceDueDate(nextDue, rule.frequency);
      createdCount += 1;
      safety += 1;
    }
    updateRule.run(nextDue, lastRun, rule.id, userId);
  }

  return createdCount;
}

app.get('/api/recurring', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM recurring_rules WHERE user_id = ? ORDER BY is_active DESC, next_due_date ASC')
    .all(req.userId);
  return res.json({ rules: rows.map(mapRecurring) });
});

app.post('/api/recurring', requireAuth, (req, res) => {
  try {
    const type = req.body?.type === 'income' ? 'income' : 'expense';
    const description = String(req.body?.description || '').trim();
    const amount = Number(req.body?.amount);
    const category = String(req.body?.category || (type === 'income' ? 'Salary' : 'Bills & Utilities')).trim();
    const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();
    const allowedFreq = ['weekly', 'monthly', 'yearly'];
    const frequency = allowedFreq.includes(req.body?.frequency) ? req.body.frequency : 'monthly';
    const nextDueDate = String(req.body?.nextDueDate || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!description) {
      return res.status(400).json({ error: 'Description is required.' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
      return res.status(400).json({ error: 'Please provide a valid next due date (YYYY-MM-DD).' });
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO recurring_rules (id, user_id, type, description, amount, category, payment_method, frequency, next_due_date, notes, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(id, req.userId, type, description, amount, category, paymentMethod, frequency, nextDueDate, notes);

    const created = db.prepare('SELECT * FROM recurring_rules WHERE id = ?').get(id);
    return res.status(201).json({ rule: mapRecurring(created) });
  } catch (err) {
    console.error('Create recurring error:', err);
    return res.status(500).json({ error: 'Failed to create recurring rule.' });
  }
});

app.patch('/api/recurring/:id', requireAuth, (req, res) => {
  const existing = db
    .prepare('SELECT * FROM recurring_rules WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);
  if (!existing) {
    return res.status(404).json({ error: 'Recurring rule not found.' });
  }

  const isActive = req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : existing.is_active;
  const nextDueDate =
    req.body?.nextDueDate && /^\d{4}-\d{2}-\d{2}$/.test(req.body.nextDueDate)
      ? req.body.nextDueDate
      : existing.next_due_date;

  db.prepare('UPDATE recurring_rules SET is_active = ?, next_due_date = ? WHERE id = ? AND user_id = ?').run(
    isActive,
    nextDueDate,
    req.params.id,
    req.userId
  );

  const updated = db.prepare('SELECT * FROM recurring_rules WHERE id = ?').get(req.params.id);
  return res.json({ rule: mapRecurring(updated) });
});

app.delete('/api/recurring/:id', requireAuth, (req, res) => {
  const info = db
    .prepare('DELETE FROM recurring_rules WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Recurring rule not found.' });
  }
  return res.json({ success: true });
});

app.post('/api/recurring/process', requireAuth, (req, res) => {
  try {
    const createdCount = processDueRecurringForUser(req.userId);
    const rows = db
      .prepare('SELECT * FROM recurring_rules WHERE user_id = ? ORDER BY is_active DESC, next_due_date ASC')
      .all(req.userId);
    return res.json({ createdCount, rules: rows.map(mapRecurring) });
  } catch (err) {
    console.error('Process recurring error:', err);
    return res.status(500).json({ error: 'Failed to process recurring rules.' });
  }
});

// --- Categories Routes ---
app.get('/api/categories', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT id, name, type, color FROM categories WHERE user_id = ? ORDER BY type, name')
    .all(req.userId);
  return res.json({ categories: rows });
});

app.post('/api/categories', requireAuth, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const type = req.body?.type === 'income' ? 'income' : 'expense';
    const color = /^#[0-9a-fA-F]{6}$/.test(req.body?.color || '') ? req.body.color : '#6366f1';

    if (!name || name.length < 2 || name.length > 32) {
      return res.status(400).json({ error: 'Category name must be between 2 and 32 characters.' });
    }

    const exists = db
      .prepare('SELECT id FROM categories WHERE user_id = ? AND lower(name) = lower(?) AND type = ?')
      .get(req.userId, name, type);
    if (exists) {
      return res.status(409).json({ error: 'Category already exists.' });
    }

    const id = uuidv4();
    db.prepare('INSERT INTO categories (id, user_id, name, type, color) VALUES (?, ?, ?, ?, ?)').run(
      id,
      req.userId,
      name,
      type,
      color
    );

    return res.status(201).json({ category: { id, name, type, color } });
  } catch (err) {
    console.error('Create category error:', err);
    return res.status(500).json({ error: 'Failed to create category.' });
  }
});

app.delete('/api/categories/:id', requireAuth, (req, res) => {
  const info = db
    .prepare('DELETE FROM categories WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Category not found.' });
  }
  return res.json({ success: true });
});

// --- Transaction Filters Helper ---
function buildTransactionFilter(userId, query) {
  const clauses = ['user_id = ?'];
  const params = [userId];

  if (query.type === 'expense' || query.type === 'income') {
    clauses.push('type = ?');
    params.push(query.type);
  }
  if (query.category && query.category !== 'all') {
    clauses.push('category = ?');
    params.push(String(query.category));
  }
  if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
    clauses.push('substr(date, 1, 7) = ?');
    params.push(query.month);
  }
  if (query.from && /^\d{4}-\d{2}-\d{2}$/.test(query.from)) {
    clauses.push('date >= ?');
    params.push(query.from);
  }
  if (query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
    clauses.push('date <= ?');
    params.push(query.to);
  }
  if (query.search) {
    const term = `%${String(query.search).trim()}%`;
    clauses.push('(description LIKE ? OR category LIKE ? OR notes LIKE ? OR payment_method LIKE ?)');
    params.push(term, term, term, term);
  }

  const sortMap = {
    date_desc: 'date DESC, created_at DESC',
    date_asc: 'date ASC, created_at ASC',
    amount_desc: 'amount DESC',
    amount_asc: 'amount ASC',
  };
  const orderBy = sortMap[query.sort] || sortMap.date_desc;

  return { where: clauses.join(' AND '), params, orderBy };
}

function mapTransaction(row) {
  return {
    id: row.id,
    type: row.type,
    description: row.description,
    amount: Number(row.amount),
    category: row.category,
    paymentMethod: row.payment_method,
    date: row.date,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// --- Transactions Routes ---
app.get('/api/transactions/summary', requireAuth, (req, res) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : getCurrentMonth();

    const user = db.prepare('SELECT monthly_budget FROM users WHERE id = ?').get(req.userId);
    const monthlyBudget = Number(user?.monthly_budget || 0);

    // Selected month totals
    const monthTotals = db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense,
          COUNT(*) AS count
        FROM transactions
        WHERE user_id = ? AND substr(date, 1, 7) = ?
      `)
      .get(req.userId, month);

    // All-time totals for net balance
    const allTime = db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
        FROM transactions
        WHERE user_id = ?
      `)
      .get(req.userId);

    // Category breakdown for expenses in selected month
    const categoryRows = db
      .prepare(`
        SELECT
          t.category,
          SUM(t.amount) AS total,
          COUNT(*) AS count,
          COALESCE(c.color, '#6366f1') AS color
        FROM transactions t
        LEFT JOIN categories c
          ON c.user_id = t.user_id AND c.name = t.category AND c.type = 'expense'
        WHERE t.user_id = ? AND t.type = 'expense' AND substr(t.date, 1, 7) = ?
        GROUP BY t.category
        ORDER BY total DESC
      `)
      .all(req.userId, month);

    // 6-month trend ending at selected month
    const [yearNum, monthNum] = month.split('-').map(Number);
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(yearNum, monthNum - 1 - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    const trendMap = new Map(months.map((m) => [m, { month: m, income: 0, expense: 0 }]));
    const trendRows = db
      .prepare(`
        SELECT
          substr(date, 1, 7) AS month,
          COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
        FROM transactions
        WHERE user_id = ? AND substr(date, 1, 7) BETWEEN ? AND ?
        GROUP BY substr(date, 1, 7)
      `)
      .all(req.userId, months[0], months[months.length - 1]);

    for (const row of trendRows) {
      if (trendMap.has(row.month)) {
        trendMap.set(row.month, {
          month: row.month,
          income: Number(row.income),
          expense: Number(row.expense),
        });
      }
    }

    const monthlyIncome = Number(monthTotals.income);
    const monthlyExpense = Number(monthTotals.expense);
    const monthlySavings = monthlyIncome - monthlyExpense;
    const savingsRate = monthlyIncome > 0 ? Math.round((monthlySavings / monthlyIncome) * 100) : 0;
    const budgetUsedPct = monthlyBudget > 0 ? Math.round((monthlyExpense / monthlyBudget) * 100) : 0;

    return res.json({
      month,
      monthlyIncome,
      monthlyExpense,
      monthlySavings,
      savingsRate,
      transactionCount: Number(monthTotals.count),
      netBalance: Number(allTime.income) - Number(allTime.expense),
      totalIncomeAllTime: Number(allTime.income),
      totalExpenseAllTime: Number(allTime.expense),
      monthlyBudget,
      budgetUsedPct,
      categoryBreakdown: categoryRows.map((r) => ({
        category: r.category,
        total: Number(r.total),
        count: Number(r.count),
        color: r.color,
      })),
      monthlyTrend: Array.from(trendMap.values()),
    });
  } catch (err) {
    console.error('Summary error:', err);
    return res.status(500).json({ error: 'Failed to load summary.' });
  }
});

app.get('/api/transactions/export', requireAuth, (req, res) => {
  try {
    const { where, params, orderBy } = buildTransactionFilter(req.userId, req.query);
    const rows = db
      .prepare(`SELECT * FROM transactions WHERE ${where} ORDER BY ${orderBy}`)
      .all(...params);

    const header = ['Date', 'Type', 'Description', 'Category', 'Amount', 'Payment Method', 'Notes'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          csvCell(r.date),
          csvCell(r.type),
          csvCell(r.description),
          csvCell(r.category),
          csvCell(Number(r.amount).toFixed(2)),
          csvCell(r.payment_method),
          csvCell(r.notes || ''),
        ].join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="expenses-${Date.now()}.csv"`);
    return res.send(lines.join('\r\n'));
  } catch (err) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Failed to export transactions.' });
  }
});

app.get('/api/transactions', requireAuth, (req, res) => {
  try {
    const { where, params, orderBy } = buildTransactionFilter(req.userId, req.query);
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const offset = (page - 1) * limit;

    const totalRow = db
      .prepare(`SELECT COUNT(*) AS total FROM transactions WHERE ${where}`)
      .get(...params);

    const rows = db
      .prepare(`SELECT * FROM transactions WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    return res.json({
      transactions: rows.map(mapTransaction),
      total: Number(totalRow.total),
      page,
      limit,
    });
  } catch (err) {
    console.error('List transactions error:', err);
    return res.status(500).json({ error: 'Failed to load transactions.' });
  }
});

app.post('/api/transactions', requireAuth, (req, res) => {
  try {
    const type = req.body?.type === 'income' ? 'income' : 'expense';
    const description = String(req.body?.description || '').trim();
    const amount = Number(req.body?.amount);
    const category = String(req.body?.category || (type === 'income' ? 'Salary' : 'Other')).trim();
    const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();
    const date = String(req.body?.date || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!description) {
      return res.status(400).json({ error: 'Description is required.' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please provide a valid date (YYYY-MM-DD).' });
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO transactions (id, user_id, type, description, amount, category, payment_method, date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.userId, type, description, amount, category, paymentMethod, date, notes);

    const created = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
    return res.status(201).json({ transaction: mapTransaction(created) });
  } catch (err) {
    console.error('Create transaction error:', err);
    return res.status(500).json({ error: 'Failed to create transaction.' });
  }
});

app.put('/api/transactions/:id', requireAuth, (req, res) => {
  try {
    const existing = db
      .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.userId);

    if (!existing) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    const type = req.body?.type === 'income' ? 'income' : req.body?.type === 'expense' ? 'expense' : existing.type;
    const description =
      req.body?.description !== undefined ? String(req.body.description).trim() : existing.description;
    const amount = req.body?.amount !== undefined ? Number(req.body.amount) : Number(existing.amount);
    const category =
      req.body?.category !== undefined ? String(req.body.category).trim() : existing.category;
    const paymentMethod =
      req.body?.paymentMethod !== undefined ? String(req.body.paymentMethod).trim() : existing.payment_method;
    const date = req.body?.date !== undefined ? String(req.body.date).trim() : existing.date;
    const notes = req.body?.notes !== undefined ? String(req.body.notes).trim() : existing.notes;

    if (!description) {
      return res.status(400).json({ error: 'Description is required.' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please provide a valid date (YYYY-MM-DD).' });
    }

    db.prepare(`
      UPDATE transactions
      SET type = ?, description = ?, amount = ?, category = ?, payment_method = ?, date = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `).run(type, description, amount, category, paymentMethod, date, notes, req.params.id, req.userId);

    const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
    return res.json({ transaction: mapTransaction(updated) });
  } catch (err) {
    console.error('Update transaction error:', err);
    return res.status(500).json({ error: 'Failed to update transaction.' });
  }
});

app.delete('/api/transactions/:id', requireAuth, (req, res) => {
  const info = db
    .prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Transaction not found.' });
  }
  return res.json({ success: true });
});

// --- Budgets Routes ---
app.get('/api/budgets', requireAuth, (req, res) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : getCurrentMonth();

    const rows = db
      .prepare(`
        SELECT
          b.id,
          b.category,
          b.limit_amount,
          b.month,
          COALESCE(c.color, '#6366f1') AS color,
          COALESCE((
            SELECT SUM(t.amount)
            FROM transactions t
            WHERE t.user_id = b.user_id
              AND t.type = 'expense'
              AND t.category = b.category
              AND substr(t.date, 1, 7) = b.month
          ), 0) AS spent
        FROM budgets b
        LEFT JOIN categories c
          ON c.user_id = b.user_id AND c.name = b.category AND c.type = 'expense'
        WHERE b.user_id = ? AND b.month = ?
        ORDER BY b.category
      `)
      .all(req.userId, month);

    return res.json({
      month,
      budgets: rows.map((r) => ({
        id: r.id,
        category: r.category,
        limitAmount: Number(r.limit_amount),
        spent: Number(r.spent),
        remaining: Number(r.limit_amount) - Number(r.spent),
        percentage: Math.round((Number(r.spent) / Number(r.limit_amount)) * 100),
        month: r.month,
        color: r.color,
      })),
    });
  } catch (err) {
    console.error('Get budgets error:', err);
    return res.status(500).json({ error: 'Failed to load budgets.' });
  }
});

app.put('/api/budgets', requireAuth, (req, res) => {
  try {
    const category = String(req.body?.category || '').trim();
    const limitAmount = Number(req.body?.limitAmount);
    const month = /^\d{4}-\d{2}$/.test(req.body?.month || '') ? req.body.month : getCurrentMonth();

    if (!category) {
      return res.status(400).json({ error: 'Category is required.' });
    }
    if (!Number.isFinite(limitAmount) || limitAmount <= 0) {
      return res.status(400).json({ error: 'Budget limit must be greater than 0.' });
    }

    const existing = db
      .prepare('SELECT id FROM budgets WHERE user_id = ? AND category = ? AND month = ?')
      .get(req.userId, category, month);

    let id;
    if (existing) {
      id = existing.id;
      db.prepare('UPDATE budgets SET limit_amount = ? WHERE id = ? AND user_id = ?').run(
        limitAmount,
        id,
        req.userId
      );
    } else {
      id = uuidv4();
      db.prepare(
        'INSERT INTO budgets (id, user_id, category, limit_amount, month) VALUES (?, ?, ?, ?, ?)'
      ).run(id, req.userId, category, limitAmount, month);
    }

    return res.json({ budget: { id, category, limitAmount, month } });
  } catch (err) {
    console.error('Save budget error:', err);
    return res.status(500).json({ error: 'Failed to save budget.' });
  }
});

app.delete('/api/budgets/:id', requireAuth, (req, res) => {
  const info = db
    .prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Budget not found.' });
  }
  return res.json({ success: true });
});

// --- Serve Production Build (if dist exists) ---
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Expense Tracker API server running on http://localhost:${PORT}`);
});
