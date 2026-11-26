import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/app/lib/auth';
import db from '@/app/lib/db';
import { canManageShop, isFamily } from '@/app/lib/shop';
import ShopClient from './ShopClient';

export const dynamic = 'force-dynamic';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  if (!isFamily(session)) {
    return (
      <main className="max-w-2xl mx-auto px-4 pt-2 pb-6">
        <div className="card p-10 text-center">
          <p className="text-4xl mb-3">🛍️</p>
          <p className="text-gray-700 font-semibold">Emma&apos;s Shop is just for family</p>
          <p className="text-sm text-gray-400 mt-1">Ask an admin if you think this is a mistake.</p>
        </div>
      </main>
    );
  }

  const canManage = canManageShop(session);
  // Managers can preview the shop as a family customer sees it (?view=customer).
  const preview = canManage && (await searchParams).view === 'customer';
  const manager = canManage && !preview;

  const [items] = await db.execute(
    `SELECT i.id, i.name, i.description, i.price_cents, i.image_url, i.thumbnail_url, i.sold_out,
       (SELECT COUNT(*) FROM shop_requests r WHERE r.item_id = i.id AND r.buyer_id = ? AND r.status = 'pending') AS i_requested
     FROM shop_items i
     WHERE i.active = 1
     ORDER BY i.sold_out ASC, i.created_at DESC`,
    [session.id]
  ) as any[];

  let pendingCount = 0;
  if (manager) {
    const [r] = await db.execute(
      "SELECT COUNT(*) AS n FROM shop_requests r JOIN shop_items i ON i.id = r.item_id WHERE r.status = 'pending'"
    ) as any[];
    pendingCount = Number((r as any[])[0]?.n ?? 0);
  }

  return (
    <main className="max-w-2xl mx-auto px-4 pt-4 pb-8">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold brand-text">Emma&apos;s Shop 🛍️</h1>
          <p className="text-sm text-gray-400 mt-1">Handmade glittery pencils, toys &amp; more ✨ Family only.</p>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <Link
            href="/shop/orders"
            className="text-sm font-semibold border border-pink-300 text-pink-500 rounded-full px-4 py-1.5 hover:bg-pink-50 transition"
          >
            {manager ? `📦 Orders${pendingCount ? ` (${pendingCount})` : ''}` : '📦 My requests'}
          </Link>
          {canManage && (
            <Link
              href={preview ? '/shop' : '/shop?view=customer'}
              className="text-xs font-semibold text-pink-500 px-2 hover:underline"
            >
              {preview ? '✏️ Back to editing' : '👀 View as customer'}
            </Link>
          )}
        </div>
      </div>

      {preview && (
        <div className="mb-4 rounded-2xl border border-pink-300 bg-[#fdf2f8] px-4 py-2.5 text-sm font-semibold text-[#9d174d] text-center">
          👀 Preview — this is what family sees. Requests are turned off.
        </div>
      )}

      <ShopClient initialItems={items as any[]} manager={manager} preview={preview} />

      <p className="text-xs text-gray-400 text-center mt-6">
        No payments happen on the site — Emma will sort out the details with you in person 💕
      </p>
    </main>
  );
}
