import { requireClient } from "../supabase";

export const db = () => requireClient("Your saved data");

/** Throws a readable error, or returns the data. */
export function unwrap<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`${what} failed. ${result.error.message}`);
  return result.data as T;
}

/** Escapes the wildcard characters of a LIKE pattern, so user text is matched literally. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);
