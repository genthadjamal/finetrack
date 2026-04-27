import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { API_BASE } from '../config';

const getHeaders = () => {
  const token = localStorage.getItem('finetrack_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

const INITIAL_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Other'
];

export function useTransactions(isAuthenticated = true) {
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [transactions, setTransactions] = useState([]);
  const [monthlySavings, setMonthlySavings] = useState({}); // { 'YYYY-MM': amount }
  const [categoryBudgets, setCategoryBudgets] = useState({});

  useEffect(() => {
    if (!isAuthenticated) return;

    // Fetch initial data from API
    async function loadData() {
      try {
        const headers = getHeaders();
        const [catsRes, transRes, savRes, budgRes] = await Promise.all([
          fetch(`${API_BASE}/api/categories`, { headers }).then(r => r.json()),
          fetch(`${API_BASE}/api/transactions`, { headers }).then(r => r.json()),
          fetch(`${API_BASE}/api/monthly-savings`, { headers }).then(r => r.json()),
          fetch(`${API_BASE}/api/category-budgets`, { headers }).then(r => r.json())
        ]);
        if (Array.isArray(catsRes) && catsRes.length > 0) setCategories(catsRes);
        if (Array.isArray(transRes)) setTransactions(transRes);
        if (savRes) setMonthlySavings(savRes);
        if (budgRes) setCategoryBudgets(budgRes);
      } catch (e) {
        console.error('Error fetching data from API:', e);
      }
    }
    loadData();

    // Listen for Server-Sent Events (e.g. from Telegram Bot insertion)
    const token = localStorage.getItem('finetrack_token');
    const sseStream = new EventSource(`${API_BASE}/api/events?token=${token}`);
    sseStream.onmessage = (event) => {
      if (event.data === 'refresh') {
        console.log('Real-time update triggered! Reloading data...');
        loadData();
      }
    };

    return () => {
      sseStream.close();
    };
  }, [isAuthenticated]);

  const addTransaction = async (transactionData) => {
    const newTransaction = {
      id: uuidv4(),
      amount: parseFloat(transactionData.amount),
      category: transactionData.category,
      date: transactionData.date, 
      notes: transactionData.notes || '', 
      type: transactionData.type || 'expense', 
      createdAt: new Date().toISOString()
    };
    
    // optimistically update UI
    setTransactions(prev => [newTransaction, ...prev]);
    
    try {
      await fetch(`${API_BASE}/api/transactions`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(newTransaction)
      });
    } catch (e) {
      console.error('Error saving transaction', e);
    }
  };

  const deleteTransaction = async (id) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    try {
      await fetch(`${API_BASE}/api/transactions/${id}`, { method: 'DELETE', headers: getHeaders() });
    } catch (e) {
      console.error('Error deleting transaction', e);
    }
  };

  const updateCategoryBudget = async (month, category, amount) => {
    const parsedAmount = parseFloat(amount) || 0;
    
    setCategoryBudgets(prev => {
      const monthBudgets = prev[month] || {};
      return {
        ...prev,
        [month]: {
          ...monthBudgets,
          [category]: parsedAmount
        }
      };
    });

    try {
      await fetch(`${API_BASE}/api/category-budgets`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ month, category, amount: parsedAmount })
      });
    } catch (e) { console.error('Error saving budget', e); }
  };

  const addCategory = async (categoryName) => {
    if (!categoryName || categories.includes(categoryName)) return;
    setCategories(prev => [...prev, categoryName]);
    
    try {
      await fetch(`${API_BASE}/api/categories`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: categoryName })
      });
    } catch (e) { console.error('Error adding category', e); }
  };

  const deleteCategory = async (categoryName) => {
    setCategories(prev => prev.filter(c => c !== categoryName));
    setCategoryBudgets(prev => {
      const newBudgets = { ...prev };
      Object.keys(newBudgets).forEach(month => {
        if (newBudgets[month] && newBudgets[month][categoryName] !== undefined) {
          const newMonthBudgets = { ...newBudgets[month] };
          delete newMonthBudgets[categoryName];
          newBudgets[month] = newMonthBudgets;
        }
      });
      return newBudgets;
    });

    try {
      await fetch(`${API_BASE}/api/categories/${encodeURIComponent(categoryName)}`, { method: 'DELETE', headers: getHeaders() });
    } catch (e) { console.error('Error deleting category', e); }
  };

  const updateMonthlySavings = async (month, amount) => {
    const parsedAmount = parseFloat(amount) || 0;
    setMonthlySavings(prev => ({ ...prev, [month]: parsedAmount }));
    try {
      await fetch(`${API_BASE}/api/monthly-savings`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ month, amount: parsedAmount })
      });
    } catch (e) { console.error('Error saving monthly savings', e); }
  };

  return {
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
  };
}
