import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import initTelegramBot from './telegramBot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + '/.env' });

const app = express();
const port = process.env.PORT || 5000;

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

// Helper: log dan format error Supabase
const handleError = (res, error, label = '') => {
  const msg = error?.message || JSON.stringify(error);
  console.error(`[API Error]${label ? ' ' + label : ''}:`, error?.code, error?.details, msg);
  res.status(500).json({ error: msg, code: error?.code, details: error?.details });
};

// ── Settings ───────────────────────────────────────────────────────────────
app.get('/api/settings/:key', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key_name', req.params.key)
      .maybeSingle();
    if (error) throw error;
    res.json({ value: data ? data.value : null });
  } catch (error) { handleError(res, error, 'GET settings'); }
});

app.post('/api/settings', async (req, res) => {
  try {
    const { key_name, value } = req.body;
    const { error } = await supabase
      .from('settings')
      .upsert({ key_name, value }, { onConflict: 'key_name' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Auth / Login ───────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { pin } = req.body;
  const correctPin = process.env.APP_PIN || '123456';
  
  if (pin === correctPin) {
    res.json({ success: true, token: 'authenticated' });
  } else {
    res.status(401).json({ success: false, error: 'Invalid PIN' });
  }
});

// ── Categories ─────────────────────────────────────────────────────────────
app.get('/api/categories', async (req, res) => {
  try {
    const { data, error } = await supabase.from('categories').select('name');
    if (error) throw error;
    res.json(data.map(r => r.name));
  } catch (error) { handleError(res, error); }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name } = req.body;
    const { error } = await supabase
      .from('categories')
      .upsert({ name }, { onConflict: 'name', ignoreDuplicates: true });
    if (error) throw error;
    res.json({ success: true, name });
  } catch (error) { handleError(res, error); }
});

app.delete('/api/categories/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const { error: e1 } = await supabase.from('categories').delete().eq('name', name);
    if (e1) throw e1;
    const { error: e2 } = await supabase.from('category_budgets').delete().eq('category', name);
    if (e2) throw e2;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Category Budgets ───────────────────────────────────────────────────────
app.get('/api/category-budgets', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('category_budgets')
      .select('month, category, amount');
    if (error) throw error;
    const result = {};
    data.forEach(row => {
      if (!result[row.month]) result[row.month] = {};
      result[row.month][row.category] = parseFloat(row.amount);
    });
    res.json(result);
  } catch (error) { handleError(res, error); }
});

app.post('/api/category-budgets', async (req, res) => {
  try {
    const { month, category, amount } = req.body;
    const { error } = await supabase
      .from('category_budgets')
      .upsert({ month, category, amount }, { onConflict: 'month,category' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Transactions ───────────────────────────────────────────────────────────
app.get('/api/transactions', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data.map(row => ({
      ...row,
      amount: parseFloat(row.amount),
      date: new Date(row.date).toISOString().split('T')[0]
    })));
  } catch (error) { handleError(res, error); }
});

app.post('/api/transactions', async (req, res) => {
  try {
    const { id, amount, category, date, notes, type, createdAt } = req.body;
    const { error } = await supabase.from('transactions').insert({
      id, amount, category, date, notes, type,
      created_at: createdAt
    });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Monthly Savings ────────────────────────────────────────────────────────
app.get('/api/monthly-savings', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('monthly_savings')
      .select('month, amount')
      .order('month', { ascending: true });
    if (error) throw error;
    const result = {};
    data.forEach(r => { result[r.month] = parseFloat(r.amount); });
    res.json(result);
  } catch (error) { handleError(res, error); }
});

app.post('/api/monthly-savings', async (req, res) => {
  try {
    const { month, amount } = req.body;
    const { error } = await supabase
      .from('monthly_savings')
      .upsert({ month, amount }, { onConflict: 'month' });
    if (error) throw error;
    res.json({ success: true });
  } catch (error) { handleError(res, error); }
});

// ── Split Bills ────────────────────────────────────────────────────────────
app.get('/api/split-sessions', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('split_sessions')
      .select('*')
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

app.post('/api/split-sessions', async (req, res) => {
  try {
    const { id, title, date, taxAmount, serviceCharge, total, items, persons, assignments } = req.body;

    // Save session
    const { error: sessionErr } = await supabase.from('split_sessions').insert({
      id, title, date,
      tax_amount: taxAmount,
      service_charge: serviceCharge,
      total
    });
    if (sessionErr) throw sessionErr;

    // Save persons
    if (persons && persons.length > 0) {
      const { error: personsErr } = await supabase.from('split_persons').insert(
        persons.map(p => ({ id: p.id, session_id: id, name: p.name }))
      );
      if (personsErr) throw personsErr;
    }

    // Save items
    if (items && items.length > 0) {
      const { error: itemsErr } = await supabase.from('split_items').insert(
        items.map(item => ({ id: item.id, session_id: id, name: item.name, price: item.price }))
      );
      if (itemsErr) throw itemsErr;
    }

    // Save assignments
    if (assignments && assignments.length > 0) {
      const { error: assignErr } = await supabase.from('split_assignments').insert(
        assignments.map(a => ({ item_id: a.itemId, person_id: a.personId }))
      );
      if (assignErr) throw assignErr;
    }

    res.json({ success: true, id });
  } catch (error) {
    handleError(res, error);
  }
});

app.get('/api/split-sessions/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: sessions, error: sessErr } = await supabase
      .from('split_sessions')
      .select('*')
      .eq('id', id);
    if (sessErr) throw sessErr;
    if (!sessions || sessions.length === 0) return res.status(404).json({ error: 'Not found' });

    const { data: items, error: itemsErr } = await supabase
      .from('split_items')
      .select('*')
      .eq('session_id', id);
    if (itemsErr) throw itemsErr;

    const { data: persons, error: personsErr } = await supabase
      .from('split_persons')
      .select('*')
      .eq('session_id', id);
    if (personsErr) throw personsErr;

    let assignments = [];
    if (items && items.length > 0) {
      const itemIds = items.map(i => i.id);
      const { data: assignRows, error: assignErr } = await supabase
        .from('split_assignments')
        .select('*')
        .in('item_id', itemIds);
      if (assignErr) throw assignErr;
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
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive'
  });

  res.write(': connected\n\n');
  sseClients.push(res);
  req.on('close', () => { sseClients = sseClients.filter(c => c !== res); });
});

// keep-alive ping
setInterval(() => {
  sseClients.forEach(client => client.write(': ping\n\n'));
}, 15000);

const broadcastDataUpdate = () => {
  console.log(`[SSE] Broadcasting refresh to ${sseClients.length} clients...`);
  sseClients.forEach(client => client.write(`data: refresh\n\n`));
};

// ── Start Server ───────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`✅ Server running on port ${port}`);
  console.log(`🔗 Supabase URL: ${process.env.SUPABASE_URL}`);

  // Initialize Telegram Bot with Supabase client + SSE broadcaster
  initTelegramBot(supabase, broadcastDataUpdate);
});

