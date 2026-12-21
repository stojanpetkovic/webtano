import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BellRing, LayoutTemplate, MapPin, Target } from 'lucide-react';
import { alternates, jsonLd, ogImage } from '@/lib/seo';
import { CountUp } from '@/components/site/CountUp';
import { FaqList } from '@/components/site/FaqList';
import { HeroScene } from '@/components/site/HeroScene';
import { Reveal } from '@/components/site/Reveal';
import { caseStudiesIn } from '@/content/work';
import type { T } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n-site';

// Every figure here comes from the clients' own tracking or a Lighthouse run; see content/work.ts.
const stats = (t: T) => [
  { value: t('1,010', '1.010'), label: t('tracked enquiries for one client', 'praćenih upita za jednog klijenta') },
  { value: t('11.2%', '11,2%'), label: t('of visitors picked up the phone', 'posetilaca je pozvalo telefonom') },
  { value: t('4.9★', '4,9★'), label: t('client rating, 427 Google reviews', 'ocena klijenta iz 427 Google recenzija') },
  { value: '100', label: t('Lighthouse SEO score on every client site', 'Lighthouse SEO ocena na svakom sajtu klijenta') },
];

const services = (t: T) => [
  {
    icon: LayoutTemplate,
    title: t('Websites that sell', 'Sajtovi koji prodaju'),
    text: t(
      'Designed for your business, not from a template. Opens in a second on any phone, with your offer, reviews and phone number on the first screen.',
      'Dizajn napravljen za vašu firmu, a ne iz šablona. Otvara se za sekundu na svakom telefonu, sa ponudom, recenzijama i brojem telefona na prvom ekranu.',
    ),
    tags: [t('Custom design', 'Dizajn po meri'), t('Mobile first', 'Prvo za telefon'), 'Next.js'],
  },
  {
    icon: MapPin,
    title: t('SEO and AI search', 'SEO i AI pretraga'),
    text: t(
      'Be the business Google, Maps and ChatGPT recommend, with a page for every service and place you cover, written the way people search.',
      'Budite firma koju preporučuju Google, Mape i ChatGPT, uz stranicu za svaku uslugu i mesto u kom radite, napisanu onako kako ljudi pretražuju.',
    ),
    tags: [t('Local SEO', 'Lokalni SEO'), t('Technical SEO', 'Tehnički SEO'), 'Google Business'],
  },
  {
    icon: Target,
    title: 'Google Ads',
    text: t(
      'Ads in front of people who are ready to buy, only where you work, with every call and enquiry traced back to the search that brought it.',
      'Oglasi pred ljudima koji su spremni da kupe, samo tamo gde radite, a svaki poziv i upit vezan je za pretragu koja ga je donela.',
    ),
    tags: [t('Search ads', 'Oglasi u pretrazi'), t('Conversion tracking', 'Praćenje konverzija')],
  },
  {
    icon: BellRing,
    title: t('Tracking and reports', 'Praćenje i izveštaji'),
    text: t(
      'Every enquiry and call reaches you the moment it happens, and one plain monthly report shows what came in and what each one cost.',
      'Svaki upit i poziv stiže vam istog trenutka, a jedan jasan mesečni izveštaj pokazuje šta je stiglo i koliko je koštalo.',
    ),
    tags: [t('Call tracking', 'Praćenje poziva'), t('Monthly report', 'Mesečni izveštaj')],
  },
];

const steps = (t: T) => [
  {
    title: t('A short call', 'Kratak razgovor'),
    text: t(
      'You tell us about your business and goals. We look at your current site and your strongest competitors before we talk.',
      'Ispričate nam o firmi i ciljevima. Pre razgovora pregledamo vaš sadašnji sajt i najjaču konkurenciju.',
    ),
  },
  {
    title: t('One clear proposal', 'Jasna ponuda'),
    text: t('One document: what we build, when it is ready and one fixed price. No surprises later.', 'Jedan dokument: šta pravimo, kada je gotovo i jedna fiksna cena. Bez iznenađenja kasnije.'),
  },
  {
    title: t('Design and build', 'Dizajn i izrada'),
    text: t(
      'You follow every step on a preview link. Your old site stays live, and its addresses are redirected so you keep your Google rankings.',
      'Svaki korak pratite preko linka. Stari sajt radi do kraja, a stare adrese preusmeravamo da ne izgubite pozicije na Google-u.',
    ),
  },
  {
    title: t('Launch and growth', 'Pokretanje i rast'),
    text: t(
      'Tracking runs from day one. Each month you see what came in, and we put the effort where it brings customers.',
      'Praćenje radi od prvog dana. Svakog meseca vidite šta je stiglo, a trud usmeravamo tamo gde donosi klijente.',
    ),
  },
];

