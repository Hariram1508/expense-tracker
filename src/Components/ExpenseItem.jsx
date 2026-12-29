// src/components/ExpenseItem.jsx

function ExpenseItem({ expense, onEdit, onDelete }) {
  return (
    <li className="expense-item">
      <div className="expense-details">
        <div className="expense-description">{expense.description}</div>
        <div className="expense-date">{expense.date}</div>
      </div>
      <div className="expense-actions">
        <div className="expense-amount">${expense.amount.toFixed(2)}</div>
        <button onClick={() => onEdit(expense.id)} className="btn-edit">
          Edit
        </button>
        <button onClick={() => onDelete(expense.id)} className="btn-delete">
          Delete
        </button>
      </div>
    </li>
  );
}

export default ExpenseItem;