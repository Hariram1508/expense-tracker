# SpendWise — Full-Stack Expense Tracker

A complete full-stack personal finance and expense tracking web application built with **React 19 + Vite**, **Express 5**, **SQLite (`node:sqlite`)**, **JWT Authentication**, and **Chart.js**.

## Features

- **User Authentication**: Sign up, sign in, salted password hashing (`crypto.scryptSync`), JWT session tokens, and strict per-user data isolation.
- **One-Click Demo Account**: Pre-loaded with 6 months of realistic transactions & budgets (`demo@expensetracker.app` / `Demo@1234`).
- **Dashboard & Analytics**: KPI summary cards (All-Time Net Balance, Monthly Income, Monthly Expense, Monthly Budget %), 6-month Income vs Expense bar chart, and Category Spending doughnut chart.
- **Full Transactions CRUD**: Add, edit, and delete both **Income** and **Expense** entries with category, payment method, date, and notes.
- **Search, Filters & Sorting**: Filter by type, category, month, or search query; sort by date or amount.
- **CSV Export**: Export filtered transactions directly to CSV from the backend.
- **Budgets**: Set an overall monthly budget plus per-category limits with live color-coded progress bars (On Track / Approaching Limit / Over Budget).
- **Settings & Custom Categories**: Update profile name, preferred currency (`INR ₹`, `USD $`, `EUR €`, `GBP £`), monthly budget, and create/delete custom categories.

## Tech Stack

- **Frontend**: React 19, Vite 7, Chart.js (`react-chartjs-2`), Lucide Icons
- **Backend**: Node.js 22+, Express 5, `jsonwebtoken`, `dotenv`, `cors`
- **Database**: SQLite via Node.js built-in `node:sqlite` (zero native C++ build setup required)

## Getting Started

### Prerequisites
- Node.js **22+** (for built-in `node:sqlite` support)

### 1. Install dependencies
```bash
npm install
```

### 2. Run in development (API + Frontend together)
```bash
npm run dev:all
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000` (proxied automatically via `/api`)

### 3. Production build & run (Single Server)
```bash
npm run build
npm start
```
Express serves both `/api/*` and the built React app from `dist/` at `http://localhost:5000`.

### 4. Environment Variables (Optional)
Copy `.env.example` to `.env` and customize `JWT_SECRET`, `PORT`, and `DATABASE_PATH`.

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server & DB health check |
| `POST` | `/api/auth/register` | Create new user account |
| `POST` | `/api/auth/login` | Log in & receive JWT |
| `GET` | `/api/auth/me` | Get authenticated user profile |
| `PATCH` | `/api/auth/me` | Update profile, currency & monthly budget |
| `GET` | `/api/transactions` | List transactions (filters, search, sort) |
| `GET` | `/api/transactions/summary` | Monthly KPIs, category breakdown & 6-month trend |
| `GET` | `/api/transactions/export` | Download filtered transactions as CSV |
| `POST` | `/api/transactions` | Create transaction |
| `PUT` | `/api/transactions/:id` | Update transaction |
| `DELETE` | `/api/transactions/:id` | Delete transaction |
| `GET` | `/api/categories` | List user categories |
| `POST` | `/api/categories` | Create custom category |
| `DELETE` | `/api/categories/:id` | Delete custom category |
| `GET` | `/api/budgets` | Get category budgets with live spent totals |
| `PUT` | `/api/budgets` | Create or update category budget |
| `DELETE` | `/api/budgets/:id` | Delete category budget |
