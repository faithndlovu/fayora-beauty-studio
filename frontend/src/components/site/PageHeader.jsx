export default function PageHeader({ eyebrow, title, children }) {
  return (
    <section className="relative overflow-hidden bg-blush-soft/60">
      <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full border border-champagne/40" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 size-72 rounded-full bg-blush/20 blur-2xl" />
      <div className="container-x relative py-16 text-center sm:py-20">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 text-5xl font-medium sm:text-6xl">{title}</h1>
        {children && <div className="mx-auto mt-4 max-w-2xl text-charcoal-soft">{children}</div>}
      </div>
    </section>
  );
}
