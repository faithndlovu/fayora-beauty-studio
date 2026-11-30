import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Before/after slider: drag the handle to compare. */
export function BeforeAfter({ before, after, title }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl select-none">
      <img src={after} alt={`${title} after`} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt={`${title} before`} className="absolute inset-0 size-full object-cover" />
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-charcoal shadow-lg">
          <ChevronLeft className="size-4" /><ChevronRight className="-ml-1 size-4" />
        </span>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-charcoal/80 px-3 py-1 text-xs text-cream">Before</span>
      <span className="absolute top-3 right-3 rounded-full bg-blush px-3 py-1 text-xs text-charcoal">After</span>
      <input type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0" aria-label="Compare before and after" />
    </div>
  );
}

export default function Lightbox({ items, index, onClose, onIndex }) {
  const item = items[index];
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, onIndex]);
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 p-4 backdrop-blur" onClick={onClose}>
      <button className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close"><X className="size-6" /></button>
      {items.length > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length); }} className="absolute left-3 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:left-8" aria-label="Previous"><ChevronLeft className="size-6" /></button>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length); }} className="absolute right-3 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:right-8" aria-label="Next"><ChevronRight className="size-6" /></button>
        </>
      )}
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        {item.before_image_url
          ? <BeforeAfter before={item.before_image_url} after={item.image_url} title={item.title} />
          : <img src={item.image_url} alt={item.title} className="max-h-[75vh] w-full rounded-2xl object-cover" />}
        <div className="mt-4 text-center text-cream">
          <p className="font-serif text-2xl">{item.title}</p>
          {item.caption && <p className="mt-1 text-sm text-cream/70">{item.caption}</p>}
        </div>
      </div>
    </div>
  );
}
