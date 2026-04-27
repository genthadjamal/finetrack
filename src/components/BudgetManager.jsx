import React, { useState } from 'react';
import { formatIDR } from '../utils';
import { BudgetPieChart } from './BudgetPieChart';
import { PlusCircle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export function BudgetManager({ selectedMonth, categories = [], addCategory, deleteCategory, categoryBudgets, updateCategoryBudget }) {
  const [newCategoryName, setNewCategoryName] = useState('');
  // Temporary state for inline editing
  const [editingCategory, setEditingCategory] = useState(null);
  const [tempAmount, setTempAmount] = useState('');

  const handleEdit = (category) => {
    setEditingCategory(category);
    setTempAmount(categoryBudgets[category] || '');
  };

  const handleSave = (category) => {
    updateCategoryBudget(category, tempAmount);
    setEditingCategory(null);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    addCategory(newCategoryName.trim());
    setNewCategoryName('');
  };

  const totalPlannedBudget = categories.reduce((sum, cat) => sum + (categoryBudgets[cat] || 0), 0);
  
  // Format the month nicely, assuming selectedMonth is "YYYY-MM"
  const formattedMonth = selectedMonth ? format(new Date(selectedMonth + '-01'), 'MMMM yyyy') : 'Current Month';

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '32px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
        <div>
          <h2 style={{ margin: 0 }}>Category Budget Planner</h2>
          <p className="text-secondary" style={{ marginTop: '4px' }}>
            Set your spending limits for <strong style={{ color: 'var(--accent-primary)' }}>{formattedMonth}</strong>.
          </p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '2px' }}>Total Planned Budget</p>
          <h3 className="text-primary" style={{ margin: 0 }}>{formatIDR(totalPlannedBudget)}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8" style={{ marginBottom: '32px' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Budget Distribution</h3>
          <BudgetPieChart categoryBudgets={categoryBudgets} />
        </div>
        
        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Add Custom Category</h3>
          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              className="input-field" 
              placeholder="E.g. Travel, Education"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>
              <PlusCircle size={18} /> Add
            </button>
          </form>
          <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: '8px' }}>
            Add new tracking categories to your budget.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {categories.map(category => {
          const currentBudget = categoryBudgets[category] || 0;
          return (
            <div key={category} className="glass-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', padding: '20px', gap: '16px' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>{category}</h4>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {editingCategory === category ? (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input 
                      type="number" 
                      className="input-field" 
                      value={tempAmount}
                      onChange={(e) => setTempAmount(e.target.value)}
                      placeholder="Amount..."
                      style={{ padding: '8px 12px', width: '150px' }}
                      autoFocus
                    />
                    <button className="btn btn-primary" style={{ padding: '8px 16px' }} onClick={() => handleSave(category)}>Save</button>
                    <button className="btn" style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--panel-border)', color: 'var(--text-secondary)' }} onClick={() => setEditingCategory(null)}>Cancel</button>
                  </div>
                ) : (
                  <>
                    <span style={{ fontWeight: '500', color: currentBudget > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {currentBudget > 0 ? formatIDR(currentBudget) : 'Not set'}
                    </span>
                    <button 
                      className="btn-icon" 
                      onClick={() => handleEdit(category)}
                      style={{ fontSize: '0.85rem', padding: '6px 12px', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      {currentBudget > 0 ? 'Edit' : 'Set limit'}
                    </button>
                    <button 
                      className="btn-icon" 
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete ${category}?`)) {
                          deleteCategory(category);
                        }
                      }}
                      style={{ color: 'var(--danger)', fontSize: '0.85rem', padding: '6px' }}
                      title="Delete category"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
