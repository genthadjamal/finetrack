import React, { useState } from 'react';
import { Users, UserPlus, Check, Save, Share2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { formatIDR } from '../utils';

export function SplitCalculation({ items, onSave, onBack }) {
  const [persons, setPersons] = useState([{ id: uuidv4(), name: 'Me' }, { id: uuidv4(), name: 'Friend 1' }]);
  const [assignments, setAssignments] = useState([]); // { itemId, personId }
  const [tax, setTax] = useState(0);
  const [serviceCharge, setServiceCharge] = useState(0);
  const [title, setTitle] = useState('Dinner at Cafe');

  const addPerson = () => {
    setPersons([...persons, { id: uuidv4(), name: `Friend ${persons.length + 1}` }]);
  };

  const updatePerson = (id, name) => {
    setPersons(persons.map(p => p.id === id ? { ...p, name } : p));
  };

  const removePerson = (id) => {
    setPersons(persons.filter(p => p.id !== id));
    setAssignments(assignments.filter(a => a.personId !== id));
  };

  const toggleAssignment = (itemId, personId) => {
    const exists = assignments.find(a => a.itemId === itemId && a.personId === personId);
    if (exists) {
      setAssignments(assignments.filter(a => !(a.itemId === itemId && a.personId === personId)));
    } else {
      setAssignments([...assignments, { itemId, personId }]);
    }
  };

  // Calculations
  const itemTotals = items.reduce((acc, item) => acc + parseFloat(item.price), 0);
  const grandTotal = itemTotals + parseFloat(tax || 0) + parseFloat(serviceCharge || 0);

  const calculateShares = () => {
    const shares = {};
    persons.forEach(p => shares[p.id] = { person: p, subtotal: 0, items: [] });
    
    // Distribute items
    items.forEach(item => {
      const assigned = assignments.filter(a => a.itemId === item.id);
      if (assigned.length === 0) return; // unassigned
      
      const splitPrice = item.price / assigned.length;
      assigned.forEach(a => {
        shares[a.personId].subtotal += splitPrice;
        shares[a.personId].items.push({ name: item.name, share: splitPrice });
      });
    });

    // Add proportional tax and service charge
    let assignedSubtotal = 0;
    Object.values(shares).forEach(s => assignedSubtotal += s.subtotal);

    const taxAmount = parseFloat(tax || 0);
    const scAmount = parseFloat(serviceCharge || 0);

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

    return Object.values(shares);
  };

  const results = calculateShares();

  const handleSave = () => {
    onSave({
      id: uuidv4(),
      title,
      date: new Date().toISOString().split('T')[0],
      taxAmount: tax,
      serviceCharge,
      total: grandTotal,
      items,
      persons,
      assignments
    });
  };

  return (
    <div className="glass-panel animate-slide-up">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ margin: 0 }}>Step 2: Assign & Calculate</h2>
        <button className="btn" onClick={onBack} style={{ background: 'transparent' }}>Back to Scanner</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="col-span-1" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* People */}
          <div className="glass-card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '1.05rem' }}>
              <Users size={18} /> People Involved
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {persons.map(p => (
                <div key={p.id} style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="input-field" 
                    value={p.name} 
                    onChange={e => updatePerson(p.id, e.target.value)} 
                    style={{ padding: '8px 12px' }}
                  />
                  {persons.length > 1 && (
                    <button className="btn-icon" onClick={() => removePerson(p.id)} style={{ color: 'var(--danger)' }}>&times;</button>
                  )}
                </div>
              ))}
            </div>
            <button className="btn btn-primary" onClick={addPerson} style={{ width: '100%', padding: '8px' }}>
              <UserPlus size={16} /> Add Person
            </button>
          </div>

          {/* Taxes */}
          <div className="glass-card">
            <h3 style={{ marginBottom: '16px', fontSize: '1.05rem' }}>Extra Charges</h3>
            <div className="form-group">
              <label className="form-label">Tax (IDR)</label>
              <input type="number" className="input-field" value={tax || ''} onChange={e => setTax(parseFloat(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label className="form-label">Service Charge (IDR)</label>
              <input type="number" className="input-field" value={serviceCharge || ''} onChange={e => setServiceCharge(parseFloat(e.target.value) || 0)} />
            </div>
          </div>
        </div>

        <div className="col-span-2">
          {/* Items mapping */}
          <div className="glass-card" style={{ marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '1.05rem' }}>Match Items</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--panel-border)' }}>
                    <th style={{ padding: '8px', color: 'var(--text-secondary)', fontWeight: 500 }}>Item</th>
                    <th style={{ padding: '8px', color: 'var(--text-secondary)', fontWeight: 500 }}>Price</th>
                    {persons.map(p => (
                      <th key={p.id} style={{ padding: '8px', color: 'var(--text-primary)', textAlign: 'center', fontSize: '0.9rem' }}>{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                      <td style={{ padding: '12px 8px', fontSize: '0.95rem' }}>{item.name}</td>
                      <td style={{ padding: '12px 8px', fontWeight: 500 }}>{formatIDR(item.price)}</td>
                      {persons.map(p => {
                        const isAssigned = assignments.some(a => a.itemId === item.id && a.personId === p.id);
                        return (
                          <td key={p.id} style={{ padding: '12px 8px', textAlign: 'center' }}>
                            <div 
                              onClick={() => toggleAssignment(item.id, p.id)}
                              style={{ 
                                width: '24px', height: '24px', borderRadius: '6px', margin: '0 auto', cursor: 'pointer',
                                background: isAssigned ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: isAssigned ? '#fff' : 'transparent',
                                transition: 'all 0.2s'
                              }}
                            >
                              <Check size={14} />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Results */}
          <div className="glass-card" style={{ background: 'rgba(99, 102, 241, 0.05)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
             <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--accent-primary)' }}>Final Breakdown</h3>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                {results.map(r => (
                  <div key={r.person.id} style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <div style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '8px' }}>{r.person.name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Subtotal: {formatIDR(r.subtotal)}</div>
                    {(r.taxShare > 0 || r.scShare > 0) && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        + {formatIDR(r.taxShare + r.scShare)} (Fees)
                      </div>
                    )}
                    <div style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '1.1rem', marginTop: '8px', borderTop: '1px solid #eee', paddingTop: '8px' }}>
                      {formatIDR(r.total)}
                    </div>
                  </div>
                ))}
             </div>

             <div style={{ marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '16px', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '24px' }}>
                <input 
                  type="text" 
                  className="input-field" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Event Name (e.g. Dinner at %s)"
                  style={{ flex: 1 }}
                />
                <button className="btn btn-primary" onClick={handleSave}>
                  <Save size={18} /> Save Split Session
                </button>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
}
