'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatPrice, SHOP_LIMITS } from '@/app/lib/shop';

interface Item {
  id: number;
  name: string;
  description: string;
  price_cents: number;
  image_url: string | null;
  thumbnail_url: string | null;
  sold_out: number;
  i_requested: number;
}

const INPUT = 'w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300 transition bg-transparent';

function AddItemForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<{ url: string; thumbnail_url: string | null } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setUploading(true);
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/media/upload', { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok || data.type !== 'image') return setError(data.message || 'Please pick a photo');
    setImage({ url: data.url, thumbnail_url: data.thumbnail_url });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const res = await fetch('/api/shop/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price, description, image_url: image?.url, thumbnail_url: image?.thumbnail_url }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(data.message || 'Something went wrong');
    onDone();
  }

  return (
    <form onSubmit={save} className="card p-4 mb-4 space-y-3">
      <p className="font-semibold text-gray-700">✨ New item</p>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden flex items-center justify-center text-gray-400 hover:border-pink-300 hover:text-pink-400 transition"
        style={{ minHeight: 140 }}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.thumbnail_url || image.url} alt="" className="max-h-56 object-contain" />
        ) : (
          <span className="py-10 text-sm">{uploading ? 'Uploading…' : '📷 Add a photo'}</span>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
      <input className={INPUT} placeholder="Name (e.g. Galaxy glitter pencil)" value={name} maxLength={SHOP_LIMITS.name} onChange={e => setName(e.target.value)} required />
      <input className={INPUT} placeholder="Price in $ (e.g. 3 or 2.50)" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} />
      <textarea className={`${INPUT} resize-none`} rows={3} placeholder="Describe it — colors, size, what makes it special 💖" value={description} maxLength={SHOP_LIMITS.description} onChange={e => setDescription(e.target.value)} />
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="text-sm text-gray-400 px-4 py-2 hover:text-gray-600">Cancel</button>
        <button disabled={saving || uploading || !name.trim()} className="brand-gradient text-white text-sm font-semibold rounded-full px-5 py-2 disabled:opacity-50">
          {saving ? 'Adding…' : 'Add to shop'}
        </button>
      </div>
    </form>
  );
}

function RequestBox({ item, onRequested, preview }: { item: Item; onRequested: () => void; preview: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [previewSent, setPreviewSent] = useState(false);

  async function send() {
    // Preview mode: never hit the API — a real request would notify Emma.
    if (preview) return setPreviewSent(true);
    setSending(true);
    setError('');
    const res = await fetch(`/api/shop/items/${item.id}/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note, quantity }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (!res.ok) return setError(data.message || 'Something went wrong');
    onRequested();
  }

  if (item.i_requested) {
    return <p className="text-sm font-semibold text-emerald-500 text-center py-2">✓ Requested — Emma will get back to you!</p>;
  }
  if (item.sold_out) {
    return <p className="text-sm text-gray-400 text-center py-2">Sold out for now</p>;
  }
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full brand-gradient text-white text-sm font-semibold rounded-full py-2 hover:opacity-90 transition">
        💖 I want this!
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-600">How many?</label>
        <select value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="border border-gray-200 rounded-lg px-2 py-1 text-sm bg-transparent">
          {Array.from({ length: SHOP_LIMITS.maxQuantity }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <textarea
        className={`${INPUT} resize-none`}
        rows={2}
        placeholder="Note for Emma (optional) — favorite color?"
        value={note}
        maxLength={SHOP_LIMITS.note}
        onChange={e => setNote(e.target.value)}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
      {previewSent && <p className="text-sm font-semibold text-pink-500 text-center">Preview only — nothing was sent ✨</p>}
      <div className="flex gap-2">
        <button onClick={() => { setOpen(false); setPreviewSent(false); }} className="flex-1 text-sm text-gray-400 py-2 hover:text-gray-600">Cancel</button>
        <button onClick={send} disabled={sending} className="flex-1 brand-gradient text-white text-sm font-semibold rounded-full py-2 disabled:opacity-50">
          {sending ? 'Sending…' : 'Send request'}
        </button>
      </div>
    </div>
  );
}

export default function ShopClient({ initialItems, manager, preview = false }: { initialItems: Item[]; manager: boolean; preview?: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<number | null>(null);
  const items = initialItems;

  async function toggleSoldOut(item: Item) {
    await fetch(`/api/shop/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sold_out: !item.sold_out }),
    });
    router.refresh();
  }

  async function remove(item: Item) {
    await fetch(`/api/shop/items/${item.id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <>
      {manager && !adding && (
        <button
          onClick={() => setAdding(true)}
          className="w-full mb-4 border-2 border-dashed border-pink-300 text-pink-500 font-semibold text-sm rounded-2xl py-3 hover:bg-pink-50 transition"
        >
          + Add item
        </button>
      )}
      {adding && <AddItemForm onDone={() => { setAdding(false); router.refresh(); }} />}

      {items.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🛍️</p>
          <p className="text-gray-400 font-medium">The shop is getting ready</p>
          <p className="text-gray-400 text-sm mt-1">{manager ? 'Add your first item above! ✨' : 'Emma is making something sparkly — check back soon ✨'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map(item => (
            <div key={item.id} className={`card overflow-hidden flex flex-col ${item.sold_out ? 'opacity-70' : ''}`}>
              <div className="relative aspect-square bg-pink-50/10 flex items-center justify-center">
                {item.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnail_url || item.image_url} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <span className="text-6xl">✏️</span>
                )}
                <span className="absolute top-3 right-3 brand-gradient text-white text-sm font-bold rounded-full px-3 py-1 shadow">
                  {formatPrice(item.price_cents)}
                </span>
                {!!item.sold_out && (
                  <span className="absolute top-3 left-3 bg-black/60 text-white text-xs font-semibold rounded-full px-3 py-1">Sold out</span>
                )}
              </div>
              <div className="p-4 flex flex-col gap-3 flex-1">
                <div className="flex-1">
                  <p className="font-semibold text-gray-700">{item.name}</p>
                  {item.description && <p className="text-sm text-gray-500 mt-1 whitespace-pre-line">{item.description}</p>}
                </div>
                {manager ? (
                  <div className="flex gap-2">
                    <button onClick={() => toggleSoldOut(item)} className="flex-1 text-xs font-semibold border border-gray-200 text-gray-600 rounded-full py-2 hover:bg-pink-50 transition">
                      {item.sold_out ? '✅ Back in stock' : '🚫 Mark sold out'}
                    </button>
                    {confirmRemove === item.id ? (
                      <button onClick={() => remove(item)} onBlur={() => setConfirmRemove(null)} className="text-xs font-semibold bg-red-500 text-white rounded-full px-3 hover:bg-red-600 transition">
                        Remove?
                      </button>
                    ) : (
                      <button onClick={() => setConfirmRemove(item.id)} className="text-xs font-semibold text-red-400 px-3 hover:text-red-500 transition">
                        Remove
                      </button>
                    )}
                  </div>
                ) : (
                  <RequestBox item={item} onRequested={() => router.refresh()} preview={preview} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
