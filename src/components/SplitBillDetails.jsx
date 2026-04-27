import React, { useState, useEffect } from 'react';
import { formatIDR } from '../utils';
import { API_BASE } from '../config';

const getHeaders = () => {
  const token = localStorage.getItem('finetrack_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export function SplitBillDetails({ sessionId, onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [sessionId]);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/split-sessions/${sessionId}`, { headers: getHeaders() });
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '24px', textAlign: 'center' }}>Loading details...</div>;
  if (!data || !data.session) return <div style={{ padding: '24px', textAlign: 'center' }}>Session not found.</div>;

  const { session, persons, items, assignments } = data;

  // Reconstruct calculation logic statically for viewing
  const shares = {};
  persons.forEach(p => shares[p.id] = { person: p, subtotal: 0, items: [] });
  
  items.forEach(item => {
    const assigned = assignments.filter(a => a.itemId === item.id);
    if (assigned.length === 0) return;
    
    const splitPrice = item.price / assigned.length;
    assigned.forEach(a => {
      if (shares[a.personId]) {
        shares[a.personId].subtotal += splitPrice;
        shares[a.personId].items.push({ name: item.name, share: splitPrice });
      }
    });
  });

  let assignedSubtotal = 0;
  Object.values(shares).forEach(s => assignedSubtotal += s.subtotal);

  const taxAmount = session.taxAmount || 0;
  const scAmount = session.serviceCharge || 0;

  Object.values(shares).forEach(s => {
    if (assignedSubtotal > 0) {
      const ratio = s.subtotal / assignedSubtotal;
      s.taxShare = ratio * taxAmount;
      s.scShare = ratio * scAmount;
      s.total = s.subtotal + s.taxShare + s.scShare;
    } else {
      s.taxShare = 0; s.scShare = 0; s.total = 0;
    }
  });

  const results = Object.values(shares);

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)' }}>{session.title}</h2>
          <p className="text-secondary" style={{ margin: 0 }}>Date: {session.date}</p>
        </div>
        <button className="btn" onClick={onBack} style={{ background: 'transparent' }}>Back to List</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Items Breakdown</h3>
          <div className="glass-card" style={{ padding: '0', overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', minWidth: '300px' }}>
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500, color: 'var(--text-secondary)' }}>Item</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, color: 'var(--text-secondary)', textAlign: 'right' }}>Price</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.02)' }}>
                    <td style={{ padding: '12px 16px', color: 'var(--text-primary)' }}>
                      {item.name}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Shared by: {
                          assignments.filter(a => a.itemId === item.id)
                            .map(a => persons.find(p => p.id === a.personId)?.name)
                            .filter(Boolean).join(', ') || 'Nobody'
                        }
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 500 }}>{formatIDR(item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
           <h3 style={{ fontSize: '1.05rem', marginBottom: '16px', color: 'var(--accent-primary)' }}>Who Owes What</h3>
           <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {results.map(r => (
                <div key={r.person.id} className="glass-card" style={{ padding: '16px', borderLeft: '4px solid var(--accent-primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{r.person.name}</div>
                    <div style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '1.1rem' }}>
                      {formatIDR(r.total)}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal</span>
                    <span>{formatIDR(r.subtotal)}</span>
                  </div>
                  {(r.taxShare > 0 || r.scShare > 0) && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                      <span>Fees (Tax & SC)</span>
                      <span>+ {formatIDR(r.taxShare + r.scShare)}</span>
                    </div>
                  )}
                </div>
              ))}
           </div>
           
           <div className="glass-card" style={{ marginTop: '24px', background: 'rgba(15, 118, 110, 0.05)', borderColor: 'rgba(15, 118, 110, 0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold' }}>
                 <span>Grand Total</span>
                 <span style={{ fontSize: '1.2rem', color: 'var(--success)' }}>{formatIDR(session.total)}</span>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
