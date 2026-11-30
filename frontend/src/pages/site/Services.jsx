import { Link } from 'react-router';
import { Clock, ArrowRight } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import { formatDuration, formatPrice } from '../../lib/format';
import PageHeader from '../../components/site/PageHeader';
import CategoryIcon from '../../components/CategoryIcon';
import { Button, ErrorNote, Spinner } from '../../components/ui';
import { useSite } from '../../context/SiteContext';

export default function Services() {
  const { data: categories, loading, error, reload } = useApi('/categories');
  const { settings } = useSite();

  return (
    <>
      <PageHeader eyebrow="Services & pricing" title="Our menu">
        Prices are in US dollars (USD). Prices marked “from” depend on length, size or hair type. We’ll confirm the exact price when we confirm your booking.
      </PageHeader>

      {categories && (
        <nav className="sticky top-20 z-30 border-b border-cream-deep bg-cream/95 backdrop-blur">
          <div className="container-x flex gap-2 overflow-x-auto py-3">
            {categories.filter((c) => c.services.length).map((c) => (
              <a key={c.id} href={`#${c.slug}`} className="flex shrink-0 items-center gap-2 rounded-full border border-cream-deep bg-white px-4 py-2 text-sm hover:border-blush-deep hover:text-blush-deep">
                <CategoryIcon name={c.icon} className="size-4" /> {c.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="container-x py-16">
        {loading && <Spinner />}
        <ErrorNote message={error} onRetry={reload} />
        <div className="space-y-20">
          {categories?.filter((c) => c.services.length).map((c) => (
            <section key={c.id} id={c.slug} className="scroll-mt-40">
              <div className="flex items-center gap-4">
                <span className="flex size-14 items-center justify-center rounded-full bg-blush-soft text-blush-deep"><CategoryIcon name={c.icon} className="size-6" /></span>
                <div>
                  <h2 className="text-4xl font-medium">{c.name}</h2>
                  {c.description && <p className="text-sm text-charcoal-soft">{c.description}</p>}
                </div>
              </div>
              <div className="mt-8 divide-y divide-cream-deep rounded-3xl border border-cream-deep bg-white">
                {c.services.map((s) => (
                  <div key={s.id} className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:p-7">
                    <div className="flex-1">
                      <h3 className="text-2xl font-semibold">{s.name}</h3>
                      <p className="mt-1 max-w-2xl text-sm text-charcoal-soft">{s.description}</p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-charcoal-soft"><Clock className="size-3.5" /> {formatDuration(s.duration_minutes)}</p>
                    </div>
                    <div className="flex items-center gap-5 sm:flex-col sm:items-end sm:gap-2">
                      <p className="font-serif text-3xl font-semibold whitespace-nowrap">{formatPrice(s.price, s.price_from)}</p>
                      <Link to={`/book?service=${s.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-sm text-cream hover:bg-blush-deep">
                        Book <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
        {settings.booking_notice && (
          <p className="mx-auto mt-16 max-w-2xl rounded-2xl bg-champagne-soft px-6 py-4 text-center text-sm text-charcoal">{settings.booking_notice}</p>
        )}
        <div className="mt-12 text-center"><Button to="/book" size="lg">Book an appointment</Button></div>
      </div>
    </>
  );
}
