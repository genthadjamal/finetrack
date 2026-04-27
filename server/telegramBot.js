import TelegramBot from 'node-telegram-bot-api';
import { v4 as uuidv4 } from 'uuid';

export default function initTelegramBot(supabase, onDataAdded) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  
  if (!token) {
    console.log('🤖 Telegram Bot Setup: TELEGRAM_BOT_TOKEN tidak ditemukan di .env. Bot dimatikan sementara.');
    return;
  }

  // Polling options
  const bot = new TelegramBot(token, { polling: true });
  console.log('🤖 Telegram Bot aktif dan mendengarkan pesan...');

  bot.on('message', async (msg) => {
    const chatId = msg.chat.id.toString();
    const text = msg.text || '';
    const allowedChatId = process.env.TELEGRAM_CHAT_ID;

    // Jika pengguna belum mensetting TELEGRAM_CHAT_ID di .env
    if (!allowedChatId) {
       bot.sendMessage(chatId, `Halo! 👋\n\nUntuk mengamankan bot ini, hanya Anda yang boleh mengaksesnya.\n\nSimpan ID berikut ini:\n\n\`${chatId}\`\n\nMasukkan ID di atas ke variabel TELEGRAM_CHAT_ID di dalam file server/.env lalu restart server Anda (ketik 'rs' di terminal atau restart npm run dev).`, { parse_mode: 'Markdown' });
       return;
    }

    // Identifikasi Kemanan: Tolak chat ID asing
    if (chatId !== allowedChatId) {
       bot.sendMessage(chatId, '⛔ System Alert: Akses Ditolak. Anda bukan pemilik sah pencatatan keuangan ini.');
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
        // Dapatkan bulan saat ini dalam format YYYY-MM (lokal)
        const now = new Date();
        const localNow = new Date(now.getTime() - (now.getTimezoneOffset() * 60000));
        const currentMonth = localNow.toISOString().slice(0, 7); // e.g. "2026-04"
        const monthLabel = localNow.toLocaleString('id-ID', { month: 'long', year: 'numeric' });

        // Baca nilai tabungan lama bulan ini
        const { data: savingRow } = await supabase
          .from('monthly_savings')
          .select('amount')
          .eq('month', currentMonth)
          .maybeSingle();
        const oldAmount = savingRow ? parseFloat(savingRow.amount) : 0;
        const newAmount = oldAmount + addedAmount;

        // Upsert tabungan (akumulatif)
        const { error: upsertErr } = await supabase
          .from('monthly_savings')
          .upsert({ month: currentMonth, amount: newAmount }, { onConflict: 'month' });
        if (upsertErr) throw upsertErr;

        // Broadcast ke frontend
        if (onDataAdded) onDataAdded();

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

       // Auto Mapping Kategori
       let category = 'Other';
       const noteLower = rawNote.toLowerCase();
       
       if (noteLower.match(/makan|minum|kopi|snack|sarapan|roti|food/)) category = 'Food & Dining';
       else if (noteLower.match(/bensin|parkir|tol|gojek|grab|kereta|bus/)) category = 'Transportation';
       else if (noteLower.match(/belanja|baju|sepatu|sabun|shampo|minimarket/)) category = 'Shopping';
       else if (noteLower.match(/listrik|air|wifi|internet|pulsa|paket/)) category = 'Bills & Utilities';

       try {
          const id = uuidv4();
          
          // Timestamp saat ini (lokal) untuk date
          const dateObj = new Date();
          const today = new Date(dateObj.getTime() - (dateObj.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
          
          const { error: insertErr } = await supabase.from('transactions').insert({
            id, amount, category, date: today,
            notes: rawNote, type: 'expense', created_at: dateObj
          });
          if (insertErr) throw insertErr;
          
          // Broadcast to frontend
          if (onDataAdded) onDataAdded();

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
    // Tangani error jaringan (misal internet mati) tanpa crash terminal
    console.error('Telegram Polling Error:', error.message);
  });
}
