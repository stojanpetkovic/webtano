import type { Metadata } from 'next';
import { Building2, ChartNoAxesCombined, Mail, Phone, Send, Target } from 'lucide-react';
import { CheckForm } from '@/components/site/CheckForm';
import { ToolLogos } from '@/components/site/ToolLogos';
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
      'Ask us about a website, traffic from Google, Meta or ShopZona, or what your leads really cost and earn. We reply within one business day.',
      'Pitajte nas o sajtu, posetama preko Google-a, Mete ili ShopZone, ili o tome koliko vas upiti zaista koštaju i šta vam donose. Odgovaramo u roku od jednog radnog dana.',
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
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  const steps = [
    { icon: Send, when: t('Today', 'Danas'), title: t('You send your question', 'Pošaljete pitanje') },
    { icon: ChartNoAxesCombined, when: t('Within 1 day', 'Za 1 dan'), title: t('We look at your site and numbers', 'Pregledamo sajt i brojke') },
    { icon: Target, when: t('Then', 'Zatim'), title: t('You get a plan and a price', 'Dobijate plan i cenu') },
  ];

  return (
    <section className="bg-spotlight relative overflow-hidden flex min-h-(--screen) items-center px-5 py-10 sm:px-8 lg:py-[2svh] low:py-[1svh]">
      <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
      {/* Slow beams of light across the page, the same light as in the hero and the dashboard. */}
      <div className="contact-beams pointer-events-none absolute inset-y-0 left-0 w-[46%] overflow-hidden max-lg:hidden" aria-hidden>
        <span style={{ '--y': '22%', '--d': '0s' } as React.CSSProperties} />
        <span style={{ '--y': '58%', '--d': '2.6s' } as React.CSSProperties} />
        <span style={{ '--y': '84%', '--d': '5.1s' } as React.CSSProperties} />
      </div>
      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
        <div>
          <p className="fade-in font-mono text-[11px] tracking-[0.16em] text-accent uppercase" style={{ '--d': '0s' } as React.CSSProperties}>
            {t('Contact', 'Kontakt')}
          </p>
          <h1 className="rise mt-[2svh] font-display text-[clamp(2.4rem,min(4.4vw,8svh),4.25rem)] leading-[0.98] tracking-[-0.045em] text-white">
            <span>
              <span style={{ '--i': 0 } as React.CSSProperties}>{t('Let’s start with', 'Krenimo od')}</span>
            </span>
            <span>
              <span className="text-gradient" style={{ '--i': 1 } as React.CSSProperties}>
                {t('one question.', 'jednog pitanja.')}
              </span>
            </span>
          </h1>
          <p className="fade-in mt-[2.5svh] max-w-md leading-relaxed text-white/60" style={{ '--d': '0.5s' } as React.CSSProperties}>
            {t(
              'A new website, more visitors from Google, Meta or ShopZona, or finally knowing what each lead costs and earns. We reply within one business day.',
              'Novi sajt, više poseta preko Google-a, Mete ili ShopZone, ili da konačno znate koliko vas košta svaki upit i šta vam donosi. Odgovaramo u roku od jednog radnog dana.',
            )}
          </p>

          {/* What happens after the form is sent. */}
          <ol className="fade-in mt-[3svh] grid grid-cols-3 gap-2" style={{ '--d': '0.65s' } as React.CSSProperties}>
            {steps.map((step, i) => (
              <li key={step.title} className="contact-step relative rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/10" style={{ '--k': i } as React.CSSProperties}>
                <span className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap text-accent uppercase max-sm:gap-1.5 max-sm:tracking-[0.06em]">
                  <step.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {step.when}
                </span>
                <p className="mt-1.5 text-[13px] leading-snug text-white/85 sm:text-sm">{step.title}</p>
              </li>
            ))}
          </ol>

          {rows.length > 0 && (
          <dl className="fade-in mt-[2.5svh] divide-y divide-white/10 border-y border-white/10" style={{ '--d': '0.7s' } as React.CSSProperties}>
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
          )}

          {/* The same tools as on the home page: what we connect for the client. */}
          <div className="fade-in mt-[2.5svh]" style={{ '--d': '0.8s' } as React.CSSProperties}>
            <ToolLogos t={t} />
          </div>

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
