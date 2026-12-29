import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Target,
  ArrowUpRight,
  ArrowDownLeft,
  Pencil,
  Trash2,
  Plus,
} from 'lucide-react';
import { formatCurrency, formatDate, formatShortMonth } from '../utils/format';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export default function DashboardView({
  summary,
  recentTransactions,
  currency,
  onAddClick,
  onEditTransaction,
  onDeleteTransaction,
  onViewAllClick,
}) {
  const budgetPct = Math.min(summary?.budgetUsedPct || 0, 100);
  const actualBudgetPct = summary?.budgetUsedPct || 0;
  const budgetStatus =
    actualBudgetPct >= 100 ? 'danger' : actualBudgetPct >= 80 ? 'warning' : 'healthy';

  const trendLabels = (summary?.monthlyTrend || []).map((t) => formatShortMonth(t.month));
  const barData = {
    labels: trendLabels,
    datasets: [
      {
        label: 'Income',
        data: (summary?.monthlyTrend || []).map((t) => t.income),
        backgroundColor: 'rgba(16, 185, 129, 0.85)',
        borderRadius: 6,
        maxBarThickness: 28,
      },
      {
        label: 'Expense',
        data: (summary?.monthlyTrend || []).map((t) => t.expense),
        backgroundColor: 'rgba(239, 68, 68, 0.85)',
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { family: 'Inter' } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y, currency)}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(148, 163, 184, 0.15)' },
        ticks: {
          callback: (val) => formatCurrency(val, currency),
        },
      },
    },
  };

  const categoryBreakdown = summary?.categoryBreakdown || [];
  const doughnutData = {
    labels: categoryBreakdown.map((c) => c.category),
    datasets: [
      {
        data: categoryBreakdown.map((c) => c.total),
        backgroundColor: categoryBreakdown.map((c) => c.color),
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed, currency)}`,
        },
      },
    },
  };

  return (
    <div className="dashboard-view">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card balance">
          <div className="kpi-top">
            <span className="kpi-label">Net Balance (All-Time)</span>
            <div className="kpi-icon indigo"><Wallet size={18} /></div>
          </div>
          <div className="kpi-value">{formatCurrency(summary?.netBalance || 0, currency)}</div>
          <div className="kpi-foot">
            Savings rate this month: <strong>{summary?.savingsRate ?? 0}%</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly Income</span>
            <div className="kpi-icon green"><TrendingUp size={18} /></div>
          </div>
          <div className="kpi-value text-green">
            {formatCurrency(summary?.monthlyIncome || 0, currency)}
          </div>
          <div className="kpi-foot">
            Monthly net: <strong>{formatCurrency(summary?.monthlySavings || 0, currency)}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly Expense</span>
            <div className="kpi-icon red"><TrendingDown size={18} /></div>
          </div>
          <div className="kpi-value text-red">
            {formatCurrency(summary?.monthlyExpense || 0, currency)}
          </div>
          <div className="kpi-foot">
            <strong>{summary?.transactionCount || 0}</strong> transactions this month
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly Budget Used</span>
            <div className={`kpi-icon ${budgetStatus === 'danger' ? 'red' : budgetStatus === 'warning' ? 'amber' : 'indigo'}`}>
              <Target size={18} />
            </div>
          </div>
          <div className="kpi-value">{actualBudgetPct}%</div>
          <div className="progress-track">
            <div
              className={`progress-fill ${budgetStatus}`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          <div className="kpi-foot">
            Limit: <strong>{formatCurrency(summary?.monthlyBudget || 0, currency)}</strong>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3>Income vs Expense</h3>
              <p>Last 6 months overview</p>
            </div>
          </div>
          <div className="chart-box">
            <Bar data={barData} options={barOptions} />
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3>Spending by Category</h3>
              <p>Expense breakdown this month</p>
            </div>
          </div>
          {categoryBreakdown.length === 0 ? (
            <div className="empty-state compact">
              <p>No expenses recorded for this month yet.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onAddClick}>
                <Plus size={14} /> Add Expense
              </button>
            </div>
          ) : (
            <div className="doughnut-layout">
              <div className="doughnut-box">
                <Doughnut data={doughnutData} options={doughnutOptions} />
              </div>
              <div className="category-legend">
                {categoryBreakdown.slice(0, 6).map((item) => {
                  const pct =
                    summary.monthlyExpense > 0
                      ? Math.round((item.total / summary.monthlyExpense) * 100)
                      : 0;
                  return (
                    <div key={item.category} className="legend-row">
                      <span className="legend-dot" style={{ backgroundColor: item.color }} />
                      <span className="legend-name">{item.category}</span>
                      <span className="legend-val">
                        {formatCurrency(item.total, currency)} <small>({pct}%)</small>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Recent Transactions</h3>
            <p>Latest activity for this month</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onViewAllClick}>
            View All →
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="empty-state compact">
            <p>No transactions found for this month.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddClick}>
              <Plus size={14} /> Add First Transaction
            </button>
          </div>
        ) : (
          <div className="tx-list">
            {recentTransactions.map((tx) => (
              <div key={tx.id} className="tx-row">
                <div className={`tx-badge-icon ${tx.type}`}>
                  {tx.type === 'income' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                </div>
                <div className="tx-info">
                  <div className="tx-title">{tx.description}</div>
                  <div className="tx-meta">
                    <span className="chip">{tx.category}</span>
                    <span>{tx.paymentMethod}</span>
                    <span>•</span>
                    <span>{formatDate(tx.date)}</span>
                  </div>
                </div>
                <div className={`tx-amount ${tx.type}`}>
                  {tx.type === 'income' ? '+' : '-'}
                  {formatCurrency(tx.amount, currency)}
                </div>
                <div className="tx-row-actions">
                  <button
                    type="button"
                    className="icon-btn subtle"
                    title="Edit"
                    onClick={() => onEditTransaction(tx)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn subtle danger"
                    title="Delete"
                    onClick={() => onDeleteTransaction(tx)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
