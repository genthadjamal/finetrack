import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + '/server/.env' });

const JWT_SECRET = process.env.JWT_SECRET || 'finetrack_super_secret_key_123';
const token = jwt.sign({ id: '83457920-8594-4dc2-a459-afd4003f7d62', username: 'genthadjamal' }, JWT_SECRET);

async function testFetch() {
  console.log("Fetching budgets...");
  try {
    const res = await fetch('http://localhost:5000/api/category-budgets', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log("Budgets Status:", res.status);
    console.log("Budgets Body:", await res.text());
  } catch (err) {
    console.error("Budgets failed", err);
  }

  console.log("Fetching savings...");
  try {
    const res = await fetch('http://localhost:5000/api/monthly-savings', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log("Savings Status:", res.status);
    console.log("Savings Body:", await res.text());
  } catch (err) {
    console.error("Savings failed", err);
  }
}

testFetch();
