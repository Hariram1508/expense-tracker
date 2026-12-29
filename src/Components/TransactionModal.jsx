import { useState, useEffect, useMemo } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { getTodayDate, CURRENCY_SYMBOLS } from '../utils/format';

const PAYMENT_METHODS = ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Net Banking', 'Wallet'];

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  categories,
  transactionToEdit,
  currency = 'INR',
}) {
  const [type, setType] = useState('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [date, setDate] = useState(getTodayDate());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (transactionToEdit) {
      setType(transactionToEdit.type);
      setDescription(transactionToEdit.description);
      setAmount(String(transactionToEdit.amount));
      setCategory(transactionToEdit.category);
      setPaymentMethod(transactionToEdit.paymentMethod || 'UPI');
      setDate(transactionToEdit.date);
      setNotes(transactionToEdit.notes || '');
    } else {
      setType('expense');
      setDescription('');
      setAmount('');
      const firstExpenseCat = categories.find((c) => c.type === 'expense');
      setCategory(firstExpenseCat ? firstExpenseCat.name : 'Other');
      setPaymentMethod('UPI');
      setDate(getTodayDate());
      setNotes('');
    }
  }, [isOpen, transactionToEdit, categories]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const matching = categories.filter((c) => c.type === nextType);
    if (matching.length > 0 && !matching.some((c) => c.name === category)) {
      setCategory(matching[0].name);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = parseFloat(amount);
    if (!description.trim()) {
      setError('Please enter a description.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please choose a date.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type,
        description: description.trim(),
        amount: numericAmount,
        category: category || (type === 'income' ? 'Salary' : 'Other'),
        paymentMethod,
        date,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{transactionToEdit ? 'Edit Transaction' : 'Add Transaction'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="type-toggle">
          <button
            type="button"
            className={`type-pill expense ${type === 'expense' ? 'active' : ''}`}
            onClick={() => handleTypeChange('expense')}
          >
            <ArrowUpRight size={16} />
            Expense
          </button>
          <button
            type="button"
            className={`type-pill income ${type === 'income' ? 'active' : ''}`}
            onClick={() => handleTypeChange('income')}
          >
            <ArrowDownLeft size={16} />
            Income
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="tx-desc">Description</label>
            <input
              id="tx-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={type === 'expense' ? 'e.g., Swiggy Lunch' : 'e.g., Monthly Salary'}
              autoFocus
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tx-amount">Amount ({CURRENCY_SYMBOLS[currency] || '₹'})</label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="tx-date">Date</label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tx-category">Category</label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {filteredCategories.length === 0 ? (
                  <option value="Other">Other</option>
                ) : (
                  filteredCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tx-payment">Payment Method</label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tx-notes">Notes (optional)</label>
            <textarea
              id="tx-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any extra details..."
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? 'Saving...'
                : transactionToEdit
                ? 'Update Transaction'
                : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
