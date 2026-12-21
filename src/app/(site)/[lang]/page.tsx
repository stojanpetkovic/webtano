import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { alternates, ogImage } from '@/lib/seo';
import { CountUp } from '@/components/site/CountUp';
import { HeroScene } from '@/components/site/HeroScene';
import { CookieSettingsLink } from '@/components/site/Tracking';
import { site } from '@/content/site';
import { appSettings } from '@/lib/admin/settings';
import type { T } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n-site';

// Every figure here comes from the clients' own tracking or a Lighthouse run; see content/work.ts.
const stats = (t: T) => [
  { value: t('1,010', '1.010'), label: t('tracked enquiries for one client', 'praćenih upita za jednog klijenta') },
  { value: t('11.2%', '11,2%'), label: t('of visitors picked up the phone', 'posetilaca je pozvalo telefonom') },
  { value: t('4.9★', '4,9★'), label: t('client rating, 427 Google reviews', 'ocena klijenta iz 427 Google recenzija') },
  { value: '100', label: t('Lighthouse SEO score on every client site', 'Lighthouse SEO ocena na svakom sajtu klijenta') },
];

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
  const { company } = await appSettings();
  const headline = lang === 'sr' ? ['Sajtovi koji', 'donose'] : ['Websites that', 'bring in'];

  return (
    <>
      {/* The whole homepage is this one screen: no scrolling, no footer (see .home-fixed in site.css). */}
      <section className="home-fixed bg-spotlight relative isolate flex h-[calc(100svh-4rem)] min-h-[32rem] flex-col overflow-hidden text-white">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="hero-aurora hero-aurora-a" />
          <div className="hero-aurora hero-aurora-b" />
          <div className="hero-core" />
          <div className="grid-lines absolute inset-0" />
        </div>
        <HeroScene />
        {/* Sizes follow the screen height too, so everything fits on one screen from laptops to large monitors. */}
        <div className="relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col justify-center px-5 py-[3svh] sm:px-8 max-md:pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          <p className="hero-eyebrow fade-in inline-flex w-fit items-center gap-2.5 rounded-full bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-white/70 uppercase ring-1 ring-white/10 backdrop-blur" style={{ '--d': '0.05s' } as React.CSSProperties}>
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent" aria-hidden />
            {t('Digital studio', 'Digitalni studio')}
            <span className="max-sm:hidden">· {t('Taking new projects', 'Primamo nove projekte')}</span>
          </p>
          <h1 className="rise mt-[3.5svh] max-w-4xl font-display text-[clamp(2.4rem,min(9vw,11.5svh),7.5rem)] leading-[0.95] tracking-[-0.05em]">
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
          <p className="fade-in mt-[3svh] max-w-xl text-base leading-relaxed text-pretty text-white/65 sm:text-lg 2xl:text-xl" style={{ '--d': '0.7s' } as React.CSSProperties}>
            {t(
              'We design and build fast, modern websites for small and local businesses, then bring them visitors through SEO and Google Ads, with every call and enquiry measured.',
              'Dizajniramo i pravimo brze, moderne sajtove za male i lokalne firme, a zatim im dovodimo posetioce kroz SEO i Google oglase. Svaki poziv i upit je izmeren.',
            )}
          </p>
          <div className="fade-in mt-[4svh] flex flex-col gap-3 sm:flex-row" style={{ '--d': '0.9s' } as React.CSSProperties}>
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
        <div className="fade-in relative border-t border-white/10 bg-ink-975/40 backdrop-blur-md max-md:hidden" style={{ '--d': '1.1s' } as React.CSSProperties}>
          <dl className="mx-auto grid max-w-7xl grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
            {stats(t).map((s, i) => (
              <div key={s.label} className={`flex flex-col-reverse py-[1.8svh] ${i % 2 ? 'pl-5 sm:pl-8' : ''} ${i ? 'lg:border-l lg:border-white/10 lg:pl-8' : ''} ${i > 1 ? 'border-t border-white/10 lg:border-t-0' : ''}`}>
                <dt className="mt-1 text-xs leading-snug text-white/50 sm:text-sm">{s.label}</dt>
                <dd className="font-display text-2xl text-white sm:text-3xl">
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
          {/* The page has no footer, so the company name and legal links sit on this thin line. */}
          <div className="border-t border-white/[0.06]">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-[11px] text-white/35 sm:px-8">
              <p className="truncate">
                © {new Date().getFullYear()} {company.legal_name.trim() || site.legalName}
              </p>
              <p className="flex shrink-0 items-center gap-4">
                <Link href={lp('/privacy')} className="transition hover:text-white">
                  {t('Privacy', 'Privatnost')}
                </Link>
                <Link href={lp('/terms')} className="transition hover:text-white">
                  {t('Terms', 'Uslovi')}
                </Link>
                <CookieSettingsLink className="transition hover:text-white" />
              </p>
            </div>
          </div>
        </div>
      </section>

    </>
  );
}
