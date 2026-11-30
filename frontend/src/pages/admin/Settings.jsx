import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Building2, Clock } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import { PageTitle } from '../../components/admin/AdminLayout';
import { Button, ErrorNote, Field, Spinner } from '../../components/ui';

const FIELDS = [
  ['salon_name', 'Salon name'], ['tagline', 'Tagline'], ['address', 'Street address'], ['city', 'City & postal code'],
  ['phone', 'Phone number'], ['whatsapp', 'WhatsApp number'], ['email', 'Email'], ['map_query', 'Google Maps search (address or place name)'],
  ['instagram', 'Instagram URL'], ['facebook', 'Facebook URL'], ['tiktok', 'TikTok URL'],
];

function Section({ icon: Icon, title, children }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 flex items-center gap-2 text-2xl font-semibold"><Icon className="size-5 text-blush-deep" />{title}</h2>
      {children}
    </section>
  );
}

export default function Settings() {
  const toast = useToast();
  const site = useSite();
  const { data, loading, error, reload } = useApi('/admin/settings');
  const [form, setForm] = useState(null);
  const [hours, setHours] = useState(null);
  const [errs, setErrs] = useState({});
  const [saving, setSaving] = useState(null);

  useEffect(() => { if (data) { setForm(data.settings); setHours(data.opening_hours); } }, [data]);

  const saveDetails = async (e) => {
    e.preventDefault();
    setSaving('details');
    try {
      await api('/admin/settings', { method: 'PUT', body: form });
      toast('Business details saved');
      setErrs({}); site.reload(); reload();
    } catch (err) { setErrs({ details: err }); } finally { setSaving(null); }
  };
  const saveHours = async () => {
    setSaving('hours');
    try {
      await api('/admin/settings/hours', { method: 'PUT', body: { opening_hours: hours.map(({ day_of_week, is_closed, opens_at, closes_at }) => ({ day_of_week, is_closed, opens_at: is_closed ? null : opens_at, closes_at: is_closed ? null : closes_at })) } });
      toast('Opening hours saved');
      setErrs({}); site.reload(); reload();
    } catch (err) { setErrs({ hours: err }); } finally { setSaving(null); }
  };

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorNote message={error} onRetry={reload} />;
  if (!form || !hours) return null;

  return (
    <>
      <PageTitle title="Settings" subtitle="Business details and opening hours." />
      <div className="space-y-6">
        <Section icon={Building2} title="Business details">
          <form onSubmit={saveDetails} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {FIELDS.map(([key, label]) => (
                <Field key={key} label={label} error={fieldError(errs.details, key)}>
                  <input className="input" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required={key === 'salon_name'} />
                </Field>
              ))}
            </div>
            <Field label="About the salon (home page)" error={fieldError(errs.details, 'about')}><textarea className="input min-h-28" value={form.about || ''} onChange={(e) => setForm({ ...form, about: e.target.value })} /></Field>
            <Field label="Booking notice (shown on the booking form)"><textarea className="input min-h-16" value={form.booking_notice || ''} onChange={(e) => setForm({ ...form, booking_notice: e.target.value })} /></Field>
            {form.map_query && (
              <iframe title="Map preview" className="h-56 w-full rounded-2xl border border-cream-deep" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(form.map_query)}&output=embed`} />
            )}
            <Button type="submit" loading={saving === 'details'}>Save details</Button>
          </form>
        </Section>

        <Section icon={Clock} title="Opening hours">
          <p className="-mt-3 mb-4 text-sm text-charcoal-soft">Online bookings are only offered during these hours. Stylists can have their own hours within them.</p>
          <div className="divide-y divide-cream-deep rounded-2xl border border-cream-deep">
            {hours.map((h, i) => (
              <div key={h.day_of_week} className="flex flex-wrap items-center gap-4 px-4 py-3 text-sm">
                <span className="w-28 font-medium">{h.day}</span>
                <label className="flex items-center gap-2"><input type="checkbox" checked={!h.is_closed} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, is_closed: !e.target.checked, opens_at: x.opens_at || '09:00', closes_at: x.closes_at || '17:00' } : x)))} /> Open</label>
                {!h.is_closed && <>
                  <input type="time" className="rounded-lg border border-cream-deep px-2 py-1" value={h.opens_at || ''} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, opens_at: e.target.value } : x)))} />
                  <span>to</span>
                  <input type="time" className="rounded-lg border border-cream-deep px-2 py-1" value={h.closes_at || ''} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, closes_at: e.target.value } : x)))} />
                </>}
                {h.is_closed && <span className="text-charcoal-soft">Closed</span>}
              </div>
            ))}
          </div>
          {errs.hours && <div className="mt-3"><ErrorNote message={errs.hours.message} /></div>}
          <Button className="mt-4" loading={saving === 'hours'} onClick={saveHours}>Save opening hours</Button>
        </Section>

        <p className="text-sm text-charcoal-soft">
          Looking for your password or account details? They’re on <Link to="/admin/profile" className="font-medium text-blush-deep underline">your profile</Link>.
        </p>
      </div>
    </>
  );
}
