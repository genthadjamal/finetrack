import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import initTelegramBot from './telegramBot.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + '/.env' });

const app = express();
const port = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'finetrack_super_secret_key_123';

app.use(cors({
  origin: process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(u => u.trim())
    : ['http://localhost:5173', 'http://localhost:4173'],
  credentials: true
}));
app.use(express.json());

// ── Supabase Client ────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const handleError = (res, error, label = '') => {
  const msg = error?.message || JSON.stringify(error);
  console.error(`[API Error]${label ? ' ' + label : ''}:`, error?.code, error?.details, msg);
  res.status(500).json({ error: msg, code: error?.code, details: error?.details });
};

// ── Authentication Middleware ──────────────────────────────────────────────
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

// ── Auth Endpoints ─────────────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username & Password required' });

    // Check if user exists
    const { data: existing } = await supabase.from('users').select('id').eq('username', username).maybeSingle();
    if (existing) return res.status(400).json({ error: 'Username already exists' });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Insert user
    const { data: newUser, error } = await supabase
      .from('users')
      .insert({ username, password_hash })
      .select('id, username')
      .single();

    if (error) throw error;

    // Create token
    const token = jwt.sign({ id: newUser.id, username: newUser.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user: newUser });
  } catch (error) { handleError(res, error, 'Register'); }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Check if simple APP_PIN login (for backwards compatibility if user just typed PIN)
    const correctPin = process.env.APP_PIN || '123456';
    if (!username && password === correctPin) {
      // If no users exist, we can't really do this. We need a real user.
      return res.status(400).json({ success: false, error: 'Silakan login dengan Username & Password' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .maybeSingle();

    if (error) throw error;
    if (!user) return res.status(401).json({ success: false, error: 'Username tidak ditemukan' });

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ success: false, error: 'Password salah' });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user: { id: user.id, username: user.username, telegram_chat_id: user.telegram_chat_id } });
  } catch (error) { handleError(res, error, 'Login'); }
});

app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const { data: user, error } = await supabase.from('users').select('id, username, telegram_chat_id').eq('id', req.user.id).single();
    if (error) throw error;
    res.json({ user });
  } catch (e) { handleError(res, e, 'Get Me'); }
});

// ── Settings ───────────────────────────────────────────────────────────────
app.get('/api/settings/:key', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('user_id', req.user.id)
      .eq('key_name', req.params.key)
      .maybeSingle();
    if (error) throw error;
    // Ignore error if row not found, might not exist yet
    res.json({ value: data ? data.value : null });
  } catch (error) { handleError(res, error, 'GET settings'); }
});

