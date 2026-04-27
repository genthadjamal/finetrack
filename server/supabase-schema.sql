-- ============================================================
-- FineTrack — Multi-User Supabase Schema (PostgreSQL)
-- Jalankan di: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 0. Users Table (NEW)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  telegram_chat_id VARCHAR(50) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1. Settings (Update with user_id)
-- Note: If you already have data, you might need to DROP the table first or run ALTER TABLE.
-- For a fresh multi-user setup:
DROP TABLE IF EXISTS settings;
CREATE TABLE IF NOT EXISTS settings (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  key_name VARCHAR(50) NOT NULL,
  value TEXT,
  UNIQUE (user_id, key_name)
);

-- 2. Categories
-- Categories now belong to a specific user
ALTER TABLE categories ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
-- Drop the old primary key which was just 'name'
-- We cannot do this easily if there are foreign keys, but we'll try:
-- ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_pkey CASCADE;
-- ALTER TABLE categories ADD PRIMARY KEY (user_id, name);
-- Note: If this fails, it's safer to recreate the categories table for multi-tenant.

-- 3. Category Budgets
ALTER TABLE category_budgets ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE category_budgets DROP CONSTRAINT IF EXISTS category_budgets_month_category_key;
ALTER TABLE category_budgets ADD CONSTRAINT category_budgets_user_month_category_key UNIQUE (user_id, month, category);

-- 4. Transactions
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;

-- 5. Monthly Savings
ALTER TABLE monthly_savings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE monthly_savings DROP CONSTRAINT IF EXISTS monthly_savings_month_key;
ALTER TABLE monthly_savings ADD CONSTRAINT monthly_savings_user_month_key UNIQUE (user_id, month);

-- 6. Split Bill — Sessions
ALTER TABLE split_sessions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;

-- ============================================================
-- MIGRATION SCRIPT UNTUK DATA LAMA
-- ============================================================
-- Jika Anda sudah punya data sebelum sistem multi-user ini,
-- jalankan perintah di bawah ini SETELAH Anda membuat 1 akun di website.
-- Ganti 'USERNAME_ANDA' dengan username akun pertama yang Anda buat.
/*
DO $$
DECLARE
    first_user_id UUID;
BEGIN
    SELECT id INTO first_user_id FROM users WHERE username = 'USERNAME_ANDA' LIMIT 1;
    
    IF first_user_id IS NOT NULL THEN
        UPDATE transactions SET user_id = first_user_id WHERE user_id IS NULL;
        UPDATE category_budgets SET user_id = first_user_id WHERE user_id IS NULL;
        UPDATE monthly_savings SET user_id = first_user_id WHERE user_id IS NULL;
        UPDATE split_sessions SET user_id = first_user_id WHERE user_id IS NULL;
        UPDATE categories SET user_id = first_user_id WHERE user_id IS NULL;
        UPDATE settings SET user_id = first_user_id WHERE user_id IS NULL;
    END IF;
END $$;
*/
