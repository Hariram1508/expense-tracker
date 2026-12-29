import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import { db, initDatabase, seedDefaultCategoriesForUser } from './db.js';
import { hashPassword } from './auth.js';

export function seedDemoAccount() {
  initDatabase();

  const demoEmail = 'demo@expensetracker.app';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail);

  let userId;
  if (existing) {
    userId = existing.id;
    const countRow = db
      .prepare('SELECT COUNT(*) as count FROM transactions WHERE user_id = ?')
      .get(userId);
    if (countRow.count > 0) {
      return { seeded: false, email: demoEmail, userId };
    }
  } else {
    userId = uuidv4();
    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, currency, monthly_budget)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, 'Hari (Demo)', demoEmail, hashPassword('Demo@1234'), 'INR', 45000);
  }

  seedDefaultCategoriesForUser(userId, uuidv4);

  const now = new Date();
  const ym = (offsetMonths) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  };

  const sampleTransactions = [
    // Current month
    { type: 'income', description: 'Monthly Salary', amount: 75000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(0)}-01`, notes: 'Main company payroll' },
    { type: 'income', description: 'Freelance UI Project', amount: 12000, category: 'Freelance', payment_method: 'UPI', date: `${ym(0)}-06`, notes: 'Landing page redesign' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(0)}-02`, notes: 'Monthly house rent' },
    { type: 'expense', description: 'Supermarket Groceries', amount: 4200, category: 'Groceries', payment_method: 'Card', date: `${ym(0)}-04`, notes: 'Vegetables, milk & essentials' },
    { type: 'expense', description: 'Electricity & Fiber Bill', amount: 2350, category: 'Bills & Utilities', payment_method: 'UPI', date: `${ym(0)}-05`, notes: 'TNEB + Broadband' },
    { type: 'expense', description: 'Swiggy Dinner with Friends', amount: 1180, category: 'Food & Dining', payment_method: 'UPI', date: `${ym(0)}-08`, notes: 'Weekend biryani order' },
    { type: 'expense', description: 'Fuel & Metro Pass', amount: 2100, category: 'Transport', payment_method: 'Card', date: `${ym(0)}-10`, notes: 'Petrol + metro recharge' },
    { type: 'expense', description: 'Running Shoes', amount: 3499, category: 'Shopping', payment_method: 'Card', date: `${ym(0)}-12`, notes: 'Decathlon purchase' },
    { type: 'expense', description: 'Movie Tickets & Snacks', amount: 780, category: 'Entertainment', payment_method: 'UPI', date: `${ym(0)}-14`, notes: 'IMAX weekend show' },
    { type: 'expense', description: 'Health Checkup & Vitamins', amount: 1450, category: 'Health', payment_method: 'UPI', date: `${ym(0)}-15`, notes: 'Pharmacy & lab test' },
    // Previous month
    { type: 'income', description: 'Monthly Salary', amount: 75000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(-1)}-01`, notes: '' },
    { type: 'income', description: 'Dividend Payout', amount: 3200, category: 'Investments', payment_method: 'Bank Transfer', date: `${ym(-1)}-18`, notes: 'Index fund dividend' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(-1)}-02`, notes: '' },
    { type: 'expense', description: 'Monthly Groceries', amount: 5100, category: 'Groceries', payment_method: 'UPI', date: `${ym(-1)}-07`, notes: '' },
    { type: 'expense', description: 'Dining Out & Coffee', amount: 2900, category: 'Food & Dining', payment_method: 'Card', date: `${ym(-1)}-13`, notes: '' },
    { type: 'expense', description: 'Bills & Mobile Recharge', amount: 2600, category: 'Bills & Utilities', payment_method: 'UPI', date: `${ym(-1)}-09`, notes: '' },
    { type: 'expense', description: 'Online Course Subscription', amount: 1999, category: 'Education', payment_method: 'Card', date: `${ym(-1)}-20`, notes: 'Full-stack React course' },
    { type: 'expense', description: 'Cab & Petrol', amount: 2800, category: 'Transport', payment_method: 'UPI', date: `${ym(-1)}-22`, notes: '' },
    // 2 months ago
    { type: 'income', description: 'Monthly Salary', amount: 72000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(-2)}-01`, notes: '' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(-2)}-02`, notes: '' },
    { type: 'expense', description: 'Groceries', amount: 4600, category: 'Groceries', payment_method: 'UPI', date: `${ym(-2)}-08`, notes: '' },
    { type: 'expense', description: 'Shopping & Clothing', amount: 6200, category: 'Shopping', payment_method: 'Card', date: `${ym(-2)}-14`, notes: 'Festival shopping' },
    { type: 'expense', description: 'Utilities & Internet', amount: 2450, category: 'Bills & Utilities', payment_method: 'UPI', date: `${ym(-2)}-11`, notes: '' },
    { type: 'expense', description: 'Restaurants', amount: 2250, category: 'Food & Dining', payment_method: 'UPI', date: `${ym(-2)}-21`, notes: '' },
    // 3 months ago
    { type: 'income', description: 'Monthly Salary', amount: 72000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(-3)}-01`, notes: '' },
    { type: 'income', description: 'Performance Bonus', amount: 15000, category: 'Bonus', payment_method: 'Bank Transfer', date: `${ym(-3)}-15`, notes: 'Quarterly bonus' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(-3)}-02`, notes: '' },
    { type: 'expense', description: 'Groceries & Supplies', amount: 4900, category: 'Groceries', payment_method: 'UPI', date: `${ym(-3)}-09`, notes: '' },
    { type: 'expense', description: 'Transport & Travel', amount: 5400, category: 'Transport', payment_method: 'Card', date: `${ym(-3)}-19`, notes: 'Weekend trip' },
    { type: 'expense', description: 'Food & Dining', amount: 3100, category: 'Food & Dining', payment_method: 'UPI', date: `${ym(-3)}-23`, notes: '' },
    // 4 months ago
    { type: 'income', description: 'Monthly Salary', amount: 70000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(-4)}-01`, notes: '' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(-4)}-02`, notes: '' },
    { type: 'expense', description: 'Groceries', amount: 4400, category: 'Groceries', payment_method: 'UPI', date: `${ym(-4)}-10`, notes: '' },
    { type: 'expense', description: 'Bills & Utilities', amount: 2200, category: 'Bills & Utilities', payment_method: 'UPI', date: `${ym(-4)}-11`, notes: '' },
    { type: 'expense', description: 'Entertainment', amount: 1600, category: 'Entertainment', payment_method: 'Card', date: `${ym(-4)}-16`, notes: '' },
    // 5 months ago
    { type: 'income', description: 'Monthly Salary', amount: 70000, category: 'Salary', payment_method: 'Bank Transfer', date: `${ym(-5)}-01`, notes: '' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', date: `${ym(-5)}-02`, notes: '' },
    { type: 'expense', description: 'Groceries', amount: 4100, category: 'Groceries', payment_method: 'UPI', date: `${ym(-5)}-06`, notes: '' },
    { type: 'expense', description: 'Transport', amount: 2500, category: 'Transport', payment_method: 'UPI', date: `${ym(-5)}-14`, notes: '' },
    { type: 'expense', description: 'Food & Dining', amount: 2700, category: 'Food & Dining', payment_method: 'UPI', date: `${ym(-5)}-20`, notes: '' },
  ];

  const insertTx = db.prepare(`
    INSERT INTO transactions (id, user_id, type, description, amount, category, payment_method, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const tx of sampleTransactions) {
    insertTx.run(
      uuidv4(),
      userId,
      tx.type,
      tx.description,
      tx.amount,
      tx.category,
      tx.payment_method,
      tx.date,
      tx.notes
    );
  }

  const currentMonth = ym(0);
  const sampleBudgets = [
    { category: 'Food & Dining', limit_amount: 4000 },
    { category: 'Groceries', limit_amount: 6000 },
    { category: 'Transport', limit_amount: 3000 },
    { category: 'Shopping', limit_amount: 3000 },
    { category: 'Bills & Utilities', limit_amount: 3500 },
    { category: 'Entertainment', limit_amount: 1500 },
    { category: 'Rent', limit_amount: 16000 },
  ];

  const insertBudget = db.prepare(`
    INSERT OR REPLACE INTO budgets (id, user_id, category, limit_amount, month)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const b of sampleBudgets) {
    insertBudget.run(uuidv4(), userId, b.category, b.limit_amount, currentMonth);
  }

  const nextMonthDate = `${ym(1)}-01`;
  const nextMonthRent = `${ym(1)}-02`;
  const nextMonthFiber = `${ym(1)}-05`;
  const sampleRecurring = [
    { type: 'income', description: 'Monthly Salary', amount: 75000, category: 'Salary', payment_method: 'Bank Transfer', frequency: 'monthly', next_due_date: nextMonthDate, notes: 'Auto payroll credit' },
    { type: 'expense', description: 'Apartment Rent', amount: 16000, category: 'Rent', payment_method: 'Bank Transfer', frequency: 'monthly', next_due_date: nextMonthRent, notes: 'Monthly house rent' },
    { type: 'expense', description: 'Fiber Internet & Streaming', amount: 1199, category: 'Bills & Utilities', payment_method: 'UPI', frequency: 'monthly', next_due_date: nextMonthFiber, notes: 'Broadband + OTT bundle' },
  ];

  const insertRecurring = db.prepare(`
    INSERT INTO recurring_rules (id, user_id, type, description, amount, category, payment_method, frequency, next_due_date, notes, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const r of sampleRecurring) {
    insertRecurring.run(
      uuidv4(),
      userId,
      r.type,
      r.description,
      r.amount,
      r.category,
      r.payment_method,
      r.frequency,
      r.next_due_date,
      r.notes
    );
  }

  return { seeded: true, email: demoEmail, userId };
}

// Allow running directly via `node --experimental-sqlite server/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const result = seedDemoAccount();
  console.log(result.seeded ? `Seeded demo account: ${result.email}` : `Demo account already seeded: ${result.email}`);
}
