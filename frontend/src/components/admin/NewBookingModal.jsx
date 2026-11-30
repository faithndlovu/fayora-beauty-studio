import { useState } from 'react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useToast } from '../../context/ToastContext';
import { Button, ErrorNote, Field, Modal, Toggle } from '../ui';
import SlotPicker from './SlotPicker';

/** For bookings taken by phone, WhatsApp or walk-in. */
export default function NewBookingModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const services = useApi('/admin/services', null, { enabled: open });
  const stylists = useApi('/admin/stylists', null, { enabled: open });
  const empty = { service_id: '', stylist_id: '', date: null, start_time: null, name: '', phone: '', email: '', notes: '', confirm: true };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const options = (stylists.data || []).filter((s) => s.is_active && (!form.service_id || s.service_ids.includes(Number(form.service_id))));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const appt = await api('/admin/appointments', { method: 'POST', body: { ...form, service_id: Number(form.service_id), stylist_id: form.stylist_id ? Number(form.stylist_id) : null } });
      toast(`Booking ${appt.reference} created`);
      setForm(empty);
      onCreated?.(appt);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New booking" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Service" error={fieldError(error, 'service_id')}>
            <select className="input" required value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value, stylist_id: '', start_time: null })}>
              <option value="">Select a service</option>
              {(services.data || []).filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min)</option>)}
            </select>
          </Field>
          <Field label="Stylist">
            <select className="input" value={form.stylist_id} onChange={(e) => setForm({ ...form, stylist_id: e.target.value, start_time: null })}>
              <option value="">First available</option>
              {options.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
        </div>
        {form.service_id && (
          <SlotPicker serviceId={Number(form.service_id)} stylistId={form.stylist_id ? Number(form.stylist_id) : null}
            date={form.date} onDate={(d) => set('date', d)} time={form.start_time} onTime={(t) => set('start_time', t)} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer name" error={fieldError(error, 'name')}><input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Phone" error={fieldError(error, 'phone')}><input className="input" required type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label="Email (optional)" error={fieldError(error, 'email')}><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label="Notes"><input className="input" value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        </div>
        <Toggle checked={form.confirm} onChange={(v) => set('confirm', v)} label="Mark as confirmed straight away" />
        {error && !Object.keys(error.errors || {}).length && <ErrorNote message={error.message} />}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} disabled={!form.start_time}>Create booking</Button>
        </div>
      </form>
    </Modal>
  );
}
