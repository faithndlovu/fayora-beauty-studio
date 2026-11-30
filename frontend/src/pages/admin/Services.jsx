import { useState } from 'react';
import { Plus, Pencil, Trash2, FolderCog, Star } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { formatDuration, formatPrice } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import CategoryIcon, { CATEGORY_ICONS } from '../../components/CategoryIcon';
import { Button, ErrorNote, Field, Modal, Spinner, Toggle } from '../../components/ui';

function ServiceForm({ service, categories, stylists, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => service ? {
    ...service, stylist_ids: service.stylists.map((s) => s.id),
  } : { category_id: categories[0]?.id || '', name: '', description: '', price: '', price_from: false, duration_minutes: 60, is_featured: false, is_active: true, stylist_ids: [] });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, category_id: Number(form.category_id), price: Number(form.price), duration_minutes: Number(form.duration_minutes) };
      await api(service ? `/admin/services/${service.id}` : '/admin/services', { method: service ? 'PUT' : 'POST', body });
      toast(service ? 'Service updated' : 'Service added');
      onSaved();
    } catch (err) { setError(err); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={service ? 'Edit service' : 'New service'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={fieldError(error, 'name')}><input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Category" error={fieldError(error, 'category_id')}>
            <select className="input" required value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Description" error={fieldError(error, 'description')}><textarea className="input min-h-20" value={form.description || ''} onChange={(e) => set('description', e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (USD $)" error={fieldError(error, 'price')}><input className="input" type="number" min="0" step="0.01" required value={form.price} onChange={(e) => set('price', e.target.value)} /></Field>
          <Field label="Duration (minutes)" error={fieldError(error, 'duration_minutes')} hint="Used to work out available time slots.">
            <input className="input" type="number" min="15" max="720" step="15" required value={form.duration_minutes} onChange={(e) => set('duration_minutes', e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <Toggle checked={form.price_from} onChange={(v) => set('price_from', v)} label="Show as “from” price" />
          <Toggle checked={form.is_featured} onChange={(v) => set('is_featured', v)} label="Featured on home page" />
          <Toggle checked={form.is_active} onChange={(v) => set('is_active', v)} label="Visible & bookable" />
        </div>
        <Field label="Stylists who offer this service">
          <div className="flex flex-wrap gap-2">
            {stylists.map((s) => {
              const on = form.stylist_ids.includes(s.id);
              return (
                <button type="button" key={s.id} onClick={() => set('stylist_ids', on ? form.stylist_ids.filter((x) => x !== s.id) : [...form.stylist_ids, s.id])}
                  className={`rounded-full px-3 py-1.5 text-sm ring-1 ${on ? 'bg-blush-soft ring-blush-deep' : 'ring-cream-deep'}`}>{s.name}</button>
              );
            })}
          </div>
        </Field>
        {error && !Object.keys(error.errors || {}).length && <ErrorNote message={error.message} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>Save</Button></div>
      </form>
    </Modal>
  );
}

function CategoryManager({ categories, onClose, onChanged }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(editing.id ? `/admin/categories/${editing.id}` : '/admin/categories', { method: editing.id ? 'PUT' : 'POST', body: editing });
      toast('Category saved');
      setEditing(null);
      setError(null);
      onChanged();
    } catch (err) { setError(err); }
  };
  const remove = async (c) => {
    if (!confirm(`Delete “${c.name}”?`)) return;
    try { await api(`/admin/categories/${c.id}`, { method: 'DELETE' }); toast('Category deleted'); onChanged(); } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <Modal open onClose={onClose} title="Categories">
      <ul className="divide-y divide-cream-deep">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2.5">
            <CategoryIcon name={c.icon} className="size-4 text-blush-deep" />
            <span className="flex-1 text-sm">{c.name} <span className="text-charcoal-soft">({c.services_count})</span></span>
            <button onClick={() => setEditing(c)} className="rounded p-1.5 hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
            <button onClick={() => remove(c)} className="rounded p-1.5 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      {editing ? (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl bg-cream p-4">
          <Field label="Name" error={fieldError(error, 'name')}><input className="input" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label="Description"><input className="input" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
          <Field label="Icon">
            <div className="flex flex-wrap gap-2">
              {Object.keys(CATEGORY_ICONS).map((k) => (
                <button type="button" key={k} onClick={() => setEditing({ ...editing, icon: k })} className={`rounded-lg p-2 ${editing.icon === k ? 'bg-blush text-charcoal' : 'bg-white'}`} aria-label={k}><CategoryIcon name={k} className="size-4" /></button>
              ))}
            </div>
          </Field>
          <Field label="Sort order"><input className="input" type="number" min="0" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })} /></Field>
          <div className="flex gap-2"><Button type="submit" size="sm">Save category</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
        </form>
      ) : <Button className="mt-4" size="sm" icon={Plus} onClick={() => setEditing({ name: '', description: '', icon: 'sparkles', sort_order: categories.length })}>Add category</Button>}
    </Modal>
  );
}

