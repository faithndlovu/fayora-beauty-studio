import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Check, ChevronLeft, ChevronRight, Clock, User, Users, CalendarDays, MessageCircle, CalendarPlus, CircleCheck, Info,
} from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import { whatsappLink } from '../../lib/whatsapp';
import {
  addDays, formatDate, formatDuration, formatPrice, fromMinutes, isoDate, parseDate, toMinutes,
} from '../../lib/format';
import { Button, ErrorNote, Field, Spinner } from '../../components/ui';
import CategoryIcon from '../../components/CategoryIcon';

const STEPS = ['Service', 'Stylist', 'Date & time', 'Your details'];
const MAX_DAYS = 60;
const SLOT_STEP = 30;

function Stepper({ step, onJump }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-4">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = step > n;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 sm:gap-3">
            <button type="button" disabled={!done} onClick={() => onJump(n)}
              className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-medium transition ${step === n ? 'bg-charcoal text-cream' : done ? 'bg-blush text-charcoal hover:bg-blush-deep hover:text-white' : 'bg-white text-charcoal-soft ring-1 ring-cream-deep'}`}>
              {done ? <Check className="size-4" /> : n}
            </button>
            <span className={`hidden text-sm md:block ${step === n ? 'font-medium' : 'text-charcoal-soft'}`}>{label}</span>
            {n < STEPS.length && <span className="h-px flex-1 bg-cream-deep" />}
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ service, stylist, anyStylist, date, time }) {
  return (
    <div className="rounded-3xl bg-charcoal p-7 text-cream">
      <p className="eyebrow">Your appointment</p>
      {!service ? (
        <p className="mt-4 text-sm text-cream/60">Choose a service to get started.</p>
      ) : (
        <dl className="mt-5 space-y-4 text-sm">
          <div><dt className="text-cream/50">Service</dt><dd className="font-serif text-2xl">{service.name}</dd></div>
          <div className="flex gap-8">
            <div><dt className="text-cream/50">Price</dt><dd className="text-lg">{formatPrice(service.price, service.price_from)}</dd></div>
            <div><dt className="text-cream/50">Duration</dt><dd className="text-lg">{formatDuration(service.duration_minutes)}</dd></div>
          </div>
          {(stylist || anyStylist) && <div><dt className="text-cream/50">Stylist</dt><dd>{stylist ? stylist.name : 'First available stylist'}</dd></div>}
          {date && <div><dt className="text-cream/50">Date</dt><dd>{formatDate(date)}</dd></div>}
          {time && <div><dt className="text-cream/50">Time</dt><dd>{time} – {fromMinutes(toMinutes(time) + service.duration_minutes)}</dd></div>}
        </dl>
      )}
    </div>
  );
}

/** Downloadable calendar file so customers can add the appointment to their phone calendar. */
function icsHref(appt, salon, address) {
  const dt = (d, t) => `${d.replace(/-/g, '')}T${t.replace(':', '')}00`;
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FAYORA//Booking//EN', 'BEGIN:VEVENT',
    `UID:${appt.reference}@fayora`, `DTSTART:${dt(appt.date, appt.start_time)}`, `DTEND:${dt(appt.date, appt.end_time)}`,
    `SUMMARY:${appt.service.name} at ${salon}`, `LOCATION:${address || salon}`,
    `DESCRIPTION:Booking reference ${appt.reference}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

function Confirmation({ appointment: a, phone, onReset }) {
  const { settings: s } = useSite();
  const wa = whatsappLink(s.whatsapp, `Hi ${s.salon_name}! I've just booked ${a.service.name} on ${formatDate(a.date)} at ${a.start_time}. My reference is ${a.reference}.`);
  return (
    <div className="mx-auto max-w-2xl py-6 text-center animate-fade-up">
      <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-blush-soft"><CircleCheck className="size-10 text-blush-deep" /></span>
      <h1 className="mt-6 text-5xl font-medium">Booking received!</h1>
      <p className="mt-3 text-charcoal-soft">Thank you, {a.customer?.name?.split(' ')[0]}. Your appointment is <strong>pending</strong>. We’ll confirm it shortly{phone ? ' and you can check its status at any time' : ''}.</p>
      <div className="mt-8 rounded-3xl border border-cream-deep bg-white p-7 text-left">
        <div className="flex items-center justify-between border-b border-cream-deep pb-4">
          <span className="text-sm text-charcoal-soft">Booking reference</span>
          <span className="font-mono text-xl font-semibold tracking-wider">{a.reference}</span>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-charcoal-soft">Service</dt><dd className="font-medium">{a.service.name}</dd></div>
          <div><dt className="text-charcoal-soft">Stylist</dt><dd className="font-medium">{a.stylist.name}</dd></div>
          <div><dt className="text-charcoal-soft">Date</dt><dd className="font-medium">{formatDate(a.date)}</dd></div>
          <div><dt className="text-charcoal-soft">Time</dt><dd className="font-medium">{a.start_time} – {a.end_time}</dd></div>
          <div><dt className="text-charcoal-soft">Price</dt><dd className="font-medium">{formatPrice(a.price)}</dd></div>
          <div><dt className="text-charcoal-soft">Status</dt><dd className="font-medium capitalize text-amber-700">{a.status}</dd></div>
        </dl>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to={`/booking/${a.reference}`} variant="primary">Check booking status</Button>
        <Button href={icsHref(a, s.salon_name, [s.address, s.city].filter(Boolean).join(', '))} variant="outline" icon={CalendarPlus} download={`${a.reference}.ics`}>Add to calendar</Button>
        {wa && <Button href={wa} variant="whatsapp" icon={MessageCircle}>Message us</Button>}
      </div>
      <button onClick={onReset} className="mt-8 text-sm text-blush-deep underline">Book another appointment</button>
    </div>
  );
}

export default function Book() {
  const [params] = useSearchParams();
  const { settings: s, opening_hours: hours } = useSite();
  const toast = useToast();
  const { data: categories, loading: catLoading, error: catError, reload: reloadCats } = useApi('/categories');

  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState(params.get('service') ? Number(params.get('service')) : null);
  const [stylistId, setStylistId] = useState(null); // null = not chosen yet, 0 = any stylist
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [booked, setBooked] = useState(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const services = useMemo(() => (categories || []).flatMap((c) => c.services.map((sv) => ({ ...sv, category: c }))), [categories]);
  const service = services.find((sv) => sv.id === serviceId);

  // Skip straight to stylist selection when arriving from "Book" on a service.
  useEffect(() => { if (service && step === 1 && params.get('service')) setStep(2); }, [service]); // eslint-disable-line react-hooks/exhaustive-deps

  const stylistsQ = useApi('/stylists', { service_id: serviceId }, { enabled: !!serviceId });
  const stylists = stylistsQ.data || [];
  const stylist = stylists.find((st) => st.id === stylistId);

  const availability = useApi('/availability', { service_id: serviceId, date, stylist_id: stylistId || undefined }, { enabled: !!(serviceId && date && stylistId !== null) });
  const freeTimes = useMemo(() => new Set((availability.data?.slots || []).map((sl) => sl.time)), [availability.data]);

  // Every start time in opening hours; those not returned by the API are shown as unavailable.
  const allTimes = useMemo(() => {
    if (!date || !service) return [];
    const h = hours.find((x) => x.day_of_week === parseDate(date).getDay());
    if (!h || h.is_closed) return [];
    const out = [];
    for (let m = toMinutes(h.opens_at); m + service.duration_minutes <= toMinutes(h.closes_at); m += SLOT_STEP) out.push(fromMinutes(m));
    return out;
  }, [date, service, hours]);

  const today = new Date();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, weekOffset * 14 + i)).filter((d) => (d - today) / 864e5 <= MAX_DAYS);
  const isClosed = (d) => hours.find((h) => h.day_of_week === d.getDay())?.is_closed ?? false;

  const chooseService = (id) => { setServiceId(id); setStylistId(null); setTime(null); setStep(2); };
  const chooseStylist = (id) => { setStylistId(id); setTime(null); setStep(3); };
  const reset = () => { setBooked(null); setStep(1); setServiceId(null); setStylistId(null); setDate(null); setTime(null); setSubmitError(null); };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const appt = await api('/bookings', {
        method: 'POST',
        body: { service_id: serviceId, stylist_id: stylistId || null, date, start_time: time, ...form },
      });
      sessionStorage.setItem(`fayora_phone_${appt.reference}`, form.phone);
      setBooked(appt);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.status === 409) {
        toast(err.message, 'error');
        setTime(null);
        setStep(3);
        availability.reload();
      } else {
        setSubmitError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const waMessage = service && [
    `Hi ${s.salon_name}! I'd like to book an appointment.`,
    `Service: ${service.name} (${formatPrice(service.price, service.price_from)})`,
    `Stylist: ${stylist ? stylist.name : 'Any available'}`,
    date ? `Preferred date: ${formatDate(date)}${time ? ` at ${time}` : ''}` : null,
    form.name ? `Name: ${form.name}` : null,
    form.phone ? `Phone: ${form.phone}` : null,
    form.notes ? `Notes: ${form.notes}` : null,
  ].filter(Boolean).join('\n');
  const waLink = service ? whatsappLink(s.whatsapp, waMessage) : null;

  if (booked) return <div className="container-x py-16"><Confirmation appointment={booked} phone={form.phone} onReset={reset} /></div>;

  return (
    <div className="container-x py-12">
      <div className="text-center">
        <p className="eyebrow">Online booking</p>
        <h1 className="mt-3 text-5xl font-medium">Book your appointment</h1>
      </div>
      <div className="mx-auto mt-10 max-w-3xl"><Stepper step={step} onJump={setStep} /></div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {/* Step 1: service */}
          {step === 1 && (
            <section className="animate-fade-up">
              <h2 className="text-3xl font-medium">Choose a service</h2>
              <ErrorNote message={catError} onRetry={reloadCats} />
              {catLoading ? <Spinner /> : (
                <div className="mt-6 space-y-8">
                  {categories?.filter((c) => c.services.length).map((c) => (
                    <div key={c.id}>
                      <h3 className="mb-3 flex items-center gap-2 text-xl font-semibold"><CategoryIcon name={c.icon} className="size-4 text-blush-deep" /> {c.name}</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {c.services.map((sv) => (
                          <button key={sv.id} onClick={() => chooseService(sv.id)}
                            className={`rounded-2xl border bg-white p-5 text-left transition hover:border-blush-deep ${serviceId === sv.id ? 'border-blush-deep ring-2 ring-blush/40' : 'border-cream-deep'}`}>
                            <span className="flex items-start justify-between gap-3">
                              <span className="font-medium">{sv.name}</span>
                              <span className="font-serif text-lg font-semibold whitespace-nowrap">{formatPrice(sv.price, sv.price_from)}</span>
                            </span>
                            <span className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-soft"><Clock className="size-3.5" /> {formatDuration(sv.duration_minutes)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 2: stylist */}
          {step === 2 && service && (
            <section className="animate-fade-up">
              <h2 className="text-3xl font-medium">Choose your stylist</h2>
              <p className="mt-1 text-sm text-charcoal-soft">These team members offer {service.name}.</p>
              {stylistsQ.loading ? <Spinner /> : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <button onClick={() => chooseStylist(0)} className={`flex items-center gap-4 rounded-2xl border bg-white p-5 text-left transition hover:border-blush-deep ${stylistId === 0 ? 'border-blush-deep ring-2 ring-blush/40' : 'border-cream-deep'}`}>
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-champagne-soft"><Users className="size-7 text-champagne-deep" /></span>
                    <span><span className="block font-medium">No preference</span><span className="text-sm text-charcoal-soft">See the most available times</span></span>
                  </button>
                  {stylists.map((st) => (
                    <button key={st.id} onClick={() => chooseStylist(st.id)} className={`flex items-center gap-4 rounded-2xl border bg-white p-5 text-left transition hover:border-blush-deep ${stylistId === st.id ? 'border-blush-deep ring-2 ring-blush/40' : 'border-cream-deep'}`}>
                      {st.photo_url
                        ? <img src={st.photo_url} alt="" className="size-16 shrink-0 rounded-full object-cover" />
                        : <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-blush-soft"><User className="size-7 text-blush-deep" /></span>}
                      <span><span className="block font-medium">{st.name}</span><span className="text-sm text-charcoal-soft">{st.title}</span></span>
                    </button>
                  ))}
                </div>
              )}
              {!stylistsQ.loading && stylists.length === 0 && <p className="mt-6 text-sm text-charcoal-soft">No stylist currently offers this service online. Please contact us on WhatsApp.</p>}
              <Button variant="ghost" className="mt-6" icon={ChevronLeft} onClick={() => setStep(1)}>Change service</Button>
            </section>
          )}

          {/* Step 3: date & time */}
          {step === 3 && service && (
            <section className="animate-fade-up">
              <h2 className="text-3xl font-medium">Pick a date & time</h2>
              <div className="mt-6 rounded-3xl border border-cream-deep bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium"><CalendarDays className="size-4 text-blush-deep" /> {days[0]?.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
                  <span className="flex gap-1">
                    <button disabled={weekOffset === 0} onClick={() => setWeekOffset(weekOffset - 1)} className="rounded-full p-2 hover:bg-cream disabled:opacity-30" aria-label="Earlier dates"><ChevronLeft className="size-5" /></button>
                    <button disabled={weekOffset >= 3} onClick={() => setWeekOffset(weekOffset + 1)} className="rounded-full p-2 hover:bg-cream disabled:opacity-30" aria-label="Later dates"><ChevronRight className="size-5" /></button>
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-7 gap-2">
                  {days.map((d) => {
                    const iso = isoDate(d);
                    const closed = isClosed(d);
                    return (
                      <button key={iso} disabled={closed} onClick={() => { setDate(iso); setTime(null); }}
                        className={`flex flex-col items-center rounded-2xl py-2.5 text-sm transition ${date === iso ? 'bg-charcoal text-cream' : closed ? 'cursor-not-allowed text-charcoal-soft/40 line-through' : 'hover:bg-blush-soft'}`}>
                        <span className="text-[0.65rem] tracking-wider uppercase opacity-70">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                        <span className="text-lg font-medium">{d.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {date && (
                <div className="mt-6 rounded-3xl border border-cream-deep bg-white p-5 sm:p-6">
                  <p className="font-medium">{formatDate(date)}</p>
                  <ErrorNote message={availability.error} onRetry={availability.reload} />
                  {availability.loading ? <Spinner className="py-8" /> : allTimes.length === 0 ? (
                    <p className="mt-3 text-sm text-charcoal-soft">We’re closed on this day.</p>
                  ) : freeTimes.size === 0 ? (
                    <p className="mt-3 text-sm text-charcoal-soft">Fully booked. Please try another day{stylistId ? ' or choose “No preference”' : ''}.</p>
                  ) : (
                    <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {allTimes.map((t) => {
                        const free = freeTimes.has(t);
                        return (
                          <button key={t} disabled={!free} onClick={() => setTime(t)} title={free ? '' : 'Unavailable'}
                            className={`rounded-xl py-2.5 text-sm font-medium transition ${time === t ? 'bg-blush-deep text-white' : free ? 'bg-cream hover:bg-blush-soft' : 'cursor-not-allowed bg-stone-50 text-stone-300 line-through'}`}>
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              <div className="mt-6 flex flex-wrap justify-between gap-3">
                <Button variant="ghost" icon={ChevronLeft} onClick={() => setStep(2)}>Back</Button>
                <Button disabled={!time} onClick={() => setStep(4)}>Continue</Button>
              </div>
            </section>
          )}

          {/* Step 4: details */}
          {step === 4 && service && time && (
            <section className="animate-fade-up">
              <h2 className="text-3xl font-medium">Your details</h2>
              <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl border border-cream-deep bg-white p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name *" error={fieldError(submitError, 'name')}>
                    <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
                  </Field>
                  <Field label="Phone number *" error={fieldError(submitError, 'phone')} hint="We’ll use this to confirm your booking.">
                    <input className="input" required type="tel" placeholder="077 123 4567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" />
                  </Field>
                </div>
                <Field label="Email (optional)" error={fieldError(submitError, 'email')} hint="Get your confirmation by email.">
                  <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
                </Field>
                <Field label="Notes (optional)" error={fieldError(submitError, 'notes')}>
                  <textarea className="input min-h-24" maxLength={500} placeholder="Hair length, inspiration, allergies…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </Field>
                {s.booking_notice && <p className="flex gap-2 rounded-xl bg-champagne-soft p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-champagne-deep" />{s.booking_notice}</p>}
                {submitError && !Object.keys(submitError.errors || {}).length && <ErrorNote message={submitError.message} />}
                <div className="flex flex-wrap justify-between gap-3 pt-2">
                  <Button type="button" variant="ghost" icon={ChevronLeft} onClick={() => setStep(3)}>Back</Button>
                  <Button type="submit" loading={submitting} size="lg">Confirm booking</Button>
                </div>
              </form>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <Summary service={service} stylist={stylist} anyStylist={stylistId === 0} date={date} time={time} />
          {waLink && (
            <div className="rounded-3xl border border-cream-deep bg-white p-6 text-sm">
              <p className="font-medium">Prefer WhatsApp?</p>
              <p className="mt-1 text-charcoal-soft">Send us your booking request with these details already filled in.</p>
              <Button href={waLink} variant="whatsapp" icon={MessageCircle} className="mt-4 w-full">Book via WhatsApp</Button>
            </div>
          )}
          <p className="px-2 text-center text-xs text-charcoal-soft">Already booked? <Link to="/booking" className="text-blush-deep underline">Check your booking</Link></p>
        </aside>
      </div>
    </div>
  );
}
