import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: __dirname + '/server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  console.log("Testing Database Connections...");

  // 1. Check users
  console.log("\n--- Checking Users ---");
  const { data: users, error: userErr } = await supabase.from('users').select('*');
  if (userErr) {
    console.error("Error fetching users:", userErr.message);
  } else {
    console.log(`Found ${users.length} users.`);
    users.forEach(u => console.log(` - ${u.username} (ID: ${u.id})`));
  }

  if (!users || users.length === 0) return;

  const firstUser = users[0];

  // 2. Check transactions
  console.log("\n--- Checking Transactions ---");
  const { data: trans, error: transErr } = await supabase.from('transactions').select('*');
  if (transErr) {
    console.error("Error fetching transactions:", transErr.message);
  } else {
    console.log(`Found ${trans.length} transactions in total.`);
    const userTrans = trans.filter(t => t.user_id === firstUser.id);
    const nullTrans = trans.filter(t => t.user_id === null);
    console.log(` - Transactions belonging to ${firstUser.username}: ${userTrans.length}`);
    console.log(` - Transactions with NO user_id: ${nullTrans.length}`);
    if (trans.length > 0) {
      console.log("Sample transaction:", trans[0]);
    }
  }
}

test();
