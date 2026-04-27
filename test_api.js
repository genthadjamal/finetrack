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
  console.log("Fetching /api/transactions with token...");
  try {
    const res = await fetch('http://localhost:5000/api/transactions', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
        console.error("API Error", res.status, await res.text());
        return;
    }
    const data = await res.json();
    console.log("Received data length:", data.length);
    console.log("Data sample:", data[0]);
  } catch (err) {
    console.error("Fetch failed", err);
  }
}

testFetch();
