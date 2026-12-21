import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import { CountUp } from '@/components/site/CountUp';
import { site } from '@/content/site';
import type { T } from '@/lib/i18n';
import { getI18n } from '@/lib/i18n-site';
import { alternates, jsonLd, ogImage } from '@/lib/seo';

/*
 * The dashboard every client gets, shown here with example figures: where the visits and
 * leads come from, what each lead costs and what the marketing returns. The numbers are
 * made up for the example and the page says so; the client's own dashboard uses their data.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t, lp } = await getI18n();
  return {
    title: t('Example dashboard', 'Primer dashboarda'),
    description: t(
      'Visits, leads by source, cost per lead and return on marketing, on one screen. An example of the dashboard every WebTano client gets.',
      'Posete, upiti po izvoru, cena upita i povrat na marketing, na jednom ekranu. Primer dashboarda koji dobija svaki WebTano klijent.',
    ),
    alternates: alternates(lang, '/work'),
    openGraph: { url: lp('/work'), images: [ogImage(lang)] },
  };
}

const kpis = (t: T) => [
  { label: t('Visits', 'Posete'), value: t('18,420', '18.420'), change: '+14%', good: true, spark: [8, 9, 8.5, 10, 11, 10.5, 12, 13, 12.5, 14] },
  { label: t('Leads', 'Upiti'), value: '486', change: '+22%', good: true, spark: [5, 6, 5.5, 7, 7.5, 8, 7.8, 9, 10, 11] },
  { label: t('Cost per lead', 'Cena po upitu'), value: t('€7.80', '7,80 €'), change: '−11%', good: true, spark: [11, 10.5, 10.8, 10, 9.6, 9.2, 9.4, 8.6, 8.2, 7.8] },
  { label: t('Return on ad spend', 'Povrat na oglase'), value: t('5.4×', '5,4×'), change: '+0,6', good: true, spark: [3.8, 4, 4.1, 4.3, 4.2, 4.6, 4.8, 5, 5.1, 5.4] },
];

const sources = (t: T) => [
  { name: 'Google', share: 44, cost: t('€8.90', '8,90 €') },
  { name: 'ShopZona', share: 27, cost: t('€5.20', '5,20 €') },
  { name: 'Meta', share: 18, cost: t('€10.40', '10,40 €') },
  { name: t('Direct', 'Direktno'), share: 11, cost: '0 €' },
];

// Thirty days of example visits and leads: a steady climb with weekly rhythm, the same on every visit.
const DAYS = 30;
const visits = Array.from({ length: DAYS }, (_, i) => 420 + i * 9 + Math.sin(i * 0.9) * 55 + Math.sin(i * 0.31 + 1) * 40);
const leads = Array.from({ length: DAYS }, (_, i) => 10 + i * 0.32 + Math.sin(i * 0.9 + 0.6) * 2.6 + Math.sin(i * 0.5) * 1.5);

/** A smooth line through the points, as an SVG path in a 600 × 200 box. */
function curve(values: number[], min: number, max: number) {
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 600, 190 - ((v - min) / (max - min)) * 170]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return { d, last: pts[pts.length - 1] };
}

function Spark({ values }: { values: number[] }) {
  const { d } = curve(values, Math.min(...values), Math.max(...values));
  return (
    <svg viewBox="0 -10 600 210" preserveAspectRatio="none" className="h-8 w-24 overflow-visible" aria-hidden>
      <path d={d} pathLength={1} fill="none" stroke="url(#dash-line)" strokeWidth={2} vectorEffect="non-scaling-stroke" className="dash-draw" />
    </svg>
  );
}

const card = 'dash-card relative overflow-hidden rounded-2xl p-4 lg:p-[min(2.2svh,1.25rem)]';
const small = 'font-mono text-[10px] tracking-[0.14em] text-white/45 uppercase';

