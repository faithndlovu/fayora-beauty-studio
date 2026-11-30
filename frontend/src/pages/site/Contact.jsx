import { MapPin, Phone, Mail, Clock, MessageCircle, Navigation } from 'lucide-react';
import { Instagram, Facebook, TikTok } from '../../components/SocialIcons';
import { useSite } from '../../context/SiteContext';
import { whatsappLink } from '../../lib/whatsapp';
import PageHeader from '../../components/site/PageHeader';
import { Button } from '../../components/ui';

export default function Contact() {
  const { settings: s, opening_hours: hours } = useSite();
  const wa = whatsappLink(s.whatsapp, `Hi ${s.salon_name}! I have a question.`);
  const mapQuery = s.map_query || [s.address, s.city].filter(Boolean).join(', ');
  const today = new Date().getDay();

  return (
    <>
      <PageHeader eyebrow="Contact & location" title="Come and see us">We’d love to hear from you. Call, WhatsApp or pop into the studio.</PageHeader>
      <div className="container-x grid gap-8 py-16 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-7">
            <ul className="space-y-5">
              {s.address && <li className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush-soft"><MapPin className="size-5 text-blush-deep" /></span><span><strong className="block font-medium">Address</strong><span className="text-sm text-charcoal-soft">{s.address}{s.city ? `, ${s.city}` : ''}</span></span></li>}
              {s.phone && <li className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush-soft"><Phone className="size-5 text-blush-deep" /></span><span><strong className="block font-medium">Phone</strong><a className="text-sm text-charcoal-soft hover:text-blush-deep" href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></span></li>}
              {s.whatsapp && <li className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush-soft"><MessageCircle className="size-5 text-blush-deep" /></span><span><strong className="block font-medium">WhatsApp</strong><span className="text-sm text-charcoal-soft">{s.whatsapp}</span></span></li>}
              {s.email && <li className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush-soft"><Mail className="size-5 text-blush-deep" /></span><span><strong className="block font-medium">Email</strong><a className="text-sm text-charcoal-soft hover:text-blush-deep" href={`mailto:${s.email}`}>{s.email}</a></span></li>}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              {wa && <Button href={wa} variant="whatsapp" icon={MessageCircle}>WhatsApp us</Button>}
              {s.phone && <Button href={`tel:${s.phone.replace(/\s/g, '')}`} variant="outline" icon={Phone}>Call</Button>}
              {mapQuery && <Button href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`} variant="outline" icon={Navigation}>Directions</Button>}
            </div>
          </div>

          <div className="rounded-3xl bg-white p-7">
            <h2 className="flex items-center gap-2 text-2xl font-semibold"><Clock className="size-5 text-champagne-deep" /> Opening hours</h2>
            <ul className="mt-4 divide-y divide-cream-deep text-sm">
              {hours.map((h) => (
                <li key={h.day_of_week} className={`flex justify-between py-2.5 ${h.day_of_week === today ? 'font-semibold text-blush-deep' : ''}`}>
                  <span>{h.day}{h.day_of_week === today ? ' (today)' : ''}</span>
                  <span>{h.is_closed ? 'Closed' : `${h.opens_at} – ${h.closes_at}`}</span>
                </li>
              ))}
            </ul>
          </div>

          {(s.instagram || s.facebook || s.tiktok) && (
            <div className="flex flex-wrap gap-3">
              {s.instagram && <Button href={s.instagram} variant="outline" icon={Instagram}>Instagram</Button>}
              {s.facebook && <Button href={s.facebook} variant="outline" icon={Facebook}>Facebook</Button>}
              {s.tiktok && <Button href={s.tiktok} variant="outline" icon={TikTok}>TikTok</Button>}
            </div>
          )}
        </div>

        <div className="min-h-[420px] overflow-hidden rounded-3xl border-[6px] border-white bg-cream-deep shadow-sm">
          {mapQuery ? (
            <iframe title="Map showing the salon location" className="size-full min-h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} />
          ) : <div className="flex h-full items-center justify-center text-charcoal-soft">Add an address in the dashboard to show the map.</div>}
        </div>
      </div>
    </>
  );
}
