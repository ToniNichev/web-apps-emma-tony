import { NextResponse } from 'next/server';
import db from '@/app/lib/db';
import { getSession } from '@/app/lib/auth';
import { isPromptSafe } from '@/app/lib/moderation';
import { canManageShop, parsePrice, safeUploadUrl, SHOP_LIMITS, SHOP_OWNER_USERNAME } from '@/app/lib/shop';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  if (!canManageShop(session)) return NextResponse.json({ message: 'Only Emma can add shop items' }, { status: 403 });

  const body = await request.json();
  const name = String(body.name ?? '').trim();
  const description = String(body.description ?? '').trim();
  const priceCents = parsePrice(body.price);

  if (!name) return NextResponse.json({ message: 'Give your item a name' }, { status: 400 });
  if (name.length > SHOP_LIMITS.name) return NextResponse.json({ message: `Name must be under ${SHOP_LIMITS.name} characters` }, { status: 400 });
  if (description.length > SHOP_LIMITS.description) return NextResponse.json({ message: `Description must be under ${SHOP_LIMITS.description} characters` }, { status: 400 });
  if (priceCents === null) return NextResponse.json({ message: 'Price should look like 3 or 2.50' }, { status: 400 });
  if (!(await isPromptSafe(`${name}\n${description}`))) {
    return NextResponse.json({ message: "That text isn't allowed here. Try something else! 🌸" }, { status: 400 });
  }

  // The item always belongs to Emma, even when a parent adds it for her.
  const [owner] = await db.execute('SELECT id FROM users WHERE username = ? LIMIT 1', [SHOP_OWNER_USERNAME]) as any[];
  const sellerId = (owner as any[])[0]?.id ?? session.id;

  const [result] = await db.execute(
    'INSERT INTO shop_items (seller_id, name, description, price_cents, image_url, thumbnail_url) VALUES (?, ?, ?, ?, ?, ?)',
    [sellerId, name, description, priceCents, safeUploadUrl(body.image_url, 'images'), safeUploadUrl(body.thumbnail_url, 'thumbs')]
  ) as any[];

  return NextResponse.json({ id: (result as any).insertId }, { status: 201 });
}
