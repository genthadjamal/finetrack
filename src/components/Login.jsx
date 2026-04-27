import React, { useState } from 'react';
import { Lock, UserPlus, ArrowRight } from 'lucide-react';
import { API_BASE } from '../config';

export function Login({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) return;

    setIsLoading(true);
    setError('');

    const endpoint = isLogin ? '/api/login' : '/api/register';

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('finetrack_token', data.token);
        localStorage.setItem('finetrack_auth', 'true');
        onLoginSuccess();
      } else {
        setError(data.error || 'Terjadi kesalahan.');
        if (isLogin) setPassword('');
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
          {isLogin ? <Lock size={32} color="var(--accent-primary)" /> : <UserPlus size={32} color="var(--accent-primary)" />}
        </div>
        
        <h2 style={{ marginBottom: '8px', color: 'var(--text-primary)' }}>
          {isLogin ? 'Selamat Datang' : 'Buat Akun Baru'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.95rem' }}>
          {isLogin ? 'Masukkan username dan password Anda' : 'Daftar untuk mulai mencatat keuangan'}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
          <div>
            <label className="form-label">Username</label>
            <input
              type="text"
              className="input-field"
              placeholder="Username Anda"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>
          
          <div>
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          
          {error && (
            <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '-8px', textAlign: 'center' }}>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '8px' }}
            disabled={isLoading || !username || !password}
          >
            {isLoading ? 'Memproses...' : (isLogin ? 'Masuk' : 'Daftar')} <ArrowRight size={18} />
          </button>
        </form>

        <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {isLogin ? 'Belum punya akun? ' : 'Sudah punya akun? '}
          <button 
            onClick={() => { setIsLogin(!isLogin); setError(''); setPassword(''); }}
            style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontWeight: 'bold', cursor: 'pointer', padding: 0 }}
          >
            {isLogin ? 'Daftar di sini' : 'Masuk di sini'}
          </button>
        </div>
      </div>
    </div>
  );
}
