import React from 'react';
import { ExpensePieChart } from './ExpensePieChart';
import { formatIDR } from '../utils';
import { format } from 'date-fns';

export function Dashboard({ transactions, allSavings, selectedMonth, categoryBudgets, categories = [] }) {
  const currentSavings = allSavings[selectedMonth] || 0;
  const totalAllSavings = Object.values(allSavings || {}).reduce((sum, val) => sum + val, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

  // Aggregate expenses per category
  const expensesByCategory = transactions.reduce((acc, curr) => {
    if (curr.type === 'expense') {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    }
    return acc;
  }, {});

  const formattedMonth = selectedMonth ? format(new Date(selectedMonth + '-01'), 'MMMM yyyy') : '';

  return (
    <div className="glass-panel animate-slide-up" style={{ animationDelay: '0.2s' }}>
      <h2 style={{ marginBottom: '24px', margin: 0 }}>Overview for {formattedMonth}</h2>
      
      <div className="grid grid-cols-3 gap-4" style={{ marginBottom: '32px' }}>
        <div className="glass-card" style={{ background: 'rgba(225, 29, 72, 0.05)', borderColor: 'rgba(225, 29, 72, 0.1)' }}>
          <p className="text-danger" style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '4px' }}>Total Expense</p>
          <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{formatIDR(totalExpense)}</h3>
        </div>
        <div className="glass-card" style={{ background: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.1)' }}>
          <p className="text-success" style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '4px' }}>Logged Savings</p>
          <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{formatIDR(currentSavings)}</h3>
        </div>
        <div className="glass-card" style={{ background: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.1)' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '4px', color: '#3b82f6' }}>Total Tabungan</p>
          <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{formatIDR(totalAllSavings)}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8" style={{ marginBottom: '32px' }}>
        <div>
           <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Expenses Distribution</h3>
           <ExpensePieChart transactions={transactions} />
        </div>
      </div>

      {/* Category Budget Reports */}
      <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Budget vs Spending</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {categories.map(category => {
          const budget = categoryBudgets[category] || 0;
          const spent = expensesByCategory[category] || 0;
          
          if (budget === 0 && spent === 0) return null; // Hide if no activity or budget
          
          const percentage = budget > 0 ? (spent / budget) * 100 : (spent > 0 ? 100 : 0);
          const isOverBudget = spent > budget && budget > 0;
          const remaining = budget - spent;

          return (
            <div key={category} className="glass-card" style={{ padding: '12px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{category}</span>
                <span style={{ fontSize: '0.85rem', color: isOverBudget ? 'var(--danger)' : 'var(--text-secondary)' }}>
                  {budget > 0 
                    ? `${formatIDR(spent)} / ${formatIDR(budget)}` 
                    : `${formatIDR(spent)} (No Budget Set)`}
                </span>
              </div>
              
              {budget > 0 && (
                <>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(0,0,0,0.05)', borderRadius: '3px', overflow: 'hidden', marginBottom: '6px' }}>
                    <div 
                      style={{ 
                        height: '100%', 
                        width: `${Math.min(percentage, 100)}%`, 
                        background: percentage > 100 ? 'var(--danger)' : percentage > 85 ? 'var(--warning)' : 'var(--success)',
                        transition: 'width 0.5s ease'
                      }} 
                    />
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isOverBudget ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {isOverBudget ? `Over limit by ${formatIDR(Math.abs(remaining))}` : `${formatIDR(remaining)} left`}
                  </div>
                </>
              )}
            </div>
          );
        })}
        {Object.keys(categoryBudgets).length === 0 && Object.keys(expensesByCategory).length === 0 && (
          <p className="text-muted" style={{ fontSize: '0.9rem', textAlign: 'center', padding: '1rem 0' }}>No budget limits or expenses recorded yet.</p>
        )}
      </div>
    </div>
  );
}
