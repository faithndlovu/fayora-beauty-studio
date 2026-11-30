import { useEffect, useState } from 'react';
import { KeyRound, LogOut, MonitorSmartphone, UserRound } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import { Button, Field } from '../../components/ui';
import { formatShortDate, initials } from '../../lib/format';

function Section({ icon: Icon, title, text, children }) {
  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 text-2xl font-semibold"><Icon className="size-5 text-blush-deep" />{title}</h2>
      {text && <p className="mt-1 text-sm text-charcoal-soft">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const EMPTY_PW = { current_password: '', password: '', password_confirmation: '' };

export default function Profile() {
  const { user, updateProfile, logout, logoutAll } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '' });
  const [pw, setPw] = useState(EMPTY_PW);
  const [errs, setErrs] = useState({});
  const [saving, setSaving] = useState(null);

  useEffect(() => { if (user) setForm({ name: user.name, email: user.email }); }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving('profile');
    try {
      await updateProfile(form);
      toast('Profile updated');
      setErrs({});
    } catch (err) { setErrs({ profile: err }); } finally { setSaving(null); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.password !== pw.password_confirmation) {
      setErrs({ pw: { errors: { password: ['The new passwords do not match.'] } } });
      return;
    }
    setSaving('pw');
    try {
      await api('/auth/password', { method: 'PUT', body: pw });
      toast('Password changed. Other devices have been signed out.');
      setPw(EMPTY_PW);
      setErrs({});
    } catch (err) { setErrs({ pw: err }); } finally { setSaving(null); }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm('Sign out of FAYORA on every device, including this one?')) return;
    setSaving('all');
    await logoutAll();
  };

  const dirty = user && (form.name !== user.name || form.email !== user.email);

  return (
    <>
      <PageTitle title="My profile" subtitle="Your account details, password and sign-in sessions." />

      <div className="mb-6 flex items-center gap-4 rounded-2xl bg-charcoal p-5 text-cream">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-champagne text-lg font-semibold text-charcoal">{initials(user?.name)}</span>
        <div className="min-w-0">
          <p className="truncate text-lg font-medium">{user?.name}</p>
          <p className="truncate text-sm text-cream/60">{user?.email}</p>
          <p className="mt-1 text-xs tracking-wider text-champagne uppercase">
            {user?.role}{user?.created_at && ` · member since ${formatShortDate(user.created_at)}`}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <Section icon={UserRound} title="Account details" text="This is the name staff see in the dashboard and the email you sign in with.">
          <form onSubmit={saveProfile} className="grid max-w-3xl gap-4 md:grid-cols-2">
            <Field label="Full name" error={fieldError(errs.profile, 'name')}>
              <input className="input" required minLength={2} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            </Field>
            <Field label="Email address" error={fieldError(errs.profile, 'email')}>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
            </Field>
            <div><Button type="submit" loading={saving === 'profile'} disabled={!dirty}>Save changes</Button></div>
          </form>
        </Section>

        <Section icon={KeyRound} title="Change password" text="Use at least 8 characters. Changing your password signs you out on all other devices.">
          <form onSubmit={savePassword} className="grid max-w-3xl gap-4 md:grid-cols-3">
            <Field label="Current password" error={fieldError(errs.pw, 'current_password')}>
              <input className="input" type="password" required autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
            </Field>
            <Field label="New password" error={fieldError(errs.pw, 'password')}>
              <input className="input" type="password" minLength={8} required autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
            </Field>
            <Field label="Confirm new password">
              <input className="input" type="password" minLength={8} required autoComplete="new-password" value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} />
            </Field>
            <div><Button type="submit" variant="outline" loading={saving === 'pw'}>Update password</Button></div>
          </form>
        </Section>

        <Section icon={MonitorSmartphone} title="Sign out" text="Sign out of this browser, or end every session if you used a shared or lost device.">
          <div className="flex flex-wrap gap-3">
            <Button icon={LogOut} onClick={logout}>Sign out</Button>
            <Button variant="outline" loading={saving === 'all'} onClick={signOutEverywhere}>Sign out of all devices</Button>
          </div>
        </Section>
      </div>
    </>
  );
}
