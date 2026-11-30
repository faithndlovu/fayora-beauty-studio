import { Link } from 'react-router';
import { ArrowRight, CalendarCheck, Sparkles, Scissors, Star, HeartHandshake, MessageCircle } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useApi } from '../../lib/useApi';
import { whatsappLink } from '../../lib/whatsapp';
import { Button, Stars } from '../../components/ui';
import SectionHeading from '../../components/site/SectionHeading';
import ServiceCard from '../../components/site/ServiceCard';
import ReviewCard from '../../components/site/ReviewCard';

function Hero({ images }) {
  const { settings: s, reviews } = useSite();
  const [a, b] = images;
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute top-10 -right-40 size-[38rem] rounded-full bg-blush-soft/70 blur-3xl" />
      <div className="container-x relative grid items-center gap-14 pt-10 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-28">
        <div className="animate-fade-up">
          <p className="eyebrow">Hair · Beauty · Wellness</p>
          <h1 className="mt-5 text-6xl leading-[0.95] font-medium sm:text-7xl xl:text-8xl">
            Beauty that<br />feels like <em className="font-normal text-blush-deep">you.</em>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-relaxed text-charcoal-soft">
            {s.tagline} Protective styles, flawless wig installs, nourishing treatments, nails and makeup, all in one calm, luxurious studio.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button to="/book" size="lg" icon={CalendarCheck}>Book an appointment</Button>
            <Button to="/services" size="lg" variant="outline">View services & prices</Button>
          </div>
          {reviews.count > 0 && (
            <div className="mt-10 flex items-center gap-4">
              <Stars rating={reviews.average} />
              <p className="text-sm text-charcoal-soft"><strong className="text-charcoal">{reviews.average.toFixed(1)}/5</strong> from {reviews.count} happy clients</p>
            </div>
          )}
        </div>

        <div className="relative mx-auto h-[30rem] w-full max-w-md sm:h-[36rem] lg:max-w-none">
          <div className="absolute top-0 right-0 h-[85%] w-[62%] overflow-hidden rounded-t-full border-[6px] border-white bg-blush shadow-xl">
            {a && <img src={a.image_url} alt={a.title} className="size-full object-cover object-top" />}
          </div>
          <div className="absolute bottom-0 left-0 h-[62%] w-[48%] overflow-hidden rounded-t-full border-[6px] border-white bg-champagne shadow-xl">
            {b && <img src={b.image_url} alt={b.title} className="size-full object-cover object-top" />}
          </div>
          <div className="absolute top-[12%] left-[8%] flex size-28 items-center justify-center rounded-full bg-charcoal text-center text-cream shadow-lg">
            <span className="font-serif text-sm leading-tight italic">Crafted<br />with love</span>
          </div>
          <div className="absolute right-[6%] bottom-[6%] flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
            <span className="flex size-10 items-center justify-center rounded-full bg-champagne-soft"><Sparkles className="size-5 text-champagne-deep" /></span>
            <span className="text-sm"><strong className="block">Book online 24/7</strong><span className="text-charcoal-soft">Instant availability</span></span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { settings: s } = useSite();
  const services = useApi('/services', { featured: 1 });
  const gallery = useApi('/gallery', { featured: 1 });
  const reviews = useApi('/reviews', { per_page: 3 });
  const images = gallery.data || [];
  const wa = whatsappLink(s.whatsapp, `Hi ${s.salon_name}! I'd like to book an appointment.`);

  return (
    <>
      <Hero images={images} />

      {/* Intro */}
      <section className="bg-white py-24">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Welcome to FAYORA</p>
            <h2 className="mt-4 text-4xl leading-tight font-medium sm:text-5xl">A modern studio for hair, beauty & <em className="text-blush-deep">self-care</em></h2>
            <p className="mt-6 leading-relaxed text-charcoal-soft">{s.about}</p>
            <Link to="/contact" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blush-deep hover:gap-3">Visit the studio <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Scissors, title: 'Skilled specialists', text: 'Braiders, wig and colour experts, nail techs and makeup artists.' },
              { icon: HeartHandshake, title: 'Gentle on your hair', text: 'Tension-free techniques and quality, hair-friendly products.' },
              { icon: Star, title: 'Loved by clients', text: 'Every review is from a real client and checked before it’s published.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl bg-cream p-6">
                <Icon className="size-6 text-champagne-deep" />
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-charcoal-soft">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Featured services" title="Our most-loved treatments" text="Transparent pricing and honest timings, so you know exactly what to expect." />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(services.data || []).slice(0, 6).map((svc) => <ServiceCard key={svc.id} service={svc} />)}
          </div>
          <div className="mt-12 text-center"><Button to="/services" variant="outline" icon={ArrowRight}>See full price list</Button></div>
        </div>
      </section>

      {/* Popular hairstyles */}
      {images.length > 0 && (
        <section className="bg-charcoal py-24 text-cream">
          <div className="container-x">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">Popular hairstyles</p>
                <h2 className="mt-3 text-4xl font-medium sm:text-5xl">Fresh from the studio</h2>
              </div>
              <Button to="/gallery" variant="gold" icon={ArrowRight}>View the gallery</Button>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
              {images.slice(0, 4).map((img, i) => (
                <Link key={img.id} to="/gallery" className={`group relative overflow-hidden rounded-3xl ${i % 2 ? 'md:mt-10' : ''}`}>
                  <img src={img.image_url} alt={img.title} className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/80 to-transparent p-5">
                    <p className="font-serif text-xl">{img.title}</p>
                    <p className="text-xs text-cream/70">{img.category?.name}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How booking works */}
      <section className="py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Easy booking" title="Your appointment in three steps" />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              ['01', 'Choose your service', 'Browse our menu and pick the service and stylist you love.'],
              ['02', 'Pick a time', 'Only genuinely available times are shown, so there are no double bookings.'],
              ['03', 'Get confirmed', 'We confirm your appointment and you can check its status any time.'],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-3xl border border-cream-deep bg-white p-8">
                <span className="font-serif text-5xl text-blush">{n}</span>
                <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-charcoal-soft">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {reviews.data?.data?.length > 0 && (
        <section className="bg-blush-soft/50 py-24">
          <div className="container-x">
            <SectionHeading eyebrow="Testimonials" title="Words from our clients" />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {reviews.data.data.map((r) => <ReviewCard key={r.id} review={r} compact />)}
            </div>
            <div className="mt-12 text-center"><Button to="/reviews" variant="outline">Read all reviews</Button></div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-24">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-charcoal px-8 py-16 text-center text-cream sm:px-16">
            <div className="pointer-events-none absolute -top-20 -left-20 size-72 rounded-full border border-champagne/30" />
            <div className="pointer-events-none absolute -right-16 -bottom-24 size-80 rounded-full bg-blush/20 blur-2xl" />
            <p className="eyebrow relative">Ready when you are</p>
            <h2 className="relative mx-auto mt-4 max-w-2xl text-4xl font-medium sm:text-6xl">Treat yourself to something <em className="text-blush">beautiful</em></h2>
            <div className="relative mt-10 flex flex-wrap justify-center gap-3">
              <Button to="/book" variant="blush" size="lg" icon={CalendarCheck}>Book online</Button>
              {wa && <Button href={wa} variant="whatsapp" size="lg" icon={MessageCircle}>Book on WhatsApp</Button>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
