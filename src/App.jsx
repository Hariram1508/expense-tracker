import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import ExpenseList from './Components/ExpenseList'; // Corrected path to lowercase 'c'
import ExpenseForm from './Components/ExpenseForm';   // Corrected path to lowercase 'c'
import ExpenseChart from './Components/ExpenseChart'; // Corrected path to lowercase 'c'
import './App.css';

function App() {
  // --- All Logic Goes Here ---

  // State for the list of expenses
  const [expenses, setExpenses] = useState(() => {
    // Load expenses from local storage or use an empty array
    const savedExpenses = localStorage.getItem('expenses');
    return savedExpenses ? JSON.parse(savedExpenses) : [];
  });

  // State to manage which expense is being edited
  const [expenseToEdit, setExpenseToEdit] = useState(null);

  // Save expenses to local storage whenever they change
  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  // Function to add or update an expense
  const handleSaveExpense = (expenseData) => {
    if (expenseToEdit) {
      // Update existing expense
      setExpenses(
        expenses.map((exp) =>
          exp.id === expenseToEdit.id ? { ...exp, ...expenseData } : exp
        )
      );
      setExpenseToEdit(null); // Clear editing state
    } else {
      // Add new expense with a unique ID
      setExpenses([...expenses, { ...expenseData, id: uuidv4() }]);
    }
  };

  // Function to set an expense for editing
  const handleEditExpense = (id) => {
    const expense = expenses.find((exp) => exp.id === id);
    setExpenseToEdit(expense);
  };

  // Function to delete an expense
  const handleDeleteExpense = (id) => {
    setExpenses(expenses.filter((exp) => exp.id !== id));
  };
  
  // --- The Return Statement (JSX) Goes at the End ---
  return (
    <div className="app-container">
      <h1>Expense Tracker</h1>

      {/* Add the chart component here, it will only show if there are expenses */}
      {expenses.length > 0 && <ExpenseChart expenses={expenses} />}

      <div className="main-content">
        <div className="form-section">
          <ExpenseForm
            onSaveExpense={handleSaveExpense}
            expenseToEdit={expenseToEdit}
            key={expenseToEdit ? expenseToEdit.id : 'new'} // Re-mount form when editing
          />
        </div>
        <div className="list-section">
          <h2>Expenses</h2>
          <ExpenseList
            expenses={expenses}
            onEdit={handleEditExpense}
            onDelete={handleDeleteExpense}
          />
        </div>
      </div>
    </div>
  );
}

export default App;