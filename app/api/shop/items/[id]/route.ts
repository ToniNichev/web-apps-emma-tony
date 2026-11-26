import { NextResponse } from 'next/server';
import db from '@/app/lib/db';
import { getSession } from '@/app/lib/auth';
import { canManageShop } from '@/app/lib/shop';

// Toggle "sold out".
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  if (!canManageShop(session)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const { sold_out } = await request.json();
  await db.execute('UPDATE shop_items SET sold_out = ? WHERE id = ? AND active = 1', [sold_out ? 1 : 0, Number(id)]);
  return NextResponse.json({ ok: true });
}

// Remove from the shop. Soft delete, so existing requests still show what was asked for.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  if (!canManageShop(session)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  await db.execute('UPDATE shop_items SET active = 0 WHERE id = ?', [Number(id)]);
  return NextResponse.json({ ok: true });
}
