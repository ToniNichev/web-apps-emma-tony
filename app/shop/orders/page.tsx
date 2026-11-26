import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/app/lib/auth';
import db from '@/app/lib/db';
import { canManageShop, isFamily } from '@/app/lib/shop';
import OrdersClient from './OrdersClient';

export const dynamic = 'force-dynamic';

export default async function ShopOrdersPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!isFamily(session)) redirect('/shop');

  const manager = canManageShop(session);

  // Emma sees every request; everyone else sees only their own.
  const [rows] = await db.execute(
    `SELECT r.id, r.quantity, r.note, r.status, r.created_at, r.buyer_id,
       i.name AS item_name, i.price_cents, i.thumbnail_url, i.image_url,
       u.username AS buyer_username, u.first_name AS buyer_first_name, u.profile_picture AS buyer_picture
     FROM shop_requests r
     JOIN shop_items i ON i.id = r.item_id
     JOIN users u ON u.id = r.buyer_id
     ${manager ? '' : 'WHERE r.buyer_id = ?'}
     ORDER BY (r.status = 'pending') DESC, r.created_at DESC
     LIMIT 200`,
    manager ? [] : [session.id]
  ) as any[];

  return (
    <main className="max-w-2xl mx-auto px-4 pt-4 pb-8">
      <div className="mb-5">
        <Link href="/shop" className="text-sm text-gray-400 hover:text-pink-500">← Back to the shop</Link>
        <h1 className="text-2xl font-bold brand-text mt-2">{manager ? 'Shop Orders 📦' : 'My Requests 📦'}</h1>
        <p className="text-sm text-gray-400 mt-1">
          {manager ? 'Who wants what — mark each one done when you hand it over.' : "Things you've asked Emma for."}
        </p>
      </div>
      <OrdersClient initialRequests={rows as any[]} manager={manager} currentUserId={session.id} />
    </main>
  );
}
