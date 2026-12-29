import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  Settings,
  LogOut,
  Plus,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { api } from './api/client';
import { getCurrentMonth, formatMonthLabel, shiftMonth } from './utils/format';
import AuthScreen from './Components/AuthScreen';
import DashboardView from './Components/DashboardView';
import TransactionsView from './Components/TransactionsView';
import BudgetsView from './Components/BudgetsView';
import SettingsView from './Components/SettingsView';
import TransactionModal from './Components/TransactionModal';
import './App.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const { user, loading: authLoading, isAuthenticated, logout, updateProfile } = useAuth();

  const [activeView, setActiveView] = useState('dashboard');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    category: 'all',
    sort: 'date_desc',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const loadCategories = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await api.getCategories();
      setCategories(data.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [isAuthenticated, showToast]);

  const loadSummaryAndBudgets = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [summaryRes, budgetsRes] = await Promise.all([
        api.getSummary(selectedMonth),
        api.getBudgets(selectedMonth),
      ]);
      setSummary(summaryRes);
      setBudgets(budgetsRes.budgets || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [isAuthenticated, selectedMonth, showToast]);

  const loadTransactions = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingData(true);
    try {
      const params = {
        month: selectedMonth,
        sort: filters.sort,
        type: filters.type,
        category: filters.category,
        search: filters.search,
        limit: 200,
      };
      const data = await api.getTransactions(params);
      setTransactions(data.transactions || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, selectedMonth, filters, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadCategories();
    }
  }, [isAuthenticated, loadCategories]);

  useEffect(() => {
    if (isAuthenticated) {
      loadSummaryAndBudgets();
    }
  }, [isAuthenticated, loadSummaryAndBudgets]);

  useEffect(() => {
    if (isAuthenticated) {
      loadTransactions();
    }
  }, [isAuthenticated, loadTransactions]);

  const refreshAll = async () => {
    await Promise.all([loadSummaryAndBudgets(), loadTransactions()]);
  };

  const handleOpenAdd = () => {
    setTxToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx) => {
    setTxToEdit(tx);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (payload) => {
    if (txToEdit) {
      await api.updateTransaction(txToEdit.id, payload);
      showToast('Transaction updated');
    } else {
      await api.createTransaction(payload);
      showToast('Transaction added');
    }
    await refreshAll();
  };

  const handleDeleteTransaction = async (tx) => {
    if (!window.confirm(`Delete "${tx.description}"?`)) return;
    try {
      await api.deleteTransaction(tx.id);
      showToast('Transaction deleted');
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      await api.exportCsv({
        month: selectedMonth,
        type: filters.type,
        category: filters.category,
        search: filters.search,
        sort: filters.sort,
      });
      showToast('CSV exported successfully');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveBudget = async (payload) => {
    try {
      await api.saveBudget(payload);
      showToast('Category budget saved');
      await loadSummaryAndBudgets();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteBudget = async (id) => {
    try {
      await api.deleteBudget(id);
      showToast('Budget removed');
      await loadSummaryAndBudgets();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateMonthlyBudget = async (amount) => {
    try {
      await updateProfile({ monthlyBudget: amount });
      showToast('Monthly budget limit updated');
      await loadSummaryAndBudgets();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateProfile = async (payload) => {
    try {
      await updateProfile(payload);
      showToast('Profile settings saved');
      await loadSummaryAndBudgets();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (payload) => {
    try {
      await api.createCategory(payload);
      showToast('Category added');
      await loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.deleteCategory(id);
      showToast('Category deleted');
      await loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="splash-loader">
        <div className="spinner" />
        <p>Loading SpendWise...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const currency = user?.currency || 'INR';
  const currentTitle = NAV_ITEMS.find((n) => n.id === activeView)?.label || 'Dashboard';

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon sm">
            <Wallet size={20} />
          </div>
          <span>SpendWise</span>
          <button
            type="button"
            className="icon-btn mobile-close"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${activeView === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-mini">
            <div className="avatar">{(user?.name || 'U').charAt(0).toUpperCase()}</div>
            <div className="user-mini-info">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-block logout-btn" onClick={logout}>
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Main Area */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <div>
              <h1 className="page-title">{currentTitle}</h1>
            </div>
          </div>

          <div className="topbar-right">
            {activeView !== 'settings' && (
              <div className="month-switcher">
                <button
                  type="button"
                  className="icon-btn subtle"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="month-label">{formatMonthLabel(selectedMonth)}</span>
                <button
                  type="button"
                  className="icon-btn subtle"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} />
              <span className="hide-mobile">Add Transaction</span>
            </button>
          </div>
        </header>

        <main className="page-content">
          {activeView === 'dashboard' && (
            <DashboardView
              summary={summary}
              recentTransactions={transactions.slice(0, 7)}
              currency={currency}
              onAddClick={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={handleDeleteTransaction}
              onViewAllClick={() => setActiveView('transactions')}
            />
          )}

          {activeView === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              categories={categories}
              filters={filters}
              onFiltersChange={setFilters}
              onAddClick={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={handleDeleteTransaction}
              onExportCsv={handleExportCsv}
              currency={currency}
              loading={loadingData}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              categories={categories}
              month={selectedMonth}
              monthlyBudget={user?.monthlyBudget || 0}
              monthlyExpense={summary?.monthlyExpense || 0}
              currency={currency}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={handleDeleteBudget}
              onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              user={user}
              categories={categories}
              onUpdateProfile={handleUpdateProfile}
              onCreateCategory={handleCreateCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}
        </main>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
        categories={categories}
        transactionToEdit={txToEdit}
        currency={currency}
      />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
