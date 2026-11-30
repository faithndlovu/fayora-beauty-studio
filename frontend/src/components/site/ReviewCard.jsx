import { Quote } from 'lucide-react';
import { Stars } from '../ui';
import { formatShortDate, initials } from '../../lib/format';

export default function ReviewCard({ review, compact = false }) {
  return (
    <figure className="relative flex h-full flex-col rounded-3xl border border-cream-deep bg-white p-7">
      <Quote className="absolute top-6 right-6 size-8 text-blush-soft" />
      <Stars rating={review.rating} />
      <blockquote className={`mt-4 flex-1 font-serif leading-snug text-charcoal ${compact ? 'text-lg' : 'text-xl'}`}>“{review.comment}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-champagne-soft text-sm font-medium text-champagne-deep">{initials(review.name)}</span>
        <span>
          <span className="block text-sm font-medium">{review.name}</span>
          <span className="block text-xs text-charcoal-soft">{review.service?.name ? `${review.service.name} · ` : ''}{formatShortDate(review.created_at)}</span>
        </span>
      </figcaption>
    </figure>
  );
}
