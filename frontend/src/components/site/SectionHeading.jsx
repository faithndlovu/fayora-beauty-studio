export default function SectionHeading({ eyebrow, title, text, align = 'center' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-xl'}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-4xl leading-tight font-medium sm:text-5xl">{title}</h2>
      {text && <p className="mt-4 text-charcoal-soft">{text}</p>}
    </div>
  );
}
