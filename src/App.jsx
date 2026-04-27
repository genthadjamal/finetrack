import React, { useState } from 'react';
import { useTransactions } from './hooks/useTransactions';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { Dashboard } from './components/Dashboard';
import { BudgetManager } from './components/BudgetManager';
import { SplitBillManager } from './components/SplitBillManager';
import { SavingsManager } from './components/SavingsManager';
import { Login } from './components/Login';
import { format } from 'date-fns';
import { LayoutDashboard, Target, Receipt, PiggyBank, Menu, X, LogOut } from 'lucide-react';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('finetrack_auth') === 'true';
  });

  const { 
    categories,
    addCategory,
    deleteCategory,
    transactions, 
    addTransaction, 
    deleteTransaction, 
    monthlySavings, 
    updateMonthlySavings,
    categoryBudgets, 
    updateCategoryBudget 
  } = useTransactions(isAuthenticated);


  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('finetrack_activeTab') || 'dashboard';
  }); // 'dashboard', 'budget', 'split-bill', 'savings'
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Filter transactions
  const filteredTransactions = transactions.filter(t => t.date.startsWith(selectedMonth));

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    localStorage.setItem('finetrack_activeTab', tab);
    setIsMobileMenuOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('finetrack_auth');
    localStorage.removeItem('finetrack_token');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <header className="header animate-fade-in" style={{ paddingBottom: '16px', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
            <button 
              className="mobile-hamburger" 
              style={{ marginTop: '6px' }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div>
              <h1 style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <span style={{ fontSize: '1.5em' }}>✦</span> FineTrack
              </h1>
              <p style={{ marginTop: '4px' }}>Your beautiful monthly financial companion.</p>
            </div>
          </div>
          
          <div>
            <input 
              type="month" 
              className="input-field" 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{ width: 'auto', background: '#fff' }}
            />
            <button 
              onClick={handleLogout}
              className="btn btn-outline"
              style={{ marginLeft: '12px', padding: '8px', color: 'var(--text-secondary)' }}
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={`tab-nav ${isMobileMenuOpen ? 'is-open' : ''}`}>
          <button 
            className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : ''}`}
            style={{ background: activeTab === 'dashboard' ? '' : 'transparent', color: activeTab === 'dashboard' ? '#fff' : 'var(--text-secondary)', boxShadow: activeTab === 'dashboard' ? '' : 'none' }}
            onClick={() => handleTabChange('dashboard')}
          >
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button 
            className={`btn ${activeTab === 'savings' ? 'btn-primary' : ''}`}
            style={{ background: activeTab === 'savings' ? '' : 'transparent', color: activeTab === 'savings' ? '#fff' : 'var(--text-secondary)', boxShadow: activeTab === 'savings' ? '' : 'none' }}
            onClick={() => handleTabChange('savings')}
          >
            <PiggyBank size={18} /> Savings
          </button>
          <button 
            className={`btn ${activeTab === 'budget' ? 'btn-primary' : ''}`}
            style={{ background: activeTab === 'budget' ? '' : 'transparent', color: activeTab === 'budget' ? '#fff' : 'var(--text-secondary)', boxShadow: activeTab === 'budget' ? '' : 'none' }}
            onClick={() => handleTabChange('budget')}
          >
            <Target size={18} /> Budget Planning
          </button>
          <button 
            className={`btn ${activeTab === 'split-bill' ? 'btn-primary' : ''}`}
            style={{ background: activeTab === 'split-bill' ? '' : 'transparent', color: activeTab === 'split-bill' ? '#fff' : 'var(--text-secondary)', boxShadow: activeTab === 'split-bill' ? '' : 'none' }}
            onClick={() => handleTabChange('split-bill')}
          >
            <Receipt size={18} /> Split Bill
          </button>
        </div>
      </header>

      {activeTab === 'dashboard' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <TransactionForm categories={categories} onAdd={addTransaction} />
          </div>
          <div className="md:col-span-2 space-y-6">
            <Dashboard 
              transactions={filteredTransactions} 
              allSavings={monthlySavings}
              updateSavings={updateMonthlySavings}
              selectedMonth={selectedMonth}
              categoryBudgets={categoryBudgets[selectedMonth] || {}}
              categories={categories}
            />
            <TransactionList transactions={filteredTransactions} onDelete={deleteTransaction} />
          </div>
        </div>
      ) : activeTab === 'split-bill' ? (
        <div className="grid grid-cols-1">
          <SplitBillManager />
        </div>
      ) : activeTab === 'savings' ? (
        <div className="grid grid-cols-1">
          <SavingsManager 
            allSavings={monthlySavings}
            updateSavings={updateMonthlySavings}
            selectedMonth={selectedMonth}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1">
          <BudgetManager 
            selectedMonth={selectedMonth}
            categories={categories}
            addCategory={addCategory}
            deleteCategory={deleteCategory}
            categoryBudgets={categoryBudgets[selectedMonth] || {}} 
            updateCategoryBudget={(category, amount) => updateCategoryBudget(selectedMonth, category, amount)} 
          />
        </div>
      )}
    </div>
  );
}

export default App;
