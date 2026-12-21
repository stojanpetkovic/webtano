'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, House, Send } from 'lucide-react';
import { useLocalePath, useT } from '@/components/i18n/LangProvider';
import { splitPath, type T } from '@/lib/i18n';

const tabs = (t: T) => [
  { href: '/', label: t('Home', 'Početna'), icon: House },
  { href: '/work', label: t('Projects', 'Projekti'), icon: BriefcaseBusiness },
];

/**
 * A phone-only tab bar, like an app: the three pages one tap away, with the
 * contact page as the lit action. It slides away while scrolling down or typing,
 * and comes back on the way up.
 */
export function MobileTabBar() {
  const t = useT();
  const lp = useLocalePath();
  const pathname = splitPath(usePathname()).path;
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let typing = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHidden(typing || (y > last && y > 240));
      last = y;
    };
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input, textarea, select');
    const onFocusIn = (e: FocusEvent) => {
      if (!isField(e.target)) return;
      typing = true;
      setHidden(true);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!isField(e.target)) return;
      typing = false;
      setHidden(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <nav
      aria-label={t('Quick', 'Brzi meni')}
      className={`fixed inset-x-3 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] z-50 transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
        hidden ? 'pointer-events-none translate-y-[calc(100%+1.5rem)] opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <ul className="grid grid-cols-3 items-center gap-1 rounded-[1.75rem] bg-ink-900/80 p-1.5 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-2xl backdrop-saturate-150">
        {tabs(t).map((tab) => (
          <Tab key={tab.href} {...tab} href={lp(tab.href)} active={isActive(tab.href)} />
        ))}
        <li>
          <Link
            href={lp('/contact')}
            aria-current={isActive('/contact') ? 'page' : undefined}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] bg-accent text-[11px] font-semibold text-ink-950 transition active:scale-95"
          >
            <Send className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            {t('Contact', 'Kontakt')}
          </Link>
        </li>
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof House; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-[11px] font-medium transition active:scale-95 ${
          active ? 'bg-white/[0.08] text-white' : 'text-white/50'
        }`}
      >
        <Icon className={`h-5 w-5 transition ${active ? 'text-accent' : ''}`} strokeWidth={active ? 2.2 : 1.8} aria-hidden />
        {label}
      </Link>
    </li>
  );
}