app.post('/api/settings', authenticateToken, async (req, res) => {
  try {
    const { key_name, value } = req.body;
    const { error } = await supabase
      .from('settings')
      .upsert({ user_id: req.user.id, key_name, value }, { onConflict: 'user_id,key_name' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Categories ─────────────────────────────────────────────────────────────
app.get('/api/categories', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase.from('categories').select('name').eq('user_id', req.user.id);
    if (error) throw error;
    
    // If user has no categories, give them default ones
    if (data.length === 0) {
      const defaultCats = ['Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 'Bills & Utilities', 'Other'];
      const inserts = defaultCats.map(name => ({ user_id: req.user.id, name }));
      await supabase.from('categories').insert(inserts);
      return res.json(defaultCats);
    }
    
    res.json(data.map(r => r.name));
  } catch (error) { handleError(res, error); }
});

app.post('/api/categories', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    const { error } = await supabase
      .from('categories')
      .upsert({ user_id: req.user.id, name }, { onConflict: 'user_id,name', ignoreDuplicates: true });
    if (error) throw error;
    res.json({ success: true, name });
  } catch (error) { handleError(res, error); }
});

app.delete('/api/categories/:name', authenticateToken, async (req, res) => {
  try {
    const { name } = req.params;
    await supabase.from('categories').delete().eq('user_id', req.user.id).eq('name', name);
    await supabase.from('category_budgets').delete().eq('user_id', req.user.id).eq('category', name);
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Category Budgets ───────────────────────────────────────────────────────
app.get('/api/category-budgets', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('category_budgets')
      .select('month, category, amount')
      .eq('user_id', req.user.id);
    if (error) throw error;
    const result = {};
    data.forEach(row => {
      if (!result[row.month]) result[row.month] = {};
      result[row.month][row.category] = parseFloat(row.amount);
    });
    res.json(result);
  } catch (error) { handleError(res, error); }
});

app.post('/api/category-budgets', authenticateToken, async (req, res) => {
  try {
    const { month, category, amount } = req.body;
    const { error } = await supabase
      .from('category_budgets')
      .upsert({ user_id: req.user.id, month, category, amount }, { onConflict: 'user_id,month,category' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Transactions ───────────────────────────────────────────────────────────
app.get('/api/transactions', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(row => ({
      ...row,
      amount: parseFloat(row.amount),
      date: new Date(row.date).toISOString().split('T')[0]
    })));
  } catch (error) { handleError(res, error); }
});

app.post('/api/transactions', authenticateToken, async (req, res) => {
  try {
    const { id, amount, category, date, notes, type, createdAt } = req.body;
    const { error } = await supabase.from('transactions').insert({
      id, user_id: req.user.id, amount, category, date, notes, type,
      created_at: createdAt
    });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

app.delete('/api/transactions/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('user_id', req.user.id)
      .eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Monthly Savings ────────────────────────────────────────────────────────
app.get('/api/monthly-savings', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('monthly_savings')
      .select('month, amount')
      .eq('user_id', req.user.id)
      .order('month', { ascending: true });
    if (error) throw error;
    const result = {};
    data.forEach(r => { result[r.month] = parseFloat(r.amount); });
    res.json(result);
  } catch (error) { handleError(res, error); }
});

app.post('/api/monthly-savings', authenticateToken, async (req, res) => {
  try {
    const { month, amount } = req.body;
    const { error } = await supabase
      .from('monthly_savings')
      .upsert({ user_id: req.user.id, month, amount }, { onConflict: 'user_id,month' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Split Bills ────────────────────────────────────────────────────────────
app.get('/api/split-sessions', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('split_sessions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(row => ({
      ...row,
      tax_amount: parseFloat(row.tax_amount),
      service_charge: parseFloat(row.service_charge),
      total: parseFloat(row.total),
      date: new Date(row.date).toISOString().split('T')[0]
    })));
  } catch (error) { handleError(res, error); }
});

app.post('/api/split-sessions', authenticateToken, async (req, res) => {
  try {
    const { id, title, date, taxAmount, serviceCharge, total, items, persons, assignments } = req.body;

    const { error: sessionErr } = await supabase.from('split_sessions').insert({
      id, user_id: req.user.id, title, date,
      tax_amount: taxAmount,
      service_charge: serviceCharge,
      total
    });
    if (sessionErr) throw sessionErr;

    if (persons && persons.length > 0) {
      await supabase.from('split_persons').insert(persons.map(p => ({ id: p.id, session_id: id, name: p.name })));
    }

    if (items && items.length > 0) {
      await supabase.from('split_items').insert(items.map(item => ({ id: item.id, session_id: id, name: item.name, price: item.price })));
    }

    if (assignments && assignments.length > 0) {
      await supabase.from('split_assignments').insert(assignments.map(a => ({ item_id: a.itemId, person_id: a.personId })));
    }

    res.json({ success: true, id });
  } catch (error) { handleError(res, error); }
});

app.get('/api/split-sessions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: sessions, error: sessErr } = await supabase
      .from('split_sessions')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('id', id);
    if (sessErr) throw sessErr;
    if (!sessions || sessions.length === 0) return res.status(404).json({ error: 'Not found' });

    const { data: items } = await supabase.from('split_items').select('*').eq('session_id', id);
    const { data: persons } = await supabase.from('split_persons').select('*').eq('session_id', id);

    let assignments = [];
    if (items && items.length > 0) {
      const itemIds = items.map(i => i.id);
      const { data: assignRows } = await supabase.from('split_assignments').select('*').in('item_id', itemIds);
      assignments = (assignRows || []).map(r => ({ itemId: r.item_id, personId: r.person_id }));
    }

    const s = sessions[0];
    res.json({
      session: {
        ...s,
        taxAmount: parseFloat(s.tax_amount),
        serviceCharge: parseFloat(s.service_charge),
        total: parseFloat(s.total)
      },
      items: (items || []).map(i => ({ ...i, price: parseFloat(i.price) })),
      persons: persons || [],
      assignments
    });
  } catch (error) { handleError(res, error); }
});

// ── SSE Real-Time Updates ──────────────────────────────────────────────────
let sseClients = [];
app.get('/api/events', (req, res) => {
  const token = req.query.token;
  if (!token) return res.status(401).end();

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).end();
    
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive'
    });

    res.write(': connected\n\n');
    
    const client = { res, userId: user.id };
    sseClients.push(client);
    
    req.on('close', () => { sseClients = sseClients.filter(c => c !== client); });
  });
});

setInterval(() => {
  sseClients.forEach(client => client.res.write(': ping\n\n'));
}, 15000);

const broadcastDataUpdate = (userId) => {
  sseClients.forEach(client => {
    if (client.userId === userId) {
      client.res.write(`data: refresh\n\n`);
    }
  });
};

// ── Start Server ───────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`✅ Server running on port ${port}`);
  
  // Initialize Telegram Bot with Supabase client + SSE broadcaster
  initTelegramBot(supabase, broadcastDataUpdate);
});
