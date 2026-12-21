'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/i18n/LangProvider';

/** "On this page" list that marks the section being read. */
export function TableOfContents({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const t = useT();

  useEffect(() => {
    const headings = items.map((i) => document.getElementById(i.id)).filter((h): h is HTMLElement => !!h);
    const onScroll = () => {
      // The last heading that has passed the top third of the screen.
      let current = headings[0]?.id;
      for (const h of headings) if (h.getBoundingClientRect().top < window.innerHeight * 0.33) current = h.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  return (
    <nav aria-label={t('On this page', 'Na ovoj stranici')}>
      <p className="font-mono text-[10px] tracking-[0.14em] text-white/45 uppercase">{t('On this page', 'Na ovoj stranici')}</p>
      <ol className="mt-4 space-y-0.5 border-l border-white/10">
        {items.map((i) => {
          const on = i.id === active;
          return (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                aria-current={on ? 'location' : undefined}
                className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm leading-snug transition ${
                  on ? 'border-accent font-medium text-white' : 'border-transparent text-white/45 hover:border-white/10 hover:text-white'
                }`}
              >
                {i.text.replace(/^\d+\.\s*/, '')}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
