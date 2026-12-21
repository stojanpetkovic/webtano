import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { site } from '@/content/site';
import { DEFAULT_LANG, localePath, translator, type Lang } from '@/lib/i18n';
import { Logo } from './Logo';
import { CookieSettingsLink } from './Tracking';
import { NewsletterForm } from './Newsletter';

export interface FooterCompany {
  email: string;
  phone: string;
  legal_name: string;
  address: string;
  tax_id: string;
  reg_no: string;
}

export function Footer({ newsletter = true, lang = DEFAULT_LANG, company }: { newsletter?: boolean; lang?: Lang; company?: FooterCompany }) {
  const t = translator(lang);
  const lp = (href: string) => localePath(lang, href);
  const legalName = company?.legal_name.trim() || site.legalName;
  const ids = [company?.reg_no && `${t('Reg. no.', 'MB')} ${company.reg_no}`, company?.tax_id && `${t('Tax ID', 'PIB')} ${company.tax_id}`].filter(Boolean);
  const pages = [
    ...site.nav.map((n) => ({ href: n.href, label: n.label[lang] })),
    { href: '/blog', label: 'Blog' },
  ];
  const legal = [
    { href: '/privacy', label: t('Privacy', 'Privatnost') },
    { href: '/terms', label: t('Terms', 'Uslovi korišćenja') },
  ];
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-ink-975 px-5 text-white/60 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:gap-16">
          <div>
            <Logo light className="h-9 w-auto" />
            <p className="mt-5 max-w-sm leading-relaxed">{site.tagline[lang]}</p>
            {company?.email && (
              <a href={`mailto:${company.email}`} className="group mt-6 inline-flex items-center gap-2 font-display text-xl text-white transition hover:text-accent">
                {company.email}
                <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </a>
            )}
            {newsletter && (
              <div className="mt-10 max-w-md">
                <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">{t('One useful email a month', 'Jedan koristan email mesečno')}</p>
                <div className="mt-3">
                  <NewsletterForm source="footer" dark />
                </div>
              </div>
            )}
          </div>
          <nav aria-label={t('Pages', 'Stranice')}>
            <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">{t('Pages', 'Stranice')}</p>
            <ul className="mt-4 space-y-2">
              {pages.map((l) => (
                <li key={l.href}>
                  <Link href={lp(l.href)} className="transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">{t('Legal', 'Pravno')}</p>
            <ul className="mt-4 space-y-2">
              {legal.map((l) => (
                <li key={l.href}>
                  <Link href={lp(l.href)} className="transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <CookieSettingsLink className="transition hover:text-white" />
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* A large faded wordmark to close the page. */}
      <div className="pointer-events-none mx-auto max-w-7xl select-none" aria-hidden>
        <p className="mb-[-0.12em] bg-gradient-to-b from-white/[0.09] to-white/[0.01] bg-clip-text text-center font-display text-[21vw] leading-[0.8] tracking-[-0.06em] text-transparent lg:text-[17rem]">WebTano</p>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 py-6 text-xs lg:flex-row lg:items-center lg:justify-between">
          <p className="text-white/45">
            © {new Date().getFullYear()} {legalName}
            {ids.length > 0 && <span> · {ids.join(' · ')}</span>}
            {company?.address && <span className="block whitespace-pre-line sm:inline"> · {company.address.replace(/\n+/g, ', ')}</span>}
          </p>
          <p>
            <span className="text-white/40">{t('Made by', 'Napravio')}</span>{' '}
            <a href="https://stojanpetkovic.com" target="_blank" rel="noopener" className="text-white/60 underline-offset-2 transition hover:text-white hover:underline">
              Stojan Petković
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
