import { useState } from 'react';
import { Star, MessageSquareHeart } from 'lucide-react';
import { api, fieldError } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import PageHeader from '../../components/site/PageHeader';
import ReviewCard from '../../components/site/ReviewCard';
import { Button, EmptyState, ErrorNote, Field, Spinner, Stars } from '../../components/ui';

function ReviewForm({ services }) {
  const [form, setForm] = useState({ name: '', rating: 0, comment: '', service_id: '' });
  const [hover, setHover] = useState(0);
  const [state, setState] = useState({ loading: false, error: null, done: null });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return setState({ ...state, error: { message: 'Please choose a star rating.', errors: { rating: ['Please choose a star rating.'] } } });
    setState({ loading: true, error: null, done: null });
    try {
      const res = await api('/reviews', { method: 'POST', body: { ...form, service_id: form.service_id || null } });
      setState({ loading: false, error: null, done: res.message });
      setForm({ name: '', rating: 0, comment: '', service_id: '' });
    } catch (err) {
      setState({ loading: false, error: err, done: null });
    }
  };

  if (state.done) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center">
        <MessageSquareHeart className="mx-auto size-10 text-blush-deep" />
        <h3 className="mt-4 text-2xl font-semibold">Thank you!</h3>
        <p className="mt-2 text-sm text-charcoal-soft">{state.done}</p>
        <Button variant="outline" className="mt-6" onClick={() => setState({ loading: false, error: null, done: null })}>Write another</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-7">
      <h3 className="text-2xl font-semibold">Share your experience</h3>
      <Field label="Your rating" error={fieldError(state.error, 'rating')}>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} onMouseEnter={() => setHover(i)} onClick={() => setForm({ ...form, rating: i })} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
              <Star className={`size-8 transition ${(hover || form.rating) >= i ? 'fill-champagne text-champagne' : 'text-cream-deep'}`} />
            </button>
          ))}
        </div>
      </Field>
      <Field label="Name" error={fieldError(state.error, 'name')}><input className="input" value={form.name} onChange={set('name')} required maxLength={80} /></Field>
      <Field label="Service (optional)">
        <select className="input" value={form.service_id} onChange={set('service_id')}>
          <option value="">Select a service</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
      <Field label="Your review" error={fieldError(state.error, 'comment')} hint="At least 10 characters.">
        <textarea className="input min-h-28" value={form.comment} onChange={set('comment')} required minLength={10} maxLength={1000} />
      </Field>
      {state.error && !state.error.errors?.rating && !Object.keys(state.error.errors || {}).length && <ErrorNote message={state.error.message} />}
      <Button type="submit" loading={state.loading} className="w-full">Submit review</Button>
      <p className="text-center text-xs text-charcoal-soft">Reviews are checked by our team before they’re published.</p>
    </form>
  );
}

export default function Reviews() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi('/reviews', { page, per_page: 9 });
  const services = useApi('/services');
  const summary = data?.summary;

  return (
    <>
      <PageHeader eyebrow="Reviews" title="Kind words">What our clients say about their FAYORA experience.</PageHeader>
      <div className="container-x grid gap-10 py-16 lg:grid-cols-[1fr_380px]">
        <div>
          {summary && (
            <div className="mb-8 flex flex-col gap-8 rounded-3xl bg-white p-7 sm:flex-row sm:items-center">
              <div className="text-center sm:pr-8 sm:text-left">
                <p className="font-serif text-6xl font-semibold">{summary.average.toFixed(1)}</p>
                <Stars rating={summary.average} />
                <p className="mt-1 text-sm text-charcoal-soft">{summary.count} reviews</p>
              </div>
              <div className="flex-1 space-y-1.5">
                {Object.entries(summary.distribution).sort((a, b) => b[0] - a[0]).map(([stars, n]) => (
                  <div key={stars} className="flex items-center gap-3 text-sm">
                    <span className="w-10">{stars} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-cream-deep"><span className="block h-full rounded-full bg-champagne" style={{ width: `${summary.count ? (n / summary.count) * 100 : 0}%` }} /></span>
                    <span className="w-6 text-right text-charcoal-soft">{n}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <ErrorNote message={error} onRetry={reload} />
          {loading && !data ? <Spinner /> : data?.data.length === 0 ? (
            <EmptyState icon={MessageSquareHeart} title="No reviews yet" text="Be the first to share your experience." />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">{data?.data.map((r) => <ReviewCard key={r.id} review={r} />)}</div>
          )}
          {data?.meta.last_page > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-sm text-charcoal-soft">Page {data.meta.current_page} of {data.meta.last_page}</span>
              <Button variant="outline" size="sm" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start"><ReviewForm services={services.data || []} /></aside>
      </div>
    </>
  );
}
