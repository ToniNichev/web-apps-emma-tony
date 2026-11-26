import type { JWTPayload } from './auth';

// Emma's Shop is Emma's: she owns the catalog and receives the requests.
// Super admins (is_admin >= 2, i.e. a parent) can manage it too.
export const SHOP_OWNER_USERNAME = 'emma';

export const SHOP_LIMITS = {
  name: 80,
  description: 500,
  note: 200,
  maxPriceCents: 100_000, // $1,000 — a sanity cap, not a real expectation
  maxQuantity: 10,
};

export function canManageShop(session: JWTPayload | null): boolean {
  if (!session) return false;
  return session.username === SHOP_OWNER_USERNAME || (session.is_admin ?? 0) >= 2;
}

export function isFamily(session: JWTPayload | null): boolean {
  return !!session && session.family !== 0;
}

export function formatPrice(cents: number): string {
  if (!cents) return 'Free';
  return `$${(cents / 100).toFixed(2).replace(/\.00$/, '')}`;
}

// Accepts "3", "3.5", "$3.50" → cents. Returns null when it isn't a sensible price.
export function parsePrice(input: unknown): number | null {
  const s = String(input ?? '').trim().replace(/^\$/, '');
  if (s === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(parseFloat(s) * 100);
  return cents <= SHOP_LIMITS.maxPriceCents ? cents : null;
}

// Only images produced by our own upload route may be attached to an item.
export function safeUploadUrl(url: unknown, folder: 'images' | 'thumbs'): string | null {
  if (typeof url !== 'string') return null;
  return new RegExp(`^/api/uploads/${folder}/[\\w-]+\\.(webp|png|jpe?g)$`).test(url) ? url : null;
}
