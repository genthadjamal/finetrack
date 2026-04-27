// Centralized API base URL
// Di development (npm run dev): kosong → Vite proxy ke localhost:5000
// Di production: berisi URL backend yang di-deploy (dari .env.production)
export const API_BASE = import.meta.env.VITE_API_URL || '';
