import type { Metadata } from 'next';
import { Building2, Clock, Globe2, Mail, Phone } from 'lucide-react';
import { CheckForm } from '@/components/site/CheckForm';
import { Reveal } from '@/components/site/Reveal';
import { site } from '@/content/site';
import { appSettings } from '@/lib/admin/settings';
import { getI18n } from '@/lib/i18n-site';
import { alternates, ogImage } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t, lp } = await getI18n();
  return {
    title: t('Contact', 'Kontakt'),
    description: t(
      'Tell us about your project: a new website, a redesign, SEO or Google Ads. We reply within one business day.',
      'Pišite nam o svom projektu: novi sajt, redizajn, SEO ili Google oglasi. Odgovaramo u roku od jednog radnog dana.',
    ),
    alternates: alternates(lang, '/contact'),
    openGraph: { url: lp('/contact'), images: [ogImage(lang)] },
  };
}

export default async function ContactPage() {
  const { t } = await getI18n();
  const { company } = await appSettings();
  const email = company.email.trim();
  const phone = company.phone.trim();
  const legalName = company.legal_name.trim() || site.legalName;

  const rows = [
    email && { icon: Mail, label: 'Email', value: email, href: `mailto:${email}` },
    phone && { icon: Phone, label: t('Phone', 'Telefon'), value: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` },
    { icon: Clock, label: t('Reply time', 'Odgovor'), value: t('Within one business day', 'U roku od jednog radnog dana') },
    { icon: Globe2, label: t('Where we work', 'Gde radimo'), value: t('Serbia and the United States, online', 'Srbija i SAD, onlajn') },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <section className="bg-spotlight relative overflow-hidden flex min-h-(--screen) items-center px-5 py-10 sm:px-8 lg:py-[2svh] low:py-[1svh]">
      <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
        <div>
          <p className="fade-in font-mono text-[11px] tracking-[0.16em] text-accent uppercase" style={{ '--d': '0s' } as React.CSSProperties}>
            {t('Contact', 'Kontakt')}
          </p>
          <h1 className="rise mt-[2svh] font-display text-[clamp(2.4rem,min(4.4vw,8svh),4.25rem)] leading-[0.98] tracking-[-0.045em] text-white">
            <span>
              <span style={{ '--i': 0 } as React.CSSProperties}>{t('Let’s talk about', 'Hajde da razgovaramo')}</span>
            </span>
            <span>
              <span className="text-gradient" style={{ '--i': 1 } as React.CSSProperties}>
                {t('your project.', 'o vašem projektu.')}
              </span>
            </span>
          </h1>
          <p className="fade-in mt-[2.5svh] max-w-md leading-relaxed text-white/60" style={{ '--d': '0.5s' } as React.CSSProperties}>
            {t(
              'A new website, a redesign, more calls from Google or ads that finally pay off. Tell us where you are, and we will tell you honestly what we would do.',
              'Novi sajt, redizajn, više poziva sa Google-a ili oglasi koji se konačno isplate. Recite nam gde ste sada, a mi ćemo vam iskreno reći šta bismo uradili.',
            )}
          </p>

          <dl className="fade-in mt-[3svh] divide-y divide-white/10 border-y border-white/10" style={{ '--d': '0.7s' } as React.CSSProperties}>
            {rows.map((r) => (
              <div key={r.label} className="flex items-center gap-4 py-[min(1.2svh,0.75rem)]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-accent ring-1 ring-white/10">
                  <r.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <div className="min-w-0">
                  <dt className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">{r.label}</dt>
                  <dd className="mt-0.5 truncate text-white">
                    {r.href ? (
                      <a href={r.href} className="transition hover:text-accent">
                        {r.value}
                      </a>
                    ) : (
                      r.value
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          {/* The registered business, as in the business register. */}
          <div className="fade-in mt-[2.5svh] flex gap-4 low:hidden" style={{ '--d': '0.85s' } as React.CSSProperties}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-white/50 ring-1 ring-white/10">
              <Building2 className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <div className="text-sm leading-relaxed">
              <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">{t('Company', 'Firma')}</p>
              <p className="mt-1 text-white/80">{legalName}</p>
              {company.address && <p className="whitespace-pre-line text-white/50">{company.address}</p>}
              {(company.reg_no || company.tax_id) && (
                <p className="text-white/50">
                  {[company.reg_no && `${t('Reg. no.', 'MB')} ${company.reg_no}`, company.tax_id && `${t('Tax ID', 'PIB')} ${company.tax_id}`].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>

        <Reveal variant="scale" delay={200}>
          <CheckForm />
        </Reveal>
      </div>
    </section>
  );
}
