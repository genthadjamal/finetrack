import React, { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import { API_BASE } from '../config';

export function Login({ onLoginSuccess }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin) return;

    setIsLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('finetrack_auth', 'true');
        onLoginSuccess();
      } else {
        setError(data.error || 'PIN Salah. Silakan coba lagi.');
        setPin('');
      }
    } catch (err) {
      console.error(err);
      setError('Koneksi server gagal. Coba lagi nanti.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: '20px'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        maxWidth: '400px',
        width: '100%',
        padding: '40px 30px',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.1)',
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
          <Lock size={32} color="var(--accent-primary)" />
        </div>
        
        <h2 style={{ marginBottom: '8px', color: 'var(--text-primary)' }}>Selamat Datang</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.95rem' }}>
          Masukkan PIN keamanan untuk mengakses FineTrack
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <input
              type="password"
              className="input-field"
              placeholder="••••••"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5em', padding: '12px' }}
              maxLength={6}
              autoFocus
            />
          </div>
          
          {error && (
            <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '-8px' }}>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px' }}
            disabled={isLoading || !pin}
          >
            {isLoading ? 'Memeriksa...' : 'Masuk'} <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
