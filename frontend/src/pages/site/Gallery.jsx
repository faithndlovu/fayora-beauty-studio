import { useState } from 'react';
import { ImageOff, ArrowLeftRight } from 'lucide-react';
import { useApi } from '../../lib/useApi';
import PageHeader from '../../components/site/PageHeader';
import Lightbox from '../../components/site/Lightbox';
import { EmptyState, ErrorNote, Spinner } from '../../components/ui';

export default function Gallery() {
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(null);
  const categories = useApi('/categories');
  const params = filter === 'before_after' ? { type: 'before_after' } : filter ? { category: filter } : {};
  const { data: images, loading, error, reload } = useApi('/gallery', params);

  const chips = [
    { value: '', label: 'All' },
    ...(categories.data || []).map((c) => ({ value: c.slug, label: c.name })),
    { value: 'before_after', label: 'Before & after' },
  ];

  return (
    <>
      <PageHeader eyebrow="Our work" title="Gallery">Hairstyles, transformations, braids, wig installs, nails and makeup from our studio.</PageHeader>
      <div className="container-x py-14">
        <div className="flex flex-wrap justify-center gap-2">
          {chips.map((c) => (
            <button key={c.value} onClick={() => setFilter(c.value)}
              className={`rounded-full px-4 py-2 text-sm transition ${filter === c.value ? 'bg-charcoal text-cream' : 'border border-cream-deep bg-white hover:border-blush-deep'}`}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="mt-10">
          <ErrorNote message={error} onRetry={reload} />
          {loading && !images ? <Spinner /> : images?.length === 0 ? (
            <EmptyState icon={ImageOff} title="No photos here yet" text="Check back soon. We’re always adding new looks." />
          ) : (
            <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
              {images?.map((img, i) => (
                <button key={img.id} onClick={() => setOpen(i)} className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-3xl text-left">
                  <img src={img.image_url} alt={img.title} loading="lazy" className={`w-full object-cover transition duration-700 group-hover:scale-105 ${i % 3 === 1 ? 'aspect-[4/5]' : 'aspect-[4/5] md:aspect-[3/4]'}`} />
                  {img.before_image_url && (
                    <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-medium"><ArrowLeftRight className="size-3" /> Before & after</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-charcoal/85 to-transparent p-4 text-cream opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                    <p className="font-serif text-lg">{img.title}</p>
                    {img.caption && <p className="text-xs text-cream/70">{img.caption}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {open !== null && images && <Lightbox items={images} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
