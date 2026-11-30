import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { addDays, initials, isoDate, parseDate, toMinutes } from '../../lib/format';
import { useSite } from '../../context/SiteContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import AppointmentModal from '../../components/admin/AppointmentModal';
import NewBookingModal from '../../components/admin/NewBookingModal';
import { Button, ErrorNote, Spinner } from '../../components/ui';

const HOUR_PX = 64;
const COLORS = {
  pending: 'border-amber-400 bg-amber-50 text-amber-900',
  confirmed: 'border-sky-500 bg-sky-50 text-sky-900',
  completed: 'border-emerald-500 bg-emerald-50 text-emerald-900',
  cancelled: 'border-stone-300 bg-stone-50 text-stone-500 line-through',
};

const startOfWeek = (d) => { const x = new Date(d); const diff = (x.getDay() + 6) % 7; x.setDate(x.getDate() - diff); x.setHours(0, 0, 0, 0); return x; };

export default function Calendar() {
  const { opening_hours: hours } = useSite();
  const [view, setView] = useState(window.innerWidth < 768 ? 'day' : 'week');
  const [anchor, setAnchor] = useState(new Date());
  const [stylistId, setStylistId] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i)) : [new Date(anchor)];
  const from = isoDate(days[0]);
  const to = isoDate(days[days.length - 1]);
  const { data, loading, error, reload } = useApi('/admin/appointments', { calendar: 1, from, to, stylist_id: stylistId });
  const stylists = useApi('/admin/stylists');

  // Visible hours: earliest opening to latest closing (fallback 08:00-18:00).
  const [startH, endH] = useMemo(() => {
    const open = hours.filter((h) => !h.is_closed);
    if (!open.length) return [8, 18];
    return [Math.floor(Math.min(...open.map((h) => toMinutes(h.opens_at))) / 60), Math.ceil(Math.max(...open.map((h) => toMinutes(h.closes_at))) / 60)];
  }, [hours]);
  const hoursList = Array.from({ length: endH - startH }, (_, i) => startH + i);

  const byDay = useMemo(() => {
    const map = {};
    (data || []).filter((a) => showCancelled || a.status !== 'cancelled').forEach((a) => { (map[a.date] ||= []).push(a); });
    return map;
  }, [data, showCancelled]);

  const shift = (dir) => setAnchor(addDays(anchor, dir * (view === 'week' ? 7 : 1)));
  const todayIso = isoDate(new Date());
  const label = view === 'week'
    ? `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
    : anchor.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  /**
   * Lays out a day's appointments. When showing all stylists, each stylist gets a fixed lane
   * so their bookings line up; with one stylist selected, overlapping (rare) items share the width.
   */
  const layout = (appts) => {
    if (!stylistId) {
      const lanes = [...new Set(appts.map((a) => a.stylist.id))].sort((x, y) => x - y);
      return appts.map((a) => ({ a, col: lanes.indexOf(a.stylist.id), cols: Math.max(1, lanes.length) }));
    }
    const sorted = [...appts].sort((a, b) => a.start_time.localeCompare(b.start_time));
    const ends = [];
    const placed = sorted.map((a) => {
      let col = ends.findIndex((end) => end <= a.start_time);
      if (col === -1) { col = ends.length; ends.push(a.end_time); } else ends[col] = a.end_time;
      return { a, col };
    });
    return placed.map((x) => ({ ...x, cols: Math.max(1, ends.length) }));
  };
  const firstName = (n) => n.split(' ')[0];

  return (
    <>
      <PageTitle title="Calendar" subtitle="Daily and weekly view of appointments." actions={<Button icon={Plus} onClick={() => setCreating(true)}>New booking</Button>} />
      <div className="card mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="flex items-center gap-1">
          <button onClick={() => shift(-1)} className="rounded-lg p-2 hover:bg-cream" aria-label="Previous"><ChevronLeft className="size-5" /></button>
          <button onClick={() => setAnchor(new Date())} className="rounded-lg border border-cream-deep px-3 py-1.5 text-sm hover:bg-cream">Today</button>
          <button onClick={() => shift(1)} className="rounded-lg p-2 hover:bg-cream" aria-label="Next"><ChevronRight className="size-5" /></button>
        </div>
        <span className="font-serif text-xl font-semibold">{label}</span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} /> Show cancelled</label>
          <select className="rounded-lg border border-cream-deep bg-white px-3 py-1.5 text-sm" value={stylistId} onChange={(e) => setStylistId(e.target.value)} aria-label="Stylist">
            <option value="">All stylists</option>
            {(stylists.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="flex rounded-lg bg-cream p-0.5 text-sm">
            {['day', 'week'].map((v) => <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 capitalize ${view === v ? 'bg-white shadow-sm' : ''}`}>{v}</button>)}
          </div>
        </div>
      </div>
      <ErrorNote message={error} onRetry={reload} />

      <div className="card overflow-x-auto">
        <div className={view === 'week' ? 'min-w-[980px]' : ''}>
          <div className="sticky top-0 z-10 grid border-b border-cream-deep bg-white" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)` }}>
            <div />
            {days.map((d) => {
              const iso = isoDate(d);
              return (
                <button key={iso} onClick={() => { setAnchor(d); setView('day'); }} className={`border-l border-cream-deep py-3 text-center ${iso === todayIso ? 'bg-blush-soft/60' : ''}`}>
                  <span className="block text-xs tracking-wider text-charcoal-soft uppercase">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                  <span className={`font-serif text-2xl ${iso === todayIso ? 'font-semibold text-blush-deep' : ''}`}>{d.getDate()}</span>
                  <span className="block text-xs text-charcoal-soft">{(byDay[iso] || []).length} booked</span>
                </button>
              );
            })}
          </div>
          {loading && !data ? <Spinner /> : (
            <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)` }}>
              <div>
                {hoursList.map((h) => <div key={h} className="relative border-b border-cream-deep/60 pr-2 text-right text-xs text-charcoal-soft" style={{ height: HOUR_PX }}><span className={`relative ${h === startH ? 'top-0.5' : '-top-2'}`}>{String(h).padStart(2, '0')}:00</span></div>)}
              </div>
              {days.map((d) => {
                const iso = isoDate(d);
                const closed = hours.find((h) => h.day_of_week === parseDate(iso).getDay())?.is_closed;
                return (
                  <div key={iso} className={`relative border-l border-cream-deep ${closed ? 'bg-stone-50' : ''}`}>
                    {hoursList.map((h) => <div key={h} className="border-b border-cream-deep/60" style={{ height: HOUR_PX }} />)}
                    {closed && <span className="absolute top-4 left-0 w-full text-center text-xs text-charcoal-soft">Closed</span>}
                    {layout(byDay[iso] || []).map(({ a, col, cols }) => {
                      const top = ((toMinutes(a.start_time) - startH * 60) / 60) * HOUR_PX;
                      const height = Math.max(22, ((toMinutes(a.end_time) - toMinutes(a.start_time)) / 60) * HOUR_PX - 2);
                      return (
                        <button key={a.id} onClick={() => setOpenId(a.id)} title={`${a.start_time}–${a.end_time} · ${a.customer.name} · ${a.service.name} · ${a.stylist.name}`}
                          className={`absolute overflow-hidden rounded-lg border-l-4 px-1.5 py-1 text-left text-[0.7rem] leading-tight shadow-sm transition hover:z-10 hover:shadow-md ${COLORS[a.status]}`}
                          style={{ top, height, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}>
                          {view === 'week' && cols > 2 ? (
                            <span className="block text-center font-semibold">{initials(a.stylist.name)}</span>
                          ) : (
                            <>
                              <span className="block truncate font-semibold">{a.start_time} {view === 'week' ? firstName(a.customer.name) : a.customer.name}</span>
                              <span className="block truncate opacity-75">{a.service.name}</span>
                              {view === 'day' && <span className="block truncate opacity-60">{a.stylist.name}</span>}
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-charcoal-soft">
        {Object.keys(COLORS).map((s) => <span key={s} className="flex items-center gap-1.5 capitalize"><span className={`size-3 rounded border-l-4 ${COLORS[s]}`} />{s}</span>)}
        {view === 'week' && <span>Busy days show stylist initials. Hover or click a booking for details, or click a day for the full view.</span>}
      </div>
      <AppointmentModal id={openId} onClose={() => setOpenId(null)} onChanged={reload} />
      <NewBookingModal open={creating} onClose={() => setCreating(false)} onCreated={reload} />
    </>
  );
}
