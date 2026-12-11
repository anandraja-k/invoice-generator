/**
 * Exception-safe AsyncStorage wrappers.
 *
 * Device storage can fail or return half-written JSON (a crash mid-write, a full
 * disk, a restored backup). Nothing in this app should throw because of that, so
 * every read falls back to a supplied default and every write reports success as a
 * boolean rather than raising.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type StorageResult<T> = { ok: true; value: T } | { ok: false; error: string };

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === 'string' ? error : 'Unknown storage error';
}

/** Read and parse a JSON value, returning `fallback` if it is missing or corrupt. */
export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch (error) {
    // A corrupt entry must not brick the app; fall back and carry on.
    console.warn(`[storage] Could not read "${key}": ${describe(error)}`);
    return fallback;
  }
}

/** Serialise and write a value. Returns false instead of throwing when storage fails. */
export async function writeJSON(key: string, value: unknown): Promise<StorageResult<true>> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return { ok: true, value: true };
  } catch (error) {
    const message = describe(error);
    console.warn(`[storage] Could not write "${key}": ${message}`);
    return { ok: false, error: message };
  }
}

export async function removeKey(key: string): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`[storage] Could not remove "${key}": ${describe(error)}`);
    return false;
  }
}

/** Read a plain string value. */
export async function readString(key: string, fallback: string | null = null) {
  try {
    return (await AsyncStorage.getItem(key)) ?? fallback;
  } catch (error) {
    console.warn(`[storage] Could not read "${key}": ${describe(error)}`);
    return fallback;
  }
}

export async function writeString(key: string, value: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`[storage] Could not write "${key}": ${describe(error)}`);
    return false;
  }
}

/** Read a JSON array, guaranteeing an array comes back even if the stored value is not one. */
export async function readArray<T>(key: string): Promise<T[]> {
  const value = await readJSON<T[]>(key, []);
  return Array.isArray(value) ? value : [];
}
