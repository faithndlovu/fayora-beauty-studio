import { useState } from 'react';
import { Check, X, Trash2, MessageSquareOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { formatShortDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { PageTitle, Pagination } from '../../components/admin/AdminLayout';
import { Badge, Button, EmptyState, ErrorNote, Spinner, Stars } from '../../components/ui';

export default function Reviews() {
  const toast = useToast();
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi('/admin/reviews', { status, page });
  const counts = data?.counts || {};

  const act = async (r, next) => {
    try {
      await api(`/admin/reviews/${r.id}/status`, { method: 'PATCH', body: { status: next } });
      toast(next === 'approved' ? 'Review approved and published' : next === 'rejected' ? 'Review rejected' : 'Moved back to pending');
      reload();
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (r) => {
    if (!confirm('Delete this review permanently?')) return;
    try { await api(`/admin/reviews/${r.id}`, { method: 'DELETE' }); toast('Review deleted'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageTitle title="Reviews" subtitle="Reviews appear on the website only after you approve them." />
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All']].map(([v, label]) => (
          <button key={v} onClick={() => { setStatus(v); setPage(1); }} className={`rounded-full px-4 py-1.5 text-sm ${status === v ? 'bg-charcoal text-cream' : 'bg-white ring-1 ring-cream-deep'}`}>
            {label}{v && counts[v] ? ` (${counts[v]})` : ''}
          </button>
        ))}
      </div>
      <ErrorNote message={error} onRetry={reload} />
      {loading && !data ? <Spinner /> : data?.data.length === 0 ? <div className="card"><EmptyState icon={MessageSquareOff} title={status === 'pending' ? 'No reviews waiting for approval' : 'No reviews here'} /></div> : (
        <div className="space-y-3">
          {data?.data.map((r) => (
            <div key={r.id} className="card flex flex-col gap-4 p-5 sm:flex-row">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3"><Stars rating={r.rating} /><span className="font-medium">{r.name}</span><Badge status={r.status} /></div>
                <p className="mt-2 text-sm leading-relaxed">{r.comment}</p>
                <p className="mt-2 text-xs text-charcoal-soft">{r.service?.name ? `${r.service.name} · ` : ''}{formatShortDate(r.created_at)}</p>
              </div>
              <div className="flex shrink-0 items-start gap-2">
                {r.status !== 'approved' && <Button size="sm" icon={Check} onClick={() => act(r, 'approved')}>Approve</Button>}
                {r.status !== 'rejected' && <Button size="sm" variant="outline" icon={X} onClick={() => act(r, 'rejected')}>Reject</Button>}
                <button onClick={() => remove(r)} className="rounded-full p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="size-4" /></button>
              </div>
            </div>
          ))}
          <div className="card"><Pagination meta={data?.meta} onPage={setPage} /></div>
        </div>
      )}
    </>
  );
}
