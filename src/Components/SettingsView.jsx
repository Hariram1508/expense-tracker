import { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { CURRENCY_SYMBOLS } from '../utils/format';

const COLOR_PRESETS = ['#ef4444', '#f97316', '#eab308', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#ec4899'];

export default function SettingsView({
  user,
  categories,
  onUpdateProfile,
  onCreateCategory,
  onDeleteCategory,
}) {
  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [monthlyBudget, setMonthlyBudget] = useState(String(user?.monthlyBudget || 25000));
  const [savingProfile, setSavingProfile] = useState(false);

  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState('expense');
  const [catColor, setCatColor] = useState('#6366f1');
  const [addingCat, setAddingCat] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        name: name.trim(),
        currency,
        monthlyBudget: parseFloat(monthlyBudget) || 0,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setAddingCat(true);
    try {
      await onCreateCategory({ name: catName.trim(), type: catType, color: catColor });
      setCatName('');
    } finally {
      setAddingCat(false);
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  return (
    <div className="settings-view">
      {/* Profile Settings */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Profile & Preferences</h3>
            <p>Update your display name, currency format, and default monthly budget</p>
          </div>
        </div>

        <form className="settings-form" onSubmit={handleProfileSave}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="set-name">Full Name</label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="set-email">Email (Read-only)</label>
              <input id="set-email" type="email" value={user?.email || ''} disabled />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="set-currency">Currency</label>
              <select
                id="set-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="INR">INR (₹) — Indian Rupee</option>
                <option value="USD">USD ($) — US Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="set-budget">
                Default Monthly Budget ({CURRENCY_SYMBOLS[currency] || '₹'})
              </label>
              <input
                id="set-budget"
                type="number"
                min="0"
                step="100"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Custom Categories */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Manage Categories</h3>
            <p>Add custom categories for your expenses and income</p>
          </div>
        </div>

        <form className="category-add-form" onSubmit={handleAddCategory}>
          <input
            type="text"
            placeholder="New category name..."
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
          />
          <select value={catType} onChange={(e) => setCatType(e.target.value)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <div className="color-picker">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-swatch ${catColor === c ? 'active' : ''}`}
                style={{ backgroundColor: c }}
                onClick={() => setCatColor(c)}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={addingCat}>
            <Plus size={15} /> Add
          </button>
        </form>

        <div className="categories-columns">
          <div>
            <h4>Expense Categories ({expenseCategories.length})</h4>
            <div className="category-chip-list">
              {expenseCategories.map((c) => (
                <div key={c.id} className="category-pill">
                  <span className="legend-dot" style={{ backgroundColor: c.color }} />
                  <span>{c.name}</span>
                  <button
                    type="button"
                    className="pill-delete"
                    title="Delete category"
                    onClick={() => onDeleteCategory(c.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4>Income Categories ({incomeCategories.length})</h4>
            <div className="category-chip-list">
              {incomeCategories.map((c) => (
                <div key={c.id} className="category-pill">
                  <span className="legend-dot" style={{ backgroundColor: c.color }} />
                  <span>{c.name}</span>
                  <button
                    type="button"
                    className="pill-delete"
                    title="Delete category"
                    onClick={() => onDeleteCategory(c.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
