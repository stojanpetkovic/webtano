import type { Metadata } from 'next';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { clients } from '@/content/clients';
import { site } from '@/content/site';
import { getI18n } from '@/lib/i18n-site';
import { alternates, jsonLd, ogImage } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t, lp } = await getI18n();
  return {
    title: t('Projects', 'Projekti'),
    description: t(
      'Websites we have built for dental, medical transport, care home, tree service and online shop clients. Open each one live.',
      'Sajtovi koje smo napravili za stomatološku ordinaciju, sanitetski prevoz, dom za stare, uslužne firme i onlajn prodavnicu. Otvorite svaki uživo.',
    ),
    alternates: alternates(lang, '/work'),
    openGraph: { url: lp('/work'), images: [ogImage(lang)] },
  };
}

export default async function WorkPage() {
  const { lang, t, lp } = await getI18n();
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
          itemListElement: clients.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.name,
            url: c.url,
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
      {/* One fixed screen like the homepage (see .fixed-screen in site.css): only the logos, each opening the live site. */}
      <section className="fixed-screen bg-spotlight relative h-(--screen) min-h-[30rem] overflow-hidden px-5 text-white sm:px-8">
        <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col gap-[3svh] py-[3svh] max-md:pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
          <div>
            <p className="fade-in font-mono text-[11px] tracking-[0.16em] text-accent uppercase" style={{ '--d': '0s' } as React.CSSProperties}>
              {t('Projects', 'Projekti')} · {String(clients.length).padStart(2, '0')}
            </p>
            <h1 className="rise mt-[2svh] font-display text-[clamp(2.2rem,min(6vw,10svh),5.5rem)] leading-[0.98] tracking-[-0.045em]">
              <span>
                <span style={{ '--i': 0 } as React.CSSProperties}>{t('Sites we', 'Sajtovi koje')}</span>
              </span>
              <span>
                <span className="text-gradient" style={{ '--i': 1 } as React.CSSProperties}>
                  {t('have built.', 'smo napravili.')}
                </span>
              </span>
            </h1>
          </div>
          <ul className="fade-in grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-2.5 sm:gap-4 lg:h-[min(100%,40rem)]" style={{ '--d': '0.4s' } as React.CSSProperties}>
            {clients.map((c) => (
              <li key={c.name} className="min-h-0">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener"
                  aria-label={t(`${c.name}, opens the live site in a new tab`, `${c.name}, otvara sajt u novom prozoru`)}
                  className="group relative flex h-full items-center justify-center rounded-2xl bg-white p-3 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-glow focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-accent sm:rounded-3xl sm:p-6"
                >
                  {c.logo ? (
                    <Image src={c.logo.src} alt="" width={c.logo.width} height={c.logo.height} priority className="h-full max-h-28 w-full object-contain" />
                  ) : (
                    <span className="text-center text-lg leading-none font-bold tracking-tight text-[#1b1b1b] sm:text-3xl">
                      <span className="text-[#2f7d45]">{c.name.split(' ')[0]}</span> {c.name.split(' ').slice(1).join(' ')}
                    </span>
                  )}
                  <ArrowUpRight className="absolute top-3 right-3 h-5 w-5 text-ink-950 opacity-0 transition duration-300 group-hover:opacity-60 max-sm:hidden" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
