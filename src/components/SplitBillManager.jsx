import React, { useState, useEffect } from 'react';
import { ReceiptScanner } from './ReceiptScanner';
import { SplitCalculation } from './SplitCalculation';
import { SplitBillDetails } from './SplitBillDetails';
import { PlusCircle, FileText, ChevronRight } from 'lucide-react';
import { formatIDR } from '../utils';
import { API_BASE } from '../config';

const getHeaders = () => {
  const token = localStorage.getItem('finetrack_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export function SplitBillManager() {
  const [view, setView] = useState(() => localStorage.getItem('finetrack_split_view') || 'list');
  const [sessions, setSessions] = useState([]);
  const [currentItems, setCurrentItems] = useState(() => {
    const saved = localStorage.getItem('finetrack_split_items');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedSessionId, setSelectedSessionId] = useState(() => localStorage.getItem('finetrack_split_session_id') || null);

  // Auto-save state to localStorage
  useEffect(() => {
    localStorage.setItem('finetrack_split_view', view);
    localStorage.setItem('finetrack_split_items', JSON.stringify(currentItems));
    if (selectedSessionId) {
      localStorage.setItem('finetrack_split_session_id', selectedSessionId);
    } else {
      localStorage.removeItem('finetrack_split_session_id');
    }
  }, [view, currentItems, selectedSessionId]);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/split-sessions`, { headers: getHeaders() });
      const data = await res.json();
      setSessions(data);
    } catch (e) { console.error('Failed to fetch sessions', e); }
  };

  const startNewSplit = () => {
    setCurrentItems([]);
    setView('scanner');
  };

  const handleScannerProceed = (items) => {
    setCurrentItems(items);
    setView('calc');
  };

  const handleSaveCalculation = async (sessionData) => {
    try {
      await fetch(`${API_BASE}/api/split-sessions`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(sessionData)
      });
      fetchSessions();
      setView('list');
      setCurrentItems([]);
      localStorage.removeItem('finetrack_split_items');
    } catch (e) {
      console.error('Save failed', e);
      alert('Failed to save session to DB.');
    }
  };

  const viewDetails = (id) => {
    setSelectedSessionId(id);
    setView('details');
  };

  if (view === 'scanner') {
    return <ReceiptScanner onProceed={handleScannerProceed} />;
  }

  if (view === 'calc') {
    return <SplitCalculation items={currentItems} onSave={handleSaveCalculation} onBack={() => setView('scanner')} />;
  }

  if (view === 'details') {
    return <SplitBillDetails sessionId={selectedSessionId} onBack={() => setView('list')} />;
  }

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '32px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', gap: '16px' }}>
        <div>
          <h2 style={{ margin: 0 }}>Split Bill Manager</h2>
          <p className="text-secondary" style={{ marginTop: '4px' }}>Scan receipts and effortlessly split costs with friends.</p>
        </div>
        <button className="btn btn-primary" onClick={startNewSplit}>
          <PlusCircle size={18} /> New Split
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {sessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', background: 'rgba(255,255,255,0.4)', borderRadius: '16px', border: '1px dashed var(--panel-border)' }}>
            <FileText size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ color: 'var(--text-secondary)' }}>No Split Sessions</h3>
            <p className="text-muted">Start by adding a new receipt to split.</p>
          </div>
        ) : (
          sessions.map(session => (
            <div key={session.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px' }}>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{session.title}</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{session.date}</p>
              </div>
              <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div>
                   <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total</p>
                   <div style={{ fontWeight: 600, color: 'var(--accent-primary)', fontSize: '1.05rem', marginBottom: '8px' }}>{formatIDR(session.total)}</div>
                   <button className="btn" onClick={() => viewDetails(session.id)} style={{ padding: '4px 12px', fontSize: '0.8rem', background: 'transparent' }}>
                     View Details <ChevronRight size={14} />
                   </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
