import React, { useState, useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import { format } from 'date-fns';

export function TransactionForm({ onAdd, categories = [] }) {
  const [amount, setAmount] = useState(() => localStorage.getItem('finetrack_draft_amount') || '');
  const [category, setCategory] = useState(() => localStorage.getItem('finetrack_draft_category') || '');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes] = useState(() => localStorage.getItem('finetrack_draft_notes') || '');

  // Auto-save draft to localStorage
  useEffect(() => {
    localStorage.setItem('finetrack_draft_amount', amount);
    localStorage.setItem('finetrack_draft_category', category);
    localStorage.setItem('finetrack_draft_notes', notes);
  }, [amount, category, notes]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !category || !date) return;
    
    onAdd({
      amount,
      category,
      date,
      notes,
      type: 'expense'
    });

    // Reset fields and clear draft
    setAmount('');
    setCategory('');
    setNotes('');
    localStorage.removeItem('finetrack_draft_amount');
    localStorage.removeItem('finetrack_draft_category');
    localStorage.removeItem('finetrack_draft_notes');
  };

  return (
    <div className="glass-panel animate-slide-up">
      <h2 style={{ marginBottom: '16px' }}>Quick Log</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Amount (IDR)</label>
          <input 
            type="number" 
            className="input-field" 
            placeholder="e.g. 50000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            min="0"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Category</label>
          <select 
            className="input-field" 
            value={category} 
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="" disabled>Select category...</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Notes (Optional)</label>
          <input 
            type="text" 
            className="input-field"
            placeholder="e.g. Lunch with client"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <input 
            type="date" 
            className="input-field"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
          <PlusCircle size={18} /> Add Transaction
        </button>
      </form>
    </div>
  );
}
