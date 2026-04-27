import React, { useState, useEffect } from 'react';
import { SavingsChart } from './SavingsChart';
import { formatIDR } from '../utils';
import { format } from 'date-fns';
import { Save } from 'lucide-react';

export function SavingsManager({ allSavings, updateSavings, selectedMonth }) {
  const [savingsInput, setSavingsInput] = useState('');
  
  const currentSavings = allSavings[selectedMonth] || 0;
  const formattedMonth = selectedMonth ? format(new Date(selectedMonth + '-01'), 'MMMM yyyy') : '';

  useEffect(() => {
    setSavingsInput(currentSavings.toString());
  }, [selectedMonth, currentSavings]);

  const handleSave = (e) => {
    e.preventDefault();
    updateSavings(selectedMonth, savingsInput);
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '32px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', gap: '16px' }}>
        <div>
          <h2 style={{ margin: 0 }}>Savings Tracker</h2>
          <p className="text-secondary" style={{ marginTop: '4px' }}>Monitor your target savings and wealth growth.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <div className="glass-card" style={{ position: 'sticky', top: '16px' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '1.05rem', color: 'var(--text-primary)' }}>Log Savings</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '16px' }}>
              Set the savings amount achieved for <strong>{formattedMonth}</strong>.
            </p>
            
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Amount (IDR)</label>
                <input 
                  type="number" 
                  value={savingsInput}
                  onChange={e => setSavingsInput(e.target.value)}
                  className="input-field" 
                  placeholder="e.g. 500000"
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
                <Save size={18} /> Update Savings
              </button>
            </form>

            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
               <p className="text-secondary" style={{ fontSize: '0.85rem', marginBottom: '8px' }}>Current Logged Savings</p>
               <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--success)' }}>
                 {formatIDR(currentSavings)}
               </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
           <div className="glass-card" style={{ height: '100%' }}>
             <h3 style={{ fontSize: '1.1rem', marginBottom: '24px', color: 'var(--text-secondary)' }}>Savings Growth Timeline</h3>
             <SavingsChart allSavings={allSavings} />
           </div>
        </div>
      </div>
    </div>
  );
}
