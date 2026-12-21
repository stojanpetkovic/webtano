import type { ReactNode } from 'react';
import { getI18n } from '@/lib/i18n-site';

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** The shared page for the privacy notice and the terms: title, date, contents and numbered sections. */
export async function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: LegalSection[] }) {
  const { t } = await getI18n();
  return (
    <section className="bg-white/[0.03] py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="font-display text-4xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-3 text-sm text-white/45">
          {t('Last updated', 'Poslednja izmena')} {updated}
        </p>
        <div className="mt-6 text-lg leading-relaxed text-white/70">{intro}</div>

        <nav aria-label={t('Contents', 'Sadržaj')} className="mt-8 rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/10 max-md:hidden">
          <p className="font-mono text-[10px] tracking-[0.14em] text-white/45 uppercase">{t('Contents', 'Sadržaj')}</p>
          <ol className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-white/70 underline-offset-2 hover:text-white hover:underline">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <div key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                {i + 1}. {s.title}
              </h2>
              <div className="legal mt-3 space-y-3 text-base leading-relaxed text-white/70 sm:text-[17px]">{s.body}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A plain bulleted list inside a section. */
export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 ps-5 marker:text-white/30">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** A small table that scrolls sideways on its own when it is wider than a phone. */
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl ring-1 ring-white/10">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="bg-white/[0.03] text-xs text-white/45 uppercase">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className="px-3 py-2.5 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
