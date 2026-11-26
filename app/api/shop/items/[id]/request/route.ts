import { NextResponse } from 'next/server';
import db from '@/app/lib/db';
import { getSession } from '@/app/lib/auth';
import { isPromptSafe } from '@/app/lib/moderation';
import { rateLimit } from '@/app/lib/rate-limit';
import { isFamily, SHOP_LIMITS } from '@/app/lib/shop';

// "I want this!" — records a request and pings Emma. No money changes hands on the site.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  if (!isFamily(session)) return NextResponse.json({ message: "Emma's Shop is just for family" }, { status: 403 });

  const { id } = await params;
  const itemId = Number(id);
  const body = await request.json().catch(() => ({}));
  const note = String(body.note ?? '').trim();
  const quantity = Math.min(Math.max(parseInt(body.quantity, 10) || 1, 1), SHOP_LIMITS.maxQuantity);

  if (note.length > SHOP_LIMITS.note) return NextResponse.json({ message: `Keep your note under ${SHOP_LIMITS.note} characters` }, { status: 400 });

  const [rows] = await db.execute(
    'SELECT id, seller_id, name, sold_out FROM shop_items WHERE id = ? AND active = 1',
    [itemId]
  ) as any[];
  const item = (rows as any[])[0];
  if (!item) return NextResponse.json({ message: 'That item is no longer in the shop' }, { status: 404 });
  if (item.sold_out) return NextResponse.json({ message: 'Sorry, that one is sold out!' }, { status: 400 });
  if (item.seller_id === session.id) return NextResponse.json({ message: "You can't order from your own shop 😄" }, { status: 400 });

  const [pending] = await db.execute(
    "SELECT id FROM shop_requests WHERE item_id = ? AND buyer_id = ? AND status = 'pending' LIMIT 1",
    [itemId, session.id]
  ) as any[];
  if ((pending as any[]).length) return NextResponse.json({ message: "You've already asked for this one — Emma will get back to you!" }, { status: 400 });

  if (!rateLimit(`shop:${session.id}`, 10, 24 * 60 * 60 * 1000)) {
    return NextResponse.json({ message: "That's a lot of requests today — try again tomorrow! 🛍️" }, { status: 429 });
  }
  if (note && !(await isPromptSafe(note))) {
    return NextResponse.json({ message: "That note isn't allowed here. Try something else! 🌸" }, { status: 400 });
  }

  await db.execute(
    'INSERT INTO shop_requests (item_id, buyer_id, quantity, note) VALUES (?, ?, ?, ?)',
    [itemId, session.id, quantity, note]
  );
  await db.execute(
    'INSERT INTO notifications (user_id, actor_id, type, message_preview) VALUES (?, ?, "shop_request", ?)',
    [item.seller_id, session.id, (quantity > 1 ? `${quantity}× ${item.name}` : item.name).slice(0, 100)]
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
