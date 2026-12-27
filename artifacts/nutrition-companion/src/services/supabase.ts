import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

import { config, isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";
import type { Database } from "./database.types";

/**
 * Publishable keys ("sb_publishable_…") are not JWTs, so they go in the
 * `apikey` header only; a signed-in user's token still travels as the bearer.
 */
function backendFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
    if (key.startsWith("sb_publishable_") && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

/**
 * The single backend client for the app (database, auth and storage).
 * It is null until EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
 * are set, so callers must handle the "not connected" case explicitly.
 * Sessions are kept in AsyncStorage, so people stay signed in between launches.
 */
/** A connected, typed client, or a clear error when the backend address is missing. */
export function requireClient(what: string): SupabaseClient<Database> {
  if (!supabase) throw new NotConnectedError(what);
  return supabase;
}

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(config.supabaseUrl!, config.supabaseAnonKey!, {
      global: { fetch: backendFetch(config.supabaseAnonKey!) },
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === "web",
      },
    })
  : null;
