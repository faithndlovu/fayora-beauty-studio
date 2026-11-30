import { useEffect } from 'react';
import { Link } from 'react-router';
import { Loader2, X, Star } from 'lucide-react';
import { STATUS_STYLES } from '../lib/format';

const BUTTON = {
  primary: 'bg-charcoal text-cream hover:bg-charcoal/90',
  blush: 'bg-blush text-charcoal hover:bg-blush-deep hover:text-white',
  gold: 'bg-champagne text-charcoal hover:bg-champagne-deep hover:text-white',
  outline: 'border border-charcoal/20 bg-white text-charcoal hover:border-charcoal/40',
  ghost: 'text-charcoal hover:bg-cream-deep/60',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  whatsapp: 'bg-[#25D366] text-white hover:bg-[#1ebe5b]',
};
const SIZES = { sm: 'px-3 py-1.5 text-sm', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3.5 text-base' };

export function Button({ variant = 'primary', size = 'md', to, href, loading, className = '', children, icon: Icon, ...props }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} {...props}>{content}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noreferrer" {...props}>{content}</a>;
  return <button className={cls} disabled={loading || props.disabled} {...props}>{content}</button>;
}

export function Field({ label, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-charcoal-soft">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Spinner({ className = '' }) {
  return <div className={`flex justify-center py-12 ${className}`}><Loader2 className="size-7 animate-spin text-blush-deep" /></div>;
}

export function Badge({ status, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${STATUS_STYLES[status] || 'bg-cream-deep text-charcoal ring-cream-deep'}`}>
      {children || status}
    </span>
  );
}

export function Stars({ rating, size = 'size-4' }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${size} ${i <= Math.round(rating) ? 'fill-champagne text-champagne' : 'text-cream-deep'}`} />
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl animate-fade-up sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-cream-deep px-6 py-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-cream" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-cream-deep px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <div className="mb-4 rounded-full bg-blush-soft p-4"><Icon className="size-7 text-blush-deep" /></div>}
      <h3 className="text-xl font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-charcoal-soft">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span>{message}</span>
      {onRetry && <button onClick={onRetry} className="font-medium underline">Try again</button>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm">
      <span className="relative">
        <input type="checkbox" className="peer sr-only" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-6 w-11 rounded-full bg-cream-deep transition peer-checked:bg-blush-deep" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      {label}
    </label>
  );
}
