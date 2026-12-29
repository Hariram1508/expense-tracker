import { useState } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle2, Target } from 'lucide-react';
import { formatCurrency, formatMonthLabel, CURRENCY_SYMBOLS } from '../utils/format';

export default function BudgetsView({
  budgets,
  categories,
  month,
  monthlyBudget,
  monthlyExpense,
  currency,
  onSaveBudget,
  onDeleteBudget,
  onUpdateMonthlyBudget,
}) {
  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const [selectedCategory, setSelectedCategory] = useState(
    expenseCategories[0]?.name || 'Food & Dining'
  );
  const [limitAmount, setLimitAmount] = useState('');
  const [overallInput, setOverallInput] = useState(String(monthlyBudget || 0));
  const [saving, setSaving] = useState(false);
  const [savingOverall, setSavingOverall] = useState(false);

  const overallPct = monthlyBudget > 0 ? Math.round((monthlyExpense / monthlyBudget) * 100) : 0;
  const overallStatus =
    overallPct >= 100 ? 'danger' : overallPct >= 80 ? 'warning' : 'healthy';

  const handleAddBudget = async (e) => {
    e.preventDefault();
    const numeric = parseFloat(limitAmount);
    if (!selectedCategory || !Number.isFinite(numeric) || numeric <= 0) return;
    setSaving(true);
    try {
      await onSaveBudget({ category: selectedCategory, limitAmount: numeric, month });
      setLimitAmount('');
    } finally {
      setSaving(false);
    }
  };

  const handleOverallSubmit = async (e) => {
    e.preventDefault();
    const numeric = parseFloat(overallInput);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    setSavingOverall(true);
    try {
      await onUpdateMonthlyBudget(numeric);
    } finally {
      setSavingOverall(false);
    }
  };

  return (
    <div className="budgets-view">
      {/* Overall Monthly Budget */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Overall Monthly Budget — {formatMonthLabel(month)}</h3>
            <p>Set your target total spending limit for each month</p>
          </div>
          <div className={`status-pill ${overallStatus}`}>
            {overallStatus === 'danger' ? (
              <>
                <AlertTriangle size={14} /> Over Budget
              </>
            ) : overallStatus === 'warning' ? (
              <>
                <AlertTriangle size={14} /> Approaching Limit
              </>
            ) : (
              <>
                <CheckCircle2 size={14} /> On Track
              </>
            )}
          </div>
        </div>

        <div className="overall-budget-stats">
          <div>
            <span className="muted">Spent</span>
            <strong className="big-num text-red">{formatCurrency(monthlyExpense, currency)}</strong>
          </div>
          <div>
            <span className="muted">Target Limit</span>
            <strong className="big-num">{formatCurrency(monthlyBudget, currency)}</strong>
          </div>
          <div>
            <span className="muted">Remaining</span>
            <strong className={`big-num ${monthlyBudget - monthlyExpense < 0 ? 'text-red' : 'text-green'}`}>
              {formatCurrency(monthlyBudget - monthlyExpense, currency)}
            </strong>
          </div>
        </div>

        <div className="progress-track lg">
          <div
            className={`progress-fill ${overallStatus}`}
            style={{ width: `${Math.min(overallPct, 100)}%` }}
          />
        </div>

        <form className="inline-form" onSubmit={handleOverallSubmit}>
          <label htmlFor="overall-budget-input">
            Update Monthly Limit ({CURRENCY_SYMBOLS[currency] || '₹'})
          </label>
          <input
            id="overall-budget-input"
            type="number"
            min="0"
            step="100"
            value={overallInput}
            onChange={(e) => setOverallInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={savingOverall}>
            {savingOverall ? 'Saving...' : 'Update Limit'}
          </button>
        </form>
      </div>

      {/* Add Category Budget */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Set Category Budget</h3>
            <p>Assign or update spending caps for specific categories in {formatMonthLabel(month)}</p>
          </div>
        </div>

        <form className="budget-add-form" onSubmit={handleAddBudget}>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Select category"
          >
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            step="50"
            placeholder={`Limit (${CURRENCY_SYMBOLS[currency] || '₹'})`}
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Plus size={16} /> {saving ? 'Saving...' : 'Save Budget'}
          </button>
        </form>
      </div>

      {/* Budget Cards Grid */}
      <div className="budget-grid">
        {budgets.length === 0 ? (
          <div className="card empty-state">
            <Target size={28} />
            <p>No category budgets set for {formatMonthLabel(month)} yet.</p>
          </div>
        ) : (
          budgets.map((b) => {
            const status =
              b.percentage >= 100 ? 'danger' : b.percentage >= 80 ? 'warning' : 'healthy';
            return (
              <div key={b.id} className="card budget-item-card">
                <div className="budget-item-top">
                  <div className="budget-cat-name">
                    <span className="legend-dot" style={{ backgroundColor: b.color }} />
                    <strong>{b.category}</strong>
                  </div>
                  <button
                    type="button"
                    className="icon-btn subtle danger"
                    title="Delete budget"
                    onClick={() => onDeleteBudget(b.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="budget-amounts">
                  <span>
                    <strong>{formatCurrency(b.spent, currency)}</strong> spent
                  </span>
                  <span className="muted">of {formatCurrency(b.limitAmount, currency)}</span>
                </div>

                <div className="progress-track">
                  <div
                    className={`progress-fill ${status}`}
                    style={{ width: `${Math.min(b.percentage, 100)}%` }}
                  />
                </div>

                <div className="budget-footer">
                  <span className={status === 'danger' ? 'text-red' : status === 'warning' ? 'text-amber' : 'text-green'}>
                    {b.percentage}% used
                  </span>
                  <span className="muted">
                    {b.remaining >= 0
                      ? `${formatCurrency(b.remaining, currency)} left`
                      : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
