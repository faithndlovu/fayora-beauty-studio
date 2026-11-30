import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router';
import {
  LayoutDashboard, CalendarDays, CalendarCheck, Scissors, Users, Image, Star, UserRound, Settings, ShieldCheck, LogOut, Menu, X, ExternalLink, UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../lib/format';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/appointments', label: 'Appointments', icon: CalendarCheck },
  { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/admin/customers', label: 'Customers', icon: UserRound },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/gallery', label: 'Gallery', icon: Image },
  { to: '/admin/services', label: 'Services', icon: Scissors, admin: true },
  { to: '/admin/stylists', label: 'Stylists', icon: Users, admin: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings, admin: true },
  { to: '/admin/users', label: 'Users', icon: ShieldCheck, admin: true },
];

export default function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV.filter((n) => !n.admin || isAdmin).map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end}
          className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${isActive ? 'bg-blush text-charcoal' : 'text-cream/70 hover:bg-white/5 hover:text-cream'}`}>
          <Icon className="size-4.5" /> {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[250px_1fr]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col gap-8 bg-charcoal px-4 py-6 transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-2">
          <Link to="/admin" className="leading-none">
            <span className="block font-serif text-2xl font-semibold tracking-[0.25em] text-cream">FAYORA</span>
            <span className="text-[0.6rem] tracking-[0.4em] text-champagne uppercase">Dashboard</span>
          </Link>
          <button className="text-cream lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
        </div>
        {nav}
        <div className="space-y-3 border-t border-white/10 pt-5">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 text-xs text-cream/60 hover:text-cream"><ExternalLink className="size-3.5" /> View website</a>
          <NavLink to="/admin/profile" title="Profile settings"
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-2 py-2 transition ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-champagne text-sm font-semibold text-charcoal">{initials(user?.name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-cream">{user?.name}</span>
              <span className="text-xs text-cream/50 capitalize">{user?.role} · Profile</span>
            </span>
            <UserCog className="size-4 text-cream/50" />
          </NavLink>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-cream/70 transition hover:bg-white/5 hover:text-cream">
            <LogOut className="size-4.5" /> Sign out
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-charcoal/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-cream-deep bg-cream/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-6" /></button>
          <span className="font-serif text-xl tracking-[0.2em]">FAYORA</span>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/admin/profile" aria-label="Profile settings" title="Profile settings" className="flex size-8 items-center justify-center rounded-full bg-champagne text-xs font-semibold text-charcoal">{initials(user?.name)}</Link>
            <button onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-charcoal-soft hover:text-charcoal"><LogOut className="size-5" /></button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-4xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-charcoal-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-cream-deep px-5 py-3 text-sm">
      <span className="text-charcoal-soft">Page {meta.current_page} of {meta.last_page} · {meta.total} total</span>
      <div className="flex gap-2">
        <button disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)} className="rounded-lg border border-cream-deep px-3 py-1 disabled:opacity-40">Previous</button>
        <button disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)} className="rounded-lg border border-cream-deep px-3 py-1 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}
