import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + '/.env' });

async function setup() {
  try {
    // Connect without database selected to create it
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    const dbName = process.env.DB_NAME || 'finetrack_db';
    console.log(`Ensuring database ${dbName} exists...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.query(`USE \`${dbName}\`;`);

    // Create tables
    console.log('Creating settings table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        key_name VARCHAR(50) UNIQUE NOT NULL,
        value TEXT
      );
    `);

    console.log('Creating categories table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS categories (
        name VARCHAR(100) PRIMARY KEY
      );
    `);

    // Initialize default categories if table is empty
    const [rows] = await connection.query(`SELECT COUNT(*) as count FROM categories`);
    if (rows[0].count === 0) {
      const initialCats = ['Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 'Bills & Utilities', 'Other'];
      for (const cat of initialCats) {
        await connection.query(`INSERT INTO categories (name) VALUES (?)`, [cat]);
      }
      console.log('Inserted default categories.');
    }

    console.log('Creating category_budgets table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS category_budgets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        month VARCHAR(7) NOT NULL, 
        category VARCHAR(100) NOT NULL,
        amount DECIMAL(15,2) NOT NULL DEFAULT 0,
        UNIQUE KEY unique_month_cat (month, category)
      );
    `);

    console.log('Creating transactions table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(36) PRIMARY KEY,
        amount DECIMAL(15,2) NOT NULL,
        category VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        notes TEXT,
        type VARCHAR(20) DEFAULT 'expense',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('Creating monthly_savings table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS monthly_savings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        month VARCHAR(7) UNIQUE NOT NULL,
        amount DECIMAL(15,2) NOT NULL DEFAULT 0
      );
    `);

    console.log('Creating split_bills tables...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS split_sessions (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255),
        date DATE,
        tax_amount DECIMAL(15,2) DEFAULT 0,
        service_charge DECIMAL(15,2) DEFAULT 0,
        total DECIMAL(15,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS split_items (
        id VARCHAR(36) PRIMARY KEY,
        session_id VARCHAR(36),
        name VARCHAR(255),
        price DECIMAL(15,2),
        FOREIGN KEY (session_id) REFERENCES split_sessions(id) ON DELETE CASCADE
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS split_persons (
        id VARCHAR(36) PRIMARY KEY,
        session_id VARCHAR(36),
        name VARCHAR(100),
        FOREIGN KEY (session_id) REFERENCES split_sessions(id) ON DELETE CASCADE
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS split_assignments (
        item_id VARCHAR(36),
        person_id VARCHAR(36),
        PRIMARY KEY (item_id, person_id),
        FOREIGN KEY (item_id) REFERENCES split_items(id) ON DELETE CASCADE,
        FOREIGN KEY (person_id) REFERENCES split_persons(id) ON DELETE CASCADE
      );
    `);

    console.log('Database setup completed successfully.');
    await connection.end();
  } catch (error) {
    console.error('Error setting up database:', error);
    process.exit(1);
  }
}

setup();