const faqs = (t: T) => [
  {
    q: t('How much does a website cost?', 'Koliko košta sajt?'),
    a: t(
      'It depends on what the site has to do. After a short call you get one fixed price in writing, before any work starts, with no hidden costs later.',
      'Zavisi od toga šta sajt treba da radi. Posle kratkog razgovora dobijate jednu fiksnu cenu napismeno, pre početka rada, bez skrivenih troškova kasnije.',
    ),
  },
  {
    q: t('How long does it take?', 'Koliko traje izrada?'),
    a: t(
      'It depends on the size of the site: a few pages go quickly, a site with a page for every service and location takes longer. The proposal gives you an exact date.',
      'Zavisi od veličine sajta: nekoliko stranica ide brzo, a sajt sa stranicom za svaku uslugu i lokaciju traje duže. U ponudi dobijate tačan rok.',
    ),
  },
  {
    q: t('Who owns the website?', 'Čiji je sajt?'),
    a: t(
      'You do. The domain, the code and the hosting are in your name from day one. If you ever leave, you take everything with you.',
      'Vaš. Domen, kod i hosting su na vaše ime od prvog dana. Ako jednog dana odete, sve nosite sa sobom.',
    ),
  },
  {
    q: t('What happens to my current site and Google rankings?', 'Šta biva sa sadašnjim sajtom i pozicijama na Google-u?'),
    a: t(
      'Your current site stays live until the new one is ready. Content moves over and old pages are redirected, so nothing that ranks today gets lost.',
      'Postojeći sajt radi dok novi ne bude spreman. Sadržaj prenosimo, a stare adrese preusmeravamo, pa ne gubite ništa što se danas dobro rangira.',
    ),
  },
  {
    q: t('Do you work with businesses outside Serbia?', 'Da li radite i sa firmama van Srbije?'),
    a: t(
      'Yes. We work with clients in Serbia and the United States, in English and Serbian, and everything runs online.',
      'Da. Radimo sa klijentima u Srbiji i u SAD, na srpskom i engleskom, a sve se odvija onlajn.',
    ),
  },
];

const primary =
  'group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-4 font-semibold text-ink-950 shadow-glow transition duration-300 hover:-translate-y-0.5 hover:bg-white';
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 font-semibold text-white ring-1 ring-white/20 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/10 hover:ring-white/40';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { lang, lp } = await getI18n();
  return { alternates: alternates(lang, '/'), openGraph: { url: lp('/'), images: [ogImage(lang)] } };
}

