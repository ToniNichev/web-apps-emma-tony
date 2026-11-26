import { NextResponse } from 'next/server';
import db from '@/app/lib/db';
import { getSession } from '@/app/lib/auth';
import { canManageShop } from '@/app/lib/shop';

// Emma marks a request done or declined; the buyer may cancel their own pending one.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { status } = await request.json();

  const [rows] = await db.execute(
    `SELECT r.id, r.buyer_id, r.status, i.name, i.seller_id
     FROM shop_requests r JOIN shop_items i ON i.id = r.item_id
     WHERE r.id = ?`,
    [Number(id)]
  ) as any[];
  const req = (rows as any[])[0];
  if (!req) return NextResponse.json({ message: 'Not found' }, { status: 404 });
  if (req.status !== 'pending') return NextResponse.json({ message: 'This request is already closed' }, { status: 400 });

  if (status === 'cancelled') {
    if (req.buyer_id !== session.id) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  } else if (status === 'done' || status === 'declined') {
    if (!canManageShop(session)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  } else {
    return NextResponse.json({ message: 'Invalid status' }, { status: 400 });
  }

  await db.execute('UPDATE shop_requests SET status = ? WHERE id = ?', [status, req.id]);

  if (status === 'done' || status === 'declined') {
    const preview = status === 'done'
      ? `says "${req.name}" is ready! 🎉`
      : `can't make "${req.name}" right now`;
    await db.execute(
      'INSERT INTO notifications (user_id, actor_id, type, message_preview) VALUES (?, ?, "shop_update", ?)',
      [req.buyer_id, req.seller_id, preview.slice(0, 100)]
    );
  }

  return NextResponse.json({ ok: true });
}