export default function Services() {
  const toast = useToast();
  const services = useApi('/admin/services');
  const categories = useApi('/admin/categories');
  const stylists = useApi('/admin/stylists');
  const [editing, setEditing] = useState(null);
  const [managing, setManaging] = useState(false);

  const remove = async (s) => {
    if (!confirm(`Delete “${s.name}”?`)) return;
    try {
      const res = await api(`/admin/services/${s.id}`, { method: 'DELETE' });
      toast(res.message);
      services.reload();
    } catch (e) { toast(e.message, 'error'); }
  };

  const grouped = (categories.data || []).map((c) => ({ ...c, items: (services.data || []).filter((s) => s.category_id === c.id) }));

  return (
    <>
      <PageTitle title="Services" subtitle="Prices, durations and which stylists offer each service."
        actions={<><Button variant="outline" icon={FolderCog} onClick={() => setManaging(true)}>Categories</Button><Button icon={Plus} onClick={() => setEditing({})}>New service</Button></>} />
      <ErrorNote message={services.error} onRetry={services.reload} />
      {services.loading && !services.data ? <Spinner /> : (
        <div className="space-y-6">
          {grouped.map((c) => (
            <div key={c.id} className="card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-cream-deep bg-cream/50 px-5 py-3"><CategoryIcon name={c.icon} className="size-4 text-blush-deep" /><h2 className="text-xl font-semibold">{c.name}</h2></div>
              {c.items.length === 0 ? <p className="px-5 py-4 text-sm text-charcoal-soft">No services in this category.</p> : (
                <div className="overflow-x-auto"><table className="w-full text-sm"><tbody className="divide-y divide-cream-deep">
                  {c.items.map((s) => (
                    <tr key={s.id} className={s.is_active ? '' : 'opacity-50'}>
                      <td className="px-5 py-3"><span className="flex items-center gap-1.5 font-medium">{s.name}{s.is_featured && <Star className="size-3.5 fill-champagne text-champagne" />}</span><span className="text-xs text-charcoal-soft">{s.stylists.map((x) => x.name).join(', ') || 'No stylists assigned'}</span></td>
                      <td className="px-5 py-3 whitespace-nowrap">{formatPrice(s.price, s.price_from)}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-charcoal-soft">{formatDuration(s.duration_minutes)}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-charcoal-soft">{s.bookings_count} bookings</td>
                      <td className="px-5 py-3">{!s.is_active && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">Hidden</span>}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button onClick={() => setEditing(s)} className="rounded p-1.5 hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                        <button onClick={() => remove(s)} className="rounded p-1.5 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>
          ))}
        </div>
      )}
      {editing && categories.data && <ServiceForm service={editing.id ? editing : null} categories={categories.data} stylists={stylists.data || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); services.reload(); categories.reload(); }} />}
      {managing && <CategoryManager categories={categories.data || []} onClose={() => setManaging(false)} onChanged={() => { categories.reload(); services.reload(); }} />}
    </>
  );
}
