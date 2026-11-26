'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatPrice } from '@/app/lib/shop';

interface Req {
  id: number;
  quantity: number;
  note: string;
  status: 'pending' | 'done' | 'declined' | 'cancelled';
  created_at: string;
  buyer_id: number;
  item_name: string;
  price_cents: number;
  thumbnail_url: string | null;
  image_url: string | null;
  buyer_username: string;
  buyer_first_name: string;
}

const STATUS: Record<Req['status'], { label: string; cls: string }> = {
  pending:   { label: '⏳ Waiting',   cls: 'bg-amber-100 text-[#92400e]' },
  done:      { label: '✅ Done',      cls: 'bg-emerald-100 text-[#065f46]' },
  declined:  { label: '🙅 Declined',  cls: 'bg-rose-100 text-[#9f1239]' },
  cancelled: { label: '✖️ Cancelled', cls: 'bg-slate-200 text-[#334155]' },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function OrdersClient({ initialRequests, manager, currentUserId }: {
  initialRequests: Req[]; manager: boolean; currentUserId: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function setStatus(id: number, status: Req['status']) {
    setBusy(id);
    setError('');
    const res = await fetch(`/api/shop/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setError(data.message || 'Something went wrong');
    router.refresh();
  }

  if (initialRequests.length === 0) {
    return (
      <div className="card p-12 text-center">
        <p className="text-4xl mb-3">📦</p>
        <p className="text-gray-400 font-medium">{manager ? 'No orders yet' : 'No requests yet'}</p>
        <p className="text-gray-400 text-sm mt-1">{manager ? 'When family asks for something, it shows up here.' : 'Tap "I want this!" in the shop 💖'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-500 text-center">{error}</p>}
      {initialRequests.map(r => {
        const s = STATUS[r.status];
        return (
          <div key={r.id} className="card p-4 flex gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-pink-50/10 flex items-center justify-center">
              {r.thumbnail_url || r.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.thumbnail_url || r.image_url!} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl">✏️</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-gray-700 truncate">
                  {r.quantity > 1 && `${r.quantity}× `}{r.item_name}
                </p>
                <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 whitespace-nowrap ${s.cls}`}>{s.label}</span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {manager && <>from <span className="font-semibold text-gray-600">{r.buyer_first_name}</span> · </>}
                {formatPrice(r.price_cents * r.quantity)} · {timeAgo(r.created_at)}
              </p>
              {r.note && <p className="text-sm text-gray-600 mt-2 italic">“{r.note}”</p>}

              {r.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  {manager && (
                    <>
                      <button disabled={busy === r.id} onClick={() => setStatus(r.id, 'done')} className="brand-gradient text-white text-xs font-semibold rounded-full px-4 py-1.5 disabled:opacity-50">
                        ✅ Done
                      </button>
                      <button disabled={busy === r.id} onClick={() => setStatus(r.id, 'declined')} className="text-xs font-semibold border border-gray-200 text-gray-600 rounded-full px-4 py-1.5 disabled:opacity-50">
                        Can&apos;t make it
                      </button>
                    </>
                  )}
                  {r.buyer_id === currentUserId && (
                    <button disabled={busy === r.id} onClick={() => setStatus(r.id, 'cancelled')} className="text-xs font-semibold text-gray-400 hover:text-red-400 px-2 py-1.5 disabled:opacity-50">
                      Cancel request
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