export default async function DashboardPage() {
  const { lang, t, lp } = await getI18n();
  const visitLine = curve(visits, 300, 800);
  const leadLine = curve(leads, 4, 24);
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${site.url}${lp('/work')}#page`,
    name: t('Example dashboard', 'Primer dashboarda'),
    url: `${site.url}${lp('/work')}`,
    inLanguage: lang === 'sr' ? 'sr-Latn-RS' : 'en-US',
    isPartOf: { '@id': `${site.url}/#website` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      {/* One screen on laptops and up (see .fixed-screen in site.css); on phones the panels stack and scroll. */}
      <section className="fixed-screen-lg bg-spotlight relative overflow-hidden px-5 text-white sm:px-8 lg:h-(--screen) lg:min-h-[30rem]">
        <svg width="0" height="0" className="absolute" aria-hidden>
          <defs>
            <linearGradient id="dash-line" x1="0" x2="1">
              <stop offset="0" stopColor="#2563eb" />
              <stop offset="1" stopColor="#8fe3ff" />
            </linearGradient>
            <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#01afe9" stopOpacity="0.35" />
              <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col gap-3 py-8 max-md:pb-[calc(2rem+env(safe-area-inset-bottom))] lg:gap-[1.6svh] lg:py-[2.4svh]">
          <div className="fade-in flex flex-wrap items-end justify-between gap-3" style={{ '--d': '0s' } as React.CSSProperties}>
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] text-accent uppercase">{t('Example dashboard', 'Primer dashboarda')}</p>
              <h1 className="mt-1.5 font-display text-[clamp(1.7rem,min(3.2vw,5.4svh),2.75rem)] leading-tight tracking-[-0.035em]">
                {t('Every lead and every euro, ', 'Svaki upit i svaki evro, ')}
                <span className="text-gradient">{t('on one screen.', 'na jednom ekranu.')}</span>
              </h1>
            </div>
            <p className="rounded-full bg-amber-300/10 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-amber-200/90 uppercase ring-1 ring-amber-200/20">
              {t('Example data · last 30 days', 'Primer podataka · poslednjih 30 dana')}
            </p>
          </div>

          {/* The four numbers a client asks about first. */}
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[1.4svh]">
            {kpis(t).map((k, i) => (
              <div key={k.label} className={`${card} fade-in`} style={{ '--d': `${0.15 + i * 0.08}s` } as React.CSSProperties}>
                <dt className={small}>{k.label}</dt>
                <dd className="mt-1.5 flex items-end justify-between gap-2">
                  <span className="font-display text-2xl leading-none whitespace-nowrap lg:text-[clamp(1.5rem,4.2svh,2.25rem)]">
                    <CountUp value={k.value} />
                  </span>
                  <Spark values={k.spark} />
                </dd>
                <p className="mt-1 text-xs text-emerald-300/90">
                  {k.change} <span className="text-white/35 low:hidden">{t('vs. previous 30 days', 'u odnosu na prethodnih 30 dana')}</span>
                </p>
              </div>
            ))}
          </dl>

          <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12 lg:gap-[1.4svh]">
            {/* Visits and leads over the month, with a scan line passing over them. */}
            <div className={`${card} fade-in flex min-h-56 flex-col lg:col-span-8 lg:min-h-0`} style={{ '--d': '0.5s' } as React.CSSProperties}>
              <div className="flex items-center justify-between gap-4">
                <p className={small}>{t('Visits and leads by day', 'Posete i upiti po danu')}</p>
                <p className="flex gap-4 text-[11px] text-white/55">
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-3 rounded-full bg-accent" />
                    {t('Visits', 'Posete')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-3 rounded-full bg-[#8b7bff]" />
                    {t('Leads', 'Upiti')}
                  </span>
                </p>
              </div>
              <div className="relative mt-3 min-h-0 flex-1">
                <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                  {[40, 90, 140, 190].map((y) => (
                    <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="white" strokeOpacity="0.06" vectorEffect="non-scaling-stroke" />
                  ))}
                  <path d={`${visitLine.d} L600,200 L0,200 Z`} fill="url(#dash-area)" className="dash-fade" />
                  <path d={visitLine.d} pathLength={1} fill="none" stroke="#01afe9" strokeWidth={2.5} vectorEffect="non-scaling-stroke" className="dash-draw dash-glow" />
                  <path d={leadLine.d} pathLength={1} fill="none" stroke="#8b7bff" strokeWidth={2} strokeDasharray="0" vectorEffect="non-scaling-stroke" className="dash-draw dash-glow-violet" style={{ animationDelay: '0.5s' }} />
                </svg>
                <span className="dash-ping absolute h-2.5 w-2.5 -translate-1/2 rounded-full bg-accent" style={{ left: '100%', top: `${(visitLine.last[1] / 200) * 100}%` }} aria-hidden />
                <div className="dash-scan pointer-events-none absolute inset-y-0 w-16" aria-hidden />
              </div>
            </div>

            {/* Where the leads come from, and what each one costs there. */}
            <div className={`${card} fade-in flex flex-col lg:col-span-4`} style={{ '--d': '0.6s' } as React.CSSProperties}>
              <p className={small}>{t('Leads by source', 'Upiti po izvoru')}</p>
              <ul className="mt-3 flex flex-1 flex-col justify-around gap-3 lg:mt-[1.2svh] lg:gap-[1svh]">
                {sources(t).map((s, i) => (
                  <li key={s.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="text-white/85">
                        {s.name}
                        <span className="ml-2 text-[11px] text-white/40">
                          {s.cost} {t('per lead', 'po upitu')}
                        </span>
                      </span>
                      <span className="font-display text-white">{s.share}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="dash-grow h-full rounded-full bg-gradient-to-r from-azure-600 to-accent shadow-[0_0_12px_rgb(1_175_233/0.6)]" style={{ width: `${s.share * 2}%`, animationDelay: `${0.7 + i * 0.1}s` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-12 lg:gap-[1.4svh]">
            {/* What the numbers mean, the way the dashboard writes it for the client. */}
            <div className={`${card} dash-insight fade-in flex items-start gap-3 lg:col-span-8`} style={{ '--d': '0.8s' } as React.CSSProperties}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
                <Sparkles className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className={small}>{t('AI insight', 'AI uvid')}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/80 lg:text-[15px]">
                  {t(
                    'ShopZona brings 27% of leads at the lowest cost, €5.20 each. Moving 15% of the Meta budget there should bring about 38 more leads a month.',
                    'ShopZona donosi 27% upita po najnižoj ceni, 5,20 € po upitu. Ako 15% budžeta sa Mete prebacite tamo, možete očekivati oko 38 upita više mesečno.',
                  )}
                  <span className="dash-caret ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-accent" aria-hidden />
                </p>
              </div>
            </div>

            {/* The economics: what came in, what went out, what is left. */}
            <dl className={`${card} fade-in grid grid-cols-3 gap-2 lg:col-span-4`} style={{ '--d': '0.9s' } as React.CSSProperties}>
              {[
                { label: t('Revenue', 'Prihod'), value: t('€21,300', '21.300 €') },
                { label: t('Marketing', 'Marketing'), value: t('€3,790', '3.790 €') },
                { label: t('Margin', 'Marža'), value: '41%' },
              ].map((m) => (
                <div key={m.label}>
                  <dt className={small}>{m.label}</dt>
                  <dd className="mt-1 font-display text-lg text-white lg:text-xl">
                    <CountUp value={m.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
