import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus, Search, CalendarX } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { formatMoney, formatShortDate } from '../../lib/format';
import { PageTitle, Pagination } from '../../components/admin/AdminLayout';
import AppointmentModal from '../../components/admin/AppointmentModal';
import NewBookingModal from '../../components/admin/NewBookingModal';
import { Badge, Button, EmptyState, ErrorNote, Spinner } from '../../components/ui';

const TABS = [['', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

export default function Appointments() {
  const [params, setParams] = useSearchParams();
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const filters = {
    status: params.get('status') || '',
    date: params.get('date') || '',
    stylist_id: params.get('stylist_id') || '',
    search: params.get('search') || '',
    sort: params.get('sort') || 'upcoming',
    page: params.get('page') || 1,
  };
  const update = (patch) => {
    const next = { ...filters, page: 1, ...patch };
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v !== null)));
  };
  const { data, loading, error, reload } = useApi('/admin/appointments', filters);
  const stylists = useApi('/admin/stylists');

  return (
    <>
      <PageTitle title="Appointments" subtitle="View, confirm, reschedule and cancel bookings." actions={<Button icon={Plus} onClick={() => setCreating(true)}>New booking</Button>} />

      <div className="card mb-5 space-y-4 p-4">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map(([v, label]) => (
            <button key={v} onClick={() => update({ status: v })} className={`rounded-full px-4 py-1.5 text-sm ${filters.status === v ? 'bg-charcoal text-cream' : 'hover:bg-cream'}`}>{label}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <form onSubmit={(e) => { e.preventDefault(); update({ search }); }} className="relative lg:col-span-2">
            <Search className="absolute top-3 left-3 size-4 text-charcoal-soft" />
            <input className="input pl-9" placeholder="Search name, phone or reference" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search !== filters.search && update({ search })} />
          </form>
          <input type="date" className="input" value={filters.date} onChange={(e) => update({ date: e.target.value })} aria-label="Filter by date" />
          <select className="input" value={filters.stylist_id} onChange={(e) => update({ stylist_id: e.target.value })} aria-label="Filter by stylist">
            <option value="">All stylists</option>
            {(stylists.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-charcoal-soft">Sort
            <select className="rounded-lg border border-cream-deep bg-white px-2 py-1" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="upcoming">Oldest date first</option>
              <option value="recent">Newest date first</option>
            </select>
          </label>
          {(filters.date || filters.stylist_id || filters.search) && <button className="text-blush-deep underline" onClick={() => { setSearch(''); update({ date: '', stylist_id: '', search: '' }); }}>Clear filters</button>}
        </div>
      </div>

      <ErrorNote message={error} onRetry={reload} />
      <div className="card overflow-hidden">
        {loading && !data ? <Spinner /> : data?.data.length === 0 ? <EmptyState icon={CalendarX} title="No appointments found" text="Try changing the filters." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-cream-deep bg-cream/50 text-left text-xs tracking-wider text-charcoal-soft uppercase">
                <tr><th className="px-5 py-3">Date & time</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Service</th><th className="px-5 py-3">Stylist</th><th className="px-5 py-3">Price</th><th className="px-5 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-cream-deep">
                {data?.data.map((a) => (
                  <tr key={a.id} onClick={() => setOpenId(a.id)} className="cursor-pointer hover:bg-cream/50">
                    <td className="px-5 py-3.5 whitespace-nowrap"><span className="font-medium">{formatShortDate(a.date)}</span><span className="block text-xs text-charcoal-soft">{a.start_time} – {a.end_time}</span></td>
                    <td className="px-5 py-3.5"><span className="font-medium">{a.customer.name}</span><span className="block text-xs text-charcoal-soft">{a.customer.phone}</span></td>
                    <td className="px-5 py-3.5">{a.service.name}<span className="block font-mono text-xs text-charcoal-soft">{a.reference}</span></td>
                    <td className="px-5 py-3.5">{a.stylist.name}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">{formatMoney(a.price)}</td>
                    <td className="px-5 py-3.5"><Badge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={data?.meta} onPage={(page) => update({ page })} />
      </div>
      <AppointmentModal id={openId} onClose={() => setOpenId(null)} onChanged={reload} />
      <NewBookingModal open={creating} onClose={() => setCreating(false)} onCreated={reload} />
    </>
  );
}
