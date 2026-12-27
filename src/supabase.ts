import { createClient } from '@supabase/supabase-js';

// Projeto Supabase "Compadre Clientes". A chave publicável é feita para ficar no navegador:
// os dados só saem pelas funções mrv_*, que conferem se o e-mail está autorizado.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://tbuojhamoxltrdnzorwt.supabase.co';
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_r5HEVoD2r9vnytSDDNjVSw_Y9Ah5Gl4';

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
