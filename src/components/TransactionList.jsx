import React from 'react';
import { Trash2, Coffee, ShoppingBag, Car, Tag, Zap } from 'lucide-react';
import { formatIDR } from '../utils';

const getIcon = (category) => {
  switch (category) {
    case 'Food & Dining': return <Coffee size={20} className="text-primary" />;
    case 'Shopping': return <ShoppingBag size={20} className="text-primary" />;
    case 'Transportation': return <Car size={20} className="text-primary" />;
    case 'Bills & Utilities': return <Zap size={20} className="text-primary" />;
    default: return <Tag size={20} className="text-primary" />;
  }
};

export function TransactionList({ transactions, onDelete }) {
  return (
    <div className="glass-panel animate-slide-up" style={{ animationDelay: '0.1s' }}>
      <h2 style={{ marginBottom: '16px' }}>Transactions</h2>
      {transactions.length === 0 ? (
        <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
          No transactions for this period. Start by adding one!
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {transactions.map((t) => (
            <div key={t.id} className="glass-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ padding: '10px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px' }}>
                  {getIcon(t.category)}
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>{t.category}</h4>
                  {t.notes && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>{t.notes}</p>}
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>{t.date}</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span className="text-danger" style={{ fontWeight: '600' }}>
                  -{formatIDR(t.amount)}
                </span>
                <button 
                  onClick={() => onDelete(t.id)} 
                  className="btn-icon" 
                  aria-label="Delete"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
