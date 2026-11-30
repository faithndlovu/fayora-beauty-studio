import { useEffect, useState } from 'react';
import { Phone, Mail, MessageCircle, CalendarClock, Scissors, User, Check, X, CircleCheck, NotebookPen, Hash } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Modal, Spinner } from '../ui';
import SlotPicker from './SlotPicker';

/** Full appointment view with workflow actions: confirm, complete, cancel, reschedule, notes, WhatsApp. */
export default function AppointmentModal({ id, onClose, onChanged }) {
  const toast = useToast();
  const [appt, setAppt] = useState(null);
  const [mode, setMode] = useState(null); // 'cancel' | 'reschedule'
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(null);
  const [resched, setResched] = useState({ date: null, time: null, stylist_id: null });
  const [stylists, setStylists] = useState([]);

  useEffect(() => {
    if (!id) return;
    setAppt(null); setMode(null); setReason('');
    api(`/admin/appointments/${id}`).then((a) => { setAppt(a); setNotes(a.admin_notes || ''); setResched({ date: a.date, time: null, stylist_id: a.stylist.id }); })
      .catch((e) => { toast(e.message, 'error'); onClose(); });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode === 'reschedule' && !stylists.length) api('/admin/stylists').then(setStylists).catch(() => {});
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      const updated = await fn();
      setAppt(updated);
      setMode(null);
      toast(message);
      onChanged?.();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (status) => run(status, () => api(`/admin/appointments/${id}/status`, { method: 'PATCH', body: { status, reason: reason || null } }),
    { confirmed: 'Appointment confirmed', completed: 'Marked as completed', cancelled: 'Appointment cancelled' }[status]);

  const can = (s) => appt?.allowed_transitions?.includes(s);
  const offersService = (st) => st.service_ids?.includes(appt?.service.id);

  return (
    <Modal open={!!id} onClose={onClose} title={appt ? `Appointment ${appt.reference}` : 'Appointment'} wide>
      {!appt ? <Spinner /> : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Badge status={appt.status} />
            <span className="text-sm text-charcoal-soft">Booked {formatDateTime(appt.created_at)}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 rounded-2xl bg-cream p-5 text-sm">
              <p className="flex items-center gap-2"><CalendarClock className="size-4 text-blush-deep" /><strong>{formatDate(appt.date)}</strong></p>
              <p className="pl-6">{appt.start_time} – {appt.end_time} ({appt.duration_minutes} min)</p>
              <p className="flex items-center gap-2"><Scissors className="size-4 text-blush-deep" />{appt.service.name}</p>
              <p className="flex items-center gap-2"><User className="size-4 text-blush-deep" />with {appt.stylist.name}</p>
              <p className="flex items-center gap-2"><Hash className="size-4 text-blush-deep" />{formatMoney(appt.price)}</p>
            </div>
            <div className="space-y-3 rounded-2xl border border-cream-deep p-5 text-sm">
              <p className="font-serif text-xl font-semibold">{appt.customer.name}</p>
              <p className="flex items-center gap-2"><Phone className="size-4 text-charcoal-soft" /><a href={`tel:${appt.customer.phone}`} className="hover:underline">{appt.customer.phone}</a></p>
              {appt.customer.email && <p className="flex items-center gap-2"><Mail className="size-4 text-charcoal-soft" /><a href={`mailto:${appt.customer.email}`} className="hover:underline">{appt.customer.email}</a></p>}
              {appt.notes && <p className="rounded-xl bg-champagne-soft p-3 text-xs"><strong>Customer note:</strong> {appt.notes}</p>}
              {appt.whatsapp_url && <Button href={appt.whatsapp_url} variant="whatsapp" size="sm" icon={MessageCircle}>{appt.status === 'confirmed' ? 'Send confirmation on WhatsApp' : 'Message on WhatsApp'}</Button>}
            </div>
          </div>

          {appt.cancellation_reason && <p className="rounded-xl bg-stone-100 p-3 text-sm">Cancelled: {appt.cancellation_reason}</p>}

          {/* Workflow actions */}
          {appt.allowed_transitions?.length > 0 && !mode && (
            <div className="flex flex-wrap gap-2">
              {can('confirmed') && <Button icon={Check} loading={busy === 'confirmed'} onClick={() => setStatus('confirmed')}>Confirm</Button>}
              {can('completed') && <Button variant="gold" icon={CircleCheck} loading={busy === 'completed'} onClick={() => setStatus('completed')}>Mark completed</Button>}
              {['pending', 'confirmed'].includes(appt.status) && <Button variant="outline" icon={CalendarClock} onClick={() => setMode('reschedule')}>Reschedule</Button>}
              {can('cancelled') && <Button variant="danger" icon={X} onClick={() => setMode('cancel')}>Cancel</Button>}
            </div>
          )}

          {mode === 'cancel' && (
            <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50/50 p-5">
              <label className="label">Reason for cancelling (optional, shared with the customer)</label>
              <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Stylist unavailable" />
              <div className="flex gap-2">
                <Button variant="danger" loading={busy === 'cancelled'} onClick={() => setStatus('cancelled')}>Cancel appointment</Button>
                <Button variant="ghost" onClick={() => setMode(null)}>Keep it</Button>
              </div>
            </div>
          )}

          {mode === 'reschedule' && (
            <div className="space-y-4 rounded-2xl border border-cream-deep p-5">
              <div>
                <label className="label">Stylist</label>
                <select className="input" value={resched.stylist_id || ''} onChange={(e) => setResched({ ...resched, stylist_id: Number(e.target.value), time: null })}>
                  {stylists.filter((st) => st.is_active && offersService(st)).map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                  {!stylists.length && <option value={appt.stylist.id}>{appt.stylist.name}</option>}
                </select>
              </div>
              <SlotPicker serviceId={appt.service.id} stylistId={resched.stylist_id} ignoreId={appt.id}
                date={resched.date} onDate={(date) => setResched({ ...resched, date })} time={resched.time} onTime={(time) => setResched((r) => ({ ...r, time }))} />
              <div className="flex gap-2">
                <Button disabled={!resched.time} loading={busy === 'resched'} onClick={() => run('resched', () => api(`/admin/appointments/${id}/reschedule`, {
                  method: 'PATCH', body: { date: resched.date, start_time: resched.time, stylist_id: resched.stylist_id },
                }), 'Appointment rescheduled')}>Save new time</Button>
                <Button variant="ghost" onClick={() => setMode(null)}>Cancel</Button>
              </div>
            </div>
          )}

          <div>
            <label className="label flex items-center gap-2"><NotebookPen className="size-4" /> Internal notes</label>
            <textarea className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only visible to staff" />
            <Button size="sm" variant="outline" className="mt-2" loading={busy === 'notes'} disabled={notes === (appt.admin_notes || '')}
              onClick={() => run('notes', () => api(`/admin/appointments/${id}/notes`, { method: 'PATCH', body: { admin_notes: notes } }), 'Notes saved')}>Save notes</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
