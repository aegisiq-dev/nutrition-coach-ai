import { requireClient } from "../supabase";

export const db = () => requireClient("Your saved data");

type Result<T> = { data: T; error: { message: string } | null };

const check = (error: { message: string } | null, what: string) => {
  if (error) throw new Error(`${what} failed. ${error.message}`);
};

/** A list query: the rows, or a readable error. */
export function rows<T>(result: Result<T[] | null>, what: string): T[] {
  check(result.error, what);
  return result.data ?? [];
}

/** A query that must return exactly one row. */
export function one<T>(result: Result<T>, what: string): NonNullable<T> {
  check(result.error, what);
  if (result.data === null || result.data === undefined) throw new Error(`${what} failed. Nothing was returned.`);
  return result.data;
}

/** A query for a row that may not exist. */
export function maybe<T>(result: Result<T | null>, what: string): T | null {
  check(result.error, what);
  return result.data;
}

/** A change that returns nothing. */
export function done(result: { error: { message: string } | null }, what: string): void {
  check(result.error, what);
}

/** Escapes the wildcard characters of a LIKE pattern, so user text is matched literally. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);