export default async function HomePage() {
  const { lang, t, lp } = await getI18n();
  const projects = caseStudiesIn(lang);
  const statement = t(
    'Most websites look fine and still lose customers. We build the ones that open in a second, show up on Google and turn a visit into a call.',
    'Većina sajtova izgleda lepo, a ipak gubi klijente. Mi pravimo one koji se otvore za sekundu, pojave se na Google-u i posetu pretvore u poziv.',
  );
  const headline = lang === 'sr' ? ['Sajtovi koji', 'donose'] : ['Websites that', 'bring in'];
  const marquee = [t('Web design', 'Web dizajn'), ...projects.map((p) => p.client), 'SEO', 'Google Ads', t('AI search', 'AI pretraga'), t('Call tracking', 'Praćenje poziva')];

  return (
    <>
      {/* Hero: full screen, the light-point sphere behind the headline. */}
      <section className="bg-spotlight relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden text-white">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="hero-aurora hero-aurora-a" />
          <div className="hero-aurora hero-aurora-b" />
          <div className="hero-core" />
          <div className="grid-lines absolute inset-0" />
        </div>
        <HeroScene />
        <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pt-16 pb-10 sm:px-8 lg:pt-10">
          <p className="fade-in inline-flex w-fit items-center gap-2.5 rounded-full bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-white/70 uppercase ring-1 ring-white/10 backdrop-blur" style={{ '--d': '0.05s' } as React.CSSProperties}>
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent" aria-hidden />
            {t('Digital studio · Taking new projects', 'Digitalni studio · Primamo nove projekte')}
          </p>
          <h1 className="rise mt-7 max-w-4xl font-display text-[clamp(3rem,9vw,7.5rem)] leading-[0.95] tracking-[-0.05em]">
            {headline.map((line, i) => (
              <span key={line}>
                <span style={{ '--i': i } as React.CSSProperties}>{line}</span>
              </span>
            ))}
            <span>
              <span className="text-gradient" style={{ '--i': 2 } as React.CSSProperties}>
                {t('customers.', 'klijente.')}
              </span>
            </span>
          </h1>
          <p className="fade-in mt-8 max-w-xl text-lg leading-relaxed text-pretty text-white/65 sm:text-xl" style={{ '--d': '0.7s' } as React.CSSProperties}>
            {t(
              'We design and build fast, modern websites for small and local businesses, then bring them visitors through SEO and Google Ads, with every call and enquiry measured.',
              'Dizajniramo i pravimo brze, moderne sajtove za male i lokalne firme, a zatim im dovodimo posetioce kroz SEO i Google oglase. Svaki poziv i upit je izmeren.',
            )}
          </p>
          <div className="fade-in mt-10 flex flex-col gap-3 sm:flex-row" style={{ '--d': '0.9s' } as React.CSSProperties}>
            <Link href={lp('/contact')} className={primary}>
              {t('Start a project', 'Započnimo projekat')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href={lp('/work')} className={secondary}>
              {t('See our projects', 'Pogledajte projekte')}
            </Link>
          </div>
        </div>

        {/* Proof along the bottom edge of the first screen. */}
        <div className="fade-in relative border-t border-white/10 bg-ink-975/40 backdrop-blur-md" style={{ '--d': '1.1s' } as React.CSSProperties}>
          <dl className="mx-auto grid max-w-7xl grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
            {stats(t).map((s, i) => (
              <div key={s.label} className={`flex flex-col-reverse py-5 sm:py-6 ${i % 2 ? 'pl-5 sm:pl-8' : ''} ${i ? 'lg:border-l lg:border-white/10 lg:pl-8' : ''} ${i > 1 ? 'border-t border-white/10 lg:border-t-0' : ''}`}>
                <dt className="mt-1 text-xs leading-snug text-white/50 sm:text-sm">{s.label}</dt>
                <dd className="font-display text-2xl text-white sm:text-3xl">
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Moving band: what we do and who we have done it for. */}
      <div className="relative overflow-hidden border-b border-white/10 bg-ink-975 py-6" aria-hidden>
        <div className="flex w-max animate-marquee gap-12 pr-12 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          {[...marquee, ...marquee].map((word, i) => (
            <span key={i} className="flex items-center gap-12 font-display text-2xl whitespace-nowrap text-white/35 sm:text-3xl">
              {word}
              <span className="h-1.5 w-1.5 rounded-full bg-accent/70" />
            </span>
          ))}
        </div>
      </div>

      {/* Statement: the words light up one by one as they scroll through the screen. */}
      <section className="relative px-5 py-28 sm:px-8 sm:py-40">
        <div className="mx-auto max-w-5xl">
          <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('Why WebTano', 'Zašto WebTano')}</p>
          <p className="word-light mt-6 font-display text-[clamp(1.8rem,4.4vw,3.6rem)] leading-[1.12] text-white">
            {statement.split(' ').map((w, i) => (
              <span key={i}>{w} </span>
            ))}
          </p>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="relative scroll-mt-20 px-5 pb-28 sm:px-8 sm:pb-40">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 border-t border-white/10 pt-10 md:flex-row md:items-end">
            <Reveal>
              <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('What we do', 'Šta radimo')}</p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl text-balance text-white sm:text-5xl">
                {t('Everything your business needs online, in one place', 'Sve što vašoj firmi treba na internetu, na jednom mestu')}
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="max-w-sm text-white/55">
                {t('One team for the website, the search results and the ads, so nothing gets lost between agencies.', 'Jedan tim za sajt, pretragu i oglase, pa se ništa ne gubi između agencija.')}
              </p>
            </Reveal>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-2">
            {services(t).map((s, i) => (
              <Reveal key={s.title} delay={i * 90}>
                <article className="glass spot group h-full overflow-hidden rounded-3xl p-7 transition duration-500 sm:p-10">
                  <div className="flex items-start justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20 transition duration-500 group-hover:bg-accent group-hover:text-ink-950">
                      <s.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-mono text-sm text-white/25">0{i + 1}</span>
                  </div>
                  <h3 className="mt-10 font-display text-2xl text-white sm:text-3xl">{s.title}</h3>
                  <p className="mt-4 max-w-md leading-relaxed text-white/60">{s.text}</p>
                  <ul className="mt-8 flex flex-wrap gap-2">
                    {s.tags.map((tag) => (
                      <li key={tag} className="rounded-full px-3 py-1 text-xs text-white/60 ring-1 ring-white/10">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Selected projects */}
      <section id="projects" className="relative scroll-mt-20 px-5 pb-28 sm:px-8 sm:pb-40">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 border-t border-white/10 pt-10 md:flex-row md:items-end">
            <Reveal>
              <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('Selected projects', 'Izdvojeni projekti')}</p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl text-balance text-white sm:text-5xl">
                {t('Real businesses, measured results', 'Prave firme, izmereni rezultati')}
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <Link href={lp('/work')} className="group inline-flex items-center gap-2 font-medium text-white transition hover:text-accent">
                {t('All projects', 'Svi projekti')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </Reveal>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-2">
            {projects.map((p, i) => (
              <Reveal key={p.slug} delay={(i % 2) * 120} className={i % 2 ? 'md:mt-24' : ''}>
                <Link href={lp(`/work/${p.slug}`)} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-900 ring-1 ring-white/10">
                    <Image
                      src={p.shots[0].src}
                      alt={p.shots[0].alt}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="parallax object-cover object-top transition duration-700 ease-out group-hover:scale-[1.12]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-975/90 via-ink-975/10 to-transparent" aria-hidden />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 sm:p-8">
                      <div>
                        <p className="font-display text-4xl text-white sm:text-5xl">{p.headline.value}</p>
                        <p className="mt-1 max-w-xs text-sm text-white/65">{p.headline.label}</p>
                      </div>
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-ink-950 transition duration-500 group-hover:rotate-45 group-hover:bg-accent">
                        <ArrowUpRight className="h-5 w-5" aria-hidden />
                      </span>
                    </div>
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-2xl text-white transition group-hover:text-accent">{p.client}</h3>
                    <p className="text-right text-sm text-white/45">
                      {p.sector} · {p.location}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Process: the line fills as the steps scroll by. */}
      <section id="process" className="relative scroll-mt-20 px-5 pb-28 sm:px-8 sm:pb-40">
        <div className="mx-auto grid max-w-7xl gap-12 border-t border-white/10 pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal>
              <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('How we work', 'Kako radimo')}</p>
              <h2 className="mt-4 font-display text-4xl text-balance text-white sm:text-5xl">
                {t('From the first call to a site that brings customers', 'Od prvog razgovora do sajta koji donosi klijente')}
              </h2>
              <p className="mt-6 max-w-md text-white/55">
                {t('Four clear steps, one fixed price and no surprises along the way.', 'Četiri jasna koraka, jedna fiksna cena i bez iznenađenja usput.')}
              </p>
            </Reveal>
          </div>
          <ol className="relative">
            <span className="absolute top-2 bottom-2 left-[1.35rem] w-px bg-white/10" aria-hidden />
            <span className="line-fill absolute top-2 bottom-2 left-[1.35rem] w-px bg-gradient-to-b from-accent to-azure-600" aria-hidden />
            {steps(t).map((s, i) => (
              <li key={s.title} className="relative flex gap-6 pb-14 last:pb-0 sm:gap-8">
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-975 font-mono text-sm text-accent ring-1 ring-accent/40">
                  0{i + 1}
                </span>
                <Reveal delay={60}>
                  <h3 className="pt-1.5 font-display text-2xl text-white sm:text-3xl">{s.title}</h3>
                  <p className="mt-3 max-w-lg leading-relaxed text-white/60">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative scroll-mt-20 px-5 pb-28 sm:px-8 sm:pb-40">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: faqs(t).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
            }),
          }}
        />
        <div className="mx-auto grid max-w-7xl gap-10 border-t border-white/10 pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal>
            <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('Questions', 'Pitanja')}</p>
            <h2 className="mt-4 font-display text-4xl text-balance text-white sm:text-5xl">{t('Good to know', 'Dobro je da znate')}</h2>
          </Reveal>
          <Reveal delay={100}>
            <FaqList items={faqs(t)} />
          </Reveal>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="bg-final relative overflow-hidden px-5 py-28 text-center sm:px-8 sm:py-40">
        <div className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_100%,#000_30%,transparent_80%)]" aria-hidden />
        <Reveal className="relative mx-auto max-w-4xl">
          <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('Have a project in mind?', 'Imate projekat na umu?')}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,7vw,6rem)] leading-[0.98] tracking-[-0.045em] text-balance text-white">
            {t('Let’s build it', 'Hajde da ga')} <span className="text-gradient">{t('together.', 'napravimo.')}</span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lg text-white/60">
            {t('Tell us what you need. We reply within one business day.', 'Recite nam šta vam treba. Odgovaramo u roku od jednog radnog dana.')}
          </p>
          <div className="mt-10 flex justify-center">
            <Link href={lp('/contact')} className={primary}>
              {t('Get in touch', 'Javite nam se')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
