import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarCheck, Hourglass, CheckCircle2, CircleCheck, Wallet, Users, Star, TrendingUp, TrendingDown, Plus, ArrowRight } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { api } from '../../lib/api';
import { formatMoney, formatPrice, formatShortDate } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import AppointmentModal from '../../components/admin/AppointmentModal';
import NewBookingModal from '../../components/admin/NewBookingModal';
import { Badge, Button, EmptyState, ErrorNote, Spinner } from '../../components/ui';

function Stat({ icon: Icon, label, value, tone = 'blush', sub }) {
  const tones = { blush: 'bg-blush-soft text-blush-deep', gold: 'bg-champagne-soft text-champagne-deep', amber: 'bg-amber-50 text-amber-700', sky: 'bg-sky-50 text-sky-700', green: 'bg-emerald-50 text-emerald-700' };
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-charcoal-soft">{label}</span>
        <span className={`rounded-xl p-2 ${tones[tone]}`}><Icon className="size-4" /></span>
      </div>
      <p className="mt-3 font-serif text-3xl font-semibold">{value}</p>
      {sub && <div className="mt-1 text-xs text-charcoal-soft">{sub}</div>}
    </div>
  );
}

function RevenueChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div className="flex h-56 items-end gap-3 pt-6">
      {data.map((d, i) => (
        <div key={d.month} className="group flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-medium opacity-0 transition group-hover:opacity-100">{formatMoney(d.revenue).replace(/,\d+$/, '')}</span>
          <div className={`w-full max-w-14 rounded-t-xl transition-all ${i === data.length - 1 ? 'bg-blush-deep' : 'bg-blush'}`} style={{ height: `${Math.max(4, (d.revenue / max) * 170)}px` }} title={`${d.appointments} appointments`} />
          <span className="text-xs text-charcoal-soft">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: d, loading, error, reload } = useApi('/admin/dashboard');
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

  const quickConfirm = async (id) => {
    try {
      await api(`/admin/appointments/${id}/status`, { method: 'PATCH', body: { status: 'confirmed' } });
      toast('Appointment confirmed');
      reload();
    } catch (e) { toast(e.message, 'error'); }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <PageTitle title={`${greeting}, ${user?.name?.split(' ')[0]}`} subtitle={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={<Button icon={Plus} onClick={() => setCreating(true)}>New booking</Button>} />
      <ErrorNote message={error} onRetry={reload} />
      {loading && !d ? <Spinner /> : d && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={CalendarCheck} label="Total appointments" value={d.appointments.total} sub={`${d.appointments.today} today`} />
            <Stat icon={Hourglass} label="Pending" value={d.appointments.pending} tone="amber" sub="Waiting for confirmation" />
            <Stat icon={CheckCircle2} label="Confirmed" value={d.appointments.confirmed} tone="sky" sub="Upcoming" />
            <Stat icon={CircleCheck} label="Completed" value={d.appointments.completed} tone="green" sub={`${d.appointments.cancelled} cancelled`} />
            <Stat icon={Wallet} label="Revenue this month" value={formatPrice(d.revenue.this_month)} tone="gold"
              sub={d.revenue.change_percent !== null ? (
                <span className={`inline-flex items-center gap-1 ${d.revenue.change_percent >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {d.revenue.change_percent >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{Math.abs(d.revenue.change_percent)}% vs last month
                </span>
              ) : 'Completed appointments'} />
            <Stat icon={Wallet} label="Expected (rest of month)" value={formatPrice(d.revenue.expected_this_month)} tone="gold" sub="Confirmed bookings" />
            <Stat icon={Users} label="Customers" value={d.customers.total} sub={`${d.customers.new_this_month} new this month`} />
            <Stat icon={Star} label="Average rating" value={d.reviews.average ? d.reviews.average.toFixed(1) : '—'} sub={d.reviews.pending ? <Link to="/admin/reviews" className="text-blush-deep underline">{d.reviews.pending} review(s) to approve</Link> : 'No reviews waiting'} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <div className="card p-6">
              <h2 className="text-2xl font-semibold">Monthly revenue</h2>
              <p className="text-xs text-charcoal-soft">Completed appointments, last 6 months</p>
              <RevenueChart data={d.revenue.by_month} />
            </div>
            <div className="card p-6">
              <h2 className="text-2xl font-semibold">Most popular services</h2>
              <p className="text-xs text-charcoal-soft">Last 90 days</p>
              <ol className="mt-5 space-y-4">
                {d.popular_services.map((s, i) => {
                  const pct = (s.bookings / (d.popular_services[0]?.bookings || 1)) * 100;
                  return (
                    <li key={s.service_id}>
                      <div className="flex justify-between text-sm"><span><span className="mr-2 text-charcoal-soft">{i + 1}.</span>{s.name}</span><span className="font-medium">{s.bookings}</span></div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-cream-deep"><div className="h-full rounded-full bg-champagne" style={{ width: `${pct}%` }} /></div>
                    </li>
                  );
                })}
                {!d.popular_services.length && <p className="text-sm text-charcoal-soft">No bookings yet.</p>}
              </ol>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="card">
              <div className="flex items-center justify-between border-b border-cream-deep px-6 py-4">
                <h2 className="text-2xl font-semibold">Today’s schedule</h2>
                <Link to="/admin/calendar" className="flex items-center gap-1 text-sm text-blush-deep">Calendar <ArrowRight className="size-4" /></Link>
              </div>
              {d.today_schedule.length === 0 ? <EmptyState icon={CalendarCheck} title="Nothing booked today" /> : (
                <ul className="divide-y divide-cream-deep">
                  {d.today_schedule.map((a) => (
                    <li key={a.id}><button onClick={() => setOpenId(a.id)} className="flex w-full items-center gap-4 px-6 py-3.5 text-left hover:bg-cream/60">
                      <span className="w-24 shrink-0 text-sm font-medium">{a.start_time}–{a.end_time}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{a.customer.name}</span><span className="block truncate text-xs text-charcoal-soft">{a.service.name} · {a.stylist.name}</span></span>
                      <Badge status={a.status} />
                    </button></li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card">
              <div className="flex items-center justify-between border-b border-cream-deep px-6 py-4">
                <h2 className="text-2xl font-semibold">Needs confirmation</h2>
                <Link to="/admin/appointments?status=pending" className="flex items-center gap-1 text-sm text-blush-deep">All pending <ArrowRight className="size-4" /></Link>
              </div>
              {d.needs_confirmation.length === 0 ? <EmptyState icon={CheckCircle2} title="All caught up" text="No pending bookings." /> : (
                <ul className="divide-y divide-cream-deep">
                  {d.needs_confirmation.map((a) => (
                    <li key={a.id} className="flex items-center gap-4 px-6 py-3.5">
                      <button onClick={() => setOpenId(a.id)} className="min-w-0 flex-1 text-left">
                        <span className="block truncate text-sm font-medium">{a.customer.name} · {a.service.name}</span>
                        <span className="block text-xs text-charcoal-soft">{formatShortDate(a.date)} at {a.start_time} with {a.stylist.name}</span>
                      </button>
                      <Button size="sm" onClick={() => quickConfirm(a.id)}>Confirm</Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
      <AppointmentModal id={openId} onClose={() => setOpenId(null)} onChanged={reload} />
      <NewBookingModal open={creating} onClose={() => setCreating(false)} onCreated={reload} />
    </>
  );
}
