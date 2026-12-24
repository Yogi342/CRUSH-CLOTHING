export const WISHLIST_UPDATED_EVENT = 'crush:wishlist-updated';

export function getWishlistStorageKey(userKey?: string | null): string | null {
  const clean = (userKey || '').trim().toLowerCase();
  if (!clean) return null;
  return `crush_wishlist_${clean}`;
}

export function readWishlistHandles(userKey?: string | null): string[] {
  if (typeof window === 'undefined') return [];
  const key = getWishlistStorageKey(userKey);
  if (!key) return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((h): h is string => typeof h === 'string' && h.length > 0)
      : [];
  } catch {
    return [];
  }
}

export function writeWishlistHandles(userKey: string, handles: string[]): void {
  if (typeof window === 'undefined') return;
  const key = getWishlistStorageKey(userKey);
  if (!key) return;
  try {
    const unique = Array.from(new Set(handles));
    window.localStorage.setItem(key, JSON.stringify(unique));
    window.dispatchEvent(new CustomEvent(WISHLIST_UPDATED_EVENT, {detail: {handles: unique}}));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleWishlistHandle(userKey: string, handle: string): {saved: boolean; handles: string[]} {
  const current = readWishlistHandles(userKey);
  const exists = current.includes(handle);
  const next = exists
    ? current.filter((h) => h !== handle)
    : [handle, ...current];
  writeWishlistHandles(userKey, next);
  return {saved: !exists, handles: next};
}

export function removeWishlistHandle(userKey: string, handle: string): string[] {
  const current = readWishlistHandles(userKey);
  const next = current.filter((h) => h !== handle);
  writeWishlistHandles(userKey, next);
  return next;
}

export function mergeGuestWishlistIntoUser(userKey: string): string[] {
  if (typeof window === 'undefined') return [];
  const cleanUser = (userKey || '').trim().toLowerCase();
  if (!cleanUser || cleanUser === 'guest') return readWishlistHandles('guest');

  const guestHandles = readWishlistHandles('guest');
  const userHandles = readWishlistHandles(cleanUser);
  if (guestHandles.length === 0) return userHandles;

  const merged = Array.from(new Set([...guestHandles, ...userHandles]));
  writeWishlistHandles(cleanUser, merged);
  try {
    const guestKey = getWishlistStorageKey('guest');
    if (guestKey) window.localStorage.removeItem(guestKey);
  } catch {
    // Ignore storage cleanup errors
  }
  return merged;
}
