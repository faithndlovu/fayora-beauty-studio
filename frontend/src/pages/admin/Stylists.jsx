import { useRef, useState } from 'react';
import { Plus, Pencil, Camera, UserRound, Trash2 } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useToast } from '../../context/ToastContext';
import { useSite } from '../../context/SiteContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import { Button, ErrorNote, Field, Modal, Spinner, Toggle } from '../../components/ui';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function hoursToForm(working) {
  return DAYS.map((_, day) => {
    const h = working?.find((w) => w.day_of_week === day);
    if (!h) return { day_of_week: day, mode: 'salon', opens_at: '09:00', closes_at: '17:00' };
    return h.is_closed ? { day_of_week: day, mode: 'off', opens_at: '09:00', closes_at: '17:00' } : { day_of_week: day, mode: 'custom', opens_at: h.opens_at, closes_at: h.closes_at };
  });
}

function StylistForm({ stylist, services, onClose, onSaved }) {
  const toast = useToast();
  const { opening_hours: salon } = useSite();
  const fileRef = useRef();
  const [form, setForm] = useState(() => ({
    name: stylist?.name || '', title: stylist?.title || '', bio: stylist?.bio || '', phone: stylist?.phone || '', email: stylist?.email || '',
    is_active: stylist?.is_active ?? true, service_ids: stylist?.service_ids || [], working_hours: hoursToForm(stylist?.working_hours),
  }));
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setDay = (i, patch) => set('working_hours', form.working_hours.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await api(stylist ? `/admin/stylists/${stylist.id}` : '/admin/stylists', { method: stylist ? 'PUT' : 'POST', body: form });
      if (photo) {
        const fd = new FormData();
        fd.append('photo', photo);
        await api(`/admin/stylists/${saved.id}/photo`, { method: 'POST', body: fd });
      }
      toast('Stylist saved');
      onSaved();
    } catch (err) { setError(err); } finally { setSaving(false); }
  };

  const preview = photo ? URL.createObjectURL(photo) : stylist?.photo_url;

  return (
    <Modal open onClose={onClose} title={stylist ? `Edit ${stylist.name}` : 'New stylist'} wide>
      <form onSubmit={save} className="space-y-5">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current.click()} className="group relative size-20 shrink-0 overflow-hidden rounded-full bg-blush-soft">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <UserRound className="m-auto size-8 text-blush-deep" />}
            <span className="absolute inset-0 flex items-center justify-center bg-charcoal/50 opacity-0 transition group-hover:opacity-100"><Camera className="size-5 text-white" /></span>
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setPhoto(e.target.files[0] || null)} />
          <div className="text-sm text-charcoal-soft">Click the photo to upload a new one (JPG, PNG or WebP, max 4 MB).{fieldError(error, 'photo') && <p className="text-red-600">{fieldError(error, 'photo')}</p>}</div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={fieldError(error, 'name')}><input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Title"><input className="input" placeholder="e.g. Senior Braider" value={form.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label="Phone"><input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label="Email" error={fieldError(error, 'email')}><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
        </div>
        <Field label="Bio"><textarea className="input min-h-20" value={form.bio} onChange={(e) => set('bio', e.target.value)} /></Field>
        <Toggle checked={form.is_active} onChange={(v) => set('is_active', v)} label="Active (bookable online)" />
        <Field label="Services offered">
          <div className="flex flex-wrap gap-2">
            {services.map((s) => {
              const on = form.service_ids.includes(s.id);
              return <button type="button" key={s.id} onClick={() => set('service_ids', on ? form.service_ids.filter((x) => x !== s.id) : [...form.service_ids, s.id])} className={`rounded-full px-3 py-1.5 text-xs ring-1 ${on ? 'bg-blush-soft ring-blush-deep' : 'ring-cream-deep'}`}>{s.name}</button>;
            })}
          </div>
        </Field>
        <Field label="Weekly availability" error={fieldError(error, 'working_hours.0.closes_at')}>
          <div className="divide-y divide-cream-deep rounded-2xl border border-cream-deep">
            {form.working_hours.map((d, i) => {
              const s = salon.find((h) => h.day_of_week === i);
              return (
                <div key={i} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="w-24 font-medium">{DAYS[i]}</span>
                  <select className="rounded-lg border border-cream-deep px-2 py-1" value={d.mode} onChange={(e) => setDay(i, { mode: e.target.value })}>
                    <option value="salon">Salon hours</option><option value="custom">Custom hours</option><option value="off">Day off</option>
                  </select>
                  {d.mode === 'custom' && <><input type="time" className="rounded-lg border border-cream-deep px-2 py-1" value={d.opens_at} onChange={(e) => setDay(i, { opens_at: e.target.value })} />–<input type="time" className="rounded-lg border border-cream-deep px-2 py-1" value={d.closes_at} onChange={(e) => setDay(i, { closes_at: e.target.value })} /></>}
                  {d.mode === 'salon' && <span className="text-xs text-charcoal-soft">{s?.is_closed ? 'Salon closed' : s ? `${s.opens_at} – ${s.closes_at}` : ''}</span>}
                </div>
              );
            })}
          </div>
        </Field>
        {error && !Object.keys(error.errors || {}).length && <ErrorNote message={error.message} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>Save stylist</Button></div>
      </form>
    </Modal>
  );
}

export default function Stylists() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/stylists');
  const services = useApi('/admin/services');
  const [editing, setEditing] = useState(null);

  const remove = async (s) => {
    if (!confirm(`Remove ${s.name}?`)) return;
    try { const res = await api(`/admin/stylists/${s.id}`, { method: 'DELETE' }); toast(res.message); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageTitle title="Stylists" subtitle="Team profiles, services and working hours." actions={<Button icon={Plus} onClick={() => setEditing({})}>Add stylist</Button>} />
      <ErrorNote message={error} onRetry={reload} />
      {loading && !data ? <Spinner /> : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data?.map((s) => (
            <div key={s.id} className={`card p-6 ${s.is_active ? '' : 'opacity-60'}`}>
              <div className="flex items-center gap-4">
                {s.photo_url ? <img src={s.photo_url} alt="" className="size-16 rounded-full object-cover" /> : <span className="flex size-16 items-center justify-center rounded-full bg-blush-soft"><UserRound className="size-7 text-blush-deep" /></span>}
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-2xl font-semibold">{s.name}</h2>
                  <p className="text-sm text-charcoal-soft">{s.title}</p>
                </div>
              </div>
              <p className="mt-4 line-clamp-2 text-sm text-charcoal-soft">{s.bio}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{s.services.slice(0, 5).map((x) => <span key={x.id} className="rounded-full bg-cream px-2.5 py-0.5 text-xs">{x.name}</span>)}{s.services.length > 5 && <span className="text-xs text-charcoal-soft">+{s.services.length - 5} more</span>}</div>
              <div className="mt-5 flex items-center justify-between border-t border-cream-deep pt-4 text-sm">
                <span className="text-charcoal-soft">{s.upcoming_appointments} upcoming · {s.is_active ? 'Active' : 'Inactive'}</span>
                <span className="flex gap-1">
                  <button onClick={() => setEditing(s)} className="rounded p-1.5 hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                  <button onClick={() => remove(s)} className="rounded p-1.5 text-red-600 hover:bg-red-50" aria-label="Remove"><Trash2 className="size-4" /></button>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <StylistForm stylist={editing.id ? editing : null} services={services.data || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}
