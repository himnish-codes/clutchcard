import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://tiozhffisrxdnofqdxfi.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_0LG8tMYOr7yOCvmr8pmc8w_wIono6wW';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
