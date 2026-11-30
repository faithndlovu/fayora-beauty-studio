import { useState } from 'react';
import { Search, UserRound, Phone, Mail, MessageCircle } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { formatMoney, formatShortDate, initials } from '../../lib/format';
import { whatsappLink } from '../../lib/whatsapp';
import { useToast } from '../../context/ToastContext';
import { PageTitle, Pagination } from '../../components/admin/AdminLayout';
import AppointmentModal from '../../components/admin/AppointmentModal';
import { Badge, Button, EmptyState, ErrorNote, Field, Modal, Spinner } from '../../components/ui';

function CustomerModal({ id, onClose, onSaved }) {
  const toast = useToast();
  const { data, loading, reload } = useApi(`/admin/customers/${id}`);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [apptId, setApptId] = useState(null);
  const c = data?.customer;
  const f = form || c;

  const save = async () => {
    try {
      await api(`/admin/customers/${id}`, { method: 'PUT', body: f });
      toast('Customer updated');
      setForm(null); setError(null); reload(); onSaved();
    } catch (err) { setError(err); }
  };

  return (
    <Modal open onClose={onClose} title="Customer" wide>
      {loading && !data ? <Spinner /> : c && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full bg-champagne-soft font-semibold text-champagne-deep">{initials(c.name)}</span>
            <div className="flex-1"><p className="font-serif text-2xl font-semibold">{c.name}</p><p className="text-sm text-charcoal-soft">Customer since {formatShortDate(c.created_at)}</p></div>
            {whatsappLink(c.phone) && <Button size="sm" variant="whatsapp" icon={MessageCircle} href={whatsappLink(c.phone, `Hi ${c.name.split(' ')[0]}!`)}>WhatsApp</Button>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Bookings', c.appointments_count], ['Completed', c.completed_count], ['Total spent', formatMoney(c.total_spent)], ['Next visit', c.next_visit ? formatShortDate(c.next_visit) : '—']].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-cream p-4"><p className="text-xs text-charcoal-soft">{k}</p><p className="mt-1 font-serif text-xl font-semibold">{v}</p></div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={fieldError(error, 'name')}><input className="input" value={f.name} onChange={(e) => setForm({ ...f, name: e.target.value })} /></Field>
            <Field label="Phone" error={fieldError(error, 'phone')}><input className="input" value={f.phone} onChange={(e) => setForm({ ...f, phone: e.target.value })} /></Field>
            <Field label="Email" error={fieldError(error, 'email')}><input className="input" value={f.email || ''} onChange={(e) => setForm({ ...f, email: e.target.value })} /></Field>
            <Field label="Staff notes"><input className="input" placeholder="Preferences, allergies…" value={f.notes || ''} onChange={(e) => setForm({ ...f, notes: e.target.value })} /></Field>
          </div>
          {form && <div className="flex gap-2"><Button size="sm" onClick={save}>Save changes</Button><Button size="sm" variant="ghost" onClick={() => { setForm(null); setError(null); }}>Discard</Button></div>}
          <div>
            <h3 className="mb-2 text-xl font-semibold">Appointment history</h3>
            <div className="divide-y divide-cream-deep rounded-2xl border border-cream-deep">
              {data.appointments.map((a) => (
                <button key={a.id} onClick={() => setApptId(a.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-cream/50">
                  <span className="w-28 shrink-0">{formatShortDate(a.date)}</span>
                  <span className="flex-1 truncate">{a.service.name} · {a.stylist.name}</span>
                  <span className="hidden sm:block">{formatMoney(a.price)}</span>
                  <Badge status={a.status} />
                </button>
              ))}
              {!data.appointments.length && <p className="p-4 text-sm text-charcoal-soft">No appointments yet.</p>}
            </div>
          </div>
        </div>
      )}
      <AppointmentModal id={apptId} onClose={() => setApptId(null)} onChanged={() => { reload(); onSaved(); }} />
    </Modal>
  );
}

export default function Customers() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', sort: 'name', page: 1 });
  const { data, loading, error, reload } = useApi('/admin/customers', query);
  const [openId, setOpenId] = useState(null);

  return (
    <>
      <PageTitle title="Customers" subtitle="Everyone who has booked, matched by phone number." />
      <div className="mb-5 flex flex-wrap gap-3">
        <form onSubmit={(e) => { e.preventDefault(); setQuery({ ...query, search, page: 1 }); }} className="relative w-full max-w-sm">
          <Search className="absolute top-3 left-3 size-4 text-charcoal-soft" />
          <input className="input pl-9" placeholder="Search name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => setQuery({ ...query, search, page: 1 })} />
        </form>
        <select className="input max-w-52" value={query.sort} onChange={(e) => setQuery({ ...query, sort: e.target.value, page: 1 })} aria-label="Sort">
          <option value="name">Sort by name</option>
          <option value="spent">Sort by total spent</option>
        </select>
      </div>
      <ErrorNote message={error} onRetry={reload} />
      <div className="card overflow-hidden">
        {loading && !data ? <Spinner /> : data?.data.length === 0 ? <EmptyState icon={UserRound} title="No customers found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-cream-deep bg-cream/50 text-left text-xs tracking-wider text-charcoal-soft uppercase">
                <tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Bookings</th><th className="px-5 py-3">Total spent</th><th className="px-5 py-3">Last visit</th><th className="px-5 py-3">Next visit</th></tr>
              </thead>
              <tbody className="divide-y divide-cream-deep">
                {data?.data.map((c) => (
                  <tr key={c.id} onClick={() => setOpenId(c.id)} className="cursor-pointer hover:bg-cream/50">
                    <td className="px-5 py-3.5"><span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-champagne-soft text-xs font-semibold text-champagne-deep">{initials(c.name)}</span><span className="font-medium">{c.name}</span></span></td>
                    <td className="px-5 py-3.5 text-xs"><span className="flex items-center gap-1.5"><Phone className="size-3" />{c.phone}</span>{c.email && <span className="mt-0.5 flex items-center gap-1.5 text-charcoal-soft"><Mail className="size-3" />{c.email}</span>}</td>
                    <td className="px-5 py-3.5">{c.appointments_count}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">{formatMoney(c.total_spent)}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">{c.last_visit ? formatShortDate(c.last_visit) : '—'}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">{c.next_visit ? formatShortDate(c.next_visit) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={data?.meta} onPage={(page) => setQuery({ ...query, page })} />
      </div>
      {openId && <CustomerModal id={openId} onClose={() => setOpenId(null)} onSaved={reload} />}
    </>
  );
}
