import { Link } from 'react-router';
import { Clock, ArrowRight } from 'lucide-react';
import { formatDuration, formatPrice } from '../../lib/format';
import CategoryIcon from '../CategoryIcon';

export default function ServiceCard({ service }) {
  return (
    <article className="group flex flex-col rounded-3xl border border-cream-deep bg-white p-7 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(48,39,42,0.35)]">
      <div className="flex items-center justify-between">
        <span className="flex size-12 items-center justify-center rounded-full bg-blush-soft text-blush-deep"><CategoryIcon name={service.category?.icon} /></span>
        <span className="text-xs tracking-wider text-charcoal-soft uppercase">{service.category?.name}</span>
      </div>
      <h3 className="mt-6 text-2xl font-semibold">{service.name}</h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-charcoal-soft">{service.description}</p>
      <div className="mt-6 flex items-end justify-between border-t border-cream-deep pt-5">
        <div>
          <p className="font-serif text-2xl font-semibold">{formatPrice(service.price, service.price_from)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-charcoal-soft"><Clock className="size-3.5" />{formatDuration(service.duration_minutes)}</p>
        </div>
        <Link to={`/book?service=${service.id}`} className="flex items-center gap-1.5 text-sm font-medium text-blush-deep transition group-hover:gap-2.5">
          Book <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
