import TelegramBot from 'node-telegram-bot-api';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

export default function initTelegramBot(supabase, onDataAdded) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  
  if (!token) {
    console.log('🤖 Telegram Bot Setup: TELEGRAM_BOT_TOKEN tidak ditemukan di .env. Bot dimatikan sementara.');
    return;
  }

  const bot = new TelegramBot(token, { polling: true });
  console.log('🤖 Telegram Bot aktif dan mendengarkan pesan...');

  bot.on('message', async (msg) => {
    const chatId = msg.chat.id.toString();
    const text = msg.text || '';

    // Check if user is trying to login
    if (text.startsWith('/login')) {
      const parts = text.split(' ');
      if (parts.length !== 3) {
        bot.sendMessage(chatId, 'Gunakan format: `/login username password`', { parse_mode: 'Markdown' });
        return;
      }
      
      const username = parts[1];
      const password = parts[2];
      
      try {
        const { data: user, error } = await supabase.from('users').select('*').eq('username', username).maybeSingle();
        if (error) throw error;
        
        if (!user) {
          bot.sendMessage(chatId, '❌ Username tidak ditemukan.');
          return;
        }
        
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
          bot.sendMessage(chatId, '❌ Password salah.');
          return;
        }
        
        // Link Telegram Chat ID to this user
        const { error: updateErr } = await supabase.from('users').update({ telegram_chat_id: chatId }).eq('id', user.id);
        if (updateErr) throw updateErr;
        
        bot.sendMessage(chatId, '✅ Akun berhasil dihubungkan! Sekarang Anda bisa langsung mencatat pengeluaran. Ketik /help untuk panduan.');
      } catch (err) {
        console.error('Telegram Login Error:', err);
        bot.sendMessage(chatId, '❌ Terjadi kesalahan pada server saat menghubungkan akun.');
      }
      return;
    }

    // Identifikasi User berdasarkan Chat ID
    let user_id = null;
    try {
      const { data: user } = await supabase.from('users').select('id').eq('telegram_chat_id', chatId).maybeSingle();
      if (user) user_id = user.id;
    } catch (e) {
      console.error('Error fetching user for chat_id:', e);
    }

    if (!user_id) {
       bot.sendMessage(chatId, '⛔ Akun Anda belum terhubung.\nKetik `/login <username> <password>` untuk menghubungkan akun FineTrack Anda ke bot ini.', { parse_mode: 'Markdown' });
       return;
    }

    // Jika user get start / help
    if (text === '/start' || text === '/help') {
       bot.sendMessage(
         chatId,
         '🧾 *FineTrack Bot* siap membantu!\n\n' +
         '━━━━━━━━━━━━━━━━━━━\n' +
         '📝 *Catat Pengeluaran*\n' +
         '`catat [keterangan] [nominal]`\n' +
         '`beli [keterangan] [nominal]`\n\n' +
         'Contoh:\n' +
         '`catat makan siang 25000`\n' +
         '`beli bensin motor 15000`\n\n' +
         '━━━━━━━━━━━━━━━━━━━\n' +
         '💰 *Tambah Tabungan Bulan Ini*\n' +
         '`tabung [nominal]`\n' +
         '`saving [nominal]`\n\n' +
         'Contoh:\n' +
         '`tabung 500000`\n' +
         '`saving 1500000`\n\n' +
         '━━━━━━━━━━━━━━━━━━━\n' +
         '_Tabungan bersifat akumulatif dalam satu bulan._',
         { parse_mode: 'Markdown' }
       );
       return;
    }

    // ── 1. Parsing TABUNGAN (tabung / saving) ─────────────────────────────
    const savingRegex = /^(?:tabung|saving)\s+(\d+)$/i;
    const savingMatch = text.match(savingRegex);

    if (savingMatch) {
      const addedAmount = parseInt(savingMatch[1], 10);

      try {
        const now = new Date();
        const localNow = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
        const currentMonth = localNow.toISOString().slice(0, 7);
        const monthLabel = localNow.toLocaleString('id-ID', { month: 'long', year: 'numeric' });

        const { data: savingRow } = await supabase
          .from('monthly_savings')
          .select('amount')
          .eq('user_id', user_id)
          .eq('month', currentMonth)
          .maybeSingle();
          
        const oldAmount = savingRow ? parseFloat(savingRow.amount) : 0;
        const newAmount = oldAmount + addedAmount;

        const { error: upsertErr } = await supabase
          .from('monthly_savings')
          .upsert({ user_id: user_id, month: currentMonth, amount: newAmount }, { onConflict: 'user_id,month' });
        if (upsertErr) throw upsertErr;

        if (onDataAdded) onDataAdded(user_id);

        bot.sendMessage(
          chatId,
          `💰 *Tabungan Berhasil Ditambahkan!*\n\n` +
          `📅 Bulan: ${monthLabel}\n` +
          `➕ Ditambahkan: Rp ${addedAmount.toLocaleString('id-ID')}\n` +
          `💎 Total Tabungan Bulan Ini: Rp ${newAmount.toLocaleString('id-ID')}\n\n` +
          `_Dashboard langsung diperbarui. Terus semangat menabung! 🚀_`,
          { parse_mode: 'Markdown' }
        );
      } catch (err) {
        console.error('[Bot Error] Saving Insert Failed:', err);
        bot.sendMessage(chatId, '❌ Gagal menyimpan data tabungan. Cek log server Node.js.');
      }
      return;
    }

    // ── 2. Parsing TRANSAKSI (catat / beli) ───────────────────────────────
    const parseRegex = /^(?:catat|beli)\s+(.+)\s+(\d+)$/i;
    const match = text.match(parseRegex);

    if (match) {
       const rawNote = match[1].trim();
       const amount = parseInt(match[2], 10);

       let category = 'Other';
       const noteLower = rawNote.toLowerCase();
       
       if (noteLower.match(/makan|minum|kopi|snack|sarapan|roti|food/)) category = 'Food & Dining';
       else if (noteLower.match(/bensin|parkir|tol|gojek|grab|kereta|bus/)) category = 'Transportation';
       else if (noteLower.match(/belanja|baju|sepatu|sabun|shampo|minimarket/)) category = 'Shopping';
       else if (noteLower.match(/listrik|air|wifi|internet|pulsa|paket/)) category = 'Bills & Utilities';

       try {
          const id = uuidv4();
          
          const dateObj = new Date();
          const today = new Date(dateObj.getTime() - (dateObj.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
          
          const { error: insertErr } = await supabase.from('transactions').insert({
            id, user_id: user_id, amount, category, date: today,
            notes: rawNote, type: 'expense', created_at: dateObj
          });
          if (insertErr) throw insertErr;
          
          if (onDataAdded) onDataAdded(user_id);

          bot.sendMessage(
            chatId, 
            `✅ *Berhasil Dicatat!*\n\n📝 Nota: ${rawNote}\n🏷 Kategori: ${category}\n💰 Sebesar: Rp ${amount.toLocaleString('id-ID')}\n\n_Transaksi sudah langsung masuk ke sistem._`,
            { parse_mode: 'Markdown' }
          );
       } catch (err) {
          console.error('[Bot Error] DB Insert Failed:', err);
          bot.sendMessage(chatId, '❌ Gagal menyimpan data ke database. Cek log server Node.js.');
       }
    } else {
       bot.sendMessage(
         chatId,
         '🤖 Format tidak dikenali.\n\n' +
         '*Catat pengeluaran:*\n`catat [keterangan] [nominal]`\n\n' +
         '*Tambah tabungan:*\n`tabung [nominal]`\n\n' +
         'Ketik /help untuk panduan lengkap.',
         { parse_mode: 'Markdown' }
       );
    }
  });
  
  bot.on('polling_error', (error) => {
    console.error('Telegram Polling Error:', error.message);
  });
}
