import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { alternates, ogImage } from '@/lib/seo';
import { HeroScene } from '@/components/site/HeroScene';
import { ToolLogos } from '@/components/site/ToolLogos';
import { getI18n } from '@/lib/i18n-site';

const primary =
  'group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-ink-950 shadow-glow transition duration-300 hover:-translate-y-0.5 hover:bg-white';
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 font-semibold text-white ring-1 ring-white/20 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/10 hover:ring-white/40';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { lang, lp } = await getI18n();
  return { alternates: alternates(lang, '/'), openGraph: { url: lp('/'), images: [ogImage(lang)] } };
}

export default async function HomePage() {
  const { lang, t, lp } = await getI18n();
  const headline = lang === 'sr' ? ['Od prvog', 'klika'] : ['From the', 'first click'];

  return (
    <>
      {/* The whole homepage is this one screen: no scrolling, no footer (see .fixed-screen in site.css). */}
      <section className="fixed-screen bg-spotlight relative isolate flex h-(--screen) min-h-[32rem] flex-col overflow-hidden text-white">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="hero-aurora hero-aurora-a" />
          <div className="hero-aurora hero-aurora-b" />
          <div className="hero-core" />
          <div className="grid-lines absolute inset-0" />
        </div>
        <HeroScene />
        {/* Sizes follow the screen height too, so everything fits on one screen from laptops to large monitors. */}
        {/* On phones the animation takes the screen first; the words and buttons come in below it once it settles (see .hero-copy). */}
        <div data-hero-copy className="hero-copy relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col justify-center px-5 py-[3svh] sm:px-8 max-md:justify-end max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <p className="hero-eyebrow fade-in max-md:hidden inline-flex w-fit items-center gap-2.5 rounded-full bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-white/70 uppercase ring-1 ring-white/10 backdrop-blur" style={{ '--d': '0.05s' } as React.CSSProperties}>
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent" aria-hidden />
            {t('Websites · Data · Marketing', 'Sajtovi · Podaci · Marketing')}
                      </p>
          <h1 className="rise mt-[3.5svh] max-w-4xl font-display text-[clamp(2.4rem,min(9vw,11.5svh),7.5rem)] max-md:mt-0 max-md:text-[clamp(1.85rem,min(8.6vw,5.4svh),2.75rem)] max-md:leading-[1.02] leading-[0.95] tracking-[-0.05em]">
            {/* Three lines on larger screens; on phones the first two share a line, so it is two. */}
            {headline.map((line, i) => (
              <span key={line} className="max-md:!inline-block">
                <span style={{ '--i': i } as React.CSSProperties}>
                  {line}
                  {i === 0 && <span className="md:hidden">&nbsp;</span>}
                </span>
              </span>
            ))}
            <span>
              <span className="text-gradient" style={{ '--i': 2 } as React.CSSProperties}>
                {t('to a client.', 'do klijenta.')}
              </span>
            </span>
          </h1>
          <p className="fade-in mt-[3svh] max-w-xl text-[15px] leading-relaxed text-pretty max-md:hidden text-white/65 sm:text-lg 2xl:text-xl" style={{ '--d': '0.7s' } as React.CSSProperties}>
            {t(
              'We build your website and bring it visitors through Google, ShopZona and other platforms. Every lead, every cost and what it earns you comes together on one dashboard, so you know exactly what pays.',
              'Pravimo sajt i dovodimo mu posetioce preko Google-a, ShopZone i drugih platformi. Svaki upit, svaki trošak i ono što vam donese vidite na jednom dashboardu, pa tačno znate šta se isplati.',
            )}
          </p>
          {/* Phones say it in one short line. */}
          <p className="mt-3 text-[15px] text-white/65 md:hidden">{t('Websites, traffic and data in one place.', 'Sajtovi, saobraćaj i podaci na jednom mestu.')}</p>
          <div className="fade-in mt-[4svh] flex gap-3 max-md:mt-6 max-md:grid max-md:grid-cols-[1.2fr_1fr] max-md:gap-2.5 md:flex-row" style={{ '--d': '0.9s' } as React.CSSProperties}>
            <Link href={lp('/contact')} className={`${primary} max-md:h-12 max-md:px-2 max-md:py-0 max-md:text-[14px] max-md:whitespace-nowrap`}>
              {t('Start a project', 'Započnimo projekat')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 max-[400px]:hidden" aria-hidden />
            </Link>
            <Link href={lp('/work')} className={`${secondary} max-md:h-12 max-md:px-2 max-md:py-0 max-md:text-[14px] max-md:whitespace-nowrap`}>
              <span className="max-md:hidden">{t('See how it works', 'Pogledajte kako to izgleda')}</span>
              <span className="md:hidden">{t('How it works', 'Kako to izgleda')}</span>
            </Link>
          </div>
          <div className="fade-in mt-[4svh] max-md:mt-5" style={{ '--d': '1.1s' } as React.CSSProperties}>
            <ToolLogos t={t} />
          </div>
        </div>

      </section>

    </>
  );
}
