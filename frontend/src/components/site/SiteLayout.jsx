import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Menu, X, MapPin, Phone, Mail, Clock, MessageCircle } from 'lucide-react';
import { Instagram, Facebook, TikTok } from '../SocialIcons';
import { useSite } from '../../context/SiteContext';
import { whatsappLink } from '../../lib/whatsapp';
import { Button } from '../ui';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services & Pricing' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/contact', label: 'Contact' },
];

export function Logo({ light = false }) {
  return (
    <Link to="/" className="group flex flex-col leading-none" aria-label="FAYORA Beauty Studio home">
      <span className={`font-serif text-[1.7rem] font-semibold tracking-[0.28em] ${light ? 'text-cream' : 'text-charcoal'}`}>FAYORA</span>
      <span className="mt-0.5 text-[0.6rem] tracking-[0.45em] text-champagne-deep uppercase">Beauty Studio</span>
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-40 transition-all ${scrolled ? 'bg-cream/90 shadow-[0_1px_0_rgba(48,39,42,0.06)] backdrop-blur-md' : 'bg-cream'}`}>
      <div className="container-x flex h-20 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => `text-sm tracking-wide transition hover:text-blush-deep ${isActive ? 'text-blush-deep' : 'text-charcoal'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden lg:block"><Button to="/book" variant="primary">Book appointment</Button></div>
        <button className="rounded-full p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-cream-deep bg-cream px-5 pb-6 lg:hidden">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `block border-b border-cream-deep py-3.5 font-serif text-xl ${isActive ? 'text-blush-deep' : ''}`}>
              {n.label}
            </NavLink>
          ))}
          <Button to="/book" className="mt-5 w-full">Book appointment</Button>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { settings: s, opening_hours: hours } = useSite();
  const year = new Date().getFullYear();
  return (
    <footer className="bg-charcoal text-cream/80">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">{s.tagline}</p>
          <div className="mt-6 flex gap-3">
            {s.instagram && <a href={s.instagram} target="_blank" rel="noreferrer" className="rounded-full border border-cream/20 p-2.5 hover:border-champagne hover:text-champagne" aria-label="Instagram"><Instagram className="size-4" /></a>}
            {s.facebook && <a href={s.facebook} target="_blank" rel="noreferrer" className="rounded-full border border-cream/20 p-2.5 hover:border-champagne hover:text-champagne" aria-label="Facebook"><Facebook className="size-4" /></a>}
            {s.tiktok && <a href={s.tiktok} target="_blank" rel="noreferrer" className="rounded-full border border-cream/20 p-2.5 hover:border-champagne hover:text-champagne" aria-label="TikTok"><TikTok className="size-4" /></a>}
          </div>
        </div>
        <div>
          <h3 className="mb-4 text-xl text-cream">Visit us</h3>
          <ul className="space-y-3 text-sm">
            {s.address && <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-champagne" />{s.address}{s.city ? `, ${s.city}` : ''}</li>}
            {s.phone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-champagne" /><a href={`tel:${s.phone.replace(/\s/g, '')}`} className="hover:text-champagne">{s.phone}</a></li>}
            {s.email && <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-champagne" /><a href={`mailto:${s.email}`} className="hover:text-champagne">{s.email}</a></li>}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-xl text-cream"><Clock className="size-4 text-champagne" /> Opening hours</h3>
          <ul className="space-y-1.5 text-sm">
            {hours.map((h) => (
              <li key={h.day_of_week} className="flex justify-between gap-4">
                <span>{h.day}</span>
                <span className={h.is_closed ? 'text-cream/40' : ''}>{h.is_closed ? 'Closed' : `${h.opens_at} – ${h.closes_at}`}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-xl text-cream">Explore</h3>
          <ul className="space-y-2 text-sm">
            {NAV.slice(1).map((n) => <li key={n.to}><Link to={n.to} className="hover:text-champagne">{n.label}</Link></li>)}
            <li><Link to="/book" className="hover:text-champagne">Book online</Link></li>
            <li><Link to="/booking" className="hover:text-champagne">Check my booking</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-x flex flex-col justify-between gap-2 py-6 text-xs text-cream/50 sm:flex-row">
          <span>© {year} {s.salon_name}. All rights reserved.</span>
          <Link to="/admin" className="hover:text-champagne">Staff login</Link>
        </div>
      </div>
    </footer>
  );
}

function WhatsAppFloat() {
  const { settings } = useSite();
  const link = whatsappLink(settings.whatsapp, `Hi ${settings.salon_name}! I'd like to make an enquiry.`);
  if (!link) return null;
  return (
    <a href={link} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
      className="fixed right-5 bottom-5 z-30 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105">
      <MessageCircle className="size-7" />
    </a>
  );
}

export default function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
