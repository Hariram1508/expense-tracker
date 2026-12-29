// src/components/ExpenseForm.jsx

import { useState, useEffect } from 'react';

function ExpenseForm({ onSaveExpense, expenseToEdit }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');

  // Pre-fill the form if an expense is being edited
  useEffect(() => {
    if (expenseToEdit) {
      setDescription(expenseToEdit.description);
      setAmount(expenseToEdit.amount);
      setDate(expenseToEdit.date);
    }
  }, [expenseToEdit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description || !amount || !date) {
      alert('Please fill out all fields.');
      return;
    }

    onSaveExpense({
      description,
      amount: parseFloat(amount),
      date,
    });

    // Clear the form
    setDescription('');
    setAmount('');
    setDate('');
  };

  return (
    <form onSubmit={handleSubmit} className="expense-form">
      <h3>{expenseToEdit ? 'Edit Expense' : 'Add New Expense'}</h3>
      <div className="form-control">
        <label>Description</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Coffee"
        />
      </div>
      <div className="form-control">
        <label>Amount ($)</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="e.g., 3.50"
        />
      </div>
      <div className="form-control">
        <label>Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <button type="submit" className="btn-save">
        {expenseToEdit ? 'Update Expense' : 'Add Expense'}
      </button>
    </form>
  );
}

export default ExpenseForm;