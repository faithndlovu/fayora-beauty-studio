import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Search, CalendarClock, CheckCircle2, XCircle, Hourglass, Sparkles, MessageCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatPrice } from '../../lib/format';
import { whatsappLink } from '../../lib/whatsapp';
import { useSite } from '../../context/SiteContext';
import PageHeader from '../../components/site/PageHeader';
import { Badge, Button, ErrorNote, Field } from '../../components/ui';

const STATUS_INFO = {
  pending: { icon: Hourglass, title: 'Waiting for confirmation', text: 'We’ve received your request and will confirm it shortly.' },
  confirmed: { icon: CheckCircle2, title: 'Your appointment is confirmed', text: 'We look forward to seeing you!' },
  completed: { icon: Sparkles, title: 'Appointment completed', text: 'Thank you for visiting us. We’d love a review!' },
  cancelled: { icon: XCircle, title: 'Appointment cancelled', text: 'This appointment has been cancelled. Please contact us to rebook.' },
};

export default function BookingStatus() {
  const { reference: refParam } = useParams();
  const navigate = useNavigate();
  const { settings: s } = useSite();
  const [reference, setReference] = useState(refParam || '');
  const [phone, setPhone] = useState(refParam ? sessionStorage.getItem(`fayora_phone_${refParam}`) || '' : '');
  const [appt, setAppt] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (ref = reference, ph = phone) => {
    if (!ref || !ph) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api(`/bookings/${encodeURIComponent(ref.trim().toUpperCase())}`, { params: { phone: ph } });
      setAppt(data);
      if (!refParam || refParam !== data.reference) navigate(`/booking/${data.reference}`, { replace: true });
    } catch (e) {
      setAppt(null);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-load right after booking (phone saved for this browser session).
  useEffect(() => { if (refParam && phone) lookup(refParam, phone); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const info = appt && STATUS_INFO[appt.status];
  const wa = appt && whatsappLink(s.whatsapp, `Hi ${s.salon_name}! I have a question about my booking ${appt.reference}.`);

  return (
    <>
      <PageHeader eyebrow="Your booking" title="Check booking status">Enter your booking reference and the phone number you booked with.</PageHeader>
      <div className="container-x max-w-2xl py-14">
        <form onSubmit={(e) => { e.preventDefault(); lookup(); }} className="grid gap-4 rounded-3xl border border-cream-deep bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Reference"><input className="input font-mono uppercase" placeholder="FAY-XXXXXX" value={reference} onChange={(e) => setReference(e.target.value)} required /></Field>
          <Field label="Phone number"><input className="input" type="tel" placeholder="082 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} required /></Field>
          <Button type="submit" loading={loading} icon={Search}>Find</Button>
        </form>
        <div className="mt-6"><ErrorNote message={error} /></div>

        {appt && info && (
          <div className="mt-8 overflow-hidden rounded-3xl border border-cream-deep bg-white animate-fade-up">
            <div className="flex items-center gap-4 bg-blush-soft/60 p-6">
              <info.icon className="size-10 shrink-0 text-blush-deep" />
              <div>
                <h2 className="text-2xl font-semibold">{info.title}</h2>
                <p className="text-sm text-charcoal-soft">{info.text}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-5 p-6 text-sm">
              <div><dt className="text-charcoal-soft">Reference</dt><dd className="font-mono font-semibold">{appt.reference}</dd></div>
              <div><dt className="text-charcoal-soft">Status</dt><dd><Badge status={appt.status} /></dd></div>
              <div><dt className="text-charcoal-soft">Service</dt><dd className="font-medium">{appt.service.name}</dd></div>
              <div><dt className="text-charcoal-soft">Stylist</dt><dd className="font-medium">{appt.stylist.name}</dd></div>
              <div className="col-span-2 flex items-center gap-2"><CalendarClock className="size-4 text-blush-deep" /><span className="font-medium">{formatDate(appt.date)}, {appt.start_time} – {appt.end_time}</span></div>
              <div><dt className="text-charcoal-soft">Price</dt><dd className="font-medium">{formatPrice(appt.price)}</dd></div>
              {appt.cancellation_reason && <div><dt className="text-charcoal-soft">Reason</dt><dd>{appt.cancellation_reason}</dd></div>}
            </dl>
            <div className="flex flex-wrap gap-3 border-t border-cream-deep p-6">
              {appt.status === 'completed' && <Button to="/reviews">Leave a review</Button>}
              {appt.status === 'cancelled' && <Button to="/book">Book again</Button>}
              {wa && <Button href={wa} variant="whatsapp" icon={MessageCircle}>Questions? WhatsApp us</Button>}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
