-- ============================================================
-- FineTrack — Supabase Schema (PostgreSQL)
-- Jalankan di: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. Settings
CREATE TABLE IF NOT EXISTS settings (
  id SERIAL PRIMARY KEY,
  key_name VARCHAR(50) UNIQUE NOT NULL,
  value TEXT
);

-- 2. Categories
CREATE TABLE IF NOT EXISTS categories (
  name VARCHAR(100) PRIMARY KEY
);
INSERT INTO categories (name) VALUES
  ('Food & Dining'),
  ('Transportation'),
  ('Shopping'),
  ('Entertainment'),
  ('Bills & Utilities'),
  ('Other')
ON CONFLICT DO NOTHING;

-- 3. Category Budgets
CREATE TABLE IF NOT EXISTS category_budgets (
  id SERIAL PRIMARY KEY,
  month VARCHAR(7) NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  UNIQUE (month, category)
);

-- 4. Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY,
  amount DECIMAL(15,2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  notes TEXT,
  type VARCHAR(20) DEFAULT 'expense',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Monthly Savings
CREATE TABLE IF NOT EXISTS monthly_savings (
  id SERIAL PRIMARY KEY,
  month VARCHAR(7) UNIQUE NOT NULL,
  amount DECIMAL(15,2) NOT NULL DEFAULT 0
);

-- 6. Split Bill — Sessions
CREATE TABLE IF NOT EXISTS split_sessions (
  id UUID PRIMARY KEY,
  title VARCHAR(255),
  date DATE,
  tax_amount DECIMAL(15,2) DEFAULT 0,
  service_charge DECIMAL(15,2) DEFAULT 0,
  total DECIMAL(15,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Split Bill — Items
CREATE TABLE IF NOT EXISTS split_items (
  id UUID PRIMARY KEY,
  session_id UUID REFERENCES split_sessions(id) ON DELETE CASCADE,
  name VARCHAR(255),
  price DECIMAL(15,2)
);

-- 8. Split Bill — Persons
CREATE TABLE IF NOT EXISTS split_persons (
  id UUID PRIMARY KEY,
  session_id UUID REFERENCES split_sessions(id) ON DELETE CASCADE,
  name VARCHAR(100)
);

-- 9. Split Bill — Assignments
CREATE TABLE IF NOT EXISTS split_assignments (
  item_id UUID REFERENCES split_items(id) ON DELETE CASCADE,
  person_id UUID REFERENCES split_persons(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, person_id)
);
