import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { formatShortDate, initials } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import { Button, ErrorNote, Field, Modal, Spinner } from '../../components/ui';

export default function Users() {
  const toast = useToast();
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useApi('/admin/users');
  const [editing, setEditing] = useState(null);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(editing.id ? `/admin/users/${editing.id}` : '/admin/users', { method: editing.id ? 'PUT' : 'POST', body: editing });
      toast('User saved');
      setEditing(null); setFormError(null); reload();
    } catch (err) { setFormError(err); } finally { setSaving(false); }
  };
  const remove = async (u) => {
    if (!confirm(`Delete ${u.name}'s account?`)) return;
    try { await api(`/admin/users/${u.id}`, { method: 'DELETE' }); toast('User deleted'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageTitle title="Users" subtitle="Admins can manage everything. Staff can manage appointments, customers, reviews and the gallery."
        actions={<Button icon={Plus} onClick={() => { setFormError(null); setEditing({ name: '', email: '', role: 'staff', password: '' }); }}>Add user</Button>} />
      <ErrorNote message={error} onRetry={reload} />
      <div className="card overflow-hidden">
        {loading && !data ? <Spinner /> : (
          <ul className="divide-y divide-cream-deep">
            {data?.map((u) => (
              <li key={u.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex size-10 items-center justify-center rounded-full bg-blush-soft text-sm font-semibold text-blush-deep">{initials(u.name)}</span>
                <div className="min-w-0 flex-1"><p className="font-medium">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-charcoal-soft">(you)</span>}</p><p className="truncate text-sm text-charcoal-soft">{u.email}</p></div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${u.role === 'admin' ? 'bg-champagne-soft text-champagne-deep' : 'bg-cream'}`}>{u.role}</span>
                <span className="hidden text-xs text-charcoal-soft sm:block">Since {formatShortDate(u.created_at)}</span>
                <button onClick={() => { setFormError(null); setEditing({ ...u, password: '' }); }} className="rounded p-1.5 hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                {u.id !== me.id && <button onClick={() => remove(u)} className="rounded p-1.5 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="size-4" /></button>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.id ? 'Edit user' : 'Add user'}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Name" error={fieldError(formError, 'name')}><input className="input" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Email" error={fieldError(formError, 'email')}><input className="input" type="email" required value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Role">
              <select className="input" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}><option value="staff">Staff</option><option value="admin">Admin</option></select>
            </Field>
            <Field label={editing.id ? 'New password (leave blank to keep)' : 'Password'} error={fieldError(formError, 'password')}>
              <input className="input" type="password" minLength={8} required={!editing.id} value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
            </Field>
            {formError && !Object.keys(formError.errors || {}).length && <ErrorNote message={formError.message} />}
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={saving}>Save</Button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
