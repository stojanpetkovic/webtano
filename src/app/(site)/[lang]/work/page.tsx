import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Reveal } from '@/components/site/Reveal';
import { caseStudiesIn } from '@/content/work';
import { site } from '@/content/site';
import { getI18n } from '@/lib/i18n-site';
import { alternates, jsonLd, ogImage } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t, lp } = await getI18n();
  return {
    title: t('Projects', 'Projekti'),
    description: t(
      'Real projects: websites, SEO and Google Ads for a dental practice, a medical transport company and home-service firms, with the numbers from their own call and enquiry tracking.',
      'Pravi projekti: sajtovi, SEO i Google oglašavanje za stomatološku ordinaciju, sanitetski prevoz i uslužne firme, sa brojkama iz njihovog praćenja poziva i upita.',
    ),
    alternates: alternates(lang, '/work'),
    openGraph: { url: lp('/work'), images: [ogImage(lang)] },
  };
}

export default async function WorkPage() {
  const { lang, t, lp } = await getI18n();
  const caseStudies = caseStudiesIn(lang);
  const structured = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${site.url}${lp('/work')}#page`,
        name: t('Projects', 'Projekti'),
        url: `${site.url}${lp('/work')}`,
        inLanguage: lang === 'sr' ? 'sr-Latn-RS' : 'en-US',
        isPartOf: { '@id': `${site.url}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: caseStudies.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: t(`${c.client} case study`, `${c.client} studija slučaja`),
            url: `${site.url}${lp(`/work/${c.slug}`)}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('Home', 'Početna'), item: `${site.url}${lp('/')}` },
          { '@type': 'ListItem', position: 2, name: t('Projects', 'Projekti'), item: `${site.url}${lp('/work')}` },
        ],
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <section className="bg-spotlight relative overflow-hidden px-5 pt-20 pb-16 sm:px-8 sm:pt-28 sm:pb-24">
        <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-7xl">
          <p className="fade-in font-mono text-[11px] tracking-[0.16em] text-accent uppercase" style={{ '--d': '0s' } as React.CSSProperties}>
            {t('Projects', 'Projekti')} · {String(caseStudies.length).padStart(2, '0')}
          </p>
          <h1 className="rise mt-5 max-w-5xl font-display text-[clamp(2.8rem,7vw,6rem)] leading-[0.98] tracking-[-0.045em] text-white">
            <span>
              <span style={{ '--i': 0 } as React.CSSProperties}>{t('Our work, and', 'Naši projekti i')}</span>
            </span>
            <span>
              <span className="text-gradient" style={{ '--i': 1 } as React.CSSProperties}>
                {t('what it brought in.', 'šta su doneli.')}
              </span>
            </span>
          </h1>
          <p className="fade-in mt-7 max-w-2xl text-lg text-white/60" style={{ '--d': '0.5s' } as React.CSSProperties}>
            {t(
              'Every figure comes from the client’s own call tracking, ad account or a Lighthouse test of the live site.',
              'Svaka brojka potiče iz klijentovog praćenja poziva, Google Ads naloga ili Lighthouse testa sajta.',
            )}
          </p>
        </div>
      </section>

      <section className="px-5 pb-28 sm:px-8 sm:pb-36">
        <ol className="mx-auto max-w-7xl">
          {caseStudies.map((c, i) => (
            <li key={c.slug} className="border-t border-white/10 py-14 sm:py-20">
              <Reveal>
                <Link href={lp(`/work/${c.slug}`)} className="group grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                  <div className={`relative aspect-[16/10] overflow-hidden rounded-3xl bg-ink-900 ring-1 ring-white/10 ${i % 2 ? 'lg:order-2' : ''}`}>
                    <Image
                      src={c.shots[0].src}
                      alt={c.shots[0].alt}
                      fill
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      className="parallax object-cover object-top transition duration-700 ease-out group-hover:scale-[1.12]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-975/60 to-transparent" aria-hidden />
                  </div>
                  <div>
                    <p className="font-mono text-xs tracking-[0.14em] text-white/40 uppercase">
                      {String(i + 1).padStart(2, '0')} · {c.sector} · {c.location}
                    </p>
                    <h2 className="mt-4 flex items-center gap-3 font-display text-4xl text-white transition group-hover:text-accent sm:text-5xl">
                      {c.client}
                      <ArrowUpRight className="h-8 w-8 text-white/30 transition duration-500 group-hover:rotate-45 group-hover:text-accent" aria-hidden />
                    </h2>
                    <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/60">{c.summary}</p>
                    <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
                      {c.stats.map((s) => (
                        <div key={s.label}>
                          <dd className="font-display text-2xl text-white sm:text-3xl">{s.value}</dd>
                          <dt className="mt-1 text-xs leading-snug text-white/45">{s.label}</dt>
                        </div>
                      ))}
                    </dl>
                    <ul className="mt-7 flex flex-wrap gap-2">
                      {c.services.map((s) => (
                        <li key={s} className="rounded-full px-3 py-1 text-xs text-white/60 ring-1 ring-white/10">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>
        <div className="mx-auto mt-6 flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl glass p-8 sm:flex-row sm:items-center sm:p-12">
          <p className="font-display text-3xl text-white sm:text-4xl">{t('Your business could be next.', 'Vaša firma može biti sledeća.')}</p>
          <Link
            href={lp('/contact')}
            className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-7 py-4 font-semibold text-ink-950 shadow-glow transition hover:-translate-y-0.5 hover:bg-white"
          >
            {t('Start a project', 'Započnimo projekat')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
