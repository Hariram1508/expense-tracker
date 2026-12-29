import { useState } from 'react';
import {
  Search,
  Download,
  Plus,
  Pencil,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/format';

export default function TransactionsView({
  transactions,
  categories,
  filters,
  onFiltersChange,
  onAddClick,
  onEditTransaction,
  onDeleteTransaction,
  onExportCsv,
  currency,
  loading,
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportCsv();
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    onFiltersChange({
      search: '',
      type: 'all',
      category: 'all',
      sort: 'date_desc',
    });
  };

  const uniqueCategoryNames = Array.from(new Set(categories.map((c) => c.name))).sort();

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="transactions-view">
      <div className="card filter-card">
        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search description, category, notes..."
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            />
          </div>

          <select
            value={filters.type}
            onChange={(e) => onFiltersChange({ ...filters, type: e.target.value })}
            aria-label="Filter by type"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses Only</option>
            <option value="income">Income Only</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {uniqueCategoryNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={filters.sort}
            onChange={(e) => onFiltersChange({ ...filters, sort: e.target.value })}
            aria-label="Sort transactions"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>

          <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExport}
            disabled={exporting || transactions.length === 0}
          >
            <Download size={14} /> {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        <div className="filter-summary">
          <span>
            Showing <strong>{transactions.length}</strong> records
          </span>
          <span className="text-green">
            Income: <strong>{formatCurrency(totalIncome, currency)}</strong>
          </span>
          <span className="text-red">
            Expense: <strong>{formatCurrency(totalExpense, currency)}</strong>
          </span>
        </div>
      </div>

      <div className="card table-card">
        {loading ? (
          <div className="empty-state">Loading transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <p>No matching transactions found for this period.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddClick}>
              <Plus size={14} /> Add Transaction
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="nowrap">{formatDate(tx.date)}</td>
                    <td>
                      <div className="table-desc">
                        <span className={`dot-type ${tx.type}`}>
                          {tx.type === 'income' ? (
                            <ArrowDownLeft size={13} />
                          ) : (
                            <ArrowUpRight size={13} />
                          )}
                        </span>
                        <div>
                          <strong>{tx.description}</strong>
                          {tx.notes && <small className="tx-notes">{tx.notes}</small>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="chip">{tx.category}</span>
                    </td>
                    <td className="muted">{tx.paymentMethod}</td>
                    <td className={`text-right nowrap amount-cell ${tx.type}`}>
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="text-right nowrap">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
