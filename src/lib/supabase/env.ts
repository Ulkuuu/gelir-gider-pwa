// NEXT_PUBLIC_ değişkenleri derleme sırasında koda gömülür; bu yüzden tam adlarıyla okunmalılar.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Supabase'in yeni "publishable" anahtarı da eski "anon" anahtarı da çalışır.
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const isSupabaseConfigured = supabaseUrl !== "" && supabaseKey !== "";
