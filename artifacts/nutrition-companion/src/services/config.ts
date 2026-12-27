/**
 * Runtime configuration, read from environment variables.
 *
 * Only EXPO_PUBLIC_* variables exist in the app bundle and they are visible to
 * anyone who has the app. Private keys (OpenAI, nutrition APIs, the Supabase
 * service role) live on the server behind EXPO_PUBLIC_API_BASE_URL.
 */
const read = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export const config = {
  supabaseUrl: read(process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: read(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  apiBaseUrl: read(process.env.EXPO_PUBLIC_API_BASE_URL)?.replace(/\/+$/, "") ?? null,
} as const;

export const isSupabaseConfigured = config.supabaseUrl !== null && config.supabaseAnonKey !== null;
export const isApiConfigured = config.apiBaseUrl !== null;
