import { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, ImageOff, Star } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import { Button, EmptyState, ErrorNote, Field, Modal, Spinner, Toggle } from '../../components/ui';

function ImagePicker({ label, file, current, onChange, error }) {
  const preview = file ? URL.createObjectURL(file) : current;
  return (
    <Field label={label} error={error}>
      <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-cream-deep bg-cream/50 text-sm text-charcoal-soft hover:border-blush-deep">
        {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <><Upload className="mb-2 size-6" />Choose image</>}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onChange(e.target.files[0] || null)} />
      </label>
    </Field>
  );
}

function GalleryForm({ item, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ title: item?.title || '', caption: item?.caption || '', category_id: item?.category_id || '', is_featured: item?.is_featured || false });
  const [image, setImage] = useState(null);
  const [before, setBefore] = useState(null);
  const [removeBefore, setRemoveBefore] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (!item && !image) return setError({ message: 'Please choose an image.', errors: { image: ['Please choose an image.'] } });
    setSaving(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : v ?? ''));
    if (image) fd.append('image', image);
    if (before) fd.append('before_image', before);
    if (removeBefore) fd.append('remove_before_image', '1');
    try {
      await api(item ? `/admin/gallery/${item.id}` : '/admin/gallery', { method: 'POST', body: fd });
      toast(item ? 'Image updated' : 'Image uploaded');
      onSaved();
    } catch (err) { setError(err); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={item ? 'Edit image' : 'Upload image'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ImagePicker label="Photo (after) *" file={image} current={item?.image_url} onChange={setImage} error={fieldError(error, 'image')} />
          <div>
            <ImagePicker label="Before photo (optional)" file={before} current={removeBefore ? null : item?.before_image_url} onChange={(f) => { setBefore(f); setRemoveBefore(false); }} error={fieldError(error, 'before_image')} />
            {(item?.before_image_url || before) && !removeBefore && <button type="button" className="mt-1 text-xs text-red-600" onClick={() => { setBefore(null); setRemoveBefore(true); }}>Remove before photo</button>}
          </div>
        </div>
        <p className="text-xs text-charcoal-soft">Add a “before” photo to show this as a before-and-after transformation. JPG, PNG or WebP up to 6 MB.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title *" error={fieldError(error, 'title')}><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Category">
            <select className="input" value={form.category_id || ''} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Caption"><input className="input" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></Field>
        <Toggle checked={form.is_featured} onChange={(v) => setForm({ ...form, is_featured: v })} label="Feature on the home page" />
        {error && !Object.keys(error.errors || {}).length && <ErrorNote message={error.message} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{item ? 'Save' : 'Upload'}</Button></div>
      </form>
    </Modal>
  );
}

export default function Gallery() {
  const toast = useToast();
  const [categoryId, setCategoryId] = useState('');
  const { data, loading, error, reload } = useApi('/admin/gallery', { category_id: categoryId });
  const categories = useApi('/admin/categories');
  const [editing, setEditing] = useState(null);

  const remove = async (img) => {
    if (!confirm(`Delete “${img.title}”?`)) return;
    try { await api(`/admin/gallery/${img.id}`, { method: 'DELETE' }); toast('Image deleted'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageTitle title="Gallery" subtitle="Upload hairstyles, transformations and before-and-after photos." actions={<Button icon={Plus} onClick={() => setEditing({})}>Upload image</Button>} />
      <select className="input mb-5 max-w-xs" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Filter by category">
        <option value="">All categories</option>
        {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <ErrorNote message={error} onRetry={reload} />
      {loading && !data ? <Spinner /> : data?.length === 0 ? <div className="card"><EmptyState icon={ImageOff} title="No images yet" action={<Button icon={Plus} onClick={() => setEditing({})}>Upload your first image</Button>} /></div> : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {data?.map((img) => (
            <div key={img.id} className="card group overflow-hidden">
              <div className="relative">
                <img src={img.image_url} alt={img.title} className="aspect-[4/5] w-full object-cover" loading="lazy" />
                {img.before_image_url && <img src={img.before_image_url} alt="" className="absolute bottom-2 left-2 size-16 rounded-lg border-2 border-white object-cover shadow" title="Before photo" />}
                {img.is_featured && <span className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5"><Star className="size-3.5 fill-champagne text-champagne" /></span>}
              </div>
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{img.title}</p><p className="truncate text-xs text-charcoal-soft">{img.category?.name || 'Uncategorised'}</p></div>
                <button onClick={() => setEditing(img)} className="rounded p-1.5 hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                <button onClick={() => remove(img)} className="rounded p-1.5 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="size-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <GalleryForm item={editing.id ? editing : null} categories={categories.data || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}
